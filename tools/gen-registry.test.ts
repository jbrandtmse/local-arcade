// AC6 pinning: the registry generator emits deterministically from the
// arcade-ledger.json winners (AD-9/AD-11; Story 3.3 rewiring — the ledger
// winner per id is the game list, seed/controls come from the winner's
// Manifest, source paths derive by convention). Sorted, byte-identical
// re-emit, re-exports sim halves only to the kernel; invalid ledgers and
// bad winner fixtures exit nonzero with row-indexed/law citations and emit
// NOTHING. New 3.3 legs: a `removed` winner emits nothing (the room's game
// presence is ledger-driven through this seam); the highest revision wins;
// a planted manifest-hash tamper dies pre-emission (validateLedger is the
// one validator, imported by the generator — one validator, never two).
// Story 1.10's simPath-home and '..'-relocation legs retire honestly: the
// sim path is now convention-derived (games/<id>/sim/index.js), so no
// relocatable path input exists; the existence half of that law stays pinned
// ("sim source not found"). The list-side unknown-field and duplicate-id
// legs retire the same way (rows are validated by validateLedger; the dup
// fields/unknown-row-field laws are pinned in ledger-validate.test.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const GENERATOR = path.resolve(import.meta.dirname, "gen-registry.mjs");
const REPO = path.resolve(import.meta.dirname, "..");

// Fixture-local canonical-hash witness (the validator/append compute the same
// law in tools/ledger-validate.mjs — the fixture needs the row hash to PLANT
// a matching ledger, and this independent computation is itself a witness).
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

const SIM_SRC = "export function createSim() { return { tick() {}, events() { return []; }, snapshot() { return {}; } }; }\n";
const PRES_SRC = "export function createPresentation() { return { canvas: { width: 0, height: 0, getContext: () => null }, drawFrame() {} }; }\n";

function fixtureRoot(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "gen-registry-"));
  // The temp tree is outside the repo, so it needs its own ESM marker —
  // Node would otherwise parse the fixture's .js sims as CommonJS.
  writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "gen-registry-fixture", private: true, type: "module" }));
  fixtureRoots.push(dir);
  return dir;
}

// Fixture hygiene (registry-e2e.test.ts's law): temp trees this suite
// creates are removed at process exit — legs read their fixtures DURING
// the test, so nothing leaks into %TEMP% run after run.
const fixtureRoots: string[] = [];
process.on("exit", () => {
  for (const d of fixtureRoots) rmSync(d, { recursive: true, force: true, maxRetries: 3 });
});

interface GameFixture {
  sim?: boolean; // plant games/<id>/sim/index.js (default true)
  pres?: boolean; // plant games/<id>/presentation/adapter.js
  manifest?: Record<string, unknown> | null; // null = no manifest.json at all
  impulses?: unknown; // games/<id>/assets/impulse-mapping.json
  attract?: unknown; // games/<id>/assets/attract-sound.json
  dialogue?: unknown; // games/<id>/assets/dialogue.json (Story 3.17)
}

function plantGame(dir: string, id: string, fix: GameFixture = {}): Record<string, unknown> {
  const simDir = path.join(dir, "games", id, "sim");
  mkdirSync(simDir, { recursive: true });
  if (fix.sim !== false) writeFileSync(path.join(simDir, "index.js"), SIM_SRC);
  let manifest: Record<string, unknown> = { id, seed: 7, controls: { vocab: 1, axes: ["move"], buttons: ["fire"], aim: [] } };
  if (fix.manifest !== undefined) manifest = fix.manifest as Record<string, unknown>;
  if (manifest !== null) {
    writeFileSync(path.join(dir, "games", id, "manifest.json"), JSON.stringify(manifest, null, 2));
  }
  if (fix.pres) {
    mkdirSync(path.join(dir, "games", id, "presentation"), { recursive: true });
    writeFileSync(path.join(dir, "games", id, "presentation", "adapter.js"), PRES_SRC);
  }
  if (fix.impulses !== undefined) {
    mkdirSync(path.join(dir, "games", id, "assets"), { recursive: true });
    writeFileSync(path.join(dir, "games", id, "assets", "impulse-mapping.json"), JSON.stringify(fix.impulses));
  }
  if (fix.attract !== undefined) {
    mkdirSync(path.join(dir, "games", id, "assets"), { recursive: true });
    writeFileSync(path.join(dir, "games", id, "assets", "attract-sound.json"), JSON.stringify(fix.attract));
  }
  if (fix.dialogue !== undefined) {
    mkdirSync(path.join(dir, "games", id, "assets"), { recursive: true });
    writeFileSync(path.join(dir, "games", id, "assets", "dialogue.json"), JSON.stringify(fix.dialogue));
  }
  return manifest;
}

interface RowSpec {
  gameId: string;
  revision: number;
  op?: "registered" | "refurbished" | "removed";
  ref?: string; // default: sha256 of the on-disk manifest's canonical JSON
}

// plantLedger writes arcade-ledger.json with seq dense from 1 (row order is
// the file order); ref defaults to the on-disk manifest's content hash —
// tamper legs override it explicitly.
function plantLedger(dir: string, rows: RowSpec[]): void {
  const out = rows.map((r, i) => ({
    gameId: r.gameId,
    seq: i + 1,
    revision: r.revision,
    manifestRef: r.ref ?? refOf(JSON.parse(readFileSync(path.join(dir, "games", r.gameId, "manifest.json"), "utf8"))),
    op: r.op ?? "registered",
  }));
  writeFileSync(path.join(dir, "arcade-ledger.json"), JSON.stringify(out, null, 2) + "\n");
}

function runGenerator(cwd: string, outName = "out/game-registry.ts"): string {
  return execFileSync(process.execPath, [GENERATOR, "--cwd", cwd, "--out", outName], { encoding: "utf8" });
}

function expectFailure(cwd: string, expected: string, lawNote = ""): string {
  try {
    runGenerator(cwd);
  } catch (err) {
    const e = err as { status?: number; stderr?: string };
    assert.equal(e.status, 1, "generator must exit nonzero");
    assert.ok(e.stderr.includes(expected), `stderr must cite ${expected}${lawNote ? ` (${lawNote})` : ""}: ${e.stderr}`);
    return e.stderr as string;
  }
  assert.fail(`generator should have exited nonzero${lawNote ? ` (${lawNote})` : ""}`);
}

test("two ledger winners: sorted deterministic registry re-exporting sim halves", () => {
  const dir = fixtureRoot();
  // beta-game carries the authored seed; alpha has neither seed nor controls
  // (the Manifest's optional-in-gen fields: no seed, no controls).
  plantGame(dir, "beta-game", { manifest: { id: "beta-game", seed: 7 } });
  plantGame(dir, "alpha", { manifest: { id: "alpha" } });
  plantLedger(dir, [{ gameId: "beta-game", revision: 1 }, { gameId: "alpha", revision: 1 }]);
  runGenerator(dir);
  const first = readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8");
  assert.ok(first.includes('import { createSim as gAlpha } from "../games/alpha/sim/index.js";'));
  assert.ok(first.includes('import { createSim as gBetaGame } from "../games/beta-game/sim/index.js";'));
  assert.ok(first.indexOf("gAlpha") < first.indexOf("gBetaGame"), "entries sorted by id");
  assert.ok(first.includes('{ id: "alpha", createSim: gAlpha },'));
  assert.ok(first.includes('{ id: "beta-game", seed: 7, createSim: gBetaGame },'), "the seed travels from the winner's Manifest (AD-9 sole seed source)");
  assert.ok(!first.includes("createPresentation"), "an entry without an adapter.js emits the sim half only (no presentation binding)");
  assert.ok(!first.includes("controls:"), "an entry without controls emits no vocab");

  runGenerator(dir);
  const second = readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8");
  assert.equal(second, first, "byte-identical across runs (mutation: derive the entry order from ledger row order instead of sorted ids, or let Manifest key order leak into the bytes, and the two re-emits differ — byte-stability is what makes the drift gate a gate, red here)");
});

// The presentation half and the declared control vocab travel the same
// deterministic path as the sim half. 3.3: the adapter path is conventional
// (games/<id>/presentation/adapter.js) — present = bound, absent = skipped.
test("presentation adapter + controls emit; vocab keys fixed-order regardless of Manifest key order", () => {
  const dir = fixtureRoot();
  plantGame(dir, "alpha", {
    pres: true,
    // scrambled key order on disk — the emitted bytes must not depend on it
    manifest: { id: "alpha", controls: { aim: [], buttons: ["fire"], axes: ["move"], vocab: 1 } },
  });
  plantLedger(dir, [{ gameId: "alpha", revision: 1 }]);
  runGenerator(dir);
  const text = readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8");
  assert.ok(text.includes('import { createPresentation as pAlpha } from "../games/alpha/presentation/adapter.js";'), "presentation half imported beside the sim half");
  assert.ok(
    text.includes('{ id: "alpha", createSim: gAlpha, createPresentation: pAlpha, controls: {"vocab":1,"axes":["move"],"buttons":["fire"],"aim":[]} },'),
    "entry carries both halves plus the declared vocab in fixed key order (byte-identical re-emits) (mutation: reorder the controls keys differently in the emission code and the fixture's scrambled on-disk order leaks into bytes — red here)",
  );
  // adapter absent = no presentation half, not a death (the old carrier's
  // optional presPath law, re-anchored to the convention path).
  rmSync(path.join(dir, "games", "alpha", "presentation", "adapter.js"));
  runGenerator(dir);
  assert.ok(!readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8").includes("createPresentation"), "a missing conventional adapter.js is skipped, not a build death");
});

test("controls shape deaths survive the rewiring: bad leg types, bad vocab, unknown controls field", () => {
  const dir = fixtureRoot();
  const bad = (controls: unknown) => {
    plantGame(dir, "alpha", { manifest: { id: "alpha", controls } });
    plantLedger(dir, [{ gameId: "alpha", revision: 1 }]);
  };
  bad({ vocab: 1, axes: "move", buttons: [], aim: [] });
  expectFailure(dir, "controls.axes must be an array of strings", "mutation: loosen the controls-shape check and a string axes rides the entry to seat-map time — a browser-tier failure the build gate exists to catch");
  bad({ vocab: true, axes: [], buttons: [], aim: [] });
  expectFailure(dir, "controls.vocab must be a finite number", "mutation: accept a boolean vocab and the vocabulary version law loses its version gate at the build");
  bad({ vocab: 1, axes: ["move"], buttons: ["fire"], aim: [], butons: ["fire"] });
  expectFailure(dir, "unknown controls field", "a 'butons' typo must not silently drop the buttons leg (mutation: ignore unknown controls fields and one mistyped letter removes a whole control category from the entry)");
});

// Story 3.8 (CAP-11 half, AD-12): the authored score direction rides the
// winner's Manifest onto the entry — the runtime direction law with no
// fetch. Additive: absent on the Manifest = no entry field (the PB
// service's default decides); a non-boolean value dies at the build like
// the seed law. Witness 8: skip the emission and the committed module
// stops round-tripping (the repo regen pin at the bottom + the CI drift
// gate redden on the same edit).
test("scoreHigherIsBetter travels from the winner Manifest to the entry; absent skips, non-boolean dies", () => {
  const dir = fixtureRoot();
  plantGame(dir, "alpha", { manifest: { id: "alpha", seed: 7, scoreHigherIsBetter: true } });
  plantGame(dir, "golf", { manifest: { id: "golf", scoreHigherIsBetter: false } });
  plantLedger(dir, [{ gameId: "alpha", revision: 1 }, { gameId: "golf", revision: 1 }]);
  runGenerator(dir);
  const text = readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8");
  assert.ok(text.includes('{ id: "alpha", seed: 7, scoreHigherIsBetter: true, createSim: gAlpha },'), "the direction emits in fixed position (after seed, before the factories) regardless of Manifest key order");
  assert.ok(text.includes('{ id: "golf", scoreHigherIsBetter: false, createSim: gGolf },'), "a lower-wins game emits the false stamp (mutation: emit only when true and a lower-wins entry silently reads as higher-wins at PB time — the CAP-11 flip law dies quietly, red here)");

  const dir2 = fixtureRoot();
  plantGame(dir2, "alpha", { manifest: { id: "alpha", scoreHigherIsBetter: "yes" } });
  plantLedger(dir2, [{ gameId: "alpha", revision: 1 }]);
  expectFailure(dir2, "scoreHigherIsBetter must be a boolean when present");
});

// Story 1.6 (AC6 gate; AD-11/AD-18 data side): the authored impulse mapping
// is validated at BUILD time and embedded as parsed data in fixed (sorted)
// key order. 3.3: the asset path is conventional — ABSENT skips the embed,
// PRESENT-but-bad dies at the build.
test("impulse mapping embedded sorted; a bad reaction name and a non-object mapping die; an absent asset skips", () => {
  const dir = fixtureRoot();
  plantGame(dir, "alpha", { impulses: { gameover: "slam", jump: "jump", hit: "flinch", explode: "flinch" } });
  plantLedger(dir, [{ gameId: "alpha", revision: 1 }]);
  runGenerator(dir);
  const first = readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8");
  assert.ok(
    first.includes('{ id: "alpha", seed: 7, createSim: gAlpha, controls: {"vocab":1,"axes":["move"],"buttons":["fire"],"aim":[]}, impulses: {"explode":"flinch","gameover":"slam","hit":"flinch","jump":"jump"} },'),
    "the entry embeds the parsed mapping, keys sorted (the asset's key order never leaks into bytes)",
  );
  runGenerator(dir);
  assert.equal(readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8"), first, "byte-identical re-emit with a mapping present");

  writeFileSync(path.join(dir, "games", "alpha", "assets", "impulse-mapping.json"), JSON.stringify({ jump: "shrug" }));
  expectFailure(dir, "is not a kernel reaction"); // a name outside the reaction library is a build error

  writeFileSync(path.join(dir, "games", "alpha", "assets", "impulse-mapping.json"), "[]");
  expectFailure(dir, "impulse mapping must be an object");

  rmSync(path.join(dir, "games", "alpha", "assets", "impulse-mapping.json"));
  runGenerator(dir);
  assert.ok(!readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8").includes("impulses"), "the conventional asset path absent = no impulses block (mutation: make an absent asset a hard error and optional-asset games — 3.9 proof games — could never register, red here)");
});

// Story 3.17 (AD-25/DW-136 embedding half): the authored dialogue tree is
// the sibling asset — validated at BUILD, embedded VERBATIM (the kernel
// dialogue stage re-validates nothing at track()), event keys sorted and
// {id,line} node order fixed so asset key order never leaks into bytes;
// the room-level handoff cue keys are REFUSED (a game asset can never
// forge the room exchange). moon-patrol's shipped case is the absent
// leg: no dialogue.json = no dialogue block = that Cabinet's events
// voice nothing from a tree.
test("3.17 dialogue tree embedded sorted VERBATIM with fixed {id,line} node order; every malformed tree dies at the BUILD naming the game; reserved handoff keys refused; an absent asset skips", () => {
  const dir = fixtureRoot();
  plantGame(dir, "alpha", {
    dialogue: {
      schemaVersion: 1,
      notes: "start is a kernel cue; the sim never emits it",
      tree: {
        // Scrambled ON PURPOSE: "zap" before "start" on disk, and the
        // first node's keys line-before-id — the emission must sort the
        // events and fix the node order anyway.
        zap: [
          { line: "Second zap", id: "z1" },
          { line: "First zap", id: "z0" },
        ],
        start: [{ id: "s0", line: "A new run begins." }],
      },
    },
  });
  plantLedger(dir, [{ gameId: "alpha", revision: 1 }]);
  runGenerator(dir);
  const first = readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8");
  assert.ok(
    first.includes('dialogue: {"start":[{"id":"s0","line":"A new run begins."}],"zap":[{"id":"z1","line":"Second zap"},{"id":"z0","line":"First zap"}]}'),
    "the entry embeds the parsed tree VERBATIM (text unchanged), event keys sorted, node keys fixed at {id,line} (mutation: emit the asset object directly and the scrambled on-disk order leaks into bytes — red here)",
  );
  runGenerator(dir);
  assert.equal(readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8"), first, "byte-identical re-emit with a dialogue tree present (AD-18 sealed-bundle footing)");

  const dialoguePath = path.join(dir, "games", "alpha", "assets", "dialogue.json");
  const over = (asset: unknown) => writeFileSync(dialoguePath, typeof asset === "string" ? asset : JSON.stringify(asset));

  // Every refusal names the game AND the slot — a red build must say
  // WHICH asset and WHICH node broke (the impulse-leg citation law).
  over({ schemaVersion: 1, tree: { zap: [] } });
  expectFailure(dir, "winner (alpha): dialogue branch \"zap\" must be a non-empty array");

  over({ schemaVersion: 1, tree: { zap: [{ line: "no id node" }] } });
  expectFailure(dir, "winner (alpha): dialogue node zap[0]: id must be a non-empty string");

  over({ schemaVersion: 1, tree: { zap: [{ id: "blank", line: "   " }] } });
  expectFailure(dir, "winner (alpha): dialogue node zap[0]: line must be a non-empty string");

  over({ schemaVersion: 1, tree: { zap: [{ id: "extra", line: "ok", color: "neon" }] } });
  expectFailure(dir, "winner (alpha): dialogue node zap[0]: unknown field \"color\"");

  over({ schemaVersion: 2, tree: { zap: [{ id: "a", line: "b" }] } });
  expectFailure(dir, "winner (alpha): dialogue asset schemaVersion must be exactly 1");

  over({ tree: { zap: [{ id: "a", line: "b" }] } });
  expectFailure(dir, "winner (alpha): dialogue asset schemaVersion must be exactly 1");

  over({ schemaVersion: 1, mood: "noisy", tree: { zap: [{ id: "a", line: "b" }] } });
  expectFailure(dir, "winner (alpha): unknown dialogue asset field \"mood\"");

  over({ schemaVersion: 1, tree: { "handoff-out": [{ id: "forge", line: "I am the room exchange" }] } });
  expectFailure(dir, "winner (alpha): dialogue tree key \"handoff-out\" is reserved for the room-level handoff exchange");

  over("[]");
  expectFailure(dir, "winner (alpha): dialogue asset must be an object");

  rmSync(dialoguePath);
  runGenerator(dir);
  assert.ok(!readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8").includes("dialogue"), "the conventional asset path absent = no dialogue block (the shipped moon-patrol case: its events voice nothing from a tree; the room-level exchange still voices — handoff-scripts.ts needs no asset)");
});

// Story 2.1 (AD-7/AD-18 data side): the attract-loop RECIPE is the sibling
// asset — validated at BUILD, embedded as parsed data in fixed key order,
// never fetched at runtime. Bad recipes/notes are build errors; absent = skip.
test("attract recipe embedded fixed-key-order; missing-file death retires to skip; bad shapes die loudly", () => {
  const dir = fixtureRoot();
  const good = {
    sampleRate: 8000,
    loopSeconds: 0.5,
    wave: "square",
    gain: 0.5,
    notes: [
      { start: 0, end: 0.25, freq: 220, amp: 0.5 },
      { start: 0.3, end: 0.5, freq: 440, amp: 0.25 },
    ],
  };
  plantGame(dir, "alpha", { attract: { notes: good.notes, wave: good.wave, gain: good.gain, loopSeconds: good.loopSeconds, sampleRate: good.sampleRate } });
  plantLedger(dir, [{ gameId: "alpha", revision: 1 }]);
  const attractPath = path.join(dir, "games", "alpha", "assets", "attract-sound.json");
  runGenerator(dir);
  const first = readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8");
  assert.ok(
    first.includes('attractSound: {"sampleRate":8000,"loopSeconds":0.5,"wave":"square","gain":0.5,"notes":[{"start":0,"end":0.25,"freq":220,"amp":0.5},{"start":0.3,"end":0.5,"freq":440,"amp":0.25}]}'),
    "the entry embeds the parsed recipe, keys in the generator's fixed order (the asset's key order never leaks into bytes)",
  );
  runGenerator(dir);
  assert.equal(readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8"), first, "byte-identical re-emit with a recipe present");

  const over = (recipe: unknown) => writeFileSync(attractPath, JSON.stringify(recipe));
  over({ ...good, wafe: "square" });
  expectFailure(dir, "unknown attract sound recipe field", "mutation: skip recipe validation and an unusable recipe sails through the build to throw at workbench BOOT instead — every leg below the build tier reddens on that");

  over({ ...good, sampleRate: 8000.5 });
  expectFailure(dir, "sampleRate must be an integer in [8000, 192000]");

  // The browser createBuffer range: a shape-valid but unusable recipe
  // would throw at BOOT (the workbench path) — the build gate owns it.
  over({ ...good, sampleRate: 4000 });
  expectFailure(dir, "sampleRate must be an integer in [8000, 192000]");

  // A render that rounds to zero samples is the same boot-throw family:
  // law-conforming legs throughout, the ROUNDED length is the empty one.
  over({ ...good, loopSeconds: 0.00005, notes: [{ start: 0, end: 0.00005, freq: 220, amp: 0.5 }] });
  expectFailure(dir, "renders an empty buffer");

  over({ ...good, gain: 1.2 });
  expectFailure(dir, "gain must be a finite number in [0, 1]");

  over({ ...good, notes: [] });
  expectFailure(dir, "notes must be a non-empty array");

  over({ ...good, notes: [{ start: 0, end: 0.25, freq: 220, amp: 0.5, dur: 0.25 }] });
  expectFailure(dir, "attract sound note 0: unknown field");

  over({ ...good, notes: [{ start: 0, end: 0.6, freq: 220, amp: 0.5 }] });
  expectFailure(dir, "exceeds loopSeconds");

  over({ ...good, notes: [{ start: 0, end: 0.25, freq: -1, amp: 0.5 }] });
  expectFailure(dir, "freq must be positive");

  writeFileSync(attractPath, "[]");
  expectFailure(dir, "attract sound recipe must be an object");

  // The recipe's path is conventional now: no path FIELD exists to mistype
  // (the old attractSoundPat list-side typo leg retires with the carrier).
  rmSync(attractPath);
  runGenerator(dir);
  assert.ok(!readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8").includes("attractSound"), "the conventional path absent = the recipe is skipped (sealed builds without an attract loop stay buildable)");
});

test("an empty ledger ([]) emits an empty registry — the 1.1 empty posture survives the rewiring", () => {
  const dir = fixtureRoot();
  plantLedger(dir, []);
  runGenerator(dir);
  const text = readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8");
  assert.ok(text.includes("export const gameRegistry: GameRegistryEntry[] = ["));
  assert.equal(text.match(/import \{ createSim/g), null, "an empty ledger emits a module with zero game imports (mutation: make the empty ledger red like the missing-file case and the 1.1/1.2 empty-arcade posture can never boot — this leg is the carve-out witness, red here)");
});

test("a missing arcade-ledger.json dies with the tamper-posture citation and emits nothing", () => {
  const dir = fixtureRoot();
  plantGame(dir, "alpha");
  // no plantLedger: the root has no arcade-ledger.json
  expectFailure(dir, "no ledger file at the repo root", "QA mutation: delete the existsSync tamper-posture guard in validateLedger so a missing ledger falls into the JSON reader and dies with a parse-error citation instead — this leg's citation match reddens (14/15, the validator's own missing-ledger leg reddening too); observed red here, reverted, tree byte-identical");
  assert.ok(!existsSync(path.join(dir, "out", "game-registry.ts")), "a missing ledger emits nothing (build tamper posture)");
});

// AD-9 tamper-detectability: the winner row's manifestRef must equal the
// Manifest's canonical-JSON hash — content drift with no new row dies
// PRE-EMISSION (validateLedger is imported by the generator: one validator).
test("a planted manifest-hash tamper dies pre-emission citing the drift (AD-9)", () => {
  const dir = fixtureRoot();
  plantGame(dir, "alpha", { manifest: { id: "alpha", seed: 7 } });
  plantLedger(dir, [{ gameId: "alpha", revision: 1, ref: "0".repeat(64) }]);
  const err = expectFailure(dir, "manifestRef does not match sha256", "mutation: have the shared validator check row shape only and never re-hash the Manifest — content drift with no new row ships, the ledger's content-addressing law dies, red here");
  assert.ok(err.includes("(alpha)"), "the citation names the drifting gameId");
  assert.ok(!existsSync(path.join(dir, "out", "game-registry.ts")), "an invalid ledger emits nothing");
});

test("ledger row laws reach the generator through the shared validator: unknown row field, bad kebab id, seq gap (row-indexed)", () => {
  const dir = fixtureRoot();
  plantGame(dir, "alpha");
  writeFileSync(
    path.join(dir, "arcade-ledger.json"),
    JSON.stringify([{ gameId: "alpha", seq: 1, revision: 1, manifestRef: "0".repeat(64), op: "registered", extra: 1 }], null, 2) + "\n",
  );
  expectFailure(dir, 'unknown row field "extra"');

  writeFileSync(
    path.join(dir, "arcade-ledger.json"),
    JSON.stringify([{ gameId: "Bad Id", seq: 1, revision: 1, manifestRef: "0".repeat(64), op: "registered" }], null, 2) + "\n",
  );
  expectFailure(dir, "gameId must be kebab-case");

  writeFileSync(
    path.join(dir, "arcade-ledger.json"),
    JSON.stringify(
      [
        { gameId: "alpha", seq: 1, revision: 1, manifestRef: "0".repeat(64), op: "registered" },
        { gameId: "alpha", seq: 3, revision: 2, manifestRef: "0".repeat(64), op: "refurbished" },
      ],
      null,
      2,
    ) + "\n",
  );
  const err = expectFailure(dir, "seq must be exactly 2");
  assert.ok(err.includes("row 1 (alpha)"), `citations are row-indexed (mutation: strip the row index from the validator messages and every ledger citation becomes unlocatable — this match is the witness, red here):\n${err}`);
});

test("a winner missing the conventional sim source dies naming the law and emits nothing", () => {
  const dir = fixtureRoot();
  plantGame(dir, "alpha", { sim: false }); // games/alpha/sim/index.js absent
  plantLedger(dir, [{ gameId: "alpha", revision: 1 }]);
  expectFailure(dir, "sim source not found: games/alpha/sim/index.js", "mutation: drop the existence check and the generated module dies at IMPORT time in the browser tier instead of at the build — the build-tier citation law, red here");
  assert.ok(!existsSync(path.join(dir, "out", "game-registry.ts")), "a failing entry emits nothing");
});

test("identifier collision a1/a-1 dies; a non-integer Manifest seed dies; both emit nothing", () => {
  const dir = fixtureRoot();
  for (const cid of ["a1", "a-1"]) plantGame(dir, cid, { manifest: { id: cid } });
  plantLedger(dir, [{ gameId: "a1", revision: 1 }, { gameId: "a-1", revision: 1 }]);
  expectFailure(dir, "collision", "a1 and a-1 both map to gA1 (mutation: drop the localName collision guard and one game silently shadows the other in the emitted module, red here)");

  const dir2 = fixtureRoot();
  plantGame(dir2, "alpha", { manifest: { id: "alpha", seed: 2.5 } });
  plantLedger(dir2, [{ gameId: "alpha", revision: 1 }]);
  expectFailure(dir2, "seed must be an integer", "the kernel track() gate rejects non-integer seeds; the build gate must not emit one (mutation: emit the seed unvalidated and the arcade crashes at boot instead of failing the build)");
});

// AD-9/AD-11 matrix row: the room's game presence is a function of the
// ledger. A `removed` winner (3.8's flow, vocabulary already legal) vanishes
// from gameRegistry while the validator stays green.
test("a removed winner emits nothing — the id leaves the registry, siblings stay", () => {
  const dir = fixtureRoot();
  plantGame(dir, "alpha");
  plantGame(dir, "beta-game");
  plantLedger(dir, [
    { gameId: "alpha", revision: 1 },
    { gameId: "beta-game", revision: 1 },
    { gameId: "beta-game", revision: 2, op: "removed", ref: "f".repeat(64) }, // 3.8 flows may drop the manifest; no live obligation
  ]);
  runGenerator(dir); // validator green (removed winner has no manifest obligation)
  const text = readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8");
  assert.ok(!text.includes("beta-game"), "the removed id has no import and no entry (mutation: emit removed winners anyway and a de-registered game keeps booting its sim in the sealed bundle — red here)");
  assert.ok(text.includes('{ id: "alpha", seed: 7, createSim: gAlpha, controls: {"vocab":1,"axes":["move"],"buttons":["fire"],"aim":[]} },'), "the live sibling stays placed");
});

// AD-9 highest-revision-wins law, observed through the emission: the rev2
// Manifest's seed/controls are the entry's bytes.
test("the highest revision wins: a planted refurbished rev2 supplies the entry's seed and controls", () => {
  const dir = fixtureRoot();
  const rev1 = { id: "alpha", seed: 7, controls: { vocab: 1, axes: ["move"], buttons: ["fire"], aim: [] } };
  plantGame(dir, "alpha", { manifest: rev1 });
  const ref1 = refOf(rev1);
  const rev2 = { id: "alpha", seed: 4242, controls: { vocab: 1, axes: ["move"], buttons: ["jump", "fire"], aim: [] } };
  writeFileSync(path.join(dir, "games", "alpha", "manifest.json"), JSON.stringify(rev2, null, 2)); // refurbish lands new manifest bytes
  plantLedger(dir, [
    { gameId: "alpha", revision: 1, ref: ref1 },
    { gameId: "alpha", revision: 2, op: "refurbished" }, // ref defaults to the on-disk (rev2) manifest
  ]);
  runGenerator(dir);
  const text = readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8");
  assert.ok(
    text.includes('{ id: "alpha", seed: 4242, createSim: gAlpha, controls: {"vocab":1,"axes":["move"],"buttons":["jump","fire"],"aim":[]} },'),
    `the entry reflects rev2's Manifest bytes, not rev1's (QA mutation: drop the winner-replacement in validateLedger's higher-revision branch so the FIRST row per id wins — rev2's ref stops matching the on-disk manifest and the tamper law reddens before emission; observed red here: 13/15 with this leg + the removed-winner leg, the validator's own highest-wins leg reddening too; reverted, tree byte-identical):\n${text}`,
  );
});

// QA (Story 2.1, AC7 gap; re-anchored for 3.3): the SHIPPED bundle carries
// the attract loop. The AC claims "the recipe is embedded"; the regeneration
// pin only proves committed == regenerated — a pipeline that consistently
// stops carrying the recipe keeps every other leg green while the shipped
// bundle goes silent. This pin walks the whole chain: authored asset ->
// ledger winner -> the embed's parsed content.
test("the shipped registry embeds the authored attract recipe end to end (asset -> ledger winner -> committed module)", () => {
  const ledger = JSON.parse(readFileSync(path.join(REPO, "arcade-ledger.json"), "utf8")) as Array<Record<string, unknown>>;
  // Story 3.10 re-anchor: moon-patrol's history is TWO rows (the 1.5
  // registered bootstrap + the refurbish row — 3.8's op's first production
  // ride). The WINNER is the id's last row (append-only, highest wins,
  // AD-9); the single-row find() predated any refurbish.
  const rows = ledger.filter((r) => r.gameId === "moon-patrol");
  assert.ok(rows.length >= 1, "the ledger carries the moon-patrol winner (appended through tools/ledger-append.mjs — never hand-written)");
  assert.equal(rows[0].op, "registered", "the bootstrap row is a registered op");
  const row = rows[rows.length - 1];
  const manifest = JSON.parse(readFileSync(path.join(REPO, "games", "moon-patrol", "manifest.json"), "utf8")) as Record<string, unknown>;
  assert.equal(row!.manifestRef, refOf(manifest), "the winner row's manifestRef matches the Manifest's canonical-JSON hash (content-addressed, checkout-EOL immune — AD-9)");
  const assetPath = path.resolve(REPO, "games/moon-patrol/assets/attract-sound.json");
  assert.ok(existsSync(assetPath), "the conventional asset path exists");
  const authored = JSON.parse(readFileSync(assetPath, "utf8")) as { sampleRate: number; loopSeconds: number; wave: string; gain: number; notes: Array<Record<string, number>> };
  execFileSync(process.execPath, [GENERATOR], { cwd: REPO, encoding: "utf8" }); // byte-identical regeneration (the existing pin proves it)
  const text = readFileSync(path.join(REPO, "generated", "game-registry.ts"), "utf8");
  // Story 3.9 re-anchor: the census embeds TWO recipes now (galaga's entry
  // line sorts FIRST in gameId order), so the bare first-match regex captured
  // GALAGA's recipe and deep-equalled it against moon-patrol's asset. This
  // pin is moon-patrol-specific — the asset it walks above is moon-patrol's
  // — so it anchors on the entry line, never on line order.
  const embed = text.match(/\{ id: "moon-patrol",[^\n]*?attractSound: (\{.*?\}) },/);
  assert.ok(embed, "the committed module embeds moon-patrol's attractSound (mutation: rename games/moon-patrol/assets/attract-sound.json AND regenerate - the embed vanishes, every other test stays green, red lands here)");
  assert.deepEqual(
    JSON.parse(embed[1]!),
    {
      sampleRate: authored.sampleRate,
      loopSeconds: authored.loopSeconds,
      wave: authored.wave,
      gain: authored.gain,
      notes: authored.notes.map((n) => ({ start: n.start, end: n.end, freq: n.freq, amp: n.amp })),
    },
    "the embedded recipe equals the authored asset: no drift between the bundle and the game's own data",
  );
});

test("the repo's own ledger regenerates the committed registry byte-identically", () => {
  const committedPath = path.join(REPO, "generated", "game-registry.ts");
  const before = readFileSync(committedPath, "utf8");
  const out = execFileSync(process.execPath, [GENERATOR], { cwd: REPO, encoding: "utf8" });
  assert.ok(out.includes("gen-registry:"));
  let after: string;
  try {
    after = readFileSync(committedPath, "utf8");
  } catch {
    writeFileSync(committedPath, before);
    assert.fail("generated/game-registry.ts missing after regeneration");
    return;
  }
  if (after !== before) {
    writeFileSync(committedPath, before); // leave the tree as found; the pin still fails
    assert.fail("registry regeneration is not byte-identical to the committed module (mutation: change ANY byte of the emission template — header comment, key order, indentation — and the committed module stops round-tripping; the loop-command drift gate reddens on the same edit, red here)");
  }
});

// ===========================================================================
// Story 3.11 (AD-26/AD-18/AD-21): the identity leg — BUNDLE_REF. The
// recorder stamps every recording with this const, so the generator owns
// the ONE computation: deterministic + timestamp-free (byte-identical
// re-emit), content-addressed (one char in games/** moves it), checkout-
// blind (CRLF == LF), self-excluded (a file cannot carry its own hash),
// and test-blind (*.test.* are not bundle inputs — AC3's census legs ride
// the same rule the identity walk uses). The repo leg recomputes the value
// INDEPENDENTLY (a second, test-side walker) — a generator bug that hashed
// the wrong set would still pass self-consistency, never this cross-check.
// ===========================================================================

function refOfIdentity(text: string): string {
  const m = text.match(/export const BUNDLE_REF = "([0-9a-f]{64})";/);
  assert.ok(m, "the identity file exports one 64-hex BUNDLE_REF const");
  return m[1]!;
}

function identityPathOf(dir: string): string {
  return path.join(dir, "generated", "build-identity.ts");
}

test("3.11 identity leg is deterministic + idempotent: two runs emit byte-identical build-identity.ts (the drift-gate posture, timestamp-free)", () => {
  const dir = fixtureRoot();
  plantGame(dir, "alpha");
  plantLedger(dir, [{ gameId: "alpha", revision: 1 }]);
  runGenerator(dir);
  const first = readFileSync(identityPathOf(dir), "utf8");
  runGenerator(dir);
  const second = readFileSync(identityPathOf(dir), "utf8");
  assert.equal(second, first, "byte-identical re-emit — the identity leg follows the registry's own determinism law");
  assert.match(first, /gen-registry|GENERATED/);
});

test("3.11 identity is content-addressed: one character in games/** moves BUNDLE_REF (and one char in core/** would too — the shipped bundle's bytes are what the address binds)", () => {
  const dir = fixtureRoot();
  plantGame(dir, "alpha");
  plantLedger(dir, [{ gameId: "alpha", revision: 1 }]);
  runGenerator(dir);
  const before = refOfIdentity(readFileSync(identityPathOf(dir), "utf8"));
  const sim = path.join(dir, "games", "alpha", "sim", "index.js");
  const simBytes = readFileSync(sim, "utf8");
  writeFileSync(sim, simBytes.replace("tick() {}", "tick() { /* one byte of drift */ }"));
  runGenerator(dir);
  const after = refOfIdentity(readFileSync(identityPathOf(dir), "utf8"));
  assert.notEqual(after, before, "a one-char change inside a bundle input re-addresses the whole bundle (a replay that names the old BUNDLE_REF cannot claim this code)");
});

test("3.11 identity is checkout-blind: CRLF vs LF in an input file yields the SAME BUNDLE_REF (the address binds logical content, not autocrlf checkout bytes)", () => {
  const dir = fixtureRoot();
  plantGame(dir, "alpha");
  plantLedger(dir, [{ gameId: "alpha", revision: 1 }]);
  runGenerator(dir);
  const before = refOfIdentity(readFileSync(identityPathOf(dir), "utf8"));
  const sim = path.join(dir, "games", "alpha", "sim", "index.js");
  const lf = readFileSync(sim, "utf8");
  writeFileSync(sim, lf.replaceAll("\n", "\r\n")); // force CRLF
  runGenerator(dir);
  assert.equal(refOfIdentity(readFileSync(identityPathOf(dir), "utf8")), before, "CRLF-forced checkout addresses identically (the repo runs autocrlf=true)");
});

test("3.11 identity excludes itself: garbage in generated/build-identity.ts regenerates to the SAME BUNDLE_REF (a file cannot carry its own hash)", () => {
  const dir = fixtureRoot();
  plantGame(dir, "alpha");
  plantLedger(dir, [{ gameId: "alpha", revision: 1 }]);
  runGenerator(dir);
  const before = refOfIdentity(readFileSync(identityPathOf(dir), "utf8"));
  writeFileSync(identityPathOf(dir), "export const BUNDLE_REF = \"deadbeef\";\n// hand-planted garbage\n");
  runGenerator(dir);
  assert.equal(refOfIdentity(readFileSync(identityPathOf(dir), "utf8")), before, "self-exclusion: the emitted value never depends on the previous emission of its own file");
});

test("3.11 identity is test-blind: a planted *.test.* file inside games/** is NOT an input (the AC3 census rule, shared)", () => {
  const dir = fixtureRoot();
  plantGame(dir, "alpha");
  plantLedger(dir, [{ gameId: "alpha", revision: 1 }]);
  runGenerator(dir);
  const before = refOfIdentity(readFileSync(identityPathOf(dir), "utf8"));
  writeFileSync(path.join(dir, "games", "alpha", "sim", "index.test.js"), "// planted test bytes\nexport {};\n");
  runGenerator(dir);
  assert.equal(refOfIdentity(readFileSync(identityPathOf(dir), "utf8")), before, "test bytes never enter the bundle address (the shipped code ships without them)");
});

// ===========================================================================
// Story 3.9 (DW-83's pre-registration tier): the --candidate leg. The append
// ladder runs gen-registry with `--candidate <gameId>` — the virtual row
// hashed off the CURRENT on-disk Manifest, spliced before the winner scan
// (tools/candidate-row.mjs; the ci/layout-lint candidate posture
// generalized) — so the not-yet-registered game's entry EXISTS for the
// character/placement/L1 legs to gate on THIS push. These pins hold the
// tier: the candidate entry lands with the on-disk Manifest's bytes; the
// committed path stays additively byte-identical (witness 7: teach the
// winner scan to treat the candidate as always-present and the committed-
// path equality reddens HERE, in the same edit that reddens the pre-append
// `npm run registry && git diff --exit-code -- generated/` witness);
// refurbish REPLACES the entry, never double-adds; and the bootstrap /
// op-history / unreadable-Manifest postures cite the candidate law.
// ===========================================================================

interface RawRun {
  status: number | null;
  stdout: string;
  stderr: string;
}
function runRawGen(args: string[]): RawRun {
  try {
    const stdout = execFileSync(process.execPath, [GENERATOR, ...args], { encoding: "utf8" });
    return { status: 0, stdout, stderr: "" };
  } catch (err) {
    const e = err as { status?: number; stdout?: string; stderr?: string };
    return { status: e.status ?? null, stdout: e.stdout ?? "", stderr: e.stderr ?? "" };
  }
}
function runCandidateGen(cwd: string, id: string, extraArgs: string[] = []): RawRun {
  return runRawGen(["--root", cwd, "--candidate", id, ...extraArgs, "--out", "out/game-registry.ts"]);
}

test("candidate registered: the not-yet-registered game gets its entry INSIDE the pre-append census (from the CURRENT on-disk Manifest), while the committed path excludes it AND emits byte-identically to a candidate-free tree (mutation: treat the candidate as always present in the committed winner scan — this committed-path equality reddens and the pre-append drift witness reddens with it; or drop the splice and the l1-gate leg inside the append dies 'has no entry' — the DW-83-inversion leg in ledger-append.test.ts names that posture too)", () => {
  const dir = fixtureRoot();
  plantGame(dir, "alpha");
  plantLedger(dir, [{ gameId: "alpha", revision: 1 }]);
  plantGame(dir, "beta-candidate", { manifest: { id: "beta-candidate", seed: 4242, controls: { vocab: 1, axes: ["move"], buttons: ["fire"], aim: [] } } });
  runGenerator(dir);
  const committed = readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8");
  assert.ok(!committed.includes("beta-candidate"), "no row and no --candidate: a folder on disk is not a registration (the committed posture stays ledger-driven, AD-9)");

  const res = runCandidateGen(dir, "beta-candidate");
  assert.equal(res.status, 0, `the candidate run must green:\n${res.stderr}`);
  const withCand = readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8");
  assert.ok(withCand.includes('import { createSim as gBetaCandidate } from "../games/beta-candidate/sim/index.js";'), "the candidate's sim import lands beside the committed winner's");
  assert.ok(
    withCand.includes('{ id: "beta-candidate", seed: 4242, createSim: gBetaCandidate, controls: {"vocab":1,"axes":["move"],"buttons":["fire"],"aim":[]} },'),
    "the candidate entry carries the CURRENT on-disk Manifest's seed/controls (the row the append will land hashes the same bytes — AD-9 sole seed source)",
  );
  assert.ok(withCand.includes('{ id: "alpha", seed: 7, createSim: gAlpha, controls: {"vocab":1,"axes":["move"],"buttons":["fire"],"aim":[]} },'), "the committed winner rides unchanged");

  // Additivity witness: the committed-path emission over a tree that HAS the
  // unregistered candidate dir equals the emission over a tree without it —
  // the candidate tier never leaks into the committed scan.
  const dir2 = fixtureRoot();
  plantGame(dir2, "alpha");
  plantLedger(dir2, [{ gameId: "alpha", revision: 1 }]);
  runGenerator(dir2);
  assert.equal(
    readFileSync(path.join(dir2, "out", "game-registry.ts"), "utf8"),
    committed,
    "committed-path bytes do not move when an unregistered game sits on disk (additivity — the pre-append `git diff --exit-code -- generated/` witness stands on exactly this equality)",
  );
});

test("candidate refurbished REPLACES the standing entry — never a double entry — and the entry carries the in-flight (edited) Manifest while the committed path reddens on the drift (the validator's refurbish exemption rides the candidate call)", () => {
  const dir = fixtureRoot();
  const rev1 = { id: "alpha", seed: 7, controls: { vocab: 1, axes: ["move"], buttons: ["fire"], aim: [] } };
  plantGame(dir, "alpha", { manifest: rev1 });
  plantLedger(dir, [{ gameId: "alpha", revision: 1 }]); // ref defaults to rev1's hash
  // The refurbish's authoring edit lands FIRST (the 3.8 flow): on-disk bytes
  // drift ahead of the committed row.
  const rev2 = { id: "alpha", seed: 4242, controls: { vocab: 1, axes: ["move"], buttons: ["jump", "fire"], aim: [] } };
  writeFileSync(path.join(dir, "games", "alpha", "manifest.json"), JSON.stringify(rev2, null, 2));
  expectFailure(dir, "manifestRef does not match", "committed path: the in-flight edit IS drift until the row lands — strict, as always");

  const res = runCandidateGen(dir, "alpha", ["--op", "refurbished"]);
  assert.equal(res.status, 0, `the refurbish candidate must green on the validator's exemption:\n${res.stderr}`);
  const text = readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8");
  assert.equal((text.match(/\{ id: "alpha"/g) ?? []).length, 1, "ONE entry — the candidate REPLACES the standing winner (mutation: append the candidate instead of merging, and the registry declares alpha twice — createGameInstance gets two entries for one id, red here)");
  assert.ok(
    text.includes('{ id: "alpha", seed: 4242, createSim: gAlpha, controls: {"vocab":1,"axes":["move"],"buttons":["jump","fire"],"aim":[]} },'),
    "the single entry carries the IN-FLIGHT rev2 Manifest — the bytes the row about to land will hash (AD-9 highest wins)",
  );
});

test("candidate CLI postures: bootstrap (no ledger file) emits from the virtual row alone; a non-registered op on a bootstrap id refuses with the DW-86 tie (the op-history tie generalized); an unreadable candidate Manifest cites the candidate law pre-emission; --op without a candidate game is never guessed", () => {
  // Bootstrap: no arcade-ledger.json at all — the validator has nothing to
  // validate (the layout-lint bootstrap posture), the candidate IS the census.
  const dir = fixtureRoot();
  plantGame(dir, "alpha", { manifest: { id: "alpha", seed: 4242 } });
  const boot = runCandidateGen(dir, "alpha");
  assert.equal(boot.status, 0, `the bootstrap candidate must green:\n${boot.stderr}`);
  const bootText = readFileSync(path.join(dir, "out", "game-registry.ts"), "utf8");
  assert.ok(bootText.includes('{ id: "alpha", seed: 4242, createSim: gAlpha },'), "no history + candidate: the virtual row alone is the winner scan (validator skipped, never vacuous — the row exists)");

  const bootRefurb = runCandidateGen(dir, "alpha", ["--op", "refurbished"]);
  assert.equal(bootRefurb.status, 1, "a bootstrap tree has no slot to refurbish");
  assert.match(bootRefurb.stderr, /no committed history exists at all/, "the DW-86 op-history tie generalized to the candidate tier:\n" + bootRefurb.stderr);

  // Unreadable candidate Manifest: the row's manifestRef is the hash of the
  // CURRENT on-disk Manifest — no bytes, no guess.
  const dir2 = fixtureRoot();
  plantGame(dir2, "alpha");
  plantLedger(dir2, [{ gameId: "alpha", revision: 1 }]);
  const ghost = runCandidateGen(dir2, "ghost");
  assert.equal(ghost.status, 1, "a candidate without an on-disk Manifest dies");
  assert.match(ghost.stderr, /candidate row \(ghost\): games\/ghost\/manifest\.json unreadable/, "the citation names the candidate law (tools/candidate-row.mjs):\n" + ghost.stderr);
  assert.ok(!existsSync(path.join(dir2, "out", "game-registry.ts")), "pre-emission death — nothing written");

  // Usage: --op is only read WITH --candidate, and only the canonical ops.
  const badOp = runCandidateGen(dir2, "alpha", ["--op", "squashed"]);
  assert.equal(badOp.status, 2, "--op outside registered|refurbished|removed is a usage error, never a verdict");
  assert.match(badOp.stderr, /--op must be one of: registered, refurbished, removed/);
  const dangling = runRawGen(["--root", dir2, "--candidate"]);
  assert.equal(dangling.status, 2, "--candidate without a value exits 2");
  assert.match(dangling.stderr, /--candidate requires a value/);

  // The named "--op without a candidate game is never guessed" posture,
  // executed (review): a candidate-less run reads the committed history and
  // the --op value simply has no candidate to ride — the run is the plain
  // regen, never a refurbished-candidate guess (mutation: splice an
  // implicit-candidate read into the op path and this regen reddens or
  // shifts its census, red here).
  const opNoCand = runRawGen(["--root", dir2, "--op", "refurbished"]);
  assert.equal(opNoCand.status, 0, `--op WITHOUT --candidate runs the committed regen, never a guess:\n${opNoCand.stderr}`);
});

test("3.11 repo identity leg: `node tools/gen-registry.mjs` re-emits the committed build-identity.ts byte-identical, AND an independent test-side walker recomputes the same BUNDLE_REF over the real tree (the cross-check a self-consistent generator bug cannot pass)", () => {
  const committed = readFileSync(path.join(REPO, "generated", "build-identity.ts"), "utf8");
  const emitted = refOfIdentity(committed);
  execFileSync(process.execPath, [GENERATOR], { cwd: REPO, encoding: "utf8" });
  assert.equal(readFileSync(path.join(REPO, "generated", "build-identity.ts"), "utf8"), committed, "the committed identity file is exactly what the generator emits (the drift leg: git diff --exit-code -- generated/)");
  // The independent walker (written from the doc block, not the generator):
  const walk = (abs: string, relDir: string, found: string[]): string[] => {
    for (const item of readdirSync(abs, { withFileTypes: true })) {
      const rel = relDir === "" ? item.name : `${relDir}/${item.name}`;
      if (item.isDirectory()) walk(path.join(abs, item.name), rel, found);
      else if (item.isFile()) found.push(rel);
    }
    return found;
  };
  const walked: string[] = [];
  for (const root of ["core", "games", "generated"]) {
    if (existsSync(path.join(REPO, root))) walk(path.join(REPO, root), root, walked);
  }
  const inputs = walked
    .filter((rel) => !/\.test\.[^/]*$/.test(rel.slice(rel.lastIndexOf("/") + 1)))
    .filter((rel) => rel !== "generated/build-identity.ts")
    .sort();
  assert.ok(inputs.length >= 40, `the real bundle spans the whole shipped tree (${String(inputs.length)} input files: core/** + games/** + generated/**)`);
  const hash = createHash("sha256");
  for (const rel of inputs) {
    const fileHash = createHash("sha256")
      .update(readFileSync(path.join(REPO, ...rel.split("/")), "utf8").replaceAll("\r\n", "\n").replaceAll("\r", "\n"), "utf8")
      .digest("hex");
    hash.update(`${rel}\n${fileHash}\n`, "utf8");
  }
  assert.equal(hash.digest("hex"), emitted, "BUNDLE_REF recomputes independently over the real tree — the recorder's stamp and the bundle agree by construction, not by trust");
});
