#!/usr/bin/env node
// Story 3.9 (CI rework iteration 2): the test-tier ARRANGEMENT — `npm test`
// is this orchestrator, not one flat `node --test` glob line. Why (the
// measurement, not taste): the census grew 1071->1117 tests across this
// story with several new real-browser suites, the shipped room doubled to
// two Cabinets, and node's DEFAULT file concurrency is availableParallelism
// — which is 2 on the 2-core CI runner. Two live-room suites (each one
// Chrome + its vite/dist serve + tick-driven waits) then co-run on those
// 2 cores together with the census around them: run 47951715471's room-
// tier legs measured the live room advancing at ~2.5-3 ticks/s in exactly
// that arrangement (the same class as the DW-144 30-49 min park and the
// DW-104 over-concurrency occurrence). The iteration-2 law: give the
// browser-QA tier an explicit arrangement so two live-room suites never
// land on the same 2 cores — and keep it inside package.json / tools/,
// because the runner-side job knobs are the owner-held seat (DW-145): this
// file touches NO workflow.
//
// The arrangement: two node --test phases, run in order, never overlapping.
// Phase 1 — the headless census at node's own default parallelism.
// Phase 2 — the browser-QA tier, capped at ONE SUITE at a time at EVERY
// core count: the tier never co-schedules two live-room suites on one box
// (a suite's own in-suite concurrency — e.g. the hermetic two-CLI-audit
// law in l2-audit-qa — rides that suite's law). The measured class: with
// two live rooms co-running under npm-test census load on an 8-core
// desktop the audits fell to 19.7/21.1 fps against the FRAMERATE_FLOOR_FPS
// floor of 24, and even an idle-box pair of audits holds only 26.2-26.4
// fps — the live-room frame budget is single-digit-fps margin, so cores
// buy headless throughput, never live-room slots. Tier law, not a census:
// a test file belongs to the browser-QA tier when its source imports the
// browser launch seam — a
// specifier ending in chrome.mjs (discoverBrowser/launch); a co-located
// pin for the law lives at tools/run-tests.test.ts. Any extra args to
// `npm test -- …` ride BOTH phases verbatim (--test-name-pattern etc.).
// Exit code: number of red phases (0 = green) — the CI YAML stays logic-free
// (AD-20) and keeps just calling npm test.

import { spawnSync } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

const REPO = path.resolve(import.meta.dirname, "..");

/** The SAME five census globs the single-line script always ran — the
 * orchestrator may re-arrange WHEN files run, never shrink what runs. */
export const TEST_PATTERNS = [
  "core/**/*.test.ts",
  "ci/**/*.test.ts",
  "tools/**/*.test.ts",
  "games/**/*.test.js",
  "services/**/*.test.ts",
];

/** Tier law (the law, not a remembered file list): the browser-QA tier is
 * every test source importing the browser LAUNCH seam — a specifier ending
 * in chrome.mjs. CDP-client pins without the launch seam stay headless by
 * construction; over-inclusion is safe (a capped slot on a cheap file). */
export function isBrowserTierSource(src) {
  return /from\s+["'][^"']*chrome\.mjs["']/u.test(src);
}

/** Each live-room suite brings up Chrome plus a served room and waits on
 * TICK progress; one such room is the box's frame-rate budget. The cap is
 * the constant 1 at EVERY core count — never two live-room SUITES
 * co-scheduled on one box (a suite's own in-suite concurrency rides that
 * suite's law):
 * run 47951715471 measured ~2.5-3 ticks/s when two rooms shared the
 * 2-core class, and an 8-core desktop measured 19.7/21.1 fps against the
 * floor of 24 when two live renderers co-ran there (2026-12-08 smoke
 * forensics) — cores buy headless throughput, not live-room slots. The
 * parameter stays in the signature (the phase label and the call sites
 * pass the core count) but the law deliberately no longer scales with it.
 * Never 0. */
export function browserTierConcurrency(_availableParallelism) {
  return 1;
}

/** The headless census rides node's own default (availableParallelism) —
 * the arrangement changes nothing for it beyond the ordering below. */
export function headlessConcurrency(availableParallelism) {
  return Math.max(1, availableParallelism);
}

/** Per-phase wall-clock budgets (Story 3.17 rework iteration 2): a phase
 * child that outlives its own TAP verdict hangs the npm-test step for
 * 15-20 min past the verdict until an external 2400 s kill (exit 124, zero
 * attribution — the measured stall at this head). The budget law is
 * DW-144's direction law: a budget must stay AT OR ABOVE the slow-but-alive
 * worst measured, so it kills only the straggler class, never a phase that
 * would have finished; and when it fires it names the phase, the budget,
 * and the suite files (no anonymous timeout red). Derivation from the
 * recorded measurements:
 *   - headless: census legsum 12.5 min (750 s) at concurrency 8 (local
 *     repro TAP; legsum ~ wall at that parallelism is INFERRED — a TAP
 *     legsum is not a phase wall). Budget 900 s = 750 s + 20% margin.
 *   - browser-QA: legsum 12.0 min (720 s) serial — at the cap-1 tier law
 *     legsum == phase wall by construction. Boot A alone measured 392 s at
 *     CI shape (a DW-153-class slow-but-alive boot), so slow boots stack
 *     on the legsum one at a time; 1500 s ~ 2.1x the recorded 720 s covers
 *     a full healthy run's whole tier (the healthy full CI run measured
 *     ~17 min = 1020 s for BOTH phases pre room-voices) with margin.
 * Env overrides (RUN_TESTS_HEADLESS_BUDGET_MS / RUN_TESTS_BROWSER_BUDGET_MS)
 * exist for the pins' tiny-budget hang arm only; a non-positive or garbage
 * value never reaches spawnSync (0 there means UNBOUNDED — the exact stall
 * class this closes). */
export const HEADLESS_PHASE_BUDGET_MS = 900_000;
export const BROWSER_PHASE_BUDGET_MS = 1_500_000;

function budgetFromEnv(raw, fallback) {
  if (raw == null || raw === "") return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** The effective budgets: defaults unless the env knob names a positive
 * integer. Read at call time so an override rides the orchestrator's
 * environment (the scratch-mini-repo hang pin spawns it that way). */
export function phaseBudgets(env = process.env) {
  return {
    headless: budgetFromEnv(env.RUN_TESTS_HEADLESS_BUDGET_MS, HEADLESS_PHASE_BUDGET_MS),
    browser: budgetFromEnv(env.RUN_TESTS_BROWSER_BUDGET_MS, BROWSER_PHASE_BUDGET_MS),
  };
}

/** The lawful split: every file named by TEST_PATTERNS (deduped, sorted)
 * lands in EXACTLY one tier by isBrowserTierSource. Exported so
 * tools/run-tests.test.ts pins the cover (union == census, disjoint) and
 * the tier membership, and so main() runs the very list the pin witnesses. */
export function partition(cwd = REPO) {
  const seen = new Set();
  for (const pattern of TEST_PATTERNS) {
    for (const f of globSync(pattern, { cwd })) seen.add(f);
  }
  const all = [...seen].sort();
  const browser = [];
  const headless = [];
  for (const f of all) {
    if (isBrowserTierSource(readFileSync(path.resolve(cwd, f), "utf8"))) browser.push(f);
    else headless.push(f);
  }
  return { all, browser, headless };
}

/** The wiring itself, exported so tools/run-tests.test.ts pins WHAT main()
 * spawns, not just the helpers: order is part of the law (the cheap census
 * runs first and finishes before any browser breathes — the live-room tier
 * is never co-scheduled with the census flood) and so is each phase's cap. */
export function phasesFor({ browser, headless }, parallelism, env = process.env) {
  const budgets = phaseBudgets(env);
  return [
    { label: "headless", files: headless, cap: headlessConcurrency(parallelism), budget: budgets.headless },
    {
      label: `browser-QA (cap ${String(browserTierConcurrency(parallelism))} of ${String(browser.length)} suites, ${String(parallelism)} cores)`,
      files: browser,
      cap: browserTierConcurrency(parallelism),
      budget: budgets.browser,
    },
  ];
}

/** The spawn argv for one phase: the cap flag rides the SPAWN, not only the
 * console label — a label-only flag would be exactly the silent lapse the
 * pins exist to prevent — then pass-through extras, then the phase's files. */
export function phaseSpawnArgs(phase, extra) {
  return ["--test", `--test-concurrency=${String(phase.cap)}`, ...extra, ...phase.files];
}

function main() {
  const extra = process.argv.slice(2);
  const parallelism = os.availableParallelism();
  const { browser, headless } = partition(REPO);
  let redPhases = 0;
  // Label prints use posix file names (the rel() convention of the pins);
  // globSync hands backslashes on Windows but the SPAWN args must stay raw.
  const suiteNames = (files) => files.map((f) => f.replaceAll("\\", "/")).join(", ");
  for (const phase of phasesFor({ browser, headless }, parallelism)) {
    if (phase.files.length === 0) continue;
    // The start label NAMES the suite files (not just a count): a bounded
    // red must point at the suites that were running when it fired.
    console.log(`run-tests: ${phase.label} phase — ${String(phase.files.length)} files, --test-concurrency=${String(phase.cap)}, budget ${String(phase.budget)} ms, suites: ${suiteNames(phase.files)}`);
    const t0 = Date.now();
    const res = spawnSync(process.execPath, phaseSpawnArgs(phase, extra), { cwd: REPO, stdio: "inherit", timeout: phase.budget });
    // Elapsed wall per phase so a regression toward a budget is
    // attributable before it becomes a timeout.
    console.log(`run-tests: ${phase.label} phase — elapsed ${String(Date.now() - t0)} ms of ${String(phase.budget)} ms budget`);
    if (res.status === null) {
      // No numeric exit: the phase child was killed (signal reported) or the
      // spawn itself failed (res.error — on some platforms a spawnSync
      // timeout lands there with signal unset). Every no-status shape must
      // land in THIS named branch — DW-144's direction law: a bounded red
      // names the phase, the budget and the suite files, never the
      // anonymous exit-124 that opened this rework.
      const how = res.error != null ? String(res.error.message) : `killed on signal ${String(res.signal)}`;
      console.error(`run-tests: RED — the ${phase.label} phase was KILLED (${how}) at its ${String(phase.budget)} ms wall-clock budget; it was running: ${suiteNames(phase.files)}`);
      redPhases += 1;
    } else if (res.status !== 0) {
      redPhases += 1;
    }
  }
  if (redPhases > 0) {
    console.error(`run-tests: ${String(redPhases)} phase(s) RED (exit ${String(redPhases)})`);
    process.exit(redPhases);
  }
  console.log("run-tests: both phases green");
}

if (process.argv[1] != null && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) main();
