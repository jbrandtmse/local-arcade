// The contract-conformance runner (Story 3.1, AD-8 L1 substrate): a thin
// composition OVER the wrapper — it re-implements no protocol law, it drives
// createGameInstance and pins that the laws held:
//   - protocol probes: the wrapper's dt=1/60 pin and single-field `controls`
//     input pin must each fire a TypeError (the I/O matrix's extra-key row);
//   - scripted attract -> per-tick `tick -> events()` (AD-8 calling protocol),
//     with the per-tick controls grammar-checked exactly where the wrapper
//     delivered them (AD-7 value grammar: axis = finite number in [-1,1];
//     button = {down, pressed} booleans; aim = {dx, dy} finite deltas —
//     never retyped by anything downstream, additive vocabulary only);
//   - attract liveness: the wrapper-computed stateHash advances every
//     attract cycle (Dead Machine law, AD-8/AD-15);
//   - autoplay twice on the same seed: identical stateHash sequences, the
//     first canonical gameEnded/roundBreak tick recorded (AD-4 determinism,
//     AD-6 canonical end), skipped only for presentationOnly games (AD-8).
// 3.2's L1 gate orchestrates this over every registered game; the mechanics
// live once, here, in code (gate mechanics are scripts, not skills).

import {
  createGameInstance,
  type GameControls,
  type SimEvent,
  type SimFactory,
  type SimHooks,
  type TickInput,
} from "./wrapper.ts";
import { canonicalSerialize } from "./hash.ts";

/** One tick's button value (AD-7 grammar, pinned by ci/manifest-schema.json). */
export interface ButtonValue {
  down: boolean;
  pressed: boolean;
}

/** One tick's aim value (AD-7 grammar): per-tick deltas. */
export interface AimValue {
  dx: number;
  dy: number;
}

/** The full per-tick controls map the runner feeds (and grammar-checks). */
export interface ControlsValue {
  axes: Record<string, number>;
  buttons: Record<string, ButtonValue>;
  aim: Record<string, AimValue>;
}

export interface ConformanceOptions {
  /** Attract liveness cycles (default 3). */
  attractCycles?: number;
  /** Ticks per attract cycle (default 60 — one second of sim time). */
  attractCycleTicks?: number;
  /** Autoplay end-state tick cap (default 40000 — the generous ceiling). */
  autoplayCap?: number;
  /** Museum class (AD-8): autoplay legs are skipped only when true. */
  presentationOnly?: boolean;
  /** Scripted per-tick controls; defaults to neutral (axes 0, buttons up,
   * aim zero-delta). Values are grammar-checked at the sim seam. */
  controlsScript?: (tick: number) => ControlsValue;
}

export interface AutoplayRunReport {
  /** Tick of the first canonical gameEnded/roundBreak event (AD-6). */
  endTick: number;
  /** That canonical end event (the observable "busy is a texture" witness). */
  endEvent: SimEvent;
  /** Wrapper stateHash after every tick, through the end tick. */
  stateHashes: string[];
}

export interface ConformanceReport {
  /** Slot paths DELIVERED at the sim seam ("axes.move"), sorted — the
   * delivered-scheme witness: the runner fed the sim exactly its declared
   * scheme. The sim's READ side (what it actually dereferences) is pinned
   * separately, by lint-bans no-undeclared-controls-read. */
  observedSlotPaths: string[];
  /** stateHash at each attract-cycle end — consecutive values differ. */
  attractHashes: string[];
  /** Two autoplay runs (empty when presentationOnly). */
  autoplayRuns: AutoplayRunReport[];
}

const SLOT_KINDS = ["axes", "buttons", "aim"] as const;

function assertButtonGrammar(value: unknown, path: string): void {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TypeError(`conformance: ${path} must be a {down, pressed} button value, got ${typeof value} (AD-7 grammar — a bare boolean is not a slot value)`);
  }
  const keys = Object.keys(value).sort();
  if (keys.length !== 2 || keys[0] !== "down" || keys[1] !== "pressed") {
    throw new TypeError(`conformance: ${path} must carry exactly {down, pressed} (the grammar never retypes a slot; got keys [${keys.join(", ")}])`);
  }
  const b = value as Record<string, unknown>;
  if (typeof b.down !== "boolean" || typeof b.pressed !== "boolean") {
    throw new TypeError(`conformance: ${path}.down and ${path}.pressed must both be booleans (AD-7)`);
  }
}

function assertAimGrammar(value: unknown, path: string): void {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TypeError(`conformance: ${path} must be a {dx, dy} aim value, got ${typeof value} (AD-7)`);
  }
  const keys = Object.keys(value).sort();
  if (keys.length !== 2 || keys[0] !== "dx" || keys[1] !== "dy") {
    throw new TypeError(`conformance: ${path} must carry exactly {dx, dy} (got keys [${keys.join(", ")}])`);
  }
  const a = value as Record<string, unknown>;
  if (typeof a.dx !== "number" || !Number.isFinite(a.dx) || typeof a.dy !== "number" || !Number.isFinite(a.dy)) {
    throw new TypeError(`conformance: ${path}.dx and ${path}.dy must be finite numbers (AD-7)`);
  }
}

// Grammar-check the controls object exactly as the wrapper delivered it
// (post deep-frozen clone): only slot-kind cats present; each declared slot
// present with its kind's value grammar; nothing beyond the declared lists
// (the kernel maps ONLY declared slots — AD-7/AD-16).
function checkControlsGrammar(controls: unknown, declared: GameControls, observed: { paths: string[] | null }): void {
  if (typeof controls !== "object" || controls === null || Array.isArray(controls)) {
    throw new TypeError("conformance: tick input controls must be an object of slot-kind maps (AD-7)");
  }
  const c = controls as Record<string, unknown>;
  for (const key of Object.keys(c)) {
    if (!SLOT_KINDS.includes(key as (typeof SLOT_KINDS)[number])) {
      throw new TypeError(`conformance: controls.${key} is outside the slot-kind menu [${SLOT_KINDS.join(", ")}] (the vocabulary is additive, never invented — AD-7)`);
    }
  }
  const observedNow: string[] = [];
  for (const kind of SLOT_KINDS) {
    const sub = c[kind];
    if (typeof sub !== "object" || sub === null || Array.isArray(sub)) {
      throw new TypeError(`conformance: controls.${kind} must be a present object map of slot values (AD-7)`);
    }
    const slots = sub as Record<string, unknown>;
    const want = declared[kind];
    for (const slot of Object.keys(slots)) {
      if (!want.includes(slot)) {
        throw new TypeError(`conformance: controls.${kind}.${slot} is not a declared slot — the sim sees only its declared scheme (AD-7/AD-16)`);
      }
    }
    for (const slot of want) {
      const path = `controls.${kind}.${slot}`;
      if (!(slot in slots)) {
        throw new TypeError(`conformance: declared slot ${path} is missing from the delivered controls (the seat maps every declared slot each tick)`);
      }
      const value = slots[slot];
      if (kind === "axes") {
        if (typeof value !== "number" || !Number.isFinite(value) || value < -1 || value > 1) {
          throw new TypeError(`conformance: ${path} must be a finite axis number in [-1, 1] (AD-7 grammar), got ${typeof value === "number" ? String(value) : typeof value}`);
        }
      } else if (kind === "buttons") {
        assertButtonGrammar(value, path);
      } else {
        assertAimGrammar(value, path);
      }
    }
    for (const s of Object.keys(slots)) observedNow.push(`${kind}.${s}`);
  }
  if (observed.paths === null) {
    // Genuinely observed: the slot keys as the sim received them on the
    // first tick (the grammar above already pinned this set to exactly the
    // declared one — the delivered-scheme witness).
    observed.paths = observedNow;
  }
}

// Wrap the game's factory so the delivered input is grammar-checked at the
// seam and the hook shape (autoplay presence) is visible to the runner.
function recordingFactory(createSim: SimFactory, declared: GameControls, seen: { paths: string[] | null; hooks: SimHooks | null }): SimFactory {
  return (ctx) => {
    const sim = createSim(ctx);
    seen.hooks = sim;
    const wrapped: SimHooks = {
      tick(dt: number, input: TickInput): void {
        checkControlsGrammar(input.controls, declared, seen);
        sim.tick(dt, input);
      },
      events: () => sim.events(),
      snapshot: () => sim.snapshot(),
    };
    if (typeof sim.attract === "function") wrapped.attract = () => sim.attract!();
    if (typeof sim.autoplay === "function") wrapped.autoplay = (seed: number) => sim.autoplay!(seed);
    if (typeof sim.play === "function") wrapped.play = (seed: number) => sim.play!(seed);
    return wrapped;
  };
}

function neutralControls(declared: GameControls): ControlsValue {
  const axes: Record<string, number> = {};
  for (const slot of declared.axes) axes[slot] = 0;
  const buttons: Record<string, ButtonValue> = {};
  for (const slot of declared.buttons) buttons[slot] = { down: false, pressed: false };
  const aim: Record<string, AimValue> = {};
  for (const slot of declared.aim) aim[slot] = { dx: 0, dy: 0 };
  return { axes, buttons, aim };
}

/**
 * Drive one game through the contract and pin the L1-shaped laws (see file
 * header). Throws on the first violation — the caller (3.2's gate) treats a
 * throw as red for that game. Returns the observed evidence.
 */
export function runConformance(
  createSim: SimFactory,
  controls: GameControls,
  seed: number,
  opts: ConformanceOptions = {},
): ConformanceReport {
  const attractCycles = opts.attractCycles ?? 3;
  const cycleTicks = opts.attractCycleTicks ?? 60;
  const autoplayCap = opts.autoplayCap ?? 40000;
  const presentationOnly = opts.presentationOnly === true;
  const script = opts.controlsScript;

  const seen: { paths: string[] | null; hooks: SimHooks | null } = { paths: null, hooks: null };
  const factory = recordingFactory(createSim, controls, seen);
  const inputAt = (tick: number): TickInput => ({ controls: (script ? script(tick) : neutralControls(controls)) as unknown as Record<string, unknown> });

  // Protocol probes — the wrapper's own pins must fire (I/O matrix: an
  // extra input field is a TypeError; dt is pinned to 1/60, AD-8).
  const probe = createGameInstance(factory, seed);
  let dtFixed = false;
  try {
    probe.tick(1 / 30, inputAt(0));
  } catch (err) {
    dtFixed = err instanceof TypeError;
  }
  if (!dtFixed) throw new Error("conformance: the wrapper's dt=1/60 pin did not fire with a TypeError (AD-8 calling protocol)");
  let controlsOnlyInput = false;
  try {
    probe.tick(1 / 60, { ...inputAt(0), extra: 1 } as unknown as TickInput);
  } catch (err) {
    controlsOnlyInput = err instanceof TypeError;
  }
  if (!controlsOnlyInput) throw new Error("conformance: the wrapper's single-field `controls` input pin did not fire with a TypeError (AD-16)");

  const hooks = seen.hooks;
  if (!presentationOnly && (hooks == null || typeof hooks.autoplay !== "function")) {
    throw new Error("conformance: autoplay(seed) hook absent — legal only for presentationOnly games (AD-8)");
  }

  // Attract liveness: a real per-tick model advances the wrapper-computed
  // stateHash every cycle (the Dead-Machine predicate, AD-8 L1 / AD-15).
  const inst = createGameInstance(factory, seed);
  inst.attract();
  const attractHashes: string[] = [];
  let prevHash = inst.stateHash();
  for (let cycle = 0; cycle < attractCycles; cycle++) {
    for (let t = 0; t < cycleTicks; t++) {
      inst.tick(1 / 60, inputAt(t)); // events-after-tick, exactly as the loop (AD-8)
      inst.events();
    }
    const h = inst.stateHash();
    if (h === prevHash) {
      throw new Error(`conformance: attract cycle ${cycle} left the stateHash unchanged — Dead Machine (AD-8/AD-15)`);
    }
    attractHashes.push(h);
    prevHash = h;
  }

  // Autoplay twice on the same seed: twin determinism over the full state
  // hash sequence, and a canonical end event inside the cap (AD-4/AD-6;
  // "busy is a texture, not a lock" made provable).
  const autoplayRuns: AutoplayRunReport[] = [];
  if (!presentationOnly) {
    for (let run = 0; run < 2; run++) {
      const g = createGameInstance(factory, seed);
      g.autoplay(seed);
      const stateHashes: string[] = [];
      let end: { tick: number; event: SimEvent } | null = null;
      for (let t = 0; t < autoplayCap && end === null; t++) {
        g.tick(1 / 60, inputAt(t));
        const events = g.events();
        stateHashes.push(g.stateHash());
        for (const e of events) {
          if (end === null && (e.type === "gameEnded" || e.type === "roundBreak")) end = { tick: t, event: e };
        }
      }
      if (end === null) {
        throw new Error(`conformance: autoplay run ${run} reached no canonical gameEnded/roundBreak within ${autoplayCap} ticks (AD-6/AD-8)`);
      }
      autoplayRuns.push({ endTick: end.tick, endEvent: end.event, stateHashes });
    }
    const first = autoplayRuns[0]!;
    const second = autoplayRuns[1]!;
    // The canonical end event is compared WHOLE (AD-6): tick, type, AND the
    // canonical-serialized payload — a run that ends on time with a
    // different score payload is still a reproducibility break.
    const pa = first.endEvent.payload;
    const pb = second.endEvent.payload;
    const payloadSame = pa === undefined || pb === undefined ? pa === pb : canonicalSerialize(pa) === canonicalSerialize(pb);
    if (first.endTick !== second.endTick || first.endEvent.type !== second.endEvent.type || !payloadSame) {
      throw new Error(`conformance: twin autoplay runs ended differently (tick ${first.endTick}/${first.endEvent.type} vs ${second.endTick}/${second.endEvent.type}) — run reproducibility broken`);
    }
    if (first.stateHashes.length !== second.stateHashes.length) {
      throw new Error("conformance: twin autoplay runs produced different stateHash counts");
    }
    for (let t = 0; t < first.stateHashes.length; t++) {
      if (first.stateHashes[t] !== second.stateHashes[t]) {
        throw new Error(`conformance: twin autoplay determinism diverged at tick ${t} (AD-4)`);
      }
    }
  }

  if (seen.paths === null) {
    throw new Error("conformance: no tick input reached the sim seam — the runner never observed controls");
  }
  return {
    observedSlotPaths: seen.paths.slice().sort(),
    attractHashes,
    autoplayRuns,
  };
}
