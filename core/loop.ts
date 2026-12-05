// Core master loop (AD-3): one global fixed 60Hz tick, decoupled from
// render. The kernel owns the clock: wall time only feeds an accumulator;
// sim time IS the tick count. A backgrounded tab resumes with at most
// MAX_CATCHUP_STEPS ticks and the leftover delta dropped. Every kernel->sim
// call goes through the supervisor (AD-15). In-tick order is fixed:
// sim ticks -> event dispatch (AD-23), scheduler/input routing is 1.6.

import { createSupervisor, type FaultEntry, type Supervisor } from "./supervisor.ts";
import type { GameInstance, SimEvent, TickInput } from "./contract/index.ts";

/** dt handed to every sim, in tick units. */
export const TICK_DT = 1 / 60;
/** Wall milliseconds represented by one tick. */
export const MS_PER_TICK = 1000 / 60;
/** Ceiling on ticks processed per frame after a wall-clock gap. */
export const MAX_CATCHUP_STEPS = 5;

export interface LoopConfig {
  /** Injected wall clock (performance.now in the browser, a fake in tests). */
  now: () => number;
  /** Frame pump used by start() (requestAnimationFrame in the browser). */
  schedule?: (cb: () => void) => void;
  maxCatchupSteps?: number;
  onFault?: (entry: FaultEntry) => void;
}

interface Registered {
  id: string;
  instance: GameInstance;
  input: TickInput;
  /** Story 3.14 (AD-27): the per-instance advance latch. POLICY-FREE —
   * the loop never decides who sleeps; core/wake.ts writes this flag via
   * setAdvance. Default TRUE keeps every pre-3.14 instance byte-
   * identical; a false flag skips that instance's tick/events legs for
   * the tick. Kernel SYSTEMS have no latch — they are never gated
   * (AC7(v): recorder capture, the replay step, and the scheduler keep
   * running at system tier while Cabinets sleep). */
  advance: boolean;
}

export interface EventRecord {
  gameId: string;
  tick: number;
  event: SimEvent;
}

export interface KernelLoop {
  addInstance(id: string, instance: GameInstance, input?: TickInput): void;
  /**
   * Story 3.14 (AD-27): write one instance's advance latch (default TRUE).
   * An unknown id is a no-op — the latch is a per-instance flag, and the
   * wake core's placement table can name a game whose attach faulted (no
   * registration to gate). Systems are not addressable here: they are
   * never gated.
   */
  setAdvance(id: string, advance: boolean): void;
  /**
   * Register a kernel-owned system (player controller, scheduler later).
   * It runs every global tick inside supervisor.invoke as
   * `core.system.<id>` — a throwing system is logged as a fault and the
   * tick keeps running (AD-15: the room never crashes).
   */
  addSystem(id: string, fn: () => void): void;
  /** Advance the clock by one frame; returns the number of ticks run. */
  step(): number;
  /** Pump step() via config.schedule (the render loop stays separate). */
  start(): void;
  /** Pull and clear the queued per-tick events (AD-6 channel). */
  drainEvents(): EventRecord[];
  /** Sim time: exactly the number of global ticks executed. */
  readonly tickCount: number;
  readonly supervisor: Supervisor;
}

export function createKernelLoop(config: LoopConfig): KernelLoop {
  const maxCatchupSteps = config.maxCatchupSteps ?? MAX_CATCHUP_STEPS;
  const supervisor = createSupervisor(config.onFault);
  const registered: Registered[] = [];
  const systems: Array<{ id: string; fn: () => void }> = [];
  const eventQueue: EventRecord[] = [];
  let lastWall = config.now();
  let accumulator = 0;
  let tickCount = 0;

  function runGlobalTick(): void {
    tickCount += 1;
    // Story 3.14 (AD-27): the advance latch gates ONLY these two per-
    // instance legs (tick + events). A gated instance accrues no guarded
    // ticks in containment.ts — the stall watcher counts guarded calls, so
    // a sleeping Cabinet can never stall-fault or quarantine (AC6/AC7).
    for (const reg of registered) {
      if (!reg.advance) continue;
      supervisor.invoke({
        tick: tickCount,
        gameId: reg.id,
        hook: "tick",
        call: () => reg.instance.tick(TICK_DT, reg.input),
      });
    }
    for (const reg of registered) {
      if (!reg.advance) continue;
      const result = supervisor.invoke({
        tick: tickCount,
        gameId: reg.id,
        hook: "events",
        call: () => reg.instance.events(),
      });
      if (result.ok) {
        if (Array.isArray(result.value)) {
          for (const event of result.value as SimEvent[]) {
            eventQueue.push({ gameId: reg.id, tick: tickCount, event });
          }
        } else {
          // Containment must not depend on how the instance was built: an
          // unwrapped instance whose events() returns a non-array violates
          // AD-6/AD-15 and surfaces as a fault, not a silent drop.
          supervisor.invoke({
            tick: tickCount,
            gameId: reg.id,
            hook: "events",
            call: () => {
              throw new TypeError("events() must return an array of {type, payload} (AD-6)");
            },
          });
        }
      }
    }
    // Kernel systems run last (AD-23 fixed order: sim ticks -> event
    // dispatch -> scheduler/input routing); each call is supervisor-wrapped
    // under gameId `core.system.<id>` so a fault is a logged Dead-Machine-
    // style defect, never a crashed room (AD-15).
    for (const sys of systems) {
      supervisor.invoke({
        tick: tickCount,
        gameId: `core.system.${sys.id}`,
        hook: "tick",
        call: sys.fn,
      });
    }
  }

  function stepOnce(): number {
    const wall = config.now();
    let delta = wall - lastWall;
    lastWall = wall;
    if (delta < 0) delta = 0;
    accumulator += delta;
    let ticks = 0;
    while (accumulator >= MS_PER_TICK) {
      if (ticks >= maxCatchupSteps) {
        accumulator = 0; // resume semantics: leftover wall delta is dropped
        break;
      }
      runGlobalTick();
      accumulator -= MS_PER_TICK;
      ticks += 1;
    }
    return ticks;
  }

  return {
    addInstance(id, instance, input) {
      registered.push({ id, instance, input: input ?? { controls: {} }, advance: true });
    },
    setAdvance(id, advance) {
      const reg = registered.find((r) => r.id === id);
      if (reg != null) reg.advance = advance;
    },
    addSystem(id, fn) {
      systems.push({ id, fn });
    },
    step: stepOnce,
    start(): void {
      if (!config.schedule) {
        throw new TypeError("loop.start() requires a schedule pump (rAF in the browser)");
      }
      const pump = (): void => {
        try {
          stepOnce();
        } finally {
          // The fixed tick must survive a throw outside the supervisor-wrapped
          // sim calls (e.g. the injected clock): re-arm before the throw spreads.
          config.schedule!(pump);
        }
      };
      config.schedule(pump);
    },
    drainEvents() {
      const drained = eventQueue.slice();
      eventQueue.length = 0;
      return drained;
    },
    get tickCount() {
      return tickCount;
    },
    supervisor,
  };
}
