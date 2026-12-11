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

import { BROWSER_PHASE_BUDGET_MS, HEADLESS_PHASE_BUDGET_MS, browserTierConcurrency, headlessConcurrency, isBrowserTierSource, partition, phaseBudgets, phaseSpawnArgs, phasesFor, TEST_PATTERNS } from "./run-tests.mjs";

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
    // Attribution arms (Story 3.17 rework iteration 2): the start line NAMES the
    // phase's suite files and its wall budget (the old line printed only a
    // count — a bounded red then pointed at nothing), and each phase prints an
    // elapsed-wall line so a drift toward a budget is visible in run-tests
    // output alone, before it ever becomes a kill.
    assert.ok(/run-tests: headless phase — \d+ files, --test-concurrency=\d+, budget 900000 ms, suites: core\/probe-headless\.test\.ts/u.test(out), "the headless start line names its suite files and prints the budget it enforces (mutation: restore the count-only start line and this arm reddens — a bounded red must point at the suites that were running)");
    assert.ok(/run-tests: browser-QA \(cap 1 of 1 suites, \d+ cores\) phase — \d+ files, --test-concurrency=1, budget 1500000 ms, suites: tools\/probe-browser\.test\.ts/u.test(out), "the browser-QA start line names its suite files too (the browser-QA prefix stays pinned above by the label arms — the rework may enrich the line, never rename the tier)");
    assert.ok(/run-tests: headless phase — elapsed \d+ ms of 900000 ms budget/u.test(out), "the headless phase prints its elapsed wall (mutation: drop the elapsed line and future regressions stop being attributable from the run-tests output alone — this arm reddens)");
    assert.ok(/run-tests: browser-QA .* elapsed \d+ ms of 1500000 ms budget/u.test(out), "and the browser-QA phase prints its elapsed wall against its own budget");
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

test("the per-phase wall-clock budgets are exported, ride the phases, and sit AT OR ABOVE the recorded slow-but-alive worst (DW-144's direction law — a budget must kill only the straggler class, never a phase that would have finished): headless >= 750_000 ms (recorded census legsum 12.5 min at concurrency 8, local repro TAP), browser-QA >= 720_000 ms (recorded serial legsum 12.0 min — at the cap-1 tier law legsum IS the phase wall) and >= 2x boot A's measured CI-shape 392 s; the env knobs (RUN_TESTS_HEADLESS_BUDGET_MS / RUN_TESTS_BROWSER_BUDGET_MS) swap in positive integers only — 0 or garbage never reaches spawnSync, where a 0 timeout means UNBOUNDED, the exact 15-20-min anonymous-stall class this rework closes (mutation: delete a budget field from phasesFor, shrink a default under the recorded worst, or let a 0/garbage override through phaseBudgets, and this leg reddens)", () => {
  assert.ok(HEADLESS_PHASE_BUDGET_MS >= 750_000, `headless budget ${String(HEADLESS_PHASE_BUDGET_MS)} ms under the recorded 750 s census legsum would red a slow-but-alive census as a timeout (DW-144's direction law)`);
  assert.ok(BROWSER_PHASE_BUDGET_MS >= 720_000, `browser-QA budget ${String(BROWSER_PHASE_BUDGET_MS)} ms under the recorded 720 s serial legsum would red a slow-but-alive tier`);
  assert.ok(BROWSER_PHASE_BUDGET_MS >= 2 * 392_000, `browser-QA budget under 2x boot A's CI-shape 392 s would red stacked slow-but-alive boots (the DW-153-class boots this tier owns)`);
  const phases = phasesFor({ browser: ["b.test.ts"], headless: ["h.test.ts"] }, 2, {});
  assert.equal(phases[0].budget, HEADLESS_PHASE_BUDGET_MS, "the headless phase carries the exported headless budget (the spawn reads THIS figure)");
  assert.equal(phases[1].budget, BROWSER_PHASE_BUDGET_MS, "the browser-QA phase carries the exported browser budget");
  assert.equal(phaseBudgets({ RUN_TESTS_BROWSER_BUDGET_MS: "1000" }).browser, 1_000, "the env knob overrides for a positive integer (the kill arm below exercises a tiny budget without waiting out the real one)");
  assert.equal(phaseBudgets({ RUN_TESTS_BROWSER_BUDGET_MS: "0" }).browser, BROWSER_PHASE_BUDGET_MS, "0 never reaches spawnSync (timeout 0 = UNBOUNDED there — the stall class returns if this slips)");
  assert.equal(phaseBudgets({ RUN_TESTS_HEADLESS_BUDGET_MS: "not-a-number" }).headless, HEADLESS_PHASE_BUDGET_MS, "a garbage override falls back to the default, it never reaches the spawn");
});

test("the EXECUTED orchestrator KILLS a phase that outlives its budget and the red is NAMED (the 2400 s anonymous exit-124 class ends here): scratch mini-repo — one green headless probe plus ONE browser-tier probe whose test awaits a 15 s timer; spawn the REAL tools/run-tests.mjs with RUN_TESTS_BROWSER_BUDGET_MS=2000 (NODE_TEST_CONTEXT stripped, budget overrides scoped to this spawn's env) — the orchestrator kills the over-living phase child, the red line names the browser-QA phase, the 2 s budget and the hung suite FILE, the elapsed-wall line still printed, and the orchestrator exits red (exit 1 = one red phase) (asserts read the orchestrator's OWN stdout/stderr — main()'s own writes reach the captured pipe directly; the marker-file discipline above exists for TEST-child writes, which this arm never witnesses; the probe's own bounded 15 s timer lets the orphaned runner child self-clean — no stranded process on the box) (mutation: drop the timeout from main()'s spawnSync and this arm parks until the leg's own spawnSync cap fires — the anonymous stall shape; strip the suite files or the budget figure from the kill line and the named-red asserts redden)", { timeout: 90_000 }, () => {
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
    const res = spawnSync(process.execPath, [path.join(scratch, "tools", "run-tests.mjs")], { cwd: scratch, encoding: "utf8", timeout: 60_000, env: budgetEnv });
    assert.ok(res.error == null, `the arm's own 60 s spawnSync cap was never the killer — the orchestrator exited on its OWN budget (error: ${String(res.error)}) (this is the anti-anonymous-stall arm: mutation: drop the timeout from main()'s spawnSync and THIS assert reddens at ETIMEDOUT)`);
    assert.equal(res.status, 1, `exactly one red phase -> orchestrator exit 1 (status ${String(res.status)}, stderr: ${String(res.stderr)})`);
    const out = String(res.stdout);
    const err = String(res.stderr);
    assert.match(out, /run-tests: headless phase — elapsed \d+ ms of 900000 ms budget/u, "the headless phase ran green first and printed its elapsed line (the kill is scoped to the browser-QA phase, budget override is scoped to the tier)");
    assert.ok(out.includes("run-tests: browser-QA"), "the browser-QA phase started");
    assert.ok(err.includes("KILLED"), `the red line marks the kill LOUDLY (stderr: ${err})`);
    assert.ok(err.includes("2000 ms wall-clock budget"), "the kill line names the budget that expired");
    assert.ok(err.includes("browser-QA"), "the kill line names the PHASE");
    assert.ok(err.includes("probe-hang.test.ts"), "the kill line names the SUITE FILE the phase was running (a bounded red must point at the suite, never at a file count)");
    assert.match(err, /run-tests: 1 phase\(s\) RED \(exit 1\)/u, "the whole run exits red on the killed phase");
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});
