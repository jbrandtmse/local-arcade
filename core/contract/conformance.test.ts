// Story 3.1 pinning: the contract-conformance runner. The fixture sim pins
// every check the runner makes (protocol order, dt=1/60, delivered-controls
// grammar, attract liveness, autoplay-to-end, twin determinism) and every
// red path (dead machine, never-ending autoplay, missing autoplay hook,
// twin hash/payload divergence, grammar violations). The real Moon Patrol
// sim passes the same runner headless to a canonical end state inside a
// generous cap, and its delivered tick-input slots pin the declared scheme
// (axes.move, buttons.start/jump/fire — the manifest↔generated-entry parity
// set; the sim's read side is pinned by the lint-bans real-repo witness).
import test from "node:test";
import assert from "node:assert/strict";
import { runConformance, type ButtonValue, type ConformanceOptions, type ControlsValue } from "./conformance.ts";
import { runConformance as runConformanceViaSurface } from "./index.ts";
import { createGameInstance, type GameControls, type SimContext, type SimEvent, type SimHooks } from "./wrapper.ts";
import { gameRegistry } from "../../generated/game-registry.ts";

const CONTROLS: GameControls = { vocab: 1, axes: ["move"], buttons: ["fire"], aim: ["look"] };

// Per-tick script exercising every slot grammar: axis in [-1,1], button
// {down, pressed} with an edge, aim {dx, dy} deltas.
function script(tick: number): ControlsValue {
  return {
    axes: { move: ((tick % 5) - 2) / 2 },
    buttons: { fire: { down: tick % 2 === 0, pressed: tick % 3 === 0 } },
    aim: { look: { dx: tick % 2 === 0 ? 1 : -1, dy: 0 } },
  };
}

interface FixtureOpts {
  endAt?: number; // autoplay tick (1-based sim counter) that pays roundBreak
  attractAdvances?: boolean; // false = Dead Machine (attract tick mutates nothing)
  neverEnds?: boolean;
  withAutoplay?: boolean; // false = no autoplay hook at all
  shared?: { n: number }; // cross-instance counter = the planted nondeterminism
  payloadDrift?: { n: number }; // payload-ONLY cross-run drift (state untouched): the end event carries run-visibility
  calls?: string[]; // call-order witness ("tick", "events", ...)
}

function fixtureSim(opts: FixtureOpts = {}) {
  return (ctx: SimContext): SimHooks => {
    const state = ctx.gated({ t: 0, attractT: 0, roll: 0 });
    let mode: "attract" | "autoplay" = "attract";
    let out: SimEvent[] = [];
    const hooks: SimHooks = {
      tick(_dt, _input) {
        opts.calls?.push("tick");
        if (mode === "attract") {
          if (opts.attractAdvances !== false) state.attractT += 1;
          return;
        }
        state.t += 1;
        state.roll = ctx.rng.uniform(); // seed-derived; identical across twins
        if (opts.neverEnds !== true && state.t === (opts.endAt ?? 25)) {
          const run = opts.payloadDrift ? { run: (opts.payloadDrift.n += 1) } : {};
          out.push({ type: "roundBreak", payload: { at: state.t, ...run } });
        }
      },
      events() {
        opts.calls?.push("events");
        const pulled = out;
        out = [];
        return pulled;
      },
      snapshot() {
        if (opts.shared != null) {
          opts.shared.n += 1; // run-visibility: the twin legs must diverge
          return { t: state.t, attractT: state.attractT, roll: state.roll, n: opts.shared.n };
        }
        return { t: state.t, attractT: state.attractT, roll: state.roll };
      },
      attract() {
        opts.calls?.push("attract");
        mode = "attract";
      },
    };
    if (opts.withAutoplay !== false) {
      hooks.autoplay = (_seed: number) => {
        opts.calls?.push("autoplay");
        mode = "autoplay";
      };
    }
    return hooks;
  };
}

function opts(over: Partial<ConformanceOptions> = {}): ConformanceOptions {
  return { attractCycles: 2, attractCycleTicks: 8, autoplayCap: 1000, controlsScript: script, ...over };
}

test("fixture sim passes conformance: protocol order, dt pin, grammar, attract liveness, twin autoplay, observed scheme", () => {
  const calls: string[] = [];
  const report = runConformance(fixtureSim({ endAt: 25, calls }), CONTROLS, 42, opts());
  assert.deepEqual(
    report.observedSlotPaths,
    ["aim.look", "axes.move", "buttons.fire"],
    "the runner delivered exactly the declared scheme at the sim seam (mutation: declare an extra slot the runner does not feed and this pin moves; the grammar check reddens first)",
  );
  assert.equal(report.attractHashes.length, 2);
  assert.notEqual(report.attractHashes[0], report.attractHashes[1], "attract hash advances per cycle (mutation: make the attract tick mutate nothing and runConformance throws Dead Machine before reaching this pin)");
  assert.equal(report.autoplayRuns.length, 2);
  const [first, second] = report.autoplayRuns;
  assert.deepEqual(second, first, "same seed -> identical stateHash sequence and end event (mutation: strip the rng roll from the snapshot and the twins still match; inject a run counter via opts.shared and they diverge — red leg below)");
  assert.equal(first!.endTick, 24, "first roundBreak tick recorded");
  assert.equal(first!.endEvent.type, "roundBreak", "a canonical end event fires (AD-6)");

  // Calling protocol (AD-8): attract block is exactly tick→events per tick,
  // every tick at the pinned dt.
  assert.equal(calls[0], "attract", "the runner enters through attract mode first");
  const attractBlock = calls.slice(1, 17);
  assert.deepEqual(
    attractBlock,
    Array.from({ length: 8 }, () => ["tick", "events"]).flat(),
    "events-after-tick per tick in the attract phase (mutation: have the runner skip the per-tick events() pull and this block loses every events entry)",
  );
  assert.ok(calls.includes("autoplay"), "autoplay mode switch went through the wrapper");
});

test("dead machine reddens: an attract tick that mutates nothing never advances the stateHash", () => {
  assert.throws(
    () => runConformance(fixtureSim({ attractAdvances: false }), CONTROLS, 7, opts()),
    /attract cycle 0 left the stateHash unchanged — Dead Machine/,
    "AD-8/AD-15 liveness (mutation: let the attract tick advance a clock and the throw disappears)",
  );
});

test("autoplay that never ends reddens at the cap", () => {
  assert.throws(
    () => runConformance(fixtureSim({ neverEnds: true }), CONTROLS, 7, opts({ autoplayCap: 100 })),
    /reached no canonical gameEnded\/roundBreak within 100 ticks/,
    "AD-6 canonical end is mandatory for an autoplay run (mutation: emit roundBreak again and the run passes — the neverEnds pin is what reddens)",
  );
});

test("a missing autoplay hook is only legal for presentationOnly games", () => {
  assert.throws(
    () => runConformance(fixtureSim({ withAutoplay: false }), CONTROLS, 7, opts()),
    /autoplay\(seed\) hook absent/,
    "AD-8 museum-class rule (mutation: withAutoplay: true and the throw disappears)",
  );
  const report = runConformance(fixtureSim({ withAutoplay: false }), CONTROLS, 7, opts({ presentationOnly: true }));
  assert.deepEqual(report.autoplayRuns, [], "presentationOnly skips the autoplay legs entirely");
  assert.equal(report.attractHashes.length, 2, "liveness still enforced for museum class");
});

test("twin nondeterminism reddens: the same seed must reproduce the hash sequence", () => {
  const shared = { n: 0 };
  assert.throws(
    () => runConformance(fixtureSim({ shared }), CONTROLS, 7, opts()),
    /twin autoplay determinism diverged at tick \d+/,
    "AD-4 reproducibility (mutation: drop the shared counter from the snapshot and the twins match — green)" ,
  );
});

test("twin END-EVENT payload divergence reddens even when the hash sequences match", () => {
  // State untouched (hashes identical); only the end event's payload carries
  // a cross-run counter — the score-payload class of reproducibility break.
  const drift = { n: 0 };
  assert.throws(
    () => runConformance(fixtureSim({ payloadDrift: drift }), CONTROLS, 7, opts()),
    /twin autoplay runs ended differently \(tick 24\/roundBreak vs 24\/roundBreak\)/,
    "the twin check compares the WHOLE canonical end event, payload included (AD-6; mutation: drop the canonicalSerialize(payload) term from the comparison in conformance.ts and this leg goes green — the payload drift walks through)",
  );
});

test("controls grammar violations at the sim seam throw TypeErrors", () => {
  const outOfRange = () => runConformance(fixtureSim(), CONTROLS, 7, opts({
    controlsScript: (t) => ({ ...script(t), axes: { move: 2 } }),
  }));
  assert.throws(outOfRange, (err: unknown) => err instanceof TypeError && /finite axis number in \[-1, 1\]/.test((err as TypeError).message), "axis grammar (mutation: return move in range and the leg passes)");

  const bareBooleanButton = () => runConformance(fixtureSim(), CONTROLS, 7, opts({
    controlsScript: (t) => ({ ...script(t), buttons: { fire: true as unknown as ButtonValue } }),
  }));
  assert.throws(bareBooleanButton, (err: unknown) => err instanceof TypeError && /must be a \{down, pressed\} button value/.test((err as TypeError).message), "a bare boolean is not a button value — the AD-7 grammar is {down, pressed}");

  const inventedSlot = () => runConformance(fixtureSim(), CONTROLS, 7, opts({
    controlsScript: (t) => ({ ...script(t), axes: { move: 0, strafe: 0 } }),
  }));
  assert.throws(inventedSlot, (err: unknown) => err instanceof TypeError && /axes.strafe is not a declared slot/.test((err as TypeError).message), "the kernel maps ONLY declared slots (AD-7/AD-16)");

  const inventedKind = () => runConformance(fixtureSim(), CONTROLS, 7, opts({
    controlsScript: (t) => ({ ...script(t), spinners: {} }) as unknown as ControlsValue,
  }));
  assert.throws(inventedKind, (err: unknown) => err instanceof TypeError && /outside the slot-kind menu/.test((err as TypeError).message), "the vocabulary is additive, never invented");
});

test("the wrapper pins the runner probes: wrong dt and an extra input field both TypeError", () => {
  const inst = createGameInstance(fixtureSim(), 3);
  assert.throws(
    () => inst.tick(1 / 30, { controls: { axes: { move: 0 }, buttons: {}, aim: {} } }),
    TypeError,
    "dt pinned to 1/60 (mutation: revert the wrapper's dt check at wrapper.ts:212 and this assert loses its TypeError — red; the runConformance probe throws on the same broken pin)",
  );
  assert.throws(
    () => inst.tick(1 / 60, { controls: { axes: { move: 0 }, buttons: {}, aim: {} }, extra: 1 } as never),
    TypeError,
    "tick input carries exactly one field: controls (mutation: revert the single-field input check in wrapper.ts and this assert loses its TypeError)",
  );
});

// QA (Story 3.1 gap-hunt): the spec lands the runner through the contract's
// public surface ("core/contract/conformance.ts + core/contract/index.ts
// re-export") and 3.2's gate imports it that way - like every other Core
// consumer - yet no executed leg reached the runner through index.ts.
test("QA: the public surface re-exports runConformance and drives the contract", () => {
  assert.equal(runConformanceViaSurface, runConformance, "index.ts re-exports the runner itself, not a copy");
  const report = runConformanceViaSurface(fixtureSim({ withAutoplay: false }), CONTROLS, 7, opts({ presentationOnly: true }));
  assert.equal(report.attractHashes.length, 2, "driven through the surface: liveness legs run, autoplay legs skipped for museum class (AD-8)");
  // (mutation: delete the runConformance re-export from core/contract/index.ts and
  // this file fails at module load with a missing-named-export SyntaxError -
  // every other file imports ./conformance.ts directly and stays green, which
  // is exactly why the re-export line was unpinned)
});

test("the REAL Moon Patrol sim passes conformance headless to an end state within a generous cap", () => {
  const entry = gameRegistry.find((e) => e.id === "moon-patrol");
  assert.ok(entry, "the registry carries the moon-patrol entry");
  const report = runConformance(entry!.createSim, entry!.controls!, 1982, { autoplayCap: 40000 });
  assert.deepEqual(
    report.observedSlotPaths,
    ["axes.move", "buttons.fire", "buttons.jump", "buttons.start"],
    "the sim's tick input contains exactly its declared scheme (manifest↔generated-entry parity; mutation: drop 'fire' from the declared list and the grammar check reddens the whole leg)",
  );
  const [first, second] = report.autoplayRuns;
  assert.ok(first != null && second != null && report.autoplayRuns.length === 2);
  assert.deepEqual(second, first, "twin autoplay runs produce the identical stateHash sequence");
  assert.ok(["gameEnded", "roundBreak"].includes(first!.endEvent.type), "a canonical end event fires (AD-6)");
  assert.ok(first!.endTick <= 30000, `end at ${first!.endTick} stays inside the ceiling (measured 5843 at seed 1982)`);
  assert.ok(first!.endTick * 2 <= 30000, "and under half the ceiling — >=2x headroom asserted, not just header prose (the 1.6 autoplay-ceiling law)");
  assert.equal(new Set(report.attractHashes).size, report.attractHashes.length, "attract hash advances every cycle");
});
