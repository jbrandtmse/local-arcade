// Story 3.7 (AD-27, AC2): THE one config module — every number the epic
// defers to M2 lives here as a named export, consumed by its domain, which
// re-exports its current local name where tests and laws bind it. "Extend,
// don't copy": the values MOVE here — no domain keeps a duplicate table.
//
// Every row carries how it was settled (Rule 15's measure-what-you-can,
// label-the-rest law):
//   measured@<environment>  — witnessed by the executed tier (the L2 audit,
//                             the sim suites); the environment is named.
//   law-shape               — the shape/law is pinned by tests; the value is
//                             the settled constant, no measurement behind it.
//   pending-human           — an L3 seat owns the FINAL (docs/l3-room-walk.md);
//                             this row is the automated floor/shape only.
//   derived-sizing          — arithmetic from an authored shape (AD-26's
//                             recording law); a later story re-verifies.
//
// The eight epic-listed numbers (framerate floor, Patron reaction window,
// audio channel budget, seated focus-mix duck levels, occlusion dead-band +
// dwell, fault-stall N, recording byte budget, periodic-hash cadence) plus
// this story's settled comfort/audio/sit-down finals. SM-5's falsifiable
// visitor floor (OQ-11) is an OWNER number, deliberately absent — the seat
// is recorded owner-pending in docs/l3-room-walk.md; if the lead returns an
// N it lands here as one named row. Nothing else waits on it.
//
// Pure: no imports at runtime (the PannerSetup type import is erased). The
// sim-tier tests read the values through their domain re-exports (budget.ts,
// mix.ts, occlusion.ts, seat.ts, cabinets.ts, settings.ts, player.ts,
// input/index.ts, containment.ts, atmosphere.ts), so a value edit turns the
// domain's literal pin red — the AC's mutation witness.

import type { PannerSetup } from "./audio/manager.ts";

// --- rendered-performance rows ----------------------------------------------

/** Framerate floor, frames/sec — the L2 audit measures in-page rAF counts on
 * headless Chromium (SwiftShader, the CI posture) and this floor gates it;
 * a real-GPU confirmation is the L3 seat line (docs/l3-room-walk.md).
 * measured@headless-Chromium-SwiftShader (measured by tools/l2-audit.mjs at
 * the 3.7 confirm run; the audit's report line names the browser). */
export const FRAMERATE_FLOOR_FPS = 24;

/** Patron reaction window, kernel ticks: the presenter reacts to a drained
 * sim event; the L2 causality leg requires reactionTick - eventTick <= this.
 * Set at the measured event->reaction tick delta plus one tick of headroom,
 * recorded by the audit. measured@headless-Chromium (the 3.7 confirm run —
 * the shipped law reacts on the drain tick itself, so the measured delta is
 * 0 and the row is the +1 headroom). */
export const PATRON_REACTION_WINDOW_TICKS = 1;

// --- Patron arrival / handoff / figure rows (Story 3.17, AD-23) ---------------

/** Seeded Patron-arrival odds at a busy Cabinet's autoplay launch: the
 * scheduler draws derivedSeed(entrySeed, patronRolls) and a Patron joins
 * the wait queue when the draw is divisible by this denominator — one
 * arrival per four open launches at the defaults. A CLOSED gate (a
 * standing VISITOR claim at launch) consumes NO roll, so the roll stream
 * stays a pure function of tick state (AD-3/AD-4) and a replay
 * reproduces the identical arrival schedule. law-shape (the arrival/handoff seam legs in
 * core/patrons/scheduler-breaks.test.ts pin the stream; crowd density as
 * felt is pending-human). */
export const PATRON_ARRIVAL_ODDS_DENOM = 4;

/** The Patron→Patron handoff window, kernel ticks: the presenter's
 * seat-claim and lift-off carriers retire exactly this many ticks after
 * the handoff tick. The ONE spender is core/patrons/presenter.ts —
 * main.ts reads the presenter's carrier snapshots (its figure-pair swap
 * rides drained HandoffRecords); the scheduler stamps the handoff tick on
 * its own records and imports nothing from this row (3.17 review pass 2
 * carried patch: name the real spenders). law-shape. */
export const PATRON_HANDOFF_WINDOW_TICKS = 120;

/** Where the waiting Patron figure stands while it holds the queue —
 * metres out from the Cabinet's front, clear of the Visitor's approach
 * stance (moved out of core/main.ts per the 3.17 review's config-home
 * patch: every new tuning number lives here with a literal pin).
 * law-shape. */
export const FIGURE_WAIT_STANDOFF_M = 0.5;

// --- audio channel budget (AD-7/AD-27) ---------------------------------------

/** Near-radius leg of the awake set, metres (budget.ts re-exports).
 * law-shape (settled at the 3.7 pass; the near leg's pin binds it). */
export const NEAR_RADIUS_M = 6;

/** Frustum-leg minimum cosine (~60 deg half-angle cone, NOT the camera FOV)
 * (budget.ts re-exports). law-shape (authored cone; Design Notes 4). */
export const AWAKE_FRUSTUM_COS_MIN = 0.5;

/** Budget distance-cull radius, metres (budget.ts re-exports): beyond it a
 * chain is budget-silent but stays awake; today it sits past the room's
 * ~22.7 m diagonal, so nothing culls (AD-27's Deferred row — the kernel
 * wake-set tiers land at 3.14). law-shape. */
export const CULL_RADIUS_M = 25;

/** Nearest-N channel seats (budget.ts re-exports): DW-53 narrows selection
 * to recipe-bearing chains; DW-54 ranks a visitor-seated cabinet first.
 * law-shape. */
export const NEAREST_N = 4;

/** Idle-pulse cadence: the attract glow swell's half-period in ticks, so one
 * gentle swell completes per 240-tick attract cycle (atmosphere.ts
 * re-exports as GLOW_PULSE_PERIOD_TICKS; the "exactly one cycle per phase
 * cycle" tie to CABINET_PHASE_CYCLE_TICKS stays pinned there). law-shape +
 * the owner-fixed flash-ceiling law; the by-eye feel is pending-human (L3). */
export const IDLE_PULSE_PERIOD_TICKS = 120;

// --- seated focus-mix duck levels (AD-7 "tuned in") ---------------------------

/** The "low" proximity-ladder rung's level multiplier (mix.ts re-exports).
 * law-shape (the low-tier + doorway-ordering pins go red at 1). */
export const LADDER_FAR_DUCK = 0.25;

/** The seated focus floor: every non-focus cabinet's chain multiplies to
 * this while a visitor sits (mix.ts re-exports). law-shape (collapse +
 * floor-literal pins; the felt balance is pending-human — L3 seat). */
export const FOCUS_DUCK = 0.0625;

// --- occlusion dead-band + dwell (the hysteresis pair) ------------------------

/** Spatial half of the occlusion hysteresis pair, metres: the slab shrink
 * that makes a face graze read clear (audio/occlusion.ts re-exports).
 * DW-50's clamp keeps a volume thinner than 2x this from ever occluding.
 * law-shape (the grazing pin goes red at 0). */
export const DEADBAND_M = 0.05;

/** Temporal half of the occlusion hysteresis pair, ticks (mix.ts
 * re-exports). law-shape (the flap pin goes red if removed or 1). */
export const DWELL_TICKS = 30;

/** Temporal half of the proximity ladder's hysteresis pair, ticks (mix.ts
 * re-exports; a separate constant from DWELL_TICKS by Design Notes 2).
 * law-shape. */
export const LADDER_DWELL_TICKS = 15;

/** Per-kind occlusion colouration (mix.ts re-exports the table). law-shape
 * (the spine pins the shape: kind -> gain + lowpass; the amps ride the
 * shared-recipe sum law documented at core/audio/synth.ts). */
export const OCCLUSION_PROFILES: Record<"wall" | "pillar" | "door", { gain: number; lowpassHz: number }> = {
  wall: { gain: 0.125, lowpassHz: 420 },
  pillar: { gain: 0.375, lowpassHz: 900 },
  door: { gain: 0.5, lowpassHz: 1500 },
};

// --- fault / liveness rows ----------------------------------------------------

/** Fault-stall N: consecutive equal stateHash samples that quarantine a
 * game (containment.ts re-exports; the dead-machine audit leg rides the
 * same law). law-shape (the stall-boundary pins ride the symbol). */
export const MAX_STALL_CYCLES = 3;

// --- recording rows (AD-26; consumed by 3.11/3.12) -----------------------------

/** Periodic integrity-hash cadence, kernel ticks, for the AD-26 recording
 * format (one hash every 60 s of a 60 Hz session). RE-VERIFIED at 3.11
 * against the real format (measured@3.11 canonical scripted session —
 * 108,000 ticks = 30 real minutes, moon-patrol shipped vocab, 7 runs
 * including one 5-minute visitor-play stretch at the derivation's 2
 * changes/s): the session carries 30 sample entries of ~40 B (the hash
 * half is a fixed-length fnv1a64 hex) — ~1.2 KB of hash bytes per session,
 * ~1% of the measured 118 KB session total, so the cadence row HOLDS.
 * law-shape (the 3.11 default-cadence boundary legs ride the symbol). */
export const RECORDING_HASH_CADENCE_TICKS = 3600;

/** Recording byte budget per session, bytes. RE-VERIFIED at 3.11 against
 * the real format: the 3.7 derivation estimated ~24 B per input-change
 * entry; the REAL format records the whole declared-controls snapshot per
 * change (measured ~172 B per entry on the shipped moon-patrol vocab —
 * axes+buttons slots serialized verbatim). The canonical 30-minute session
 * measured 117.8 KB (664 change entries + 35 samples + run overhead) — the
 * 1 MiB budget holds at ~8.9x headroom on that mix; worst case CONTINUOUS
 * visitor play at the derivation's 2 changes/s runs ~344 B/s ≈ 620 KB per
 * 30 minutes, still under budget at ~1.7x (and the recorder truncate-seals
 * the run at the budget, marking it overBudget — the ring never breaks the
 * room). Values HOLD; derived-sizing@3.7, measured@3.11. law-shape (the
 * budget-boundary legs ride the symbol). */
export const RECORDING_BYTE_BUDGET_BYTES = 1048576;

// --- comfort / look finals (DW-60 law shapes + DW-75) ---------------------------

/** Mouse sensitivity, rad/px (player.ts re-exports). DW-75's final: the
 * measured flick budget — a scripted fast flick (1000 px) must turn at
 * least a half-view (>= PI rad, the "reach the machine you looked for"
 * lower bound) and stay under FLICK_YAW_BUDGET_RAD. 0.0035 x 1000 = 3.5 rad
 * (200 deg): inside [PI, 3PI/2] with margin on both sides.
 * measured@headless-Chromium (the audit's flick-budget leg; the L3 seat
 * confirms the feel — DW-60's declined limb). */
export const MOUSE_SENSITIVITY = 0.0035;

/** The per-flick yaw budget, rad — the upper bound the audit's flick-budget
 * leg asserts (FLICK_YAW_MIN_RAD is the lower half). law-shape (owner
 * comfort envelope; the final feel is pending-human). */
export const FLICK_YAW_BUDGET_RAD = 4.71238898038469; // 3*PI/2 = 270 deg

/** The flick-budget leg's lower bound: one flick must reach a half-turn.
 * law-shape. */
export const FLICK_YAW_MIN_RAD = 3.141592653589793; // PI = 180 deg

/** The aim-multiplier reference (settings.ts re-exports): value/REFERENCE =
 * 1.0 at the default sensitivity row, so the shipped MOUSE_SENSITIVITY law
 * is byte-identical at defaults. law-shape. */
export const AIM_MULTIPLIER_REFERENCE = 50;

/** Arrow-key look rate, equivalent px per held tick (input/index.ts
 * re-exports). Settled with the sensitivity final: 6 px/tick x 0.0035 =
 * 0.021 rad/tick = 72 deg/s, matching a deliberate mouse sweep at the same
 * rate. law-shape (matrix "Look-source arrows" pins the channel; the feel
 * is pending-human). */
export const ARROW_LOOK_PX_PER_TICK = 6;

/** Head-bob amplitude, metres (player.ts re-exports; spec-pinned since 1.2 —
 * the value never moved, only its home). law-shape. */
export const BOB_AMPLITUDE = 0.04;

/** The comfort preset's "low" bob divisor (settings.ts re-exports; off =
 * full BOB_AMPLITUDE, low halves it, full zeroes it — UX-DR20). law-shape;
 * the vestibular FINAL feel is pending-human (L3 seat). */
export const BOB_PRESET_LOW_DIVISOR = 2;

/** Calm-cabinets tempo: one phase tick per N loop ticks (settings.ts
 * re-exports). law-shape (matrix "Calm ON" pins the cadence). */
export const TEMPO_CALM_EVERY_N = 2;

// --- audio cue / panner finals (DW-51/DW-69) -----------------------------------

/** The wait-claim cue envelope's gain-node level (audio/manager.ts
 * re-exports). law-shape (the join/reaffirm SAME-cue pins; the audible
 * level's feel rides the L3 by-ear seat). */
export const WAIT_CUE_GAIN = 0.5;

/** The cue envelope window, kernel ticks = 0.75 s at 60 Hz, deliberately
 * SHORTER than the 0.9 s cue loop so at most one blip pair sounds per
 * claim (manager.ts re-exports; DW-69's phase reset at claim makes the
 * pair land immediately at any loop phase). law-shape. */
export const WAIT_CUE_WINDOW_TICKS = 45;

/** The banter line cue's gain-node level (audio/manager.ts re-exports).
 * The per-painted-line synthesized blip; the audible level multiplies the
 * banterVolume Settings row by this, so row 0 is mute (UX-DR9). law-shape
 * (the cue-gain pins; the audible level's feel rides the L3 by-ear seat). */
export const BANTER_CUE_GAIN = 0.5;

/** The banter cue envelope window, kernel ticks = 0.5 s at 60 Hz,
 * deliberately SHORTER than the 0.6 s cue loop so at most one blip pair
 * sounds per painted line, and the DW-69 phase reset makes the pair land
 * immediately at any loop phase (manager.ts re-exports). law-shape. */
export const BANTER_CUE_WINDOW_TICKS = 30;

/** Authored panner law — every chain's panner carries exactly this
 * (manager.ts re-exports as PANNER_SETUP; the fake-rig deepEqual pin binds
 * it). law-shape (the AC's "HRTF + authored distance model" + the by-ear
 * feel seat). */
export const PANNER_TUNING: PannerSetup = {
  panningModel: "HRTF",
  distanceModel: "inverse",
  refDistance: 1.5,
  maxDistance: 40,
  rolloffFactor: 1,
};

/** Speaker mounting height, metres above the floor — every Cabinet's
 * attract source sits here (manager.ts re-exports). law-shape. */
export const SPEAKER_HEIGHT_M = 1.5;

/** setTargetAtTime time-constant, seconds: param moves are smoothed so
 * occupancy re-arms and occlusion flips never step-click (manager.ts
 * re-exports). law-shape (the never-step-click law; audible smoothness is
 * the by-ear seat). */
export const SMOOTHING_S = 0.15;

// --- sit-down shell play dims + the DW-77 zoom rows (DW-96/97 finals) ----------

/** The sit-down shell's seated play dims (cabinets.ts composes SITDOWN_
 * SHELL.play from these; the projected-corner fit law in seat.ts — DW-97's
 * analytic half — pins the rest pose fits the attract face, and DW-96's
 * eye-snap fix makes the zoom endpoint continuous with the room's
 * EYE_HEIGHT 1.6). law-shape (fit-law settled; the close pose's "dominates
 * as felt" is pending-human — L3, DW-97's declined limb). */
export const SITDOWN_PLAY_STANDOFF_M = 0.25;
export const SITDOWN_PLAY_CLOSE_STANDOFF_M = 0.15;
export const SITDOWN_PLAY_EYE_HEIGHT_M = 1.6;

/** The DW-77 play-view zoom ramp, ticks (seat.ts re-exports). law-shape
 * (tick-state ramp pinned by seat tests; the by-eye pace is pending-human). */
export const PLAY_ZOOM_RAMP_TICKS = 120;

/** The analytic screen-dominance floor: the pinned close pose must fill at
 * least this fraction of the vertical FOV (seat.ts re-exports; the fit law
 * computes it, never renders it). law-shape (the widened-floor mutation
 * rides the pin; "dominates as FELT" is the L3 seat, DW-97). */
export const PLAY_VIEW_DOMINANCE_FLOOR = 0.6;

// --- light-reach attribution rows (DW-58) ---------------------------------------

/** Cabinet glow-light reach, metres (room/cabinets.ts re-exports). MUST
 * stay distinct from SPILL_REACH_M — the audit's attribution legs filter
 * the two light families by these two constants. law-shape. */
export const CABINET_LIGHT_REACH = 4;

/** Pillar spill-bleed reach, metres (room/atmosphere.ts re-exports). The
 * DW-58 pair's sibling; distinct from CABINET_LIGHT_REACH by law.
 * law-shape. */
export const SPILL_REACH_M = 5;

/** The owner-fixed flash ceiling, flashes per second per authored element
 * (atmosphere.ts re-exports; NFR-9 stated in the PRD/epics, used as given).
 * law-shape (owner-fixed; the audit's machine probe enforces it per
 * animated lit surface — it samples the glow-light family's frame rows; the
 * emissive faces are static under 2.0's byte-preserved exactly-two-emissive
 * census, and an aggregate-rate arithmetic is undefined — the coverage
 * boundary is recorded deferred). */
export const FLASH_RATE_CEILING_PER_SEC = 3;

// --- banter subtitle sign rows (Story 3.17, AD-24) -----------------------------

/** The banter sign's dwell per painted line, kernel ticks: 300 = 5 s, at
 * or past the read-time floor for the authored banter lines at the shipped
 * cap (>=0.06 m). The hold near-freezes the head while the Visitor is out
 * of reach, and re-approach RESTARTS a fresh full dwell (the NEAR law
 * pinned in core/room/banter-signs.test.ts — walking away and back does
 * NOT resume a partly-spent window). law-shape (the dwell/FIFO legs pin
 * it; the read-time feel is the L3 by-eye seat). */
export const BANTER_SIGN_DWELL_TICKS = 300;
