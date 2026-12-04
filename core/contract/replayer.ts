// Core replayer (AD-2 record/replay core at the contract seam, Story 3.12):
// the ONE harness every replay driver rides — the headless CLI
// (tools/replay.mjs), the in-room service (core/replay.ts), and the test
// tiers. It re-drives a RunRecording through the UNTOUCHED contract wrapper:
// recorded seed VERBATIM (AD-4 — no derivedSeed/kernelSeed re-derivation
// anywhere in this file), every compared hash the wrapper's stateHash (AD-5),
// zero game cooperation (the sim is reached only through createGameInstance,
// wrapper.ts:177).
//
// Tick law (AD-3, the capture-first law of recorder.ts:16–23 formalized at
// the seam — recorder.test.ts:172's convention promoted to shipped code):
// every change stamped <= s is applied BEFORE sim-tick s; the openTick
// baseline anchors the start and matches the state right after mode entry;
// the periodic samples land at their stamped tick — in PRODUCTION loop order
// (loop.ts ticks instances before systems, the recorder system first) the
// capture at tick s samples the state right AFTER sim-tick s, so the
// comparison runs after re-drive tick s (the alignment recorder.test.ts's
// rig pins per its own capture order; the shipped drive consumes product
// recordings, which carry the production alignment).
//
// Fault law (AD-26, 3.12 Decided 5): a fault-sealed recording re-fires its
// marker through a replayer-OWNED supervisor whose counter is pre-seeded to
// (recorded marker counter − 1), so the firing's errorId re-emits
// BYTE-IDENTICALLY — the format stays single-sourced at supervisor.ts:88,
// this file never re-derives ids. No fault here ever reaches a room's fault
// consumer (this supervisor is local; its onFault is internal).
//
// Runtime-safe (AD-18/AD-20/AD-21): this module ships in the sealed bundle —
// zero `node:` imports, zero outbound, zero git/fs; BUNDLE_REF is the baked
// generated constant (AD-26 identity law), read never computed.

import { createGameInstance, type InstanceMode, type SimFactory } from "./wrapper.ts";
import { createSupervisor } from "../supervisor.ts";
import { BUNDLE_REF } from "../../generated/build-identity.ts";

/** dt handed to every sim — loop.TICK_DT's value; the wrapper's dt guard
 * (wrapper.ts) is the authority, and core/contract imports nothing upward
 * from core/loop.ts (AD-1 layering). */
const TICK_DT = 1 / 60;

/** The recording shape the replayer consumes — structurally the recorder's
 * RunRecording (recorder.ts:63) minus its optionality assumptions: load
 * validates, replay trusts. bootEpoch rides the DW-106 triple but re-drive
 * IGNORES it (recordings from any boot replay identically). */
export interface ReplayRecording {
  gameId: string;
  bundleRef: string;
  seed: number;
  mode: InstanceMode;
  openTick: number;
  bootEpoch?: string;
  inputChanges: { tick: number; controls: Record<string, unknown> }[];
  stateHashes: { tick: number; hash: string }[];
  finalStateHash: string;
  fault?: { tick: number; errorId: string; lastGoodHash: string };
  overBudget?: boolean;
}

export interface LoadOptions {
  /** Builder cross-build posture (3.12 ruling 6): drive a recording whose
   * bundleRef differs from the current BUNDLE_REF anyway. The load law
   * without this flag REFUSES — a stale recording proves nothing about the
   * served build (3.11 ruling 1). */
  staleOk?: boolean;
}

function refuse(message: string): never {
  throw new Error(`replay: ${message}`);
}

const MODES: readonly string[] = ["attract", "autoplay", "play"];

/** Load-and-validate one recording's JSON bytes (the ring's tolerant-reader
 * law at the CLI seam: malformed input is REFUSED with a parse message,
 * never half-read). Shape checks are exhaustive because a tampered row must
 * diverge LOUDLY at a tick, not silently at load. */
export function loadRecording(raw: string, opts: LoadOptions = {}): ReplayRecording {
  let doc: unknown;
  try {
    doc = JSON.parse(raw);
  } catch {
    refuse("malformed recording JSON — the value does not parse (ring tolerant-reader law: refused, never half-read)");
  }
  if (doc === null || typeof doc !== "object" || Array.isArray(doc)) {
    refuse("malformed recording — expected one JSON object (the ring row shape)");
  }
  const r = doc as Record<string, unknown>;
  if (typeof r.gameId !== "string" || r.gameId.length === 0) refuse("malformed recording — gameId missing");
  if (typeof r.bundleRef !== "string" || r.bundleRef.length === 0) refuse("malformed recording — bundleRef missing");
  if (typeof r.seed !== "number" || !Number.isFinite(r.seed)) refuse("malformed recording — seed missing");
  if (typeof r.mode !== "string" || !MODES.includes(r.mode)) refuse(`malformed recording — mode "${String(r.mode)}" is not attract|autoplay|play (wrapper.ts:152's 3-member union)`);
  if (typeof r.openTick !== "number" || !Number.isInteger(r.openTick) || r.openTick < 0) refuse("malformed recording — openTick missing");
  if (r.bootEpoch !== undefined && typeof r.bootEpoch !== "string") refuse("malformed recording — bootEpoch must be a string");
  if (!Array.isArray(r.inputChanges)) refuse("malformed recording — inputChanges missing");
  for (const c of r.inputChanges as unknown[]) {
    if (c === null || typeof c !== "object") refuse("malformed recording — an inputChanges entry is not an object");
    const e = c as Record<string, unknown>;
    if (typeof e.tick !== "number" || !Number.isInteger(e.tick)) refuse("malformed recording — an inputChanges entry has a non-integer tick");
    if (e.controls === null || typeof e.controls !== "object") refuse("malformed recording — an inputChanges entry has no controls object");
  }
  if (!Array.isArray(r.stateHashes) || r.stateHashes.length === 0) refuse("malformed recording — stateHashes missing (every recording carries the openTick baseline anchor)");
  for (const h of r.stateHashes as unknown[]) {
    if (h === null || typeof h !== "object") refuse("malformed recording — a stateHashes entry is not an object");
    const e = h as Record<string, unknown>;
    if (typeof e.tick !== "number" || !Number.isInteger(e.tick)) refuse("malformed recording — a stateHashes entry has a non-integer tick");
    if (typeof e.hash !== "string" || e.hash.length === 0) refuse("malformed recording — a stateHashes entry has no hash");
  }
  const rec = r as unknown as ReplayRecording;
  if (rec.stateHashes[0]!.tick !== rec.openTick) {
    refuse(`malformed recording — the first sample must anchor openTick (stateHashes[0].tick ${String(rec.stateHashes[0]!.tick)} != openTick ${String(rec.openTick)})`);
  }
  if (typeof rec.finalStateHash !== "string") refuse("malformed recording — finalStateHash missing");
  if (rec.fault !== undefined) {
    const f = rec.fault as unknown as Record<string, unknown>;
    if (f === null || typeof f !== "object" || typeof f.tick !== "number" || typeof f.errorId !== "string" || typeof f.lastGoodHash !== "string") {
      refuse("malformed recording — the fault marker is not {tick, errorId, lastGoodHash}");
    }
    // Every other tick field in a row obeys the non-negative-integer law
    // (openTick and both change/sample streams above); the fault marker must
    // too because its tick IS the drive's end-bound (replayRecording and
    // core/replay.ts bound a fault row at the marker). A JSON 1e400 parses
    // to Infinity and would send the end search spinning forever — CR hang
    // witness: the shipped CLI ran >15 s without output on such a row.
    const ft = f.tick as number;
    if (!Number.isInteger(ft) || ft < 0) {
      refuse("malformed recording — the fault marker's tick must be a non-negative integer (the end-bound would not terminate)");
    }
  }
  if (rec.overBudget !== undefined && typeof rec.overBudget !== "boolean") refuse("malformed recording — overBudget must be a boolean");
  // Freshness posture (3.12 AC8/Decided 6): bundleRef is the bundle's
  // content address — a mismatch proves the recording belongs to a
  // different build, so load REFUSES unless the caller opts in.
  if (rec.bundleRef !== BUNDLE_REF && opts.staleOk !== true) {
    refuse(`stale recording — recording.bundleRef ${rec.bundleRef} != current BUNDLE_REF ${BUNDLE_REF} (pass stale-ok to drive anyway)`);
  }
  return rec;
}

export interface ReplayDivergence {
  /** The FIRST cycle whose live hash differs — AD-26 localization
   * ("periodic hashes localize divergence", epics:755), never a bare
   * verdict. */
  tick: number;
  expected: string;
  actual: string;
}

export interface ReplayFaultReport {
  /** The recorded marker, verbatim. */
  expected: { tick: number; errorId: string };
  /** What the re-drive actually fired (only if it fired at all). */
  fired?: { tick: number; errorId: string };
  match: boolean;
}

export type ReplayEndReason =
  | "final" // clean seal: the final hash re-presented at/after the prefix end
  | "budget" // truncated seal: same law, the row is marked overBudget
  | "marker" // fault seal: the marker re-fired at {tick, errorId}
  | "diverged" // a baseline/periodic mismatch ended the drive
  | "not-ended"; // no final match within the drive bound

export interface ReplayResult {
  ok: boolean;
  gameId: string;
  /** The tick the drive ended at (null when it never reached an end). */
  endTick: number | null;
  endReason: ReplayEndReason;
  firstDivergence?: ReplayDivergence;
  /** baseline + every matched periodic sample. */
  samplesCompared: number;
  /** EVERY hash the drive matched, in tick order — the DW-7 cross-engine
   * comparison rides this list (both engines must produce the IDENTICAL
   * list, equal to the recording's own stateHashes, for one and the same
   * recording: epics:756 "the replay harness must prove both engines
   * agree"). */
  samples: { tick: number; hash: string }[];
  fault?: ReplayFaultReport;
}

/** The clean/budget end-search scan bound (a LABELLED PLACEHOLDER — the
 * recording carries no seal tick, so the end is found by re-presenting the
 * final hash; this bounds the scan for corrupted rows that never re-present
 * it). Exported so the in-room service (core/replay.ts) drives the SAME
 * bound — one end law, never two. */
export const DEFAULT_END_SCAN_TICKS = 65_536;

export interface ReplayOptions {
  /** Overrides the scan bound (tests; production uses
   * {@link DEFAULT_END_SCAN_TICKS}). */
  maxEndTick?: number;
}

/** Parse the deterministic counter out of a recorded errorId
 * (`${gameId}.${hook}#${counter}`, supervisor.ts:88) — to PRE-SEED the
 * re-drive supervisor, never to re-format an id (3.11 ruling 8: the format
 * stays single-sourced at the supervisor). */
function markerCounter(errorId: string): number | undefined {
  const m = /#(\d+)$/.exec(errorId);
  return m ? Number(m[1]) : undefined;
}

/** The supervisor counter-start a re-drive needs for one recorded marker
 * (exported so the in-room service (core/replay.ts) pre-seeds IDENTICALLY —
 * one counter law, never two). No marker → a plain 0 start. */
export function replayCounterStart(errorId: string | undefined): number {
  return errorId === undefined ? 0 : (markerCounter(errorId) ?? 1) - 1;
}

/** Re-drive one validated recording: instantiate the sim fresh on the
 * RECORDED seed (AD-4 verbatim — the seed is the resolved value the run
 * entered with, never a re-derived one), re-enter the recorded mode, and
 * walk the capture-first loop comparing wrapper hashes at every recorded
 * sample. Returns the localized result; never throws for data reasons
 * (mismatches are reported, malformed data is load's job). */
export function replayRecording(
  createSim: SimFactory,
  rec: ReplayRecording,
  opts: ReplayOptions = {},
): ReplayResult {
  // The construction seed is VERBATIM law (AD-4) AND live law: the
  // autoplay/play hooks below re-seed the instance with the same recorded
  // value (wrapper.ts's autoplay()/play() call rng.reseed(seed)), but
  // attract() re-seeds NOTHING — for an attract-sealed run this argument is
  // the instance's only rng path, so it is pinned, never a dead argument
  // (the attract-tier legs here reddened when a CR plant pinned it to a
  // constant).
  const inst = createGameInstance(createSim, rec.seed);
  if (rec.mode === "attract") inst.attract();
  else if (rec.mode === "autoplay") inst.autoplay(rec.seed);
  else inst.play(rec.seed);

  const baseline = rec.stateHashes[0]!;
  if (baseline.tick !== rec.openTick) {
    // loadRecording validated this; reaching it from a hand-built object is
    // a programming error, not tampering.
    throw new Error(`replay: unvalidated recording (stateHashes[0].tick ${String(baseline.tick)} != openTick ${String(rec.openTick)})`);
  }
  let samplesCompared = 0;
  const samples: { tick: number; hash: string }[] = [];
  const firstHash = inst.stateHash();
  if (firstHash !== baseline.hash) {
    return {
      ok: false,
      gameId: rec.gameId,
      endTick: rec.openTick,
      endReason: "diverged",
      firstDivergence: { tick: rec.openTick, expected: baseline.hash, actual: firstHash },
      samplesCompared,
      samples,
    };
  }
  samplesCompared = 1;
  samples.push({ tick: baseline.tick, hash: baseline.hash });
  let lastMatchedHash = baseline.hash;

  const changes = [...rec.inputChanges].sort((a, b) => a.tick - b.tick);
  const sampleByTick = new Map(rec.stateHashes.map((h) => [h.tick, h.hash]));
  let prefixEnd = rec.openTick;
  for (const h of rec.stateHashes) if (h.tick > prefixEnd) prefixEnd = h.tick;
  for (const c of changes) if (c.tick > prefixEnd) prefixEnd = c.tick;

  // The marker counter pre-seed (AC2): the re-drive's supervisor starts at
  // (recorded counter − 1) so the firing at the marker tick re-emits the
  // recorded errorId byte-identically. Its onFault consumer stays LOCAL —
  // headless replay touches no room's fault ledger.
  const recorded = rec.fault ? { tick: rec.fault.tick, errorId: rec.fault.errorId } : undefined;
  const preSeed = replayCounterStart(recorded?.errorId);
  const supervisor = createSupervisor(undefined, preSeed);

  let ci = 0;
  let controls: Record<string, unknown> = {};
  let fired: { tick: number; errorId: string } | undefined;
  const endBound = recorded ? recorded.tick : prefixEnd + (opts.maxEndTick ?? DEFAULT_END_SCAN_TICKS);

  for (let s = rec.openTick + 1; s <= endBound; s += 1) {
    while (ci < changes.length && changes[ci]!.tick <= s) {
      controls = changes[ci]!.controls;
      ci += 1;
    }
    const inv = supervisor.invoke({
      tick: s,
      gameId: rec.gameId,
      hook: "tick",
      call: () => inst.tick(TICK_DT, { controls }),
    });
    if (!inv.ok && inv.fault) {
      fired = { tick: s, errorId: inv.fault.errorId };
      break;
    }
    const sample = sampleByTick.get(s);
    if (sample !== undefined) {
      const actual = inst.stateHash();
      if (actual !== sample) {
        return {
          ok: false,
          gameId: rec.gameId,
          endTick: s,
          endReason: "diverged",
          firstDivergence: { tick: s, expected: sample, actual },
          samplesCompared,
          samples,
          ...(recorded ? { fault: { expected: recorded, fired: undefined, match: false } } : {}),
        };
      }
      samplesCompared += 1;
      samples.push({ tick: s, hash: actual });
      lastMatchedHash = actual;
    }
    // Clean / truncated end law: the recording carries no seal tick, so the
    // sealed end is the first state at/after the recorded prefix end that
    // re-presents finalStateHash (production seal sampled it live right
    // after the seal tick — the same alignment as the periodic samples).
    if (!recorded && s >= prefixEnd && inst.stateHash() === rec.finalStateHash) {
      return {
        ok: true,
        gameId: rec.gameId,
        endTick: s,
        endReason: rec.overBudget === true ? "budget" : "final",
        samplesCompared,
        samples,
      };
    }
  }

  if (recorded) {
    const match = fired !== undefined && fired.tick === recorded.tick && fired.errorId === recorded.errorId;
    // A fault seal's finalStateHash IS its lastGoodHash (recorder.ts onFault)
    // — the last hash the re-drive matched must be it (the segment between
    // that sample and the fault tick is input-only).
    const goodHashOk = rec.finalStateHash === "" || rec.finalStateHash === lastMatchedHash;
    return {
      ok: match && goodHashOk,
      gameId: rec.gameId,
      endTick: match ? fired!.tick : (fired?.tick ?? null),
      endReason: match ? "marker" : "diverged",
      samplesCompared,
      samples,
      fault: { expected: recorded, fired, match },
    };
  }
  return {
    ok: false,
    gameId: rec.gameId,
    endTick: null,
    endReason: "not-ended",
    samplesCompared,
    samples,
  };
}
