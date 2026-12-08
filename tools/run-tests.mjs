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
// Phase 2 — the browser-QA tier, capped so two live rooms never share a
// small runner: one room wants roughly 4 cores to advance near the entry
// law's rate, so the cap is max(1, floor(cores/4)) — 1 on the 2-core class
// (serialized: prevention, not a rate promise) and 2 on an 8-core dev box
// (the witnessed healthy posture). Tier law, not a census: a test file
// belongs to the
// browser-QA tier when its source imports the browser launch seam — a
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
 * TICK progress, and one such room wants roughly 4 cores to advance near
 * the entry law's rate; scale the tier's concurrency with the cores that
 * exist so two live rooms never share the 2-core class. The 2-core CI
 * class -> 1 (serialized: one room owns both cores — run 47951715471's
 * two-shared-rooms measurement is what this prevents, not a rate promise);
 * 8-core dev box -> 2 (the witnessed healthy posture). Never 0. */
export function browserTierConcurrency(availableParallelism) {
  return Math.max(1, Math.floor(availableParallelism / 4));
}

/** The headless census rides node's own default (availableParallelism) —
 * the arrangement changes nothing for it beyond the ordering below. */
export function headlessConcurrency(availableParallelism) {
  return Math.max(1, availableParallelism);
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
export function phasesFor({ browser, headless }, parallelism) {
  return [
    { label: "headless", files: headless, cap: headlessConcurrency(parallelism) },
    {
      label: `browser-QA (cap ${String(browserTierConcurrency(parallelism))} of ${String(browser.length)} suites, ${String(parallelism)} cores)`,
      files: browser,
      cap: browserTierConcurrency(parallelism),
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
  for (const phase of phasesFor({ browser, headless }, parallelism)) {
    if (phase.files.length === 0) continue;
    console.log(`run-tests: ${phase.label} phase — ${String(phase.files.length)} files, --test-concurrency=${String(phase.cap)}`);
    const res = spawnSync(process.execPath, phaseSpawnArgs(phase, extra), { cwd: REPO, stdio: "inherit" });
    if (res.status !== 0) redPhases += 1;
  }
  if (redPhases > 0) {
    console.error(`run-tests: ${String(redPhases)} phase(s) RED (exit ${String(redPhases)})`);
    process.exit(redPhases);
  }
  console.log("run-tests: both phases green");
}

if (process.argv[1] != null && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) main();
