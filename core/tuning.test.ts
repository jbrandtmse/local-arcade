// Story 3.7 (AC2, AD-27): the one-config-module law. core/tuning.ts is the
// single source for every number the epic defers to M2 plus this story's
// settled finals — the pins here bind (a) every named export at its settled
// literal (mutation: edit any value here and its pin goes red — AC2's
// witness), (b) the label law (every row carries how it was settled:
// measured@environment / law-shape / pending-human / derived-sizing), (c)
// the consumer re-exports stay EQUAL to the config (mutation: a domain
// module re-hardcodes its own literal and the equality pin reddens —
// "extend, don't copy" enforced), and (d) the SM-5/OQ-11 owner floor is
// NOT invented: no visitor-floor row exists, and the seat is recorded
// owner-pending in docs/l3-room-walk.md.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import * as tuning from "./tuning.ts";
import { NEAR_RADIUS_M, AWAKE_FRUSTUM_COS_MIN, CULL_RADIUS_M, NEAREST_N } from "./audio/budget.ts";
import { OCCLUSION_PROFILES, DWELL_TICKS, LADDER_DWELL_TICKS, LADDER_FAR_DUCK, FOCUS_DUCK } from "./audio/mix.ts";
import { DEADBAND_M } from "./audio/occlusion.ts";
import { PANNER_SETUP, WAIT_CUE_GAIN, WAIT_CUE_WINDOW_TICKS, BANTER_CUE_GAIN, BANTER_CUE_WINDOW_TICKS } from "./audio/manager.ts";
import { MAX_STALL_CYCLES } from "./containment.ts";
import { GLOW_PULSE_PERIOD_TICKS, FLASH_RATE_CEILING_PER_SEC, SPILL_REACH_M } from "./room/atmosphere.ts";
import { BOB_AMPLITUDE, MOUSE_SENSITIVITY } from "./player.ts";
import { ARROW_LOOK_PX_PER_TICK } from "./input/index.ts";
import { AIM_MULTIPLIER_REFERENCE, BOB_PRESET_LOW_DIVISOR, TEMPO_CALM_EVERY_N } from "./settings.ts";
import { PLAY_ZOOM_RAMP_TICKS, PLAY_VIEW_DOMINANCE_FLOOR } from "./seat.ts";
import { SITDOWN_SHELL, CABINET_LIGHT_REACH } from "./room/cabinets.ts";

const REPO = path.resolve(import.meta.dirname, "..");

// --- (a) every row at its settled literal ------------------------------------

test("the eight epic-listed M2 numbers exist as named exports at their settled values", () => {
  assert.equal(tuning.FRAMERATE_FLOOR_FPS, 24, "framerate floor (measured@headless-Chromium; audit report names the browser) (mutation: edit the row — this pin reddens, AC2)");
  assert.equal(tuning.PATRON_REACTION_WINDOW_TICKS, 1, "Patron reaction window: measured event->reaction delta (0) + one tick headroom (mutation: edit — red)");
  assert.equal(tuning.NEAREST_N, 4, "audio channel budget NEAREST_N (mutation: edit — red)");
  assert.equal(tuning.CULL_RADIUS_M, 25, "budget cull radius (mutation: edit — red)");
  assert.equal(tuning.NEAR_RADIUS_M, 6, "awake near radius (mutation: edit — red)");
  assert.equal(tuning.AWAKE_FRUSTUM_COS_MIN, 0.5, "awake frustum margin (mutation: edit — red)");
  assert.equal(tuning.IDLE_PULSE_PERIOD_TICKS, 120, "idle-pulse cadence (mutation: edit — red)");
  assert.equal(tuning.LADDER_FAR_DUCK, 0.25, "ladder duck (mutation: edit — red)");
  assert.equal(tuning.FOCUS_DUCK, 0.0625, "seated focus duck (mutation: edit — red)");
  assert.equal(tuning.DEADBAND_M, 0.05, "occlusion dead-band (mutation: edit — red)");
  assert.equal(tuning.DWELL_TICKS, 30, "occlusion dwell (mutation: edit — red)");
  assert.equal(tuning.LADDER_DWELL_TICKS, 15, "ladder dwell (mutation: edit — red)");
  assert.equal(tuning.MAX_STALL_CYCLES, 3, "fault-stall N (mutation: edit — red)");
  assert.equal(tuning.RECORDING_BYTE_BUDGET_BYTES, 1048576, "recording byte budget (mutation: edit — red)");
  assert.equal(tuning.RECORDING_HASH_CADENCE_TICKS, 3600, "periodic-hash cadence (mutation: edit — red)");
});

test("this story's settled comfort/audio/sit-down finals exist at their settled values", () => {
  assert.equal(tuning.MOUSE_SENSITIVITY, 0.0035, "the DW-75 flick-budget final (mutation: revert to 0.0025 — the audit's flick-budget leg reddens (2.5 rad < the PI lower bound), the player-qa flick-window pin reddens, AND this pin reddens)");
  assert.equal(tuning.FLICK_YAW_BUDGET_RAD, (3 * Math.PI) / 2, "the per-flick yaw budget is the half-turn x 1.5 window (mutation: edit — red)");
  assert.equal(tuning.FLICK_YAW_MIN_RAD, Math.PI, "the flick lower bound is a half-turn (mutation: edit — red)");
  assert.equal(tuning.AIM_MULTIPLIER_REFERENCE, 50, "the aim law's reference row (mutation: edit — red)");
  assert.equal(tuning.ARROW_LOOK_PX_PER_TICK, 6, "the settled arrow-look rate (mutation: edit — red)");
  assert.equal(tuning.BOB_AMPLITUDE, 0.04, "the bob amplitude (spec-pinned since 1.2; the home moved, the value never) (mutation: edit — red)");
  assert.equal(tuning.BOB_PRESET_LOW_DIVISOR, 2, "the bob ladder's low rung (mutation: edit — red)");
  assert.equal(tuning.TEMPO_CALM_EVERY_N, 2, "the calm cadence (mutation: edit — red)");
  assert.equal(tuning.WAIT_CUE_GAIN, 0.5, "the wait-cue gain (mutation: edit — red)");
  assert.equal(tuning.WAIT_CUE_WINDOW_TICKS, 45, "the wait-cue window (mutation: edit — red)");
  assert.equal(tuning.BANTER_CUE_GAIN, 0.5, "the banter line cue gain — the Manager multiplies the banterVolume row by it (mutation: edit — red)");
  assert.equal(tuning.BANTER_CUE_WINDOW_TICKS, 30, "the banter cue window — shorter than the 0.6 s loop (mutation: edit — red)");
  assert.equal(tuning.BANTER_SIGN_DWELL_TICKS, 300, "the banter sign dwell: >= read-time per painted line (mutation: shrink under the authored fit legs — the surfaces/banter-signs dwell pins redden) (mutation: edit — red)");
  assert.equal(tuning.PATRON_ARRIVAL_ODDS_DENOM, 4, "the seeded Patron-arrival odds row: 1-in-4 at a busy launch (mutation: retune the denominator — the scheduler-breaks arrival-stream legs redden) (mutation: edit — red)");
  assert.equal(tuning.PATRON_HANDOFF_WINDOW_TICKS, 120, "the handoff carrier window — presenter.ts carriers retire on it (mutation: edit — the presenter carrier pins redden) (mutation: edit — red)");
  assert.equal(tuning.FIGURE_WAIT_STANDOFF_M, 0.5, "the waiting figure's standoff from the Cabinet front (moved from core/main.ts — the config-home patch) (mutation: edit — red)");
  assert.deepEqual(tuning.PANNER_TUNING, { panningModel: "HRTF", distanceModel: "inverse", refDistance: 1.5, maxDistance: 40, rolloffFactor: 1 }, "the PANNER_SETUP finals (mutation: edit — red)");
  assert.equal(tuning.SITDOWN_PLAY_STANDOFF_M, 0.25, "sit-down rest standoff (mutation: widen — the projected-corner fit pin in seat.test.ts reddens too)");
  assert.equal(tuning.SITDOWN_PLAY_CLOSE_STANDOFF_M, 0.15, "sit-down close standoff (mutation: edit — red)");
  assert.equal(tuning.SITDOWN_PLAY_EYE_HEIGHT_M, 1.6, "sit-down seated eye height = the room's EYE_HEIGHT — the DW-96 zoom-endpoint snap fix (mutation: back to 1.2 — seat.test.ts's continuity pin reddens)");
  assert.equal(tuning.PLAY_ZOOM_RAMP_TICKS, 120, "the zoom ramp ticks (mutation: edit — red)");
  assert.equal(tuning.PLAY_VIEW_DOMINANCE_FLOOR, 0.6, "the dominance floor (mutation: widen — the fit pins redden)");
  assert.equal(tuning.CABINET_LIGHT_REACH, 4, "cabinet glow reach (DW-58 row A) (mutation: edit — red)");
  assert.equal(tuning.SPILL_REACH_M, 5, "spill bleed reach (DW-58 row B) (mutation: edit — red)");
  assert.equal(tuning.FLASH_RATE_CEILING_PER_SEC, 3, "the owner-fixed flash ceiling (mutation: edit — red)");
  assert.deepEqual(tuning.OCCLUSION_PROFILES, { wall: { gain: 0.125, lowpassHz: 420 }, pillar: { gain: 0.375, lowpassHz: 900 }, door: { gain: 0.5, lowpassHz: 1500 } }, "the occlusion profile table (mutation: edit an entry — red)");
});

// --- (b) the label law ---------------------------------------------------------

test("every exported row is labelled how it was settled (measure-what-you-can, label-the-rest)", () => {
  const src = readFileSync(path.join(REPO, "core", "tuning.ts"), "utf8").replace(/\r\n/g, "\n");
  const sections = src.split("\n\n");
  const labeled = sections.filter((s) => /export (const|type)/.test(s));
  assert.ok(labeled.length >= 25, `the config carries its full row census (got ${String(labeled.length)}) (mutation: delete rows and the census assert reddens)`);
  for (const section of labeled) {
    assert.match(
      section,
      /(law-shape|measured@|pending-human|derived-sizing)/,
      `every config row's comment names how it was settled; section starts: ${section.slice(0, 80)}`,
    );
  }
});

// --- (c) the domains stay re-exports, not duplicate tables ---------------------

test("the domain consumers re-export the config values — no per-domain duplicate table survives", () => {
  assert.equal(NEAR_RADIUS_M, tuning.NEAR_RADIUS_M, "budget.ts re-exports the near radius");
  assert.equal(AWAKE_FRUSTUM_COS_MIN, tuning.AWAKE_FRUSTUM_COS_MIN, "budget.ts re-exports the frustum margin");
  assert.equal(CULL_RADIUS_M, tuning.CULL_RADIUS_M, "budget.ts re-exports the cull radius");
  assert.equal(NEAREST_N, tuning.NEAREST_N, "budget.ts re-exports NEAREST_N");
  assert.equal(DWELL_TICKS, tuning.DWELL_TICKS, "mix.ts re-exports the occlusion dwell");
  assert.equal(LADDER_DWELL_TICKS, tuning.LADDER_DWELL_TICKS, "mix.ts re-exports the ladder dwell");
  assert.equal(LADDER_FAR_DUCK, tuning.LADDER_FAR_DUCK, "mix.ts re-exports the ladder duck");
  assert.equal(FOCUS_DUCK, tuning.FOCUS_DUCK, "mix.ts re-exports the focus duck");
  assert.deepEqual(OCCLUSION_PROFILES, tuning.OCCLUSION_PROFILES, "mix.ts re-exports the profile table");
  assert.equal(DEADBAND_M, tuning.DEADBAND_M, "audio/occlusion.ts re-exports the dead-band");
  assert.deepEqual(PANNER_SETUP, tuning.PANNER_TUNING, "manager.ts re-exports PANNER_SETUP");
  assert.equal(WAIT_CUE_GAIN, tuning.WAIT_CUE_GAIN, "manager.ts re-exports the cue gain");
  assert.equal(WAIT_CUE_WINDOW_TICKS, tuning.WAIT_CUE_WINDOW_TICKS, "manager.ts re-exports the cue window");
  assert.equal(BANTER_CUE_GAIN, tuning.BANTER_CUE_GAIN, "manager.ts re-exports the banter cue gain (3.17)");
  assert.equal(BANTER_CUE_WINDOW_TICKS, tuning.BANTER_CUE_WINDOW_TICKS, "manager.ts re-exports the banter cue window (3.17)");
  assert.equal(MAX_STALL_CYCLES, tuning.MAX_STALL_CYCLES, "containment.ts re-exports the stall N");
  assert.equal(GLOW_PULSE_PERIOD_TICKS, tuning.IDLE_PULSE_PERIOD_TICKS, "atmosphere.ts re-exports the pulse cadence");
  assert.equal(FLASH_RATE_CEILING_PER_SEC, tuning.FLASH_RATE_CEILING_PER_SEC, "atmosphere.ts re-exports the flash ceiling");
  assert.equal(SPILL_REACH_M, tuning.SPILL_REACH_M, "atmosphere.ts re-exports the spill reach");
  assert.equal(CABINET_LIGHT_REACH, tuning.CABINET_LIGHT_REACH, "cabinets.ts re-exports the cabinet reach");
  assert.notEqual(CABINET_LIGHT_REACH, SPILL_REACH_M, "DW-58: the two reach rows stay DISTINCT — the audit's attribution legs filter on them (mutation: equalize and the audit leg reddens, this pin reddens)");
  assert.equal(BOB_AMPLITUDE, tuning.BOB_AMPLITUDE, "player.ts re-exports the bob amplitude");
  assert.equal(MOUSE_SENSITIVITY, tuning.MOUSE_SENSITIVITY, "player.ts re-exports the sensitivity final");
  assert.equal(ARROW_LOOK_PX_PER_TICK, tuning.ARROW_LOOK_PX_PER_TICK, "input/index.ts re-exports the arrow rate");
  assert.equal(AIM_MULTIPLIER_REFERENCE, tuning.AIM_MULTIPLIER_REFERENCE, "settings.ts re-exports the aim reference");
  assert.equal(BOB_PRESET_LOW_DIVISOR, tuning.BOB_PRESET_LOW_DIVISOR, "settings.ts re-exports the bob ladder rung");
  assert.equal(TEMPO_CALM_EVERY_N, tuning.TEMPO_CALM_EVERY_N, "settings.ts re-exports the calm cadence");
  assert.equal(PLAY_ZOOM_RAMP_TICKS, tuning.PLAY_ZOOM_RAMP_TICKS, "seat.ts re-exports the ramp ticks");
  assert.equal(PLAY_VIEW_DOMINANCE_FLOOR, tuning.PLAY_VIEW_DOMINANCE_FLOOR, "seat.ts re-exports the dominance floor");
  assert.deepEqual(SITDOWN_SHELL.play, {
    standoff: tuning.SITDOWN_PLAY_STANDOFF_M,
    closeStandoff: tuning.SITDOWN_PLAY_CLOSE_STANDOFF_M,
    eyeHeight: tuning.SITDOWN_PLAY_EYE_HEIGHT_M,
  }, "the sit-down shell's play dims compose from the config rows (mutation: hardcode in cabinets.ts and this reddens)");
});

// --- (d) SM-5/OQ-11: the owner floor is NOT invented ---------------------------

test("SM-5's falsifiable visitor floor (OQ-11) is absent from the config and recorded owner-pending in the L3 doc", () => {
  const src = readFileSync(path.join(REPO, "core", "tuning.ts"), "utf8").replace(/\r\n/g, "\n");
  assert.doesNotMatch(src, /export const \w*(VISITOR|OQ_?11|SM_?5)\w* /, "no visitor-floor row is invented in the config — the spec's Clarification says the owner owns N (mutation: invent an N and this reddens until the lead's value lands as the named row)");
  const doc = path.join(REPO, "docs", "l3-room-walk.md");
  assert.ok(existsSync(doc), "docs/l3-room-walk.md exists (the L3 seats law)");
  const text = readFileSync(doc, "utf8").replace(/\r\n/g, "\n");
  assert.match(text, /OQ-11/, "the OQ-11 seat is recorded in the L3 doc");
  assert.match(text, /owner-pending|owner number/i, "recorded as owner-pending, not simulated");
});

// Story 3.16 (DW-102): the flash-ceiling coverage boundary got its named
// L3 seat — the SAME doc + CRLF-tolerant content-match idiom as the SM-5
// leg above. The seat must stay HONEST to what the product does: it
// names the probed family (FLASH_RATE_CEILING_PER_SEC enforced per lit
// surface by the audit's flashes-rate leg), states NFR-9's aggregate
// clause as the by-eye half with NO machine arithmetic (the boundary
// comment at core/tuning.ts stays the verbatim constraint — the row and
// its comment are byte-untouched by this story), and names emissive
// strobing as watched-for while nothing emissive animates today.
// Mutation witness (AC3): strip the seat's heading from the doc and this
// pin reddens; the seat never rewords a planning artifact.
test("DW-102: the flash-ceiling coverage boundary has its named by-eye seat in the L3 doc (the machine probe bounds the glow-light family per surface; NFR-9's aggregate clause is judged by eye, no arithmetic invented)", () => {
  const doc = path.join(REPO, "docs", "l3-room-walk.md");
  assert.ok(existsSync(doc), "docs/l3-room-walk.md exists (the L3 seats law)");
  const text = readFileSync(doc, "utf8").replace(/\r\n/g, "\n");
  assert.match(text, /^## Flash-ceiling by-eye line \(DW-102[^\n]*$/m, "the seat sits in the named-seats heading set, beside the other seats (mutation: strip the heading and the coverage boundary loses its L3 home — red here, AC3's witness)");
  const seat = /## Flash-ceiling by-eye line[\s\S]*?(?=\n## |$)/.exec(text);
  assert.ok(seat, "the seat section parses out (anti-vacuity for the asserts below)");
  assert.match(seat[0], /FLASH_RATE_CEILING_PER_SEC/, "the seat names the config row the probe enforces (per lit surface, glow-light family)");
  assert.match(seat[0], /flashes-rate/, "the seat names the audit leg that samples the glow family's frame rows");
  assert.match(seat[0], /aggregate/i, "the seat carries NFR-9's aggregate clause — the UNPROBED half named honestly");
  assert.match(seat[0], /by eye/, "the aggregate read is judged by eye — no aggregate arithmetic is invented (the tuning.ts boundary comment stays the verbatim constraint)");
  assert.match(seat[0], /emissive/i, "the emissive-face/texture strobing class is named as watched-for (nothing animates emissive today — static-two census + the frame light-leg ban)");
  assert.match(seat[0], /Sign-off row:/, "the seat closes like its siblings: a dated human sign-off (Rule 15 — closable only by a seated human)");
});
