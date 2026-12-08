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
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ENTRY_TIMEOUT_MS } from "../core/entry.ts";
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

// --- boot-wait law anchor (Story 3.9 CI rework, DW-144 class) -------------
// The audit's boot leg waits for entry.phase() === "control". Its budget
// may never be tighter than the entry law it witnesses (core/entry.ts
// ENTRY_TIMEOUT_MS = 90_000 / ENTRY_TIMEOUT_TICKS = 5400): the census-1
// 30 000 was already below that law, and the 2-core CI boot of the
// two-Cabinet room ran past it (CI run 47872792173). The budget must ride
// the imported constant, never a hand-picked number.

test("boot-wait anchor: EVERY room-tier control-wait budget in tools/ IS the entry-law constant ENTRY_TIMEOUT_MS — the scan DISCOVERS the wait sites (the law, not a remembered census), every discovered site must carry a budget token (per-site arm: a multi-line, indirect, numeric or arithmetic call shape escapes the token grammar and reddens HERE at its own site), and the token must be the bare constant followed by its delimiter (no ENTRY_TIMEOUT_MS arithmetic, no renamed alias; the anchor file itself is excluded so its own grammar strings cannot pad the count) (mutation: swap ENTRY_TIMEOUT_MS at any wait site for a numeric literal, an alias, an arithmetic expression or a reflowed call and this pin reddens naming that site — re-witnessed at tools/report-loop-qa.test.ts with ENTRY_TIMEOUT_MS + 1_000; the CI-run witness is the boot leg's red under contention)", () => {
  const SELF = fileURLToPath(import.meta.url);
  const sites: string[] = [];
  const walk = (dir: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (p !== SELF && /\.(mjs|cjs|js|ts)$/.test(e.name) && readFileSync(p, "utf8").includes("entry.phase() === 'control'")) sites.push(p);
    }
  };
  walk(path.join(ROOT, "tools"));
  assert.ok(sites.length >= 3, `the scan must find the room-tier control-wait sites — found ${String(sites.length)} (${sites.join(", ")}); if the wait grammar was renamed, fix the scan with it or this anchor goes silently vacuous`);
  let tokens = 0;
  for (const site of sites) {
    const src = readFileSync(site, "utf8");
    let siteTokens = 0;
    for (const m of src.matchAll(/entry\.phase\(\) === 'control'",\s*([A-Za-z0-9_]+)(?=[,)])/gu)) {
      siteTokens += 1;
      tokens += 1;
      assert.equal(m[1], "ENTRY_TIMEOUT_MS", `${site}: the control-wait budget must ride the entry law (wall allowance never tighter than the ENTRY_TIMEOUT_MS it witnesses; Rule 2: no hand-picked census-1 budget survives)`);
    }
    assert.ok(siteTokens >= 1, `${site}: the grammar match found NO wait-budget token at this site — the call shape drifted (numeric/alias/arithmetic/reflowed budget) and the anchor would miss it; fix the scan with the grammar or ride the constant`);
  }
  assert.ok(tokens >= 3, `found ${String(tokens)} wait tokens across ${String(sites.length)} sites — the call-site grammar drifted, and this anchor would miss new sites`);
});

// --- framerate warmup anchor (Story 3.9 smoke rework iteration 3) ---------
// The 2000 ms rAF count must open only AFTER a discarded settle window: the
// 2026-12-08 smoke forensics measured the leg 2-5 fps under
// FRAMERATE_FLOOR_FPS=24 when a live room co-ran under census load
// (19.7/21.1 fps) or when the count opened mid page-settle. This anchor
// keeps the settle half; the tier cap in tools/run-tests.mjs (one live-
// room SUITE at a time) bounds the scheduling half at the tier, while one
// suite's own in-suite concurrency rides that suite's law. The window
// duration, the imported floor and the citation grammar are the leg's
// byte-stable law. Witness division, stated honestly: this pin is a
// source-grammar anchor (the boot-wait-anchor idiom) — on its own a gutted
// discard that left the pinned substrings in order would pass it; the
// semantic side is the leg's OWN settleMs guard in tools/l2-audit.mjs
// (the MEASURED settle elapsed must reach the named window — every audit
// run, incl. the executed smoke leg below, reddens the framerate leg
// itself if the discard stops running), and the citation arms below keep
// the citation witnessed even on a dist-less runner where the smoke leg
// loud-skips.

test("framerate warmup anchor: the framerate leg discards FRAMERATE_WARMUP_MS (a named constant >= 250 ms, never an in-script digit) of rAF frames BEFORE its 2000 ms count opens, the 2000 ms window, the fps >= FRAMERATE_FLOOR_FPS pass bar and the measured-fps-vs-floor citation grammar stay, and the leg carries its own EXECUTABLE settleMs >= FRAMERATE_WARMUP_MS guard — the citation pinned in the SOURCE so a dist-less runner witnesses it too (mutation: delete the settle wrapper — the settle-window EXISTENCE arm reddens, observed 'the leg opens its settle window before any measured rAF count'; an in-script reorder that opens the count before the settle setup reddens the ordering arm; strip 'vs floor' from the citation and the citation arm reddens; gut the settle wiring while every pinned substring stays in place — this anchor stays green BY DESIGN and the EXECUTED smoke leg below reddens at the settleMs guard, the pair closes the class from both sides)", () => {
  const src = readFileSync(AUDIT, "utf8");
  const warm = /const FRAMERATE_WARMUP_MS = (\d+);/u.exec(src);
  assert.ok(warm != null, "the settle window is a NAMED constant (the AUDIT_*_WAIT_MS posture), not an in-script digit");
  assert.ok(Number(warm[1]) >= 250, `FRAMERATE_WARMUP_MS must span boot/settle noise — got ${String(warm[1])} ms`);
  assert.equal((src.match(/performance\.now\(\) \+ \$\{String\(FRAMERATE_WARMUP_MS\)\}/gu) ?? []).length, 1, "the settle-window grammar stays UNIQUE — the ordering arm compares first occurrences and a second site would let it pair the wrong pair");
  const warmAt = src.indexOf("performance.now() + ${String(FRAMERATE_WARMUP_MS)}");
  assert.ok(warmAt >= 0, "the leg opens its settle window before any measured rAF count");
  assert.equal((src.match(/performance\.now\(\) - t0 < 2000/gu) ?? []).length, 1, "the 2000 ms count grammar stays UNIQUE — the window pin and the ordering arm must pair the right sites (mutation: copy the count grammar into another leg and this arm reddens naming the duplication)");
  const measureAt = src.indexOf("performance.now() - t0 < 2000");
  assert.ok(measureAt >= 0, "the measured window stays 2000 ms — the leg's pass law does not move");
  assert.ok(warmAt < measureAt, "the warmup precedes the count — an in-script reorder that opens the count before the settle setup reddens HERE");
  assert.match(src, /fps >= FRAMERATE_FLOOR_FPS/u, "the pass bar stays the imported tuning floor (DW-104 owner seat — this leg may not reroll it)");
  assert.match(src, /settleMs >= FRAMERATE_WARMUP_MS/u, "the leg EXECUTABLY refuses a gutted discard: settleMs is the MEASURED settle elapsed, and the shipped leg itself reddens if the discard stops running — that is what makes the executed smoke leg the semantic witness (mutation: gut the settle wiring keeping the grammar, and the executed-smoke leg below reddens at this guard while this anchor stays green)");
  assert.ok(src.includes("`measured ${fps.toFixed(1)} fps"), "the citation stays in the measured-fps grammar (green and red arms each carry it — each stripped alone reddens the arm or the smoke regex)");
  assert.ok(src.includes("vs floor ${String(FRAMERATE_FLOOR_FPS)}"), "the green citation names the floor it measured against (mutation: strip 'vs floor' and this arm reddens — headless, unlike the executed-smoke regex that loud-skips without dist/browser)");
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

// Outer budget vs the law-anchored inner one (DW-144 legibility): the boot
// leg can legitimately spend the arcadeDebug wait (20 s) plus the full entry
// law (ENTRY_TIMEOUT_MS), and the remaining four legs plus spawn need room —
// a wedge or a slow-but-alive boot must redden INSIDE the audit (naming the
// leg/command), never as an anonymous node:test timeout. Deriving the leg
// budget from the law keeps the two halves one budget (the entry.test.ts
// drift-guard idiom).
const SMOKE_LEG_TIMEOUT_MS = 20_000 + ENTRY_TIMEOUT_MS + 190_000;

test("executed smoke: --quick runs the boot/posture/framerate/screenshot/ax legs in a REAL headless browser over the REAL dist/ and prints L2 GREEN with the full 5-leg census (this also proves the harness leaves no process: the spawn RETURNS; mutation note (witness limit, measured 2026-12-07): the derived SMOKE_LEG_TIMEOUT_MS cannot be witnessed by shrinking it — spawnGate is SYNCHRONOUS, and a blocked event loop means node:test's timeout never fires mid-spawn (probed: a 5 000 ms budget still went green at 13.2 s, while an async probe with a 10 ms budget reds 'test timed out after 10ms'). The wedge bound therefore lives INSIDE the audit — the DW-144 per-command deadline, witnessed at the cdp tier — and the derived outer budget's law is the other direction: it must stay >= the boot law (20 s + ENTRY_TIMEOUT_MS + legs) so a slow-but-alive boot never reddens here as an anonymous timeout)", { timeout: SMOKE_LEG_TIMEOUT_MS }, (t) => {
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
  assert.match(run.stdout, /measured .* fps .* after \d+ ms discarded, settled \d+ ms\) vs floor 24/u, "the framerate row carries its measured number, the discarded window and the MEASURED settle elapsed (mutation: drop the settled figure from the green citation and this regex reddens — the settle guard above makes a gutted discard red the leg itself)");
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
