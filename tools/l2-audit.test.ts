// Story 3.7 (AD-8 L2, gate grammar): the audit's OWN test tier — the pure
// laws of tools/l2-audit.mjs (colour parsing, WCAG ratio, boolean-flip
// flash counting) pinned headless, the gate GRAMMAR pinned by spawning the
// real CLI on its usage/missing-dist edges (exit 2 lines naming what they
// name), and one EXECUTED smoke leg: the --quick subset booted in a real
// headless browser over the real dist/. The smoke leg is what proves the
// harness itself is not vacuous: on a machine with a browser it MUST run
// (a skip is loud, with the reason; this machine has one); on a machine
// with no dist/ it says so loudly rather than passing quietly.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { contrastRatio, flipsPerSecond, parseRgb } from "./l2-audit.mjs";
import { discoverBrowser } from "./browser/chrome.mjs";
import { spawnGate } from "./spawn-retry.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const AUDIT = path.join(ROOT, "tools", "l2-audit.mjs");

// --- pure laws ---------------------------------------------------------------

test("parseRgb: the computed-style colour forms parse; anything else answers null (the contrast leg then goes red LOUDLY instead of comparing undefined)", () => {
  assert.deepEqual(parseRgb("rgb(12, 34, 56)"), [12, 34, 56]);
  assert.deepEqual(parseRgb("rgba(1, 2, 3, 0.5)"), [1, 2, 3]);
  assert.deepEqual(parseRgb("rgb(1 2 3)"), [1, 2, 3], "the modern space-separated form");
  assert.equal(parseRgb("currentColor"), null);
  assert.equal(parseRgb(""), null);
});

test("contrastRatio: WCAG numbers — black/white is exactly 21, same colour is exactly 1, and the mid pair lands where the WCAG worked examples say (the 4.5 site floor is arithmetic, not vibes)", () => {
  assert.equal(contrastRatio([255, 255, 255], [0, 0, 0]), 21);
  assert.equal(contrastRatio([0, 0, 0], [255, 255, 255]), 21, "symmetric");
  assert.equal(contrastRatio([120, 120, 120], [120, 120, 120]), 1);
  // The canonical WCAG example: #777777 on #FFFFFF is 4.48 (just under the
  // body-text floor) — the ratio function's calibration pin.
  const r = contrastRatio([0x77, 0x77, 0x77], [255, 255, 255]);
  assert.ok(r > 4.4 && r < 4.5, `#777 on #fff is 4.48 (got ${r.toFixed(3)})`);
});

test("flipsPerSecond: only DISCRETE boolean flips count — a steady series and a continuous one-sample-per-frame swell measure 0, alternating flags measure exactly the flip count over the span (the shipped pulse law can never cross the flash ceiling; a real strobe measures its own rate)", () => {
  assert.equal(flipsPerSecond([true, true, true], 1), 0);
  assert.equal(flipsPerSecond([true], 3), 0);
  assert.equal(flipsPerSecond([true, false, true, false], 1), 3, "3 flips in 1 s");
  assert.equal(flipsPerSecond([true, false, true, false], 2), 1.5, "rate, not count");
  assert.equal(flipsPerSecond([true, false], 0), 0, "no span, no rate");
  // The ceiling law end-to-end: the shipped glow pulse crosses the lit
  // threshold ONCE per swell — flags [F,T,T,T,F] (one swell) is 2 flips.
  assert.equal(flipsPerSecond([false, true, true, true, false], 4), 0.5, "one swell = one on + one off");
});

// --- gate grammar (spawned: exit 2 usage edges, never a silent anything) ----

test("usage grammar (spawned): a flag without its value and an unknown --browser exit 2 with the USAGE line; missing dist/ exits 2 NAMING the build step (red=1, green=0, usage=2 — the audit is a gate)", () => {
  const noValue = spawnGate(AUDIT, ["--root"]);
  assert.equal(noValue.status, 2);
  assert.match(noValue.stderr, /--root requires a value/u);

  const badBrowser = spawnGate(AUDIT, ["--root", ROOT, "--browser", "firefox"]);
  assert.equal(badBrowser.status, 2);
  assert.match(badBrowser.stderr, /--browser must be one of chrome, edge/u);

  const bare = mkdtempSync(path.join(os.tmpdir(), "arcade-l2-nodist-"));
  const noDist = spawnGate(AUDIT, ["--root", bare]);
  assert.equal(noDist.status, 2, "no dist/index.html -> usage 2 (not a red verdict — the bundle was never built)");
  assert.match(noDist.stderr, /npm run build/u);
});

// The browser-binary-missing row of the I/O matrix: this machine HAS both
// browsers, so the CLI can never be spawned into a real miss here — the
// miss CONDITION (discovery null) and the message CONTENT (every probed
// path named) are pinned behaviourally at the cdp.test.ts tier; this pin
// closes the wiring between them and the exit-2 grammar.
test("browser-miss wiring (I/O matrix row): the CLI's null-discovery branch answers probedPathsMessage THEN exit 2 — never a silent skip, never a fall-through into launch", () => {
  const src = readFileSync(AUDIT, "utf8");
  assert.match(
    src,
    /if \(browserPath == null\) \{[\s\S]{0,400}?probedPathsMessage\(\[browserKind\]\)[\s\S]{0,400}?process\.exit\(2\);/u,
    "the null-discovery branch must cite probedPathsMessage and exit 2 (usage) in that order (mutation: delete the branch and let launch() throw — the audit dies as a red verdict/stack, not the gate's exit 2, and this pin reddens)",
  );
});

// --- the executed smoke leg (this machine HAS a browser; the audit runs) ----

const haveBrowser = discoverBrowser("chrome") != null;
const haveDist = existsSync(path.join(ROOT, "dist", "index.html"));

test("executed smoke: --quick runs the boot/posture/framerate/screenshot/ax legs in a REAL headless browser over the REAL dist/ and prints L2 GREEN with the full 5-leg census (this also proves the harness leaves no process: the spawn RETURNS)", { timeout: 180_000 }, (t) => {
  if (!haveBrowser) {
    t.diagnostic("l2-audit smoke SKIPPED loudly: no Chrome/Edge binary found via the standard paths or ARCADE_CHROME — on a machine WITH a browser this leg must execute");
    return;
  }
  if (!haveDist) {
    t.diagnostic("l2-audit smoke SKIPPED loudly: dist/ is missing — run npm run build first (the audit audits the built bundle, never a source guess)");
    return;
  }
  const run = spawnGate(AUDIT, ["--root", ROOT, "--quick"]);
  assert.equal(run.status, 0, `quick audit must go GREEN\n${run.stderr}`);
  for (const leg of ["boot", "renderer-posture", "framerate", "screenshot-proxy", "ax-canvas-label"]) {
    assert.ok(run.stdout.includes(`l2-audit: ${leg}:`), `the ${leg} leg cited its measurement`);
  }
  assert.match(run.stdout, /L2 GREEN — 5 legs \(quick smoke subset\)/u, "the quick census executed exactly the five expected legs");
  assert.match(run.stdout, /measured .* fps .* vs floor 24/u, "the framerate row carries its measured number");
  assert.match(run.stdout, /headless.*node/u, "every measurement names its environment");
});

test("executed red grammar (spawned): a dist/ that boots but never reaches arcadeDebug exits 1 and names the leg (boot) + the wait that failed — the I/O matrix's boot-throw evidence line, witnessed against a planted page", { timeout: 120_000, skip: !haveBrowser }, () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "arcade-l2-dead-"));
  mkdirSync(path.join(dir, "dist"));
  writeFileSync(path.join(dir, "dist", "index.html"), "<!doctype html><html><body>no bundle</body></html>");
  const run = spawnGate(AUDIT, ["--root", dir, "--quick"]);
  assert.equal(run.status, 1, "a page that never boots is a RED verdict, not a usage error");
  assert.match(run.stderr, /l2-audit: boot: L2 red/u);
  assert.match(run.stderr, /not reached within/u);
  assert.match(run.stderr, /legs executed before the red: 0 of 5/u, "the census prints what ran when the red landed");
});
