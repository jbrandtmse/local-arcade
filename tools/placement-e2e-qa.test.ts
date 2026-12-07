// Story 3.4 QA end-to-end (AC1/AC2/AC4/AC6): the Layout System consumed as a
// delivery CHAIN, not as units. Two unpinned halves closed here:
// 1. AC1's "run twice" + AC4's shipped half: the real generator run TWICE at
//    repo scale is byte-identical to itself and to the committed artifact,
//    and the shipped census carries zero pinball placements (no P-slot, no
//    GLOW_VIOLET, no pinball cabinetType) -- the v1 "pre-declared but
//    unactivated" corner had no dedicated witness (fixture binds were).
// 2. AC6/FR-8's full-repo half + SM-2's adjacency posture: a Game #2
//    registration walked end-to-end in a scratch CLONE of the real repo --
//    layout-lint candidate verdict, the real append ladder (all legs, real
//    scripts), regeneration -- then the working tree holds ONLY
//    arcade-ledger.json + generated/game-placements.ts (zero core/), and the
//    emitted module LOADS in Node: moon-patrol unmoved at B0 (never-move at
//    full scale), the new game at the clone's next authored Wall Slot with
//    its cabinet-<slot> volume id (the collision-volume id that the
//    one-source law derives a blocking entry from, pinned at
//    cabinets.test.ts). The slot/seq anchors are CENSUS-DRIVEN off the
//    clone's own committed ledger (Story 3.9 review): the clone is at HEAD,
//    whose census grows as Games land -- hand-anchored B1/seq-2 facts die
//    the day a further row is committed.
// Targets (Rule 13): the REPO's own scripts as named child processes, always
// with an explicit --root at a scratch tree under os.tmpdir(); scratch trees
// removed at process exit; the real repo's tree is read-only (emissions land
// in temp paths). No browser, no dev server, no runtime beyond the spawns.
// Fresh-environment law: every repo file read raw here is a .ts pinned
// `text eol=lf` by .gitattributes -- the byte comparisons are CRLF-safe at
// any checkout.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { GLOW_CYAN, GLOW_VIOLET } from "../core/room/tokens.ts";
import { gamePlacements } from "../generated/game-placements.ts";
import { spawnGate as spawnGateRetry } from "./spawn-retry.ts";

const REPO = path.resolve(import.meta.dirname, "..");
const GEN = path.join(REPO, "tools", "gen-placements.mjs");
const LAYOUT_LINT = path.join(REPO, "ci", "layout-lint.mjs");
const APPEND = path.join(REPO, "tools", "ledger-append.mjs");
const COMMITTED_PLACEMENTS = path.join(REPO, "generated", "game-placements.ts");

// Windows spawn-load law lives in tools/spawn-retry.ts (one owner, Story
// 3.4 review): crash codes (0xC0000000+) are retried and never verdicts;
// gate codes (0/1/2) and signal kills propagate exactly as spawned -- this
// suite never coerces a kill into a refusal code.
interface NodeRun {
  status: number | null;
  stdout: string;
  stderr: string;
}
function runNode(script: string, args: string[]): NodeRun {
  const res = spawnGateRetry(script, args);
  if (res.status !== null && res.status >= 0xc0000000) {
    throw new Error(`${path.basename(script)} spawn crashed (NTSTATUS) three times in a row -- environment, not a verdict`);
  }
  return res;
}

const scratchRoots: string[] = [];
process.on("exit", () => {
  for (const d of scratchRoots) rmSync(d, { recursive: true, force: true, maxRetries: 3 });
});
const gitConfigIso = path.join(mkdtempSync(path.join(tmpdir(), "qa-git-cfg-")), "empty");
writeFileSync(gitConfigIso, "");
scratchRoots.push(path.dirname(gitConfigIso));
function runGit(args: string[], cwd?: string): string {
  // Isolate from global/system git config so the scratch flow never inherits
  // host hooks/identities (ledger-append.test.ts's scratch-repo idiom).
  const res = spawnSync("git", ["-c", "core.autocrlf=false", "-c", "user.email=qa@invalid", "-c", "user.name=qa-clone", ...args], {
    encoding: "utf8",
    cwd,
    env: { ...process.env, GIT_CONFIG_GLOBAL: gitConfigIso, GIT_CONFIG_SYSTEM: gitConfigIso },
  });
  if (res.status !== 0) throw new Error(`git ${args.join(" ")} exited ${String(res.status)}: ${res.stderr}`);
  return res.stdout ?? "";
}

// The fixture Manifest + sim, in the manifest-lint/l1-gate fixture shape
// (ledger-append.test.ts's proven green-on-the-ladder shapes).
function plantFakeGame(root: string): void {
  const manifest = {
    id: "fake-game",
    title: "Fake Game",
    originalYear: 1981,
    attribution: "fixture",
    cabinetType: "stand-up",
    seed: 1981,
    busy: 0.5,
    controls: { vocab: 1, axes: ["move"], buttons: ["fire"], aim: [] },
    scoreHigherIsBetter: true,
    rulesText: "assets/rules.txt",
    buildRef: "0123456789abcdef0123456789abcdef01234567",
  };
  mkdirSync(path.join(root, "games", "fake-game", "sim"), { recursive: true });
  writeFileSync(path.join(root, "games", "fake-game", "manifest.json"), JSON.stringify(manifest, null, 2));
  // Story 3.9: the ladder's gen-cards leg reads the rules asset the Manifest
  // names — the candidate's card lettering is emitted (and gated) pre-append.
  mkdirSync(path.join(root, "games", "fake-game", "assets"), { recursive: true });
  writeFileSync(path.join(root, "games", "fake-game", "assets", "rules.txt"), "Burn the loops.\n");
  writeFileSync(
    path.join(root, "games", "fake-game", "sim", "index.js"),
    [
      "// fixture sim (green on the ladder)",
      "export function createSim(ctx) {",
      "  const state = ctx.gated({ t: 0, attractT: 0, roll: 0 });",
      '  let mode = "attract";',
      "  let out = [];",
      "  return {",
      "    tick() {",
      '      if (mode === "attract") { state.attractT += 1; return; }',
      "      state.t += 1;",
      "      state.roll = ctx.rng.uniform();",
      "      if (state.t === 6) out.push({ type: \"roundBreak\", payload: { at: state.t } });",
      "    },",
      "    events() { const p = out; out = []; return p; },",
      "    snapshot() { return { t: state.t, attractT: state.attractT, roll: state.roll }; },",
      "    attract() { mode = \"attract\"; },",
      "    autoplay() { mode = \"autoplay\"; },",
      "  };",
      "}",
      "",
    ].join("\n"),
  );
}

// Story 3.5 re-anchor: the append ladder grew the character leg, which
// reads the instruction-card census (generated/game-card-content.ts) and
// its law home (core/room/cards.ts) FROM THE ROOT -- both land with this
// story, so a clone of a mid-story HEAD predates them and the leg reports
// a missing census: a checkout artifact, never a verdict. The plant
// overlays the working tree's two files into the scratch before the plant
// commit (same scratch-plant posture as preplantRegistryEntry's DW-83
// bootstrap); once the story is committed the clone carries them at HEAD
// and the copy is a byte-identical no-op -- mid-story QA and post-commit
// QA answer the same tree either way.
function overlayStory35(root: string): void {
  for (const rel of ["core/room/cards.ts", "generated/game-card-content.ts"]) {
    writeFileSync(path.join(root, ...rel.split("/")), readFileSync(path.join(REPO, ...rel.split("/"))));
  }
}

// Story 3.9 (DW-83's gap CLOSED, workaround retired): the pre-3.9 flow
// pre-planted the fake-game entry into the scratch registry so the ladder's
// l1-gate leg could reach createSim before the row landed. The ladder now
// carries the generator legs with --candidate <gameId> themselves --
// gen-registry regrows the entry (candidate row hashed off the on-disk
// Manifest) for the character/placement/L1 legs to gate on THIS push, and
// DW-93 byte-restores generated/ on every ladder exit. Nothing is planted
// here; if the candidate tier is neutered the append dies at gen-registry/
// l1-gate, red on the ladder assert below -- the witness is executed, not
// remembered.

test("QA repo double-emit + shipped-room zero pinball: the generator run twice at repo scale is byte-identical (to itself and the committed artifact) and the shipped census holds ZERO pinball placements (AC1 twice-half, AC4 shipped-half; mutation: stamp new Date().toISOString() into gen-placements' emitted header -- the two runs differ, red here; mutation: moon-patrol manifest cabinetType -> pinball with its ledger manifestRef recomputed -- the census binds P0/GLOW_VIOLET and the zero-pinball clauses red)", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "placement-e2e-repo-"));
  scratchRoots.push(dir);
  const out = path.join(dir, "emission.ts");

  const first = runNode(GEN, ["--root", REPO, "--out", out]);
  assert.equal(first.status, 0, `generator run 1 must green:\n${first.stderr}`);
  const bytes1 = readFileSync(out, "utf8");
  const second = runNode(GEN, ["--root", REPO, "--out", out]);
  assert.equal(second.status, 0, `generator run 2 must green:\n${second.stderr}`);
  const bytes2 = readFileSync(out, "utf8");
  assert.equal(bytes2, bytes1, "the same out path byte-identical across two runs (AC1: \"runs twice... both bytes identical\" at REPO scale -- the fixture tier pinned this, the repo tier never did)");

  // AC4's shipped half: the v1 room contains zero pinball placements.
  const recordLines = bytes1.split("\n").filter((l) => /^\s*\{ volumeId:/.test(l));
  // Story 3.9 re-anchor: the room ships TWO placements now (galaga at B1,
  // admitted through the candidate ladder) — "exactly one" was the census-1
  // fact. The record set is compared to the committed module's slotIds, not
  // just its length (review: a bare length-equal could not fail while the
  // tail byte-pin holds — length parity was the count clause's only
  // content): one record PER placement, and the slot identities line up.
  // mutation: emit a second record for B0 in gen-placements — the slotId
  // list gains a duplicate the committed census does not have, red here.
  assert.deepEqual(
    recordLines.map((l) => (l.match(/slotId: "(B\d)"/) ?? ["", ""])[1]),
    gamePlacements.map((p) => p.slotId),
    `the shipped census carries exactly one placement record per committed placement, slotIds in order (${String(gamePlacements.length)} at the current census)`,
  );
  assert.ok(!/slotId: "P\d"/.test(bytes1), "no Pinball Corner slot appears in the shipped census (mutation: make moon-patrol's Manifest cabinetType pinball -- its record binds P0, red here)");
  assert.ok(!bytes1.includes("GLOW_VIOLET"), "no violet glow appears in the shipped census bytes (zone identity never placed while the corner is unactivated, AD-25)");
  assert.ok(!bytes1.includes('cabinetType: "pinball"'), "no pinball cabinetType in the shipped census (mutation target named in the test name)");
  assert.notEqual(GLOW_VIOLET, GLOW_CYAN, "law witness: the two glow families are distinct values (a collision would blind the census clauses above)");

  const committed = readFileSync(COMMITTED_PLACEMENTS, "utf8");
  assert.equal(bytes1, committed, "fresh emission equals the committed artifact byte-for-byte (the drift witness at the second generator; .gitattributes pins *.ts eol=lf so the raw read is CRLF-safe at any checkout)");
});

test("QA scratch clone Game #2 end-to-end: candidate verdict, real append ladder, regeneration -- the registration's ONLY working-tree changes are arcade-ledger.json + generated/game-placements.ts (zero core/, FR-8/AC6 at real-repo scale), and the emitted module loads with moon-patrol unmoved at B0 and fake-game at the clone's next authored Wall Slot, census-driven off the clone's own ledger (B1 at a one-row history, B2 once galaga's row stands -- mutation: make gen-placements also write a file under the root's core/ -- core/probe-qa.ts appears in the changed set, the zero-Core claim dies, red here; mutation: hand-anchor B1 -- the leg reddens the day the census grows, not the day the law breaks)", async () => {
  const scratch = mkdtempSync(path.join(tmpdir(), "placement-e2e-clone-"));
  rmSync(scratch, { recursive: true, force: true }); // git clone wants the dir absent
  scratchRoots.push(scratch);

  // Clone the REAL repo at HEAD -- the shipped history, ledger, slot config
  // and generated artifacts, untouched by this run's uncommitted working-tree
  // state. Local clone, read-only to REPO.
  let cloned = false;
  for (let attempt = 0; attempt < 2 && !cloned; attempt++) {
    const res = spawnSync("git", ["clone", "--quiet", REPO, scratch], { encoding: "utf8" });
    if (res.status !== 0) {
      rmSync(scratch, { recursive: true, force: true, maxRetries: 3 });
      if (attempt === 1) assert.fail(`git clone failed: ${res.stderr}`);
      continue;
    }
    cloned = true;
  }

  overlayStory35(scratch);
  plantFakeGame(scratch);
  // The plant lands as a commit (game code reaches a repo that way); from
  // here, UNCOMMITTED changes are exactly what registration + regeneration
  // produce — Story 3.9: no scratch registry plant, the ladder's candidate
  // legs own the pre-append census.
  runGit(["add", "-A"], scratch);
  runGit(["commit", "-qm", "QA plant: fake-game authored"], scratch);
  assert.equal(runGit(["status", "--porcelain"], scratch).trim(), "", "the scratch tree is clean after the plant commit");

  // Census-driven anchors (Story 3.9 review): the clone carries HEAD's
  // committed history, whose census grows as Games land (moon-patrol alone
  // at 3.4's writing; galaga's row joins after Story 3.9's commit). The
  // fill law seats the candidate at B<standing> -- read from the clone's
  // OWN ledger, never a frozen absolute.
  const cloneRows = JSON.parse(readFileSync(path.join(scratch, "arcade-ledger.json"), "utf8"));
  const state = new Map<string, boolean>(); // gameId -> stands (the validator's fold: ops per id, not rows)
  for (const r of cloneRows) {
    if (r.op === "registered" || r.op === "refurbished") state.set(r.gameId, true);
    else if (r.op === "removed") state.set(r.gameId, false);
  }
  const standing = [...state.values()].filter(Boolean).length;
  const nextSlot = `B${String(standing)}`;
  const nextVolume = `cabinet-${nextSlot}`;

  // 1. Candidate verdict: the placement law answers BEFORE the expensive legs.
  const cand = runNode(LAYOUT_LINT, ["--root", scratch, "--game", "fake-game"]);
  assert.equal(cand.status, 0, `candidate check must green:\n${cand.stderr}`);
  assert.match(cand.stdout, new RegExp(`fake-game PLACES at ${nextSlot}`), `the candidate takes the next authored slot behind the standing machines (SM-2 adjacency through the real tool surface; the clone stands ${String(standing)}): ${cand.stdout}`);

  // 2. The real append ladder (manifest-lint, lint-bans, depcheck, the
  //    Story 3.9 generator legs --candidate, character-lint, layout-lint,
  //    l1-gate — generated/ byte-restored on exit) over the scratch tree
  //    via the repo's own scripts.
  const appended = runNode(APPEND, ["--root", scratch, "--game", "fake-game"]);
  assert.equal(appended.status, 0, `the append ladder must green over the scratch clone:\n${appended.stderr}`);
  assert.match(appended.stdout, /fake-game rev 1 registered/, `the row landed (seq ${String(standing + 1)}, revision 1 — seq rides the clone's history, not a frozen absolute)`);

  // 3. Regeneration at scratch scale.
  const regen = runNode(GEN, ["--root", scratch]);
  assert.equal(regen.status, 0, `regeneration must green:\n${regen.stderr}`);
  assert.match(regen.stdout, new RegExp(`emitted ${String(standing + 1)} placement\\(s\\)`), `the frozen answer now seats ${String(standing + 1)} machines (the clone's history plus the new row)`);

  // 4. Zero-Core law at full-repo scale: what the registration flow leaves
  //    uncommitted is the ledger row + the regenerated artifact -- nothing
  //    under core/, nothing else (FR-8; the fixture-scale twin sits at
  //    ledger-append.test.ts, this is the real tree).
  // Per-line slice(3) — NEVER trim the whole output first: the leading space
  // of a modified-unstaged line IS part of the status column.
  const porcelain = runGit(["status", "--porcelain"], scratch).replace(/\r/g, "").split("\n").filter((l) => l !== "");
  const changed = porcelain.map((l) => l.slice(3).replaceAll("\\", "/")).sort();
  assert.deepEqual(changed, ["arcade-ledger.json", "generated/game-placements.ts"], `registration + regeneration touch ONLY the ledger and the generated census: ${porcelain.join("\n")} (mutation: let gen-placements write core/probe-qa.ts under the root -- an offender line appears, red here)`);
  assert.ok(!changed.some((p) => p.startsWith("core/")), "zero Core files changed (FR-8, full scale)");

  // 5. The emitted module LOADS: the frozen answer is a consumable artifact,
  //    moon-patrol never moved, fake-game took B1 through the real ladder.
  const emittedPath = path.join(scratch, "generated", "game-placements.ts");
  const mod = (await import(pathToFileURL(emittedPath).href)) as {
    gamePlacements: readonly { volumeId: string; slotId: string; title: string; hue: number; gameId?: string; cabinetType?: string; busy?: boolean }[];
  };
  assert.equal(mod.gamePlacements.length, standing + 1, `${String(standing + 1)} cabinets stand in the replayed room (the clone's standing machines plus the registered one)`);
  const mp = mod.gamePlacements[0];
  const fake = mod.gamePlacements[mod.gamePlacements.length - 1];
  assert.equal(mp.slotId, "B0", "moon-patrol is UNMOVED at B0 -- the existing placement survives a history edit (never-move, FR-16, at full scale)");
  assert.equal(mp.gameId, "moon-patrol");
  assert.equal(mp.title, "MOON PATROL", "the shipped record's value survived regeneration untouched");
  assert.equal(fake.slotId, nextSlot, `the registered game sits at the clone's next authored slot ${nextSlot} (SM-2 adjacency, census-driven)`);
  assert.equal(fake.gameId, "fake-game");
  assert.equal(fake.volumeId, nextVolume, `the record carries the volumeId the collision one-source law derives its blocking entry from (cabinets.test.ts:104 pins that derivation); the planted winner's ${nextVolume} now EXISTS (mutation: change layout.ts' volumeId law -- this identity reds alongside it)`);
  assert.equal(fake.hue, GLOW_CYAN, "a stand-up binds the wall family's cyan, not the corner violet");
  assert.equal(fake.cabinetType, "stand-up", "the additive 3.6 shell-selection field rode the chain");

  // 6. The L0 leg re-verdicts the NEW committed history green.
  const lint = runNode(LAYOUT_LINT, ["--root", scratch]);
  assert.equal(lint.status, 0, `layout-lint over the extended history must green:\n${lint.stderr}`);
  assert.ok(lint.stdout.includes("B0 moon-patrol") && lint.stdout.includes(`${nextSlot} fake-game`), "the green listing shows moon-patrol at B0 and the registered game at the next slot, in claim order:\n" + lint.stdout);
});
