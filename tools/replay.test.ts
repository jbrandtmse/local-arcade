// Story 3.12 AC1/AC3/AC4/AC8 CLI legs: the exit-code + localized-output law
// of tools/replay.mjs (AC1 witness tier: "poison ONE recorded stateHashes
// entry → the CLI output names exactly that sample's tick and exits 1";
// epics:755). The fixture recordings are COMMITTED (verification law:
// `node tools/replay.mjs <fixture>` exit 0 is a loop command) and every
// tamper leg copies the fixture into a temp tree at run time — the committed
// bytes stay pristine. Fixture provenance: produced by the same
// production-order recording rig core/contract/replayer.test.ts drives;
// their bundleRef equals the CURRENT BUNDLE_REF (identity law: read the
// imported constant, never a hardcoded hex — 3.12 ruling 10), so this suite
// re-greens whenever the regen law shifts the constant.
//
// AD-1 leg: depcheck.mjs walks only core/ + games/** (its scan root), so the
// witness-4 half that plants a `games/` import in the CLI is pinned HERE —
// tools/replay.mjs reaches sims only through generated/game-registry.ts,
// scanned as source text (the GAP-A stripped-scan idiom).
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { BUNDLE_REF } from "../generated/build-identity.ts";

const REPO = path.resolve(import.meta.dirname, "..");
const CLI = path.join(REPO, "tools", "replay.mjs");
const FIX_CLEAN = path.join(REPO, "tools", "fixtures", "replay-moon-patrol-clean.rec.json");
const FIX_FAULTED = path.join(REPO, "tools", "fixtures", "replay-moon-patrol-faulted.rec.json");

const TMP = mkdtempSync(path.join(tmpdir(), "replay-cli-"));
after(() => rmSync(TMP, { recursive: true, force: true }));

function runCli(args: string[]): { status: number; out: string } {
  const res = spawnSync(process.execPath, [CLI, ...args], { cwd: REPO, encoding: "utf8" });
  return { status: res.status ?? -1, out: `${res.stdout ?? ""}${res.stderr ?? ""}` };
}

/** Copy a committed fixture, mutate the parsed row, write to the temp tree,
 * return the temp path (the fixture bytes on disk stay pristine). */
function tamperedCopy(src: string, name: string, mutate: (row: Record<string, unknown>) => void): string {
  const row = JSON.parse(readFileSync(src, "utf8")) as Record<string, unknown>;
  mutate(row);
  const file = path.join(TMP, name);
  writeFileSync(file, JSON.stringify(row), "utf8");
  return file;
}

function fixtureRow(src: string): Record<string, unknown> {
  return JSON.parse(readFileSync(src, "utf8")) as Record<string, unknown>;
}

// --- fixture identity (regen law, ruling 10) --------------------------------

test("fixture identity: both committed fixtures carry bundleRef == the imported BUNDLE_REF constant (no witness hardcodes the hex; regen re-anchors by regenerating the fixture)", () => {
  assert.equal(fixtureRow(FIX_CLEAN).bundleRef, BUNDLE_REF);
  assert.equal(fixtureRow(FIX_FAULTED).bundleRef, BUNDLE_REF);
});

// --- AC1: exit 0 clean; tampered row localizes the exact tick ---------------

test("AC1: the clean fixture replays exit 0 with every recorded hash matched (baseline anchor + periodic + final re-presented at the seal tick)", () => {
  const res = runCli([FIX_CLEAN]);
  assert.equal(res.status, 0, `clean fixture must exit 0:\n${res.out}`);
  const row = fixtureRow(FIX_CLEAN);
  const samples = row.stateHashes as { tick: number }[];
  const lastTick = samples[samples.length - 1]!.tick;
  assert.match(res.out, /reproduced/);
  assert.ok(
    res.out.includes(`end at tick ${String(lastTick)}`),
    `the success line names the sealed end tick (${String(lastTick)}):\n${res.out}`,
  );
  assert.equal(samples[0]!.tick, row.openTick, "the committed fixture keeps its baseline anchor at openTick");
});

test("AC1 witness (mutation #1 at the CLI tier): poison ONE periodic hash → exit 1 and the output NAMES exactly that sample's tick with expected/actual hashes", () => {
  const row = fixtureRow(FIX_CLEAN);
  const samples = row.stateHashes as { tick: number; hash: string }[];
  const target = samples[2]!; // a periodic sample, not the baseline anchor
  const original = target.hash;
  const poison = (original[0] === "0" ? "1" : "0") + original.slice(1);
  const file = tamperedCopy(FIX_CLEAN, "poisoned.rec.json", (r) => {
    (r.stateHashes as { tick: number; hash: string }[])[2]!.hash = poison;
  });
  const res = runCli([file]);
  assert.equal(res.status, 1, `a poisoned row must exit 1:\n${res.out}`);
  assert.ok(
    res.out.includes(`first differing cycle ${String(target.tick)}:`),
    `output must name the poisoned sample's tick (${String(target.tick)}):\n${res.out}`,
  );
  assert.ok(res.out.includes(`expected ${poison}`), "expected = the poisoned recorded hash");
  assert.ok(res.out.includes(`actual ${original}`), "actual = the re-driven wrapper hash");
});

test("AC3 at the CLI tier: seed off by one → exit 1, localized (the first comparison that catches the fork names its tick)", () => {
  const file = tamperedCopy(FIX_CLEAN, "seed-plus-one.rec.json", (r) => {
    r.seed = (r.seed as number) + 1;
  });
  const res = runCli([file]);
  assert.equal(res.status, 1);
  assert.match(res.out, /first differing cycle \d+: expected [0-9a-f]+ actual [0-9a-f]+/, `seed fork localizes:\n${res.out}`);
});

function moveAxis(controls: unknown): number {
  const axes = (controls as { axes?: { move?: number } } | undefined)?.axes;
  return typeof axes?.move === "number" ? axes.move : 0;
}

test("I/O matrix at the CLI tier: a SHIFTED change tick → exit 1 naming the first differing cycle (the change stream is part of the replayed identity)", () => {
  const row = fixtureRow(FIX_CLEAN);
  const changes = row.inputChanges as { tick: number; controls: unknown }[];
  assert.ok(changes.length > 8, "the clean fixture carries input churn — this leg needs it");
  assert.equal(changes[0]!.tick, row.openTick, "the fixture keeps the openTick-stamped entry (it seeds the first sim-tick's controls — the moon-patrol sim reads c.axes, so the replay must never start on {})");
  // Shift the first change that actually FLIPS the move axis: its controls
  // land a half-cadence late, so the stretch after it is driven with the
  // PREVIOUS change's axes — a real fork the next sample has to catch.
  // (Shifting a button-pulse-only change would be a no-op witness: the
  // move stream stays identical and the sim would honestly exit 0.)
  let idx = -1;
  for (let i = 1; i < changes.length; i += 1) {
    if (moveAxis(changes[i]!.controls) !== moveAxis(changes[i - 1]!.controls)) { idx = i; break; }
  }
  assert.ok(idx > 0, "the clean fixture's churn flips the move axis — this leg needs that");
  const moved = changes[idx]!;
  const file = tamperedCopy(FIX_CLEAN, "shifted-change.rec.json", (r) => {
    (r.inputChanges as { tick: number; controls: unknown }[])[idx]!.tick = moved.tick + 30;
  });
  const res = runCli([file]);
  assert.equal(res.status, 1);
  assert.match(res.out, /first differing cycle \d+:/, `shifted change localizes:\n${res.out}`);
});

// --- AC8: stale posture + malformed parse law at the CLI seam ---------------

test("AC8: a stale bundleRef REFUSES exit 1 naming BOTH refs and drives NOTHING; --stale-ok drives anyway and still reproduces", () => {
  const fake = "0".repeat(64);
  const file = tamperedCopy(FIX_CLEAN, "stale.rec.json", (r) => {
    r.bundleRef = fake;
  });
  const refused = runCli([file]);
  assert.equal(refused.status, 1);
  assert.match(refused.out, /stale recording/, "the refusal names itself");
  assert.ok(refused.out.includes(fake) && refused.out.includes(BUNDLE_REF), "the refusal names recording.bundleRef AND current BUNDLE_REF");
  const overridden = runCli([file, "--stale-ok"]);
  assert.equal(overridden.status, 0, `--stale-ok drives the same-build content anyway:\n${overridden.out}`);
  assert.match(overridden.out, /stale-ok/, "the override announces itself before the drive");
  assert.match(overridden.out, /reproduced/);
});

test("AC8: malformed recording JSON → CLI exit 1 with the parse law (ring tolerant-reader idiom — refused, never half-read)", () => {
  const file = path.join(TMP, "broken.rec.json");
  writeFileSync(file, "{ not json {{{", "utf8");
  const res = runCli([file]);
  assert.equal(res.status, 1);
  assert.match(res.out, /malformed recording JSON/);
});

test("CR hang law at the CLI tier: a fault marker tampered to a non-integer tick (JSON 1e400 parses to Infinity) REFUSES exit 1 with the integer law and NEVER loads into the unbounded end-search (CR hang witness: before the load law landed this exact row spun the shipped CLI >15 s with no output — status null/ETIMEDOUT; the spawn below carries a hard timeout so a regression fails LOUD, never hangs the suite)", () => {
  const file = path.join(TMP, "fault-tick-infinite.rec.json");
  writeFileSync(file, readFileSync(FIX_FAULTED, "utf8").replace('"tick": 130', '"tick": 1e400'), "utf8");
  const res = spawnSync(process.execPath, [CLI, file], { cwd: REPO, encoding: "utf8", timeout: 15_000 });
  assert.equal(res.signal ?? null, null, "the CLI must terminate on its own — a killed spawn (signal set) IS the unbounded end-search this load law refuses");
  assert.equal(res.status, 1);
  assert.match(`${res.stdout ?? ""}${res.stderr ?? ""}`, /must be a non-negative integer/);
});

test("AC8/usage: no recording file and a doubled positional are both exit 1 (the CLI is exit 0/1 per the Code Map — no third code)", () => {
  const none = runCli([]);
  assert.equal(none.status, 1);
  assert.match(none.out, /no recording file given/);
  const two = runCli([FIX_CLEAN, FIX_FAULTED]);
  assert.equal(two.status, 1);
  assert.match(two.out, /exactly one recording file/);
});

// --- fault-sealed fixture: the marker re-fire law at the CLI tier -----------

test("AC2 at the CLI tier: the fault-sealed fixture's marker moon-patrol.tick#3 does NOT re-fire on the shipped sim (which never throws) → exit 1 naming the recorded marker {tick, errorId}", () => {
  const row = fixtureRow(FIX_FAULTED);
  const fault = row.fault as { tick: number; errorId: string };
  assert.equal(fault.errorId, "moon-patrol.tick#3");
  const res = runCli([FIX_FAULTED]);
  assert.equal(res.status, 1);
  assert.match(res.out, /fault marker NOT reproduced/);
  assert.ok(
    res.out.includes(`${fault.errorId} at tick ${String(fault.tick)}`),
    `the not-reproduced line names the recorded marker:\n${res.out}`,
  );
  assert.match(res.out, /the re-drive fired no fault/);
  assert.ok(!/first differing cycle/.test(res.out), "the samples all matched — the ONLY failure is the silent marker");
});

test("AC2 (I/O matrix, CLI tier): same faulted fixture with a shifted poison AFTER the marker — still exit 1, still localized (mismatch legs never vacuous)", () => {
  const file = tamperedCopy(FIX_FAULTED, "faulted-poisoned.rec.json", (r) => {
    const samples = r.stateHashes as { tick: number; hash: string }[];
    const t = samples[1]!;
    t.hash = (t.hash[0] === "0" ? "1" : "0") + t.hash.slice(1);
  });
  const res = runCli([file]);
  assert.equal(res.status, 1);
  assert.match(res.out, /first differing cycle \d+:/);
});

// --- AD-1: the sealed build's registry is the only sim surface --------------

test("AC4 witness-4 half (the depcheck scope gap): tools/replay.mjs imports NO games/** specifier — sims are reached only through generated/game-registry.ts (depcheck walks core/ + games/** only, so this CLI-side leg is the pin)", () => {
  const src = readFileSync(CLI, "utf8");
  const specs = [...src.matchAll(/from\s+"([^"]+)"/g)].map((m) => m[1]!);
  assert.ok(specs.some((s) => s.includes("generated/game-registry")), "the registry import is present");
  for (const spec of specs) {
    assert.doesNotMatch(spec, /(?:^|[\\/])games(?:[\\/]|$)/, `CLI imports games/** directly: "${spec}"`);
  }
});

test("AC4: an unknown gameId refuses at the registry boundary — no sim is fabricated for it", () => {
  const file = tamperedCopy(FIX_CLEAN, "unknown-game.rec.json", (r) => {
    r.gameId = "phantom-cabinet";
  });
  const res = runCli([file]);
  assert.equal(res.status, 1);
  assert.match(res.out, /no registry entry for gameId "phantom-cabinet"/);
});
