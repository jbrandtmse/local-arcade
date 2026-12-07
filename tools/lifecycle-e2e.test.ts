// Story 3.8 lifecycle end-to-end: register -> register(sibling) ->
// refurbish -> remove -> regen(absent everywhere) -> re-register ->
// regen(freed slot reclaimed) through the ONE writer
// (tools/ledger-append.mjs) plus the trio regens (tools/gen-*.mjs) — the
// AC's executed witnesses:
// - after the removal the id is ABSENT everywhere: no registry entry, no
//   placement record, no card (the regens write probe bytes to
//   <fixture>/probe/ — the fixture's committed generated/ census stays
//   planted, so the pinned DW-83 boundary is never worked around for a
//   real game and never even reached);
// - the freed slot is INDISTINGUISHABLE FROM UNFILLED to the fill function
//   (the post-removal regen emits only the sibling's placement) and the
//   re-registration RECLAIMS the freed slot at the lowest free index —
//   reclaim is fill, not relocation (AD-9/AD-10);
// - the hash-walk witness: across every append the ONLY fixture file that
//   changes is arcade-ledger.json (the ops are Manifest/directory-level;
//   zero Core edits — FR-16/FR-8, the AC's zero-Core law);
// - Personal Bests survive the lifecycle keyed on the stable gameId
//   (AD-16): the refurbish flips scoreHigherIsBetter, the regen's entry
//   carries the new direction, core/storage's direction law marks the old
//   best legacy, and its bytes are never rewritten.
// The fixture is self-contained (hermetic): its own package.json ESM
// marker, core/ stubs (fixture-core, seat-keys table, room signage, glow
// tokens + slot-config revisions — the Story 3.9 generator legs regenerate
// the census mid-ladder and the regenerated placements module IMPORTS those
// two, so character-lint needs them on the fixture tree), games/<id>/
// full-authoring manifests + green sims + rules assets, the planted
// generated/ census (the DW-93 byte-restore puts these exact bytes back
// after every ladder), ci/l1-budgets.json — the gate legs are the REPO's
// real ci/ scripts executed against the fixture root (--root), never mocks
// (ledger-append.test.ts's idiom).
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import {
  PB_KEY_PREFIX,
  createStorageService,
  type StoragePort,
} from "../core/storage.ts";

const REPO = path.resolve(import.meta.dirname, "..");
const APPEND = path.join(REPO, "tools", "ledger-append.mjs");
const VALIDATE = path.join(REPO, "tools", "ledger-validate.mjs");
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
function runAppend(root: string, game: string, extraArgs: string[] = []): RunResult {
  return runScript(APPEND, ["--root", root, "--game", game, ...extraArgs]);
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) out[key] = canonicalize((value as Record<string, unknown>)[key]);
    return out;
  }
  return value;
}
function refOf(doc: unknown): string {
  return createHash("sha256").update(JSON.stringify(canonicalize(doc)), "utf8").digest("hex");
}

// Fixture hygiene (registry-e2e's law): temp trees removed at process exit.
const fixtureRoots: string[] = [];
process.on("exit", () => {
  for (const d of fixtureRoots) rmSync(d, { recursive: true, force: true, maxRetries: 3 });
});

function simSource(): string {
  return (
    "// lifecycle fixture sim (green: roundBreak at t=6)\n" +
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

function manifestDoc(id: string, over: Record<string, unknown> = {}): Record<string, unknown> {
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
    ...over,
  };
}

function plantGame(root: string, id: string): void {
  mkdirSync(path.join(root, "games", id, "sim"), { recursive: true });
  writeFileSync(path.join(root, "games", id, "sim", "index.js"), simSource());
  writeFileSync(path.join(root, "games", id, "manifest.json"), JSON.stringify(manifestDoc(id), null, 2));
  mkdirSync(path.join(root, "games", id, "assets"), { recursive: true });
  writeFileSync(path.join(root, "games", id, "assets", "rules.txt"), "Burn the loops.\n");
}

// The full-ladder fixture: both authored games walk the REAL lifecycle
// through the append tool (no planted lifecycle rows — the writer is the
// only writer). mini registers first and claims B0; second registers next
// and claims B1 (ascending-index fill). The planted generated/ census
// matches that posture exactly so the character leg and l1-gate stay green
// at every append (the ledger-append.test.ts fixture pattern, extended to
// the sibling); the probe regens write to <fixture>/probe/, never onto the
// committed census.
function fixtureRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), "lifecycle-e2e-"));
  fixtureRoots.push(root);
  writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: "lifecycle-e2e-fixture", private: true, type: "module" }));
  mkdirSync(path.join(root, "core", "room"), { recursive: true });
  mkdirSync(path.join(root, "core", "input"), { recursive: true });
  writeFileSync(path.join(root, "core", "fixture-core.ts"), "export const CORE_MARKER = 1;\n");
  writeFileSync(path.join(root, "core", "room", "signage.ts"), 'export const signSurfaces = [{ id: "fixture-flyer", kind: "room-sign", text: "MOVE: W A S D" }];\n');
  // Story 3.9: the ladder's generator legs rewrite generated/game-placements.ts
  // mid-run and the regenerated module imports these two — the character leg
  // imports that module, so the fixture carries the same leaf stubs the
  // ledger-append.test.ts fixture does (byte-restore returns the planted
  // census afterwards — DW-93).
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
      'mini: { axes: { move: { minus: ["ArrowLeft"], plus: ["ArrowRight"] } }, buttons: { fire: ["KeyZ"] } },' +
      'second: { axes: { move: { minus: ["ArrowLeft"], plus: ["ArrowRight"] } }, buttons: { fire: ["KeyZ"] } }' +
      "};\n",
  );
  plantGame(root, "mini");
  plantGame(root, "second");
  // The lifecycle starts at ZERO rows — every row below lands through the
  // one writer.
  writeFileSync(path.join(root, "arcade-ledger.json"), "[]\n");
  // Planted census (character-lint + l1-gate green at every append).
  mkdirSync(path.join(root, "generated"), { recursive: true });
  writeFileSync(
    path.join(root, "generated", "game-registry.ts"),
    'import { createSim as mini } from "../games/mini/sim/index.js";\n' +
      'import { createSim as second } from "../games/second/sim/index.js";\n' +
      'export const gameRegistry = [{ id: "mini", seed: 4242, createSim: mini }, { id: "second", seed: 4242, createSim: second }];\n',
  );
  writeFileSync(
    path.join(root, "generated", "game-placements.ts"),
    'export const gamePlacements = [' +
      '{ volumeId: "cabinet-B0", slotId: "B0", title: "Mini", screenZones: { attract: "Mini", next: "NEXT", score: [] }, gameId: "mini", busy: true, cabinetType: "stand-up" },' +
      '{ volumeId: "cabinet-B1", slotId: "B1", title: "Second", screenZones: { attract: "Second", next: "NEXT", score: [] }, gameId: "second", busy: true, cabinetType: "stand-up" }' +
      "];\n",
  );
  writeFileSync(
    path.join(root, "generated", "game-card-content.ts"),
    'export const gameCardContent = [' +
      '{ gameId: "mini", kind: "instruction-card", heading: "MINI", rulesLines: ["Burn the loops."], controlsLines: ["move: LEFT ARROW / RIGHT ARROW", "fire: Z"], attribution: "fixture" },' +
      '{ gameId: "second", kind: "instruction-card", heading: "SECOND", rulesLines: ["Burn the loops."], controlsLines: ["move: LEFT ARROW / RIGHT ARROW", "fire: Z"], attribution: "fixture" }' +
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

// The hash-walk witness: every file under the fixture root (rel path ->
// content hash), walked immediately before and after each append.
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

// The footprint witness: an append changes ONLY arcade-ledger.json.
// Mutation (the spec's witness 7): teach tools/ledger-append.mjs to stamp
// any file under the fixture core/ during a lifecycle append (e.g. a
// ledger-side seed mirror) and this diff names the core/ offender — the
// AC's zero-Core claim dies here, not in prose.
function assertAppendFootprint(root: string, label: string, run: () => RunResult): RunResult {
  const before = walkHashes(root);
  const res = run();
  const after = walkHashes(root);
  const changed = diffHashes(before, after);
  assert.deepEqual(changed, ["arcade-ledger.json"], `${label}: the append changed ONLY the ledger — lifecycle ops are Manifest/directory-level, zero Core edits (FR-16/FR-8):\n${changed.join("\n")}`);
  return res;
}

function readRows(root: string): Array<Record<string, unknown>> {
  return JSON.parse(readFileSync(path.join(root, "arcade-ledger.json"), "utf8"));
}

// Probe regen: the trio into <root>/probe/ with ABSOLUTE --out (the gen
// scripts resolve --out against the PROCESS cwd, not --root — a relative
// probe path would plant bytes in the real repo).
function regenProbe(root: string): void {
  const probe = path.join(root, "probe");
  let r = runScript(GEN_REGISTRY, ["--cwd", root, "--out", path.join(probe, "game-registry.ts")]);
  assert.equal(r.status, 0, `gen-registry probe regen:\n${r.stderr}`);
  r = runScript(GEN_PLACEMENTS, ["--root", root, "--out", path.join(probe, "game-placements.ts")]);
  assert.equal(r.status, 0, `gen-placements probe regen:\n${r.stderr}`);
  r = runScript(GEN_CARDS, ["--root", root, "--out", path.join(probe, "game-card-content.ts")]);
  assert.equal(r.status, 0, `gen-cards probe regen:\n${r.stderr}`);
}

test("lifecycle e2e: register -> refurbish -> remove -> regen(absent everywhere) -> re-register -> regen(freed slot reclaimed as fill), hash-walk zero-Core, PB survives the flip", () => {
  const root = fixtureRoot();
  const miniManifestPath = path.join(root, "games", "mini", "manifest.json");

  // --- register mini (full ladder): fill claims the lowest free slot B0 --
  let res = assertAppendFootprint(root, "register mini", () => runAppend(root, "mini"));
  assert.equal(res.status, 0, `register must green through the full ladder:\n${res.stderr}`);
  assert.match(res.stdout, /layout-lint: mini PLACES at B0/, "fill claims B0:\n" + res.stdout);
  assert.deepEqual(readRows(root), [
    { gameId: "mini", seq: 1, revision: 1, manifestRef: refOf(manifestDoc("mini")), op: "registered" },
  ]);

  // --- register second (the sibling rides the same writer): B1 ----------
  res = assertAppendFootprint(root, "register second", () => runAppend(root, "second"));
  assert.equal(res.status, 0, `the sibling registers green:\n${res.stderr}`);
  assert.match(res.stdout, /layout-lint: second PLACES at B1/, "ascending-index fill: second takes the NEXT free slot — machines never move (AD-10):\n" + res.stdout);

  // --- Personal Bests before the flip (boot 1, higher-wins law) ---------
  const mem = new Map<string, string>();
  const port: StoragePort = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v) };
  const uid = "11111111-2222-4333-8444-555555555555";
  const boot1 = createStorageService({ storage: port, uuidFn: () => uid, higherIsBetterFor: () => true });
  boot1.recordScoreSubmitted({ gameId: "mini", score: 500, initials: "abc" }, "visitor", null, 4);
  const pbKey = `${PB_KEY_PREFIX}${uid}.mini`;
  const pbBytes = mem.get(pbKey)!;
  assert.equal(pbBytes, JSON.stringify({ initials: "ABC", score: 500, hib: true }), "boot 1 stamped the earned (old) direction into the stored bytes");

  // --- refurbish: the authoring edit FIRST (busy + the CAP-11 direction
  // flip), then the same writer with --op refurbished ---------------------
  const rev2Doc = manifestDoc("mini", { busy: 0.6, scoreHigherIsBetter: false });
  writeFileSync(miniManifestPath, JSON.stringify(rev2Doc, null, 2));
  res = assertAppendFootprint(root, "refurbish mini", () => runAppend(root, "mini", ["--op", "refurbished"]));
  assert.equal(res.status, 0, `the refurbish rides the FULL ladder (its new build enters):\n${res.stderr}`);
  assert.ok(res.stdout.includes("l1-gate"), "a refurbish runs the whole ladder — refurbishing exempts the new build from NO gate leg:\n" + res.stdout);
  assert.match(res.stdout, /mini rev 2 refurbished \(arcade-ledger\.json seq 3\) — gate ladder GREEN/, `the success line names the op:\n${res.stdout}`);
  assert.match(res.stdout, /PLACES at B0[^\n]*keeps its slot/, "the placement leg shows the standing id HOLDING its slot at the same slotId — it claims nothing (DW-86's other half, AD-10):\n" + res.stdout);
  assert.deepEqual(readRows(root)[2], { gameId: "mini", seq: 3, revision: 2, manifestRef: refOf(rev2Doc), op: "refurbished" }, "the row carries the NEW Manifest hash and the refurbished op");

  // --- PB across the flip (boot 2): the resolver answers from the flipped
  // on-disk Manifest — exactly what the regen's entry will carry ----------
  const boot2 = createStorageService({
    storage: port,
    uuidFn: () => uid,
    higherIsBetterFor: () => (JSON.parse(readFileSync(miniManifestPath, "utf8")) as { scoreHigherIsBetter: boolean }).scoreHigherIsBetter,
  });
  assert.deepEqual(boot2.rowsFor("mini"), [], "the old best is LEGACY under the flipped direction — excluded from the ranking (the CAP-11 direction half)");
  assert.equal(boot2.state().personalBests.mini?.legacy, true, "the debug view marks it LEGACY");
  assert.equal(mem.get(pbKey), pbBytes, "the flip did NOT rewrite the device bytes — legacy is a read-time judgement keyed on the stable gameId (AD-16 continuity)");

  // --- remove mini: the history-tier ladder — the candidate-scoped legs
  // (l1-gate, manifest-lint, character-lint) shed; layout-lint answers for
  // the op and shows the RELEASE ------------------------------------------
  res = assertAppendFootprint(root, "remove mini", () => runAppend(root, "mini", ["--op", "removed"]));
  assert.equal(res.status, 0, `removal greens on the history-tier ladder:\n${res.stderr}`);
  assert.match(res.stdout, /mini REMOVES — slot B0 released/, "the placement leg shows the release:\n" + res.stdout);
  assert.ok(!res.stdout.includes("l1-gate"), "the candidate-scoped L1 leg never runs for a removal (a gate protects what ENTERS — AD-8):\n" + res.stdout);
  assert.deepEqual(readRows(root)[3], { gameId: "mini", seq: 4, revision: 3, manifestRef: refOf(rev2Doc), op: "removed" }, "the removal row carries the LAST on-disk Manifest hash — row first, then delete");

  // --- probe regen #1: the id is ABSENT everywhere ------------------------
  regenProbe(root);
  const probe = path.join(root, "probe");
  const regText = readFileSync(path.join(probe, "game-registry.ts"), "utf8");
  const placeText = readFileSync(path.join(probe, "game-placements.ts"), "utf8");
  const cardText = readFileSync(path.join(probe, "game-card-content.ts"), "utf8");
  assert.ok(!regText.includes("mini"), "the removed id leaves the registry: no entry, no sim import");
  assert.ok(!placeText.includes('gameId: "mini"'), "no placement RECORD for the departed id — the freed B0 is indistinguishable from unfilled to the fill function");
  assert.match(placeText, /row 4: mini rev 3 removed ref [0-9a-f]{64} -> slot B0 returned to pool/, "the replay provenance states the RELEASE at its row (the emitted bytes witness the history):\n" + placeText);
  assert.match(placeText, /slotId: "B1", title: "SECOND"/, "the sibling keeps its own slot through the removal (never-move stays structural around a release)");
  assert.ok(!cardText.includes('"mini"'), "no instruction card for the departed id");
  assert.ok(regText.includes('id: "second"') && placeText.includes('gameId: "second"') && cardText.includes('"second"'), "the sibling survives untouched through the removal regen");

  // --- re-register mini (the matrix's re-register row): the freed slot is
  // RECLAIMED through fill at the lowest free index ------------------------
  res = assertAppendFootprint(root, "re-register mini", () => runAppend(root, "mini"));
  assert.equal(res.status, 0, `re-registration greens — the freed slot re-opens for a fresh registered row:\n${res.stderr}`);
  assert.match(res.stdout, /mini PLACES at B0/, "the reclaim lands on the FREED slot (ascending-index fill finds B0 open):\n" + res.stdout);
  assert.ok(!res.stdout.includes("keeps its slot"), "reclaim is FILL, not relocation: the committed replay shows no standing mini, so the refurbish note stays absent:\n" + res.stdout);
  const rows = readRows(root);
  assert.equal(rows.length, 5, "four lifecycle rows + the sibling row");
  assert.deepEqual(rows[4], { gameId: "mini", seq: 5, revision: 4, manifestRef: refOf(JSON.parse(readFileSync(miniManifestPath, "utf8"))), op: "registered" }, "re-registration is a NEW registered row — never a resurrected refurbish row");

  // --- probe regen #2: reclaimed at B0, direction law riding the entry ---
  regenProbe(root);
  const reg2 = readFileSync(path.join(probe, "game-registry.ts"), "utf8");
  const place2 = readFileSync(path.join(probe, "game-placements.ts"), "utf8");
  assert.ok(reg2.includes('id: "mini"'), "the id is back in the registry (registered rev 4)");
  assert.ok(reg2.includes("scoreHigherIsBetter: false"), "the entry carries the refurbish's FLIPPED direction from the winner Manifest — the runtime direction law rides the regen with zero fetches (CAP-11 wiring)");
  assert.match(place2, /slotId: "B0", title: "MINI"/, "the placement regen shows mini RECLAIMED at B0 — the same slot it vacated, arrived at through fill");

  // The PB survived the whole lifecycle (AD-16): the SAME bytes, keyed on
  // the stable gameId, still read-time legacy under the flipped direction.
  assert.equal(mem.get(pbKey), pbBytes, "PB bytes untouched across register/refurbish/remove/re-register and both regens");

  // The full lifecycle history validates with the op-history tie.
  const validate = runScript(VALIDATE, ["--root", root]);
  assert.equal(validate.status, 0, `the full lifecycle history validates green:\n${validate.stderr}`);
  assert.ok(existsSync(path.join(root, "arcade-ledger.json")), "the ledger grew ONLY through the one writer");
});

// QA (Story 3.8 gap b): anti-vacuity of the hash-walk witness itself. Witness
// 7's posture is "teach tools/ledger-append.mjs to stamp a core/ file and the
// walk NAMES it" — that mutation can only land if the walk is able to name
// offenders at all. This leg executes the clean side and the planted side at
// the harness tier, so the zero-Core law stays an executed witness even when
// no implement-tier mutation is running.
test("QA hash-walk anti-vacuity: a planted core/ file is NAMED by the diff; a clean pair diffs empty (mutation: neuter diffHashes' added-file half — skip the `for (const [rel, hash] of after)` loop — and the planted file stops being named here, while every assertAppendFootprint leg above loses even its own arcade-ledger.json entry and fails its naming assert: both directions of the pin go blind at once, and the zero-Core AC becomes unenforceable prose — red here)", () => {
  const root = mkdtempSync(path.join(tmpdir(), "lifecycle-walk-"));
  fixtureRoots.push(root);
  mkdirSync(path.join(root, "core"), { recursive: true });
  writeFileSync(path.join(root, "core", "fixture-core.ts"), "export const CORE_MARKER = 1;\n");
  const before = walkHashes(root);
  assert.deepEqual(diffHashes(before, walkHashes(root)), [], "nothing planted, nothing named — the clean side of the witness (mutation: make diffHashes report every file as changed and THIS assert reddens: the witness is not just loud, it discriminates)");
  writeFileSync(path.join(root, "core", "seed-mirror.ts"), "export const SMUGGLED = 1;\n"); // witness 7's footprint
  assert.deepEqual(diffHashes(before, walkHashes(root)), ["core/seed-mirror.ts"], "the planted core/ file IS named — offender-by-path, not a bare non-zero");
});
