// AC6 pinning: depcheck passes the real tree and fails a planted Core ->
// games/** import, citing file:line (AD-1); Story 1.5 adds the AD-2 legs —
// a planted core import inside a sim SOURCE fails, while sim tests wiring
// the real wrapper and self-contained sim sources stay green; a planted
// cross-game or engine import inside a PRESENTATION source fails, while
// three + Core + own-game specifiers stay green.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { forEachToken, ScannerDesyncError } from "./scan-support.mjs";

const SCRIPT = path.resolve(import.meta.dirname, "depcheck.mjs");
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

function fixtureCore(files: Record<string, string>): string {
  const dir = mkdtempSync(path.join(tmpdir(), "depcheck-"));
  // Story 3.2's anti-vacuous-green guard demands BOTH walked trees exist at
  // the root (the legs below plant under core/; games/ stays an empty sibling
  // the AD-2 legs simply see nothing in).
  mkdirSync(path.join(dir, "core"), { recursive: true });
  mkdirSync(path.join(dir, "games"), { recursive: true });
  for (const [rel, text] of Object.entries(files)) {
    const full = path.join(dir, "core", rel);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, text);
  }
  return dir;
}

test("the real tree has no Core -> games imports (exit 0)", () => {
  execFileSync(process.execPath, [SCRIPT], { cwd: REPO, encoding: "utf8" }); // throws if nonzero
});

test("static import of games/** fails with file:line", () => {
  const dir = fixtureCore({
    "fake.ts": 'import { createSim } from "../games/x/sim/index.js";\nexport const s = createSim;\n',
    "clean.ts": 'import { createRng } from "./contract/rng.ts";\nexport const r = createRng;\n',
  });
  const result = run(dir);
  assert.equal(result.ok, false);
  assert.match(result.stderr, /core[/\\]fake\.ts:1/);
  assert.ok(result.stderr.includes("games/x/sim"));
});

test("dynamic import and require of games/** also fail", () => {
  const dyn = fixtureCore({ "dyn.ts": 'const m = await import("games/y/sim");\nvoid m;\n' });
  assert.equal(run(dyn).ok, false);
  const req = fixtureCore({ "req.ts": 'const g = require("games/z/sim");\nvoid g;\n' });
  const r = run(req);
  assert.equal(r.ok, false);
  assert.ok(r.stderr.includes("games/z/sim"));
});

test("template-literal dynamic import and bare games-specifier imports fail", () => {
  const tpl = fixtureCore({ "tpl.ts": 'const m = await import(`games/t/sim`);\nvoid m;\n' });
  assert.equal(run(tpl).ok, false);
  const bare = fixtureCore({ "bare.ts": 'import { anything } from "../games";\nvoid anything;\n' });
  const r = run(bare);
  assert.equal(r.ok, false);
  assert.ok(r.stderr.includes("../games"));
});

test("a clean core fixture passes", () => {
  const dir = fixtureCore({
    "loop.ts": 'import { createRng } from "./contract/rng.ts";\nexport const r = createRng;\n',
    "sub/deep.ts": "export const x = 1;\n",
  });
  const r = run(dir);
  assert.equal(r.ok, true, r.stderr);
});

function fixtureTree(files: Record<string, string>): string {
  const dir = mkdtempSync(path.join(tmpdir(), "depcheck-"));
  // Story 3.2 guard: both walked trees must exist at the root (see fixtureCore).
  mkdirSync(path.join(dir, "core"), { recursive: true });
  mkdirSync(path.join(dir, "games"), { recursive: true });
  for (const [rel, text] of Object.entries(files)) {
    const full = path.join(dir, rel);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, text);
  }
  return dir;
}

test("a planted core import inside a sim SOURCE fails with file:line (AD-2 purity leg)", () => {
  const dir = fixtureTree({
    "games/x/sim/index.js": 'import { createGameInstance } from "../../../core/contract/index.ts";\nvoid createGameInstance;\n',
    "games/x/sim/world.js": 'export const w = 1;\n',
  });
  const r = run(dir);
  assert.equal(r.ok, false);
  assert.match(r.stderr, /games[/\\]x[/\\]sim[/\\]index\.js:1/);
  assert.match(r.stderr, /sim imports outside its own sim tree/);
});

test("sim tests may wire the real wrapper and sim sources may import their own tree: green (AD-2 leg's exempt + clean paths)", () => {
  const dir = fixtureTree({
    "games/x/sim/index.js": 'import { makeWorld } from "./world.js";\nexport const w = makeWorld;\n',
    "games/x/sim/world.js": "export const w = 1;\n",
    // the matrix demands sim tests drive the sim through the REAL wrapper:
    "games/x/sim/index.test.js": 'import { createGameInstance } from "../../../core/contract/index.ts";\nvoid createGameInstance;\n',
  });
  const r = run(dir);
  assert.equal(r.ok, true, r.stderr);
});

test("a planted cross-game import inside a presentation source fails with file:line (AD-2 presentation leg)", () => {
  const dir = fixtureTree({
    "games/x/presentation/adapter.js": 'import { CFG } from "../../y/sim/config.js";\nvoid CFG;\n',
    "games/y/sim/config.js": "export const CFG = 1;\n",
  });
  const r = run(dir);
  assert.equal(r.ok, false);
  assert.match(r.stderr, /games[/\\]x[/\\]presentation[/\\]adapter\.js:1/);
  assert.match(r.stderr, /presentation imports outside three\/Core\/its own game/);
});

test("a bare non-three engine import inside a presentation source fails (AD-2 presentation leg)", () => {
  const dir = fixtureTree({
    "games/x/presentation/adapter.js": 'import { Phaser } from "phaser";\nvoid Phaser;\n',
  });
  const r = run(dir);
  assert.equal(r.ok, false);
  assert.ok(r.stderr.includes('"phaser"'), r.stderr);
});

test("presentation sources may import three, Core, and their own game halves: green (AD-2 presentation leg's clean paths)", () => {
  const dir = fixtureTree({
    "games/x/presentation/adapter.js":
      'import * as THREE from "three";\nimport { CFG } from "../sim/config.js";\nimport * as S from "./sprites.js";\nimport { math } from "../../../core/contract/index.ts";\nvoid THREE; void CFG; void S; void math;\n',
    "games/x/presentation/sprites.js": "export const S = 1;\n",
    "games/x/sim/config.js": "export const CFG = 1;\n",
    "core/contract/index.ts": "export const math = 1;\n",
    "core/room/tokens.ts": "export const t = 1;\n",
  });
  const r = run(dir);
  assert.equal(r.ok, true, r.stderr);
});

// --- DW-46 (Story 2.8): the bare scan walked past a `${}`-bearing template
// as one bogus token — the gate saw NOTHING after it and planted violations
// passed green. The template-substitution-frame walk in ci/scan-support.mjs
// restores visibility at every position; these legs are that pin. Mutating
// scan-support back to the bare loop turns every red below green (the pin
// bites).

test("DW-46: a core -> games import AFTER a ${} template is cited at its own line:column (the toCss shape)", () => {
  const dir = fixtureCore({
    "after-tpl.ts":
      'export function toCss(hex: number): string {\n  return `#${hex.toString(16).padStart(6, "0")}`;\n}\nimport { createSim } from "../games/x/sim/index.js";\nvoid createSim;\n',
  });
  const r = run(dir);
  assert.equal(r.ok, false, "the after-template import must NOT pass green (DW-46)");
  assert.match(r.stderr, /core[/\\]after-tpl\.ts:4:27:/, r.stderr); // the citation sits at the SPECIFIER string
  assert.ok(r.stderr.includes("games/x/sim"), r.stderr);
});

test("DW-46: a sim source with a ${} template then an escaping import is cited under the sim purity rule", () => {
  const dir = fixtureTree({
    "games/x/sim/index.js":
      'const label = `${1 + 2}`;\nimport { createGameInstance } from "../../../core/contract/index.ts";\nvoid createGameInstance;\n',
  });
  const r = run(dir);
  assert.equal(r.ok, false);
  assert.match(r.stderr, /games[/\\]x[/\\]sim[/\\]index\.js:2/, r.stderr);
  assert.match(r.stderr, /sim imports outside its own sim tree/, r.stderr);
});

test("DW-46: a presentation source with a ${} template then a banned engine import is cited under the presentation purity rule", () => {
  const dir = fixtureTree({
    "games/x/presentation/adapter.js":
      'const label = `${ "hi" }`;\nimport { Phaser } from "phaser";\nvoid Phaser;\n',
  });
  const r = run(dir);
  assert.equal(r.ok, false);
  assert.match(r.stderr, /games[/\\]x[/\\]presentation[/\\]adapter\.js:2/, r.stderr);
  assert.ok(r.stderr.includes('"phaser"'), r.stderr);
});

// DW-46's frame-depth law, made load-bearing by DW-73 (Story 3.2): the old
// walk RETURNED the final frame depth and every consumer discarded it —
// balanced source returned 0 and desynced source returned 1, green either
// way. The walk now RETURNS 0 only for balanced source and THROWS
// ScannerDesyncError otherwise, so this pin is a loud-desync pin: mutating
// the frame stack (or the regex lexing that keeps the DW-73 witness
// balanced) either false-throws on a green source or throws-no-more on a
// desynced one — both reddening here.
test("DW-46 x DW-73: balanced walks end at depth 0; a desynced walk throws LOUD (never a depth nobody reads) and draws no false citation", () => {
  const nested =
    'const a = `${ {c:1} }`;\nconst b = `${ `${ {d:2} }` }`;\nconst c = `${ f({e: [3, {g: 4}]}) }`;\nimport { anything } from "../games";\nvoid anything;\n';
  assert.equal(forEachToken(nested, () => {}), 0, "the substitution-frame stack ends at depth 0 — no frame is left open");
  const dw73witness = 'const probe = `${/x{2/.test(s)}`;\nimport { createSim } from "../games/x/sim/index.js";\nvoid createSim;\n';
  assert.equal(forEachToken(dw73witness, () => {}), 0, "the DW-73 witness (regex literal inside a substitution) no longer desyncs the frame stack — regex bodies lex as one opaque token (mutation: drop the regex-literal lexing from forEachToken and this source desyncs to an unclosed frame — red here)");
  assert.throws(
    () => forEachToken('const s = `${ {a:1 `;\nimport { anything } from "../games";\n', () => {}),
    (err: unknown) => err instanceof ScannerDesyncError && typeof err.desyncPos === "number",
    "an unclosed substitution frame at EOF throws ScannerDesyncError citing the frame's opening position (mutation: return frames.length instead of throwing and this assert dies — the silent-discarnation DW-73 reds here)",
  );
  const dir = fixtureCore({ "nested.ts": nested });
  const r = run(dir);
  assert.equal(r.ok, false);
  assert.match(r.stderr, /nested\.ts:4/, r.stderr);
  assert.equal((r.stderr.match(/Core imports/g) ?? []).length, 1, `exactly one citation — no false red on braces or template parts:\n${r.stderr}`);
});

// DW-73 (Story 3.2): the regex-in-substitution source used to blind the walk
// — moduleSpecifiers returned [] and the planted AD-1 import passed green.
// With regex-aware lexing the token after the desync point is SEEN, and the
// gate reds it at its own position.
test("DW-73: an import AFTER the regex-in-substitution desync shape is cited, never silently dropped", () => {
  const dir = fixtureCore({
    "dw73.ts": 'const probe = `${/x{2/.test(s)}`;\nimport { createSim } from "../games/x/sim/index.js";\nvoid createSim;\n',
  });
  const r = run(dir);
  assert.equal(r.ok, false, "the after-desync import must NOT pass green (DW-73) (mutation: disable the regex-literal lexing branch in forEachToken and this witness desyncs — the :2:27 import citation is replaced by a desync citation and the line:col match dies here; the balanced-walk pin above throws with it)");
  assert.match(r.stderr, /core[/\\]dw73\.ts:2:27:/, r.stderr); // the citation sits at the SPECIFIER string, after the former desync point
  assert.ok(r.stderr.includes("games/x/sim"), r.stderr);
});

// Story 3.2 review (E1): DIVISION_PRECEDING's keyword half. `this / 2;
// import ... from "../games/..."` on ONE line — without ThisKeyword the
// slash opens a mis-lexed regex that swallows the span through the
// specifier's first slash, EATING the `from` keyword: the AD-1 violation
// walks green. Same law twin in ci/lint-bans.test.ts.
test("a value-ending keyword before a slash keeps the rest of the line's import visible (DIVISION_PRECEDING keywords)", () => {
  const dir = fixtureCore({
    "kw.ts": 'export const scale = this / 2; import { createSim } from "../games/x/sim/index.js";\nvoid createSim;\n',
  });
  const r = run(dir);
  assert.equal(r.ok, false, "the after-division import must NOT be swallowed by a mis-lexed regex (mutation: drop ThisKeyword from DIVISION_PRECEDING in ci/scan-support.mjs and the span `/ 2; import { createSim } from \"../` lexes as one opaque regex literal — the specifier is never seen, this fixture greens, red here)");
  assert.ok(r.stderr.includes("games/x/sim"), r.stderr);
});

// DW-73: when lexing cannot recover (unbalanced substitution generally), the
// propagated desync becomes a per-file red citation at the frame's opening
// position — depcheck never scans on past a desync, and never green-passes
// one.
test("DW-73: an unrecoverable token-walk desync is red-cited per file at the unclosed frame's position, exit 1", () => {
  const dir = fixtureCore({
    "desync.ts": 'const s = `${ {a:1 `;\nimport { createSim } from "../games/x/sim/index.js";\nvoid createSim;\n',
  });
  const r = run(dir);
  assert.equal(r.ok, false, "a desynced walk must go LOUD, never return a partial specifier list (mutation: swallow the desync in depcheck.mjs's specHits and the planted games import walks green — red here)");
  assert.match(r.stderr, /desync\.ts:1:11: token-walk desync \(DW-73\)/, r.stderr); // cites the TemplateHead position of the unclosed frame
  assert.ok(r.stderr.includes("scan-support: token walk desynced"), r.stderr);
  assert.equal((r.stderr.match(/Core imports/g) ?? []).length, 0, "no specifier scan past the desync — the import is NOT cited from a partial walk; the desync citation owns the file");
});

// Story 3.2 sibling guards (the posture manifest-lint and lint-bans already
// pinned; depcheck was the outlier with neither).
test("Story 3.2: --root without a value exits 2 with a usage error", () => {
  let status = 0;
  let stderr = "";
  try {
    execFileSync(process.execPath, [SCRIPT, "--root"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (err) {
    const e = err as { status?: number; stderr?: string };
    status = e.status ?? 1;
    stderr = e.stderr ?? "";
  }
  assert.equal(status, 2, `usage is a distinct exit from a rules red (mutation: delete the --root guard and the script dies on path.resolve(undefined) with a TypeError, exit 1):\n${stderr}`);
  assert.match(stderr, /--root requires a value/, "the usage line is cited");
});

test("Story 3.2: a root without a core/ directory is red — this gate never green-passes nothing", () => {
  const root = mkdtempSync(path.join(tmpdir(), "depcheck-nocore-"));
  mkdirSync(path.join(root, "games"), { recursive: true });
  const r = run(root);
  assert.equal(r.ok, false, "a walk that validated NOTHING must not exit 0 (mutation: delete the anti-vacuous-green guard and this run exits 0 — a vacuous green)");
  assert.match(r.stderr, /no core\/ directory under/, `the missing tree is cited:\n${r.stderr}`);
});

test("Story 3.2: a root without a games/ directory is red — the guard's other half (AD-2 legs would scan nothing)", () => {
  const root = mkdtempSync(path.join(tmpdir(), "depcheck-nogames-"));
  mkdirSync(path.join(root, "core"), { recursive: true });
  const r = run(root);
  assert.equal(r.ok, false, "a half-walk is not a pass: the AD-2 purity legs validated NOTHING (mutation: gate the guard on core/ only and this run exits 0 with only the AD-1 leg scanned)");
  assert.match(r.stderr, /no games\/ directory under/, `the missing tree is cited:\n${r.stderr}`);
});

// Story 3.2 review (E9): the directory guards' empty-skeleton case — both
// trees EXIST but hold no source file, and the walk has still validated
// NOTHING.
test("Story 3.2: a root whose core/ and games/ hold no source files is red — the empty-skeleton case of the same law", () => {
  const root = mkdtempSync(path.join(tmpdir(), "depcheck-skeleton-"));
  mkdirSync(path.join(root, "core"), { recursive: true });
  mkdirSync(path.join(root, "games"), { recursive: true });
  const r = run(root);
  assert.equal(r.ok, false, "both trees existed and the walk still validated NOTHING (mutation: delete the zero-source guard in ci/depcheck.mjs and this run exits 0 — an empty skeleton greens the AD-1/AD-2 gate)");
  assert.match(r.stderr, /no non-test source file under/, `the empty walk root is cited:\n${r.stderr}`);
});

// CR pass: the zero-source guard COUNTED core test files (coreFiles is
// unfiltered), so a core/ holding only *.test.ts over empty games trees
// green-passed while the citation claimed "no non-test source file".
// One leg for the message's real law.
test("Story 3.2 CR: a core/ holding only test files over empty games/ is red — the guard counts non-test sources, not any file", () => {
  const root = mkdtempSync(path.join(tmpdir(), "depcheck-testonly-"));
  mkdirSync(path.join(root, "core"), { recursive: true });
  mkdirSync(path.join(root, "games"), { recursive: true });
  writeFileSync(path.join(root, "core", "rng.test.ts"), 'import { createRng } from "./contract/rng.ts";\nvoid createRng;\n');
  const r = run(root);
  assert.equal(r.ok, false, "test files alone prove nothing about the shipped source trees (mutation: count coreFiles.length in the zero-source guard — the pre-CR shape — and this fixture exits 0 while the citation still claims no non-test source: red here)");
  assert.match(r.stderr, /no non-test source file under/, `the empty-of-shipped-source root is cited:\n${r.stderr}`);
});

test("DW-46: a compliant template-heavy core file stays green (templates before and after imports, nested substitutions, template-form dynamic import)", () => {
  const dir = fixtureCore({
    "heavy.ts":
      // (DW-73 fix: the nested substitution here used to read `${ {q: 2}` —
      // an UNTERMINATED template the old depth-discarding walk tolerated.
      // A compliant fixture must be balanced source: `${ {q: 2} }`.)
      'import { createRng } from "./contract/rng.ts";\nconst a = `${1}`;\nconst b = `x${ {o: {p: 1}} }y${ `${ {q: 2} }` }z`;\nexport const r = createRng;\nexport const paint = (hex: number) => `#${hex.toString(16).padStart(6, "0")}`;\nconst dyn = await import(`./contract/rng.ts`);\nvoid dyn;\n',
  });
  const r = run(dir);
  assert.equal(r.ok, true, r.stderr);
});

// --- QA pass (Story 2.8): unpinned halves of the story's own claims, one
// leg each; every mutation below is recorded in the spec's Verification.

// DW-46's claim is the gates see specifiers at EVERY position — and every
// specifier SHAPE. The four legs above pin the static import-from shape
// after a ${} template; the dynamic import()/require() shapes are pinned by
// the pre-DW-46 legs only at pre-template positions. This is their
// post-template shape. Mutation: drop the dynamic (OpenParen + Import/
// Require adjacency) clause from ci/scan-support.mjs's moduleSpecifiers —
// both specifiers vanish and the fixture passes green (leg red; the two
// pre-DW-46 dynamic legs red with it).
test("QA DW-46: dynamic import() and require() specifiers AFTER a ${} template are cited at their own lines", () => {
  const dir = fixtureCore({
    "after-tpl-dyn.ts":
      'const label = `${1 + 2}`;\nconst dyn = await import("games/y/sim");\nconst req = require("games/z/sim");\nvoid dyn; void req;\n',
  });
  const r = run(dir);
  assert.equal(r.ok, false, "post-template dynamic/require specifiers must NOT pass green (DW-46)");
  assert.match(r.stderr, /after-tpl-dyn\.ts:2/, r.stderr);
  assert.match(r.stderr, /after-tpl-dyn\.ts:3/, r.stderr);
  assert.ok(r.stderr.includes("games/y/sim"), r.stderr);
  assert.ok(r.stderr.includes("games/z/sim"), r.stderr);
  assert.equal((r.stderr.match(/Core imports/g) ?? []).length, 2, `both dynamic forms cited, nothing else:\n${r.stderr}`);
});

// The walk's false-red guard: `from` as a method name or object key is not
// a specifier (the scan-support law) — the AC's "no legit construct draws a
// false citation" half at the shapes the green fixtures never exercise.
// Mutation: loosen staticFrom to match FromKeyword at prevPrev as well as
// prev — the { from: "games/b" } object key gets cited and this leg goes
// red (no other leg contains these shapes).
test("QA: a .from(...) method call and a { from: \"...\" } object key draw no citation (no false red)", () => {
  const dir = fixtureCore({
    "not-a-spec.ts": 'log.from("games/a");\nconst cfg = { from: "games/b" };\nvoid cfg;\n',
  });
  const r = run(dir);
  assert.equal(r.ok, true, r.stderr);
});

// The story's Always constraint — the stderr citation format is byte-stable
// (the legs above match loose regexes; nothing pinned the exact bytes).
// Mutation: reword the AD-1 violation message in ci/depcheck.mjs
// ("Core imports games/**:" -> "Core imports from games/**:") — every regex
// leg stays green and only this exact-equality leg goes red.
test("QA: depcheck's stderr citation format is byte-stable (exact bytes for a known violation)", () => {
  const dir = fixtureCore({
    "fmt.ts": 'import { createSim } from "../games/x/sim/index.js";\nexport const s = createSim;\n',
  });
  const r = run(dir);
  assert.equal(r.ok, false);
  const rel = path.join("core", "fmt.ts");
  assert.equal(
    r.stderr,
    `depcheck: ${rel}:1:27: Core imports games/**: "../games/x/sim/index.js"\n` +
      "depcheck: 1 import-direction violation(s) found (AD-1: the registry is Core's only game surface; AD-2: a sim imports only its own sim tree; a presentation imports three/Core/its own game only)\n",
  );
});

// --- Review pass (Story 2.8): the QA block's "every specifier SHAPE" claim
// left two shapes unpinned. The bare side-effect `import "games/x"` clause
// had no red leg anywhere — dropping it left the suite green — and the
// dynamic clause read only string / no-substitution-template specifiers, so
// an `import(`games/${x}/sim`)` bearing a substitution passed the gate
// green (head segment uncited). Both shapes now ride these legs.

test("DW-46 (review): a bare side-effect games import after a ${} template is cited at its own line", () => {
  const dir = fixtureCore({
    "bare-side.ts": 'const label = `${1 + 2}`;\nimport "games/s/sim";\n',
  });
  const r = run(dir);
  assert.equal(r.ok, false, "the bare side-effect import must NOT pass green (DW-46 shape)");
  assert.match(r.stderr, /core[/\\]bare-side\.ts:2:8:/, r.stderr); // the citation sits at the specifier string
  assert.ok(r.stderr.includes("games/s/sim"), r.stderr);
});

test("DW-46 (review): a ${}-bearing dynamic import specifier after a ${} template is cited at its head, and holder.import()/require() method calls draw no citation", () => {
  const dir = fixtureCore({
    "dyn-tpl.ts":
      'const label = `${1 + 2}`;\nconst m = await import(`games/t/${label}/sim`);\nvoid m;\n',
  });
  const r = run(dir);
  assert.equal(r.ok, false, "the substituted dynamic specifier must NOT pass green (AD-1: any Core -> game import fails)");
  assert.match(r.stderr, /dyn-tpl\.ts:2:24:/, r.stderr); // the citation sits at the template head
  assert.ok(r.stderr.includes("games/t/"), r.stderr); // the head segment up to the substitution is cited
  const clean = fixtureCore({
    "member.ts": 'export const holder = { import: (s: string) => s, require: (s: string) => s };\nholder.import("games/a");\nholder.require("games/b");\n',
  });
  const c = run(clean);
  assert.equal(c.ok, true, `method-call import/require must not read as specifiers (no false red):\n${c.stderr}`);
});
