// Story 3.1 — the AD-2 wrapability spike. A foreign-style module (the shape
// a vendored or pre-contract game arrives in: createWorld(opts), a
// self-driven update(dt, deviceKeys), getState/setState, no rng injection,
// no control grammar) is EMBEDDED in this test — no vendored source is
// edited, nothing outside core/contract is touched — and a thin in-test
// adapter maps it onto the verbatim SimHooks (AD-8). The spike evidence:
//   1. the wrapped foreign game passes runConformance — dt pinned, attract
//      liveness (with a setState self-heal inside the tick window, AD-15),
//      twin autoplay determinism on the same seed, observed controls =
//      declared scheme only;
//   2. the wrapper's protocol pins hold over the adapter (wrong dt, extra
//      input field), the adapter exposes NO game-declared stateHash, and
//      snapshots are JSON-plain for the wrapper's hashing;
//   3. containment composes over the wrapped game: guardInstance +
//      createSupervisor pass a clean run through with zero faults, and a
//      throwing foreign update quarantines with exactly one fault record.
// If this passes, "any game can be wrapped" (AD-2) has a witness; the
// builder-facing version of this shape lives in docs/game-authoring.md.
import test from "node:test";
import assert from "node:assert/strict";
import { runConformance } from "./conformance.ts";
import {
  createGameInstance,
  type GameControls,
  type SimContext,
  type SimEvent,
  type SimFactory,
  type SimHooks,
  type TickInput,
} from "./wrapper.ts";
import { guardInstance } from "../containment.ts";
import { createSupervisor } from "../supervisor.ts";

// --- the foreign module, verbatim-in-spirit ---------------------------------
// A classic arcade core: it owns its state, drives itself every update
// regardless of input, reads device KEYS (booleans), and reseeds nothing —
// the kernel hands it a seed via opts at construction.
interface ForeignState {
  t: number;
  x: number;
  fuel: number;
  jitter: number;
  over: boolean;
}

interface ForeignWorld {
  update(dt: number, keys?: { forward?: boolean; fire?: boolean }): void;
  getState(): ForeignState;
  setState(next: ForeignState): void;
  done(): boolean;
}

function createForeignWorld(opts: { seed: number; explodeAt?: number }): ForeignWorld {
  let rs = (opts.seed >>> 0) || 1; // its own LCG — a foreign game seeds itself
  const rand = () => {
    rs = (rs * 1664525 + 1013904223) >>> 0;
    return rs / 4294967296;
  };
  let state: ForeignState = { t: 0, x: 0, fuel: 24, jitter: 0, over: false };
  return {
    update(_dt: number, keys: { forward?: boolean; fire?: boolean } = {}) {
      if (opts.explodeAt !== undefined && state.t + 1 === opts.explodeAt) {
        throw new Error("foreign update blew up mid-tick"); // the planted fault
      }
      state.t += 1;
      state.jitter = rand(); // self-driven: advances with NO input at all
      state.x += keys.forward ? 1 : 0;
      if (keys.fire) state.x += 2;
      state.fuel -= 1;
      if (state.fuel <= 0) state.over = true;
    },
    getState() {
      return structuredClone(state); // plain JSON state — wrappable at all
    },
    setState(next: ForeignState) {
      state = structuredClone(next);
    },
    done() {
      return state.over;
    },
  };
}

// --- the thin in-test adapter: foreign shape -> verbatim SimHooks -----------
const SPIKE_CONTROLS: GameControls = { vocab: 1, axes: ["move"], buttons: ["fire"], aim: [] };
const FUEL = 24; // foreign module's run length; end tick is FUEL - 1

function foreignSeed(ctx: SimContext): number {
  // The foreign game seeds itself — the adapter translates the kernel's
  // injected (reseeded, AD-4) rng into the foreign constructor's opts.seed.
  return 1 + Math.floor(ctx.rng.uniform() * 2147483646);
}

function adaptForeign(adapterOpts: { explodeAt?: number } = {}): SimFactory {
  return (ctx: SimContext): SimHooks => {
    let world = createForeignWorld({ seed: foreignSeed(ctx), explodeAt: adapterOpts.explodeAt });
    let mode: "attract" | "autoplay" = "attract";
    let out: SimEvent[] = [];
    return {
      tick(dt: number, input: TickInput): void {
        if (mode === "attract" && world.done()) {
          // Attract self-heal: the adapter reaches setState INSIDE the tick
          // window — the only legal moment (AD-15). The foreign module has
          // no gated state of its own; the adapter keeps plain state and
          // still respects the window's timing law.
          world.setState({ ...world.getState(), fuel: FUEL, over: false });
        }
        if (mode === "autoplay") {
          world.update(dt, {}); // autoplay drives the machine itself; no device keys
        } else {
          const c = input.controls as {
            axes: Record<string, number>;
            buttons: Record<string, { down: boolean; pressed: boolean }>;
          };
          world.update(dt, { forward: c.axes.move > 0, fire: c.buttons.fire.down });
        }
        if (mode === "autoplay" && world.done()) {
          out.push({ type: "roundBreak", payload: { at: world.getState().t } }); // AD-6 canonical end
        }
      },
      events() {
        const pulled = out;
        out = [];
        return pulled;
      },
      snapshot() {
        return world.getState();
      },
      attract() {
        mode = "attract";
      },
      autoplay(seed: number) {
        // rebuilt from the reseeded kernel rng -> twin-runnable (AD-4)
        world = createForeignWorld({ seed: foreignSeed(ctx), explodeAt: adapterOpts.explodeAt });
        out = [];
        mode = "autoplay";
        void seed;
      },
    };
  };
}

function neutralInput(): TickInput {
  return { controls: { axes: { move: 0 }, buttons: { fire: { down: false, pressed: false } }, aim: {} } };
}

test("AD-2 spike: the foreign-wrapped game passes full contract conformance", () => {
  const report = runConformance(adaptForeign(), SPIKE_CONTROLS, 20261130, {
    attractCycles: 5, // 30 attract ticks: crosses the foreign run length (24) —
    attractCycleTicks: 6, // the attract self-heal (setState) leg runs mid-liveness
    autoplayCap: 500,
  });
  assert.deepEqual(
    report.observedSlotPaths,
    ["axes.move", "buttons.fire"],
    "the adapter maps exactly the declared slots onto foreign device keys (mutation: read an undeclared slot in the adapter and the grammar check reddens the spike)",
  );
  assert.equal(new Set(report.attractHashes).size, report.attractHashes.length, "the self-driven world advances the wrapper stateHash every attract cycle — wrapability does not exempt liveness (mutation: make foreign update() a no-op and Dead Machine reddens first)");
  assert.equal(report.autoplayRuns.length, 2);
  const [first, second] = report.autoplayRuns;
  assert.deepEqual(second, first, "same seed -> identical stateHash sequences through the adapter (the kernel seed lands in the foreign module via foreignSeed)");
  assert.equal(first!.endTick, FUEL - 1, "the foreign run ends on schedule through the adapter");
  assert.equal(first!.endEvent.type, "roundBreak", "the adapter pays the canonical end event (AD-6)");
});

test("AD-2 spike: the wrapper's protocol law binds the adapter, and the adapter keeps no game-side stateHash", () => {
  let hooks: SimHooks | null = null;
  const log: string[] = [];
  const logging: SimFactory = (ctx) => {
    const h = adaptForeign()(ctx);
    hooks = h;
    return {
      tick: (dt, input) => {
        log.push(`tick:${dt === 1 / 60}`);
        h.tick(dt, input);
      },
      events: () => {
        log.push("events");
        return h.events();
      },
      snapshot: () => h.snapshot(),
      attract: () => {
        log.push("attract");
        h.attract!();
      },
    };
  };
  const g = createGameInstance(logging, 4242);
  assert.equal(g.mode(), "attract", "kernel-owned mode, foreign module never sets it");
  assert.ok(hooks != null && !("stateHash" in hooks), "the adapter exposes NO stateHash — the wrapper is the only hasher (AD-5; a game-declared one is lint-red at L0)");

  g.attract();
  g.tick(1 / 60, neutralInput());
  g.events();
  assert.deepEqual(log, ["attract", "tick:true", "events"], "hooks are pulled in the kernel's order (AD-8)");

  const h0 = g.stateHash();
  g.tick(1 / 60, neutralInput());
  assert.notEqual(g.stateHash(), h0, "wrapper-computed stateHash advances over the adapter's plain snapshot");
  const snap = g.snapshot();
  assert.deepEqual(JSON.parse(JSON.stringify(snap)), snap, "the foreign snapshot is JSON-plain — toPlain/stateHash hashing needs no cooperation from the foreign module");

  assert.throws(() => g.tick(1 / 30, neutralInput()), TypeError, "dt stays pinned through the adapter");
  assert.throws(
    () => g.tick(1 / 60, { ...neutralInput(), extra: 1 } as never),
    TypeError,
    "the input stays exactly one field through the adapter (mutation: hand the adapter a raw keymap instead of controls and this pin is where it dies)",
  );
});

test("AD-2 spike: containment composes over the wrapped game — clean run, zero faults", () => {
  const supervisor = createSupervisor();
  let ticks = 0;
  const guard = guardInstance(createGameInstance(adaptForeign(), 5), supervisor, "foreign-wrap-spike", {
    tickCount: () => ticks,
    cycleTicks: 6,
  });
  guard.instance.attract();
  for (let t = 0; t < 40; t++) {
    guard.instance.tick(1 / 60, neutralInput());
    ticks += 1;
    guard.instance.events();
  }
  assert.deepEqual(supervisor.faults, [], "a wrapped foreign game runs 40 guarded ticks — crossing its attract self-heal once (the run length is 24; the setState heal lands at guarded tick 25) — with no fault reaching the supervisor");
  assert.equal(guard.faulted(), false, "and stays unquarantined");
  assert.equal(guard.instance.mode(), "attract", "mode passthrough is verbatim through the guard");
  const hashes = new Set<string>();
  for (let i = 0; i < 5; i++) {
    guard.instance.tick(1 / 60, neutralInput());
    ticks += 1;
    hashes.add(guard.instance.stateHash());
  }
  assert.equal(hashes.size, 5, "the stall watcher's samples keep moving (mutation: freeze the foreign update and MAX_STALL_CYCLES equal samples quarantine this game — the watcher is exactly this guard)");
});

test("AD-2 spike: a throwing foreign update quarantines with exactly one supervisor fault", () => {
  const supervisor = createSupervisor();
  let ticks = 0;
  const guard = guardInstance(createGameInstance(adaptForeign({ explodeAt: 5 }), 7), supervisor, "foreign-wrap-spike", {
    tickCount: () => ticks,
  });
  guard.instance.attract();
  for (let t = 0; t < 5; t++) {
    guard.instance.tick(1 / 60, neutralInput());
    ticks += 1; // fault lands during the 5th call, when tickCount() reads 4
  }
  assert.equal(supervisor.faults.length, 1, "one fault record, never re-thrown (AD-15; mutation: make containment.ts live() rethrow when result.ok is false and the throw escapes this leg before any pin survives)");
  assert.equal(supervisor.faults[0]!.hook, "tick", "attributed to the hook that reached the foreign module");
  assert.equal(supervisor.faults[0]!.tick, 4, "stamped with sim time from the injected tickCount, never wall clock (AD-3)");
  assert.equal(supervisor.faults[0]!.message, "foreign update blew up mid-tick", "the foreign module's own error surfaces verbatim in the record");
  assert.equal(guard.faulted(), true, "the wrapped game quarantines like any first-party sim");
  for (let t = 0; t < 10; t++) guard.instance.tick(1 / 60, neutralInput());
  assert.equal(supervisor.faults.length, 1, "DW-3: quarantine stops the hammering — 10 more guarded ticks add no fault");
  assert.deepEqual(guard.instance.events(), [], "quarantined reads stay safe (events -> [])");
  assert.deepEqual(guard.instance.snapshot(), {}, "and snapshot -> {}");
});
