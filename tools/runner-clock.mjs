// Story 3.9 (CI rework iteration 2): the runner-class clock — the measured
// tick rate the shipped room advances at on the CI runner class, named as a
// citable constant so tick-driven test waits derive their wall allowance
// from it instead of from hand-widened literals (the fourth widening was
// not a fix: CI run 47951715471 reddened wake-room-qa's runway leg with a
// bare in-page `90000` on top of the iteration-1 boot re-anchor because the
// wait rides TICK progress, not boot phases).
//
// The entry law budgets 60 Hz (core/entry.ts: ENTRY_TIMEOUT_MS = 90_000
// wall for ENTRY_TIMEOUT_TICKS = 5400 ticks — healthy dev boxes really do
// advance ~60 ticks/s, and iteration-1's boot legs ride that law). The CI
// 2-core runner class does NOT: run 47951715471's two attempts put the
// live room at ~2.5-3 ticks/s (the room-tier legs' recorded durations over
// their tick requirements; DW-104's over-concurrency occurrence is the
// same class — several live Chrome trees sharing the same 2 cores). The
// floor below is the slowest class the gate must survive; at home it is a
// ~24x margin, and the browser-QA tier arrangement in tools/run-tests.mjs
// exists to keep the tier off that floor.

/** Measured runner-class floor: ticks of live-room advance per wall second
 * on the CI 2-core class (run 47951715471, ~2.5-3 ticks/s; pinned sane —
 * strictly under the entry law's 60 Hz — by tools/runner-clock.test.ts). */
export const RUNNER_CLASS_MIN_TICKS_PER_SEC = 2.5;

/** Wall allowance (ms) for a wait that must OBSERVE `ticks` of live-room
 * advance, plus `marginTicks` of slack, at RUNNER_CLASS_MIN_TICKS_PER_SEC.
 * Use it for every TICK-progress wait at the browser QA tier; boot-phase
 * waits keep riding ENTRY_TIMEOUT_MS (the iteration-1 law). */
export function runnerAllowanceMs(ticks, marginTicks = 0) {
  return Math.ceil(((ticks + marginTicks) / RUNNER_CLASS_MIN_TICKS_PER_SEC) * 1000);
}

/** Ticks the FIRST Patron autoplay run of the shipped room plays before its
 * canonical break: the scheduler seeds run 0 as derivedSeed(entry.seed, 0)
 * (core/patrons/scheduler.ts: launch() seals the boot attract row, then
 * opens the autoplay at that seed), and the sim end tick is deterministic
 * (AD-4) — for the shipped moon-patrol (registry seed 1982, run 0 = seed
 * 1542471155) the autoplay run drains gameEnded at exactly this tick. Re-
 * measured headless and pinned by tools/runner-clock.test.ts — if the sim,
 * its seed, or the derived-seed arithmetic drifts, that pin reddens naming
 * this constant, and every span-bar wait that derives from it re-anchors
 * with it. The room-tier purity leg (tools/wake-room-qa.test.ts) must wait
 * ATTRACT_DWELL_TICKS + this for its first CLEAN sealed autoplay offer —
 * far past any hand-picked figure the leg carried before. */
export const PATRON_FIRST_RUN_END_TICKS = 9592;
