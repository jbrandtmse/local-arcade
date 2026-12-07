// Story 3.3 pinning: the registration append tool — the first machine
// consumer of the gate verdict (FR-8/FR-17, AD-9). One leg per I/O matrix
// row, all against mkdtemp fixture trees mirroring ci/l1-gate.test.ts's
// fixture shape (fixture root carries its own package.json ESM marker, core/,
// games/mini manifest + sim, generated registry, ci/l1-budgets.json) — the
// gate legs are the repo's REAL ci/ scripts executed against the fixture
// root (--root), never mocks. Green append: exit 0 and the row carries
// {gameId, seq 1, revision 1, manifestRef == sha256(canonical manifest
// JSON), op "registered"}; manifest bytes unchanged. Red gate (lint-red sim,
// cap overrun): non-zero, the failing script's citations relayed, the ledger
// absent or byte-identical — red gate = game cannot be placed. Appending
// onto a tampered history is refused (shared validator). The end-to-end leg
// runs in a scratch GIT repo: registration changes ONLY arcade-ledger.json
// (+ games/<id>/) — zero Core files (FR-8) — with depcheck green. QA legs:
// the DW-83 boundary (a game the root's generated registry lacks is refused
// at L1, ledger untouched — pinned, not fixed) and the registration skill's
// quoted command executed verbatim from the registration root (the headless
// limit of the skill probe; host judgment stays 3.9's). Story 3.4 rewires
// the ladder with the placement leg (ci/layout-lint.mjs, after depcheck):
// the second-registration leg now rides its idempotent posture, and a new
// full-room leg pins the step is real (a refused placement relays through,
// the ledger untouched). Story 3.8 extends the tool with the lifecycle ops
// (--op refurbished/removed): a standing precheck refuses a not-standing
// id BEFORE the gate ladder (the op-history tie — DW-86), the ladder goes
// op-aware (a removal sheds the candidate-scoped legs, keeps the whole-tree
// ones), and the lifecycle legs below pin refuse-not-replace at the tool
// tier. The full register->refurbish->remove->re-register walk lives in
// tools/lifecycle-e2e.test.ts. Story 3.9 (the DW-83 inversion + DW-93's
// byte-restore law): the ladder now carries the three generator legs
// (`--candidate <gameId>`, tools/candidate-row.mjs law) — an un-pre-planted
// game greens end-to-end because the ladder regrows its own registry entry
// before L1, and every regenerated census is byte-restored on EVERY exit;
// the fixture trees carry the Core modules the generator legs load
// (room tokens, slot-config revisions, the seat-key table) and the rules
// asset gen-cards' bytes law demands. The placement/tamper citations
// re-anchor to the generator legs that now run first.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const TOOL = path.resolve(import.meta.dirname, "ledger-append.mjs");
const VALIDATE = path.resolve(import.meta.dirname, "ledger-validate.mjs");
const MANIFEST_LINT = path.resolve(import.meta.dirname, "..", "ci", "manifest-lint.mjs");
const L1GATE = path.resolve(import.meta.dirname, "..", "ci", "l1-gate.mjs");
const REPO = path.resolve(import.meta.dirname, "..");

interface RunResult {
  status: number;
  stdout: string;
  stderr: string;
}

function runTool(script: string, rootDir: string, extraArgs: string[] = [], env?: Record<string, string>): RunResult {
  try {
    const stdout = execFileSync(process.execPath, [script, "--root", rootDir, ...extraArgs], {
      encoding: "utf8",
      env: env == null ? process.env : { ...process.env, ...env },
    });
    return { status: 0, stdout, stderr: "" };
  } catch (err) {
    const e = err as { status?: number; stdout?: string; stderr?: string };
    return { status: e.status ?? 1, stdout: e.stdout ?? "", stderr: e.stderr ?? "" };
  }
}

function runAppend(rootDir: string, extraArgs: string[] = ["--game", "mini"], env?: Record<string, string>): RunResult {
  return runTool(TOOL, rootDir, extraArgs, env);
}

// Local canonical-hash witness for the manifestRef equality pins.
function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      out[key] = canonicalize((value as Record<string, unknown>)[key]);
    }
    return out;
  }
  return value;
}
function refOf(doc: unknown): string {
  return createHash("sha256").update(JSON.stringify(canonicalize(doc)), "utf8").digest("hex");
}

function manifestJson(over: Record<string, unknown> = {}): string {
  return JSON.stringify(
    { id: "mini", title: "Mini", originalYear: 1980, attribution: "fixture", cabinetType: "stand-up", seed: 4242, busy: 0.5, controls: { vocab: 1, axes: ["move"], buttons: ["fire"], aim: [] }, scoreHigherIsBetter: true, rulesText: "assets/rules.txt", buildRef: "0123456789abcdef0123456789abcdef01234567", ...over },
    null,
    2,
  );
}

// The fixture sim, in the conformance.test.ts / l1-gate fixture shape.
// `kind` plants exactly one defect per red-leg: "never" (cap overrun),
// "lintred" (Math.random in the sim half — red at lint-bans, never reaches
// L1), and "ad2escape" (a bare node: import escaping the sim's own tree —
// red at depcheck ONLY: lint-bans token-scans for banned APIs, and the
// import loads fine under l1-gate's sandbox, so the sim still ends green).
// Otherwise green.
function simSource(kind = "green"): string {
  if (kind === "ad2escape") return `import "node:util";\n` + simSource("green");
  const body = kind === "lintred" ? "state.roll = Math.random(); " : "state.roll = ctx.rng.uniform(); ";
  const endAt = kind === "never" ? "999999999" : "6";
  return (
    `// fixture sim (kind: ${kind})\n` +
    `export function createSim(ctx) {\n` +
    `  const state = ctx.gated({ t: 0, attractT: 0, roll: 0 });\n` +
    `  let mode = "attract";\n` +
    `  let out = [];\n` +
    `  return {\n` +
    `    tick() {\n` +
    `      if (mode === "attract") { state.attractT += 1; return; }\n` +
    `      state.t += 1;\n` +
    `      ${body}if (state.t === ${endAt}) out.push({ type: "roundBreak", payload: { at: state.t } });\n` +
    `    },\n` +
    `    events() { const p = out; out = []; return p; },\n` +
    `    snapshot() { return { t: state.t, attractT: state.attractT, roll: state.roll }; },\n` +
    `    attract() { mode = "attract"; },\n` +
    `    autoplay() { mode = "autoplay"; },\n` +
    `  };\n` +
    `}\n`
  );
}

// registryEntry=false plants a generated registry WITHOUT the game's entry —
// the DW-83 boundary shape (QA): today l1-gate needs a committed registry
// entry, and the entry derives only from ledger winners, which the append
// can only emit after a green gate. Every other fixture here pre-plants the
// entry (the bootstrap's posture); this switch exposes the seam.
function fixtureTree(simKind = "green", manifest: Record<string, unknown> = {}, cap = 50, registryEntry = true): string {
  const root = mkdtempSync(path.join(tmpdir(), "ledger-append-"));
  // ESM marker: the fixture registry imports the .js sim; without it Node
  // parses the sim as CommonJS and the registry import dies.
  writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: "ledger-append-fixture", private: true, type: "module" }));
  // depcheck's anti-vacuous-green guard wants BOTH core/ and games/ trees
  // with a non-test source — the fixture carries a trivial Core file.
  mkdirSync(path.join(root, "core"), { recursive: true });
  writeFileSync(path.join(root, "core", "fixture-core.ts"), "export const CORE_MARKER = 1;\n");
  const simDir = path.join(root, "games", "mini", "sim");
  mkdirSync(simDir, { recursive: true });
  writeFileSync(path.join(simDir, "index.js"), simSource(simKind));
  writeFileSync(path.join(root, "games", "mini", "manifest.json"), manifestJson(manifest));
  mkdirSync(path.join(root, "generated"), { recursive: true });
  writeFileSync(
    path.join(root, "generated", "game-registry.ts"),
    registryEntry
      ? "import { createSim as mini } from \"../games/mini/sim/index.js\";\n" +
        "export const gameRegistry = [{ id: \"mini\", seed: 4242, createSim: mini }];\n"
      : "export const gameRegistry = [];\n",
  );
  // Story 3.5 (AD-8 ladder leg): the character-lint step gates every
  // append, so the fixture carries its own lettering census — one
  // room-text record, mini's placement (marquee title + screen zones),
  // and mini's instruction card. Self-contained data modules: the lint
  // imports the census for values, no law imports.
  mkdirSync(path.join(root, "core", "room"), { recursive: true });
  writeFileSync(
    path.join(root, "core", "room", "signage.ts"),
    'export const signSurfaces = [{ id: "fixture-flyer", kind: "room-sign", text: "MOVE: W A S D" }];\n',
  );
  // Story 3.9 (the ladder's generator legs): gen-placements EMITS a census
  // that imports <root>/core/room/tokens.ts (hue values) and
  // <root>/core/room/slot-config.ts (revision ids) — and the character-lint
  // leg then IMPORTS that regenerated census for values. gen-cards
  // dynamic-imports <root>/core/input/seat-keys.ts (the DW-78 one-source
  // law; DW-90's union fallback only fires for ids without a row). Fixture
  // mirrors: token hexes arbitrary but present; the seat-keys row binds
  // exactly mini's declared slots (move axes, fire button).
  writeFileSync(
    path.join(root, "core", "room", "tokens.ts"),
    "export const GLOW_CYAN = 0x5bc8ff;\nexport const GLOW_MARQUEE = 0xffc46b;\nexport const GLOW_SITDOWN = 0x6fe0c2;\nexport const GLOW_VIOLET = 0xb07cff;\nexport const PAPER_CARD = 0xf2e8d4;\n",
  );
  writeFileSync(
    path.join(root, "core", "room", "slot-config.ts"),
    'export const WALL_SLOT_REVISION = "fixture-wallslots-r1";\nexport const PINBALL_SLOT_REVISION = "fixture-pinballslots-r1";\n',
  );
  mkdirSync(path.join(root, "core", "input"), { recursive: true });
  writeFileSync(
    path.join(root, "core", "input", "seat-keys.ts"),
    'export const SEAT_KEYS = { mini: { axes: { move: { minus: ["ArrowLeft"], plus: ["ArrowRight"] } }, buttons: { fire: ["KeyZ"] } } };\n',
  );
  // The rules asset gen-cards' bytes law reads (manifest.rulesText).
  mkdirSync(path.join(root, "games", "mini", "assets"), { recursive: true });
  writeFileSync(path.join(root, "games", "mini", "assets", "rules.txt"), "Burn the loops.\n");
  writeFileSync(
    path.join(root, "generated", "game-placements.ts"),
    'export const gamePlacements = [{ volumeId: "cabinet-B0", slotId: "B0", title: "Mini", screenZones: { attract: "Mini", next: "NEXT", score: [] }, gameId: "mini", busy: true, cabinetType: "stand-up" }];\n',
  );
  writeFileSync(
    path.join(root, "generated", "game-card-content.ts"),
    'export const gameCardContent = [{ gameId: "mini", kind: "instruction-card", heading: "MINI", rulesLines: ["Burn the loops."], controlsLines: ["move: LEFT ARROW / RIGHT ARROW", "fire: Z"], attribution: "fixture" }];\n',
  );
  mkdirSync(path.join(root, "ci"), { recursive: true });
  writeFileSync(
    path.join(root, "ci", "l1-budgets.json"),
    JSON.stringify({ defaultAutoplayCap: 1000, games: { mini: { autoplayCap: cap, measuredEndTick: 5, measuredOn: "node" } } }, null, 2),
  );
  fixtureRoots.push(root);
  return root;
}

// Fixture hygiene (registry-e2e.test.ts's law): every temp tree this suite
// creates is removed when the process exits — legs read their fixtures
// DURING the test, so exit-time removal is enough to stop %TEMP% from
// growing on every `npm test`.
const fixtureRoots: string[] = [];
process.on("exit", () => {
  for (const d of fixtureRoots) rmSync(d, { recursive: true, force: true, maxRetries: 3 });
});

// Plant a valid existing ledger (one mini rev1 row) — append legs that need
// a history start from here.
function plantLedger(root: string, over: Record<string, unknown> = {}): void {
  const row = { gameId: "mini", seq: 1, revision: 1, manifestRef: refOf(JSON.parse(readFileSync(path.join(root, "games", "mini", "manifest.json"), "utf8"))), op: "registered", ...over };
  writeFileSync(path.join(root, "arcade-ledger.json"), JSON.stringify([row], null, 2) + "\n");
}

test("green append: exit 0; ledger created with the AD-9 row; manifest bytes unchanged; validator green after", () => {
  const root = fixtureTree();
  const manifestPath = path.join(root, "games", "mini", "manifest.json");
  const manifestBefore = readFileSync(manifestPath);
  const res = runAppend(root);
  assert.equal(res.status, 0, `expected green, stderr:\n${res.stderr}(mutation: neuter the ladder (return before the steps loop) and the red-gate legs below all receive appends — red here)`);
  assert.ok(res.stdout.includes("mini rev 1 registered"), `the verdict names the row:\n${res.stdout}`);
  const ledger = JSON.parse(readFileSync(path.join(root, "arcade-ledger.json"), "utf8")) as Array<Record<string, unknown>>;
  assert.deepEqual(ledger, [
    {
      gameId: "mini",
      seq: 1,
      revision: 1,
      manifestRef: refOf(JSON.parse(manifestBefore.toString())),
      op: "registered",
    },
  ], "the row carries exactly {gameId, seq 1, revision 1, manifestRef == sha256(canonical manifest JSON), op registered} (mutation: hash raw manifest BYTES in ledger-validate.mjs and this ref no longer matches the canonical computation — red here)");
  assert.ok(Buffer.compare(readFileSync(manifestPath), manifestBefore) === 0, "registration never edits the game: manifest bytes identical");
  const check = runTool(VALIDATE, root);
  assert.equal(check.status, 0, `the appended ledger validates with the shared validator:\n${check.stderr}(mutation: append a manifestRef computed differently than validateLedger expects and this cross-tool witness reddens)`);
});

// Matrix row "red gate refuses" (a): one lint-red leg.
test("lint-red sim refuses the append: citations relayed, ledger never created (red gate = game cannot be placed)", () => {
  const root = fixtureTree("lintred");
  const res = runAppend(root);
  assert.equal(res.status, 1, `a Math.random sim must not be placeable (mutation: skip a failing ladder step and a nondeterministic sim enters the sealed bundle — FR-17 dies, red here)`);
  assert.match(res.stderr, /ledger-append: ci\/lint-bans\.mjs exited 1/, "the failing step is named (mutation: swallow child exit codes and the verdict says GREEN — red here):\n" + res.stderr);
  assert.match(res.stderr, /red gate = game cannot be placed/, "the verdict law, verbatim:\n" + res.stderr);
  assert.match(res.stderr, /games[\\/]mini[\\/]sim[\\/]index\.js:\d+:\d+: no-math-random/, `lint-bans' own file:line:col citation relayed through (stdio inherit, not re-summarized):\n${res.stderr}`);
  assert.ok(!readFileSyncOrAbsent(root), "the ledger stays absent — a refused append never creates it");
});

function readFileSyncOrAbsent(root: string): unknown {
  try {
    return readFileSync(path.join(root, "arcade-ledger.json"));
  } catch {
    return false;
  }
}

// Matrix row "red gate refuses" (b): cap overrun with no canonical end event.
test("L1 cap overrun refuses the append: the l1-gate citation is relayed, ledger stays absent", () => {
  const root = fixtureTree("never", {}, 10);
  const res = runAppend(root);
  assert.equal(res.status, 1, `a never-ending sim must not be placeable (mutation: drop the l1-gate step from the ladder and this fixture greens — the row lands, the ledger exists, every assertion in this leg reddens; the end-state law stops binding at registration time)`);
  assert.match(res.stderr, /ledger-append: ci\/l1-gate\.mjs exited 1/, "the L1 step is the one that failed:\n" + res.stderr);
  assert.match(res.stderr, /no canonical gameEnded\/roundBreak within 10 ticks/, "l1-gate's cap-overrun citation relayed verbatim (the 3.2 verdict is consumed mechanically):\n" + res.stderr);
  assert.equal(readFileSyncOrAbsent(root), false, "ledger byte-identical (absent stays absent)");
});

// DW-93 tree-exactness at the DIRECTORY level (3.9 review — edge-case
// hunter): the snapshot law says the tree ends "exactly as it started, … or
// no files at all where none were before". A root with NO generated/ tree
// must end with no directory at all — the generator legs CREATE it mid-
// ladder; file-only removal used to leave an empty one behind.
test("the census restore is tree-exact at the DIRECTORY level: a ladder over a root with NO generated/ tree leaves no directory behind (mutation: drop the snap.size===0 branch from restoreGeneratedDir in tools/ledger-append.mjs — the ladder still refuses identically, but generated/ survives as an empty directory: existsSync true, red here)", () => {
  const root = fixtureTree("never", {}, 10);
  rmSync(path.join(root, "generated"), { recursive: true, force: true });
  assert.ok(!existsSync(path.join(root, "generated")), "precondition: the root starts census-less");
  const res = runAppend(root);
  assert.equal(res.status, 1, `the never-ending sim still refuses:\n${res.stderr}`);
  assert.match(res.stderr, /ledger-append: ci\/l1-gate\.mjs exited 1/, "the gen legs ran (census created mid-ladder) and L1 is the death — the restore's chance: \n" + res.stderr);
  assert.ok(!existsSync(path.join(root, "generated")), "no empty generated/ survives where none was — directory-level tree-exactness on the RED exit");
  assert.equal(readFileSyncOrAbsent(root), false, "the ledger stays absent (the tool's one write never happened)");
});

// Review pass 3.3: per-step witnesses for the two ladder legs that had no
// distinguishing red before (the `nosuch` leg's citation regex is matched
// by lint-bans' output too, so it never pinned the manifest-lint step;
// depcheck never reddened in any fixture). Each fixture plants exactly one
// defect the OTHER steps tolerate — with its step dropped from the ladder,
// the rest greens and the row lands, so each leg pins its step.
test("a schema-invalid Manifest refuses the append: manifest-lint citation relayed, ledger never created", () => {
  const root = fixtureTree("green", { attribution: undefined });
  const res = runAppend(root);
  assert.equal(res.status, 1, `an incomplete Manifest must not be placeable (mutation: drop the ci/manifest-lint.mjs step from the ladder in tools/ledger-append.mjs — manifest-lint is the ONLY step that reddens on a missing attribution, so this fixture greens and the row lands; AD-12 enforcement at registration dies — red here)`);
  assert.match(res.stderr, /ledger-append: ci\/manifest-lint\.mjs exited 1/, "the failing step is named:\n" + res.stderr);
  assert.match(res.stderr, /missing required field "attribution"/, `manifest-lint's field-path citation relayed verbatim:\n${res.stderr}`);
  assert.equal(readFileSyncOrAbsent(root), false, "ledger never created");
});

test("an AD-2 import escape refuses the append: depcheck citation relayed, ledger never created", () => {
  const root = fixtureTree("ad2escape");
  const res = runAppend(root);
  assert.equal(res.status, 1, `a sim importing outside its own sim tree must not be placeable (mutation: drop the ci/depcheck.mjs step from the ladder — the node:util import is invisible to lint-bans and loads fine under l1-gate, so the ladder greens and the row lands; AD-1/AD-2 enforcement at registration dies — red here)`);
  assert.match(res.stderr, /ledger-append: ci\/depcheck\.mjs exited 1/, "the depcheck step is the one that failed:\n" + res.stderr);
  assert.match(res.stderr, /sim imports outside its own sim tree \(AD-2\): "node:util"/, `depcheck's own file:line:col citation relayed through:\n${res.stderr}`);
  assert.equal(readFileSyncOrAbsent(root), false, "ledger never created");
});

// Story 3.4 added the placement replay to the ladder — this fixture proves
// it is REAL (manifest-lint/lint-bans/depcheck all green for mini while the
// room is already full) and it sits BEFORE the ~35 s L1 run. Story 3.9
// re-anchors the citation: the placement replay now lands first at the
// gen-placements candidate leg (the generator refuses pre-emission with the
// very layoutRoom refusal); the sim sources for the standing 20 are planted
// because the gen-registry candidate leg validates every winner's sim path
// (AD-1 home law) before the replay leg runs.
test("a full room refuses the append: the placement replay refusal is relayed (gen-placements leg), L1 never runs, the ledger stays byte-identical AND the generated/ census is byte-restored on the RED exit (mutation: neuter BOTH placement replays — the tools/gen-placements.mjs leg AND the ci/layout-lint.mjs step — and the 21st machine passes the other legs and the row LANDS, a census the room cannot seat; every assertion here reds. Mutation: make layoutRoom re-place an already-standing id and the second-registration leg above reds through the same replay. Mutation: neuter the restoreGeneratedDir finally-restore in tools/ledger-append.mjs and the census compares below red — the red-exit half of the DW-93 byte-restore law)", () => {
  const root = fixtureTree();
  const rows = [];
  for (let i = 1; i <= 20; i++) {
    const id = `full-${String(i)}`;
    const doc = { id, title: `Full ${i}`, seed: 1, busy: 0.5, cabinetType: "stand-up" };
    mkdirSync(path.join(root, "games", id, "sim"), { recursive: true });
    writeFileSync(path.join(root, "games", id, "manifest.json"), JSON.stringify(doc, null, 2));
    writeFileSync(path.join(root, "games", id, "sim", "index.js"), simSource("green"));
    rows.push({ gameId: id, seq: i, revision: 1, manifestRef: refOf(doc), op: "registered" });
  }
  writeFileSync(path.join(root, "arcade-ledger.json"), JSON.stringify(rows, null, 2) + "\n");
  const before = readFileSync(path.join(root, "arcade-ledger.json"), "utf8");
  const census = ["game-registry.ts", "game-placements.ts", "game-card-content.ts"].map(
    (name) => [name, readFileSync(path.join(root, "generated", name))] as const,
  );
  const res = runAppend(root);
  assert.equal(res.status, 1, `every Wall Slot stands — mini cannot enter (mutation: neuter the placement replays: status 0, this reds)\n${res.stdout}${res.stderr}`);
  assert.match(res.stderr, /ledger-append: tools\/gen-placements\.mjs exited 1/, "the failing leg is the ladder's first placement replay — the candidate generator refuses pre-emission on the same layoutRoom law the layout-lint step gates with (Story 3.9: drop the gen legs and this citation re-anchors to ci/layout-lint.mjs — defense in depth; drop both and the row lands — red here):\n" + res.stderr);
  assert.match(res.stderr, /layout refusal — mini \(room-full\): all 20 Wall Slots claimed/, "the refusal vocabulary is relayed verbatim from layoutRoom (room full, not aisle lint):\n" + res.stderr);
  assert.match(res.stderr, /a lint-red room never gets emitted/, "the generator's pre-emission death law relays — no census byte describes an unseat-able room:\n" + res.stderr);
  assert.ok(!res.stdout.includes("l1-gate"), "the placement replay runs BEFORE l1-gate — a refused candidate never burns an L1 autoplay (mutation: move the replay after l1-gate in tools/ledger-append.mjs — this reds)\n" + res.stdout);
  assert.equal(readFileSync(path.join(root, "arcade-ledger.json"), "utf8"), before, "ledger byte-identical through a placement refusal (20 rows untouched, no 21st)");
  for (const [name, bytes] of census) {
    assert.ok(
      Buffer.compare(readFileSync(path.join(root, "generated", name)), bytes) === 0,
      `generated/${name} is byte-restored on the RED exit as well — the DW-93 restore law fires on every ladder exit (the gen-registry leg wrote its candidate census before gen-placements died; mutation: neuter the restoreGeneratedDir call in tools/ledger-append.mjs and the refused candidate's census bytes leak into the tree, red here)`,
    );
  }
});

// "ledger byte-identical" half of the refusal row, with a history present.
test("refusal over an existing valid ledger leaves the file byte-identical", () => {
  const root = fixtureTree("lintred");
  plantLedger(root);
  const before = readFileSync(path.join(root, "arcade-ledger.json"), "utf8");
  const res = runAppend(root);
  assert.equal(res.status, 1);
  assert.equal(readFileSync(path.join(root, "arcade-ledger.json"), "utf8"), before, "existing rows never rewritten on refusal (mutation: append then gate, rather than gate then append, and a red game's row lands first — this byte-compare reddens)");
});

test("a second registration increments seq and per-id revision; existing rows preserved; serialization 2-space + LF", () => {
  const root = fixtureTree();
  plantLedger(root);
  const before = readFileSync(path.join(root, "arcade-ledger.json"), "utf8");
  const res = runAppend(root);
  assert.equal(res.status, 0, res.stderr);
  const after = readFileSync(path.join(root, "arcade-ledger.json"), "utf8");
  const rows = JSON.parse(after) as Array<Record<string, unknown>>;
  assert.equal(rows.length, 2, "append-only: exactly one row added");
  assert.deepEqual(rows[0], JSON.parse(before)[0], "the existing row is preserved verbatim");
  assert.deepEqual(rows[1], {
    gameId: "mini",
    seq: 2,
    revision: 2,
    manifestRef: refOf(JSON.parse(readFileSync(path.join(root, "games", "mini", "manifest.json"), "utf8"))),
    op: "registered",
  }, "seq = last+1, revision = per-id max+1 (mutation: re-register the same game with a FRESH manifest edit and rev 2 must carry the NEW hash — here the manifest is unchanged so the refs match by design)");
  assert.ok(after.endsWith("\n") && !after.includes("\r\n"), "byte-stable serialization: 2-space JSON, LF");
  assert.ok(after.includes('\n    "seq": 2'), "2-space indent (mutation: re-serialize rows with a different indent and committed ledger churns on every append — red here)");
  const check = runTool(VALIDATE, root);
  assert.equal(check.status, 0, `two-row history validates:\n${check.stderr}`);
});

test("usage errors exit 2: missing --game, --game without a value, --root without a value", () => {
  const root = fixtureTree();
  let noGame = 0;
  let noGameErr = "";
  try {
    execFileSync(process.execPath, [TOOL, "--root", root], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (err) {
    noGame = (err as { status?: number }).status ?? 1;
    noGameErr = (err as { stderr?: string }).stderr ?? "";
  }
  assert.equal(noGame, 2, `--game is REQUIRED — its absence is a usage error, distinct from a red gate (mutation: default the game id and a bare invocation silently re-registers the wrong game):\n${noGameErr}`);
  assert.match(noGameErr, /--game requires a value/);
  const gameNoValue = runTool(TOOL, root, ["--game"]);
  assert.equal(gameNoValue.status, 2, "--game without a value is a usage error");
  assert.match(gameNoValue.stderr, /--game requires a value/);
  let rootNoValue = 0;
  try {
    execFileSync(process.execPath, [TOOL, "--game", "mini", "--root"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (err) {
    rootNoValue = (err as { status?: number }).status ?? 1;
  }
  assert.equal(rootNoValue, 2, "--root without a value is a usage error");
});

test("a non-kebab --game and a --game naming no game both refuse, ledger untouched", () => {
  const root = fixtureTree();
  const badId = runAppend(root, ["--game", "Bad_Id"]);
  assert.equal(badId.status, 1, "the kebab law binds the CLI too (mutation: skip the CLI check and manifest-lint's --game scoping reddens with a less precise citation — red here)");
  assert.match(badId.stderr, /must be a kebab-case game id/);
  const missing = runAppend(root, ["--game", "nosuch"]);
  assert.equal(missing.status, 1, "a --game naming no game validated NOTHING — the walk's anti-vacuous law relays");
  assert.match(missing.stderr, /no games\/nosuch\//, "manifest-lint's red-NOTHING citation relayed:\n" + missing.stderr);
  assert.equal(readFileSyncOrAbsent(root), false);
});

// Story 3.8 (DW-86, refuse-not-replace): the standing precheck answers a
// not-standing op BEFORE any gate runs — the gate ladder verifies what
// ENTERS; there is nothing to verify for an id that has no slot. Mutation
// (the spec's witness 3): drop the pre-ladder precheck from
// tools/ledger-append.mjs — the refurbish then burns the whole ladder and
// dies at the PRE-append validateLedger instead: this leg reddens twice
// over (the "refuses before the gate ladder" citation vanishes and an
// "l1-gate" line appears in the relayed output).
test("refurbish of unregistered id exits non-zero, ledger bytes unchanged", () => {
  const root = fixtureTree();
  writeFileSync(path.join(root, "arcade-ledger.json"), "[]\n");
  const before = readFileSync(path.join(root, "arcade-ledger.json"), "utf8");
  const res = runAppend(root, ["--game", "mini", "--op", "refurbished"]);
  assert.equal(res.status, 1, "a refurbish of a not-standing id refuses (refuse, not replace — AD-9/AD-10)");
  assert.match(res.stderr, /refuses before the gate ladder/, "the refusal point is the standing precheck, NOT the ladder (witness 3: delete the precheck from tools/ledger-append.mjs and the ladder burns first — this citation disappears, red here):\n" + res.stderr);
  assert.match(res.stderr, /op-history tie — DW-86/, "the tie names itself, tool-side as in the validator:\n" + res.stderr);
  assert.match(res.stderr, /the ledger was NOT touched \(nothing was appended\)/, "the refusal law, verbatim:\n" + res.stderr);
  assert.ok(!/l1-gate|layout-lint|manifest-lint/.test(res.stdout + res.stderr), "NO gate leg ran for the refused op (witness 3's other half: without the precheck the ladder output lands here — red):\n" + (res.stdout + res.stderr));
  assert.equal(readFileSync(path.join(root, "arcade-ledger.json"), "utf8"), before, "ledger bytes unchanged — a refused lifecycle op never appends");
});

// The tie covers `removed` too: an id that never stood releases no slot.
test("removal of an id that never stood refuses before the ladder too", () => {
  const root = fixtureTree();
  writeFileSync(path.join(root, "arcade-ledger.json"), "[]\n");
  const res = runAppend(root, ["--game", "mini", "--op", "removed"]);
  assert.equal(res.status, 1, "a ghost removal refuses (there is no slot to release)");
  assert.match(res.stderr, /refuses before the gate ladder[\s\S]*op-history tie — DW-86/);
  assert.equal(readFileSync(path.join(root, "arcade-ledger.json"), "utf8"), "[]\n", "ledger untouched");
});

// QA (Story 3.8 gap a): the CLI-tier refusal posture over a NON-EMPTY fixture
// ledger — a standing row for ANOTHER game is on disk while the target id
// never stood. Refusal must land before any ladder leg (the whole-tree legs
// would otherwise burn), cite the op-history tie, and leave the fixture
// ledger sha256-identical (no partial write, the other game's row untouched).
test("QA a not-standing refurbish AND a not-standing removal refuse over a fixture ledger holding another game's live row — sha256 before/after equal, zero ladder output", () => {
  const root = fixtureTree();
  const doc = { id: "first", title: "First", originalYear: 1980, attribution: "fixture", cabinetType: "stand-up", seed: 7, busy: 0.5 };
  mkdirSync(path.join(root, "games", "first"), { recursive: true });
  writeFileSync(path.join(root, "games", "first", "manifest.json"), JSON.stringify(doc, null, 2));
  writeFileSync(path.join(root, "arcade-ledger.json"), JSON.stringify([{ gameId: "first", seq: 1, revision: 1, manifestRef: refOf(doc), op: "registered" }], null, 2) + "\n");
  const hashOf = (): string => createHash("sha256").update(readFileSync(path.join(root, "arcade-ledger.json"))).digest("hex");
  const before = hashOf();
  for (const op of ["refurbished", "removed"]) {
    const res = runAppend(root, ["--game", "mini", "--op", op]);
    assert.equal(res.status, 1, `--op ${op} for the never-standing mini exits non-zero (mutation: short-circuit the pre-ladder standing precheck in tools/ledger-append.mjs — the ladder burns first and its citations land here: the "before the gate ladder" citation vanishes AND the zero-ladder-output pin below reds; the candidate-tier tie still refuses, but refusal-AFTER-the-gates is exactly what DW-86's refuse-before-the-ladder law forbids — red here)`);
    assert.match(res.stderr, new RegExp(`--op ${op} refuses before the gate ladder: mini has no standing registered/refurbished row`), `the refusal names the op and its refusal point:\n${res.stderr}`);
    assert.match(res.stderr, /op-history tie — DW-86/, `the tie cites itself for --op ${op}:\n${res.stderr}`);
    assert.match(res.stderr, /the ledger was NOT touched \(nothing was appended\)/, "the refusal law verbatim:\n" + res.stderr);
    assert.ok(!/manifest-lint|lint-bans|depcheck|character-lint|layout-lint|l1-gate/.test(res.stdout + res.stderr), `NO ladder leg ran for the refused ${op} — a refused lifecycle op burns no gates:\n${res.stdout}${res.stderr}`);
  }
  assert.equal(hashOf(), before, "the fixture ledger is sha256-identical after BOTH refusals — no partial write, the standing foreign row byte-untouched");
});

// DW-86's departed-id half at the tool tier: a refurbish AFTER the id's
// removed row finds no standing row — the machine left the floor.
test("refurbish after a removed row refuses — a departed id does not stand", () => {
  const root = fixtureTree();
  const ref = refOf(JSON.parse(readFileSync(path.join(root, "games", "mini", "manifest.json"), "utf8")));
  writeFileSync(path.join(root, "arcade-ledger.json"), JSON.stringify([
    { gameId: "mini", seq: 1, revision: 1, manifestRef: ref, op: "registered" },
    { gameId: "mini", seq: 2, revision: 2, manifestRef: ref, op: "removed" },
  ], null, 2) + "\n");
  const before = readFileSync(path.join(root, "arcade-ledger.json"), "utf8");
  const res = runAppend(root, ["--game", "mini", "--op", "refurbished"]);
  assert.equal(res.status, 1, `the departed id has no slot to refurbish — the ladder must not run for it:\n${res.stderr}`);
  assert.match(res.stderr, /refuses before the gate ladder/);
  assert.equal(readFileSync(path.join(root, "arcade-ledger.json"), "utf8"), before, "ledger bytes unchanged");
});

// The refusal-not-replace posture's cost side (the spec's AC): the removal
// ladder sheds the candidate-scoped gate legs — a Faulted machine (its
// Manifest schema-invalid, its build gate-red) MUST stay removable: the
// gate ladder protects what ENTERS, never what leaves.
test("game with a broken Manifest is still removable", () => {
  const root = fixtureTree("green", { attribution: undefined }); // manifest-lint-red Manifest
  plantLedger(root); // the committed row's ref matches the broken Manifest on disk
  // QA anti-vacuity (Story 3.8 gap b): the fixture's Manifest must ACTUALLY be
  // lint-RED standalone — if this probe greens, the removal below proves
  // nothing (it would green through a full ladder too, and witness 4's
  // "run manifest-lint on the removed candidate" mutation would then be
  // unobservable). (mutation: plant a COMPLETE Manifest — attribution back —
  // and this probe exits 0 while the pin demands 1: the leg's premise is gone,
  // red here; observed red on this box, fixture restored byte-identical)
  const probe = runTool(MANIFEST_LINT, root, ["--game", "mini"]);
  assert.equal(probe.status, 1, `the broken Manifest is RED at manifest-lint run standalone — the removal leg is not vacuous:\n${probe.stdout}${probe.stderr}`);
  assert.match(probe.stderr, /missing required field "attribution"/, "the probe's red names the SAME defect the removal ladder sheds — the shed is load-bearing:\n" + probe.stderr);
  const res = runAppend(root, ["--game", "mini", "--op", "removed"]);
  assert.equal(res.status, 0, `a Faulted machine must not be TRAPPED on the floor by its own broken build (witness 4: run manifest-lint on the removed candidate in tools/ledger-append.mjs — this fixture reddens at the manifest-lint leg, the row never lands, and AD-9's refusal-not-replace becomes a trap — red here)\n${res.stderr}`);
  assert.match(res.stdout, /mini REMOVES — slot B0 released/, "the release verdict relays through the ladder:\n" + res.stdout);
  assert.ok(!/manifest-lint|l1-gate|character-lint/.test(res.stdout + res.stderr), "the candidate-scoped legs never ran for the removal — their reds cannot trap the exit (witness 4):\n" + (res.stdout + res.stderr));
  const rows = JSON.parse(readFileSync(path.join(root, "arcade-ledger.json"), "utf8")) as Array<Record<string, unknown>>;
  assert.deepEqual(rows[1], { gameId: "mini", seq: 2, revision: 2, manifestRef: refOf(JSON.parse(readFileSync(path.join(root, "games", "mini", "manifest.json"), "utf8"))), op: "removed" }, "the removal row carries the LAST on-disk Manifest hash — row first, then delete");
});

// Story 3.8 CR (E4): the matrix's "Removal after dir deleted" row at the CLI
// tier — the departing build's files must stand until the row lands (row
// first, then delete). The validator's live-winner obligation reddens inside
// the placement leg (candidate-scoped legs are shed, the whole-tree legs are
// not); the ledger never records a release whose Manifest already vanished.
test("removal after the game directory was deleted refuses — row first, then delete; ledger bytes unchanged", () => {
  const root = fixtureTree();
  plantLedger(root);
  rmSync(path.join(root, "games", "mini"), { recursive: true, force: true }); // games/ stays (depcheck guard), the game tree is gone
  const before = readFileSync(path.join(root, "arcade-ledger.json"), "utf8");
  const res = runAppend(root, ["--game", "mini", "--op", "removed"]);
  assert.equal(res.status, 1, `a removal whose files are already gone refuses (mutation: delete ledger-validate.mjs's live-winner file-existence branch — the obligation falls to the read, the "live winner has no" citation below disappears and this leg reddens; observed red, validator restored byte-identical):\n${res.stderr}`);
  assert.match(res.stderr, /live winner has no games\/mini\/manifest\.json/, "the validator's live-winner obligation relays through the placement leg (row first, then delete — the removal row would certify a release nothing stands on):\n" + res.stderr);
  assert.match(res.stderr, /red gate = game cannot be placed; the ledger was NOT touched/, "the red-gate refusal law verbatim");
  assert.equal(readFileSync(path.join(root, "arcade-ledger.json"), "utf8"), before, "ledger bytes unchanged — the refused release never appends");
});

// QA (Story 3.8 gap d): the fill-vs-smuggle asymmetry at the CLI tier —
// DW-86's heart. Every row lands through the one writer (no hand-planted
// lifecycle rows): refurbish-of-standing keeps B0 (same slotId — the CLI path
// through layout-lint's kept branch), removal frees B0, a SECOND removal and
// a departed-id refurbish both refuse at the standing precheck (ledger
// sha256-unchanged), and a fresh `registered` row reclaims the freed slot
// through ascending-index fill — reclaim is fill, never relocation (AD-9/AD-10).
test("QA the lifecycle asymmetry at the CLI tier: refurbish-of-standing keeps B0, removal frees it, second removal and departed refurbish REFUSE hash-unchanged, and a fresh registered row RECLAIMS B0 through fill", () => {
  const root = fixtureTree();
  plantLedger(root); // mini registered rev 1 — the only hand-planted row (fixture idiom)
  const refurb = runAppend(root, ["--game", "mini", "--op", "refurbished"]);
  assert.equal(refurb.status, 0, `a standing refurbish rides the full ladder green:\n${refurb.stderr}`);
  assert.match(refurb.stdout, /mini PLACES at B0[^\n]*keeps its slot/, "the CLI path shows the standing id HOLDING the identical slotId — a refurbish claims nothing (AD-9 same-slot / AD-10 never-move):\n" + refurb.stdout);
  const remove = runAppend(root, ["--game", "mini", "--op", "removed"]);
  assert.equal(remove.status, 0, `the removal lands on the history-tier ladder:\n${remove.stderr}`);
  assert.match(remove.stdout, /mini REMOVES — slot B0 released/, "the freed slot is named at the placement leg:\n" + remove.stdout);
  const hashOf = (): string => createHash("sha256").update(readFileSync(path.join(root, "arcade-ledger.json"))).digest("hex");
  const before = hashOf();
  const secondRemove = runAppend(root, ["--game", "mini", "--op", "removed"]);
  assert.equal(secondRemove.status, 1, "a departed id releases no second slot — the tie refuses the double removal (mutation: stop resetting standing at the `removed` row in tools/ledger-append.mjs's precheck (`stands = false` -> `void stands`) and the precheck lets the double-remove through: the refusal grammar moves to layout-lint's candidate tier instead of 'refuses before the gate ladder' — this pin reds, and the ladder burns first, red here)");
  assert.match(secondRemove.stderr, /refuses before the gate ladder[\s\S]*op-history tie — DW-86/, `the tool-tier refusal grammar for the double removal:\n${secondRemove.stderr}`);
  const smuggle = runAppend(root, ["--game", "mini", "--op", "refurbished"]);
  assert.equal(smuggle.status, 1, "the departed id cannot refurbish its way back onto a slot — op history never relocates (DW-86's smuggle half refused)");
  assert.match(smuggle.stderr, /refuses before the gate ladder[\s\S]*op-history tie — DW-86/, `the refusal is at the precheck, not the fill scan:\n${smuggle.stderr}`);
  assert.equal(hashOf(), before, "both refusals leave the ledger sha256-identical — no partial write, no phantom row");
  const fill = runAppend(root, ["--game", "mini"]);
  assert.equal(fill.status, 0, "a fresh registered row RECLAIMS the freed slot — fill, not relocation, stays open (mutation: widen the standing precheck to the registered op (op !== registered -> always) and the reclaim of a freed slot is refused too — the matrix's re-register-after-removed row dies, fill and smuggle collapse into the same door, red here):\n" + fill.stderr);
  assert.match(fill.stdout, /mini PLACES at B0/, "ascending-index fill finds the freed B0 open:\n" + fill.stdout);
  assert.ok(!fill.stdout.includes("keeps its slot"), "reclaim is FILL — the committed replay shows no standing mini (the asymmetry's other face):\n" + fill.stdout);
  const rows = JSON.parse(readFileSync(path.join(root, "arcade-ledger.json"), "utf8")) as Array<Record<string, unknown>>;
  assert.deepEqual(rows[3], { gameId: "mini", seq: 4, revision: 4, manifestRef: refOf(JSON.parse(readFileSync(path.join(root, "games", "mini", "manifest.json"), "utf8"))), op: "registered" }, "the reclaim is a NEW registered row (rev = per-id max+1) — never a resurrected refurbish row");
});

// The op vocabulary is a usage error (exit 2), not a red gate.
test("--op outside {registered, refurbished, removed} exits 2 before anything runs", () => {
  const root = fixtureTree();
  const res = runAppend(root, ["--game", "mini", "--op", "relocated"]);
  assert.equal(res.status, 2, `an unknown op is a usage error — and note the forbidden word: there is NO relocate/re-place op, ever (AD-10):\n${res.stderr}`);
  assert.match(res.stderr, /--op must be one of/);
  assert.equal(readFileSyncOrAbsent(root), false, "usage exit never creates the ledger");
});

test("append onto a tampered history is refused: the drift is caught inside the ladder (Story 3.9: the gen-registry candidate leg is the first leg to run the validator), ledger byte-identical", () => {
  const root = fixtureTree();
  plantLedger(root, { manifestRef: "0".repeat(64) }); // planted: winner hash does not match the Manifest
  const before = readFileSync(path.join(root, "arcade-ledger.json"), "utf8");
  const res = runAppend(root);
  assert.equal(res.status, 1, "appending onto a drifting history is refused (mutation: neuter the FIRST validator-carrying leg (Story 3.9: tools/gen-registry.mjs) AND every later validator tier — gen-placements, layout-lint, the pre-append validateLedger — and a tampered history silently grows a new 'clean' row: the AD-9 tamper posture dies, red here; removing only one keeps the next tier's refusal — defense in depth)");
  assert.match(res.stderr, /ledger-append: tools\/gen-registry\.mjs exited 1/, "the candidate generator is now the FIRST leg to see ledger drift — validateLedger is the one validator and it rides the ladder inside the --candidate leg (mutation: drop the gen legs and the citation re-anchors to the layout-lint step, then to append's own pre-append validation — still refused either way, pinned at every tier)");
  assert.match(res.stderr, /manifestRef does not match sha256/, "the drift citation is relayed at append time:\n" + res.stderr);
  assert.equal(readFileSync(path.join(root, "arcade-ledger.json"), "utf8"), before, "ledger untouched");
});

// Story 3.5 (AD-8/AD-24): the character leg rides the ladder — a smuggled
// off-card attribution marker reddens the append BEFORE placement and L1,
// and the ledger is never touched.
test("a planted character violation refuses the append: an attribution marker in the fixture's room lettering reddens the 3.5 leg, the ledger stays byte-identical (mutation: delete the ci/character-lint.mjs step from the ladder in tools/ledger-append.mjs — the marker passes every remaining leg, the row LANDS, and AD-24's attribution law becomes unenforceable at registration; every assertion here reddens)", () => {
  const root = fixtureTree();
  plantLedger(root);
  // Plant: the fixture's own room flyer announces machine authorship —
  // legal words, the wrong place (AD-24).
  writeFileSync(
    path.join(root, "core", "room", "signage.ts"),
    'export const signSurfaces = [{ id: "fixture-flyer", kind: "room-sign", text: "MOVE: W A S D — an AI-generated showcase" }];\n',
  );
  const before = readFileSync(path.join(root, "arcade-ledger.json"), "utf8");
  const res = runAppend(root);
  assert.equal(res.status, 1, "an off-card attribution marker refuses the append (AD-8: Registration refuses a red gate)");
  assert.match(res.stderr, /ledger-append: ci\/character-lint\.mjs exited 1/, "the character-lint step is the refusal point (mutation: delete the step from the ladder and this citation never appears — the marker's row lands, red here):\n" + res.stderr);
  assert.ok(!/layout-lint|l1-gate/.test(res.stdout + res.stderr), "the refusal came BEFORE the placement and L1 legs ever ran — neither leg's report line (GREEN or red) appears in the relayed output (mutation: move the ci/character-lint.mjs step after ci/l1-gate.mjs in the ladder and the L1 leg runs this fixture first — its 'l1-gate: mini L1 GREEN' line lands in stdout, red here):\n" + res.stdout);
  assert.match(res.stderr, /attribution marker "AI-generated" outside instruction-card content/, "the lint's own AD-24 citation is relayed verbatim:\n" + res.stderr);
  assert.equal(readFileSync(path.join(root, "arcade-ledger.json"), "utf8"), before, "ledger byte-identical — red gate = nothing appended");
});

// The L2 stub for the dist-conditional ladder (Story 3.7): the REAL
// tools/l2-audit.mjs would drive a headless browser over the fixture's
// planted dist — impossible and pointless here. L2_AUDIT overrides the
// script path (the tool's documented test seam); the stub proves the leg
// RUNS (relay + args) and reddens honestly on demand.
function l2Stub(pass: boolean): string {
  const dir = mkdtempSync(path.join(tmpdir(), "l2-stub-"));
  const file = path.join(dir, "stub.mjs");
  writeFileSync(file, `console.log("l2-stub ran " + process.argv.slice(2).join(" "));\nprocess.exit(${pass ? "0" : "1"});\n`);
  return file;
}

// The sealed-check posture (contract-test step 5): run ONLY when dist/ exists.
test("sealed-check legs: absent dist skips it silently; a planted dist makes it a real gate leg", () => {
  const withDist = fixtureTree();
  mkdirSync(path.join(withDist, "dist"), { recursive: true });
  writeFileSync(path.join(withDist, "dist", "app.js"), "console.log(1);\n");
  const clean = runAppend(withDist, ["--game", "mini"], { L2_AUDIT: l2Stub(true) });
  assert.equal(clean.status, 0, `sealed-check must PASS a clean planted dist and append (mutation: drop the dist-conditional entirely and sealed checks never ride registration — the step-list law breaks, red here):\n${clean.stderr}`);
  assert.ok(clean.stdout.includes("sealed-check: dist GREEN"), "sealed-check's own report relayed — it really ran:\n" + clean.stdout);

  const dirty = fixtureTree();
  mkdirSync(path.join(dirty, "dist"), { recursive: true });
  writeFileSync(path.join(dirty, "dist", "app.js"), 'fetch("http://sealed-check-poison.invalid/");\n');
  const red = runAppend(dirty);
  assert.equal(red.status, 1, "an unsealed dist refuses registration");
  assert.match(red.stderr, /ci\/sealed-check\.mjs exited 1/);
  assert.equal(readFileSyncOrAbsent(dirty), false, "ledger never created");

  const noDist = fixtureTree();
  const skipped = runAppend(noDist);
  assert.equal(skipped.status, 0);
  assert.ok(!skipped.stdout.includes("sealed-check"), "no dist/ = the step is skipped, not run-and-red (mutation: run sealed-check unconditionally and pre-build registrations all die — red here):\n" + skipped.stdout);
});

// Story 3.7 (AD-8, header ":11" promise): the L2 room audit joins the
// dist-conditional ladder AFTER sealed-check — a green dist is the room the
// audit navigates. A red L2 reddens the whole ladder: the refusal relays,
// the ledger is never created. And with no dist the L2 leg never runs.
test("L2 joins the dist-conditional ladder (Story 3.7): a red room audit refuses the append and the ledger stays absent; the stub leg sees --root", () => {
  const dir = fixtureTree();
  mkdirSync(path.join(dir, "dist"), { recursive: true });
  writeFileSync(path.join(dir, "dist", "app.js"), "console.log(1);\n");
  const red = runAppend(dir, ["--game", "mini"], { L2_AUDIT: l2Stub(false) });
  assert.equal(red.status, 1, "a red L2 reddens the ladder (mutation: ignore the L2 step's exit and an unaudited room enters the ledger — red here)");
  assert.ok(red.stdout.includes(`l2-stub ran --root ${dir}`), "the L2 leg really ran against the fixture root:\n" + red.stdout);
  assert.match(red.stderr, new RegExp(`stub\\.mjs exited 1.*ledger was NOT touched`, "su"), "the refusal relays in the ladder's own grammar");
  assert.equal(readFileSyncOrAbsent(dir), false, "ledger never created by a red L2");

  const noDist = fixtureTree();
  const green = runAppend(noDist);
  assert.equal(green.status, 0);
  assert.ok(!green.stdout.includes("l2-stub"), "no dist/ = no L2 leg either (the whole dist-conditional block is skipped)");
});

// Story 3.9 — the DW-83 boundary, INVERTED: the seam was that a game the
// root's generated/game-registry.ts lacks could never pass the ladder —
// l1-gate reds for want of a registry entry, and the entry derived only
// from committed winners, which a not-yet-appended game has none of. The
// ladder now carries the three `--candidate` generator legs: it REGROWS its
// own registry entry (and placements + card census) from the virtual row
// before the legs that read them, and an un-pre-planted game greens
// end-to-end. DW-93's other half: every regenerated census is byte-restored
// on exit — the append leaves no census bytes behind. The original DW-83
// posture survives where no generator ran: standalone l1-gate on the same
// entry-less census still reds with its 3.2 citation.
test("DW-83 inversion (Story 3.9): the un-pre-planted game greens the ladder — the candidate leg regrows its registry entry, and all three censuses are byte-restored on exit (DW-93); standalone l1-gate on the planted census still refuses honestly", () => {
  const root = fixtureTree("green", {}, 50, false); // registry present, entry NOT planted
  const planted = ["game-registry.ts", "game-placements.ts", "game-card-content.ts"].map(
    (name) => [name, readFileSync(path.join(root, "generated", name))] as const,
  );
  const res = runAppend(root);
  assert.equal(
    res.status,
    0,
    "the un-pre-planted game IS placeable now — the candidate gen-registry leg splices its entry before l1-gate reads the census (mutation: drop the three tools/gen-*.mjs --candidate legs from the ladder in tools/ledger-append.mjs and this fixture dies again at 'generated/game-registry.ts has no entry for this game' — the ladder leg is load-bearing, red here; mutation: make the candidate tier IMPLICIT (read every games/ dir as a candidate) and the committed-winner law in tools/candidate-row.mjs dies — additivity, also red)",
  );
  assert.ok(res.stdout.includes("mini rev 1 registered"), `the row lands:\n${res.stdout}`);
  assert.ok(!res.stdout.includes("has no entry"), "the 3.2 no-entry refusal no longer fires inside the ladder:\n" + res.stdout);
  for (const [name, bytes] of planted) {
    assert.ok(
      Buffer.compare(readFileSync(path.join(root, "generated", name)), bytes) === 0,
      `generated/${name} is byte-identical to the pre-ladder planted bytes (DW-93's byte-restore law; mutation: drop the snapshot/restore around the ladder spawn loop in tools/ledger-append.mjs and the candidate's regenerated census leaks into the tree — this compare reddens on every census leg; mutation: restore the ledger too and this suite's append legs lose their rows — the one-writer law and the byte-restore law are pinned together)`,
    );
  }
  const l1 = runTool(L1GATE, root, ["--game", "mini"]);
  assert.equal(l1.status, 1, "STANDALONE l1-gate on the restored (entry-less) census still reds — the 3.2 posture survives where no generator ran (mutation: neuter l1-gate's no-entry red and the walk vacuous-greens an entry-less census — the seam re-opens outside the ladder, red here)");
  assert.match(l1.stderr, /generated\/game-registry\.ts has no entry for this game/, "l1-gate's own missing-entry citation stays live (the 3.2 script, unchanged):\n" + l1.stderr);
  const rows = JSON.parse(readFileSync(path.join(root, "arcade-ledger.json"), "utf8")) as Array<Record<string, unknown>>;
  assert.equal(rows.length, 1, "green ladder = exactly one row landed (the census restored, the row kept — restore never rolls back the append itself)");
});

// QA (Story 3.3) — the spec-named skill residual, probed as far as a headless
// leg honestly goes: no executed host drives the skills until 3.9, but the
// command the registration skill quotes IS a machine artifact. Extracting it
// from SKILL.md and running it verbatim (cwd = the registration root — the
// skill's own posture) pins that the skill's ONE invocation names a real
// script with the real flag set, and that the tool's success verdict the
// skill promises to relay is what it actually prints. The host's judgment
// (ordering, verbatim quoting, never re-running steps) stays unproven text-
// tier until an executed host — that boundary is 3.9's, and this leg stops
// exactly at it.
test("QA: the registration skill's quoted command is an executable invocation of the real tool from the registration root", () => {
  const skill = readFileSync(path.join(REPO, ".claude", "skills", "registration", "SKILL.md"), "utf8").replace(/\r\n/g, "\n");
  const cmd = skill
    .split("\n")
    .map((l) => l.trim())
    .find((l) => /^node\s+tools\/\S+\.mjs\s+--\S+\s+<game-id>$/.test(l));
  assert.ok(cmd, "the skill body quotes exactly one indented one-line node command (mutation: restyle it out of the one-line shape and the host-facing contract becomes unextractable — red here)");
  const [, scriptRel, flag, placeholder] = /^node\s+(tools\/\S+)\s+(--\S+)\s+(<game-id>)$/.exec(cmd)!;
  assert.equal(scriptRel, "tools/ledger-append.mjs", "the skill's one command names the append tool, path verbatim (mutation: rename the script in the command and this pin reddens — the skill would send the host to a nonexistent tool while every text pin stays green)");
  assert.equal(flag, "--game", "the flag the skill shows IS the tool's required flag (mutation: drift the skill's flag to --id and this reddens; the tool would answer the skill's own command with a usage exit 2)");
  assert.equal(placeholder, "<game-id>", "the placeholder is the game id (mutation: silently hardcode an id into the quoted command and the skill stops being a thin orchestrator — red here)");
  const root = fixtureTree();
  let status = 0;
  let stdout = "";
  try {
    // NO --root: the skill says run from the repo root; default-root-cwd is
    // the posture being pinned. cwd = a scratch registration root.
    stdout = execFileSync(process.execPath, [path.join(REPO, scriptRel), flag, "mini"], { cwd: root, encoding: "utf8" });
  } catch (err) {
    const e = err as { status?: number; stdout?: string };
    status = e.status ?? 1;
    stdout = e.stdout ?? "";
  }
  assert.equal(status, 0, `the skill's command, run from the registration root, must green:\n${stdout}`);
  assert.match(stdout, /mini rev 1 registered/, "the success verdict the skill promises to relay verbatim is the tool's actual output:\n" + stdout);
  const rows = JSON.parse(readFileSync(path.join(root, "arcade-ledger.json"), "utf8")) as Array<Record<string, unknown>>;
  assert.equal(rows.length, 1, "one row landed");
  assert.equal(rows[0].gameId, "mini", "the row is the placeholder game");
});

// Matrix row "end-to-end zero-Core" (FR-8): a scratch GIT repo; the
// registration's ONLY working-tree changes are arcade-ledger.json (+
// games/<id>/ — here even the manifest stays untouched); depcheck green.
test("end-to-end in a scratch git repo: registration changes only arcade-ledger.json — zero Core files (FR-8), depcheck green", () => {
  const dir = fixtureTree();
  const noConfig = path.join(dir, "no-git-config");
  writeFileSync(noConfig, "");
  const git = (...gitArgs: string[]) =>
    execFileSync("git", ["-c", "core.autocrlf=false", "-c", "user.email=pin@invalid", "-c", "user.name=pin", "-C", dir, ...gitArgs], {
      encoding: "utf8",
      env: { ...process.env, GIT_CONFIG_GLOBAL: noConfig, GIT_CONFIG_SYSTEM: noConfig },
    });
  try {
    git("init", "-q", "-b", "main");
    git("add", "-A");
    git("commit", "-qm", "fixture repo seed");
    const res = runAppend(dir);
    assert.equal(res.status, 0, `registration must run green in the scratch repo:\n${res.stderr}`);
    const porcelain = git("status", "--porcelain").trim().split("\n").filter((l) => l !== "");
    const changed = porcelain.map((l) => l.slice(3).replaceAll("\\", "/"));
    assert.ok(changed.includes("arcade-ledger.json"), `the row landed as an uncommitted change:\n${porcelain.join("\n")}`);
    const offenders = changed.filter((p) => p !== "arcade-ledger.json" && !p.startsWith("games/mini/"));
    assert.deepEqual(offenders, [], `registration touched ONLY arcade-ledger.json (+ games/<id>/): ${porcelain.join("\n")}(mutation: make append rewrite core files or the manifest — e.g. stamp a ledger-side seed — and an offender line appears here, FR-8's zero-Core claim dies, red)`);
    assert.ok(!changed.some((p) => p.startsWith("core/")), "zero Core files changed (FR-8)");
    const dep = execFileSync(process.execPath, [path.join(REPO, "ci", "depcheck.mjs"), "--root", dir], { encoding: "utf8" });
    assert.ok(dep === "", "depcheck green over the scratch root — adding a Game changes zero Core files (AD-1)");
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
});
