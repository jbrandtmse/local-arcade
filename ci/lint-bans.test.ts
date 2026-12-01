// AC7 pinning: sim-path lint bans fail each banned API fixture naming rule +
// location, pass clean sources, and stay scoped to games/*/sim/**.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const SCRIPT = path.resolve(import.meta.dirname, "lint-bans.mjs");
const REPO = path.resolve(import.meta.dirname, "..");

function run(rootDir: string): { ok: boolean; stderr: string } {
  try {
    execFileSync(process.execPath, [SCRIPT, "--root", rootDir], { encoding: "utf8" });
    return { ok: true, stderr: "" };
  } catch (err) {
    const e = err as { status?: number; stderr?: string };
    return { ok: false, stderr: e.stderr ?? "" };
  }
}

function fixtureGames(files: Record<string, string>): string {
  const dir = mkdtempSync(path.join(tmpdir(), "lint-bans-"));
  for (const [rel, text] of Object.entries(files)) {
    const full = path.join(dir, rel);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, text);
  }
  return dir;
}

test("every banned API in a sim path goes red, naming rule and location", () => {
  const dir = fixtureGames({
    "games/rand/sim/r.js": "export function createSim() { return Math.random(); }\n",
    "games/time/sim/t.js": "const a = Date.now(); const b = performance.now(); export { a, b };\n",
    "games/trig/sim/m.js": "export const s = Math.sin(1);\nexport const p = Math.pow(2, 8);\n",
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  assert.ok(result.stderr.includes("no-math-random"), "Math.random rule");
  assert.ok(result.stderr.includes("no-date-now"), "Date.now rule");
  assert.ok(result.stderr.includes("no-performance-now"), "performance.now rule");
  assert.ok(result.stderr.includes("no-engine-transcendental (Math.sin"), "Math.sin rule");
  assert.ok(result.stderr.includes("no-engine-transcendental (Math.pow"), "Math.pow rule");
  assert.match(result.stderr, /games[/\\]rand[/\\]sim[/\\]r\.js:1:/); // location cited
  assert.match(result.stderr, /games[/\\]time[/\\]sim[/\\]t\.js:1:/);
});

test("all nine engine transcendentals are banned", () => {
  const dir = fixtureGames({
    "games/trigs/sim/all.js":
      "const x = [Math.sin, Math.cos, Math.tan, Math.asin, Math.acos, Math.atan2, Math.pow, Math.exp, Math.log];\nexport default x;\n",
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  for (const fn of ["sin", "cos", "tan", "asin", "acos", "atan2", "pow", "exp", "log"]) {
    assert.ok(result.stderr.includes(`no-engine-transcendental (Math.${fn}`), `missing ban: ${fn}`);
  }
});

// DW-8 (Story 3.2): the transcendental ban set widened with the ECMA
// implementation-approximated Math functions — atan/log2/log10/hypot/cbrt/
// expm1/log1p/sinh/cosh/tanh/asinh/acosh/atanh join the nine spine-named
// ones, one citation per use, sim half only (the shipped presentation
// adapter legitimately uses engine Math — the widened both-halves posture
// would red it, so the Math surface stays sim-scoped).
test("DW-8: the 13 ECMA-approximated Math functions go red per use in the sim half; presentation Math stays green", () => {
  const fns = ["atan", "log2", "log10", "hypot", "cbrt", "expm1", "log1p", "sinh", "cosh", "tanh", "asinh", "acosh", "atanh"];
  const dir = fixtureGames({
    "games/trig2/sim/all13.js": `const x = [${fns.map((f) => `Math.${f}`).join(", ")}];\nexport default x;\n`,
    "games/trig2pres/presentation/ok.js": `const x = [${fns.map((f) => `Math.${f}`).join(", ")}];\nexport default x;\n`,
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  for (const fn of fns) {
    assert.ok(result.stderr.includes(`no-engine-transcendental (Math.${fn}`), `missing ban: ${fn}`);
  }
  assert.ok(!result.stderr.includes("trig2pres"), "the widened set stays sim-only — presentation engine Math is legitimate (mutation: bind the Math keys to both halves and the shipped adapter false-reds — red here)");
  assert.match(result.stderr, /games[/\\]trig2[/\\]sim[/\\]all13\.js:1:/, "location cited");
  const summaries = [...result.stderr.matchAll(/lint-bans: (\d+) banned-API use\(s\)/g)];
  assert.equal(summaries.length, 1);
  assert.equal(Number(summaries[0]![1]), 13, `thirteen uses, thirteen citations (mutation: drop one fn from TRANSCENDENTALS and its ban walks green — red here):\n${result.stderr}`);
});

// DW-8: the exponent operator is the Math.pow equivalent, same AD-4 law,
// caught on the scanner's token walk. The matrix shape (Math.atan +
// Math.hypot + x ** y in one sim file) is one leg; the presentation half and
// plain `*`/`*=` arithmetic stay green.
test("DW-8: x ** y and **= go red per use in the sim half; the presentation half and plain arithmetic stay green", () => {
  const dir = fixtureGames({
    "games/matrix8/sim/m.js": "const a = Math.atan(1); const b = Math.hypot(3, 4); const c = 2 ** 8; export { a, b, c };\n",
    "games/expo/sim/e.js": "let b = 2; b **= 3; export { b };\n",
    "games/expopres/presentation/p.js": "export const a = 2 ** 8;\n",
    "games/arith/sim/ok.js": "const a = 2 * 8; let b = 2; b *= 3; const c = (a - b) / 2; const d = -a; const e = a * -b; export { a, b, c, d, e };\n",
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  assert.ok(result.stderr.includes("no-exponent-operator"), "no-exponent-operator rule");
  assert.match(result.stderr, /games[/\\]matrix8[/\\]sim[/\\]m\.js:1:\d+: no-engine-transcendental \(Math\.atan/, "matrix row: Math.atan cited at file:line:col");
  assert.match(result.stderr, /games[/\\]matrix8[/\\]sim[/\\]m\.js:1:\d+: no-engine-transcendental \(Math\.hypot/, "matrix row: Math.hypot cited");
  assert.match(result.stderr, /games[/\\]matrix8[/\\]sim[/\\]m\.js:1:\d+: no-exponent-operator/, "matrix row: x ** y cited per use on the same line");
  assert.match(result.stderr, /games[/\\]expo[/\\]sim[/\\]e\.js:1:/, "the **= assignment form is the same law");
  assert.ok(!result.stderr.includes("expopres"), "the exponent operator binds the sim half only (mutation: run exponentHits over both halves and the shipped-adapter posture false-reds — red here)");
  assert.ok(!result.stderr.includes("arith"), "plain *, /, *= and unary minus are NOT the exponent operator (mutation: match AsteriskToken/AsteriskEqualsToken kinds too and this fixture reddens — red here)");
  const summaries = [...result.stderr.matchAll(/lint-bans: (\d+) banned-API use\(s\)/g)];
  assert.equal(summaries.length, 1);
  assert.equal(Number(summaries[0]![1]), 4, "atan + hypot + ** + **= = 4 citations, nothing from the arithmetic or presentation fixtures");
});

// DW-39 (Story 3.2): the wall-clock family is closed AND widened to both
// halves (AD-3 both-halves law) — every member of a Date/performance
// receiver goes red through dot, optional-chain and bracket spellings:
// Date.parse, Date.UTC and performance.timeOrigin close the family; the two
// .now members keep their specific rules for citation quality.
test("DW-39: Date.parse/Date.UTC/performance.timeOrigin (dot, chain, bracket) go red in BOTH halves", () => {
  const dir = fixtureGames({
    "games/clocksim/sim/c.js": "const a = Date.parse('x'); const b = Date.UTC(1, 2, 3); const t = performance.timeOrigin; const p = Date['parse']; const q = Date?.UTC; const r = globalThis.Date.parse; export { a, b, t, p, q, r };\n",
    "games/clockpres/presentation/p.js": "const a = Date.now(); const b = performance.timeOrigin; const d = Date; export { a, b, d };\n",
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  assert.ok(result.stderr.includes("no-date-use"), "Date.parse / Date.UTC / bracket / chain family rule");
  assert.ok(result.stderr.includes("no-performance-use"), "performance.timeOrigin family rule");
  assert.ok(result.stderr.includes("no-date-now"), "Date.now in the PRESENTATION half is red too (AD-3 both-halves law)");
  assert.match(result.stderr, /games[/\\]clocksim[/\\]sim[/\\]c\.js:1:/);
  assert.match(result.stderr, /games[/\\]clockpres[/\\]presentation[/\\]p\.js:1:/, "the wall-clock family binds the presentation half (mutation: keep bannedChains sim-gated and the whole presentation fixture walks green — red here)");
  // sim: parse, UTC, timeOrigin, Date['parse'], Date?.UTC, globalThis.Date.parse = 6
  // (the last cites the Date chain head under the family rule, sole-owner
  // posture — the globalThis value-use leg defers to it); pres: now,
  // timeOrigin, bare Date = 3.
  const summaries = [...result.stderr.matchAll(/lint-bans: (\d+) banned-API use\(s\)/g)];
  assert.equal(summaries.length, 1);
  assert.equal(
    Number(summaries[0]![1]),
    9,
    `six sim uses + three presentation uses, nine single hits (mutation: drop the wallclockFamilyRule fallback from chainRule and parse/UTC/timeOrigin/bracket/chain all walk green — red here; drop the family fallback from headsBannedAccess and globalThis.Date.parse double-reports — red here):\n${result.stderr}`,
  );
});

test("clean sim sources pass, and the ban scope is sim-only", () => {
  const dir = fixtureGames({
    "games/clean/sim/ok.js":
      "export function createSim() { return { tick() { const v = 1 + 2 * 3 / 4 - 5; return v < Math.floor(1.5) ? 0 : 1; } }; }\n",
    // the presentation half IS scanned (Story 2.1; Story 3.1 extended the
    // family rules — graph/storage/listener/fetch/stateHash — to both
    // halves); the wall-clock rules stay sim-path, so a presentation
    // Math.random stays green here
    "games/pres/presentation/p.js": "export const r = Math.random();\n",
  });
  const result = run(dir);
  assert.equal(result.ok, true, result.stderr);
  assert.equal(result.stderr, "");
});

// Story 1.10 (DW-1, AC1): the gate binds forms, not spellings — bracket
// access and optional chains hit the same rules; destructuring renames but
// does not launder; bare wall-clock globals alias regardless of member.
test("bracket-access and optional-chain evasions go red naming the same rules", () => {
  const dir = fixtureGames({
    "games/bracket/sim/b.js":
      'const a = Math["random"]; const b = Math["sin"]; const c = Date["now"]; const t = Math[`random`]; export { a, b, c, t };\n',
    "games/optchain/sim/o.js": "const a = Math?.random; const b = Date?.now; export { a, b };\n",
    // the two named forms COMPOSED: optional chain into a subscript
    "games/optbracket/sim/ob.js": 'const a = Math?.["random"]; export { a };\n',
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  assert.ok(result.stderr.includes("no-math-random"), 'Math["random"] / Math?.random / Math[`random`] rule');
  assert.ok(result.stderr.includes("no-engine-transcendental (Math.sin"), 'Math["sin"] rule');
  assert.ok(result.stderr.includes("no-date-now"), "Date[\"now\"] / Date?.now rule");
  assert.match(result.stderr, /games[/\\]bracket[/\\]sim[/\\]b\.js:1:/); // location cited
  assert.match(result.stderr, /games[/\\]optchain[/\\]sim[/\\]o\.js:1:/);
  assert.match(result.stderr, /games[/\\]optbracket[/\\]sim[/\\]ob\.js:1:/);
});

test("destructured globals go red; renaming the binding does not launder the source name", () => {
  const dir = fixtureGames({
    "games/destructure/sim/d.js":
      "const { random } = Math;\nconst { random: r } = Math;\nconst { now: t } = Date;\nexport { random, r, t };\n",
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  assert.ok(result.stderr.includes("no-math-random"), "{ random } = Math and { random: r } = Math");
  assert.ok(result.stderr.includes("no-date-now"), "{ now: t } = Date");
  assert.match(result.stderr, /games[/\\]destructure[/\\]sim[/\\]d\.js:/);
});

test("wall-clock forms go red: new Date(), bare Date(), aliased Date, bare performance, division operands", () => {
  const dir = fixtureGames({
    "games/wallclock/sim/w.js":
      "const a = new Date(); const b = Date(); const d = Date; const p = performance; const scale = 60000 / Date; const inv = performance / 2; export { a, b, d, p, scale, inv };\n",
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  assert.ok(result.stderr.includes("no-date-use"), "no-date-use rule");
  assert.ok(result.stderr.includes("no-performance-use"), "no-performance-use rule");
  assert.match(result.stderr, /games[/\\]wallclock[/\\]sim[/\\]w\.js:1:/);
});

// Story 1.10 (DW-1) review hardening: the value receivers (globalThis/
// window) must not launder wall-clock access — dotted, bracket, and
// destructure-member spellings of Date/performance all reach the gate.
test("wall-clock reached through globalThis/window members goes red (dotted, bracket, destructure)", () => {
  const dir = fixtureGames({
    "games/globalclock/sim/g.js":
      'const d = globalThis.Date; const p = window.performance; const e = globalThis["Date"]; const { random } = window.Math; const q = globalThis.Date.now(); const w = window.performance.now(); export { d, p, e, random, q, w };\n',
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  assert.ok(result.stderr.includes("no-date-use"), 'globalThis.Date and globalThis["Date"]');
  assert.ok(result.stderr.includes("no-performance-use"), "window.performance");
  assert.ok(result.stderr.includes("no-math-random"), "{ random } = window.Math");
  assert.ok(result.stderr.includes("no-date-now"), "globalThis.Date.now()");
  assert.ok(result.stderr.includes("no-performance-now"), "window.performance.now()");
  assert.match(result.stderr, /games[/\\]globalclock[/\\]sim[/\\]g\.js:1:/);
  const summaries = [...result.stderr.matchAll(/lint-bans: (\d+) banned-API use\(s\)/g)];
  assert.equal(summaries.length, 1, "exactly one summary line");
  assert.equal(
    Number(summaries[0]![1]),
    6,
    "six uses, six hits — the value-receiver CHAIN forms (globalThis.Date.now(), window.performance.now()) are single-owner like L4: the wall-clock-use rule does not double-report them",
  );
});

// QA (Story 1.10, DW-1 gap): the patched legs — positional regex masking,
// the composed ?.["prop"] subscript tolerance, and the division-preserving
// slash — COMPOSE on one line. Masking must not swallow the rest of the
// line, the tolerance must not disturb the division that follows, and a
// slash after ")" must read as division, not a regex opener. The line holds
// exactly three real references (and the bracket Date["now"] hits exactly
// once, not bare+bracket double); the regex body and the divisions are inert.
test("compound one-liner: regex masking, the composed ?.['prop'] evasion, and division coexist — exactly the three real hits, each single", () => {
  const dir = fixtureGames({
    "games/compound/sim/c.js":
      'export const v = (6000 + 400) / 100; const r = Math?.["random"] / 8; const re = /Date.now/; const scale = 60000 / Date?.["now"]; const d = Date["now"]; export { v, r, re, scale, d };\n',
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  assert.ok(result.stderr.includes("no-math-random"), 'composed Math?.["random"] hit');
  assert.ok(result.stderr.includes("no-date-now"), 'composed Date?.["now"] and bracket Date["now"] hits');
  assert.match(result.stderr, /games[/\\]compound[/\\]sim[/\\]c\.js:1:/);
  const summaries = [...result.stderr.matchAll(/lint-bans: (\d+) banned-API use\(s\)/g)];
  assert.equal(summaries.length, 1, "exactly one summary line");
  assert.equal(
    Number(summaries[0]![1]),
    3,
    'exactly the three real references hit — Math?.["random"], Date?.["now"], and (single, not bare+bracket double) Date["now"]; the /Date.now/ body and the division slashes contribute nothing',
  );
});

// Story 3.2 review (E1): DIVISION_PRECEDING must include the value-ending
// KEYWORDS, not just identifiers/literals/closers. Without ThisKeyword the
// walk reads `this / 2` as a REGEX OPENER, swallows the span through the
// next slash on the line (here: the `//` comment opener), and the planted
// Math.random inside that span walks the ban GREEN — the silent-miss class,
// restated at the keyword door. Same law twin in ci/depcheck.test.ts.
test("the value-ending keywords keep division division: a slash after this/true/null never opens a span-eating regex", () => {
  const dir = fixtureGames({
    "games/kwdiv/sim/k.js": "const scale = this / 2; const r = Math.random; // done / ok\nexport { scale, r };\n",
  });
  const result = run(dir);
  assert.equal(result.ok, false, "the slash after a value-ending keyword reads as DIVISION (mutation: drop ThisKeyword from DIVISION_PRECEDING in ci/lint-bans.mjs and the walk lexes `/ 2; const r = Math.random; //` as one regex literal — the planted Math.random is never seen and this fixture greens, red here)");
  assert.ok(result.stderr.includes("no-math-random"), `Math.random after the division stays visible:\n${result.stderr}`);
  assert.match(result.stderr, /games[/\\]kwdiv[/\\]sim[/\\]k\.js:1:/);
});

// QA (Story 1.10, DW-1 gap): the destructure leg's receiver spellings
// compose — a renamed binding on a member source, the wall-clock globals
// pulled out of globalThis/window directly (the bare/chain legs are
// guarded at these positions, so ONLY the destructure leg flags them),
// and the bracket-member source spelling. One fixture per spelling: each
// file's location pin holds its own leg.
test("destructured wall-clock members: renamed binding, globalThis/window sources, and the bracket-member spelling each hit the destructure leg", () => {
  const dir = fixtureGames({
    "games/destrename/sim/a.js": "const { random: r } = window.Math; export { r };\n",
    "games/destmember/sim/b.js": "const { now: t } = globalThis.Date; export { t };\n",
    "games/destglobal/sim/c.js": "const { Date: D } = window; export { D };\n",
    "games/destglobalperf/sim/d.js": "const { performance: perf } = globalThis; export { perf };\n",
    "games/destbracket/sim/e.js": 'const { now: t } = window["performance"]; export { t };\n',
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  assert.ok(result.stderr.includes("no-math-random"), "{ random: r } = window.Math — renaming plus a value-receiver source does not launder");
  assert.ok(result.stderr.includes("no-date-now"), "{ now: t } = globalThis.Date — member source resolves through globalThis");
  assert.ok(result.stderr.includes("no-date-use"), "{ Date: D } = window — pulling the wall-clock global itself out");
  assert.ok(result.stderr.includes("no-performance-use"), "{ performance: perf } = globalThis");
  assert.ok(result.stderr.includes("no-performance-now"), '{ now: t } = window["performance"] — bracket-member source');
  assert.match(result.stderr, /games[/\\]destrename[/\\]sim[/\\]a\.js:/);
  assert.match(result.stderr, /games[/\\]destmember[/\\]sim[/\\]b\.js:/);
  assert.match(result.stderr, /games[/\\]destglobal[/\\]sim[/\\]c\.js:/); // destructure-leg-only witness
  assert.match(result.stderr, /games[/\\]destglobalperf[/\\]sim[/\\]d\.js:/); // destructure-leg-only witness
  assert.match(result.stderr, /games[/\\]destbracket[/\\]sim[/\\]e\.js:/);
});

// Review (Story 1.10): the three rule streams merge into ONE per-file
// stream sorted by source position (the merged-stream contract — "every
// file's stream stays sorted by source position, like the single-pass
// scanner it replaces"). A line where the bare rule fires EARLIER than a
// chain hit is the only shape that can see the sort: the plain
// accessHits-then-bareWallclockHits concatenation would report the chain
// hit first.
test("merged hits report in source order: the earlier bare hit is named before the later chain hit", () => {
  const dir = fixtureGames({
    "games/hitorder/sim/h.js": "const b = Date; const a = Date.now(); export { a, b };\n",
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  const cols = [...result.stderr.matchAll(/games[/\\]hitorder[/\\]sim[/\\]h\.js:1:(\d+): (no-[\w-]+)/g)]
    .map((m) => [Number(m[1]), m[2]] as const);
  assert.deepEqual(
    cols,
    [[11, "no-date-use"], [27, "no-date-now"]],
    "the bare Date (col 11) is reported before the later Date.now chain (col 27) — the position sort owns the order, not the rule-leg order",
  );
});

test("sanctioned forms stay green: Math-as-value, Math.floor, regex literals and comments", () => {
  const dir = fixtureGames({
    // mirrors games/moon-patrol/sim/helpers.js: the vendored world is handed
    // globalThis.Math as a VALUE (the sanctioned form); regex literals whose
    // text names banned APIs and comment prose must never match.
    "games/sanctioned/sim/s.js": [
      "// the vendored world requires opts.math; tests hand it the host Math as a value;",
      "// comments naming Math.random, Date.now and new Date() are trivia, never hits",
      "export function createWorld(opts = {}) { return { math: globalThis.Math, ...opts }; }",
      "export const f = Math.floor(1.5);",
      // mirrors games/moon-patrol/sim/autoplay.test.js:70 exactly — pattern
      // text naming banned APIs is regex text, never a reference
      'export const banned = [/Math\\s*\\.\\s*random/, /Date\\s*\\.\\s*now|new\\s+Date/];',
      // sanctioned Math-as-value also reached through the receivers, and unescaped
      // dotted regex bodies (masked by scanTokens, not by escape spacing)
      "const m = globalThis.Math; const fl = Math.floor(m.LN2); const { Math } = globalThis;",
      "export const re1 = /Date.now/; export const re2 = /Math.random/g;",
    ].join("\n") + "\n",
  });
  const result = run(dir);
  assert.equal(result.ok, true, result.stderr);
  assert.equal(result.stderr, "");
});

// QA (Story 1.10, DW-1 gap): the bare wall-clock rule's colon guard (M4) —
// a property key or label NAMED `Date`/`performance` is not a value
// reference at runtime. No fixture pinned this when the guard landed in the
// implement review pass; this is that pin.
test("sanctioned spelling: object-literal property keys named Date/performance stay green (bare-rule colon guard)", () => {
  const dir = fixtureGames({
    "games/propkeys/sim/p.js": 'export const cfg = { Date: "attract", performance: 1, random: 2 }; export default cfg;\n',
  });
  const result = run(dir);
  assert.equal(result.ok, true, result.stderr);
  assert.equal(result.stderr, "");
});

// Story 2.1 (AC: the L0 WebAudio ban covers BOTH plugin halves): any
// AudioContext-family reference in sim OR presentation goes red naming
// no-webaudio-graph; the sanctioned adapter form (a 2d canvas context) and
// property keys named AudioContext stay green.
test("AudioContext-family forms go red in BOTH halves: new, bare, global-receiver dotted and bracket, in sim and presentation", () => {
  const dir = fixtureGames({
    "games/wasim/sim/a.js": "const ac = new AudioContext(); export { ac };\n",
    "games/wasim2/sim/b.js": 'const AC = window.AudioContext; const B = globalThis["OfflineAudioContext"]; const W = webkitAudioContext; export { AC, B, W };\n',
    "games/wapres/presentation/c.js": "const ctx = new AudioContext(); const g = ctx.createGain(); g.connect(ctx.destination); export { g };\n",
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  assert.ok(result.stderr.includes("no-webaudio-graph"), "no-webaudio-graph rule");
  assert.match(result.stderr, /games[/\\]wasim[/\\]sim[/\\]a\.js:1:/); // planted new AudioContext in a SIM half is red (the falsification)
  assert.match(result.stderr, /games[/\\]wasim2[/\\]sim[/\\]b\.js:1:/);
  assert.match(result.stderr, /games[/\\]wapres[/\\]presentation[/\\]c\.js:1:/); // the adapter half is covered too
  const summaries = [...result.stderr.matchAll(/lint-bans: (\d+) banned-API use\(s\)/g)];
  assert.equal(summaries.length, 1);
  assert.equal(
    Number(summaries[0]![1]),
    5,
    "five references (new + window dotted + globalThis bracket + bare webkit + new), five single hits \u2014 ctx.createGain()/ctx.destination are not the graph family",
  );
});

// The graph ban's receiver set is WIDER than the wall-clock value
// receivers: self/top/parent/global/frames/opener are global and
// window-property aliases, and the rule's whole guarantee is that no
// spelling of the global reaches a game half.
test("AudioContext reached through the other global aliases (self./top./parent./global./frames./opener.) goes red in both halves", () => {
  const dir = fixtureGames({
    "games/waself/sim/s.js": "const ac = new self.AudioContext(); export { ac };\n",
    "games/watop/presentation/t.js": 'const AC = top["OfflineAudioContext"]; const A2 = parent.AudioContext; const G = global.AudioContext; export { AC, A2, G };\n',
    "games/wafr/sim/f.js": "const F = frames.OfflineAudioContext; const O = opener.AudioContext; export { F, O };\n",
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  assert.ok(result.stderr.includes("no-webaudio-graph"), "self./top./parent./global./frames./opener. receivers are banned too (mutation: drop one from WEBAUDIO_RECEIVERS and its fixture leg goes green \u2014 red here)");
  assert.match(result.stderr, /games[/\\]waself[/\\]sim[/\\]s\.js:1:/);
  assert.match(result.stderr, /games[/\\]watop[/\\]presentation[/\\]t\.js:1:/);
  assert.match(result.stderr, /games[/\\]wafr[/\\]sim[/\\]f\.js:1:/, "frames. and opener. are window-property aliases like the rest");
  const summaries = [...result.stderr.matchAll(/lint-bans: (\d+) banned-API use\(s\)/g)];
  assert.equal(summaries.length, 1);
  assert.equal(Number(summaries[0]![1]), 6, "six aliased references, six single hits");
});

test("destructured AudioContext sources go red in both halves; property keys and member access named AudioContext stay green", () => {
  const dir = fixtureGames({
    "games/wadest/sim/d.js": "const { AudioContext: AC } = globalThis; export { AC };\n",
    "games/wadest2/presentation/e.js": "const { OfflineAudioContext } = window; export { OfflineAudioContext };\n",
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  assert.ok(result.stderr.includes("no-webaudio-graph"), "pulling the graph family out of globalThis/window is aliasing it");
  assert.match(result.stderr, /games[/\\]wadest[/\\]sim[/\\]d\.js:/);
  assert.match(result.stderr, /games[/\\]wadest2[/\\]presentation[/\\]e\.js:/);
  // Dedupe contract: the destructure leg AND the bare leg both OWN the
  // shorthand `{ OfflineAudioContext }` binding position, but the report
  // counts ONE violation per position+rule. The shorthand re-export is a
  // separate bare-leg position and stays a second, distinct hit.
  const summaries = [...result.stderr.matchAll(/lint-bans: (\d+) banned-API use\(s\)/g)];
  assert.equal(summaries.length, 1);
  assert.equal(
    Number(summaries[0]![1]),
    3,
    "renamed binding (destructure leg only) + shorthand binding (merged to one) + shorthand export (own position) = 3 single hits (mutation: drop the dedupe and the shorthand binding double-reports at one position \u2014 red here)",
  );

  const green = fixtureGames({
    "games/wagreen/presentation/g.js": [
      "// comments naming AudioContext and window.AudioContext are trivia, never hits",
      "export const cfg = { AudioContext: null, webkitAudioContext: 0 };", // property keys name nothing
      "export const c2d = canvas.getContext(\"2d\"); // a canvas context is not a WebAudio graph",
    ].join("\n") + "\n",
    "games/wagreensim/sim/s.js": "export const cfg = { OfflineAudioContext: 1 }; export const off = obj.AudioContext;\n",
  });
  const okResult = run(green);
  assert.equal(okResult.ok, true, okResult.stderr);
  assert.equal(okResult.stderr, "");
});

// Scanner contract: a substituted template literal never hides code.
// Substitution contents scan as code, and normal tokenizing resumes after
// the closing backtick — every rule stays visible on both sides of the
// template, in either half.
test("code after a substituted template stays visible to the bans; so do substitution contents", () => {
  const dir = fixtureGames({
    "games/tmplpres/presentation/p.js":
      "const s = `rgba(1,2,3,${0.5 * 2})`;\nconst ac = new AudioContext(); export { s, ac };\n",
    "games/tmplsim/sim/s.js":
      "export const s = `x${Math.sin(1)}y`;\nconst r = Math.random(); export { r };\n",
    // NESTED substitution (a template inside a ${}): the scanner must push
    // a frame per TemplateHead, or the inner literal's parts blind the
    // scanner the way the single-depth bug did (Spec Change Log witness).
    // The leg pins both sides: contents inside the nested ${} scan, and
    // normal tokenizing resumes after the whole nested literal.
    "games/tmplnest/sim/n.js":
      "export const s = `a${`b${Math.sin(1)}`}c`;\nconst ac = new AudioContext(); export { s, ac };\n",
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  assert.ok(result.stderr.includes("no-webaudio-graph"), "AudioContext after a substituted template is red");
  assert.match(result.stderr, /games[/\\]tmplpres[/\\]presentation[/\\]p\.js:2:/);
  assert.ok(result.stderr.includes("no-engine-transcendental (Math.sin"), "the substitution leg is code: Math.sin inside ${} is red");
  assert.ok(result.stderr.includes("no-math-random"), "Math.random after the template leg is red too");
  assert.match(result.stderr, /games[/\\]tmplsim[/\\]sim[/\\]s\.js:2:/);
  // (mutation: stop pushing an open-substitution frame at a nested
  // TemplateHead — the inner parts lex as opaque text, both nested legs go
  // green, and the planted AudioContext walks the ban red here)
  assert.match(result.stderr, /games[/\\]tmplnest[/\\]sim[/\\]n\.js:1:/, "the NESTED leg: Math.sin inside a template inside a ${} is still code");
  assert.match(result.stderr, /games[/\\]tmplnest[/\\]sim[/\\]n\.js:2:/, "the NESTED leg: planted AudioContext after the whole nested literal is still red");
});

// Story 3.1 (matrix: "localStorage / addEventListener / fetch planted one
// per half"): the storage family is red in both halves through every form
// the graph family law owns — global-alias receiver dotted, bracket-string,
// bare alias, destructure source — and the sanctioned colon-key and
// obj.localStorage postures stay green.
test("localStorage/sessionStorage forms go red in BOTH halves; colon keys and member access on objects stay green", () => {
  const dir = fixtureGames({
    "games/storage/sim/s.js": [
      'const a = window.localStorage.setItem("k", "v");',
      'const b = globalThis["sessionStorage"];',
      "const ls = localStorage; const item = ls.getItem(\"k\");",
      "const { localStorage: renamed } = window;",
      "export { a, b, item, renamed };",
    ].join("\n") + "\n",
    "games/storagepres/presentation/p.js": 'const v = sessionStorage.getItem("k"); export { v };\n',
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  assert.ok(result.stderr.includes("no-storage"), "no-storage rule");
  assert.match(result.stderr, /games[/\\]storage[/\\]sim[/\\]s\.js:/);
  assert.match(result.stderr, /games[/\\]storagepres[/\\]presentation[/\\]p\.js:/);
  const summaries = [...result.stderr.matchAll(/lint-bans: (\d+) banned-API use\(s\)/g)];
  assert.equal(summaries.length, 1);
  assert.equal(
    Number(summaries[0]![1]),
    5,
    "dotted receiver + bracket receiver + bare alias + destructure source + presentation bare = 5 single hits (mutation: drop localStorage from STORAGE_NAMES and its two legs walk green — red here)",
  );

  const green = fixtureGames({
    "games/storagegreen/sim/g.js": [
      'export const cfg = { localStorage: null, sessionStorage: 0 };', // property keys name nothing (colon guard)
      "export const s = obj.localStorage; // member access on a non-global object (obj.Date posture)",
      "// comments naming localStorage and window.localStorage are trivia",
    ].join("\n") + "\n",
  });
  const okResult = run(green);
  assert.equal(okResult.ok, true, okResult.stderr);
  assert.equal(okResult.stderr, "");
});

// Story 3.1 (AD-7): the kernel owns device input — neither half may wire
// listeners. The ban binds the CALL form on ANY receiver (window/document/
// element/this), the optional-chain call forms (`el.addEventListener?.(`,
// `window?.addEventListener(`), the bracket-string call forms (plain and
// `?.["..."]`), and method-definition shorthand; a bare colon-key or a plain
// member READ names nothing at runtime and stays green.
test("addEventListener/removeEventListener call forms go red in BOTH halves; a colon-key definition stays green", () => {
  const dir = fixtureGames({
    "games/listeners/sim/l.js": [
      'const h = (e) => e; window.addEventListener("keydown", h);',
      'document.addEventListener("keyup", h);',
      'el.removeEventListener("click", h);',
      'window["addEventListener"]("keydown", h);',
      "const hub = { addEventListener(name, fn) { return fn; } };",
      'el.addEventListener?.("keydown", h);',
      'window?.["addEventListener"]("keydown", h);',
      'w["addEventListener"]?.("keydown", h);', // bracket subscript + optional CALL
      'this["addEventListener"]("keydown", h);', // keyword receiver, bracket form
      "const ref = el.addEventListener; export { hub, ref };", // member READ: no call, green
    ].join("\n") + "\n",
    "games/listenerspres/presentation/p.js": 'addEventListener("keydown", (e) => e); export const x = 1;\n',
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  assert.ok(result.stderr.includes("no-window-listeners"), "no-window-listeners rule");
  assert.match(result.stderr, /games[/\\]listeners[/\\]sim[/\\]l\.js:3:/, "removeEventListener on an element is bound by the same law (line 3 citation)");
  assert.match(result.stderr, /games[/\\]listeners[/\\]sim[/\\]l\.js:6:/, "the optional-chain call form is cited (line 6)");
  assert.match(result.stderr, /games[/\\]listeners[/\\]sim[/\\]l\.js:7:/, "the composed ?.['\"name\"'](') subscript-call is cited (line 7)");
  assert.match(result.stderr, /games[/\\]listeners[/\\]sim[/\\]l\.js:8:/, "the bracket-subscript + optional-CALL form is cited (line 8)");
  assert.match(result.stderr, /games[/\\]listeners[/\\]sim[/\\]l\.js:9:/, "the keyword-receiver bracket form is cited (line 9)");
  assert.match(result.stderr, /games[/\\]listeners[/\\]sim[/\\]l\.js:/);
  assert.match(result.stderr, /games[/\\]listenerspres[/\\]presentation[/\\]p\.js:/, "a bare listener call in the presentation half is red too");
  const summaries = [...result.stderr.matchAll(/lint-bans: (\d+) banned-API use\(s\)/g)];
  assert.equal(summaries.length, 1);
  assert.equal(
    Number(summaries[0]![1]),
    10,
    "window dotted + document member + element member + bracket-call + method shorthand + optional-chain call + ?.['\"name\"'](' subscript-call + bracket-subscript optional-CALL + this['\"name\"']( + presentation bare = 10; the line-10 member READ contributes nothing (mutation: drop the optional-chain tolerances from listenerHits and lines 6-7 walk green — red here; drop the bracket-leg ThisKeyword receiver and the optional-call-after-subscript tolerance and lines 8-9 walk green — red here)",
  );

  const green = fixtureGames({
    "games/listenergreen/presentation/g.js": "export const cfg = { addEventListener: null, removeEventListener: undefined }; export const x = 1;\n",
  });
  const okResult = run(green);
  assert.equal(okResult.ok, true, okResult.stderr);
  assert.equal(okResult.stderr, "");
});

// Story 3.1 (AD-26): the only outbound call in the bundle is the kernel's
// same-origin /api/report POST — no game half may fetch. Same family law:
// bare alias, global-alias receiver dotted/bracket, destructure source.
test("fetch forms go red in BOTH halves; member access on an object and a colon-key stub stay green", () => {
  const dir = fixtureGames({
    "games/fetchsim/sim/f.js": [
      'const f = fetch; const p = f("/api/other");',
      'const q = window.fetch("/api/other");',
      'const r = globalThis["fetch"];',
      "const { fetch: pulled } = globalThis; export { p, q, r, pulled };",
    ].join("\n") + "\n",
    "games/fetchpres/presentation/p.js": 'const bg = fetch("/api/report-bg"); export { bg };\n',
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  assert.ok(result.stderr.includes("no-fetch"), "no-fetch rule");
  assert.match(result.stderr, /games[/\\]fetchsim[/\\]sim[/\\]f\.js:/);
  assert.match(result.stderr, /games[/\\]fetchpres[/\\]presentation[/\\]p\.js:/, "a fetch in the presentation half is red too");
  const summaries = [...result.stderr.matchAll(/lint-bans: (\d+) banned-API use\(s\)/g)];
  assert.equal(summaries.length, 1);
  assert.equal(
    Number(summaries[0]![1]),
    5,
    "bare alias + window dotted + globalThis bracket + destructure source + presentation bare = 5 single hits (mutation: drop fetch from the family legs and all five walk green — red here)",
  );

  const green = fixtureGames({
    "games/fetchgreen/presentation/g.js": [
      "export const data = obj.fetch; // member access on a non-global (obj.Date posture)",
      "export const stub = { fetch: () => null }; // property key (colon guard)",
      "// comments naming fetch and window.fetch are trivia",
    ].join("\n") + "\n",
  });
  const okResult = run(green);
  assert.equal(okResult.ok, true, okResult.stderr);
  assert.equal(okResult.stderr, "");
});

// Story 3.1 (AD-5): stateHash() is the wrapper's. A game DECLARING
// `function stateHash(` / `function* stateHash(` / `const stateHash =` or
// KEYING `stateHash:` is red in both halves; the wrapper-CALL form
// (g.stateHash()) and member READS stay legal (incl. the ternary
// `cond ? g.stateHash : null`) — that is the posture that lets every
// existing core/contract test keep calling it.
test("game-declared stateHash forms go red in BOTH halves; the wrapper-call form stays green", () => {
  const dir = fixtureGames({
    "games/shdecl/sim/s.js": "function stateHash(s) { return s.t; }\nexport const hooks = { stateHash: (x) => x };\nexport { stateHash };\n",
    "games/shpres/presentation/p.js": "const hooks = { stateHash: () => \"dead\" }; export default hooks;\n",
    "games/shbind/sim/b.js": "const stateHash = (s) => s.t; // const-binding declaration\nexport function* stateHash() { yield 0; } // generator declaration (name collision is fixture text — never run)\nexport { stateHash };\n",
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  assert.ok(result.stderr.includes("no-game-statehash"), "no-game-statehash rule");
  assert.match(result.stderr, /games[/\\]shdecl[/\\]sim[/\\]s\.js:1:/, "function-declaration form cited");
  assert.match(result.stderr, /games[/\\]shdecl[/\\]sim[/\\]s\.js:2:/, "property-key form cited");
  assert.match(result.stderr, /games[/\\]shpres[/\\]presentation[/\\]p\.js:/, "the presentation half is covered too");
  assert.match(result.stderr, /games[/\\]shbind[/\\]sim[/\\]b\.js:1:/, "const-binding form cited");
  assert.match(result.stderr, /games[/\\]shbind[/\\]sim[/\\]b\.js:2:/, "generator-declaration form cited");
  const summaries = [...result.stderr.matchAll(/lint-bans: (\d+) banned-API use\(s\)/g)];
  assert.equal(summaries.length, 1);
  assert.equal(
    Number(summaries[0]![1]),
    5,
    "one function declaration + one generator + one const binding + two property keys (the export of a declared name is a bare read, not a new declaration) (mutation: rename the fixtures' stateHash spellings to hashState and the whole rule goes silent)",
  );

  const green = fixtureGames({
    "games/shgreen/sim/g.js": "const h = g.stateHash(); const before = instance.stateHash(); const pick = ready ? instance.stateHash : null; export { h, before, pick };\n",
  });
  const okResult = run(green);
  assert.equal(okResult.ok, true, okResult.stderr + "the ternary read of the wrapper's stateHash must not false-red (member-link guard on the colon-key leg)");
  assert.equal(okResult.stderr, "");
});

// Story 3.1 (AD-7): every sim-half controls.<cat>.<slot> READ resolves in
// that game's manifest slot lists. The chain scan ANCHORS on the controls
// object: aliased heads (`const c = input.controls; c.axes.move`), cat maps
// destructured out of one (`const { buttons } = input.controls`, incl. the
// renamed binding), bracket subscripts, and mixed chains; cat-named fields
// on other objects (`w.state.aim.target`, `save.buttons.reset`) are not
// controls reads. The citation is file:line:col of the chain head.
// Presentation halves are outside this rule (the declared scheme is the
// SIM's surface).
test("sim-half controls reads outside the manifest's declared slots go red; declared reads (all forms) stay green", () => {
  const declared = { controls: { vocab: 1, axes: ["move"], buttons: ["jump"], aim: [] } };
  const dir = fixtureGames({
    "games/mp/manifest.json": JSON.stringify(declared),
    "games/mp/sim/index.js": [
      "export function createSim() { return {",
      "  tick(dt, input) {",
      "    const c = input.controls;",
      "    const { buttons: bmap } = input.controls; // renamed cat-map destructure",
      "    const move = c.axes.move;",
      "    const jump = c.buttons.jump.down;",
      "    const nuke = c.buttons.nuke.down; // undeclared slot, aliased head",
      "    const nuke2 = bmap.nuke.down; // undeclared slot through the renamed cat head",
      "    const tilt = c.aim.tilt; // aim declared empty",
      "    const fire = input.controls[\"buttons\"][\"fire\"]; // bracket chain, undeclared",
      "    const tc = this.controls; // keyword-root alias of the controls object",
      "    const thisNuke = this.controls.buttons.nuke; // undeclared via keyword-root chain",
      "    const thisNuke2 = tc.buttons.nuke; // undeclared via the keyword-root alias",
      "    return { move, jump, nuke, nuke2, tilt, fire, thisNuke, thisNuke2 };",
      "  }, events: () => [], snapshot: () => ({}),",
      "}; }",
    ].join("\n") + "\n",
    "games/mp/presentation/adapter.js": "export const nuke = controls.buttons.nuke; // presentation half: not this rule\n",
    "games/nomanifest/sim/x.js": "export const w = controls.axes.warp; // no manifest: nothing is declared\n",
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  assert.ok(result.stderr.includes("no-undeclared-controls-read"), "no-undeclared-controls-read rule");
  assert.ok(result.stderr.includes("controls.buttons.nuke is not a declared slot in games/mp/manifest.json controls.buttons"), "the message names the offending path AND the manifest that failed to declare it");
  assert.ok(result.stderr.includes("controls.aim.tilt is not a declared slot"), "empty declared list still resolves reads red");
  assert.ok(result.stderr.includes("controls.axes.warp is not a declared slot in games/nomanifest/manifest.json"), "a game without a manifest declares nothing");
  assert.match(result.stderr, /games[/\\]mp[/\\]sim[/\\]index\.js:7:/, "aliased head cited on the read's line (c.buttons.nuke)");
  assert.match(result.stderr, /games[/\\]mp[/\\]sim[/\\]index\.js:8:/, "the renamed cat-map head cited on its line (bmap.nuke)");
  assert.match(result.stderr, /games[/\\]mp[/\\]sim[/\\]index\.js:10:/, "the bracket/mixed chain cited");
  assert.match(result.stderr, /games[/\\]mp[/\\]sim[/\\]index\.js:12:/, "the keyword-root chain cited (this.controls.buttons.nuke)");
  assert.match(result.stderr, /games[/\\]mp[/\\]sim[/\\]index\.js:13:/, "the keyword-root alias cited (tc.buttons.nuke via const tc = this.controls)");
  assert.ok(!result.stderr.includes("adapter.js"), "presentation-half reads are outside the controls-declared rule");
  const summaries = [...result.stderr.matchAll(/lint-bans: (\d+) banned-API use\(s\)/g)];
  assert.equal(summaries.length, 1);
  assert.equal(
    Number(summaries[0]![1]),
    7,
    "aliased nuke + renamed-cat-head nuke + tilt + bracket-fire + this-rooted nuke + this-rooted alias + nomanifest-warp = 7 (mutation: drop the cat-map destructure binding from controlsChainHeads and line 8 walks green — red here; reject the ThisKeyword heads in controlsDeclaredHits/controlsChainHeads and lines 12-13 walk green — red here; add \"nuke\" to the fixture manifest's buttons and its citations disappear — the manifest IS the whitelist)",
  );

  const green = fixtureGames({
    "games/ok/manifest.json": JSON.stringify({ controls: { vocab: 1, axes: ["move"], buttons: ["jump", "fire"], aim: ["look"] } }),
    "games/ok/sim/index.js": [
      "export function createSim() { return {",
      "  tick(dt, input) {",
      "    const c = input.controls; // aliased head, declared reads follow",
      "    const { buttons, aim } = input.controls; // cat-map destructure, declared reads",
      "    const a = c.axes.move;",
      "    const b = c.buttons.jump.down;",
      "    const e = c?.buttons?.fire.pressed;",
      "    const f = c[\"buttons\"][\"fire\"].down; // bracket form",
      "    const g = c[\"aim\"][\"look\"].dx;",
      "    const d = buttons.jump.down; const h = aim.look.dy;",
      "    const own = { state: { aim: {} }, save: { buttons: {} } }; // cat names on game state are NOT controls",
      "    const t1 = own.state.aim.target; const t2 = own.save.buttons.reset;",
      "    const cfg = { axes: [], buttons: [], aim: [] }; // cat WORDS as keys, not chains",
      "    return { a, b, e, f, g, d, h, t1, t2, cfg };",
      "  }, events: () => [], snapshot: () => ({}),",
      "}; }",
    ].join("\n") + "\n",
  });
  const okResult = run(green);
  assert.equal(okResult.ok, true, okResult.stderr + "unanchored cat reads (own.state.aim.target, own.save.buttons.reset) must not false-red — the walk anchors on the controls object");
  assert.equal(okResult.stderr, "");
});

// QA (Story 3.1 gap-hunt): the --root usage guard mirrored into lint-bans
// for sibling posture (review pass E10) had no leg on THIS side - the
// manifest-lint leg pins only its own script.
test("QA: --root without a value exits 2 with a usage error, not a crash", () => {
  let status = 0;
  let stderr = "";
  try {
    execFileSync(process.execPath, [SCRIPT, "--root"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (err) {
    const e = err as { status?: number; stderr?: string };
    status = e.status ?? 1;
    stderr = e.stderr ?? "";
  }
  assert.equal(status, 2, `a usage error is a distinct exit from a rules red (mutation: delete the --root guard from lint-bans.mjs and the script dies on path.resolve(undefined) with a TypeError stack, exit 1):\n${stderr}`);
  assert.match(stderr, /--root requires a value/, "the usage line is cited");
});

// Review (Story 3.1): the anti-vacuous-green law manifest-lint pinned (its
// missing-games leg) was NOT mirrored to this gate — lint-bans exited 0 over
// a mispointed --root having scanned NOTHING (3.2's L0 runs BOTH gates over
// one root; the pair-level "red gate = game cannot be placed" witness leans
// on this). The same walk is guarded against an existing-but-empty games/.
test("a root without a games/ directory is red — this gate never green-passes nothing", () => {
  const root = mkdtempSync(path.join(tmpdir(), "lint-bans-nogames-"));
  const result = run(root);
  assert.equal(result.ok, false, "a walk that validated NOTHING must not exit 0 (mutation: delete the missing-games guard from lint-bans.mjs and this run exits 0 — a vacuous green)");
  assert.match(result.stderr, /no games\/ directory under/, `the missing walk root is cited:\n${result.stderr}`);
});

test("a root whose games/ holds no game directories is red — the empty case of the same law", () => {
  const root = mkdtempSync(path.join(tmpdir(), "lint-bans-emptygames-"));
  mkdirSync(path.join(root, "games"), { recursive: true });
  const result = run(root);
  assert.equal(result.ok, false, "an existing-but-empty games/ validated NOTHING either (mutation: delete the empty-games guard from lint-bans.mjs and this run exits 0)");
  assert.match(result.stderr, /games\/ under .+ holds no game directories/, `the empty walk root is cited:\n${result.stderr}`);
});

// Story 3.2 L0 scoping: CI runs this gate over just the games a commit
// touched (--game <id>). The scope must actually narrow (a clean game green
// even while its sibling is red), a --game naming no game is a red NOTHING
// walk (exit 1, same anti-vacuous law), and --game without a value is a
// usage error (exit 2).
function runArgs(rootDir: string, extraArgs: string[]): { ok: boolean; status: number; stderr: string } {
  try {
    execFileSync(process.execPath, [SCRIPT, "--root", rootDir, ...extraArgs], { encoding: "utf8" });
    return { ok: true, status: 0, stderr: "" };
  } catch (err) {
    const e = err as { status?: number; stderr?: string };
    return { ok: false, status: e.status ?? 1, stderr: e.stderr ?? "" };
  }
}

test("--game <id> narrows the walk to one game: clean game green while its sibling is red; unknown id and missing value are their own exits", () => {
  const dir = fixtureGames({
    "games/dirty/sim/r.js": "export function createSim() { return Math.random(); }\n",
    "games/clean/sim/c.js": "export function createSim() { return 0; }\n",
    "games/clean/presentation/p.js": "export const x = Math.random();\n",
  });
  const unscoped = runArgs(dir, []);
  assert.equal(unscoped.status, 1, "the unscoped walk sees the dirty game");
  const scopedClean = runArgs(dir, ["--game", "clean"]);
  assert.equal(scopedClean.ok, true, `--game clean must NOT scan games/dirty (mutation: ignore onlyGame in halfFiles and the dirty Math.random reddens this run — red here):\n${scopedClean.stderr}`);
  assert.equal(scopedClean.stderr, "");
  const scopedDirty = runArgs(dir, ["--game", "dirty"]);
  assert.equal(scopedDirty.status, 1);
  assert.ok(scopedDirty.stderr.includes("no-math-random"), "--game dirty still finds its own violation");
  assert.ok(!scopedDirty.stderr.includes("clean"), "--game dirty must NOT scan the sibling (mutation: drop the --game continue in halfFiles — red here)");
  const unknown = runArgs(dir, ["--game", "nosuch"]);
  assert.equal(unknown.status, 1, `a --game naming no game validated NOTHING — red, not green (mutation: treat a missing game dir as an empty scope and this exits 0):\n${unknown.stderr}`);
  assert.match(unknown.stderr, /no games\/nosuch\//, "the unknown game id is cited");
  let missingValueStatus = 0;
  let missingValueStderr = "";
  try {
    execFileSync(process.execPath, [SCRIPT, "--root", dir, "--game"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (err) {
    const e = err as { status?: number; stderr?: string };
    missingValueStatus = e.status ?? 1;
    missingValueStderr = e.stderr ?? "";
  }
  assert.equal(missingValueStatus, 2, `--game without a value is a usage error, distinct from a rules red (mutation: default onlyGame to undefined past the missing value and the whole tree is scanned unscoped, exit 1):\n${missingValueStderr}`);
  assert.match(missingValueStderr, /--game requires a value/, "the usage line is cited");
});

test("a --game whose directory exists but holds no sim/presentation half is red — the scoped empty walk (Story 3.2 review)", () => {
  const dir = fixtureGames({
    "games/scaffold/manifest.json": JSON.stringify({ id: "scaffold" }),
    "games/real/sim/r.js": "export function createSim() { return 0; }\n",
  });
  const scoped = runArgs(dir, ["--game", "scaffold"]);
  assert.equal(scoped.status, 1, `games/scaffold/ exists but the scoped walk collected no file: a green here passes while every sibling goes unscanned (mutation: delete the scoped-halfFiles guard above the walk and this run exits 0):\n${scoped.stderr}`);
  assert.match(scoped.stderr, /games\/scaffold\/ holds no sim or presentation source file/, `the source-less game is cited by name:\n${scoped.stderr}`);
});

// Real-repo witness (matrix row 4, the vendored-sim false-red guard): the
// extended rules run over the shipped games/**/{sim,presentation}/** tree —
// helpers.js's sanctioned Math-as-value, autoplay.test.js's regex bodies,
// and the presentation adapter's 2d-canvas work included — and the gate
// still exits 0. A new rule that false-reds the vendored sim or the real
// adapter reddens HERE (execFileSync throws on nonzero exit).
test("the REAL repo tree stays green under the extended rules (vendored-sim false-red guard)", () => {
  execFileSync(process.execPath, [SCRIPT], { cwd: REPO, encoding: "utf8" }); // exit 0
});
