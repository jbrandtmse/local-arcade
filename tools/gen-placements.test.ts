// Story 3.4 pins for the placements generator (AD-10/AD-11): the generated
// census is a deterministic byte-stable function of (ledger rows in seq
// order + slot config) — the REPO emission is value-identical to the
// placement record deleted from cabinets.ts (plus the additive cabinetType
// field), re-emits are byte-identical, a `removed` winner omits, refusals in
// the history die BEFORE any byte is written (FR-17: a lint-red room can
// never ship), and the emitted module imports zero game code (AD-1). The
// REPO leg doubles as the local drift witness: fresh emission must equal the
// committed generated/game-placements.ts byte-for-byte.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { spawnGate as spawnGateRetry } from "./spawn-retry.ts";

const GENERATOR = path.resolve(import.meta.dirname, "gen-placements.mjs");
const REPO = path.resolve(import.meta.dirname, "..");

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
  const dir = mkdtempSync(path.join(tmpdir(), "gen-placements-"));
  writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "gen-placements-fixture", private: true, type: "module" }));
  fixtureRoots.push(dir);
  return dir;
}
process.on("exit", () => {
  for (const d of fixtureRoots) rmSync(d, { recursive: true, force: true, maxRetries: 3 });
});

function plantManifest(dir: string, id: string, opts: { title?: string; busy?: number; cabinetType?: string } = {}): Record<string, unknown> {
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

interface RowSpec {
  gameId: string;
  revision: number;
  op?: "registered" | "refurbished" | "removed";
  ref?: string;
}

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

function outPath(dir: string): string {
  return path.join(dir, "out", "game-placements.ts");
}

// Windows spawn-load law lives in tools/spawn-retry.ts (one owner): crash
// codes (0xC0000000+) are retried and never verdicts. Green resolves to
// stdout; any other live status throws with its exit code — this suite's
// expectFailure contract.
function runGenerator(root: string, out: string): string {
  const res = spawnGateRetry(GENERATOR, ["--root", root, "--out", out]);
  if (res.status !== null && res.status >= 0xc0000000) {
    throw new Error("generator spawn crashed (NTSTATUS) three times in a row — environment, not a verdict");
  }
  if (res.status === 0) return res.stdout;
  const err = new Error(`generator exited ${String(res.status)}`) as Error & { status: number | null; stderr: string };
  err.status = res.status;
  err.stderr = res.stderr;
  throw err;
}

function expectFailure(root: string, out: string, expected: string, lawNote = ""): string {
  try {
    runGenerator(root, out);
  } catch (err) {
    const e = err as { status?: number; stderr?: string };
    assert.equal(e.status, 1, "generator must exit nonzero");
    assert.ok(e.stderr.includes(expected), `stderr must cite ${expected}${lawNote ? ` (${lawNote})` : ""}: ${e.stderr}`);
    return e.stderr as string;
  }
  assert.fail(`generator should have exited nonzero${lawNote ? ` (${lawNote})` : ""}`);
}

test("REPO emission: the generated census is value-identical to the placement record deleted from cabinets.ts (plus the additive cabinetType) — and byte-identical to the committed generated/game-placements.ts (mutation: nudge any emitted field — the title case, the busy flag, the provenance ref — the REPO-vs-committed comparison reds; this leg IS the drift witness)", () => {
  const dir = fixtureRoot();
  const out = path.join(dir, "emission.ts");
  runGenerator(REPO, out);
  const emitted = readFileSync(out, "utf8");
  const committed = readFileSync(path.join(REPO, "generated", "game-placements.ts"), "utf8");
  assert.equal(emitted, committed, "regenerating the repo history reproduces the committed file byte-for-byte (mutation: make the generator read git order, or stamp a Date — drift gate red)");
  assert.ok(
    emitted.includes('{ volumeId: "cabinet-B0", slotId: "B0", title: "MOON PATROL", screenZones: { attract: "MOON PATROL", next: "NEXT", score: [] }, hue: GLOW_CYAN, marqueeHue: GLOW_MARQUEE, gameId: "moon-patrol", busy: true, cabinetType: "stand-up" }'),
    "the deleted authored record's shape survives field-for-field (mutation: drop cabinetType or change the volumeId law — red here)",
  );
  assert.ok(emitted.includes('import type { CabinetPlacement } from "../core/room/layout.ts";'), "the record type comes from the Layout System's home, not cabinets.ts");
  assert.ok(emitted.includes("export const PLACEMENT_SLOT_REVISION = `${WALL_SLOT_REVISION} + ${PINBALL_SLOT_REVISION}`;"), "slot-config provenance beside the bytes (AD-10)");
  const ref = JSON.parse(readFileSync(path.join(REPO, "arcade-ledger.json"), "utf8"))[0].manifestRef as string;
  assert.ok(emitted.includes(`//   row 1: moon-patrol rev 1 registered ref ${ref} -> B0`), "provenance names the winner row and the slot it claimed (mutation: emit provenance from git log — non-reproducible bytes, red here)");
  assert.equal(emitted.match(/from "\.\.\/\.\.\/games|from "\.\.\/games/g), null, "zero game-code imports in the emitted module (AD-1)");
});

test("fixture: deterministic byte-stable emission; slot assignment follows SEQ ORDER, not id-sorted winners (mutation: derive the fill from validateLedger's id-sorted winners and the two rows swap slots — red here)", () => {
  const dir = fixtureRoot();
  plantManifest(dir, "beta-game", { title: "Beta Run" });
  plantManifest(dir, "alpha", { title: "Alpha" });
  plantLedger(dir, [{ gameId: "beta-game", revision: 1 }, { gameId: "alpha", revision: 1 }]);
  const out = outPath(dir);
  const first = runGenerator(dir, out);
  const bytes = readFileSync(out, "utf8");
  assert.ok(first.includes("emitted 2 placement(s)"));
  assert.match(bytes, /volumeId: "cabinet-B0", slotId: "B0", title: "BETA RUN"/, "the seq-first row fills B0 (history order, AD-10)");
  assert.match(bytes, /volumeId: "cabinet-B1", slotId: "B1", title: "ALPHA"/, "the second fills B1");
  runGenerator(dir, out);
  assert.equal(readFileSync(out, "utf8"), bytes, "byte-identical re-emit (mutation: let the title's raw Manifest case or key order leak, or add a timestamp — the drift gate would false-red every build)");
});

test("refurbished keeps its slot; a removed winner OMITS and its slot returns to the pool for later rows (mutation: keep the removed machine in the census, or let refurbish re-place, and both assertions red)", () => {
  const dir = fixtureRoot();
  plantManifest(dir, "a", { title: "A" });
  plantManifest(dir, "b", { title: "B" });
  plantLedger(dir, [
    { gameId: "a", revision: 1 },
    { gameId: "b", revision: 1 },
    { gameId: "a", revision: 2, op: "refurbished" },
    { gameId: "b", revision: 2, op: "removed" },
  ]);
  const out = outPath(dir);
  runGenerator(dir, out);
  const bytes = readFileSync(out, "utf8");
  assert.ok(bytes.includes('slotId: "B0"'), "a keeps B0 through refurbish (never moves)");
  // The census RECORDS carry no B1 — b's cabinet is gone. (Provenance lines
  // below may legitimately name B1: that is b's row-MOMENT claim, which the
  // next row returned.)
  assert.ok(!bytes.includes('slotId: "B1"'), "b is gone AND no B1 record survives in the census (mutation: keep the removed machine's record in — a ghost cabinet renders, red here)");
  assert.ok(bytes.includes("row 4: b rev 2 removed ref"), "provenance still shows the row — the history is visible, the room is current");
  assert.match(bytes, /row 4: b rev 2 removed ref [0-9a-f]{64} -> slot B1 returned to pool/, "the removal names the slot IT returned (mutation: print the label from the end state — b no longer stands anywhere, and a vague 'removed' line loses the witness, red here)");
  assert.match(bytes, /row 2: b rev 1 registered ref [0-9a-f]{64} -> B1/, "b's registered row states its claim AT ITS MOMENT even though a later row removes b (mutation: derive the claim from the end state — this prints '(no claim: id already standing)', a provenance lie in the shipped bytes, red here)");
});

test("a history whose replay REFUSES (room-full) dies pre-emission with a row-cited message and writes NO output file (FR-17: the room never enters lint-red; the generated file can never describe a red room) (mutation: emit anyway with the refusal logged, or skip the refusal check — an output file exists after the failure leg, red here)", () => {
  const dir = fixtureRoot();
  for (let i = 1; i <= 21; i++) plantManifest(dir, `game-${String(i)}`, { title: `Game ${i}` });
  plantLedger(dir, Array.from({ length: 21 }, (_, i) => ({ gameId: `game-${String(i + 1)}`, revision: 1 })));
  const out = outPath(dir);
  const stderr = expectFailure(dir, out, "room-full", "the 21st claim refuses by name");
  assert.ok(stderr.includes("game-21"), "the refusal cites the refusing id");
  assert.ok(!existsSync(out), "no bytes written when the history refuses (mutation: write before checking refusals — this reds)");
});

test("an invalid ledger or an unreadable Manifest for a claimed id dies with citations, emitting nothing (validateLedger stays the one validator; collectManifestViews is the one view law) (mutation: let the generator parse rows itself instead of importing validateLedger — the tamper leg's message changes and this reds)", () => {
  const dir = fixtureRoot();
  plantManifest(dir, "a");
  plantLedger(dir, [{ gameId: "a", revision: 1, ref: "0".repeat(64) }]);
  const out = outPath(dir);
  expectFailure(dir, out, "manifestRef does not match", "validateLedger's citation rides through the generator");
  assert.ok(!existsSync(out), "nothing emitted onto a tampered history");

  // A HISTORY row (not the live winner) naming an id whose Manifest is gone:
  // validateLedger only obligates live winners — collectManifestViews is the
  // leg that still needs the historical view to replay the row honestly.
  const dir2 = fixtureRoot();
  const man = plantManifest(dir2, "gone");
  const ref = refOf(man);
  rmSync(path.join(dir2, "games", "gone", "manifest.json"));
  mkdirSync(path.join(dir2, "games", "gone"), { recursive: true });
  plantLedger(dir2, [{ gameId: "gone", revision: 1, ref }, { gameId: "gone", revision: 2, op: "removed", ref }]);
  expectFailure(dir2, outPath(dir2), "no Manifest is on disk", "a history row's view is unobtainable — the replay would place blind");
});

test("pinball winner emission: binds P0, hue GLOW_VIOLET, busy 0 omits the busy field, and only the USED glow tokens are imported (fixed order) (mutation: import every token unconditionally — an unused GLOW_CYAN import makes this red; import as the hue is needed — order churn makes bytes drift)", () => {
  const dir = fixtureRoot();
  plantManifest(dir, "pin-one", { title: "Pin One", busy: 0, cabinetType: "pinball" });
  plantLedger(dir, [{ gameId: "pin-one", revision: 1 }]);
  const out = outPath(dir);
  runGenerator(dir, out);
  const bytes = readFileSync(out, "utf8");
  assert.ok(bytes.includes('import { GLOW_MARQUEE, GLOW_VIOLET } from "../core/room/tokens.ts";'), "used tokens only, fixed order");
  assert.ok(!bytes.includes("GLOW_CYAN"), "an unused cyan import is never emitted");
  assert.match(bytes, /slotId: "P0"[\s\S]*?hue: GLOW_VIOLET/, "pinball lands in the corner slot with zone-identity hue");
  assert.ok(!bytes.includes("busy:"), "busy 0 omits the field (mutation: emit busy: false — a byte diff against the law here)");
});

test("sit-down winner emission (DW-85, Story 3.6): a sit-down game claims the next WALL slot, carries hue GLOW_SITDOWN and cabinetType \"sit-down\" in its record, and the emitted import line carries GLOW_SITDOWN in TOKEN_NAMES order between the marquee and the violet — while the stand-up sibling keeps its GLOW_CYAN record byte-identically (mutation: revert layout.ts treatmentHue to the 3.4 two-way ternary — the sit-down record prints hue: GLOW_CYAN and this leg reddens while the pinball leg above stays green; reorder TOKEN_NAMES so GLOW_SITDOWN sorts after GLOW_VIOLET — a future sit-down census churns bytes with the reorder, and the shipped REPO leg pins the current order against that)", () => {
  const dir = fixtureRoot();
  plantManifest(dir, "sitty", { title: "Sitty", cabinetType: "sit-down" });
  plantManifest(dir, "standy", { title: "Standy" });
  plantLedger(dir, [{ gameId: "sitty", revision: 1 }, { gameId: "standy", revision: 1 }]);
  const out = outPath(dir);
  runGenerator(dir, out);
  const bytes = readFileSync(out, "utf8");
  assert.ok(bytes.includes('import { GLOW_CYAN, GLOW_MARQUEE, GLOW_SITDOWN } from "../core/room/tokens.ts";'), "the sit-down glow joins the used-token import in TOKEN_NAMES order — fixed, filtered, no violet (mutation: import every token unconditionally — an unused GLOW_VIOLET import reds here and drifts the shipped bytes)");
  assert.ok(!bytes.includes("GLOW_VIOLET"), "an unused violet import is never emitted");
  assert.ok(
    bytes.includes('{ volumeId: "cabinet-B0", slotId: "B0", title: "SITTY", screenZones: { attract: "SITTY", next: "NEXT", score: [] }, hue: GLOW_SITDOWN, marqueeHue: GLOW_MARQUEE, gameId: "sitty", busy: true, cabinetType: "sit-down" }'),
    "the sit-down record rides the WALL fill (B0, first claim) with the new hue and its cabinetType — deleted-record shape intact (mutation: bind sit-down to the pinball pool — slotId P0, red here)",
  );
  assert.ok(
    bytes.includes('{ volumeId: "cabinet-B1", slotId: "B1", title: "STANDY", screenZones: { attract: "STANDY", next: "NEXT", score: [] }, hue: GLOW_CYAN, marqueeHue: GLOW_MARQUEE, gameId: "standy", busy: true, cabinetType: "stand-up" }'),
    "the stand-up sibling is byte-untouched beside it (the DW-85 branch must not shift any stand-up byte — the REPO leg above pins the same claim on shipped bytes)",
  );
});

test("missing ledger is RED for the generator (build tamper posture — the generated census must derive from a real history; the bootstrap green belongs to layout-lint/append, not here) (mutation: treat a missing ledger as empty history green and emit [] — a fresh checkout's build would silently ship an empty arcade)", () => {
  const dir = fixtureRoot();
  plantManifest(dir, "a");
  expectFailure(dir, outPath(dir), "no ledger file at the repo root");
});

test("usage errors exit 2: --root and --out without values (the gate-script convention) (mutation: default silently to cwd when a flag dangles — a mistyped invocation writes into the wrong tree)", () => {
  for (const flag of ["--root", "--out"]) {
    const res = spawnGateRetry(GENERATOR, [flag]);
    assert.equal(res.status, 2, `${flag} usage exit`);
    assert.ok(res.stderr.includes(`${flag} requires a value`));
  }
});

// ===========================================================================
// Story 3.9 (DW-83's pre-registration tier): the --candidate leg. The append
// ladder runs this generator with `--candidate <gameId>` (and --op for the
// refurbish posture): the virtual row — hashed off the CURRENT on-disk
// Manifest, law in tools/candidate-row.mjs — is virtual-appended as the LAST
// row and replayed through the SAME fill law (the ci/layout-lint candidate
// posture generalized), so the not-yet-registered game's placement bytes
// exist for the character leg pre-append. The committed path stays byte-
// identical to a candidate-free tree (additivity — witness 7's pin: treat
// the candidate as always-present in the committed winner scan and the
// committed-vs-candidate-free equality below reddens in the same edit that
// reddens the pre-append `git diff --exit-code -- generated/` witness).
// ===========================================================================

function runCandidatePlacements(root: string, id: string, extraArgs: string[] = []): string {
  const res = spawnGateRetry(GENERATOR, ["--root", root, "--candidate", id, ...extraArgs, "--out", outPath(root)]);
  if (res.status !== null && res.status >= 0xc0000000) {
    throw new Error("candidate placement run crashed (NTSTATUS) three times in a row — environment, not a verdict");
  }
  if (res.status === 0) return res.stdout;
  const err = new Error(`candidate placement run exited ${String(res.status)}`) as Error & { status: number | null; stderr: string };
  err.status = res.status;
  err.stderr = res.stderr;
  throw err;
}

test("candidate registered: the not-yet-registered game takes the NEXT free slot through the same fill law, its provenance row carries the ref the append will land, and the committed path stays byte-identical to a candidate-free tree (mutation: splice the candidate into the committed scan as always-present — the committed-vs-candidate-free byte equality reddens here, and the pre-append `git diff --exit-code -- generated/` witness reddens with it; drop the splice and the layout-lint/l1 legs in the append never saw this game's bytes at all)", () => {
  const dir = fixtureRoot();
  plantManifest(dir, "a", { title: "A" });
  plantLedger(dir, [{ gameId: "a", revision: 1 }]);
  const candManifest = plantManifest(dir, "b", { title: "Bee" });

  // Committed posture: b stands on disk with NO row — a folder is not a
  // registration; the placement history derives from the ledger alone.
  runGenerator(dir, outPath(dir));
  const committed = readFileSync(outPath(dir), "utf8");
  assert.ok(!committed.includes("BEE"), "no row, no --candidate: the on-disk game is NOT placed (AD-11: the census is a function of the ledger)");

  // Candidate posture: the virtual row is the LAST row through the fill.
  const stdout = runCandidatePlacements(dir, "b");
  assert.match(stdout, /emitted 2 placement\(s\) from 2 ledger row\(s\)/, "the virtual row joins the replay count");
  const cand = readFileSync(outPath(dir), "utf8");
  assert.ok(
    cand.includes('{ volumeId: "cabinet-B1", slotId: "B1", title: "BEE", screenZones: { attract: "BEE", next: "NEXT", score: [] }, hue: GLOW_CYAN, marqueeHue: GLOW_MARQUEE, gameId: "b", busy: true, cabinetType: "stand-up" }'),
    "the candidate takes the next free slot (same fill law, ascending index — AD-10; mutation: place candidates before the committed rows and the never-move witness shifts the standing id, red here)",
  );
  assert.match(
    cand,
    new RegExp(`//   row 2: b rev 1 registered ref ${refOf(candManifest)} -> B1`),
    "the provenance row carries the ref hashed off the CURRENT on-disk Manifest — the exact hash the append will land (AD-9 content-addressing pre-registration)",
  );

  // Additivity: committed emission WITH the candidate dir on disk == the
  // emission from a tree without it, byte-for-byte.
  const dir2 = fixtureRoot();
  plantManifest(dir2, "a", { title: "A" });
  plantLedger(dir2, [{ gameId: "a", revision: 1 }]);
  runGenerator(dir2, outPath(dir2));
  assert.equal(
    readFileSync(outPath(dir2), "utf8"),
    committed,
    "the committed path's bytes do not move when an unregistered game sits on disk (additivity — the drift witness stands on exactly this equality)",
  );
});

test("candidate refurbished (the ladder's refurbish posture): the virtual row REPLACES the standing winner — the slot is KEPT, not re-claimed — the in-flight Manifest hash rides the provenance, and the committed path reddens on the drift while the candidate run greens on the validator's exemption", () => {
  const dir = fixtureRoot();
  const rev1 = plantManifest(dir, "a", { title: "A" });
  plantLedger(dir, [{ gameId: "a", revision: 1, ref: refOf(rev1) }]);
  // The refurbish edit lands first (the 3.8 flow): on-disk drifts ahead.
  plantManifest(dir, "a", { title: "A Two" });
  const rev2 = JSON.parse(readFileSync(path.join(dir, "games", "a", "manifest.json"), "utf8"));
  expectFailure(dir, outPath(dir), "manifestRef does not match", "committed path: the in-flight edit IS drift until the row lands — strict, as always");

  runCandidatePlacements(dir, "a", ["--op", "refurbished"]);
  const bytes = readFileSync(outPath(dir), "utf8");
  assert.equal((bytes.match(/volumeId: "cabinet-B\d"/g) ?? []).length, 1, "exactly one placement record — the refurbish claims nothing and adds nothing (mutation: virtual-append a `registered` op instead and the standing id re-claims a SECOND slot, red here)");
  assert.ok(bytes.includes('slotId: "B0", title: "A TWO"'), "the standing id keeps slot B0 and rides the in-flight Manifest's title (never-move + highest wins, AD-10/AD-9)");
  assert.match(
    bytes,
    new RegExp(`//   row 2: a rev 2 refurbished ref ${refOf(rev2)} -> \\(no claim: id already standing\\)`),
    "the virtual row's provenance states the KEEP at the standing slot — same slotId, no claim (DW-86's other half pre-append)",
  );
});

test("candidate CLI postures: bootstrap (no ledger file) places the candidate alone; a non-registered op on a bootstrap id refuses with the DW-86 tie BEFORE any byte; an unreadable candidate Manifest dies pre-emission citing the candidate law; a bad --op exits 2 (mutation: treat a missing ledger as an empty committed history and the bootstrap refusal loses its 'no committed history exists at all' citation — layout-lint and this generator would answer the bootstrap question differently, red here)", () => {
  // Bootstrap: no arcade-ledger.json — the candidate row alone is the room.
  const dir = fixtureRoot();
  plantManifest(dir, "solo", { title: "Solo" });
  runCandidatePlacements(dir, "solo");
  const boot = readFileSync(outPath(dir), "utf8");
  assert.ok(boot.includes('slotId: "B0", title: "SOLO"'), "no history at all + candidate: the virtual row alone fills the first slot (the layout-lint bootstrap posture, mirrored — the validator has nothing to validate; this is NOT vacuous, the row exists)");

  const dir2 = fixtureRoot();
  plantManifest(dir2, "solo", { title: "Solo" });
  const out2 = outPath(dir2);
  let threw = false;
  try {
    runCandidatePlacements(dir2, "solo", ["--op", "removed"]);
  } catch (err) {
    threw = true;
    const e = err as { status?: number; stderr?: string };
    assert.equal(e.status, 1, "a bootstrap tree has no slot to release");
    assert.ok(e.stderr.includes("no committed history exists at all"), `the DW-86 op-history tie generalized:\n${e.stderr}`);
  }
  assert.ok(threw, "the bootstrap refurbish/remove refusal must fire");
  assert.ok(!existsSync(out2), "refusal emits nothing");

  // Unreadable candidate Manifest — the row hashes the on-disk Manifest or
  // nothing at all.
  const dir3 = fixtureRoot();
  plantManifest(dir3, "a");
  plantLedger(dir3, [{ gameId: "a", revision: 1 }]);
  const out3 = outPath(dir3);
  try {
    runCandidatePlacements(dir3, "ghost");
    assert.fail("a candidate without an on-disk Manifest must die");
  } catch (err) {
    const e = err as { status?: number; stderr?: string };
    assert.equal(e.status, 1);
    assert.ok(e.stderr.includes("candidate row (ghost): games/ghost/manifest.json unreadable"), `the citation names the candidate law (tools/candidate-row.mjs):\n${e.stderr}`);
  }
  assert.ok(!existsSync(out3), "pre-emission death — nothing written");

  // Usage: the op vocabulary is checked before the row is built.
  const badOp = spawnGateRetry(GENERATOR, ["--root", dir3, "--candidate", "a", "--op", "squashed", "--out", out3]);
  assert.equal(badOp.status, 2, "--op outside registered|refurbished|removed is a usage error, never a verdict");
  assert.ok(badOp.stderr.includes("--op must be one of: registered, refurbished, removed"));
});
