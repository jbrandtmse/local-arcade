// Story 3.9 admission end-to-end (SM-2's pipeline proves itself at fixture
// scale): a Game #2 admitted through the ONE writer and the ladder that now
// carries the Story 3.9 generator legs (`--candidate`), end to end —
// candidate layout verdict, the full append ladder for a game the seat-key
// table has NO row for (DW-90's union: zero Core edits), the hash-walk
// witness (an append changes ONLY arcade-ledger.json — and a planted core/
// edit IS NAMED, witness 5: neuter the added-file half of the walk and the
// planted file stops being named HERE while every footprint assert loses
// its own ledger entry too — both directions blind at once, red here),
// the committed regens byte-identical twice, and a FRESH-COOKIE tree holding
// only the copied (games/ + arcade-ledger.json + core/ stubs) reproduces
// every census byte — the census is a pure function of (game tree + ledger
// + slot config), never of the machine that generated it (AD-11/AD-18).
// The gate legs are the REPO's real ci/ + tools/ scripts executed against
// the fixture root (--root), never mocks (the ledger-append.test.ts /
// lifecycle-e2e.test.ts idiom); temp trees removed at process exit.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const REPO = path.resolve(import.meta.dirname, "..");
const APPEND = path.join(REPO, "tools", "ledger-append.mjs");
const VALIDATE = path.join(REPO, "tools", "ledger-validate.mjs");
const LAYOUT_LINT = path.join(REPO, "ci", "layout-lint.mjs");
const GEN_REGISTRY = path.join(REPO, "tools", "gen-registry.mjs");
const GEN_PLACEMENTS = path.join(REPO, "tools", "gen-placements.mjs");
const GEN_CARDS = path.join(REPO, "tools", "gen-cards.mjs");

interface RunResult {
  status: number;
  stdout: string;
  stderr: string;
}
function runScript(script: string, args: string[]): RunResult {
  try {
    const stdout = execFileSync(process.execPath, [script, ...args], { encoding: "utf8" });
    return { status: 0, stdout, stderr: "" };
  } catch (err) {
    const e = err as { status?: number; stdout?: string; stderr?: string };
    return { status: e.status ?? 1, stdout: e.stdout ?? "", stderr: e.stderr ?? "" };
  }
}

const fixtureRoots: string[] = [];
process.on("exit", () => {
  for (const d of fixtureRoots) rmSync(d, { recursive: true, force: true, maxRetries: 3 });
});

function simSource(): string {
  return (
    "// admission fixture sim (green: roundBreak at t=6)\n" +
    "export function createSim(ctx) {\n" +
    "  const state = ctx.gated({ t: 0, attractT: 0, roll: 0 });\n" +
    '  let mode = "attract";\n' +
    "  let out = [];\n" +
    "  return {\n" +
    "    tick() {\n" +
    '      if (mode === "attract") { state.attractT += 1; return; }\n' +
    "      state.t += 1;\n" +
    "      state.roll = ctx.rng.uniform();\n" +
    '      if (state.t === 6) out.push({ type: "roundBreak", payload: { at: state.t } });\n' +
    "    },\n" +
    "    events() { const p = out; out = []; return p; },\n" +
    "    snapshot() { return { t: state.t, attractT: state.attractT, roll: state.roll }; },\n" +
    "    attract() { mode = \"attract\"; },\n" +
    "    autoplay() { mode = \"autoplay\"; },\n" +
    "  };\n" +
    "}\n"
  );
}

function manifestDoc(id: string): Record<string, unknown> {
  return {
    id,
    title: id === "mini" ? "Mini" : "Second",
    originalYear: 1980,
    attribution: "fixture",
    cabinetType: "stand-up",
    seed: 4242,
    busy: 0.5,
    controls: { vocab: 1, axes: ["move"], buttons: ["fire"], aim: [] },
    scoreHigherIsBetter: true,
    rulesText: "assets/rules.txt",
    buildRef: "0123456789abcdef0123456789abcdef01234567",
  };
}

function plantGame(root: string, id: string): void {
  mkdirSync(path.join(root, "games", id, "sim"), { recursive: true });
  writeFileSync(path.join(root, "games", id, "sim", "index.js"), simSource());
  writeFileSync(path.join(root, "games", id, "manifest.json"), JSON.stringify(manifestDoc(id), null, 2));
  mkdirSync(path.join(root, "games", id, "assets"), { recursive: true });
  writeFileSync(path.join(root, "games", id, "assets", "rules.txt"), "Burn the loops.\n");
}

// Story 3.9's admission shape, exactly: mini has its OWN seat-key row;
// `second` — the Game #2 — declares the SAME slots (move/fire) but the
// seat-key table gets NO new row: its pre-append card and every later card
// compose from the table's UNION (DW-90). Admitting a game that reuses
// bound slots is a games/ + ledger affair, zero Core edits (FR-8).
function fixtureRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), "admission-e2e-"));
  fixtureRoots.push(root);
  writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: "admission-e2e-fixture", private: true, type: "module" }));
  mkdirSync(path.join(root, "core", "room"), { recursive: true });
  mkdirSync(path.join(root, "core", "input"), { recursive: true });
  writeFileSync(path.join(root, "core", "fixture-core.ts"), "export const CORE_MARKER = 1;\n");
  writeFileSync(path.join(root, "core", "room", "signage.ts"), 'export const signSurfaces = [{ id: "fixture-flyer", kind: "room-sign", text: "MOVE: W A S D" }];\n');
  writeFileSync(
    path.join(root, "core", "room", "tokens.ts"),
    "export const GLOW_CYAN = 0x5bc8ff;\nexport const GLOW_MARQUEE = 0xffc46b;\nexport const GLOW_SITDOWN = 0x6fe0c2;\nexport const GLOW_VIOLET = 0xb07cff;\nexport const PAPER_CARD = 0xf2e8d4;\n",
  );
  writeFileSync(
    path.join(root, "core", "room", "slot-config.ts"),
    'export const WALL_SLOT_REVISION = "fixture-wallslots-r1";\nexport const PINBALL_SLOT_REVISION = "fixture-pinballslots-r1";\n',
  );
  writeFileSync(
    path.join(root, "core", "input", "seat-keys.ts"),
    "export const SEAT_KEYS = {" +
      'mini: { axes: { move: { minus: ["ArrowLeft"], plus: ["ArrowRight"] } }, buttons: { fire: ["KeyZ"] } }' +
      "};\n",
  );
  plantGame(root, "mini");
  plantGame(root, "second");
  writeFileSync(path.join(root, "arcade-ledger.json"), "[]\n");
  // Planted census for the whole-tree legs that run BEFORE the ladder's
  // generator legs regrow it (depcheck sees a census at every step; the
  // generator legs rewrite it mid-ladder and DW-93 restores these bytes).
  mkdirSync(path.join(root, "generated"), { recursive: true });
  writeFileSync(
    path.join(root, "generated", "game-registry.ts"),
    'import { createSim as mini } from "../games/mini/sim/index.js";\n' +
      'export const gameRegistry = [{ id: "mini", seed: 4242, createSim: mini }];\n',
  );
  writeFileSync(
    path.join(root, "generated", "game-placements.ts"),
    'export const gamePlacements = [' +
      '{ volumeId: "cabinet-B0", slotId: "B0", title: "Mini", screenZones: { attract: "Mini", next: "NEXT", score: [] }, gameId: "mini", busy: true, cabinetType: "stand-up" }' +
      "];\n",
  );
  writeFileSync(
    path.join(root, "generated", "game-card-content.ts"),
    'export const gameCardContent = [' +
      '{ gameId: "mini", kind: "instruction-card", heading: "MINI", rulesLines: ["Burn the loops."], controlsLines: ["move: LEFT ARROW / RIGHT ARROW", "fire: Z"], attribution: "fixture" }' +
      "];\n",
  );
  mkdirSync(path.join(root, "ci"), { recursive: true });
  writeFileSync(
    path.join(root, "ci", "l1-budgets.json"),
    JSON.stringify({
      defaultAutoplayCap: 1000,
      games: {
        mini: { autoplayCap: 50, measuredEndTick: 5, measuredOn: "node" },
        second: { autoplayCap: 50, measuredEndTick: 5, measuredOn: "node" },
      },
    }, null, 2),
  );
  return root;
}

// The hash-walk witness (lifecycle-e2e's law, re-used): every file under the
// fixture root (rel path -> content hash), before and after each append.
function walkHashes(root: string): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (dir: string): void => {
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(abs);
      else out.set(path.relative(root, abs).replaceAll("\\", "/"), createHash("sha256").update(readFileSync(abs)).digest("hex"));
    }
  };
  walk(root);
  return out;
}
function diffHashes(before: Map<string, string>, after: Map<string, string>): string[] {
  const changed: string[] = [];
  for (const [rel, hash] of after) if (before.get(rel) !== hash) changed.push(rel);
  for (const rel of before.keys()) if (!after.has(rel)) changed.push(rel + " (deleted)");
  return changed.sort();
}

function assertAppendFootprint(root: string, label: string, run: () => RunResult): RunResult {
  const before = walkHashes(root);
  const res = run();
  const after = walkHashes(root);
  const changed = diffHashes(before, after);
  assert.deepEqual(changed, ["arcade-ledger.json"], `${label}: the append changed ONLY the ledger — admission is Manifest/directory-level, zero Core edits, and the ladder's census churn is byte-restored (DW-93):\n${changed.join("\n")}`);
  return res;
}

function readRows(root: string): Array<Record<string, unknown>> {
  return JSON.parse(readFileSync(path.join(root, "arcade-ledger.json"), "utf8"));
}

test("admission e2e: Game #2 with NO seat-key row admitted through the one ladder (candidate verdict -> full ladder -> rows), hash-walk zero-Core with the planted-core probe NAMED (witness 5), committed regens byte-stable, and a fresh copy of (games/ + ledger + core stubs) reproduces every census byte", () => {
  const root = fixtureRoot();

  // --- mini registers (full ladder, planted census for the pre-gen legs) --
  let res = assertAppendFootprint(root, "register mini", () => runScript(APPEND, ["--root", root, "--game", "mini"]));
  assert.equal(res.status, 0, `mini must green through the full ladder:\n${res.stderr}`);
  assert.match(res.stdout, /mini PLACES at B0/, "fill claims B0:\n" + res.stdout);

  // --- the Game #2 BEFORE its row: the candidate answers the placement law
  //     in milliseconds, and the append carries the generator legs that make
  //     its registry/placement/card bytes exist for the character + L1 legs
  //     (the DW-83 gap closed inside the ladder — no planted census entry
  //     anywhere in this fixture). ------------------------------------------
  const cand = runScript(LAYOUT_LINT, ["--root", root, "--game", "second"]);
  assert.equal(cand.status, 0, `the candidate placement verdict must green:\n${cand.stderr}`);
  assert.match(cand.stdout, /second PLACES at B1/, "the candidate takes the next authored slot (the same fill law as the committed replay):\n" + cand.stdout);

  // `second` has NO seat-key row and NO core/ edit is allowed — if the
  // pipeline needed one (DW-90 neutered), this ladder leg dies at the
  // gen-cards leg naming second:move/second:fire.
  res = assertAppendFootprint(root, "register second (no seat-key row of its own)", () => runScript(APPEND, ["--root", root, "--game", "second"]));
  assert.equal(res.status, 0, `the seat-table-unrowed game admits green on the UNION fallback:\n${res.stderr}`);
  assert.match(res.stdout, /second PLACES at B1/, "the row lands through the same fill:\n" + res.stdout);
  assert.deepEqual(readRows(root).map((r) => [r.gameId, r.seq, r.revision, r.op]), [
    ["mini", 1, 1, "registered"],
    ["second", 2, 1, "registered"],
  ], "two rows through the one writer");

  // --- witness 5's permanent leg: the walk is ABLE to name a smuggled Core
  //     edit. Plant one (this is the mutation's artifact, produced by the
  //     test, not by the tools) and the diff names the offender by path.
  //     Mutation: neuter the added-file half of diffHashes — the planted
  //     file stops being named HERE and every assertAppendFootprint above
  //     loses its arcade-ledger.json entry too: both directions blind at
  //     once, red here.
  const probe = path.join(root, "core", "seed-mirror.ts");
  const before = walkHashes(root);
  writeFileSync(probe, "export const SMUGGLED = 1;\n");
  assert.deepEqual(diffHashes(before, walkHashes(root)), ["core/seed-mirror.ts"], "a planted core/ file IS named — offender-by-path, not a bare non-zero (the zero-Core admission claim dies here, not in prose)");
  rmSync(probe);
  assert.deepEqual(diffHashes(before, walkHashes(root)), [], "and the walk clears back to nothing — the witness discriminates, it does not just shout");

  // --- committed regens: no --candidate now; the rows ARE the history. Two
  //     runs byte-identical to each other, and both censuses carry BOTH
  //     games — including `second`'s card composed from the UNION (DW-90:
  //     the shipped census needed no seat-key row and no Core edit).
  const censusRel = ["generated/game-registry.ts", "generated/game-placements.ts", "generated/game-card-content.ts"];
  const regen = (): RunResult => {
    let last: RunResult = { status: 0, stdout: "", stderr: "" };
    for (const script of [GEN_REGISTRY, GEN_PLACEMENTS, GEN_CARDS]) {
      last = runScript(script, ["--root", root]);
      if (last.status !== 0) return last;
    }
    return last;
  };
  const r1 = regen();
  assert.equal(r1.status, 0, `committed regens must green:\n${r1.stderr}`);
  const firstPass = censusRel.map((rel) => readFileSync(path.join(root, ...rel.split("/")), "utf8"));
  const r2 = regen();
  assert.equal(r2.status, 0, `the second regen must green:\n${r2.stderr}`);
  const secondPass = censusRel.map((rel) => readFileSync(path.join(root, ...rel.split("/")), "utf8"));
  assert.deepEqual(secondPass, firstPass, "two committed regens byte-identical (determinism, AD-18)");
  const [regText, placeText, cardText] = firstPass;
  assert.ok(regText.includes('id: "second"') && placeText.includes('gameId: "second"') && cardText.includes('"second"'), "both games stand in every census after the rows landed (the candidate bytes became the committed bytes through the SAME generators, not through a hand-plant)");
  assert.match(cardText, /winner second rev 1 registered ref [0-9a-f]{64}/, "the committed provenance names second's row (AD-9)");
  // Scoped to second's own record line — mini's own row spells the same
  // strings in its own card, so a whole-file includes cannot fail on second.
  const secondRec = cardText.split("\n").find((l) => l.includes('gameId: "second"')) ?? "";
  assert.ok(
    secondRec.includes('"move: LEFT ARROW / RIGHT ARROW"') && secondRec.includes('"fire: Z"'),
    "second's OWN record composes CONTROLS from the seat table's UNION — the DW-90 fallback survives into the committed census (the seat-keys table was NEVER edited — the mini row's codes spell through second's own record; mutation: in unionSeatKeys(), swap the merged axis minus/plus lists on return — second's move line spells RIGHT ARROW / LEFT ARROW while mini's card keeps the correct spelling, red here)",
  );

  // --- the fresh-clone leg: a COPY of (games/ + arcade-ledger.json + the
  //     core stubs + package.json + ci/) — no other provenance — reproduces
  //     the census bytes. The census is a pure function of the tree
  //     (AD-11): any machine that holds the same inputs emits the same
  //     bytes. (Mutation: hide a build-time cache outside those roots and
  //     the copy diverges — red here.)
  const fresh = mkdtempSync(path.join(tmpdir(), "admission-fresh-"));
  fixtureRoots.push(fresh);
  rmSync(fresh, { recursive: true, force: true });
  cpSync(root, fresh, {
    recursive: true,
    filter: (src) => path.basename(src) !== "generated", // the census is RECOMPUTED, never copied
  });
  const rf = regenAt(fresh);
  assert.equal(rf.status, 0, `the fresh copy's regen must green:\n${rf.stderr}`);
  const freshPass = censusRel.map((rel) => readFileSync(path.join(fresh, ...rel.split("/")), "utf8"));
  assert.deepEqual(freshPass, firstPass, "the fresh (ledger + slot config + game tree) copy reproduces every census byte — placement and cards are reproducible from the committed inputs alone (AD-11/AD-18)");

  // The whole-tree placement law re-verdicts the extended history green.
  const lint = runScript(LAYOUT_LINT, ["--root", root]);
  assert.equal(lint.status, 0, `layout-lint over the extended history must green:\n${lint.stderr}`);
  assert.ok(lint.stdout.includes("B0 mini, B1 second"), "the green listing shows both placements in claim order:\n" + lint.stdout);
  const validate = runScript(VALIDATE, ["--root", root]);
  assert.equal(validate.status, 0, `the two-row history validates green:\n${validate.stderr}`);
});

// regen at an arbitrary root (fresh-copy leg).
function regenAt(root: string): RunResult {
  let last: RunResult = { status: 0, stdout: "", stderr: "" };
  for (const script of [GEN_REGISTRY, GEN_PLACEMENTS, GEN_CARDS]) {
    last = runScript(script, ["--root", root]);
    if (last.status !== 0) return last;
  }
  return last;
}
