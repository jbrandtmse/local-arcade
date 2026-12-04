// Story 3.12 AC5(in-room)/AC6/AC7/AC8 legs for the in-room replay service
// (core/replay.ts). The rig is the same production-order recording rig
// core/contract/replayer.test.ts drives (instances tick before systems, the
// recorder captures after each sim-tick), but the sealed rows land in a REAL
// createRecordingRing over a Map-backed fake port — the in-room tier reads
// its evidence through the ring's currentRecording leg (AD-16), never
// through a fixture literal. The face is a real instances Map; the seat and
// scheduler stand in as the injected seams main.ts wires (occupiedFor /
// claimFor / takeOver), so this file tests the SERVICE laws; the main-side
// gate wiring rides main-glue.test.ts's pins.
//
// Census law exercised here end-to-end (spec Decided 1 choice (b)): the
// entry seal closes the INCUMBENT's open run, the replay stretch writes NO
// row (CAP-13 "replays are never captured"), and the end reopens attract at
// the file's single declared open site. The store scan counts rows by
// finalStateHash ("" = in-progress); the recorder's own state view counts
// the open run (a fresh in-progress row lands in the store only on its
// first cadence flush).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { createRecordingRing, createStorageService, type StoragePort } from "./storage.ts";
import { createRunRecorder, type RunRecording } from "./recorder.ts";
import { createSupervisor, type FaultEntry } from "./supervisor.ts";
import { TICK_DT } from "./loop.ts";
import {
  createGameInstance,
  type GameInstance,
  type SimEvent,
  type SimFactory,
  type TickInput,
} from "./contract/index.ts";
import { createReplayService } from "./replay.ts";
import { stripComments } from "../ci/scan-support.mjs";

const REPO = path.resolve(import.meta.dirname, "..");
const BOOT_EPOCH = "e5f60718-1111-4000-8000-000000000031"; // the rig's minted nonce (main mints its own per boot)

function fakePort(): { port: StoragePort; store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    port: {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => {
        store.set(k, v);
      },
    },
    store,
  };
}

/** Sealed rows for a gameId across the fake store (finalStateHash set =
 * evidence; the "" tail is an open run). */
function sealedRows(store: Map<string, string>, gameId: string): RunRecording[] {
  const out: RunRecording[] = [];
  for (const v of store.values()) {
    try {
      const a: unknown = JSON.parse(v);
      if (!Array.isArray(a)) continue;
      for (const r of a as RunRecording[]) {
        if (r && r.gameId === gameId && r.finalStateHash !== "") out.push(r);
      }
    } catch {
      /* not a ring value */
    }
  }
  return out;
}

function counterSim(): SimFactory {
  return () => {
    let s = 0;
    let entry = 0;
    return {
      tick(_dt, input) {
        const axes = input.controls.axes as { move?: number } | undefined;
        s += (axes?.move ?? 0) + entry;
      },
      events() {
        return [];
      },
      snapshot() {
        return { s };
      },
      attract() {
        entry = 0;
      },
      autoplay(seed: number) {
        s = seed % 7;
        entry = 1;
      },
      play(seed: number) {
        s = seed % 5;
        entry = 2;
      },
    };
  };
}

/** A contract-only fixture sim that emits a canonical roundBreak at tick 60
 * and a replayed scoreSubmitted at 61 (the CAP-8 filter witness). */
function breakSim(): SimFactory {
  return () => {
    let t = 0;
    let out: SimEvent[] = [];
    return {
      tick() {
        t += 1;
        if (t === 60) out.push({ type: "roundBreak", payload: { at: 60 } });
        if (t === 61) out.push({ type: "scoreSubmitted", payload: { score: 10 } });
      },
      events() {
        const p = out;
        out = [];
        return p;
      },
      snapshot() {
        return { t };
      },
      attract() {},
      autoplay() {},
    };
  };
}

function throwingSim(): SimFactory {
  return () => {
    let n = 0;
    let s = 0;
    return {
      tick() {
        n += 1;
        s += 1;
        if (n === 40) throw new Error("the planted fault");
      },
      events() {
        return [];
      },
      snapshot() {
        return { s };
      },
      attract() {},
      autoplay() {},
    };
  };
}

/** Production-order row builder (the replayer.test.ts rig shape): the row
 * rides a sink, not the rig's ring — the row is then ring.seal-injected, so
 * the in-room rig's room-fault ledger starts CLEAN of the row's own fault. */
function makeRow(
  createSim: SimFactory,
  seed: number,
  mode: "autoplay" | "attract" | "play",
  ticks: number,
  cadence: number,
  opts: { faultAt?: number; faultCounterStart?: number; churn?: boolean } = {},
): RunRecording {
  const sealed: RunRecording[] = [];
  const recorder = createRunRecorder({
    ring: {
      flush() {},
      seal(_g, rec) {
        sealed.push(rec);
      },
    },
    cadenceTicks: cadence,
    bootEpoch: BOOT_EPOCH,
  });
  const input: TickInput = { controls: {} };
  const inst = createGameInstance(createSim, seed);
  if (mode === "autoplay") inst.autoplay(seed);
  else if (mode === "attract") inst.attract();
  else inst.play(seed);
  recorder.open({ gameId: "alpha", mode, seed, instance: inst, input });
  const supervisor = opts.faultAt === undefined
    ? null
    : createSupervisor((entry) => recorder.onFault(entry), opts.faultCounterStart ?? 0);
  for (let t = 1; t <= ticks; t += 1) {
    if (opts.churn && t % 10 === 0) input.controls = { axes: { move: (t / 10) % 3 } };
    if (supervisor === null) {
      inst.tick(TICK_DT, input);
    } else {
      const inv = supervisor.invoke({ tick: t, gameId: "alpha", hook: "tick", call: () => inst.tick(TICK_DT, input) });
      if (!inv.ok) break;
    }
    recorder.capture(t);
  }
  if (supervisor === null) recorder.seal("alpha");
  return sealed[sealed.length - 1]!;
}

interface RigOpts {
  /** Warm ticks for the incumbent's OPEN run after the evidence row (its
   * first cadence flush puts the in-progress row in the store). */
  warm?: number;
  occupiedFor?: (gameId: string) => boolean;
  claimFor?: (volumeId: string) => boolean;
  takeOverResult?: boolean;
}

/** Boot the in-room rig: a Map-backed ring + real recorder + an incumbent
 * autoplay run left OPEN at the face (the production boot shape), and the
 * service with the main-injected seams. The incumbent is ALWAYS the benign
 * counter sim (a faulted Cabinet's evidence still replays on a FRESH
 * instance — Decided 5 — while the face's incumbent keeps looping); the
 * clock leads to tick 100 before the incumbent opens, so its openTick can
 * never collide with the evidence row's (the ring's DW-106 triple matches
 * (openTick, bootEpoch) on upsert — a same-boot same-tick double-open would
 * silently replace, and production cannot produce one: loop ticks are
 * monotonic, every reopen lands at a strictly later lastTick). */
function bootRig(replaySim: SimFactory, evidence: RunRecording | null, opts: RigOpts = {}) {
  const { port, store } = fakePort();
  const ring = createRecordingRing(port, { bootEpoch: BOOT_EPOCH });
  const recorder = createRunRecorder({ ring, cadenceTicks: 25, bootEpoch: BOOT_EPOCH });
  const seed = 21;
  const incumbent = createGameInstance(counterSim(), seed);
  incumbent.autoplay(seed);
  const faceInput: TickInput = { controls: {} };
  const instances = new Map<string, GameInstance>([["alpha", incumbent]]);
  for (let t = 1; t <= 100; t += 1) recorder.capture(t); // clock lead, no run open (capture advances lastTick alone)
  recorder.open({ gameId: "alpha", mode: "autoplay", seed, instance: incumbent, input: faceInput });
  // The incumbent keeps loop-ticking behind the (future) swap: production
  // ticks instances before systems; the recorder system captures after.
  for (let t = 101; t <= (opts.warm ?? 130); t += 1) {
    incumbent.tick(TICK_DT, faceInput);
    recorder.capture(t);
  }
  if (evidence !== null) ring.seal("alpha", evidence);
  const roomFaults: FaultEntry[] = [];
  createSupervisor((entry) => roomFaults.push(entry)); // the room's ledger (main wires it); NEVER touched by the replay service
  const takeOverCalls: string[] = [];
  const svc = createReplayService({
    ring,
    recorder,
    instances,
    createSimOf: (gameId) => (gameId === "alpha" ? replaySim : undefined),
    volumeOf: (gameId) => (gameId === "alpha" ? "vol-alpha" : undefined),
    occupiedFor: opts.occupiedFor ?? (() => false),
    claimFor: opts.claimFor ?? (() => false),
    takeOver: (volumeId) => {
      takeOverCalls.push(volumeId);
      return opts.takeOverResult ?? false;
    },
  });
  return { svc, ring, recorder, store, instances, incumbent, faceInput, roomFaults, takeOverCalls };
}

// --- AC5 in-room tier + CAP-13 census: enter, drive, end --------------------

test("AC5 in-room: enter seals the incumbent's open run, the drive writes NO row, and the end reopens attract — the census-declared pair end-to-end (Decided 1b, 8 open / 7 seal)", () => {
  const row = makeRow(counterSim(), 21, "autoplay", 100, 25, { churn: true });
  const rig = bootRig(counterSim(), row, { warm: 125 });
  assert.equal(sealedRows(rig.store, "alpha").length, 1, "only the evidence row is sealed before enter");
  assert.equal(rig.recorder.state().open.length, 1, "the incumbent's autoplay run is OPEN at entry");

  assert.ok(rig.svc.enter("alpha"));
  assert.equal(sealedRows(rig.store, "alpha").length, 2, "the entry sealed the incumbent's run (the file's declared seal site)");
  assert.equal(rig.recorder.state().open.length, 0, "nothing is recording while the replay drives (CAP-13)");
  assert.notEqual(rig.instances.get("alpha"), rig.incumbent, "the face shows the fresh replayed instance");
  const replayed = rig.instances.get("alpha")!;
  assert.equal(replayed.mode(), "autoplay", "the replayed instance rides the RECORDED mode entry — the InstanceMode union stays 3-member (AC6: no fourth mode exists to open a run with)");
  assert.equal(rig.svc.busyFor("alpha"), true);
  const view = rig.svc.state().sessions;
  assert.equal(view.length, 1);
  assert.equal(view[0]!.kind, "replay", "the kernel instance KIND is a debug/read view, never a wrapper mode");
  assert.equal(view[0]!.liveHash, row.stateHashes[0]!.hash, "the mode-entry baseline re-presents at openTick on the fresh re-seeded instance (the shared tick law)");

  const storeBytesDuring = [...rig.store.values()].sort().join("|");
  const steps = runUntilEnd(rig.svc, 300);
  assert.equal(steps, 100, "the clean end: the final hash re-presents at the recorded seal tick (no seal tick is stored)");
  assert.equal(rig.svc.busyFor("alpha"), false);
  assert.equal([...rig.store.values()].sort().join("|"), storeBytesDuring, "the replay stretch wrote ZERO recording bytes (CAP-13: replays are never captured)");
  assert.equal(sealedRows(rig.store, "alpha").length, 2, "no third sealed row — the replay never got one");
  assert.equal(rig.instances.get("alpha"), rig.incumbent, "the swap restores the incumbent face");
  assert.equal(rig.incumbent.mode(), "attract", "CAP-13 lifecycle: the Cabinet returns to attract");
  const opens = rig.recorder.state().open;
  assert.equal(opens.length, 1, "the end reopens the attract run at the file's declared open site");
  assert.equal(opens[0]!.mode, "attract", "the reopen names attract ONLY — never a fourth mode");
});

/** Drives the service one loop tick at a time (CAP-7 liveness pinned inside:
 * the session's position strictly advances AND the live wrapper hash changes
 * EVERY step — a replay window reads as live, never a Dead Machine). */
function runUntilEnd(svc: ReturnType<typeof createReplayService>, maxSteps: number, onStep?: (n: number) => void): number {
  let steps = 0;
  let prevHash: string | null = null;
  while (svc.state().sessions.length > 0 && steps < maxSteps) {
    svc.step();
    steps += 1;
    const s = svc.state().sessions[0];
    if (s !== undefined) {
      if (prevHash !== null) assert.notEqual(s.liveHash, prevHash, `step ${String(steps)}: the live hash must advance every tick (CAP-7)`);
      prevHash = s.liveHash;
      assert.notEqual(s.liveHash, "08f44b07b5901a25", `step ${String(steps)}: a live session never reads as the quarantine stub's hash (containment.ts:107 stateHashOf({})) — a replayed fault ENDS the session, it never Dead-Machines the Cabinet`);
    }
    onStep?.(steps);
  }
  return steps;
}

test("AC5 liveness mid-drive: the session view's tick and liveHash advance per step while busy (the face's per-frame read sees a live simulation)", () => {
  const row = makeRow(counterSim(), 21, "autoplay", 100, 25, { churn: true });
  const rig = bootRig(counterSim(), row, { warm: 40 });
  assert.ok(rig.svc.enter("alpha"));
  let lastTick = rig.svc.state().sessions[0]!.tick;
  for (let i = 0; i < 20; i += 1) {
    rig.svc.step();
    const s = rig.svc.state().sessions[0]!;
    assert.equal(s.tick, lastTick + 1, "sim-time only (AD-3): exactly one recorded cycle per loop step");
    lastTick = s.tick;
  }
});

// --- AC6 mutual exclusion + AC8 in-room refusals ----------------------------

test("AC6: a Cabinet with a seated Visitor or a live Patron run REFUSES entry and NOTHING moves — no seal, no swap, the incumbent's run stays open", () => {
  const row = makeRow(counterSim(), 21, "autoplay", 60, 20, { churn: true });
  const rig = bootRig(counterSim(), row, { warm: 40, occupiedFor: () => true });
  assert.equal(rig.svc.enter("alpha"), false, "the Cabinet is nobody's second driver");
  assert.equal(rig.svc.busyFor("alpha"), false);
  assert.equal(sealedRows(rig.store, "alpha").length, 1, "a refused entry seals NOTHING (the incumbent keeps its open run and its face)");
  assert.equal(rig.recorder.state().open.length, 1);
  assert.equal(rig.instances.get("alpha"), rig.incumbent, "the face never swapped");
});

test("AC6: a second enter while a session is live is refused — one session per Cabinet, and the running session is untouched", () => {
  const row = makeRow(counterSim(), 21, "autoplay", 100, 25, { churn: true });
  const rig = bootRig(counterSim(), row, { warm: 40 });
  assert.ok(rig.svc.enter("alpha"));
  assert.equal(rig.svc.enter("alpha"), false);
  assert.equal(sealedRows(rig.store, "alpha").length, 2, "the refusal did not seal a second time");
  const before = rig.svc.state().sessions[0]!.tick;
  rig.svc.step();
  assert.equal(rig.svc.state().sessions[0]!.tick, before + 1, "the live session kept driving");
});

test("AC8 in-room: a stale row REFUSES the whole enter (ruling 6) — attract untouched, nothing sealed or swapped; and with NO sealed row (in-progress tail only) entry is simply false", () => {
  const row = makeRow(counterSim(), 21, "autoplay", 60, 20, { churn: true });
  const stale = structuredClone(row);
  stale.bundleRef = "0".repeat(64); // the load law fires at the in-room seam too — there is no in-room stale-ok override
  const rig = bootRig(counterSim(), stale, { warm: 40 });
  assert.equal(sealedRows(rig.store, "alpha").length, 1, "the stale row is in the store");
  assert.equal(rig.svc.enter("alpha"), false, "stale = no replay, exactly as headless refuses");
  assert.equal(rig.svc.busyFor("alpha"), false);
  assert.equal(rig.instances.get("alpha"), rig.incumbent, "attract untouched");
  assert.equal(rig.incumbent.mode(), "autoplay");
  assert.equal(rig.recorder.state().open.length, 1, "nothing sealed");

  const empty = bootRig(counterSim(), null, { warm: 40 });
  assert.equal(empty.svc.enter("alpha"), false, "an in-progress tail is not evidence (currentRecording reads sealed rows only)");
  const unknown = bootRig(counterSim(), makeRow(counterSim(), 21, "autoplay", 40, 20), { warm: 30 });
  assert.equal(unknown.svc.enter("beta"), false, "no row and no registry entry for an unknown gameId — no sim is fabricated (AD-1)");
});

// --- AC2/Decided 5: the fault marker re-fires on a REPLAY-LOCAL supervisor --

test("AC2 in-room: a fault-sealed recording re-fires on the replay's LOCAL guard and ends the session AT the marker tick — the room's fault ledger stays empty and the Cabinet returns to attract (the replayed fault never quarantines the room)", () => {
  const row = makeRow(throwingSim(), 5, "autoplay", 200, 10, { faultAt: 40, faultCounterStart: 2 });
  assert.ok(row.fault);
  assert.equal(row.fault!.errorId, "alpha.tick#3", "the marker shape's single source (supervisor.ts:88) — replayCounterStart re-seeds the replay-local counter to 2, so the re-fire is byte-identical at the 40th sim-tick");
  const rig = bootRig(throwingSim(), row, { warm: 130 });
  assert.equal(rig.svc.enter("alpha"), true, "a faulted Cabinet's evidence replays on its own fresh instance (Decided 5)");
  let lastLive = -1;
  runUntilEnd(rig.svc, 300, (n) => {
    if (rig.svc.state().sessions.length > 0) lastLive = n;
  });
  assert.equal(lastLive, 39, "the session was live through the 39th cycle...");
  assert.equal(rig.svc.busyFor("alpha"), false, "...and the marker re-fire at cycle 40 ended it (the local guard caught the re-throw)");
  assert.equal(rig.roomFaults.length, 0, "the room's fault ledger saw NOTHING — the replayed fault never reaches the room consumer/quarantine");
  const opens = rig.recorder.state().open;
  assert.equal(opens.length, 1, "the Cabinet reopened attract — it was never dark, so faultClosed never refused it");
  assert.equal(opens[0]!.mode, "attract");
});

// --- AC7: the scheduler never initiates; breaks route arbitration -----------

test("AC7: a break event with a held claim ends the session as a TAKEOVER at the break — takeOver(volumeId) routes the play row at the seat's own sites; the replay opens/seals NOTHING further", () => {
  const row = makeRow(breakSim(), 11, "autoplay", 100, 25);
  const rig = bootRig(breakSim(), row, { warm: 40, claimFor: () => true, takeOverResult: true });
  assert.ok(rig.svc.enter("alpha"));
  const steps = runUntilEnd(rig.svc, 300);
  assert.equal(steps, 60, "the session ended AT the break cycle, not at the recording's end");
  assert.deepEqual(rig.takeOverCalls, ["vol-alpha"], "the existing takeover routing (seat.takeOver -> sitDown) is the ONLY play-row opener");
  assert.equal(rig.recorder.state().open.length, 0, "no attract reopen on a takeover — the seat's play row opens at ITS census sites");
  assert.equal(sealedRows(rig.store, "alpha").length, 2, "entry seal + evidence row — the replay stretch contributed nothing");
  assert.equal(rig.instances.get("alpha"), rig.incumbent, "the incumbent returns to the face for the seat to re-point into play");
});

test("AC7/CAP-8: with NO claim the break records surface ONLY through drainPending (the loop queue never sees a replayed event) — and replayed score/game-local events are never surfaced", () => {
  const row = makeRow(breakSim(), 11, "autoplay", 100, 25);
  const rig = bootRig(breakSim(), row, { warm: 40, claimFor: () => false });
  assert.ok(rig.svc.enter("alpha"));
  const drained: { gameId: string; tick: number; event: SimEvent }[] = [];
  let guard = 0;
  while (rig.svc.state().sessions.length > 0 && guard < 300) {
    rig.svc.step();
    guard += 1;
    for (const r of rig.svc.drainPending()) drained.push(r);
  }
  assert.equal(guard, 100, "the session rode to the recording's clean end (the break alone does not end it without a claim)");
  assert.deepEqual(
    drained,
    [{ gameId: "alpha", tick: 60, event: { type: "roundBreak", payload: { at: 60 } } }],
    "exactly the canonical break record {gameId, tick, event} — the scoreSubmitted the replayed sim emitted is filtered (CAP-8: a replay never submits)",
  );
  assert.deepEqual(rig.svc.drainPending(), [], "records are drained exactly once");
  assert.equal(rig.takeOverCalls.length, 0, "no takeover without a held claim");
});

// --- AC7 scan: the scheduler never learns the word --------------------------

test("AC7 scan: core/patrons/scheduler.ts COMMENT-STRIPPED names no replay concept — the dwell launch gate's replay-busy term is an INJECTED predicate (heldFor); the initiation path never learns what holds it", () => {
  const code = stripComments(readFileSync(path.join(REPO, "core", "patrons", "scheduler.ts"), "utf8"));
  assert.doesNotMatch(code, /replay/i, "the scheduler cannot initiate, gate, or name a replay — the only replay coupling is main's injected heldFor (the gate mutation witness bypasses it, reddening the service-level legs above)");
});

// --- Story 3.12 QA additions (witness carriers the tier-level laws need) ---

test("QA anti-vacuity: the stripped core/replay.ts source names replayCounterStart(rec.fault?.errorId) — the in-room supervisor pre-seed has NO behavioural readout at this tier (the room view carries no errorId re-fire readout; only the headless tier can observe the re-fire), so this source pin is its in-room carrier (witness: drop the argument at the createSupervisor call in core/replay.ts and this pin REDS — an unseeded replayCounterStart() re-emits a DIFFERENT errorId and the AC2 byte-identical re-fire law dies silently behind the face swap)", () => {
  const code = stripComments(readFileSync(path.join(REPO, "core", "replay.ts"), "utf8"));
  assert.match(code, /replayCounterStart\(rec\.fault\?\.errorId\)/, "the replay-local supervisor must be pre-seeded FROM the recorded marker (Decided 5 / AC2) — a bare replayCounterStart() is exactly the silent-regression shape this pin refuses");
});

test("QA W3 pin: the stripped core/replay.ts constructs the fresh instance on rec.seed VERBATIM and enters the RECORDED mode through the wrapper trio (attract() / autoplay(rec.seed) / play(rec.seed)) — for an attract-sealed row the construction seed is the instance's only rng path (the hook trio re-seeds autoplay/play but not attract), so the in-room drive can never demote it to a dead argument (witness: pin createGameInstance's second arg to a constant at replay.ts and the harness attract-tier legs in core/contract/replayer.test.ts RED — a constant plant survived the whole pre-CR suite because every in-room and headless leg rode autoplay rows)", () => {
  const code = stripComments(readFileSync(path.join(REPO, "core", "replay.ts"), "utf8"));
  assert.match(code, /createGameInstance\(createSim, rec\.seed\)/, "the in-room fresh instance rides the RECORDED seed verbatim (AD-4)");
  assert.match(code, /if \(rec\.mode === "attract"\) instance\.attract\(\);/, "the attract branch is present and first — the mode hook must match the recorded mode, and the replayed face enters the same mode the run ran in");
  assert.match(code, /instance\.autoplay\(rec\.seed\);/, "the autoplay hook re-seeds from the recorded seed");
  assert.match(code, /instance\.play\(rec\.seed\);/, "the play hook re-seeds from the recorded seed");
});

test("CAP-8 ingest kind-gate (service tier): a scoreSubmitted ingested WHILE a replay session drives the Cabinet classifies idle — no PB bytes, no PB row, no Patron row, the debug idle-run record only; the SAME record after the session ends credits a Personal Best (main's kindOf law mirrored at the seam: replay-busy FIRST; witness: neuter the kind === \"idle\" branch in core/storage.ts and the first assertion REDS)", () => {
  const row = makeRow(counterSim(), 21, "autoplay", 100, 25, { churn: true });
  const rig = bootRig(counterSim(), row);
  assert.equal(rig.svc.enter("alpha"), true, "the replay window is live");
  assert.equal(rig.svc.busyFor("alpha"), true, "the busy gate reads busy mid-window");
  const fake = fakePort();
  const storage = createStorageService({ storage: fake.port, uuidFn: () => "3f2a1c9d-7b4e-4a10-9d2c-5e6f7a8b9c01" });
  // main.ts's kindOf law, term-for-term where this tier can see it: the
  // replay-busy term FIRST, then the Cabinet's live run kind (the occupancy/
  // chair terms collapse to a seated run once the session has ended).
  const kindOf = (gameId: string): "idle" | "visitor" => (rig.svc.busyFor(gameId) ? "idle" : "visitor");
  const records = [{ gameId: "alpha", tick: 200, event: { type: "scoreSubmitted", payload: { score: 4200, initials: "ABC" } } }];
  storage.ingest(records, { kindOf, seedOf: () => 21, tick: 200 });
  assert.equal([...fake.store.keys()].some((k) => k.startsWith("arcade.pb.")), false, "a replay-busy ingest wrote Personal-Best bytes — CAP-8/CAP-11: playback can never credit the board");
  assert.deepEqual(storage.state().personalBests, {}, "a replay-busy ingest credited a PB row");
  assert.equal(storage.state().patronRuns.length, 0, "a replay-busy ingest credited a Patron-run row");
  const idle = storage.state().idleRuns;
  assert.equal(idle.length, 1, "the replay-busy score is kept as an idle-run debug record (CAP-8's no-fabrication posture), not dropped silently");
  assert.equal(idle[0]!.score, 4200);
  runUntilEnd(rig.svc, 400);
  assert.equal(rig.svc.busyFor("alpha"), false, "the session ended — the Cabinet is nobody's replay again");
  storage.ingest(records, { kindOf, seedOf: () => 21, tick: 260 });
  assert.equal([...fake.store.keys()].some((k) => k.startsWith("arcade.pb.")), true, "the SAME record credits a PB outside the replay window — the gate is the replay-busy term, not the scoreSubmitted channel (main.ts:945); the source pin in main-glue.test.ts ties this behaviour to main's actual first term");
});
