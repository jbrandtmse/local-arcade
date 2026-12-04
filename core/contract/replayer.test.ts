// Story 3.12 AC1/AC2/AC3/AC4(iii)/AC8-headless legs for the shipped
// replayer core (core/contract/replayer.ts). The fixtures are recorded
// through the REAL recorder with the PRODUCTION tick order — the loop ticks
// instances before kernel systems (loop.ts:71), the recorder system runs
// first among systems (main.ts) — so the recording bytes carry production
// alignment: a sample stamped s is the state right AFTER sim-tick s, and a
// change stamped t is consumed by sim-tick t. (recorder.test.ts's rig
// captures before ticking; that rig-local order is not what the shipped
// product writes, and this file re-derives the recordings the shipped
// replayer must actually consume.)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { stripComments } from "../../ci/scan-support.mjs";
import { createRunRecorder, type RunRecording } from "../recorder.ts";
import { createSupervisor } from "../supervisor.ts";
import {
  createGameInstance,
  loadRecording,
  replayRecording,
  type ReplayRecording,
  type SimFactory,
  type TickInput,
} from "./index.ts";
import { BUNDLE_REF } from "../../generated/build-identity.ts";
import { gameRegistry } from "../../generated/game-registry.ts";

const ENTRY = gameRegistry.find((e) => e.id === "moon-patrol")!;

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

/** A deterministic counter sim through the REAL wrapper (the same rig as
 * recorder.test.ts — state forks on any replay divergence). */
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

interface RecordOpts {
  gameId?: string;
  ticks: number;
  cadence: number;
  bootEpoch?: string;
  byteBudget?: number;
  openTickChurn?: boolean; // churn controls BEFORE the open (an openTick-stamped entry)
  onTick?: (t: number, input: TickInput) => void;
  /** tick the sim throws at (a supervisor-wrapped fault path drives the
   * recorder's onFault consumer — the production fault wiring, main.ts). */
  faultAt?: number;
  /** supervisor counter pre-seed for the fault rig (the marker-counter shape). */
  faultCounterStart?: number;
}

/** The production-order recording rig: mode entry → recorder.open → every
 * tick `inst.tick(...)` then `recorder.capture(t)`; fault rigs route the
 * throw through a real supervisor wired to recorder.onFault (the same fanout
 * main.ts installs) and stop where production stops recording. */
function recordRun(createSim: SimFactory, seed: number, mode: RunRecording["mode"], opts: RecordOpts): RunRecording {
  const gameId = opts.gameId ?? "alpha";
  const sealed: RunRecording[] = [];
  const sink = {
    flush() {},
    seal(_g: string, rec: RunRecording) {
      sealed.push(rec);
    },
  };
  const recorder = createRunRecorder({
    ring: sink,
    cadenceTicks: opts.cadence,
    byteBudget: opts.byteBudget,
    bootEpoch: opts.bootEpoch,
  });
  const input: TickInput = { controls: {} };
  if (opts.openTickChurn) input.controls = moonControls(2);
  const inst = createGameInstance(createSim, seed);
  if (mode === "attract") inst.attract();
  else if (mode === "autoplay") inst.autoplay(seed);
  else inst.play(seed);
  recorder.open({ gameId, mode, seed, instance: inst, input });
  const supervisor = opts.faultAt === undefined
    ? null
    : createSupervisor((entry) => recorder.onFault(entry), opts.faultCounterStart ?? 0);
  for (let t = 1; t <= opts.ticks; t += 1) {
    opts.onTick?.(t, input);
    if (supervisor === null) {
      inst.tick(1 / 60, input);
    } else {
      const inv = supervisor.invoke({
        tick: t,
        gameId,
        hook: "tick",
        call: () => inst.tick(1 / 60, input),
      });
      if (!inv.ok) break; // the fault sealed the run (recorder.onFault); the room's loop keeps ticking but the recording ends here
    }
    recorder.capture(t);
  }
  if (supervisor === null) recorder.seal(gameId);
  return sealed[sealed.length - 1]!;
}

// --- AC1: clean re-drive and LOCALIZATION -----------------------------------

test("AC1: a clean autoplay recording re-drives ok with endReason final — baseline anchor, every periodic sample (pre-tick law per production alignment), and the final hash re-presented at the seal tick", () => {
  const rec = recordRun(counterSim(), 21, "autoplay", {
    ticks: 160,
    cadence: 25,
    onTick: (t, input) => {
      if (t % 10 === 0) input.controls = moonControls((t / 10) % 3);
    },
  });
  const res = replayRecording(counterSim(), rec as ReplayRecording);
  assert.equal(res.ok, true, `clean re-drive: ${JSON.stringify(res.firstDivergence ?? {})}`);
  assert.equal(res.endReason, "final");
  assert.equal(res.endTick, 160, "the final hash re-presents at the seal tick — the end the headless law detects (no seal tick is stored)");
  assert.equal(res.samplesCompared, 1 + Math.floor(160 / 25));
});

test("AC1 witness: poisoning ONE recorded sample makes the output name exactly that sample's tick with expected/actual hashes (localization, not a verdict)", () => {
  const rec = recordRun(counterSim(), 21, "autoplay", {
    ticks: 160,
    cadence: 25,
    onTick: (t, input) => {
      if (t % 10 === 0) input.controls = moonControls((t / 10) % 3);
    },
  });
  const poisoned = structuredClone(rec) as ReplayRecording;
  const target = poisoned.stateHashes[3]!; // a periodic sample, not the baseline
  target.hash = target.hash === "0".repeat(target.hash.length) ? "1".repeat(target.hash.length) : "0".repeat(target.hash.length);
  const res = replayRecording(counterSim(), poisoned);
  assert.equal(res.ok, false);
  assert.ok(res.firstDivergence, "the divergence is localized, not swallowed");
  assert.equal(res.firstDivergence!.tick, target.tick, "the first differing cycle IS the poisoned sample's tick");
  assert.equal(res.firstDivergence!.expected, target.hash, "expected = the poisoned recorded hash");
  assert.equal(res.firstDivergence!.actual, rec.stateHashes[3]!.hash, "actual = the re-driven wrapper hash");
});

test("AC1/AC8: a truncated (overBudget) recording drives to the recorded prefix end and re-presents the cut's final hash there (endReason budget)", () => {
  // A tiny budget forces truncateSeal mid-run (recorder.ts ruling 3); the
  // control stream churns so the cut tick carries a stamped change (the
  // prefix end). constant-entry counterSim advances every tick, so the
  // final hash re-presents exactly at the cut, never earlier.
  const rec = recordRun(counterSim(), 7, "autoplay", {
    ticks: 300,
    cadence: 50,
    byteBudget: 400,
    onTick: (t, input) => {
      if (t % 3 === 0) input.controls = moonControls(t % 5);
    },
  });
  assert.equal(rec.overBudget, true, "the rig actually truncate-sealed");
  const res = replayRecording(counterSim(), rec as ReplayRecording);
  assert.equal(res.ok, true, JSON.stringify(res.firstDivergence ?? {}));
  assert.equal(res.endReason, "budget");
  assert.ok(res.endTick !== null);
});

// --- AC3: the recorded seed is used VERBATIM --------------------------------

test("AC3 witness: a planted seed mismatch is caught at the FIRST comparison and localized at the baseline tick", () => {
  const rec = recordRun(counterSim(), 21, "autoplay", { ticks: 60, cadence: 10 });
  const tampered = structuredClone(rec) as ReplayRecording;
  tampered.seed = tampered.seed + 1;
  const res = replayRecording(counterSim(), tampered);
  assert.equal(res.ok, false);
  assert.ok(res.firstDivergence);
  assert.equal(res.firstDivergence!.tick, rec.openTick, "the first comparison (the baseline anchor) catches the seed fork");
});

test("AC3 positive: a SHIPPED moon-patrol Patron recording (seed = a derived-seed value, zero input entries) re-drives bit-identically from recording.seed alone — nothing at replay time recomputes the derivation", () => {
  const derived = 3105473585; // the scheduler's st.lastSeed shape (derivedSeed result)
  const rec = recordRun(ENTRY.createSim, derived, "autoplay", { ticks: 450, cadence: 100 });
  assert.deepEqual(rec.inputChanges, [], "the autoplay stretch records no input changes — the re-drive input stream is exactly the live one");
  const res = replayRecording(ENTRY.createSim, rec as ReplayRecording);
  assert.equal(res.ok, true, JSON.stringify(res.firstDivergence ?? {}));
  assert.equal(res.endReason, "final");
  assert.equal(res.endTick, 450);
  assert.equal(res.samplesCompared, rec.stateHashes.length, "every recorded hash — baseline and periodic — matched; the final rode the end detection");
  assert.deepEqual(res.samples, rec.stateHashes, "the drive's hash LIST equals the recording's own — the list the DW-7 cross-engine leg compares (epics:756)");
});

// --- Story 3.12 CR addition: the ATTRACT tier (W3's live-seed law) ----------
// For an ATTRACT-sealed run the construction seed at createGameInstance is
// the instance's ONLY rng path — wrapper.ts's attract() re-seeds nothing,
// while autoplay()/play() re-seed at their hooks. The whole pre-CR suite
// re-drove autoplay/play rows only, so planting a CONSTANT at the
// construction site survived every leg (gap witness: "tests 12 / pass 12"
// under createGameInstance(createSim, 0)); these legs are the carriers that
// make it a RED-producing plant.

/** A contract-only fixture sim that consumes ctx.rng every tick (state
 * forks on any rng divergence; baseline state is seed-independent). */
function rngDriftSim(): SimFactory {
  return (ctx) => {
    const state = ctx.gated({ t: 0, roll: 0 });
    return {
      tick() {
        state.t += 1;
        state.roll = Math.round(ctx.rng.range(-1000, 1000));
      },
      events() {
        return [];
      },
      snapshot() {
        return { t: state.t, roll: state.roll };
      },
      attract() {},
    };
  };
}

test("AC3 attract tier: a clean ATTRACT recording of an rng-consuming fixture sim re-drives bit-identically — the construction seed (rec.seed verbatim) drives the whole rng stream because attract() never re-seeds (witness: pin createGameInstance's seed arg to a constant at replayer.ts and this leg REDS at the first periodic sample)", () => {
  const rec = recordRun(rngDriftSim(), 991, "attract", { ticks: 120, cadence: 15 });
  assert.equal(rec.mode, "attract");
  assert.equal(rec.seed, 991, "the row carries the run's construction seed verbatim (production attract rows carry their seedOf/registry value the same way)");
  const res = replayRecording(rngDriftSim(), rec as ReplayRecording);
  assert.equal(res.ok, true, JSON.stringify(res.firstDivergence ?? {}));
  assert.equal(res.endReason, "final");
  assert.equal(res.endTick, 120);
  assert.equal(res.samplesCompared, 1 + Math.floor(120 / 15));
});

test("AC3 attract witness: a seed tamper on an ATTRACT run is caught at the FIRST PERIODIC sample, NOT the baseline — the entry snapshot is seed-independent, so only the construction rng forks (this localization pins the construction SITE itself; the autoplay tamper leg above catches at the baseline via the hook re-seed)", () => {
  const rec = recordRun(rngDriftSim(), 991, "attract", { ticks: 120, cadence: 15 });
  const tampered = structuredClone(rec) as ReplayRecording;
  tampered.seed = tampered.seed + 1;
  const res = replayRecording(rngDriftSim(), tampered);
  assert.equal(res.ok, false);
  assert.ok(res.firstDivergence);
  assert.equal(res.firstDivergence!.tick, 15, "the baseline (tick 0) matches — the fork surfaces at the first rng-consuming sample, proving the CONSTRUCTION seed is live, not the hook");
});

test("AC4(iii): the replayer re-drives a contract-only fixture sim (ctx.rng + ctx.gated through the wrapper, a canonical roundBreak it never consumes) — the contract surface alone suffices, zero game cooperation", () => {
  const fixtureSim: SimFactory = (ctx) => {
    const state = ctx.gated({ t: 0, roll: 0 });
    let out: { type: string; payload: unknown }[] = [];
    return {
      tick(_dt, input) {
        const axes = input.controls.axes as { move?: number } | undefined;
        state.t += 1;
        state.roll = Math.round(ctx.rng.range(-100, 100));
        state.roll += (axes?.move ?? 0);
        if (state.t === 100) out.push({ type: "roundBreak", payload: { at: state.t } });
      },
      events() {
        const p = out;
        out = [];
        return p;
      },
      snapshot() {
        return { t: state.t, roll: state.roll };
      },
      attract() {},
      autoplay() {},
    };
  };
  const rec = recordRun(fixtureSim, 777, "autoplay", {
    ticks: 130,
    cadence: 30,
    onTick: (t, input) => {
      if (t % 17 === 0) input.controls = { axes: { move: t % 4 } };
    },
  });
  const res = replayRecording(fixtureSim, rec as ReplayRecording);
  assert.equal(res.ok, true, JSON.stringify(res.firstDivergence ?? {}));
  assert.equal(res.endReason, "final");
});

// --- AC2: the fault marker re-fires at the SAME {tick, errorId} -------------

test("AC2 witness: recorded marker moon-patrol.tick#3 at tick 40 re-fires BYTE-IDENTICALLY at 40 — the harness supervisor counter pre-seeded to 3−1 (supervisor.ts:88 stays the format's single source)", () => {
  const throwingSim: SimFactory = () => {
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
  const rec = recordRun(throwingSim, 5, "autoplay", {
    gameId: "moon-patrol",
    ticks: 200,
    cadence: 10,
    faultAt: 40,
    faultCounterStart: 2, // the third fault in the room's ledger gets #3
  });
  assert.ok(rec.fault, "the rig actually fault-sealed");
  assert.equal(rec.fault!.errorId, "moon-patrol.tick#3");
  assert.equal(rec.fault!.tick, 40);
  const res = replayRecording(throwingSim, rec as ReplayRecording);
  assert.equal(res.ok, true);
  assert.equal(res.endReason, "marker");
  assert.equal(res.fault!.match, true);
  assert.deepEqual(res.fault!.fired, { tick: 40, errorId: "moon-patrol.tick#3" }, "the re-fired errorId is identical INCLUDING the counter");
});

test("AC2 (I/O matrix): a clean sim that never throws where the marker sits → mismatch, not ok (the exit-1 leg)", () => {
  const throwingSim: SimFactory = () => {
    let n = 0;
    return {
      tick() {
        n += 1;
        if (n === 40) throw new Error("the planted fault");
      },
      events() {
        return [];
      },
      snapshot() {
        return { n };
      },
      attract() {},
      autoplay() {},
    };
  };
  const rec = recordRun(throwingSim, 5, "autoplay", { ticks: 200, cadence: 10, faultAt: 40 });
  const benignSim: SimFactory = () => {
    let n = 0;
    return {
      tick() {
        n += 1;
      },
      events() {
        return [];
      },
      snapshot() {
        return { n };
      },
      attract() {},
      autoplay() {},
    };
  };
  const res = replayRecording(benignSim, rec as ReplayRecording);
  assert.equal(res.ok, false);
  assert.equal(res.fault!.match, false);
  assert.equal(res.fault!.fired, undefined, "the re-drive fired nothing");
  assert.deepEqual(res.fault!.expected, { tick: 40, errorId: rec.fault!.errorId });
});

// --- AC8: load posture — freshness, malformed, bootEpoch --------------------

test("AC8 witness: a stale bundleRef REFUSES at load naming BOTH refs; stale-ok drives anyway and the re-drive still localizes", () => {
  const rec = recordRun(counterSim(), 21, "autoplay", { ticks: 60, cadence: 10 });
  const stale = structuredClone(rec) as ReplayRecording;
  stale.bundleRef = "0".repeat(64); // a row from a different build (the DW-106-era value would do too)
  assert.throws(
    () => loadRecording(JSON.stringify(stale)),
    (err: Error) => /stale recording/.test(err.message) && err.message.includes("0".repeat(64)) && err.message.includes(BUNDLE_REF),
    "the refusal names recording.bundleRef AND the current BUNDLE_REF",
  );
  const loaded = loadRecording(JSON.stringify(stale), { staleOk: true });
  assert.equal(loaded.bundleRef, stale.bundleRef, "the override loads the row verbatim");
  const res = replayRecording(counterSim(), loaded);
  assert.equal(res.ok, true, "stale-ok output stays localized — the drive runs and reproduces (same-build fixture)");
});

test("AC8: the bootEpoch triple leg rides the recording; re-drive IGNORES it (mutating the epoch changes nothing about the drive)", () => {
  const rec = recordRun(counterSim(), 21, "autoplay", { ticks: 60, cadence: 10, bootEpoch: "11111111-2222-4333-8444-555555555555" });
  assert.equal((rec as RunRecording).bootEpoch, "11111111-2222-4333-8444-555555555555", "the recorder stamps the injected per-boot nonce verbatim");
  const other = structuredClone(rec) as ReplayRecording;
  other.bootEpoch = "66666666-7777-4888-8999-000000000000";
  const res = replayRecording(counterSim(), other);
  assert.equal(res.ok, true, "bootEpoch never reaches the sim/seed path — a different boot's epoch re-drives identically");
});

test("AC8: malformed load posture — unparseable JSON and broken shapes refuse with named reasons (the ring tolerant-reader idiom at the CLI seam)", () => {
  assert.throws(() => loadRecording("{not json"), /malformed recording JSON/);
  assert.throws(() => loadRecording("[]"), /expected one JSON object/);
  const rec = recordRun(counterSim(), 21, "autoplay", { ticks: 30, cadence: 10 }) as unknown as Record<string, unknown>;
  assert.throws(() => loadRecording(JSON.stringify({ ...rec, stateHashes: [] })), /stateHashes missing/);
  const anchorOff = structuredClone(rec) as Record<string, unknown>;
  (anchorOff.stateHashes as { tick: number }[])[0]!.tick += 1;
  assert.throws(() => loadRecording(JSON.stringify(anchorOff)), /first sample must anchor openTick/);
  assert.throws(() => loadRecording(JSON.stringify({ ...rec, mode: "replay" })), /not attract\|autoplay\|play/);
});

test("CR load law: a fault marker with a NON-INTEGER, non-finite, or negative tick REFUSES at load — the marker tick IS a fault row's drive end-bound (replayRecording and core/replay.ts bound at it), and a JSON 1e400 parses to Infinity (CR hang witness: the shipped CLI ran >15 s with no output on such a row; mutation: drop the Number.isInteger clause in loadRecording and the tampered literals load and the drive spins)", () => {
  const fixtures = path.resolve(import.meta.dirname, "..", "..", "tools", "fixtures");
  const raw = readFileSync(path.join(fixtures, "replay-moon-patrol-faulted.rec.json"), "utf8");
  const infinite = raw.replace('"tick": 130', '"tick": 1e400');
  const fractional = raw.replace('"tick": 130', '"tick": 130.5');
  const negative = raw.replace('"tick": 130', '"tick": -1');
  assert.notEqual(infinite, raw, "the tampers applied — the committed fixture's fault tick literal is 130");
  assert.throws(() => loadRecording(infinite), /non-negative integer/);
  assert.throws(() => loadRecording(fractional), /non-negative integer/);
  assert.throws(() => loadRecording(negative), /non-negative integer/);
});

// --- Story 3.12 QA addition: the wrapper-scope scan -------------------------

const REPO = path.resolve(import.meta.dirname, "..", "..");

test("QA scan: the COMMENT-STRIPPED core/contract/wrapper.ts names no bootEpoch — the run-identity TRIPLE and its per-boot epoch stay recorder-side (recorder.ts stamps it, storage.ts upserts on it); the contract wrapper keeps the 3-member InstanceMode seam (AC6). The scan proves ITSELF: the stripped replayer.ts DOES name bootEpoch where it legitimately lives (a scanner blind everywhere is the vacuous-green shape this self-pin refuses; witness: name the identifier in core/contract/wrapper.ts and this scan REDS)", () => {
  const wrapper = stripComments(readFileSync(path.join(REPO, "core", "contract", "wrapper.ts"), "utf8"));
  assert.doesNotMatch(wrapper, /bootEpoch/, "a bootEpoch inside the contract wrapper forks the run-identity law into the wrapper tier — AC6/DW-106 keep it a single owner (recorder/storage)");
  assert.match(stripComments(readFileSync(path.join(REPO, "core", "contract", "replayer.ts"), "utf8")), /bootEpoch/, "self-proof: the same scan SEES bootEpoch where it is legal — the doesNotMatch above is a real assertion, not a blind scanner");
});
