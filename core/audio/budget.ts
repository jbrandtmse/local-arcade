// Story 2.2 (AD-7/AD-27): the pure channel budget — the audio-side awake
// predicate plus the nearest-N selection. The Manager measures and calls
// this; the gain law never sees the listener pose (mix.ts receives this
// decision as plain awake/inBudget booleans). AD-27's kernel wake-set (loop
// tiering, sleeping sims) is NOT this module — when the perf story lands it
// reuses/extends this predicate instead of re-deriving it (spec Design
// Notes 3, the hand-off record).
//
// Story 3.14 (AD-27, AC1(v)): the hand-off landed. The awake pass is
// EXTRACTED below as the exported awakeIdsOf — core/wake.ts imports it and
// no second copy of the predicate exists anywhere (one awake predicate is
// the story's law; the wake suite scans for exactly that). The extraction
// is behavior byte-identical: the budget suites stay green on the old pins.
//
// awake = visitor-occupied  ∪  planar distance within NEAR_RADIUS_M  ∪
// inside the authored frustum cone (cos(bearing, facing) >=
// AWAKE_FRUSTUM_COS_MIN). The facing basis mirrors player.ts's basis (yaw 0
// looks toward -Z); the test is a forward cosine — no inverse trig — and it
// takes no camera/aspect input (the render layer never reaches the tick), so
// it is pure and deterministic; the basis rides the Core deterministic math
// module (AD-4) so a replay recomputes it bit-identically.
//
// budget = awake ∩ recipe-bearing ∩ planar distance within CULL_RADIUS_M,
// then the first NEAREST_N by (visitor-seated first, distance asc, volumeId
// asc tie-break — DW-54/DW-53, the 3.7 finals). Computing the budget FROM
// the awake list (never beside it) is the structural form of the AD-27
// interlock: audible ⇒ awake.
//
// Story 3.7 finals (DW-53/DW-54): the budget candidate set extends with the
// chain's RECIPE truth — a Cabinet whose attract carries no recipe still
// wakes (the no-dead-machines law rides the attract hash, AD-8 L1, never a
// NEAREST_N seat) but holds NO budget seat and no ladder priority: the
// selection filters the awake set down to recipe-bearing chains and ranks a
// visitor-seated cabinet FIRST, then distance, then the volumeId tie-break.
//
// Every number below is a re-export of the core/tuning.ts row (AD-27's
// single-source law — the values MOVED there; this module keeps the names
// the law tests bind). Pure: no clock, no DOM, no WebAudio; the AD-3
// readdir scan in manager.test.ts enrols this file automatically.

import { math } from "../contract/index.ts";
import { NEAR_RADIUS_M as NEAR_RADIUS_TUNING, AWAKE_FRUSTUM_COS_MIN as AWAKE_FRUSTUM_TUNING, CULL_RADIUS_M as CULL_RADIUS_TUNING, NEAREST_N as NEAREST_N_TUNING } from "../tuning.ts";

/** Near-radius leg of the awake set, metres — a Cabinet this close to the
 * ear is awake even behind the listener (the ear turns, the room does not).
 * tuning.ts row (3.7 final, law-shape). */
export const NEAR_RADIUS_M = NEAR_RADIUS_TUNING;

/** Frustum leg: the minimum cosine between the facing basis and the
 * listener->target bearing — an authored cone (~±60° half-angle), NOT the
 * renderer's camera FOV (main.ts's 60° vertical is aspect-dependent, a
 * render-layer value; spec Design Notes 4). tuning.ts row (law-shape). */
export const AWAKE_FRUSTUM_COS_MIN = AWAKE_FRUSTUM_TUNING;

/** Distance-cull radius, metres — beyond it a chain is budget-silent (gain
 * 0, the loop source keeps running). tuning.ts row (law-shape); the value
 * sits past the room's ~22.7 m diagonal, so nothing in today's one-Cabinet
 * room is culled (spec Design Notes 5; 3.14 owns the wake-set tiers). */
export const CULL_RADIUS_M = CULL_RADIUS_TUNING;

/** Nearest-N: how many budget seats exist. DW-53 narrows the seat pool to
 * recipe-bearing chains; DW-54 puts a visitor-seated cabinet first, then
 * distance, then the volumeId tie-break for stability. tuning.ts row
 * (law-shape). */
export const NEAREST_N = NEAREST_N_TUNING;

/** The ear this budget is computed for: the planar pose + facing the
 * Manager measured from its own ear() handover. */
export interface BudgetListener {
  x: number;
  z: number;
  yaw: number;
}

/** One chain's candidate: the chain's authored speaker point (x/z only —
 * the budget is a movement-plane predicate) plus the scheduler-owned truth
 * of whether a visitor sits there (the Manager passes it; it never derives
 * it from a pose) plus DW-53's recipe truth (does this chain's attract
 * carry a sound recipe — the Manager's own chain-build fact). A
 * recipe-less chain stays a full AWAKE candidate (the near/frustum/seated
 * legs still fire) but never wins a budget seat. */
export interface BudgetTarget {
  volumeId: string;
  x: number;
  z: number;
  visitorOccupied: boolean;
  hasRecipe: boolean;
}

export interface BudgetDecision {
  /** Input order — the candidate set, before the recipe/cull filters and
   * the NEAREST_N truncation (DW-53's posture: filters narrow SEATS, never
   * the wake set). The Manager projects it to per-chain booleans; the
   * interlock read lives in the suite, not in a debug surface. */
  awakeIds: string[];
  /** Sorted by (visitor-seated first, distance asc, volumeId asc), then
   * truncated at NEAREST_N (DW-54's selection priority over DW-53's
   * recipe filter). */
  inBudgetIds: string[];
}

/** One awake candidate with its measured planar distance — the awake pass
 * result. Story 3.14's extraction: computeBudget below and core/wake.ts
 * share this single pass (AC1(v): one awake predicate, one home). */
export interface AwakeEntry {
  volumeId: string;
  dist: number;
  hasRecipe: boolean;
  visitorOccupied: boolean;
}

/** THE awake predicate (AD-27), input order, pure over tick state:
 * visitor-occupied ∪ planar distance within NEAR_RADIUS_M ∪ forward cosine
 * within the authored frustum cone (cosBearing >= AWAKE_FRUSTUM_COS_MIN).
 * The facing basis mirrors player.ts (yaw 0 -> -Z, positive yaw turns
 * left); the test is a forward cosine — no inverse trig — riding the Core
 * deterministic math module (AD-4). Extracted verbatim from computeBudget
 * for Story 3.14's wake core — a second copy of these three legs anywhere
 * in core is AC1(v) RED. */
export function awakeIdsOf(listener: BudgetListener, targets: readonly BudgetTarget[]): AwakeEntry[] {
  // Facing basis mirrors player.ts (yaw 0 -> -Z, positive yaw turns left).
  const fx = -math.sin(listener.yaw);
  const fz = -math.cos(listener.yaw);
  const awake: AwakeEntry[] = [];
  for (const t of targets) {
    const dx = t.x - listener.x;
    const dz = t.z - listener.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    // Forward cosine only (no acos/atan2): dist 0 means the target sits at
    // the ear — bearing undefined, treat as in-cone (the near leg fires too).
    const cosBearing = dist === 0 ? 1 : (dx * fx + dz * fz) / dist;
    if (t.visitorOccupied || dist <= NEAR_RADIUS_M || cosBearing >= AWAKE_FRUSTUM_COS_MIN) {
      awake.push({ volumeId: t.volumeId, dist, hasRecipe: t.hasRecipe, visitorOccupied: t.visitorOccupied });
    }
  }
  return awake;
}

/** One tick's channel budget, pure over tick state (AD-27): the awake set
 * first (the shared awakeIdsOf pass), the cull + nearest-N selection
 * computed FROM it. */
export function computeBudget(listener: BudgetListener, targets: readonly BudgetTarget[]): BudgetDecision {
  const awake = awakeIdsOf(listener, targets);
  // Budget FROM the awake list: audible ⇒ awake holds by construction
  // (AD-27 — a sleeping machine can never win a budget slot). DW-53: the
  // seat pool narrows to recipe-bearing chains (a silent machine holds no
  // seat — and stays in awakeIds, the liveness law rides the attract hash,
  // not this list). DW-54: a visitor-seated cabinet takes selection
  // priority over the nearest (the seated machine's attract is the one the
  // room is about while someone plays it).
  const cullable = awake.filter((a) => a.dist <= CULL_RADIUS_M && a.hasRecipe);
  cullable.sort(
    (a, b) =>
      (b.visitorOccupied ? 1 : 0) - (a.visitorOccupied ? 1 : 0) ||
      a.dist - b.dist ||
      (a.volumeId < b.volumeId ? -1 : a.volumeId > b.volumeId ? 1 : 0),
  );
  return {
    awakeIds: awake.map((a) => a.volumeId),
    inBudgetIds: cullable.slice(0, NEAREST_N).map((a) => a.volumeId),
  };
}
