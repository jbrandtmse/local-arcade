// Story 3.14 (AD-27, Liveness tiers): the wake core — the room's single
// awake predicate (IMPORTED from core/audio/budget.ts, never re-derived:
// AC1(v) REDs the suite the moment a second copy appears), the shared ear
// handover the Audio Manager and the wake system measure alike, the
// per-tick advance decision, and the kernel system that writes the loop's
// per-instance advance flags.
//
// The law this file holds (spec Decided 1-3, rulings 1-8):
// - awake = the budget's predicate, verbatim — visitorOccupied ∪ within
//   NEAR_RADIUS_M ∪ cosBearing >= AWAKE_FRUSTUM_COS_MIN. The occupancy
//   truth is the CHAIR law (seat.seatedAt injected as occupiedAt), never a
//   scheduler row: a seat-side cabinet the scheduler never lists still
//   wakes. CULL_RADIUS_M stays audio-budget-only — the wake set never
//   reads it (ruling: distance-cull is the mixer's, not the tick's).
// - advance (per placement) = awake ∨ pulse(tick), with
//   pulse(tick) ≡ tick % IDLE_PULSE_PERIOD_TICKS === 0 — ONE shared phase
//   for the whole room, so every sleeping Cabinet pulses on the same tick
//   and each pulse is exactly one tick()+events() call (the loop latch
//   owns the call count; this file owns the schedule).
// - Multi-placement law (Decided 3, stated honestly): a GAME advances if
//   ANY of its placements advances — the reduce below is that OR. Not
//   realizable in the v1 room (every game has one placement); the shape
//   is here so growth never re-derives it.
// - The audit posture (`?audit=1`, ruling 5): forces the awake set
//   constant-true. The wake system STILL RUNS — state() keeps reporting a
//   moving tick and the full id list; that read-back is the audit legs'
//   non-vacuity evidence (Decided 5).
//
// Purity (AC3/AC9): no clock of any kind — no Date, no performance, no
// wall-time; the loop's accumulator stays the ONLY wall-time in core's
// tick path (the wake suite scans this file, riding manager.test.ts's
// readdir idiom). Every threshold is a tuning.ts row read through the
// budget re-exports (AD-27 single-source); no threshold literal appears in
// this file's comment-stripped code (AC9(iii) scan, planted-literal RED).
// Imports stay ⊆ {budget, tuning} (closure leg); this file is imported by
// NO ci/ gate and NO core/contract module (AC7(iv) scan) — a sealed-replay
// law can never grow a dependency on the wake set.

import { awakeIdsOf, type BudgetListener, type BudgetTarget } from "./audio/budget.ts";
import { IDLE_PULSE_PERIOD_TICKS } from "./tuning.ts";

/** The ear, this tick: planar pose + yaw + the vertical origin the caller
 * handed (the Audio Manager passes player.ts's EYE_HEIGHT; the wake
 * predicate itself only ever reads x/z/yaw — y rides the same handover so
 * the room measures ONE listener, AC1(ii)). */
export interface EarPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/** Structural slice of the entry handle (core/entry.ts EntrySequence):
 * declared here, NOT imported — wake.ts's import closure stays ⊆
 * {budget, tuning} (AC3(ii) closure leg). */
export interface EarEntrySource {
  state(): { phase: string };
  pose(): { x: number; y: number; z: number; yaw: number };
}

/** Structural slice of the player controller's state handover. */
export interface EarPlayerSource {
  state: { x: number; z: number; yaw: number };
}

/** THE shared ear law (ruling 2: one ear, extracted from the Audio
 * Manager's ear() — behavior byte-identical): while the entry owns the
 * camera (phase before "control") the ear is the entry pose; at
 * "control"/"workbench" it is the player planar pose at `eyeHeight`. Both
 * consumers — the Manager's ray/budget and this system's wake pass — call
 * THIS function; the Manager's own ear() re-anchors to it. */
export function earOf(entry: EarEntrySource, player: EarPlayerSource, eyeHeight: number): EarPose {
  const entryState = entry.state();
  if (entryState.phase === "control" || entryState.phase === "workbench") {
    const p = player.state;
    return { x: p.x, y: eyeHeight, z: p.z, yaw: p.yaw };
  }
  const pose = entry.pose();
  return { x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw };
}

/** One Cabinet candidate for the wake pass: the authored speaker point on
 * the movement plane plus the CHAIR truth (seat.seatedAt — the law never
 * consults a scheduler row, Decided 1). hasRecipe is budget-only, so a
 * wake target carries none; computeWake fills the budget shape. */
export type WakeTarget = Omit<BudgetTarget, "hasRecipe">;

/** The room's awake set for this ear: the budget predicate's ids, input
 * order, computed by the SHARED awakeIdsOf pass (AC1(i)-(iii): the
 * boundaries ARE the budget's — 6.000/6.001, 0.500/0.499, dist 0, the
 * seated-forced-far leg — witnessed against budget.ts's own values). */
export function computeWake(listener: BudgetListener, targets: readonly WakeTarget[]): string[] {
  return awakeIdsOf(
    listener,
    targets.map((t) => ({ ...t, hasRecipe: true })),
  ).map((a) => a.volumeId);
}

/** The room's shared pulse phase (Decided 2): every sleeping Cabinet ticks
 * on the same tick. The period is the tuning.ts row — this file holds no
 * literal (AC9). */
export function pulse(tick: number): boolean {
  return tick % IDLE_PULSE_PERIOD_TICKS === 0;
}

/** Per-instance advance decision (Decided 2): `advance = awake ∨
 * pulse(tick)`. The loop latch is policy-free — it only obeys the flag;
 * this is where the policy lives. */
export function advanceDecision(tick: number, awakeSet: ReadonlySet<string>, volumeId: string): boolean {
  return awakeSet.has(volumeId) || pulse(tick);
}

/** One Cabinet placement in the wake table: the volume, the authored
 * speaker point (placementGeometry center — Decided 6: the wake pass uses
 * the same speaker point the audio chain stands on), and the game it
 * drives (null for a placement with no attached instance — nothing to
 * gate). */
export interface WakePlacement {
  volumeId: string;
  gameId: string | null;
  x: number;
  z: number;
}

export interface WakeSystemOptions {
  placements: readonly WakePlacement[];
  entry: EarEntrySource;
  player: EarPlayerSource;
  /** player.ts's EYE_HEIGHT, injected (import closure stays {budget,
   * tuning} — the constant arrives through the wiring, not an import). */
  eyeHeight: number;
  /** The CHAIR law (seat.seatedAt), injected. */
  occupiedAt: (volumeId: string) => boolean;
  /** `?audit=1` posture (ruling 5): forces every placement awake. */
  audit: boolean;
  /** The loop latch seam (loop.setAdvance): called once per GAME per
   * step, value = ANY-of-its-placements advance (Decided 3's OR). */
  onAdvance: (gameId: string, advance: boolean) => void;
}

export interface WakeState {
  audit: boolean;
  /** The tick of the most recent step (read-back: a moving tick is the
   * audit leg's evidence the system is live-and-open, Decided 5). */
  tick: number;
  /** This step's awake set — the full id list under audit (forced
   * constant-true), the computed set otherwise. Input order. */
  awakeIds: string[];
  /** Per-placement advance flags (volumeId-keyed) — the read-back both
   * the room-tier legs and the l2 liveness leg poll. */
  advance: Record<string, boolean>;
}

export interface WakeSystem {
  /** One kernel-system step: measure the shared ear, run the shared
   * predicate, write the per-game advance flags through onAdvance. */
  step(tick: number): void;
  state(): WakeState;
}

/** The wake system itself. Registered as a kernel SYSTEM (loop.addSystem)
 * — systems run after instances and are NEVER gated (AC7(v): the recorder
 * capture stamps, the replay step, and the scheduler stay at system tier
 * no matter what this file decides). No accumulator across ticks beyond
 * the placement table and the latest state snapshot (Code Map). */
export function createWakeSystem(opts: WakeSystemOptions): WakeSystem {
  const ids = opts.placements.map((p) => p.volumeId);
  let last: WakeState = { audit: opts.audit, tick: -1, awakeIds: [], advance: {} };

  function step(tick: number): void {
    const listener = earOf(opts.entry, opts.player, opts.eyeHeight);
    const targets: WakeTarget[] = opts.placements.map((p) => ({
      volumeId: p.volumeId,
      x: p.x,
      z: p.z,
      visitorOccupied: opts.occupiedAt(p.volumeId),
    }));
    const computed = computeWake(listener, targets);
    // Audit forces the awake set constant-true (ruling 5) — the computed
    // pass still ran above; the forcing changes the REPORTED set only.
    const awakeIds = opts.audit ? ids.slice() : computed;
    const awakeSet = new Set(awakeIds);
    const advance: Record<string, boolean> = {};
    const byGame = new Map<string, boolean>();
    // Systems run AFTER instances, so the flags written at the tail of
    // tick t gate tick t+1 — the decision (Decided 2: `advance = awake ∨
    // pulse(tick)`) is evaluated against the tick that will RUN next, so
    // the pulse lands on the shared phase itself (a sleeping Cabinet's
    // one tick per period is tick 120, 240, ... — the unit pulse() and the
    // shipped cadence never disagree by one).
    for (const p of opts.placements) {
      const a = opts.audit || advanceDecision(tick + 1, awakeSet, p.volumeId);
      advance[p.volumeId] = a;
      if (p.gameId != null) byGame.set(p.gameId, (byGame.get(p.gameId) ?? false) || a);
    }
    for (const [gameId, a] of byGame) opts.onAdvance(gameId, a);
    last = { audit: opts.audit, tick, awakeIds, advance };
  }

  return {
    step,
    state: () => ({
      audit: last.audit,
      tick: last.tick,
      awakeIds: [...last.awakeIds],
      advance: { ...last.advance },
    }),
  };
}
