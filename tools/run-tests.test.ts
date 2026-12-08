// Story 3.9 (CI rework iteration 2): the pins behind tools/run-tests.mjs —
// the browser-QA tier arrangement. The CI law this enforces: two live-room
// suites never co-run on the 2-core runner class (run 47951715471's ~2.5-3
// ticks/s measurement is the price of letting them), and the tier is a LAW
// (the chrome.mjs launch seam), never a remembered file list. These legs
// run headless (tier law puts run-tests.test.ts itself in the headless
// phase — it spawns nothing here); the orchestrator's executed shape gets
// its own witness run at the verification record, not a nested census
// inside the census.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { browserTierConcurrency, headlessConcurrency, isBrowserTierSource, partition, phaseSpawnArgs, phasesFor, TEST_PATTERNS } from "./run-tests.mjs";

const REPO = path.resolve(import.meta.dirname, "..");
const rel = (f: string): string => path.relative(REPO, path.resolve(REPO, f)).replaceAll("\\", "/");

test("the two-phase partition is a LAWFUL cover of the SAME census: every file a TEST_PATTERN names lands in exactly one tier (union == the glob census, tiers disjoint) — the orchestrator may re-order when files run, never shrink or double what runs (mutation: drop a pattern from TEST_PATTERNS and this reds; mutation: run one flat node --test line and npm test no longer names this orchestrator — the bootstrap pin reddens)", () => {
  const { all, browser, headless } = partition(REPO);
  assert.ok(all.length >= 50, `the census walk discovers a real suite tree (found ${String(all.length)} files)`);
  assert.equal(browser.length + headless.length, all.length, "the two tiers are a disjoint cover of the glob census — no file dropped, none doubled");
  assert.ok(browser.length >= 5, `the browser-QA tier discovers the live-room suites by the import law (found ${String(browser.length)}: ${browser.map(rel).join(", ")})`);
  const tier = new Set(browser.map(rel));
  // The run-47951715471 class: every suite that boots a live Chrome room
  // (or drives one through CDP) must be in the capped tier, named here.
  for (const f of [
    "tools/wake-room-qa.test.ts",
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

test("the concurrency law: the 2-core CI class runs the browser-QA tier ONE suite at a time — never two live rooms on the same 2 cores — while the headless census keeps node's own default; the cap never reaches 0", () => {
  assert.equal(browserTierConcurrency(2), 1, "2-core runner class: one live room at a time (the run 47951715471 class — both attempts measured ~2.5-3 ticks/s with the tier shared)");
  assert.equal(browserTierConcurrency(4), 1, "4 cores is not yet two 4-core live rooms");
  assert.equal(browserTierConcurrency(8), 2, "8-core dev box: the witnessed healthy two-live-room posture");
  assert.equal(browserTierConcurrency(1), 1, "a single core still runs the tier — serialized, never starved");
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
  assert.deepEqual(
    phaseSpawnArgs(phases[1], ["--test-name-pattern", "x"]),
    ["--test", "--test-concurrency=1", "--test-name-pattern", "x", "b1.test.ts", "b2.test.ts"],
    "the cap rides the SPAWN argv (not just the label), extras ride verbatim, files come last",
  );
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
