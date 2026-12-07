// Story 3.10 refurbish-continuity QA (spec I/O row: "tools/refurbish-
// continuity-qa.test.ts (new) — fixture tree mirroring the real history:
// registered moon-patrol row + planted PBs (un-stamped + hib-stamped) ->
// --op refurbished over the rewritten fixture -> row appended, replay kept
// at the same slotId, planted PBs live with NO legacy flag, regen trio
// clean, fixture core/**+ci/** hash-walk byte-identical (3.8 witness-7
// pattern); plus the id-renamed refusal leg").
// Mutation witnesses this file carries:
// - witness 1 (AC1): "fixture candidate with renamed manifest id -> refusal
//   leg: exit 1, ledger bytes unchanged (removing the standing precheck
//   reddens it — 3.8's law, this story's first ride)";
// - witness 4's fixture side (AC4): "flip the new manifest
//   scoreHigherIsBetter -> false -> the continuity leg's 'planted PB still
//   live, no legacy' assertion RED" — higherIsBetterFor reads the ON-DISK
//   fixture Manifest, so a direction flip reddens the leg here;
// - witness 7's fixture side (AC7): the core/**+ci/** hash-walk proves the
//   op tier itself never touched Core around the refurbish append.
// The fixture follows tools/lifecycle-e2e.test.ts's pattern (spec line 61):
// mkdtemp roots, the REPO's real ci/ gate legs executed against --root
// (never mocks), planted budgets/census, and ABSOLUTE --out probe regens.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync, rmSync } from "node:fs";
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

// Fixture hygiene (lifecycle-e2e's law): temp trees removed at process exit.
const fixtureRoots: string[] = [];
process.on("exit", () => {
  for (const d of fixtureRoots) rmSync(d, { recursive: true, force: true, maxRetries: 3 });
});

// The provisional (pre-reimplementation) fixture sim — the posture the real
// Story 1.5 wrap left the game in: green, busy, ends on a roundBreak.
function provisionalSimSource(): string {
  return (
    "// refurbish-continuity fixture sim, provisional posture (green: roundBreak at t=6)\n" +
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

// The rewritten (reimplemented) fixture sim: new authoring, same contract —
// it still ends on a roundBreak so the planted L1 budget stays honest.
function rewrittenSimSource(): string {
  return (
    "// refurbish-continuity fixture sim, reimplemented posture (rewritten body, same law: roundBreak at t=6)\n" +
    "export function createSim(ctx) {\n" +
    "  const state = ctx.gated({ t: 0, attractT: 0, roll: 0 });\n" +
    "  const steps = {\n" +
    "    attract() {\n" +
    "      state.attractT += 1;\n" +
    "    },\n" +
    "    play() {\n" +
    "      state.t += 1;\n" +
    "      state.roll = ctx.rng.uniform();\n" +
    "    },\n" +
    "  };\n" +
    '  let mode = "attract";\n' +
    "  let out = [];\n" +
    "  return {\n" +
    "    tick() {\n" +
    '      if (mode === "attract") { steps.attract(); return; }\n' +
    "      steps.play();\n" +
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

function manifestDoc(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "moon-patrol",
    title: "Moon Patrol",
    originalYear: 1982,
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

// The fixture tree mirrors the real history: moon-patrol stands registered
// at B0 with the provisional wrap on disk; the census matches that posture
// so the character leg and l1-gate stay green at every append; the budgets
// are planted (spec line 61's pattern).
function fixtureRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), "refurbish-continuity-"));
  fixtureRoots.push(root);
  writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: "refurbish-continuity-fixture", private: true, type: "module" }));
  mkdirSync(path.join(root, "core", "room"), { recursive: true });
  mkdirSync(path.join(root, "core", "input"), { recursive: true });
  writeFileSync(path.join(root, "core", "fixture-core.ts"), "export const CORE_MARKER = 1;\n");
  writeFileSync(path.join(root, "core", "room", "signage.ts"), 'export const signSurfaces = [{ id: "fixture-flyer", kind: "room-sign", text: "MOVE: W A S D" }];\n');
  // Story 3.9: the append ladder now carries the generator legs (DW-83's
  // pre-registration tier) — they rewrite the planted generated/game-
  // placements.ts mid-run, and that regenerated module value-imports these
  // two leaves; the character leg imports THAT module (the pre-3.9 stub
  // census had no imports, so the ladder never needed these). Same leaf
  // stubs as the lifecycle-e2e fixture; DW-93's byte-restore returns the
  // planted census when the ladder exits.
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
      '  "moon-patrol": { axes: { move: { minus: ["ArrowLeft"], plus: ["ArrowRight"] } }, buttons: { fire: ["KeyZ"] } }' +
      "};\n",
  );
  mkdirSync(path.join(root, "games", "moon-patrol", "sim"), { recursive: true });
  writeFileSync(path.join(root, "games", "moon-patrol", "sim", "index.js"), provisionalSimSource());
  writeFileSync(path.join(root, "games", "moon-patrol", "manifest.json"), JSON.stringify(manifestDoc(), null, 2));
  mkdirSync(path.join(root, "games", "moon-patrol", "assets"), { recursive: true });
  writeFileSync(path.join(root, "games", "moon-patrol", "assets", "rules.txt"), "Burn the loops.\n");
  writeFileSync(path.join(root, "arcade-ledger.json"), "[]\n");
  mkdirSync(path.join(root, "generated"), { recursive: true });
  writeFileSync(
    path.join(root, "generated", "game-registry.ts"),
    'import { createSim as moonPatrol } from "../games/moon-patrol/sim/index.js";\n' +
      'export const gameRegistry = [{ id: "moon-patrol", seed: 4242, scoreHigherIsBetter: true, createSim: moonPatrol }];\n',
  );
  writeFileSync(
    path.join(root, "generated", "game-placements.ts"),
    'export const gamePlacements = [' +
      '{ volumeId: "cabinet-B0", slotId: "B0", title: "Moon Patrol", screenZones: { attract: "Moon Patrol", next: "NEXT", score: [] }, gameId: "moon-patrol", busy: true, cabinetType: "stand-up" }' +
      "];\n",
  );
  writeFileSync(
    path.join(root, "generated", "game-card-content.ts"),
    'export const gameCardContent = [' +
      '{ gameId: "moon-patrol", kind: "instruction-card", heading: "MOON PATROL", rulesLines: ["Burn the loops."], controlsLines: ["move: LEFT ARROW / RIGHT ARROW", "fire: Z"], attribution: "fixture" }' +
      "];\n",
  );
  mkdirSync(path.join(root, "ci"), { recursive: true });
  writeFileSync(
    path.join(root, "ci", "l1-budgets.json"),
    JSON.stringify({
      defaultAutoplayCap: 1000,
      games: {
        "moon-patrol": { autoplayCap: 50, measuredEndTick: 5, measuredOn: "node" },
      },
    }, null, 2),
  );
  return root;
}

// The witness-7 fixture leg: the hash-walk scoped to the fixture's core/**
// and ci/** subtrees — the AC7 zero-Core claim at the op tier, scoped
// exactly as the spec names it.
function walkScoped(root: string, subs: string[]): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (dir: string, relDir: string): void => {
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, ent.name);
      const rel = relDir === "" ? ent.name : `${relDir}/${ent.name}`;
      if (ent.isDirectory()) walk(abs, rel);
      else out.set(rel, createHash("sha256").update(readFileSync(abs)).digest("hex"));
    }
  };
  for (const s of subs) walk(path.join(root, s), s);
  return out;
}
function diffHashes(before: Map<string, string>, after: Map<string, string>): string[] {
  const changed: string[] = [];
  for (const [rel, hash] of after) if (before.get(rel) !== hash) changed.push(rel);
  for (const rel of before.keys()) if (!after.has(rel)) changed.push(rel + " (deleted)");
  return changed.sort();
}

function readRows(root: string): Array<Record<string, unknown>> {
  return JSON.parse(readFileSync(path.join(root, "arcade-ledger.json"), "utf8"));
}

// Probe regen: the trio into <root>/probe/ with ABSOLUTE --out (the gen
// scripts resolve --out against the PROCESS cwd, not --root — lifecycle-
// e2e's law; a relative path would plant bytes in the real repo).
function regenProbe(root: string): void {
  const probe = path.join(root, "probe");
  let r = runScript(GEN_REGISTRY, ["--cwd", root, "--out", path.join(probe, "game-registry.ts")]);
  assert.equal(r.status, 0, `gen-registry probe regen:\n${r.stderr}`);
  r = runScript(GEN_PLACEMENTS, ["--root", root, "--out", path.join(probe, "game-placements.ts")]);
  assert.equal(r.status, 0, `gen-placements probe regen:\n${r.stderr}`);
  r = runScript(GEN_CARDS, ["--root", root, "--out", path.join(probe, "game-card-content.ts")]);
  assert.equal(r.status, 0, `gen-cards probe regen:\n${r.stderr}`);
}

test("refurbish continuity e2e: registered moon-patrol + rewritten fixture -> --op refurbished appends the row, replay keeps B0 at the same slotId, planted PBs (un-stamped + hib-stamped) stay live with no legacy flag, regen trio clean, core/**+ci/** hash-walk byte-identical, renamed-id candidate refuses before the ladder", () => {
  const root = fixtureRoot();
  const manifestPath = path.join(root, "games", "moon-patrol", "manifest.json");

  // --- the standing history: moon-patrol registered (provisional wrap) ---
  const first = runAppend(root, "moon-patrol");
  assert.equal(first.status, 0, `the provisional posture registers through the full ladder:\n${first.stderr}`);
  assert.match(first.stdout, /layout-lint: moon-patrol PLACES at B0/, "the standing row holds slot B0:\n" + first.stdout);
  assert.deepEqual(readRows(root), [
    { gameId: "moon-patrol", seq: 1, revision: 1, manifestRef: refOf(manifestDoc()), op: "registered" },
  ]);

  // --- planted Personal Bests on the device slice (I/O row: the pre-
  // reimplementation bests, both shapes): visitor A earned under the M0
  // era (UN-STAMPED bytes, no hib field), visitor B under CAP-11 (hib
  // stamped true) ---------------------------------------------------------
  // One device slice PER visitor (the identity law: a service reads the
  // stored 'arcade.visitor' first, so two visitors need two ports).
  const memA = new Map<string, string>();
  const memB = new Map<string, string>();
  const slice = (mem: Map<string, string>): StoragePort => ({
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => void mem.set(k, v),
  });
  const uidUnstamped = "11111111-2222-4333-8444-555555555555";
  const uidStamped = "66666666-7777-4888-8999-000000000000";
  const keyUnstamped = `${PB_KEY_PREFIX}${uidUnstamped}.moon-patrol`;
  const keyStamped = `${PB_KEY_PREFIX}${uidStamped}.moon-patrol`;
  const bytesUnstamped = JSON.stringify({ initials: "XYZ", score: 1200 });
  const bytesStamped = JSON.stringify({ initials: "ABC", score: 48100, hib: true });
  memA.set(keyUnstamped, bytesUnstamped);
  memB.set(keyStamped, bytesStamped);
  const directionFromDisk = (gameId: string) =>
    (JSON.parse(readFileSync(manifestPath, "utf8")) as { scoreHigherIsBetter: boolean }).scoreHigherIsBetter;
  const boot1 = createStorageService({ storage: slice(memA), uuidFn: () => uidUnstamped, higherIsBetterFor: directionFromDisk });
  assert.deepEqual([...boot1.rowsFor("moon-patrol")], ["XYZ 1200"], "the un-stamped pre-refurbishment best is live under the higher-wins law before the rewrite");

  // --- the reimplementation lands on disk FIRST (the rewritten authoring:
  // new sim body, new rules, new attribution/buildRef — the DIRECTION
  // stays higher-wins; refurbishing never re-keys or re-wins anything) ---
  writeFileSync(path.join(root, "games", "moon-patrol", "sim", "index.js"), rewrittenSimSource());
  writeFileSync(path.join(root, "games", "moon-patrol", "assets", "rules.txt"), "Watch the craters. Refuel often. Clear the course.\n");
  const rev2Doc = manifestDoc({ busy: 0.6, attribution: "fixture rev 2", buildRef: "00112233445566778899aabbccddeeff00112233" });
  writeFileSync(manifestPath, JSON.stringify(rev2Doc, null, 2));

  // --- the refurbish rides the ONE writer: full ladder, row appended ----
  const coreCiBefore = walkScoped(root, ["core", "ci"]);
  const res = runAppend(root, "moon-patrol", ["--op", "refurbished"]);
  const coreCiAfter = walkScoped(root, ["core", "ci"]);
  assert.equal(res.status, 0, `the refurbish greens the FULL ladder (the new build enters; refurbishing exempts NO gate leg):\n${res.stderr}`);
  assert.ok(res.stdout.includes("l1-gate"), "the refurbish runs the whole ladder:\n" + res.stdout);
  assert.match(res.stdout, /moon-patrol rev 2 refurbished \(arcade-ledger\.json seq 2\) — gate ladder GREEN/, `the success line names the op:\n${res.stdout}`);
  assert.match(res.stdout, /PLACES at B0[^\n]*keeps its slot/, "the placement leg shows the standing id HOLDING its slot at the SAME slotId — the row claims nothing (DW-86's other half, AD-10):\n" + res.stdout);
  assert.deepEqual(readRows(root)[1], { gameId: "moon-patrol", seq: 2, revision: 2, manifestRef: refOf(rev2Doc), op: "refurbished" }, "the row carries the NEW Manifest hash and the refurbished op");

  // witness 7's fixture leg (AC7): the append touched NOTHING under the
  // fixture's core/** or ci/** — the op tier is Manifest/directory-level.
  assert.deepEqual(diffHashes(coreCiBefore, coreCiAfter), [], "the refurbish append never touched the fixture's core/** or ci/** (the 3.8 witness-7 pattern, scoped as the spec names it)");

  // --- witness 4's fixture leg (AC4): the planted PBs survive the
  // refurbishment — still live, NO legacy flag, bytes untouched. Mutation
  // (witness 4): flip the on-disk rev-2 Manifest's scoreHigherIsBetter to
  // false and BOTH legs below redden (the un-stamped record self-
  // describes higher-wins, the stamped one says higher-wins; both turn
  // legacy under a flipped direction) ------------------------------------
  const bootA = createStorageService({ storage: slice(memA), uuidFn: () => uidUnstamped, higherIsBetterFor: directionFromDisk });
  const bootB = createStorageService({ storage: slice(memB), uuidFn: () => uidStamped, higherIsBetterFor: directionFromDisk });
  assert.deepEqual([...bootA.rowsFor("moon-patrol")], ["XYZ 1200"], "the UN-STAMPED pre-reimplementation best is still live after the refurbish (no legacy marking)");
  assert.deepEqual([...bootB.rowsFor("moon-patrol")], ["ABC 48100"], "the hib-STAMPED pre-reimplementation best is still live after the refurbish (no legacy marking)");
  assert.equal(bootA.state().personalBests["moon-patrol"]?.legacy, false, "the un-stamped best is NOT marked legacy under the kept direction");
  assert.equal(bootB.state().personalBests["moon-patrol"]?.legacy, false, "the stamped best is NOT marked legacy under the kept direction");
  assert.equal(memA.get(keyUnstamped), bytesUnstamped, "the refurbish never rewrote the un-stamped device bytes");
  assert.equal(memB.get(keyStamped), bytesStamped, "the refurbish never rewrote the stamped device bytes");

  // --- regen trio clean: the registry/placement/card carry the REWRITTEN
  // winner, and the placement's replay shows the refurbish row KEEPING B0 -
  regenProbe(root);
  const probe = path.join(root, "probe");
  const regText = readFileSync(path.join(probe, "game-registry.ts"), "utf8");
  const placeText = readFileSync(path.join(probe, "game-placements.ts"), "utf8");
  const cardText = readFileSync(path.join(probe, "game-card-content.ts"), "utf8");
  assert.ok(regText.includes('id: "moon-patrol"'), "the rewritten winner stays in the registry");
  assert.ok(regText.includes("scoreHigherIsBetter: true"), "the direction law survived the refurbishment in the regen bytes");
  assert.match(placeText, /row 2: moon-patrol rev 2 refurbished ref [0-9a-f]{64} -> \(no claim: id already standing\)/, "the replay provenance states the KEEP at the refurbish row — same slotId, no re-claim (the emitted bytes witness the history):\n" + placeText);
  assert.match(placeText, /slotId: "B0", title: "MOON PATROL"/, "the placement regen shows moon-patrol STILL at B0");
  assert.ok(cardText.includes("fixture rev 2"), "the card carries the rewritten attribution");
  assert.ok(cardText.includes("Watch the craters."), "the card carries the rewritten rules line");

  // The two-row history validates green (validator leg; the live-winner
  // re-hash matches the rewritten on-disk Manifest).
  const validate = runScript(VALIDATE, ["--root", root]);
  assert.equal(validate.status, 0, `the registered+refurbished history validates green:\n${validate.stderr}`);

  // --- witness 1 (AC1): the id-renamed refusal leg — a candidate that
  // RENAMED its Manifest id has no standing row under the new id, so the
  // refurbish refuses BEFORE the gate ladder (the standing precheck,
  // ledger-append.mjs :69-99 — DW-86), exit 1, ledger bytes unchanged.
  // Mutation: remove the standing precheck and this leg reddens (3.8's
  // law, this story's first ride). -----------------------------------------
  const renamedDoc = manifestDoc({ attribution: "fixture rev 2", id: "moon-patrol-classic" });
  writeFileSync(manifestPath, JSON.stringify(renamedDoc, null, 2));
  const ledgerBytes = readFileSync(path.join(root, "arcade-ledger.json"), "utf8");
  const refusal = runAppend(root, "moon-patrol-classic", ["--op", "refurbished"]);
  assert.equal(refusal.status, 1, "the renamed-id refurbish exits 1");
  assert.match(refusal.stderr, /refuses before the gate ladder/, "the refusal cites the standing precheck (op-history tie, DW-86):\n" + refusal.stderr);
  assert.ok(!refusal.stdout.includes("manifest-lint") && !refusal.stdout.includes("l1-gate"), "the refusal lands BEFORE the ladder — no gate leg ran:\n" + refusal.stdout);
  assert.equal(readFileSync(path.join(root, "arcade-ledger.json"), "utf8"), ledgerBytes, "the ledger bytes are UNCHANGED across the refusal (refuse, not replace — AD-9/AD-10)");
});
