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
import { forEachToken } from "./scan-support.mjs";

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

test("DW-46: nested substitutions and object literals inside ${} end balanced (frame depth 0) and draw no false citation — only the following import is cited", () => {
  const nested =
    'const a = `${ {c:1} }`;\nconst b = `${ `${ {d:2} }` }`;\nconst c = `${ f({e: [3, {g: 4}]}) }`;\nimport { anything } from "../games";\nvoid anything;\n';
  assert.equal(forEachToken(nested, () => {}), 0, "the substitution-frame stack ends at depth 0 — no frame is left open");
  const dir = fixtureCore({ "nested.ts": nested });
  const r = run(dir);
  assert.equal(r.ok, false);
  assert.match(r.stderr, /nested\.ts:4/, r.stderr);
  assert.equal((r.stderr.match(/Core imports/g) ?? []).length, 1, `exactly one citation — no false red on braces or template parts:\n${r.stderr}`);
});

test("DW-46: a compliant template-heavy core file stays green (templates before and after imports, nested substitutions, template-form dynamic import)", () => {
  const dir = fixtureCore({
    "heavy.ts":
      'import { createRng } from "./contract/rng.ts";\nconst a = `${1}`;\nconst b = `x${ {o: {p: 1}} }y${ `${ {q: 2}` }z`;\nexport const r = createRng;\nexport const paint = (hex: number) => `#${hex.toString(16).padStart(6, "0")}`;\nconst dyn = await import(`./contract/rng.ts`);\nvoid dyn;\n',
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
