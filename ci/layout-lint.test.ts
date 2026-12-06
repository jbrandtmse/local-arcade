// Story 3.4 pins for ci/layout-lint.mjs - the L0 placement leg's own
// postures (the matrix's candidate-check row): bootstrap green with no
// ledger, green replay of a valid committed history, candidate refusal
// relaying the refusal vocabulary at exit 1, a committed history that
// refuses RED on its own without any candidate (the build chain's FR-17
// gate — the branch the tamper leg never reaches), the candidate shape
// law (kebab-case id, shared Manifest-view law), a red (tampered) ledger
// at exit 1, the anti-vacuous-green root guard, and the usage exits. The
// append tool exercises the same legs end-to-end (tools/ledger-append.test.ts);
// this suite pins the tool itself, so a ladder rewiring can't silently drop
// the placement law.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { spawnGate as spawnGateRetry } from "../tools/spawn-retry.ts";

const LINT = path.resolve(import.meta.dirname, "layout-lint.mjs");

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

const fixtureRoots: string[] = [];
function fixtureRoot(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "layout-lint-"));
  writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "layout-lint-fixture", private: true, type: "module" }));
  fixtureRoots.push(dir);
  return dir;
}
process.on("exit", () => {
  for (const d of fixtureRoots) rmSync(d, { recursive: true, force: true, maxRetries: 3 });
});

function plantManifest(dir: string, id: string, opts: { busy?: number; cabinetType?: string; title?: string } = {}): Record<string, unknown> {
  const manifest = {
    id,
    seed: 7,
    title: opts.title ?? `Game ${id}`,
    busy: opts.busy ?? 0.5,
    cabinetType: opts.cabinetType ?? "stand-up",
    controls: { vocab: 1, axes: ["move"], buttons: ["fire"], aim: [] },
  };
  mkdirSync(path.join(dir, "games", id), { recursive: true });
  writeFileSync(path.join(dir, "games", id, "manifest.json"), JSON.stringify(manifest, null, 2));
  return manifest;
}

function plantLedger(dir: string, ids: string[]): void {
  const rows = ids.map((gameId, i) => ({
    gameId,
    seq: i + 1,
    revision: 1,
    manifestRef: refOf(JSON.parse(readFileSync(path.join(dir, "games", gameId, "manifest.json"), "utf8"))),
    op: "registered",
  }));
  writeFileSync(path.join(dir, "arcade-ledger.json"), JSON.stringify(rows, null, 2) + "\n");
}

interface LintRun {
  status: number | null;
  stdout: string;
  stderr: string;
}
// Windows spawn-load law lives in tools/spawn-retry.ts (one owner): crash
// codes (0xC0000000+) mean the leg never RAN and are retried; gate codes and
// signal kills surface into the assertions exactly — never a silent pass.
function spawnGate(args: readonly string[]): LintRun {
  return spawnGateRetry(LINT, args);
}
function runLint(root: string, args: readonly string[] = []): LintRun {
  return spawnGate(["--root", root, ...args]);
}

test("bootstrap: --game with NO ledger yet is GREEN - the candidate virtual-appends to empty history and the verdict names its slot (the 3.3 append bootstrap posture; mutation: require arcade-ledger.json in layout-lint and the first registration of a fresh repo can never pass the ladder, red here)", () => {
  const dir = fixtureRoot();
  plantManifest(dir, "mini");
  const res = runLint(dir, ["--game", "mini"]);
  assert.equal(res.status, 0, `no ledger + an authored game = empty history, green\n${res.stderr}`);
  assert.match(res.stdout, /mini PLACES at B0/, "the verdict names the slot the candidate would claim (mutation: print only a bare GREEN and the candidate-check row loses its witness, red here)");
  const noGame = runLint(dir);
  assert.equal(noGame.status, 0, "the same root replays empty history green without --game");
  assert.match(noGame.stdout, /no ledger yet — empty history/, "the bootstrap note is explicit on the plain replay (the 3.3 append-tool posture)");
});

test("a valid committed history replays lint-GREEN without --game, listing the placements in seq order (mutation: make layoutRoom re-place an already-standing id - the replay's slot list drifts and the census witnesses in the cabinets/gen-placements suites red together with this)", () => {
  const dir = fixtureRoot();
  plantManifest(dir, "one");
  plantManifest(dir, "two");
  plantLedger(dir, ["one", "two"]);
  const res = runLint(dir);
  assert.equal(res.status, 0, `two winners over 20 slots replay green\n${res.stderr}`);
  assert.match(res.stdout, /replays lint-GREEN — 2 placement\(s\): B0 one, B1 two/, "the leg replays the rows in seq order and shows the layout");
});

test("candidate refusal: a full 20-slot room refuses the --game candidate at exit 1 with the room-full vocabulary relayed verbatim (mutation: neuter the refusal branch - layoutRoom refuses but the leg exits GREEN, and the 21st machine reaches the ledger through the append ladder, red here)", () => {
  const dir = fixtureRoot();
  const filled: string[] = [];
  for (let i = 1; i <= 20; i++) {
    const id = `full-${String(i)}`;
    plantManifest(dir, id);
    filled.push(id);
  }
  plantLedger(dir, filled);
  plantManifest(dir, "mini");
  const res = runLint(dir, ["--game", "mini"]);
  assert.equal(res.status, 1, "the candidate cannot enter a full room");
  assert.match(res.stderr, /mini REFUSED — room full/, "the refusal vocabulary (mutation: relabel it aisle-lint and the append relay expectation splits from the tool's citation, red here)");
  assert.match(res.stderr, /all 20 Wall Slots claimed/, "the refusal detail names the exhausted pool");
});

test("a committed history that refuses is RED without any candidate: 21 registered rows in the ledger — the 21st refuses room-full through the HISTORY replay (the build chain's FR-17 gate: npm run build runs this leg, and the generator does not ride the build, so this branch alone stops a lint-red room from sealing; mutation: delete the history-refusal branch and every other leg stays green — the gate ships dead, red here)", () => {
  const dir = fixtureRoot();
  const ids: string[] = [];
  for (let i = 1; i <= 21; i++) {
    const id = `hist-${String(i)}`;
    plantManifest(dir, id);
    ids.push(id);
  }
  plantLedger(dir, ids);
  const res = runLint(dir);
  assert.equal(res.status, 1, "a history whose replay refuses is red on its own");
  assert.match(res.stderr, /committed history refuses hist-21 \(room full\)/, "the refusing row is cited by id with the refusal headline (mutation: print the raw reason token and the vocabulary relay splits from the candidate branch, red here)");
  assert.match(res.stderr, /committed history replays lint-RED/, "the rot posture citation (mutation: make history refusals advisory prose and the room can enter lint-red at build, red here)");
  // The refusal names the SAME id the candidate carries — the history check
  // must not be filtered by candidate id (the old masking filter exited 0
  // here and the append grew a second registered row on a lint-red history).
  const withGame = runLint(dir, ["--game", "hist-21"]);
  assert.equal(withGame.status, 1, "a candidate id never masks a committed-history refusal of its own id");
  assert.match(withGame.stderr, /committed history refuses hist-21/, "the history replay precedes the candidate verdict, unfiltered (mutation: restore `refusals.filter(r => r.gameId !== game)` after the combined replay — this exits 0 on a red history, red here)");
});

test("a pinball history that exhausts the corner refuses through the TOOL surface: three claimed Pinball Slots + a fourth pinball candidate = 'pinball corner full' at exit 1 (mutation: drop the pinball-full entry from REFUSAL_HEADLINE and the citation prints the raw token, splitting the vocabulary from docs/game-authoring.md, red here)", () => {
  const dir = fixtureRoot();
  for (const id of ["pin-a", "pin-b", "pin-c"]) {
    plantManifest(dir, id, { cabinetType: "pinball" });
  }
  plantLedger(dir, ["pin-a", "pin-b", "pin-c"]);
  plantManifest(dir, "pin-d", { cabinetType: "pinball" });
  const res = runLint(dir, ["--game", "pin-d"]);
  assert.equal(res.status, 1, "a fourth pinball over three corner slots refuses");
  assert.match(res.stderr, /pin-d REFUSED — pinball corner full/, "the third refusal vocabulary term is relayed verbatim, not just room-full (mutation: bind pinballs into the wall pool and this refuses as room full — wrong law's remedy, red here)");
  assert.match(res.stderr, /every Pinball Corner slot is claimed/, "the detail names the exhausted pool");
});

// Story 3.16 (DW-87): the aisle-lint refusal — authored in
// core/room/layout.ts and walked at the function tier — gets its TOOL
// exit-surface walk through the new `--slot-config` override seam. The
// red pool mirrors the function-tier fixture at core/room/layout.test.ts:
// 162–170 (a facing pair at exactly 1.10 m between front planes — under
// the 1.2 m law), shaped as the slot-config.ts JSON records (:30–42);
// the third slot FC is clear on purpose: the committed history fills it,
// leaving FB as the one free-but-failing slot for the candidate verdict.
function plantRedAisle(dir: string): string {
  const file = path.join(dir, "red-aisle.json");
  writeFileSync(file, JSON.stringify({
    wallSlots: [
      { id: "FA", wall: "back", index: 0, center: { x: -1.0, z: 0 }, facing: { x: 1, z: 0 }, footprint: { alongWall: 0.7, depth: 0.6 } },
      { id: "FB", wall: "back", index: 1, center: { x: 0.7, z: 0 }, facing: { x: -1, z: 0 }, footprint: { alongWall: 0.7, depth: 0.6 } },
      { id: "FC", wall: "back", index: 2, center: { x: 4.0, z: 0 }, facing: { x: 1, z: 0 }, footprint: { alongWall: 0.7, depth: 0.6 } },
    ],
  }, null, 2));
  return file;
}

test("aisle refusal through the --slot-config seam at the CANDIDATE surface: the same fixture GREEN under the authored config exits 1 with 'REFUSED — aisle lint' + the NONE-passes detail under a red slot JSON (DW-87's gap: the aisle term was the only refusal vocabulary never walked at this exit — mutation: un-thread the opts from the CANDIDATE layoutRoom call and mini PLACES at exit 0, the seam wired but dead where the candidate verdict lives, red here)", () => {
  const dir = fixtureRoot();
  for (const id of ["one", "two", "mini"]) plantManifest(dir, id);
  plantLedger(dir, ["one", "two"]);
  const red = plantRedAisle(dir);
  const authored = runLint(dir, ["--game", "mini"]);
  assert.equal(authored.status, 0, `the same fixture passes under the authored config — the seam feeds inputs, not the law (AD-10; the no-flag posture stays byte-green, mutation witness: a config-keyed law change would RED right here)\n${authored.stderr}`);
  const res = runLint(dir, ["--game", "mini", "--slot-config", red]);
  assert.equal(res.status, 1, "the candidate cannot land on the 1.10 m facing pair's free slot");
  assert.match(res.stderr, /mini REFUSED — aisle lint:/, "the aisle-lint headline relays through REFUSAL_HEADLINE at the tool surface (mutation: drop the opts threading and the candidate PLACES, never reaching this line)");
  assert.match(res.stderr, /NONE passes the 1\.2 m aisle law/, "the refusal detail names the aisle law verbatim (layout.ts:394's detail, relayed not reworded)");
  assert.match(res.stderr, /cannot be placed — the append stops here/, "the red-gate posture citation rides the same branch as the room-full legs");
});

test("a committed history that fails the seam's red slot-config refuses at the HISTORY surface too: 'committed history refuses three (aisle lint)' + the lint-RED rot citation, and a --game never masks it (the room-full precedent walks BOTH surfaces; mutation: un-thread the opts from the HISTORY layoutRoom call and the history replays GREEN under the authored config — the tool exits 0 on a red-config history and the candidate verdict is built on a replay that never saw the seam, red here)", () => {
  const dir = fixtureRoot();
  for (const id of ["one", "two", "three"]) plantManifest(dir, id);
  plantLedger(dir, ["one", "two", "three"]);
  const red = plantRedAisle(dir);
  const res = runLint(dir, ["--slot-config", red]);
  assert.equal(res.status, 1, "three rows into the red pool: the third refuses on its own, no candidate involved");
  assert.match(res.stderr, /committed history refuses three \(aisle lint\):/, "the history leg relays the aisle headline with the row cited by id (the :148 grammar, not the candidate grammar)");
  assert.match(res.stderr, /committed history replays lint-RED/, "the rot posture citation stands for the seam variant too");
  const withGame = runLint(dir, ["--game", "three", "--slot-config", red]);
  assert.equal(withGame.status, 1, "the candidate id never masks its own history refusal through the seam");
  assert.match(withGame.stderr, /committed history refuses three \(aisle lint\)/, "the history replay precedes the candidate verdict, unfiltered, at the seam too");
});

test("--slot-config usage exits 2 NAMED: the flag without its value (the guard array), a missing file, an unparseable JSON file, a non-object document, an unknown top-level key, a non-record slot entry, a repeated slot id, a mistyped flag of ANY dash shape, a stray positional argument, a flag taken as another flag's value, and every value flag given twice (asserted for --slot-config, --game AND --op) all refuse the operator, never the game (CR 3.16 cr-2: argv is classified positionally now — the prefix+indexOf posture misread a value that looks like a flag as an unknown flag, silently ignored single-dash typos and stray positionals, and took a flag as another flag's VALUE; and the given-twice guard walked all four flags while only --slot-config was pinned). Mutation: drop --slot-config from the guard loop and the valueless run dies on an undefined path at exit 1, not the named exit 2; delete the not-found/parse/object guards and the tool crashes or feeds garbage to the pure function instead of citing usage; delete the record-shape/duplicate-id/unknown-key guards and a typo'd key silently keeps the authored pool while the operator believes the override is in force, and a field-less record reaches layoutRoom as a TypeError stack or NaN-envelope refusal wearing the verdict exit — red here; delete the unknown-flag loop and a typo'd FLAG is ignored the same silent-drift way — the run proceeds on the authored pool, never exit 2, red here; delete the duplicate-flag guard and the second occurrence silently drops out, red here; revert the unknown-flag test to the `--`-prefix-only form and the single-dash assert below goes RED (the token silently ignored, the run verdicts on the authored pool); delete the unexpected-argument branch and the stray-positional assert goes RED the same silent-drift way; delete the value-looks-like-flag branch and `--root --slot-config` takes the FLAG as a PATH (`./--slot-config`) — verdict-shaped garbage, never named usage, red here; scope the duplicate-flag guard to --slot-config alone and the duplicated --game/--op asserts go RED — one occurrence silently drops out, red here)", () => {
  const dir = fixtureRoot();
  plantManifest(dir, "mini");
  const noVal = spawnGate(["--root", dir, "--slot-config"]);
  assert.equal(noVal.status, 2, "--slot-config without a value exits 2 (the gate-script flag law, same as --root/--game/--op)");
  assert.ok(noVal.stderr.includes("--slot-config requires a value"), noVal.stderr);
  const missing = runLint(dir, ["--game", "mini", "--slot-config", path.join(dir, "nope.json")]);
  assert.equal(missing.status, 2, "a missing slot-config file is operator error, not a placement verdict");
  assert.match(missing.stderr, /--slot-config file not found/);
  const junk = path.join(dir, "junk.json");
  writeFileSync(junk, "{ not json");
  const badJson = runLint(dir, ["--slot-config", junk]);
  assert.equal(badJson.status, 2, "an unparseable slot-config is a named usage exit");
  assert.match(badJson.stderr, /not parseable JSON/);
  const arr = path.join(dir, "array.json");
  writeFileSync(arr, JSON.stringify([{ id: "FA" }]));
  const badShape = runLint(dir, ["--slot-config", arr]);
  assert.equal(badShape.status, 2, "a JSON array is not the opts shape (the seam takes the record object, not a bare list)");
  assert.match(badShape.stderr, /must be a JSON object/);
  const typoKey = path.join(dir, "typo-key.json");
  writeFileSync(typoKey, JSON.stringify({ wall_slots: [] }));
  const badKey = runLint(dir, ["--slot-config", typoKey]);
  assert.equal(badKey.status, 2, "an unknown top-level key is REFUSED, not silently ignored (a typo'd override must never hand back an authored-pool verdict while the operator believes the override is in force)");
  assert.match(badKey.stderr, /unknown key/);
  const badRec = path.join(dir, "bad-record.json");
  writeFileSync(badRec, JSON.stringify({ wallSlots: [{ id: "FA" }] }));
  const badRecord = runLint(dir, ["--slot-config", badRec]);
  assert.equal(badRecord.status, 2, "a field-less record is operator error — layoutRoom reads center/facing/footprint (envelope :165–177), so the seam refuses rather than crash-stack or verdict on a NaN envelope");
  assert.match(badRecord.stderr, /slot-config\.ts shape/);
  const dupId = path.join(dir, "dup-id.json");
  writeFileSync(dupId, JSON.stringify({
    wallSlots: [
      { id: "FA", wall: "back", index: 0, center: { x: -1.0, z: 0 }, facing: { x: 1, z: 0 }, footprint: { alongWall: 0.7, depth: 0.6 } },
      { id: "FA", wall: "back", index: 1, center: { x: 4.0, z: 0 }, facing: { x: 1, z: 0 }, footprint: { alongWall: 0.7, depth: 0.6 } },
    ],
  }));
  const dup = runLint(dir, ["--slot-config", dupId]);
  assert.equal(dup.status, 2, "a repeated slot id is refused — the pool map is last-write, a duplicate is a silently wrong placement verdict");
  assert.match(dup.stderr, /repeats slot id/);
  const typoFlag = runLint(dir, ["--game", "mini", "--slot-conf", path.join(dir, "nope.json")]);
  assert.equal(typoFlag.status, 2, "a mistyped flag is REFUSED, never silently ignored (the unknown-key guard's class one tier up: a typo'd FLAG keeps the authored pool while the operator believes the override is in force; CR 3.16)");
  assert.match(typoFlag.stderr, /unknown flag "--slot-conf"/, "the citation names the unknown flag byte-exact (mutation: delete the unknown-flag loop and this exits on the authored pool verdict, never 2, red here)");
  const dupFlag = runLint(dir, ["--game", "mini", "--slot-config", path.join(dir, "a.json"), "--slot-config", path.join(dir, "b.json")]);
  assert.equal(dupFlag.status, 2, "--slot-config given twice is operator error — first-wins silently drops the second intent (mutation: delete the duplicate-flag guard and this runs the FIRST override only, red here)");
  assert.match(dupFlag.stderr, /--slot-config given more than once/);
  const singleDash = spawnGate(["--root", dir, "-slot-config", path.join(dir, "nope.json")]);
  assert.equal(singleDash.status, 2, "a SINGLE-dash typo (-slot-config) is as unknown as a double-dash one — argv is classified positionally: every non-value token is a flag whatever its dash shape (CR 3.16 cr-2: the `--`-prefix-only posture ignored this token outright and the run handed back an authored-pool verdict while the operator believed the override was in force)");
  assert.match(singleDash.stderr, /unknown flag "-slot-config"/, "the citation names the single-dash token byte-exact");
  const stray = runLint(dir, ["--game", "mini", "extra.json"]);
  assert.equal(stray.status, 2, "a stray positional is REFUSED, never ignored — every argument of this tool is one of the four flags plus exactly one consumed value (the unknown-key guard's class at the argv tier)");
  assert.match(stray.stderr, /unexpected argument "extra\.json"/, "the citation names the stray token byte-exact");
  const flagAsValue = spawnGate(["--root", "--slot-config", dir]);
  assert.equal(flagAsValue.status, 2, "--root taking the NEXT FLAG as its value is a missing value, not a path — the old posture resolved the root to `./--slot-config` and returned verdict-shaped garbage (CR 3.16 cr-2)");
  assert.match(flagAsValue.stderr, /--root value looks like a flag: "--slot-config"/, "the refusal is NAMED as the flag's value problem, never misdiagnosed as an unknown flag");
  const valueFlag = runLint(dir, ["--slot-config", "--pool.json"]);
  assert.equal(valueFlag.status, 2, "the same refuse on --slot-config: a value starting with a dash is never a path (mutation: delete the value-looks-like-flag branch and both legs above run — garbage root or in-force-but-ignored override — never the named exit 2, red here)");
  assert.match(valueFlag.stderr, /--slot-config value looks like a flag: "--pool\.json"/);
  const dupGame = runLint(dir, ["--game", "mini", "--game", "mini2"]);
  assert.equal(dupGame.status, 2, "the given-twice guard is not --slot-config-only: a duplicated --game drops one candidate silently (CR 3.16 cr-2: the guard walked ALL four flags but shipped with one assert — the pin-the-flag-you-asserted class)");
  assert.match(dupGame.stderr, /--game given more than once/);
  const dupOp = runLint(dir, ["--game", "mini", "--op", "registered", "--op", "removed"]);
  assert.equal(dupOp.status, 2, "and a duplicated --op drops one intent silently the same way (mutation: scope the guard to --slot-config alone and both asserts above go RED — the run proceeds on one value, never exit 2, red here)");
  assert.match(dupOp.stderr, /--op given more than once/);
});

// QA (Story 3.16, dev-gate ruling 12): fresh-eyes re-walk of the three
// --slot-config guard families the review pass added (record-shape,
// unknown-key, duplicate-id). The implement usage leg above walks ONE
// instance per family; this pair walks each record-shape SUB-CONDITION the
// guard's clause list names, walks the families on the pinballSlots key too
// (the seen-id Set and shape loop live inside the per-key loop - a
// wall-only guard passes that leg and reddens here), walks the key
// citation's exactness, and pins the guards' ACCEPT half (valid pools
// reach the placement verdict, never exit 2). Exit surface only: the
// tool's own process, never a library call.
test("QA (3.16) the record-shape guard walked clause by clause at the exit surface: field-less record, facing-absent record, non-integer index, string coordinate, empty footprint, string depth, string entry, null entry, empty id, array entry, diagonal facing, zero facing, negative alongWall, zero depth (CR 3.16 additions: every conjunct of `shaped` gets its own falsifier — pre-CR the empty-id and facing-axis/footprint-sign conjuncts had none, and a diagonal facing or a negative footprint reaches layoutRoom as a misclassified-axis or inverted-AABB wrong verdict), and a field-less record under pinballSlots ALL exit 2 citing the pool key + the slot-config.ts shape law; a non-array pool ({} or null) exits 2 NAMING the key (mutations demonstrated at the CR tier, each restored byte-exact: drop `s.id.length > 0` and the empty-id assert goes RED (an id-less record keys slotById at the empty key); drop the axis-unit facing clause and the diagonal/zero asserts go RED (layout.ts:166 misclassifies them z-facing); drop the `> 0` footprint conjuncts and the negative/zero asserts go RED (layout.ts:167–168 inverts/collapses the envelope); change `if (!shaped)` to `if (false && !shaped)` and the whole set flows into layoutRoom - crash-stack or NaN-envelope verdict at exit 1, never the named exit 2)", () => {
  const dir = fixtureRoot();
  plantManifest(dir, "mini");
  const valid = { id: "FA", wall: "back", index: 0, center: { x: 0, z: 0 }, facing: { x: 1, z: 0 }, footprint: { alongWall: 0.7, depth: 0.6 } };
  const cases: Array<[string, unknown]> = [
    ["field-less", { wallSlots: [{ id: "FA" }] }],
    ["facing-absent", { wallSlots: [{ ...valid, facing: undefined }] }],
    ["non-integer index", { wallSlots: [{ ...valid, index: 1.5 }] }],
    ["string coordinate", { wallSlots: [{ ...valid, center: { x: "0", z: 0 } }] }],
    ["empty footprint", { wallSlots: [{ ...valid, footprint: {} }] }],
    ["string depth", { wallSlots: [{ ...valid, footprint: { alongWall: 0.7, depth: "0.6" } }] }],
    ["string entry", { wallSlots: ["FA"] }],
    ["null entry", { wallSlots: [null] }],
    ["empty id", { wallSlots: [{ ...valid, id: "" }] }],
    ["array entry", { wallSlots: [[]] }],
    ["diagonal facing", { wallSlots: [{ ...valid, facing: { x: 0.5, z: 0.5 } }] }],
    ["zero facing", { wallSlots: [{ ...valid, facing: { x: 0, z: 0 } }] }],
    ["negative alongWall", { wallSlots: [{ ...valid, footprint: { alongWall: -0.7, depth: 0.6 } }] }],
    ["zero depth", { wallSlots: [{ ...valid, footprint: { alongWall: 0.7, depth: 0 } }] }],
    ["pinballSlots field-less", { pinballSlots: [{ id: "P1" }] }],
  ];
  cases.forEach(([label, doc], i) => {
    const file = path.join(dir, `shape-${String(i)}.json`);
    writeFileSync(file, JSON.stringify(doc));
    const res = runLint(dir, ["--game", "mini", "--slot-config", file]);
    assert.equal(res.status, 2, `${label}: operator error, never a verdict\n${res.stderr}`);
    assert.match(res.stderr, /holds a record outside the slot-config\.ts shape/, `${label}: the citation names the shape law (usage-vs-verdict line; mutation: reword it into a placement sentence and the operator loses the exit-2 posture, red here)`);
  });
  {
    let i = 0;
    for (const doc of [{ wallSlots: {} }, { pinballSlots: null }]) {
      const file = path.join(dir, `pool-${String(i)}.json`);
      i += 1;
      writeFileSync(file, JSON.stringify(doc));
      const res = runLint(dir, ["--game", "mini", "--slot-config", file]);
      assert.equal(res.status, 2, `non-array pool ${JSON.stringify(doc)}: operator error (omit the key to keep the authored pool)\n${res.stderr}`);
      assert.match(res.stderr, /must be an array of slot records/, "the pool-level refusal is NAMED per key, distinct from the record-level one");
    }
  }
});

test("QA (3.16) the unknown-key and duplicate-id guards at family scope: `pinball_slot` beside a VALID override and a trailing-space `wallSlots ` each exit 2 CITING THE EXACT KEY; a repeated id INSIDE pinballSlots exits 2 (the implement leg walked wallSlots only - a wall-only duplicate guard passes it and reddens here); and the SAME id ACROSS the two pools IS a duplicate (CR 3.16 inversion: layout.ts keys slot ids across pools — ONE slotById map over [...wallPool, ...pinPool] :298, ownerBySlot claims span pools :369 — so a cross-pool collision last-writes FA into the pinball record and every later aisle verdict measures phantom geometry; the QA tier's pre-fix 'separate maps' premise was false at the subject): the collision exits 2 NAMED, and the guards' accept half is walked with DISTINCT ids across the two pools (exit 0, mini PLACES at FA) (mutations: change the unknown-key condition to `if (false)` and a typo'd override silently keeps the authored pool - the run exits 0 placing on authored slots, red here; change `seenIds.has(s.id)` to `false && seenIds.has(s.id)` and the duplicate pool goes last-write - the run exits 0 on a silently wrong placement, red here; move the seenIds Set back INSIDE the per-key loop and the cross-pool assert exits 0 placing on phantom geometry, red here; CR 3.16 cr-2 additions (entries E2/E3): the PARTIAL override's accept half was unwitnessed — a wallSlots-only document keeps the AUTHORED pinball pool (a pinball candidate PLACES at P0) and a pinballSlots-only one keeps the AUTHORED wall pool (mini PLACES at B0) — and the duplicate guard was blind to the AUTHORED pool of a key the document does not override, which layout.ts keys into the SAME last-write slotById (the :295–299 fallback spread) — a document record reusing an authored id of the non-overridden pool is the same phantom-seat harm; mutations: plant `slotOpts[key] = slotDoc[key] ?? []` with the undefined-check widened to accept-and-default an omitted key and the t6/t7 accept asserts go RED — an omitted key silently EMPTIES that pool instead of keeping the authored one (the natural refactor the accept half now pins); delete the authored-id seed block and the t8 assert goes RED — the run exits 0 while the duplicate rides slotById, red there; each restored byte-exact, hash == HEAD blob)", () => {
  const dir = fixtureRoot();
  plantManifest(dir, "mini");
  const valid = { id: "FA", wall: "back", index: 0, center: { x: 0, z: 0 }, facing: { x: 1, z: 0 }, footprint: { alongWall: 0.7, depth: 0.6 } };
  const typo = path.join(dir, "typo-key-pin.json");
  writeFileSync(typo, JSON.stringify({ wallSlots: [valid], pinball_slot: [] }));
  const t1 = runLint(dir, ["--game", "mini", "--slot-config", typo]);
  assert.equal(t1.status, 2, "an unknown key is refused even BESIDE a valid override - half an override in force is the silent-drift class this guard exists for\n" + t1.stderr);
  assert.match(t1.stderr, /unknown key "pinball_slot"/, "the citation names the key byte-exact, JSON-quoted");
  const space = path.join(dir, "space-key.json");
  writeFileSync(space, JSON.stringify({ "wallSlots ": [valid] }));
  const t2 = runLint(dir, ["--game", "mini", "--slot-config", space]);
  assert.equal(t2.status, 2, "`wallSlots ` (trailing space) is NOT wallSlots (mutation: trim keys before compare and the typo'd key silently keeps the authored pool while the operator believes the override is in force, red here)\n" + t2.stderr);
  assert.match(t2.stderr, /unknown key "wallSlots "/, "the exact-name compare, quoted in the citation");
  const dupPin = path.join(dir, "dup-pinball.json");
  const pinValid = { ...valid, id: "P1", wall: "right" };
  writeFileSync(dupPin, JSON.stringify({ pinballSlots: [pinValid, { ...pinValid, index: 1 }] }));
  const t3 = runLint(dir, ["--game", "mini", "--slot-config", dupPin]);
  assert.equal(t3.status, 2, "the duplicate-id guard runs under pinballSlots too (the seenIds Set is SHARED across the two pool keys — one id space, CR 3.16 law; mutation: move the seenIds Set back INSIDE the per-key loop and the cross-pool assert below exits 0 on a last-write collision, red here)\n" + t3.stderr);
  assert.match(t3.stderr, /pinballSlots repeats slot id "P1"/, "the citation names the pool key and the repeated id");
  const cross = path.join(dir, "cross-pool-id.json");
  writeFileSync(cross, JSON.stringify({ wallSlots: [valid], pinballSlots: [{ ...valid, wall: "right" }] }));
  const t4 = runLint(dir, ["--game", "mini", "--slot-config", cross]);
  assert.equal(t4.status, 2, "the same id in DIFFERENT pools IS a duplicate: layoutRoom keys slot ids across BOTH pools (one slotById map over [...wallPool, ...pinPool], layout.ts:298; ownerBySlot claims span pools, :369) — a cross-pool collision last-writes FA into the pinball record while the wall cabinet still claims FA: every later aisle verdict measures phantom geometry, the exact harm this guard family names (CR 3.16; the pre-fix 'separate maps' premise was false at the subject — see the Spec Change Log QA bullet annotated at ## Verification)\n" + t4.stderr);
  assert.match(t4.stderr, /repeats slot id "FA"/, "the cross-pool collision is refused NAMED, same grammar as the within-pool leg");
  const distinct = path.join(dir, "cross-pool-distinct.json");
  writeFileSync(distinct, JSON.stringify({ wallSlots: [valid], pinballSlots: [{ ...valid, id: "P1", wall: "right" }] }));
  const t5 = runLint(dir, ["--game", "mini", "--slot-config", distinct]);
  assert.equal(t5.status, 0, `DISTINCT ids across the two pools are ACCEPTED - the guards' accept half at the verdict surface (anti-vacuity: a guard rejecting every cross-pool pair would pass the exit-2 assert above only without this one)\n${t5.stderr}${t5.stdout}`);
  assert.match(t5.stdout, /mini PLACES at FA/, "acceptance is witnessed at the verdict surface, naming the overridden slot");
  // CR 3.16 cr-2, entry E2 — the PARTIAL override's accept half. Omitting a
  // key must KEEP the authored pool for it (the head comment's own law);
  // pre-cr-2 every accept witness carried BOTH keys, so the natural
  // `slotOpts[key] = slotDoc[key] ?? []` refactor — an omitted key silently
  // EMPTYING that pool — shipped green through the whole suite.
  const wallOnly = path.join(dir, "partial-wall-only.json");
  writeFileSync(wallOnly, JSON.stringify({ wallSlots: [valid] }));
  plantManifest(dir, "pin-x", { cabinetType: "pinball" });
  const t6 = runLint(dir, ["--game", "pin-x", "--slot-config", wallOnly]);
  assert.equal(t6.status, 0, `a wallSlots-ONLY override accepts: the omitted pinballSlots key keeps the AUTHORED pinball pool (the seam's documented half-override law)\n${t6.stderr}${t6.stdout}`);
  assert.match(t6.stdout, /pin-x PLACES at P0/, "the pinball candidate lands on an AUTHORED pinball seat — proof the omitted pool survived the partial override (mutation: `slotOpts[key] = slotDoc[key] ?? []` and this pool ships EMPTY — pin-x REFUSED room-full at exit 1, red here)");
  const pinOnly = path.join(dir, "partial-pinball-only.json");
  writeFileSync(pinOnly, JSON.stringify({ pinballSlots: [{ ...valid, id: "P7", wall: "right" }] }));
  const t7 = runLint(dir, ["--game", "mini", "--slot-config", pinOnly]);
  assert.equal(t7.status, 0, `and the mirror image: a pinballSlots-ONLY override keeps the AUTHORED wall pool\n${t7.stderr}${t7.stdout}`);
  assert.match(t7.stdout, /mini PLACES at B0/, "the stand-up candidate lands on an AUTHORED wall seat (same mutation reddens this witness)");
  // CR 3.16 cr-2, entry E3 — the duplicate guard must seed the AUTHORED pool
  // of every key the document OMITS: layout.ts:295–299 keys
  // [...(opts.wallSlots ?? wallSlots), ...(opts.pinballSlots ?? PINBALL_SLOTS)]
  // as ONE last-write slotById, so a document record reusing an authored id
  // of the non-overridden pool last-writes a phantom seat exactly like the
  // cross-pool collision above — the pre-cr-2 guard saw only the document.
  const authReuse = path.join(dir, "reuse-authored-id.json");
  writeFileSync(authReuse, JSON.stringify({ wallSlots: [{ ...valid, id: "P1" }] }));
  const t8 = runLint(dir, ["--game", "mini", "--slot-config", authReuse]);
  assert.equal(t8.status, 2, "a wallSlots record reusing AUTHORED pinball id P1 is refused — the authored pinball pool rides slotById untouched (the omitted key's fallback), one last-write space with the document (CR 3.16 cr-2; mutation: delete the authored-id seed block and this exits 0 — the duplicate rides the map, red here)\n" + t8.stderr);
  assert.match(t8.stderr, /wallSlots repeats slot id "P1"/, "the citation names the pool key AND the authored id it collides with");
});

test("the candidate law is the ledger's own shape law plus the shared Manifest-view law: a path-escape or upper-case --game is a usage exit 2, and an empty-title candidate Manifest cites the generator's own view law at exit 1 (mutation: re-fork a weaker typeof-only candidate check in layout-lint — the same file prints PLACES here and then fatals at the next build: two laws for one rule, red here)", () => {
  const dir = fixtureRoot();
  for (const bad of ["../x", "Bad-Id", "a b"]) {
    const res = runLint(dir, ["--game", bad]);
    assert.equal(res.status, 2, `${JSON.stringify(bad)} is no ledger-legal id — usage exit (mutation: delete the shape check and the leg reads a path outside games/ that ledger law rejects, red here)`);
    assert.match(res.stderr, /must be a kebab-case game id/);
  }
  const dir2 = fixtureRoot();
  plantManifest(dir2, "blank", { title: "" });
  const res2 = runLint(dir2, ["--game", "blank"]);
  assert.equal(res2.status, 1, "an empty title is fatal for the candidate, not just for a history row");
  assert.match(res2.stderr, /title must be a non-empty string/, "the shared view law (collectManifestViews) owns the candidate's field law too (mutation: keep the old typeof-only check and this green-lights a Manifest the generator fatals on, red here)");
});

test("a row whose Manifest is gone is fatal at the VIEW law THROUGH THIS TOOL: a removed-winner history naming a deleted Manifest, and a candidate with no Manifest on disk, both exit 1 citing collectManifestViews (the generator walks this path in gen-placements.test.ts; the lint surface must walk the same law, not just the field variants — mutation: skip collectManifestViews in layout-lint and a missing-view row falls through to layoutRoom's defensive refusal, citing the WRONG law (room full) where 'no Manifest is on disk' belongs, red here)", () => {
  const dir = fixtureRoot();
  const man = plantManifest(dir, "gone");
  const ref = refOf(man);
  writeFileSync(path.join(dir, "arcade-ledger.json"), JSON.stringify([
    { gameId: "gone", seq: 1, revision: 1, manifestRef: ref, op: "registered" },
    { gameId: "gone", seq: 2, revision: 2, manifestRef: ref, op: "removed" },
  ], null, 2) + "\n");
  rmSync(path.join(dir, "games", "gone", "manifest.json"));
  const res = runLint(dir);
  assert.equal(res.status, 1, "a history row with no Manifest on disk is fatal before any replay (no live winner, so validateLedger passes and the view law owns this)");
  assert.match(res.stderr, /no Manifest is on disk/, "the shared Manifest-view law (collectManifestViews) owns this leg at the lint tool too");
  const dir2 = fixtureRoot();
  mkdirSync(path.join(dir2, "games"), { recursive: true });
  const res2 = runLint(dir2, ["--game", "ghost"]);
  assert.equal(res2.status, 1, "a candidate with no Manifest on disk refuses at the view law, not at the fill scan");
  assert.match(res2.stderr, /ghost.*no Manifest is on disk/, "the candidate is held to the one view law the generator will demand at build (mutation: drop the candidate row from collectManifestViews' row set and it PLACES with nothing to place, red)");
});

// Story 3.8 (DW-86): the candidate row is OP-AWARE — the tie applies to the
// virtual candidate too (this tool may be invoked standalone), a
// `refurbished` candidate claims nothing, and a `removed` candidate
// releases. Witness 2: hardcode the candidate op to `registered` and both
// refurbish legs below redden — the not-standing one places at a fresh
// slot (exit 0), the standing one dies on the in-flight Manifest re-hash.
test("a refurbished candidate for a standing id is GREEN and keeps its slot at the same slotId (DW-86's other half: the row claims nothing; mutation: hardcode the candidate op to `registered` and the validator stops exempting the refurbish's in-flight Manifest edit — this run exits 1 on the stale committed hash, red here)", () => {
  const dir = fixtureRoot();
  const man1 = plantManifest(dir, "mini");
  plantLedger(dir, ["mini"]); // committed registered rev1, hash = man1
  const history = runLint(dir); // reference replay BEFORE the edit: a plain validateLedger is still strict
  assert.equal(history.status, 0, "the committed history replays green\n" + history.stderr);
  const hisSlot = history.stdout.match(/B\d+(?= mini)/)?.[0];
  const man2 = { ...man1, busy: 0.8 }; // the refurbish edits the Manifest BEFORE its row lands
  writeFileSync(path.join(dir, "games", "mini", "manifest.json"), JSON.stringify(man2, null, 2));
  assert.ok(hisSlot, `the committed replay places mini — reference slot:\n${history.stdout}`);
  const res = runLint(dir, ["--game", "mini", "--op", "refurbished"]);
  assert.equal(res.status, 0, `a standing refurbish rides the in-flight edit and claims nothing\n${res.stderr}`);
  assert.match(res.stdout, /id already stands, keeps its slot/, "the replay shows the id HOLDING its slot, not claiming one");
  const candSlot = res.stdout.match(/PLACES at (B\d+)/)?.[1];
  assert.equal(candSlot, hisSlot, "SAME slotId — machines never move (AD-10); mutation: break layout.ts's kept branch and the id re-claims a different slot, red here and in the 3.4 RowOutcome witness");
});

test("a refurbished candidate for a not-standing id is REFUSED with the op-history tie at exit 1 (mutation: hardcode the candidate op to `registered` — the tie check skips the registered op, the row falls through the fill scan and PLACES at a fresh slot with exit 0, the exact DW-86 relocation this leg exists to refuse, red here)", () => {
  const dir = fixtureRoot();
  plantManifest(dir, "mini");
  plantManifest(dir, "first");
  plantLedger(dir, ["first"]); // mini was never registered — it has no slot
  const res = runLint(dir, ["--game", "mini", "--op", "refurbished"]);
  assert.equal(res.status, 1, "a refurbish candidate for a not-standing id is refused before any placement");
  assert.match(res.stderr, /candidate row \(mini\): op "refurbished" for a not-standing id/, "the citation names the candidate and the op");
  assert.match(res.stderr, /op-history tie — DW-86/, "the refusal names the tie law (the candidate tier mirrors the validator's committed-history tie)");
});

// Story 3.8 CR (E1): the tie's BOOTSTRAP half. The validator's candidate tie
// runs only over a COMMITTED ledger — the bootstrap posture has none and
// skips the validator entirely, so the candidate tier must tie here itself.
// CR witness: on the pre-patch ci/layout-lint.mjs this leg ran RED — the
// refurbish-first candidate claimed a fresh slot ("PLACES at B0", exit 0),
// DW-86's relocation green at exactly the standalone posture the spec Task
// names ("this tool may be invoked standalone — the tie applies to the
// virtual-appended candidate too"). Delete the no-ledger candidate-op guard
// and this leg reddens the same way.
test("with NO ledger at all a refurbished candidate is REFUSED with the tie — the bootstrap admits one legal first row (registered), never a first refurbish (mutation: run against ci/layout-lint.mjs without the no-ledger refurbished-candidate guard — the candidate falls through layoutRoom's fill scan and PLACES at B0 at exit 0: the spec's standalone candidate tie bypassed, red here)", () => {
  const dir = fixtureRoot();
  plantManifest(dir, "mini");
  const res = runLint(dir, ["--game", "mini", "--op", "refurbished"]);
  assert.equal(res.status, 1, "no committed history means no standing id — a refurbish-first candidate refuses (observed red on the pre-patch tool: PLACES at B0, exit 0)");
  assert.match(res.stderr, /candidate row \(mini\): op "refurbished" for a not-standing id/, "the same candidate-tier citation grammar the validator uses:\n" + res.stderr);
  assert.match(res.stderr, /op-history tie — DW-86/, "the tie law names itself without any ledger:\n" + res.stderr);
  const boot = runLint(dir, ["--game", "mini"]);
  assert.equal(boot.status, 0, "the bootstrap posture stays green for the legal first row (default op registered):\n" + boot.stderr);
});

test("a removed candidate for a standing id RELEASES its slot at exit 0 — the slot returns to the fill pool, indistinguishable from unfilled (mutation: hardcode the candidate op and the release branch never runs — the replay still places the id, the verdict falls through to the vanish-guard and exits 1, red here)", () => {
  const dir = fixtureRoot();
  for (const id of ["one", "two"]) plantManifest(dir, id);
  plantLedger(dir, ["one", "two"]);
  const res = runLint(dir, ["--game", "two", "--op", "removed"]);
  assert.equal(res.status, 0, `a removal is never blocked by placement law (a gate protects what ENTERS, never blocks what leaves — AD-8)\n${res.stderr}`);
  assert.match(res.stdout, /two REMOVES — slot B1 released/, "the verdict names the released slot");
});

test("a removed candidate for a not-standing id is REFUSED with the same tie; and a `removed` candidate never demands the departed Manifest as a view row", () => {
  const dir = fixtureRoot();
  plantManifest(dir, "first");
  plantLedger(dir, ["first"]);
  const res = runLint(dir, ["--game", "ghost", "--op", "removed"]); // ghost has no Manifest at all
  assert.equal(res.status, 1, "removing an absent id is refused");
  assert.match(res.stderr, /candidate row \(ghost\): op "removed" for a not-standing id/, "the tie citation fires BEFORE the Manifest-view law could demand a ghost view");
});

test("--op usage: a missing value exits 2, a value outside the pinned three-op vocabulary exits 2, and --op without --game exits 2 (there is no candidate row to tie)", () => {
  const dir = fixtureRoot();
  plantManifest(dir, "mini");
  const noVal = spawnGate(["--root", dir, "--game", "mini", "--op"]);
  assert.equal(noVal.status, 2, "--op without a value exits 2 (the gate-script flag law)");
  assert.ok(noVal.stderr.includes("--op requires a value"), noVal.stderr);
  const badOp = runLint(dir, ["--game", "mini", "--op", "relocated"]);
  assert.equal(badOp.status, 2, "a fourth op token is a usage error — the vocabulary is pinned (mutation: let an unknown op through and candidateRow.op reaches layoutRoom carrying a token its branches never account, red here)");
  assert.match(badOp.stderr, /--op must be one of/);
  const noGame = runLint(dir, ["--op", "removed"]);
  assert.equal(noGame.status, 2, "--op without --game describes no candidate");
  assert.match(noGame.stderr, /--op requires --game/);
});

// QA (Story 3.8 gap a): a tampered REFURBISH-FIRST committed history reddens
// THROUGH THIS TOOL with no candidate at all — the tool runs validateLedger
// first, and the DW-86 tie citation (row index + gameId + seq) relays. This
// is witness 1's layout-lint half (the validator suite owns the CLI half):
// without the tie the tampered history replays GREEN and the refurbished row
// claims a FRESH slot through the fill scan — relocation smuggled through op
// history, exactly what the build tier exists to refuse.
test("a committed refurbish-first history is RED through this tool with no candidate — the tie citation carries row index, gameId and seq, and stands as the ONLY violation (mutation: neuter validateLedger's committed-history standing tie in tools/ledger-validate.mjs and this history replays lint-GREEN — the refurbished row fills a fresh slot, exit 0, the DW-86 relocation back in the door, red here)", () => {
  const dir = fixtureRoot();
  const man = plantManifest(dir, "mini");
  writeFileSync(path.join(dir, "arcade-ledger.json"), JSON.stringify([
    { gameId: "mini", seq: 1, revision: 1, manifestRef: refOf(man), op: "refurbished" }, // planted: NO registered row precedes it
  ], null, 2) + "\n");
  const res = runLint(dir);
  assert.equal(res.status, 1, "the tampered history is red on its own — no candidate needed");
  assert.match(res.stderr, /arcade-ledger\.json row 0 \(mini\): op "refurbished" for a not-standing id/, "row index + gameId + op cited through the tool:\n" + res.stderr);
  assert.match(res.stderr, /at seq 1/, "the citation names the offending seq:\n" + res.stderr);
  assert.match(res.stderr, /op-history tie — DW-86/, "the tie law names itself at the placement tier too:\n" + res.stderr);
  assert.match(res.stderr, /1 ledger violation\(s\)/, "the planted row is the ONLY law break — the red is the tie, not shape noise (QA anti-vacuity: a pile of shape errors would let a tie citation hide among them)");
});

test("a tampered ledger is RED at exit 1 - layout-lint runs validateLedger first, the one validator (mutation: skip validateLedger in layout-lint and the replay proceeds over drift; ledger-append's tamper leg names THIS leg, red there and in the citation here)", () => {
  const dir = fixtureRoot();
  plantManifest(dir, "a");
  writeFileSync(path.join(dir, "arcade-ledger.json"), JSON.stringify([{ gameId: "a", seq: 1, revision: 1, manifestRef: "0".repeat(64), op: "registered" }], null, 2) + "\n");
  const res = runLint(dir);
  assert.equal(res.status, 1, "placement replays only a valid history");
  assert.match(res.stderr, /manifestRef does not match/, "the ledger validator's citation rides through the leg");
});

test("anti-vacuous-green: a root with neither arcade-ledger.json nor games/ verifies NOTHING - exit 1 (the depcheck root-guard idiom; mutation: treat the empty root as an empty green replay and a mispointed --root passes the ladder having checked nothing, red here)", () => {
  const dir = fixtureRoot();
  const res = runLint(dir);
  assert.equal(res.status, 1, "a root that verifies nothing is red, never green");
  assert.match(res.stderr, /verified nothing/);
});

test("usage errors exit 2: --root and --game without values (the gate-script convention; mutation: default a dangling flag to cwd and a mistyped invocation lints the wrong tree green, red here)", () => {
  for (const flag of ["--root", "--game"]) {
    const res = spawnGate([flag]);
    assert.equal(res.status, 2, `${flag} without a value should exit 2`);
    assert.ok(res.stderr.includes(`${flag} requires a value`));
  }
});
