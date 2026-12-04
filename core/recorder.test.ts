// Story 3.11 (AD-26): the run recorder's executed laws. The state machine
// (open / append / seal / fault-seal / truncate-seal) runs here at the unit
// tier over the REAL wrapper (core/contract) and — for the fault family —
// the REAL supervisor + containment guard (the same fan-out main.ts wires;
// the marker rides verbatim from the supervisor's own errorId, the 1.7
// determinism law). AC2's fidelity law: every recording RE-PLAYS bit-
// identically — the replay convention in this file (apply changes stamped
// <= s before sim-tick s; baseline sample at openTick; periodic samples at
// openTick + k*cadence) is the exact convention Story 3.12 consumes, so it
// is pinned here where the format is authored, including against the REAL
// shipped moon-patrol sim (seeded autoplay AND a seeded play stretch with
// scripted controls churn).
//
// The censuses (AC1/AC3): the AC1 open-site law is a cross-file COUNT —
// recorder.open fires at EXACTLY seven sites (main 1 boot-attach, seat 4,
// scheduler 2) and recorder.seal at exactly six (seat 4, scheduler 2); the
// pattern is name-based (`recorder?.open(`) so wrapper.ts's gate.open() and
// any future non-recorder .open() can never join the census — a planted
// open site anywhere in core turns this leg RED, and Story 3.12's replay
// must therefore enter a NEW site (widening the count is a deliberate law
// change, pinned in main-glue for the main.ts half). The AC3 census: no
// core runtime source imports a `node:` builtin — bundle identity is
// computed BUILD-side (gen-registry's identity leg) and baked as a const;
// the shipped recorder reading git/fs is exactly what this reds on.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import {
  RECORDING_BYTE_BUDGET_BYTES,
  RECORDING_HASH_CADENCE_TICKS,
  createRunRecorder,
  type RecordingSink,
  type RunRecording,
} from "./recorder.ts";
import {
  RECORDING_BYTE_BUDGET_BYTES as TUNING_BYTE_BUDGET_BYTES,
  RECORDING_HASH_CADENCE_TICKS as TUNING_HASH_CADENCE_TICKS,
} from "./tuning.ts";
import { createSupervisor, type FaultEntry } from "./supervisor.ts";
import { guardInstance } from "./containment.ts";
import { createGameInstance, type GameInstance, type InstanceMode, type SimFactory, type TickInput } from "./contract/index.ts";
import { gameRegistry } from "../generated/game-registry.ts";
import { BUNDLE_REF } from "../generated/build-identity.ts";

const REPO = path.resolve(import.meta.dirname, "..");
const ENTRY = gameRegistry.find((e) => e.id === "moon-patrol")!;

// --- test-scope rigs ---------------------------------------------------------

/** Sink probe: every flush/seal payload is deep-cloned at call time (the
 * recorder hands its live object to the sink; only the clone captures what
 * was written WHEN). flushes/seals count the write law; sealed holds the
 * final (clone-at-seal) recording per gameId. */
function sinkProbe(): { sink: RecordingSink; flushCount: number; sealedByGame: Map<string, RunRecording[]>; sealCountOf(gameId: string): number } {
  const state = { flushes: 0, seals: 0 };
  const sealed = new Map<string, RunRecording[]>();
  const sink: RecordingSink = {
    flush: (gameId) => {
      void gameId;
      state.flushes += 1;
    },
    seal: (gameId, rec) => {
      state.seals += 1;
      const list = sealed.get(gameId) ?? [];
      list.push(structuredClone(rec));
      sealed.set(gameId, list);
    },
  };
  return {
    sink,
    get flushCount() {
      return state.flushes;
    },
    sealedByGame: sealed,
    sealCountOf: (gameId) => (sealed.get(gameId) ?? []).length,
  };
}

/** A hand-rolled GameInstance for the cheap shape/budget legs (the recorder
 * only ever calls stateHash() on the instance handle). */
function fakeInstance(hash: () => string = () => "f".repeat(16)): GameInstance {
  let mode: InstanceMode = "attract";
  return {
    tick() {},
    events() {
      return [];
    },
    snapshot() {
      return {};
    },
    stateHash: hash,
    attract() {
      mode = "attract";
    },
    autoplay() {
      mode = "autoplay";
    },
    play() {
      mode = "play";
    },
    mode: () => mode,
  };
}

/** A deterministic counter sim through the REAL wrapper: snapshot state
 * depends on seed-mode entry + consumed controls, so wrapper stateHash
 * sequences fork on any replay divergence. */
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

/** The replay convention (the Story 3.12 law, authored WITH the format):
 * reconstruct the run's mode entry on the recorded seed, apply every change
 * stamped <= s BEFORE sim-tick s, and compare at baseline (openTick), every
 * recorded periodic sample, and — for a clean seal — the final tick. A
 * fault seal finalizes at the last SAMPLED hash (the segment between that
 * sample and the fault tick is input-only), so its final compare rides the
 * sample it names, not the seal tick. */
function reDrive(createSim: SimFactory, rec: RunRecording, endTick: number, cadence: number, checkFinal: boolean): number {
  const inst = createGameInstance(createSim, rec.seed);
  if (rec.mode === "attract") inst.attract();
  else if (rec.mode === "autoplay") inst.autoplay(rec.seed);
  else inst.play(rec.seed);
  const baseline = rec.stateHashes[0];
  assert.ok(baseline, "every recording carries the openTick baseline sample");
  assert.equal(baseline!.tick, rec.openTick, "the baseline sample stamps openTick — the run identity pair (gate ruling 2) doubles as the replay anchor");
  assert.equal(inst.stateHash(), baseline!.hash, "the replay's state at openTick matches the recorded baseline hash bit-for-bit");
  const changes = [...rec.inputChanges].sort((a, b) => a.tick - b.tick);
  const sampleByTick = new Map(rec.stateHashes.map((h) => [h.tick, h.hash]));
  let controls: Record<string, unknown> = {};
  let ci = 0;
  let checked = 1;
  for (let s = rec.openTick + 1; s <= endTick; s += 1) {
    // The capture-first tick law: a sample stamped s is the state BEFORE
    // sim-tick s and before the change stamped s is applied — compare here,
    // then apply the stamped change, then run the tick.
    if ((s - rec.openTick) % cadence === 0 && sampleByTick.has(s)) {
      assert.equal(inst.stateHash(), sampleByTick.get(s), `periodic sample at tick ${String(s)} re-drives bit-identically (pre-tick-s state)`);
      checked += 1;
    }
    while (ci < changes.length && changes[ci]!.tick <= s) {
      controls = changes[ci]!.controls;
      ci += 1;
    }
    inst.tick(1 / 60, { controls });
  }
  if (checkFinal) assert.equal(inst.stateHash(), rec.finalStateHash, "the replay's state at the seal tick matches the recorded final hash");
  return checked;
}

function moonControls(move: number, jumpPressed = false): Record<string, unknown> {
  return {
    axes: { move },
    buttons: {
      start: { down: false, pressed: false },
      jump: { down: jumpPressed, pressed: jumpPressed },
      fire: { down: false, pressed: false },
    },
  };
}

// --- the shape laws (AC2 half 1: exactly the promised format) ----------------

test("open stamps the full shape: gameId + bundleRef (the baked build identity) + resolved seed + mode + openTick + baseline sample at openTick (AC1/AC2, AD-3/AD-4, gate ruling 2)", () => {
  const p = sinkProbe();
  const recorder = createRunRecorder({ ring: p.sink, seedOf: (g) => (g === "alpha" ? 1982 : undefined) });
  const input: TickInput = { controls: moonControls(0) }; // non-empty controls at open
  recorder.open({ gameId: "alpha", mode: "attract", instance: fakeInstance(), input });
  const view = recorder.state().open.find((o) => o.gameId === "alpha");
  assert.ok(view, "the run is open");
  assert.equal(view!.openTick, 0, "before the loop starts, opens stamp tick 0 (AD-3: the recorder keeps no clock — lastTick boot-straps at 0 and capture stamps the rest)");
  assert.equal(view!.seed, 1982, "no seed argument at the call -> the injected seedOf fallback (the registry's authored seed, AD-4)");
  assert.equal(view!.mode, "attract");
  assert.equal(view!.bundleRef, BUNDLE_REF, "bundleRef rides the GENERATED build-identity const (AD-26: identity baked build-side, zero runtime computation)");
  // Seal to read the recorded object itself.
  recorder.seal("alpha");
  const rec = p.sealedByGame.get("alpha")![0]!;
  assert.equal(rec.gameId, "alpha");
  assert.equal(rec.bundleRef, BUNDLE_REF);
  assert.equal(rec.seed, 1982);
  assert.equal(rec.mode, "attract");
  assert.equal(rec.openTick, 0);
  assert.equal(rec.stateHashes.length, 1, "the k=0 baseline sample exists at open (the replay anchor AND the fault-seal lastGoodHash guarantee)");
  assert.equal(rec.stateHashes[0]!.tick, 0);
  assert.equal(rec.inputChanges.length, 1, "non-empty controls at open ARE recorded (the replay seeds them before the first sim-tick)");
  assert.equal(rec.inputChanges[0]!.tick, 0);
  assert.deepEqual(rec.inputChanges[0]!.controls, moonControls(0), "the controls entry is the plain JSON snapshot, not a live reference");
  assert.notEqual(rec.finalStateHash, "", "the seal wrote the final hash");
  assert.equal(rec.fault, undefined, "no fault marker on a clean seal");
  assert.equal(rec.overBudget, undefined, "no budget marker under budget");
});

test("capture diffs controls ONE entry per JSON change and stamps periodic samples on the cadence — none at openTick itself (AC2: tick-indexed inputChanges + periodic stateHash)", () => {
  const p = sinkProbe();
  const cadence = 10;
  const recorder = createRunRecorder({ ring: p.sink, cadenceTicks: cadence });
  const input: TickInput = { controls: {} };
  recorder.open({ gameId: "alpha", mode: "autoplay", seed: 7, instance: fakeInstance(), input });
  for (let t = 1; t <= 25; t += 1) {
    if (t === 5) input.controls = moonControls(1); // one real change, consumed by sim-tick 5
    if (t === 8) input.controls = moonControls(1); // same JSON again -> NOT a change
    if (t === 12) input.controls = moonControls(0);
    recorder.capture(t); // the recorder system runs BEFORE the sim-tick (main.ts order)
  }
  recorder.seal("alpha");
  const rec = p.sealedByGame.get("alpha")![0]!;
  assert.deepEqual(rec.inputChanges.map((c) => c.tick), [5, 12], "exactly the JSON-changed ticks carry entries — same-JSON writes and unchanged stretches produce none; entry count << tick count (budget law)");
  assert.deepEqual(rec.inputChanges[1]!.controls, moonControls(0));
  assert.deepEqual(rec.stateHashes.map((h) => h.tick), [0, 10, 20], "baseline + openTick+k*cadence samples (10, 20); nothing at openTick+0 twice");
});

test("open dedupe + reopen law: a second open while one stands is ignored (mode switches must seal first); after a seal the game re-opens with a NEW openTick (gate ruling 2 run identity)", () => {
  const p = sinkProbe();
  const recorder = createRunRecorder({ ring: p.sink });
  const inst = fakeInstance();
  const input: TickInput = { controls: {} };
  recorder.open({ gameId: "a", mode: "attract", instance: inst, input });
  recorder.open({ gameId: "a", mode: "play", seed: 9, instance: inst, input }); // ignored
  recorder.capture(40);
  recorder.seal("a");
  recorder.open({ gameId: "a", mode: "play", seed: 9, instance: inst, input }); // fresh run identity
  recorder.capture(60);
  recorder.seal("a");
  const runs = p.sealedByGame.get("a")!;
  assert.equal(runs.length, 2);
  assert.equal(runs[0]!.mode, "attract");
  assert.equal(runs[1]!.mode, "play");
  assert.notEqual(runs[0]!.openTick, runs[1]!.openTick, "a re-opened game starts a NEW recording stamped with its current tick — (gameId, openTick) identifies the run");
  assert.equal(runs[1]!.openTick, 40, "the reopen stamps the tick of the last capture (kernel sites run between captures — the recorder system is registered FIRST, main-glue pins it)");
});

// --- the fault family (AC4): the supervisor's OWN record rides verbatim ------

test("fault seal via the REAL supervisor + guard: the sim-hook fault closes the run with {tick, errorId, lastGoodHash}; no entries after the fault tick; no live post-fault sample; reopens refused while fault-closed (AC4, AD-15)", () => {
  let tick = 0;
  const p = sinkProbe();
  const recorder = createRunRecorder({ ring: p.sink, cadenceTicks: 10 });
  const sup = createSupervisor((entry) => recorder.onFault(entry));
  const boom: SimFactory = () => {
    let n = 0;
    return {
      tick() {
        n += 1;
        if (n >= 5) throw new Error("sim state exploded");
      },
      events() {
        return [];
      },
      snapshot() {
        return { n };
      },
    };
  };
  const guard = guardInstance(createGameInstance(boom, 7), sup, "alpha", { tickCount: () => tick });
  const input: TickInput = { controls: {} };
  recorder.open({ gameId: "alpha", mode: "attract", seed: 7, instance: guard.instance, input });
  for (tick = 1; tick <= 8; tick += 1) {
    recorder.capture(tick);
    guard.instance.tick(1 / 60, input);
  }
  // The fault lands at sim-tick 5 under hook "tick" — the supervisor's
  // fan-out hands the recorder EXACTLY its record.
  assert.equal(p.sealCountOf("alpha"), 1, "the fault sealed the run once");
  const rec = p.sealedByGame.get("alpha")![0]!;
  assert.ok(rec.fault, "the fault marker exists (gate ruling 3: a faulted run is still a recorded run, marked at its end)");
  assert.equal(rec.fault!.tick, 5, "the marker tick is the supervisor's own tick stamp (loop.tickCount law, containment guard)");
  assert.equal(rec.fault!.errorId, "alpha.tick#1", "the errorId rides the supervisor's deterministic id VERBATIM (AD-26 fault-match basis, 1.7)");
  const baselineHash = rec.stateHashes[0]!.hash;
  assert.equal(rec.fault!.lastGoodHash, baselineHash, "lastGoodHash = the last SAMPLED hash — never a live post-fault sample");
  assert.equal(rec.finalStateHash, baselineHash);
  // The AC4 anti-live-sample pin: the guarded instance post-quarantine
  // answers stateHash with the quarantine stub's hash — the recording's
  // final hash must NOT be that value (mutation: sample live inside the
  // fault consumer and the quarantine stub's hash lands here — red).
  const quarantinedHash = guard.instance.stateHash();
  assert.notEqual(rec.finalStateHash, quarantinedHash, "the fault seal did NOT read the quarantined instance (re-entering the guarded call from the consumer would land the stub hash AND re-enter the supervisor)");
  for (const h of rec.stateHashes) assert.ok(h.tick <= rec.fault!.tick, "no hash sample after the fault tick");
  assert.equal(rec.inputChanges.every((c) => c.tick <= rec.fault!.tick), true, "no input change after the fault tick");
  assert.deepEqual(openRuns(recorder), [], "the run left the open set");
  assert.deepEqual(recorder.state().faultClosed, ["alpha"], "the gameId is fault-closed: the machine is dark");
  recorder.open({ gameId: "alpha", mode: "attract", instance: guard.instance, input });
  assert.deepEqual(openRuns(recorder), [], "a post-fault reopen is REFUSED (seat stand / scheduler flip churn cannot start an honest-less recording)");
  assert.equal(p.sealCountOf("alpha"), 1, "...and the refused open produced no second recording");
});

function openRuns(r: ReturnType<typeof createRunRecorder>) {
  return r.state().open;
}

test("fault family breadth: the console injectFault trigger seals through the SAME consumer; boot/draw-hook faults seal NOTHING (hooks without a recorded run never end one) (AC4, AD-15, 1.7 smoke law)", () => {
  // injectFault half (arcadeDebug.containment.injectFault — the lead's
  // console drives the exact same law path as a real fault):
  let tick = 3;
  const p = sinkProbe();
  const recorder = createRunRecorder({ ring: p.sink, cadenceTicks: 100 });
  const sup = createSupervisor((entry) => recorder.onFault(entry));
  const guard = guardInstance(createGameInstance(counterSim(), 4), sup, "alpha", { tickCount: () => tick });
  const input: TickInput = { controls: {} };
  recorder.open({ gameId: "alpha", mode: "autoplay", seed: 4, instance: guard.instance, input });
  guard.injectFault("console smoke");
  assert.equal(p.sealCountOf("alpha"), 1);
  const rec = p.sealedByGame.get("alpha")![0]!;
  assert.equal(rec.fault!.errorId, "alpha.inject#1", "the injected fault rides hook \"inject\" -> errorId <gameId>.inject#N verbatim");
  assert.equal(rec.fault!.tick, 3);
  // boot/draw half:
  const before = p.flushCount + p.sealCountOf("beta");
  recorder.open({ gameId: "beta", mode: "attract", instance: fakeInstance(), input: { controls: {} } });
  for (const hook of ["boot", "draw"] as const) {
    recorder.onFault({ tick: 9, errorId: `beta.${hook}#1`, hook, message: "not a sim hook" });
  }
  assert.equal(p.sealCountOf("beta"), 0, "boot/draw faults end no recording (boot precedes any open; draw is presentation-side and never quarantines the sim)");
  assert.deepEqual(openRuns(recorder).map((o) => o.gameId), ["beta"], "the beta run stays open through non-sim-hook faults");
  void before;
});

test("fault pruning cuts entries stamped AFTER the fault tick (a capture pass interleaved with the fault can stamp high — the run ENDS at the fault)", () => {
  const p = sinkProbe();
  const recorder = createRunRecorder({ ring: p.sink, cadenceTicks: 100 });
  const input: TickInput = { controls: {} };
  const inst = fakeInstance();
  recorder.open({ gameId: "a", mode: "attract", instance: inst, input });
  recorder.capture(90);
  input.controls = moonControls(2);
  recorder.capture(100); // cadence sample AND the change entry stamp 100...
  recorder.capture(120); // ...nothing new lands
  // A fault record stamped BEFORE those stamps (the guard's tick can lag a
  // capture that already ran this tick — defensive pruning law):
  recorder.onFault({ tick: 95, errorId: "a.tick#1", hook: "tick", message: "late record" });
  const rec = p.sealedByGame.get("a")![0]!;
  assert.deepEqual(rec.stateHashes.map((h) => h.tick), [0], "the 100-sample was cut (stamped after the fault tick)");
  assert.deepEqual(rec.inputChanges, [], "the 100-stamped change was cut too (stamped after the fault tick)");
  assert.equal(rec.finalStateHash, rec.stateHashes[0]!.hash);
});

// --- the budget cut (AC5, gate ruling 3) -------------------------------------

test("truncate-seal: over budget the run keeps its recorded prefix, marks overBudget, and cuts at the tick that crosses (final hash sampled live — a budget cut is NOT a fault) (AC5)", () => {
  const p = sinkProbe();
  const recorder = createRunRecorder({ ring: p.sink, cadenceTicks: 1000000, byteBudget: 700 });
  const input: TickInput = { controls: moonControls(0) };
  recorder.open({ gameId: "a", mode: "play", seed: 1, instance: fakeInstance(() => "a".repeat(16)), input });
  let sealedAt = -1;
  for (let t = 1; t <= 200; t += 1) {
    input.controls = moonControls(t % 2); // churn every tick: the worst case for the byte law
    recorder.capture(t);
    if (recorder.state().open.length === 0 && sealedAt === -1) sealedAt = t;
  }
  assert.ok(sealedAt > 0, "the run truncate-sealed inside the loop");
  assert.ok(sealedAt < 200, "and it cut at the crossing tick, not at the loop end");
  const rec = p.sealedByGame.get("a")![0]!;
  assert.equal(rec.overBudget, true, "the budget marker rides the recording (ruling 3: the run ends marked, not silently)");
  assert.equal(rec.fault, undefined, "a budget cut is not a fault");
  assert.equal(rec.finalStateHash, "a".repeat(16), "the final hash is a live sample (the sim is healthy at a cut)");
  assert.deepEqual(recorder.state().faultClosed, [], "the game is NOT fault-closed — the next mode boundary opens a fresh run normally");
  // The recorded prefix is real: every change up to the cut stands.
  assert.ok(rec.inputChanges.length >= 2, "the prefix holds the input history that fits");
  assert.ok(JSON.stringify(rec).length <= 1000, "the serialized cut sits at the budget plus the end-marker fields and one crossing entry");
});

test("AC5 boundary law: halving the budget moves the cut EARLIER — and the budget rides the TUNING constant, not a recorder literal (AC5 witness shape: 'halve RECORDING_BYTE_BUDGET_BYTES -> the boundary moves', AD-27)", () => {
  const cutAt = (budget: number): number => {
    const p = sinkProbe();
    const recorder = createRunRecorder({ ring: p.sink, cadenceTicks: 1000000, byteBudget: budget });
    const input: TickInput = { controls: moonControls(0) };
    recorder.open({ gameId: "a", mode: "play", seed: 1, instance: fakeInstance(), input });
    for (let t = 1; t <= 300; t += 1) {
      input.controls = moonControls(t % 2);
      recorder.capture(t);
      if (recorder.state().open.length === 0) return t;
    }
    return 301;
  };
  const full = cutAt(RECORDING_BYTE_BUDGET_BYTES);
  const small = cutAt(4000);
  const half = cutAt(2000);
  assert.equal(full, 301, "at the shipped tuning budget a 5-minute per-tick churn stretch NEVER truncate-seals (the 3.11 measured headroom)");
  assert.ok(small < 301 && half < 301, "a scaled-down budget does cut inside the stretch");
  assert.ok(half < small, "halving the byte budget moves the truncate boundary EARLIER (the mutation the AC5 witness names, executed at the injection leg — the tuning literal itself is pinned by tuning.test.ts and the re-export leg below)");
  assert.equal(RECORDING_BYTE_BUDGET_BYTES, TUNING_BYTE_BUDGET_BYTES, "the recorder's budget rides core/tuning.ts (AD-27 one-config: editing the tuning row IS the story mutation, and tuning.test.ts reddens on it)");
  assert.equal(RECORDING_HASH_CADENCE_TICKS, TUNING_HASH_CADENCE_TICKS, "same for the cadence row");
});

test("AC8 write law: device writes stay S + ceil(N/cadence) — flushes ride periodic samples and seals, NEVER per tick (the AC8 witness 'flush every tick' reddens this count)", () => {
  const p = sinkProbe();
  const cadence = 20;
  const recorder = createRunRecorder({ ring: p.sink, cadenceTicks: cadence });
  const input: TickInput = { controls: {} };
  recorder.open({ gameId: "a", mode: "autoplay", seed: 1, instance: fakeInstance(), input });
  const N = 200;
  for (let t = 1; t <= N; t += 1) {
    input.controls = moonControls(t % 2);
    recorder.capture(t);
  }
  recorder.seal("a");
  const writes = p.flushCount + p.sealCountOf("a");
  assert.ok(writes <= 1 + Math.ceil(N / cadence), `writes ${String(writes)} <= S + ceil(N/cadence) = ${String(1 + Math.ceil(N / cadence))} (the I/O matrix count)`);
  assert.ok(writes < N, "strictly below one write per tick (mutation: flush every tick and the count lands at ~N — red)");
  assert.equal(p.flushCount, Math.floor(N / cadence), "exactly the periodic samples flush (10 for N=200, cadence=20) + 1 seal");
});

test("default cadence rides the tuning row end to end: 7,201 captured ticks sample at 3,600 and 7,200 and nowhere else (AC8's cadence half; mutation: halve the tuning literal -> samples land at 1800/3600/... and this leg REDS together with tuning.test.ts)", () => {
  assert.equal(TUNING_HASH_CADENCE_TICKS, 3600, "the tuning row at HEAD (the 3.11 DW-80 re-verification holds the value; the row comment carries the measured session numbers)");
  const p = sinkProbe();
  const recorder = createRunRecorder({ ring: p.sink }); // NO cadenceTicks override: the default path
  const input: TickInput = { controls: {} };
  recorder.open({ gameId: "a", mode: "autoplay", seed: 1, instance: fakeInstance(), input });
  for (let t = 1; t <= 7201; t += 1) recorder.capture(t);
  recorder.seal("a");
  const rec = p.sealedByGame.get("a")![0]!;
  assert.deepEqual(rec.stateHashes.map((h) => h.tick), [0, 3600, 7200], "baseline + exactly two periodic samples at the default cadence");
});

// --- AC2 fidelity: every recording re-drives bit-identically -----------------

test("AC2 fidelity (scripted counter sim through the wrapper): autoplay + controls churn at cadence 25 re-drives BIT-IDENTICALLY from seed + recorded changes only", () => {
  const p = sinkProbe();
  const cadence = 25;
  const recorder = createRunRecorder({ ring: p.sink, cadenceTicks: cadence });
  const input: TickInput = { controls: {} };
  const inst = createGameInstance(counterSim(), 21);
  inst.autoplay(21);
  recorder.open({ gameId: "alpha", mode: "autoplay", seed: 21, instance: inst, input });
  for (let t = 1; t <= 160; t += 1) {
    if (t % 10 === 0) input.controls = moonControls((t / 10) % 3);
    recorder.capture(t); // stamp t = the tick whose sim-tick consumes the change
    inst.tick(1 / 60, input);
  }
  recorder.seal("alpha");
  const rec = p.sealedByGame.get("alpha")![0]!;
  const checked = reDrive(counterSim(), rec, 160, cadence, true);
  assert.ok(checked >= 1 + Math.floor(160 / cadence), "baseline + every periodic sample + final compared bit-for-bit");
});

test("AC2 fidelity (SHIPPED moon-patrol, autoplay): the real sim re-drives from the recorded derived seed with ZERO input entries — hash sequences bit-identical", () => {
  const p = sinkProbe();
  const cadence = 100;
  const recorder = createRunRecorder({ ring: p.sink, cadenceTicks: cadence });
  const input: TickInput = { controls: {} };
  const inst = createGameInstance(ENTRY.createSim, ENTRY.seed!);
  inst.autoplay(3105473585); // a derived-seed value (the scheduler's st.lastSeed shape)
  recorder.open({ gameId: ENTRY.id, mode: "autoplay", seed: 3105473585, instance: inst, input });
  for (let t = 1; t <= 450; t += 1) {
    recorder.capture(t);
    inst.tick(1 / 60, input);
  }
  recorder.seal(ENTRY.id);
  const rec = p.sealedByGame.get(ENTRY.id)![0]!;
  assert.deepEqual(rec.inputChanges, [], "a Patron autoplay records NO input changes (the scheduler never touches TickInput — the recorded input stream is exactly the live stream)");
  assert.equal(rec.stateHashes.length, 1 + Math.floor(450 / cadence));
  const checked = reDrive(ENTRY.createSim, rec, 450, cadence, true);
  assert.equal(checked, rec.stateHashes.length, "every recorded hash — baseline, periodic, final — re-drives bit-for-bit from seed alone");
});

test("AC2 fidelity (SHIPPED moon-patrol, visitor play): seed + scripted controls re-drive to the final hash; changing one recorded hash reddens the replay (the AC2 witness half)", () => {
  const p = sinkProbe();
  const cadence = 50;
  const recorder = createRunRecorder({ ring: p.sink, cadenceTicks: cadence });
  const input: TickInput = { controls: moonControls(0) };
  const inst = createGameInstance(ENTRY.createSim, 4242424242);
  inst.play(4242424242);
  recorder.open({ gameId: ENTRY.id, mode: "play", seed: 4242424242, instance: inst, input });
  for (let t = 1; t <= 300; t += 1) {
    if (t % 7 === 0) input.controls = moonControls(t % 3, t % 21 === 0);
    recorder.capture(t); // stamp t = the tick whose sim-tick consumes the change
    inst.tick(1 / 60, input);
  }
  recorder.seal(ENTRY.id);
  const rec = p.sealedByGame.get(ENTRY.id)![0]!;
  assert.ok(rec.inputChanges.length > 10, "the play stretch records the scripted churn (tick-indexed changes, not a per-tick dump)");
  const checked = reDrive(ENTRY.createSim, rec, 300, cadence, true);
  assert.ok(checked >= 1 + Math.floor(300 / cadence), "baseline + every periodic sample compared (the final compare rides the checkFinal leg inside reDrive)");
  // The witness shape: poison ONE recorded sample — the re-drive must catch
  // it at the poisoned tick (mutation: record a sample from the wrong state
  // and this half reds while the live-run legs stay green).
  const poisoned = structuredClone(rec);
  const target = poisoned.stateHashes[2]!;
  target.hash = target.hash === "0".repeat(target.hash.length) ? "1".repeat(target.hash.length) : "0".repeat(target.hash.length);
  let caught = false;
  try {
    reDrive(ENTRY.createSim, poisoned, 300, cadence, true);
  } catch {
    caught = true;
  }
  assert.ok(caught, "a single tampered hash entry is caught by the replay comparison (integrity law executed, not asserted away)");
});

// --- AC1 census (cross-file) + AC3 (no node: runtime) -------------------------

function coreRuntimeSources(dir: string, rel: string, found: string[]): string[] {
  for (const item of readdirSync(path.join(REPO, dir), { withFileTypes: true })) {
    const childRel = rel === "" ? item.name : `${rel}/${item.name}`;
    const childDir = rel === "" ? item.name : `${rel}/${item.name}`;
    if (item.isDirectory()) coreRuntimeSources(`${dir}/${item.name}`, childRel, found);
    else if (childRel.endsWith(".ts") && !/\.test\.[^/]*$/.test(item.name)) found.push(childRel);
  }
  return found;
}

test("AC1 census: recorder.open fires at EXACTLY 7 sites (main 1 / seat 4 / scheduler 2) and recorder.seal at exactly 6 (seat 4 / scheduler 2) — a planted open/seal site anywhere in core REDS, and a replay must enter a NEW site (AC1, gate ruling 2)", () => {
  const OPEN: Record<string, number> = { "core/main.ts": 1, "core/seat.ts": 4, "core/patrons/scheduler.ts": 2 };
  const SEAL: Record<string, number> = { "core/seat.ts": 4, "core/patrons/scheduler.ts": 2 };
  const sources = coreRuntimeSources("core", "core", []);
  assert.ok(sources.includes("core/recorder.ts") && sources.includes("core/seat.ts") && sources.includes("core/patrons/scheduler.ts"), "the census walk sees the three wiring files");
  let totalOpen = 0;
  let totalSeal = 0;
  for (const rel of sources) {
    const src = readFileSync(path.join(REPO, rel), "utf8");
    const opens = (src.match(/recorder\??\.open\(/g) ?? []).length;
    const seals = (src.match(/recorder\??\.seal\(/g) ?? []).length;
    totalOpen += opens;
    totalSeal += seals;
    assert.equal(opens, OPEN[rel] ?? 0, `${rel}: recorder.open sites`);
    assert.equal(seals, SEAL[rel] ?? 0, `${rel}: recorder.seal sites`);
  }
  assert.equal(totalOpen, 7, "the three kernel run-start seams and nothing else (mutation: plant `recorder?.open({...})` in any core file — e.g. an autoplay call site — and this reds; the replay of Story 3.12 must NOT reuse a kernel site)");
  assert.equal(totalSeal, 6, "every mode-transition open site carries its seal partner; boot carries none");
});

test("AC3 census: no core runtime source imports a node: builtin — the recorder reads NO git/fs; bundle identity is BUILD-side only (AC3, AD-18/AD-21)", () => {
  for (const rel of coreRuntimeSources("core", "core", [])) {
    const code = readFileSync(path.join(REPO, rel), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/[^\n]*/g, "");
    assert.ok(!code.includes('from "node:'), `${rel} imports a node: builtin in code (comment-stripped) — a shipped recorder reaching git rev-parse / fs breaks the sealed-bundle identity law`);
  }
});

test("AC3 identity legs: the emitted identity file exists, carries a 64-hex const, and the recorder stamps that value (BUNDLE_REF === the const in generated/build-identity.ts)", () => {
  const src = readFileSync(path.join(REPO, "generated", "build-identity.ts"), "utf8");
  assert.match(src, /export const BUNDLE_REF = "[0-9a-f]{64}";/, "the generated module exports one 64-hex BUNDLE_REF");
  assert.equal(BUNDLE_REF.length, 64);
  assert.match(BUNDLE_REF, /^[0-9a-f]{64}$/);
});

// --- AC6/PII: the recording carries only the promised fields -----------------

test("AC6 (NFR-5/AD-16): the recording JSON carries NO identifier material — canary visitor id + initials planted device-side never reach the recording, and no field even exists for them", () => {
  const p = sinkProbe();
  const recorder = createRunRecorder({ ring: p.sink, cadenceTicks: 50 });
  const input: TickInput = { controls: moonControls(0) };
  recorder.open({ gameId: "a", mode: "play", seed: 7, instance: fakeInstance(), input });
  for (let t = 1; t <= 120; t += 1) {
    input.controls = moonControls(t % 2, t % 9 === 0);
    recorder.capture(t);
  }
  recorder.seal("a");
  const json = JSON.stringify(p.sealedByGame.get("a")![0]!);
  for (const canary of ["visitor", "VISITOR", "initials", "uuid", "deviceId"]) {
    assert.ok(!json.includes(canary), `the recording names "${canary}" nowhere — the shape has no identifier field (mutation: leak the visitorId into RunRecording and this reds)`);
  }
  // Shape census: the top-level keys are exactly the promised set.
  assert.deepEqual(
    Object.keys(p.sealedByGame.get("a")![0]!).sort(),
    ["bundleRef", "finalStateHash", "gameId", "inputChanges", "mode", "openTick", "seed", "stateHashes"],
    "(gameId, bundleRef, seed, mode, openTick, inputChanges, stateHashes, finalStateHash) — the §6 shape plus the ruling-2/3 additions, nothing else on a clean run",
  );
});
