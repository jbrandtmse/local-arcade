// Story 3.9 (CI rework iteration 2 + smoke rework iteration 3): the pins
// behind tools/run-tests.mjs — the browser-QA tier arrangement. The CI law
// this enforces: two live-room suites never co-run on ONE box at any core
// count (run 47951715471's ~2.5-3 ticks/s measurement is the price on the
// 2-core class; the 2026-12-08 smoke forensics' 19.7/21.1 fps against the
// floor of 24 is the price on an 8-core desktop), and the tier is a LAW
// (the chrome.mjs launch seam), never a remembered file list. These legs
// run headless (tier law puts run-tests.test.ts itself in the headless
// phase — it spawns no browser here); the orchestrator's executed shape is
// pinned by the leg below — it runs the REAL orchestrator over a scratch
// mini-repo of two probe files, never a nested census of the real tree.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { BROWSER_PHASE_BUDGET_MS, HEADLESS_PHASE_BUDGET_MS, browserTierConcurrency, headlessConcurrency, isBrowserTierSource, partition, phaseBudgets, phaseKillClass, phaseRedLine, phaseSpawnArgs, phaseSpawnOptions, phasesFor, TEST_PATTERNS } from "./run-tests.mjs";

const REPO = path.resolve(import.meta.dirname, "..");
const rel = (f: string): string => path.relative(REPO, path.resolve(REPO, f)).replaceAll("\\", "/");

test("the two-phase partition is a LAWFUL cover of the SAME census: every file a TEST_PATTERN names lands in exactly one tier (union == the glob census, tiers disjoint) — the orchestrator may re-order when files run, never shrink or double what runs (mutation: drop the tools/**/*.test.ts glob from TEST_PATTERNS and the named-membership arm below reddens — the union==census arm CANNOT redden on a glob drop because partition() derives the census FROM TEST_PATTERNS, the exact five-glob set is pinned in the npm-test leg; mutation: run one flat node --test line and npm test no longer names this orchestrator — the bootstrap pin reddens)", () => {
  const { all, browser, headless } = partition(REPO);
  assert.ok(all.length >= 50, `the census walk discovers a real suite tree (found ${String(all.length)} files)`);
  assert.equal(browser.length + headless.length, all.length, "the two tiers are a disjoint cover of the glob census — no file dropped, none doubled");
  assert.ok(browser.length >= 5, `the browser-QA tier discovers the live-room suites by the import law (found ${String(browser.length)}: ${browser.map(rel).join(", ")})`);
  const tier = new Set(browser.map(rel));
  // The run-47951715471 class: every suite that boots a live Chrome room
  // (or drives one through CDP) must be in the capped tier, named here.
  for (const f of [
    "tools/wake-room-qa.test.ts",
    "tools/room-voices-qa.test.ts",
    "tools/report-loop-qa.test.ts",
    "tools/replay-browser-qa.test.ts",
    "tools/l2-audit.test.ts",
    "tools/l2-audit-qa.test.ts",
    "tools/browser/cdp-qa.test.ts",
    "tools/browser/cdp.test.ts",
  ]) {
    assert.ok(tier.has(f), `${f} imports the chrome.mjs launch seam — the capped browser-QA tier must own it (a headless-phase slip puts two live rooms back on the 2-core class)`);
  }
  for (const f of ["core/bootstrap.test.ts", "tools/runner-clock.test.ts", "tools/run-tests.test.ts"]) {
    assert.ok(!tier.has(f), `${f} never touches the launch seam — it stays in the headless phase`);
  }
});

test("the tier law is the chrome.mjs IMPORT (the law, not a census): the launch seam joins the tier; the bare CDP-client seam and core imports do not (the sample specifiers are BUILT by concatenation — a literal would make this very file's source match the law, and the self-membership assert below would contradict the sample above) (mutation: relax the seam regex to match any .mjs import and the cdp.mjs sample below joins the capped tier — RED)", () => {
  const LAUNCH_SEAM = "chrome" + ".mjs"; // built, never literal — the law must not classify its own pin
  assert.ok(isBrowserTierSource(`import { discoverBrowser, launch } from "./browser/${LAUNCH_SEAM}";`), "the launch seam is the tier boundary");
  assert.ok(isBrowserTierSource(`import { discoverBrowser } from '../browser/${LAUNCH_SEAM}';`), "either quote spelling joins");
  assert.equal(isBrowserTierSource('import { CdpClient, RESPONSE_TIMEOUT_MS } from "./cdp.mjs";'), false, "a client-only pin without the launch seam stays headless");
  assert.equal(isBrowserTierSource('import { ENTRY_TIMEOUT_MS } from "../core/entry.ts";'), false, "core imports are no tier signal");
});

test("the concurrency law: the browser-QA tier runs ONE live-room suite at a time at EVERY core count — never two live rooms co-scheduled on one box, at any core count — while the headless census keeps node's own default; the cap never reaches 0 (mutation: restore the core-scaled cap max(1, floor(cores/4)) and the 8-core and 16-core arms redden — the tier co-schedules two live rooms again, the 19.7/21.1-fps-under-floor class the 2026-12-08 smoke forensics closed)", () => {
  assert.equal(browserTierConcurrency(1), 1, "a single core still runs the tier — serialized, never starved");
  assert.equal(browserTierConcurrency(2), 1, "2-core runner class: one live room at a time (the run 47951715471 class — both attempts measured ~2.5-3 ticks/s with the tier shared)");
  assert.equal(browserTierConcurrency(4), 1, "4 cores is not yet two 4-core live rooms");
  assert.equal(browserTierConcurrency(8), 1, "8-core dev box: cap 2 was measured UNSOUND — two co-running live audits measured 19.7/21.1 fps against FRAMERATE_FLOOR_FPS=24 (2026-12-08 smoke forensics); cores do not buy live-room slots");
  assert.equal(browserTierConcurrency(16), 1, "even a 16-core box serializes the tier — the cap law is the constant, not a cores/4 scale (a member suite — l2-audit-qa's hermetic arm — may still run its audits concurrently INSIDE its own suite; that is that suite's law, not the tier's)");
  assert.equal(headlessConcurrency(2), 2, "the headless census rides the node default the old single-line script got");
  assert.ok(browserTierConcurrency(os.availableParallelism()) >= 1 && headlessConcurrency(os.availableParallelism()) >= 1, "both caps are finite and at least 1 on THIS box");
});

test("the WIRING itself is pinned, not only the helpers: phasesFor puts the headless census FIRST and the browser-QA tier SECOND with each phase's own cap, and phaseSpawnArgs carries the cap flag into the SPAWN argv with pass-through extras ahead of the files — a console label mentioning the flag can never green-light a capless or reordered spawn (mutation: swap the two caps, reverse the phase order, or drop --test-concurrency from phaseSpawnArgs while keeping the label, and this leg reddens)", () => {
  const phases = phasesFor({ browser: ["b1.test.ts", "b2.test.ts"], headless: ["h.test.ts"] }, 2);
  assert.equal(phases.length, 2, "exactly two phases — sequential by law, never a third overlapping tier");
  assert.equal(phases[0].label, "headless", "the cheap census runs first and finishes before any browser breathes");
  assert.match(phases[1].label, /^browser-QA/u, "the live-room tier runs second");
  assert.deepEqual(phases.map((p) => p.files), [["h.test.ts"], ["b1.test.ts", "b2.test.ts"]], "the tiers never co-run — headless files first, browser files second");
  assert.deepEqual(phases.map((p) => p.cap), [2, 1], "2-core class: the headless census keeps node's default, the browser tier runs ONE live room at a time");
  assert.deepEqual(phases.map((p) => p.budget), [HEADLESS_PHASE_BUDGET_MS, BROWSER_PHASE_BUDGET_MS], "each phase object carries its wall-clock budget (the spawnSync timeout the kill arm witnesses) — mutation: drop phase.budget from phasesFor and the executed attribution arms plus the kill arm below redden");
  assert.deepEqual(
    phaseSpawnArgs(phases[1], ["--test-name-pattern", "x"]),
    ["--test", "--test-concurrency=1", "--test-name-pattern", "x", "b1.test.ts", "b2.test.ts"],
    "the cap rides the SPAWN argv (not just the label), extras ride verbatim, files come last",
  );
});

test("the EXECUTED orchestrator is pinned end-to-end, not only its exported helpers: run the REAL tools/run-tests.mjs over a scratch mini-repo (one headless probe + one browser-tier probe, no browser anywhere) — it spawns exactly two node --test children in law order (headless phase label before the browser-QA label) and EACH spawned test-file child records ITS OWN phase cap in its own process.execArgv into a marker file (appendFileSync, not console.log: when this leg itself runs under node --test the runner's grandchild stdout relay does not reach the captured pipe — witnessed red at cr-3; the marker file is stdio-independent, and the spawn strips NODE_TEST_CONTEXT because an inherited copy makes the nested runner silently execute nothing) (mutation: make main() spawn [\"--test\", ...extra, ...phase.files] directly while keeping the label log, and this leg reddens at the marker-argv arm — the cap flag vanishes from the child argv while every other leg in this file stays green; mutation (Story 3.17 rework): restore the count-only start line, drop the budget token, or drop the elapsed-wall line, and the attribution arms below reddens)", { timeout: 90_000 }, () => {
  const LAUNCH_SEAM = "chrome" + ".mjs"; // built, never literal — a literal would classify THIS pin file into the tier and contradict leg 1's negative arm
  const scratch = mkdtempSync(path.join(os.tmpdir(), "run-tests-pin-"));
  try {
    mkdirSync(path.join(scratch, "core"), { recursive: true });
    mkdirSync(path.join(scratch, "tools", "browser"), { recursive: true });
    copyFileSync(path.join(REPO, "tools", "run-tests.mjs"), path.join(scratch, "tools", "run-tests.mjs"));
    writeFileSync(path.join(scratch, "tools", "browser", LAUNCH_SEAM), "export const launch = () => undefined;\n");
    writeFileSync(path.join(scratch, "core", "probe-headless.test.ts"), 'import test from "node:test";\nimport { appendFileSync } from "node:fs";\ntest("rtx headless probe", () => { appendFileSync("rtx-argv.log", "H " + process.execArgv.join(" ") + "\\n"); });\n');
    writeFileSync(path.join(scratch, "tools", "probe-browser.test.ts"), `import { launch } from "./browser/${LAUNCH_SEAM}";\nimport test from "node:test";\nimport { appendFileSync } from "node:fs";\ntest("rtx browser probe", () => { appendFileSync("rtx-argv.log", "B " + process.execArgv.join(" ") + "\\n"); });\n`);
    const cleanEnv = { ...process.env };
    delete cleanEnv.NODE_TEST_CONTEXT; // the outer node --test marks its test children with this; a nested node --test that inherits the mark runs NOTHING and exits 0 (witnessed red at cr-3 — a silent vacuous green is exactly what this leg exists to refuse)
    delete cleanEnv.RUN_TESTS_HEADLESS_BUDGET_MS; // this arm pins the DEFAULT budget figures in its attribution arms — a box-level override must not leak in
    delete cleanEnv.RUN_TESTS_BROWSER_BUDGET_MS;
    const res = spawnSync(process.execPath, [path.join(scratch, "tools", "run-tests.mjs")], { cwd: scratch, encoding: "utf8", timeout: 60_000, env: cleanEnv });
    assert.equal(res.status, 0, `the executed orchestrator over the scratch mini-repo exits green (stderr: ${String(res.stderr)})`);
    const out = String(res.stdout);
    const headIdx = out.indexOf("run-tests: headless");
    const browIdx = out.search(/run-tests: browser-QA/u);
    assert.ok(headIdx >= 0 && browIdx >= 0, "both phase labels print — the executed orchestrator really runs two phases");
    assert.ok(headIdx < browIdx, "the headless census phase EXECUTES before the browser-QA tier (the executed order, not merely the helper's)");
    // Attribution arms (Story 3.17 rework iteration 2; the budget FIGURES
    // interpolate the exported constants since iteration 3 — the arms pin
    // the wiring to the law, not to a hard-coded copy of it): the start
    // line NAMES the phase's suite files and its wall budget (the old
    // line printed only a count — a bounded red then pointed at nothing),
    // and each phase prints an elapsed-wall line so a drift toward a
    // budget is visible in run-tests output alone, before it ever becomes
    // a kill.
    const HB = String(HEADLESS_PHASE_BUDGET_MS);
    const BB = String(BROWSER_PHASE_BUDGET_MS);
    assert.ok(new RegExp(`run-tests: headless phase \\u2014 \\d+ files, --test-concurrency=\\d+, budget ${HB} ms, suites: core/probe-headless\\.test\\.ts`, "u").test(out), "the headless start line names its suite files and prints the budget it enforces (mutation: restore the count-only start line and this arm reddens — a bounded red must point at the suites that were running)");
    assert.ok(new RegExp(`run-tests: browser-QA \\(cap 1 of 1 suites, \\d+ cores\\) phase \\u2014 \\d+ files, --test-concurrency=1, budget ${BB} ms, suites: tools/probe-browser\\.test\\.ts`, "u").test(out), "the browser-QA start line names its suite files too (the browser-QA prefix stays pinned above by the label arms — the rework may enrich the line, never rename the tier)");
    assert.ok(new RegExp(`run-tests: headless phase \\u2014 elapsed \\d+ ms of ${HB} ms budget`, "u").test(out), "the headless phase prints its elapsed wall (mutation: drop the elapsed line and future regressions stop being attributable from the run-tests output alone — this arm reddens)");
    assert.ok(new RegExp(`run-tests: browser-QA .* elapsed \\d+ ms of ${BB} ms budget`, "u").test(out), "and the browser-QA phase prints its elapsed wall against its own budget");
    const argvLines = readFileSync(path.join(scratch, "rtx-argv.log"), "utf8").trim().split(/\r?\n/u);
    assert.equal(argvLines.length, 2, `exactly two node --test children ran, one probe each (found ${String(argvLines.length)})`);
    const cores = os.availableParallelism();
    assert.ok(argvLines[0].startsWith("H ") && argvLines[0].includes(`--test-concurrency=${String(headlessConcurrency(cores))}`), `the headless-phase child's OWN execArgv carries its cap (node default, not the tier cap): ${String(argvLines[0])}`);
    assert.ok(argvLines[1].startsWith("B ") && argvLines[1].includes(`--test-concurrency=${String(browserTierConcurrency(cores))}`), `the browser-QA-phase child's OWN execArgv carries the tier cap (never node's default): ${String(argvLines[1])}`);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

test("npm test names the orchestrator and the orchestrator carries both phases as node --test spawns over the SAME five census globs the single-line script ran (the bootstrap pin moved its body here — thin here is thin in CI)", () => {
  const pkg = JSON.parse(readFileSync(path.join(REPO, "package.json"), "utf8")) as { scripts: Record<string, string> };
  assert.equal(pkg.scripts["test"], "node tools/run-tests.mjs", "`npm test` hands the census to the arrangement");
  const src = readFileSync(path.join(REPO, "tools", "run-tests.mjs"), "utf8");
  assert.ok(src.includes('"--test"'), "both phases spawn node --test");
  assert.ok(src.includes("--test-concurrency="), "the cap is passed as node's own tier flag");
  assert.deepEqual(
    TEST_PATTERNS,
    ["core/**/*.test.ts", "ci/**/*.test.ts", "tools/**/*.test.ts", "games/**/*.test.js", "services/**/*.test.ts"],
    "the orchestrator covers the SAME five globs the single-line script did — no tier may shrink the suite tree",
  );
});

test("the per-phase wall-clock budgets are exported, ride the phases, and sit AT OR ABOVE the recorded slow-but-alive worst (DW-144's direction law — a budget must kill only the straggler class, never a phase that would have finished): headless >= 750_000 ms (recorded census legsum 12.5 min at concurrency 8, local repro TAP), browser-QA >= 720_000 ms (recorded serial legsum 12.0 min — at the cap-1 tier law legsum IS the phase wall) and >= 2x boot A's measured CI-shape 392 s; the env knobs (RUN_TESTS_HEADLESS_BUDGET_MS / RUN_TESTS_BROWSER_BUDGET_MS) swap in positive integers only — bare-digit text, never a 0 (a 0 timeout means UNBOUNDED at spawnSync, the exact 15-20-min anonymous-stall class this rework closes) and never parseInt PREFIX-LENIENT garbage (DW-164: '1e6' or '900k' would misread as a 1/900 ms budget and red a healthy phase — a direction-law violation in the other direction) (mutation: delete a budget field from phasesFor, shrink a default under the recorded worst, or let a 0/garbage/prefix-lenient override through the budgetFromEnv gate, and this leg reddens)", () => {
  assert.ok(HEADLESS_PHASE_BUDGET_MS >= 750_000, `headless budget ${String(HEADLESS_PHASE_BUDGET_MS)} ms under the recorded 750 s census legsum would red a slow-but-alive census as a timeout (DW-144's direction law)`);
  assert.ok(BROWSER_PHASE_BUDGET_MS >= 720_000, `browser-QA budget ${String(BROWSER_PHASE_BUDGET_MS)} ms under the recorded 720 s serial legsum would red a slow-but-alive tier`);
  assert.ok(BROWSER_PHASE_BUDGET_MS >= 2 * 392_000, `browser-QA budget under 2x boot A's CI-shape 392 s would red stacked slow-but-alive boots (the DW-153-class boots this tier owns)`);
  const phases = phasesFor({ browser: ["b.test.ts"], headless: ["h.test.ts"] }, 2, {});
  assert.equal(phases[0].budget, HEADLESS_PHASE_BUDGET_MS, "the headless phase carries the exported headless budget (the spawn reads THIS figure)");
  assert.equal(phases[1].budget, BROWSER_PHASE_BUDGET_MS, "the browser-QA phase carries the exported browser budget");
  assert.equal(phaseBudgets({ RUN_TESTS_BROWSER_BUDGET_MS: "1000" }).browser, 1_000, "the env knob overrides for a positive integer (the kill arm below exercises a tiny budget without waiting out the real one)");
  assert.equal(phaseBudgets({ RUN_TESTS_BROWSER_BUDGET_MS: "0" }).browser, BROWSER_PHASE_BUDGET_MS, "0 never reaches spawnSync (timeout 0 = UNBOUNDED there — the stall class returns if this slips)");
  assert.equal(phaseBudgets({ RUN_TESTS_HEADLESS_BUDGET_MS: "not-a-number" }).headless, HEADLESS_PHASE_BUDGET_MS, "a garbage override falls back to the default, it never reaches the spawn");
  // DW-164: parseInt's PREFIX LENIENCY read "1e6" as 1 ms and "900k" as 900 —
  // a misread tiny budget reddens a healthy phase as a timeout, the exact
  // DW-144 direction-law violation the positive-int claim exists to prevent.
  assert.equal(phaseBudgets({ RUN_TESTS_HEADLESS_BUDGET_MS: "1e6" }).headless, HEADLESS_PHASE_BUDGET_MS, "\"1e6\" is NOT the 1 ms parseInt would have taken it for — prefix garbage falls back");
  assert.equal(phaseBudgets({ RUN_TESTS_BROWSER_BUDGET_MS: "900k" }).browser, BROWSER_PHASE_BUDGET_MS, "\"900k\" is NOT 900 ms — the digits-only gate, not parseInt prefix-matching, decides");
  assert.equal(phaseBudgets({ RUN_TESTS_BROWSER_BUDGET_MS: "+2000" }).browser, BROWSER_PHASE_BUDGET_MS, "a signed override is rejected too — the knob grammar is bare digits");
});

test("the EXECUTED orchestrator KILLS a phase that outlives its budget and the red is NAMED — on the shape THIS platform produces (the 2400 s anonymous exit-124 class ends here): scratch mini-repo — one green headless probe plus ONE browser-tier probe whose test awaits a 15 s timer; spawn the REAL tools/run-tests.mjs with RUN_TESTS_BROWSER_BUDGET_MS=2000 (NODE_TEST_CONTEXT stripped; hermetic like the sibling end-to-end arm — BOTH budget knobs are deleted from the child env first so no box-level value leaks, the one override this arm needs is scoped to the browser tier of THIS spawn) — the orchestrator kills the over-living phase child, the red line names the browser-QA phase, the 2 s budget and the hung suite FILE, the elapsed-wall line still printed, and the orchestrator exits red (exit 1 = one red phase). The named-red asserts read the KILL CLASS, not the platform's exit shape: the kill line fires whenever elapsed >= budget, so it must appear both when the killed child reports a signal (Windows TerminateProcess, POSIX untrapped) and when it traps the signal and exits NUMERIC after the deadline (the Linux node --test shape of CI run 48755334669 — this box cannot produce that shape, so the executed arm proves the class on this box's shape, the classifier table arm below proves the SAME named line on the other shape, and the next CI push re-judges the Linux half end-to-end). POSIX additionally reaps the killed child's whole process group (grouped spawn options below); on Windows the kill reaches the direct child only and the probe's own bounded 15 s timer lets its test child self-clean — no stranded process on the box (mutation: revert the named-branch gate to the res.status === null SHAPE test and the classifier arm's numeric-after-deadline row reddens on this box — CI run 48755334669 is that mutation's witnessed red; drop the timeout from main()'s spawnSync and this arm parks until the leg's own spawnSync cap fires — the anonymous stall shape; strip the suite files or the budget figure from the kill line and the named-red asserts redden)", { timeout: 90_000 }, () => {
  const LAUNCH_SEAM = "chrome" + ".mjs"; // built, never literal — the tier law must not classify this pin file (see legs 1-2)
  const scratch = mkdtempSync(path.join(os.tmpdir(), "run-tests-budget-pin-"));
  try {
    mkdirSync(path.join(scratch, "core"), { recursive: true });
    mkdirSync(path.join(scratch, "tools", "browser"), { recursive: true });
    copyFileSync(path.join(REPO, "tools", "run-tests.mjs"), path.join(scratch, "tools", "run-tests.mjs"));
    writeFileSync(path.join(scratch, "tools", "browser", LAUNCH_SEAM), "export const launch = () => undefined;\n");
    writeFileSync(path.join(scratch, "core", "probe-quick.test.ts"), 'import test from "node:test";\ntest("rtx quick probe", () => {});\n');
    writeFileSync(path.join(scratch, "tools", "probe-hang.test.ts"), `import { launch } from "./browser/${LAUNCH_SEAM}";\nimport test from "node:test";\ntest("rtx hang probe", async () => { await new Promise((r) => setTimeout(r, 15_000)); });\n`);
    const budgetEnv = { ...process.env, RUN_TESTS_BROWSER_BUDGET_MS: "2000" };
    delete budgetEnv.NODE_TEST_CONTEXT; // same nested-runner refusal as the arm above
    delete budgetEnv.RUN_TESTS_HEADLESS_BUDGET_MS; // hermetic law (DW-165's shape): the sibling arm deletes BOTH knobs — a box-level headless override must not steer this arm's headless phase, and its own browser override is set explicitly AFTER the delete so the value here is this arm's, not the box's
    const res = spawnSync(process.execPath, [path.join(scratch, "tools", "run-tests.mjs")], { cwd: scratch, encoding: "utf8", timeout: 60_000, env: budgetEnv });
    assert.ok(res.error == null, `the arm's own 60 s spawnSync cap was never the killer — the orchestrator exited on its OWN budget (error: ${String(res.error)}) (this is the anti-anonymous-stall arm: mutation: drop the timeout from main()'s spawnSync and THIS assert reddens at ETIMEDOUT)`);
    assert.equal(res.status, 1, `exactly one red phase -> orchestrator exit 1 (status ${String(res.status)}, stderr: ${String(res.stderr)})`);
    const out = String(res.stdout);
    const err = String(res.stderr);
    assert.ok(new RegExp(`run-tests: headless phase \\u2014 elapsed \\d+ ms of ${String(HEADLESS_PHASE_BUDGET_MS)} ms budget`, "u").test(out), "the headless phase ran green first and printed its elapsed line against the EXPORTED headless budget (the kill is scoped to the browser-QA phase, budget override is scoped to the tier)");
    assert.ok(out.includes("run-tests: browser-QA"), "the browser-QA phase started");
    assert.ok(err.includes("KILLED"), `the red line marks the kill LOUDLY (stderr: ${err})`);
    assert.ok(err.includes("2000 ms wall-clock budget"), "the kill line names the budget that expired (the phase object's own budget — the tiny override, not the exported default — rides the line)");
    assert.ok(err.includes("browser-QA"), "the kill line names the PHASE");
    assert.ok(err.includes("probe-hang.test.ts"), "the kill line names the SUITE FILE the phase was running (a bounded red must point at the suite, never at a file count)");
    assert.match(err, /run-tests: 1 phase\(s\) RED \(exit 1\)/u, "the whole run exits red on the killed phase");
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

test("the kill-class classifier is the WALL CLOCK, never the exit shape (DW-161/HIGH-1: CI run 48755334669 killed the browser-QA phase at 1500000 ms, the trapped-SIGTERM runner exited NUMERIC 1 after the deadline, and the status===null gate fell through to an anonymous red): phaseKillClass classifies by elapsed >= budget FIRST — the signal shape (status null, signal set), the numeric-after-deadline shape this Windows box cannot produce but Linux does, and a spawn-error landing on the deadline all mean killed-at-budget; the elapsed === budget boundary is killed (spawnSync kills AT expiry). Distinct causes stay distinct (DW-144 attribution law cuts both ways): a no-status death UNDER budget (OOM SIGKILL) is died-outside-budget — it must name the signal, never the budget — an under-budget spawn failure is spawn-error, and only a numeric exit under budget is the plain exit-status red — with ONE carve-out at the deadline: status 0 there is a phase that VERDICTED green on its own (a killed child never exits 0), classified exit-status so no kill sentence prints for a green phase; main()'s group reap still cleans it. (mutation: gate the classifier on res.status === null instead of the elapsed wall (the iteration-2 shape test) and the numeric-after-deadline arm reddens; swap died-outside-budget into the budget wording and the OOM-row arms reddens; drop the status !== 0 guard and the green-at-deadline row reddens)", () => {
  const BUDGET = 1_500_000;
  assert.equal(phaseKillClass({ status: null, signal: "SIGTERM", error: undefined }, 1_500_116, BUDGET), "killed-at-budget", "the POSIX signal shape over the deadline is a budget kill");
  assert.equal(phaseKillClass({ status: null, signal: null, error: undefined }, 1_500_116, BUDGET), "killed-at-budget", "even a no-status no-signal oddity past the deadline is the kill (elapsed is the proof)");
  assert.equal(phaseKillClass({ status: 1, signal: null, error: undefined }, 1_500_116, BUDGET), "killed-at-budget", "the Linux node --test shape: trapped SIGTERM, numeric exit AFTER the deadline — the exact shape of CI run 48755334669 that fell through the old status===null gate anonymous");
  assert.equal(phaseKillClass({ status: null, signal: null, error: new Error("ETIMEDOUT") }, 1_500_116, BUDGET), "killed-at-budget", "a spawnSync timeout landing in res.error on some platform still names the budget kill, not a spawn failure");
  assert.equal(phaseKillClass({ status: null, signal: "SIGTERM", error: undefined }, BUDGET, BUDGET), "killed-at-budget", "the boundary: elapsed === budget IS killed (spawnSync kills AT expiry)");
  assert.equal(phaseKillClass({ status: null, signal: "SIGKILL", error: undefined }, 12_345, BUDGET), "died-outside-budget", "an OOM-class SIGKILL UNDER the budget is NOT a budget kill — the line must name the signal, never blame the budget");
  assert.equal(phaseKillClass({ status: null, signal: null, error: new Error("spawn ENOENT") }, 12, BUDGET), "spawn-error", "an under-budget spawn failure names its error and the files it was meant to run");
  assert.equal(phaseKillClass({ status: 1, signal: null, error: undefined }, 120_000, BUDGET), "exit-status", "a numeric red UNDER the budget is the plain suite-fail red — no kill line");
  assert.equal(phaseKillClass({ status: 0, signal: null, error: undefined }, 60_000, BUDGET), "exit-status", "a green phase stays out of every kill branch");
  assert.equal(phaseKillClass({ status: 0, signal: null, error: undefined }, 1_500_412, BUDGET), "exit-status", "GREEN AT the deadline is still green — a killed child never exits 0, so status 0 past the deadline means the phase VERDICTED itself and the elapsed line + the group reap own the residue (no 'trapped the kill signal and exited with status 0' gibberish may ever print)");
});

test("the RED attribution wording is CLASS-GATED, not one blanket sentence (MED-1/DW-144 attribution law): phaseRedLine gives the budget sentence ONLY to the killed-at-budget class — the OOM-class no-status death UNDER budget names its signal and the suite files and states it was NOT a budget kill (a blanket 'KILLED at its budget' there sends the next debug session down the stall path), an under-budget spawn failure names its error and the files it was meant to run, and a plain numeric red (green or suite-fail under budget) gets NO red line from the formatter at all — the phase-count summary carries those. Every line names the PHASE and the suite FILES and the no-status-no-signal oddity prints 'no signal reported', never the cosmetic 'signal null' (mutation: print the budget sentence for the died-outside-budget class too and the OOM-row arms reddens; strip the phase label from the OOM or spawn-error line and that arm reddens — the wording must attribute the class and the phase, not decorate)", () => {
  const phase = { label: "browser-QA (cap 1 of 2 suites, 8 cores)", files: ["tools\\probe-hang.test.ts", "tools\\other.test.ts"] };
  const BUDGET = 1_500_000;
  const killed = phaseRedLine("killed-at-budget", phase, { status: null, signal: "SIGKILL", error: undefined }, BUDGET);
  assert.ok(killed != null && killed.includes("KILLED") && killed.includes(`${String(BUDGET)} ms wall-clock budget`) && killed.includes("tools/probe-hang.test.ts"), "the budget kill names KILLED, the budget, and the suite files (posix separators in the line, per the rel() convention): " + String(killed));
  const trapped = phaseRedLine("killed-at-budget", phase, { status: 1, signal: null, error: undefined }, BUDGET);
  assert.ok(trapped != null && trapped.includes("KILLED") && trapped.includes("status 1") && trapped.includes("trapped the kill signal"), "the numeric-after-deadline shape says the wall clock proved the kill, not the exit shape: " + String(trapped));
  const oom = phaseRedLine("died-outside-budget", phase, { status: null, signal: "SIGKILL", error: undefined }, BUDGET);
  assert.ok(oom != null && oom.includes(phase.label) && oom.includes("SIGKILL") && oom.includes("tools/probe-hang.test.ts") && oom.includes("not a budget kill") && !/was KILLED/u.test(oom), "the OOM-class death names the PHASE, its signal and the files, states it was NOT a budget kill, and never claims a kill-at-budget: " + String(oom));
  const noSignal = phaseRedLine("died-outside-budget", phase, { status: null, signal: null, error: undefined }, BUDGET);
  assert.ok(noSignal != null && noSignal.includes("no signal reported") && !noSignal.includes("signal null"), "the no-status-no-signal oddity says so plainly — never the cosmetic 'signal null': " + String(noSignal));
  const spawnFail = phaseRedLine("spawn-error", phase, { status: null, signal: null, error: new Error("spawn ENOENT") }, BUDGET);
  assert.ok(spawnFail != null && spawnFail.includes(phase.label) && spawnFail.includes("spawn ENOENT") && spawnFail.includes("tools/probe-hang.test.ts") && !spawnFail.includes("KILLED"), "a spawn failure names the PHASE, its error and the files it was meant to run: " + String(spawnFail));
  assert.equal(phaseRedLine("exit-status", phase, { status: 1, signal: null, error: undefined }, BUDGET), null, "a numeric suite-fail red under budget gets no red line from the formatter — the phase-count summary carries it");
  assert.equal(phaseRedLine("exit-status", phase, { status: 0, signal: null, error: undefined }, BUDGET), null, "a green phase gets no line at all");
});

test("the phase spawn options branch by platform ON PURPOSE: the budget timeout rides EVERY platform with stdio inherit, POSIX detaches the phase child into its own process group (so the budget kill can be widened with process.kill(-pid) to the stdio-inherited grandchildren — the wedged Chrome/vite children that survive a direct-child kill and keep a CI step's streams open past the red), and win32 does NOT detach (Windows has no negative-pid group kill — the direct-child kill is the whole reach there, and the browser-QA suites' own suite-close reap law covers their children; this is the stated parity limit, not an oversight) (mutation: drop the detached POSIX branch and the linux arm reddens — the wedge class survives its own guard one level below the kill; detach unconditionally and the win32 arm reddens — the line would claim a group kill Windows cannot do)", () => {
  const posix = phaseSpawnOptions(900_000, "linux");
  assert.equal(posix.timeout, 900_000, "the budget rides the spawn on POSIX (spawnSync kills at expiry)");
  assert.equal(posix.stdio, "inherit", "the live room's output rides the parent's streams on every platform");
  assert.equal(posix.detached, true, "POSIX: the phase child leads its own process group — the group-reap precondition");
  const win = phaseSpawnOptions(900_000, "win32");
  assert.equal(win.timeout, 900_000, "the budget rides the spawn on Windows too");
  assert.equal("detached" in win, false, "win32: NO detach — no negative-pid kill exists there; the direct-child kill is the whole reach (stated Windows half of MED-2)");
  assert.equal(phaseSpawnOptions(1_000).detached === true, process.platform !== "win32", "the default follows the host platform — detached on POSIX, absent on win32 (main() spawns with exactly these options)");
});
