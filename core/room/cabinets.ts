// Story 1.4 (AC1-AC4): the ONE authored stand-up shell — Moon Patrol's, in
// slot B0, the composition _bmad-output/planning-artifacts/ux-designs/
// ux-local-arcade-2026-11-20/mockups/cabinet-close-up.html draws — as
// authored data beside its siblings (slot-config.ts, zones.ts): the shell spec,
// the placement record type (Story 3.4, AD-10: the shape moved to layout.ts
// and the one placement is now GENERATED output re-exported here —
// generated/game-placements.ts — never hand-authored),
// the coin-door state + toggle + pose law, the attract-phase state + step +
// paint-step law, and the exported pin constants. The screen is alive by
// kernel phase, never by wall clock (AD-3/AD-15): state mutates only when
// the "cabinets" kernel system steps it inside the tick; render only READS.
// collision-volumes.ts derives the "cabinet-B0" entry FROM these placements
// (one geometry source); this module never imports that list — the direction
// stays acyclic. Numbers that are not contract values are (inference),
// "tuned by eye at the smoke" (1.3 precedent).

import { math } from "../contract/index.ts";
import { PINBALL_SLOTS, wallSlots } from "./slot-config.ts";
import { gamePlacements } from "../../generated/game-placements.ts";
import type { CabinetPlacement } from "./layout.ts";
import { CABINET_LIGHT_REACH as CABINET_LIGHT_REACH_TUNING, SITDOWN_PLAY_CLOSE_STANDOFF_M, SITDOWN_PLAY_EYE_HEIGHT_M, SITDOWN_PLAY_STANDOFF_M } from "../tuning.ts";

// The record types live in layout.ts now (Story 3.4) — re-exported so every
// consumer (scene.ts, the audio manager, the scheduler, collision-volumes,
// main.ts) keeps its cabinets.ts import unchanged.
export type { CabinetPlacement, ScreenZones } from "./layout.ts";

// --- Shell spec (Story 2.0 rebuild — the owner brief's stand-up silhouette) --
// Body footprint 0.60m x 0.60m x 1.80m is the room-layout stand-up contract
// and stays untouched: cabinetAABB/collisionVolumes keep serving movement,
// targetability and occlusion from the plain box. The VISUAL is authored
// shell data: two profiled side panels + a core extrusion + box assemblies
// assembled by core/room/scene.ts in a per-cabinet local-frame group
// (cabinet-kind volumes are never extruded — the spine's conventions row,
// amended 2026-11-26). The DW-29 contour records (deck/kick/hood/sidePanels)
// are deleted — the profiled panels carry the contour now, and the deck
// slab's 0.06m proud-of-coin-door overlap (DW-42) is gone with it.
export interface CabinetShellSpec {
  body: { width: number; depth: number; height: number };
  /** Story 3.6: metres from the footprint centre to the body FRONT plane —
   * the plane parts mount on and every pose (coin door, play view, lights)
   * measures from. The stand-up shell keeps body.depth / 2 (0.30 — the
   * front plane sits on the body's front face, byte-identical to the old
   * in-code law); the sit-down shell's body is shallower than its envelope
   * because its bench extends back toward the room (frontOffset 0.05). */
  frontOffset: number;
  /** Story 3.6: the collision box the volume list registers (blocking,
   * targetability, occlusion). The stand-up shell's box is its body exactly;
   * the sit-down box wraps body AND bench and equals the slot's authored
   * footprint envelope (0.70 x 0.60) so the aisle law and the rendered
   * shell agree (one geometry source). */
  collision: { width: number; depth: number; height: number };
  /** Story 3.6: the play-pose constants core/seat.ts reads — how far in
   * front of the front plane a seated visitor's pose lands, the zoomed-in
   * close pose, and the eye height the screen-pitch aims from. The stand-up
   * pair mirrors the room contract exactly (0.8 standoff — PLAY_STANDOFF_M
   * re-exports it; eye 1.6 — cross-pinned against player.ts EYE_HEIGHT). */
  play: { standoff: number; closeStandoff: number; eyeHeight: number };
  /** Marquee face sheet: the wide short strip inside the 1.80m body, centred
   * y 1.7125 (brief section 4c — the old box rode above the body at 2.12m).
   * `depth` is the sheet thickness; the retainer strips are scene geometry. */
  marquee: { width: number; height: number; depth: number; centerY: number };
  /** Screen glass + black surround in the screen sub-group (brief 4a). */
  bezel: { width: number; height: number; depth: number; centerY: number };
  /** Screen face: width/height byte-identical (0.44 x 0.52 — the brief's
   * do-not-touch list); centerY 1.28 follows the sub-group. core/seat.ts
   * reads centerY for the seated pitch — it follows automatically. */
  screen: { width: number; height: number; centerY: number };
  coinDoor: { width: number; height: number; thickness: number; centerY: number };
  coinSlot: { width: number; height: number; thickness: number; centerY: number };
}

export const SHELL: CabinetShellSpec = {
  body: { width: 0.6, depth: 0.6, height: 1.8 },
  // Brief section 4c: width 0.56, height 0.15, centerY 1.7125; the face
  // sheet is 0.005 deep (the scene mounts it at z 0.2525 under the profile's
  // marquee overhang).
  marquee: { width: 0.56, height: 0.15, depth: 0.005, centerY: 1.7125 },
  // Brief 4a: bezel 0.562 x 0.585 x 0.004 in the screen sub-group centred
  // y 1.28 (the sub-group carries the lean).
  bezel: { width: 0.562, height: 0.585, depth: 0.004, centerY: 1.28 },
  screen: { width: 0.44, height: 0.52, centerY: 1.28 },
  coinDoor: { width: 0.26, height: 0.3, thickness: 0.02, centerY: 0.58 },
  // Slot centre y 0.67: the mockup's .slot sits ~20% below the .coindoor
  // top edge (26 of 128 door px) — on the door face, on the 0.80m front
  // panel's face plane z 0.30 (the brief's front panel keeps the exact
  // plane coinDoorPose already mounts on). (inference, unchanged.)
  coinSlot: { width: 0.1, height: 0.02, thickness: 0.006, centerY: 0.67 },
  // Story 3.6 additions — derived-equal for the stand-up shell (the front
  // plane IS the body front; the collision box IS the body).
  frontOffset: 0.3,
  collision: { width: 0.6, depth: 0.6, height: 1.8 },
  // standoff 0.8 re-exports PLAY_STANDOFF_M's value (seat.ts re-exports this
  // one back); eyeHeight 1.6 mirrors player.ts EYE_HEIGHT (cabinets.ts must
  // not import player.ts — the cycle law; cabinets.test.ts cross-pins the
  // mirror, the AISLE_ROOM idiom). closeStandoff is the pinned zoom target
  // (Story 3.6 DW-77; provisional comfort number, 3.7 finalises by eye).
  play: { standoff: 0.8, closeStandoff: 0.5, eyeHeight: 1.6 },
};

// --- Story 3.6: the second standard shell — sit-down (DW-76/85/77) ----------
// The other standard shell the v1 room models: a shallower, wider upright
// with an ATTACHED BENCH — the visitor sits on the arcade's own furniture
// instead of standing in the aisle. Same laws as the stand-up shell: the
// hard-corner idiom only (profiled flat-panel extrusions + boxes, no
// fillets — the DW-29 law), one geometry source (SHELL_BY_TYPE below),
// dims (inference; provisional comfort numbers, "tuned by eye at the
// smoke" rides 3.7's config pass — the spec's deferred list says so).
// The envelope budget is the slot contract (0.70 alongWall x 0.60 depth —
// layout.ts envelope law): the body spans local z -0.30..+0.05 (depth
// 0.35), the bench +0.05..+0.30; together they fill the 0.60 depth
// exactly, so the collision box equals the authored footprint envelope.
export const SITDOWN_SHELL: CabinetShellSpec = {
  // Body 0.70 wide (the widest the envelope allows), 0.35 deep, 1.45 tall.
  // The face law sets the height: the sit-down screen carries the SAME
  // 0.44 x 0.52 panel as the stand-up shell — drawScreen's fit law
  // (0.08 m attract cap, one line per title word, the 77 px scan band and
  // the authored 0.18 m NEXT floor — DESIGN contract, shell-agnostic) does
  // NOT fit a shorter face with a two-word title ("MOON PATROL" overflows
  // the 0.36 m draft — the scene-test build of this very face threw it),
  // so the panel stays at the authored size and the body grows around it:
  // taller than the old draft, still lower than the 1.80 m stand-up.
  body: { width: 0.7, depth: 0.35, height: 1.45 },
  marquee: { width: 0.62, height: 0.11, depth: 0.005, centerY: 1.39 },
  bezel: { width: 0.5, height: 0.56, depth: 0.004, centerY: 1.04 },
  screen: { width: 0.44, height: 0.52, centerY: 1.04 },
  // Coin door on the front panel below the control deck, sized to the
  // 0.62 m front between the side panels.
  coinDoor: { width: 0.24, height: 0.28, thickness: 0.02, centerY: 0.45 },
  coinSlot: { width: 0.1, height: 0.02, thickness: 0.006, centerY: 0.54 },
  frontOffset: 0.05,
  // The collision box = the authored slot envelope exactly (0.70 x 0.60):
  // the bench is part of the machine, so the aisle law and the rendered
  // shell agree on one volume (one geometry source; cabinets.test.ts pins
  // the equality against slot-config footprints).
  collision: { width: 0.7, depth: 0.6, height: 1.45 },
  // Seated pose — SETTLED at the 3.7 fit-law pass (DW-96/97), the dims
  // composed from the core/tuning.ts rows: rest standoff 0.25 m (the eye
  // on the bench, which spans 0.08..0.30 — the DW-96 bench-slab fix — past
  // the body's 0.05 front plane), zoom closes to 0.15. DW-96's eye-snap
  // fix: the seated eye sits at the room's standing EYE_HEIGHT 1.6 (not
  // 1.2), so the zoom endpoint and the un-zoomed branch are CONTINUOUS —
  // the pose never snaps when the ramp lands. The projected-corner fit law
  // in seat.ts (DW-97's analytic half) witnesses the attract face fully
  // inside the frame at the rest pose; the dominance law pins the close
  // pose dominates the view.
  play: {
    standoff: SITDOWN_PLAY_STANDOFF_M,
    closeStandoff: SITDOWN_PLAY_CLOSE_STANDOFF_M,
    eyeHeight: SITDOWN_PLAY_EYE_HEIGHT_M,
  },
};

// --- The two authored profiles (brief section 2, byte-for-byte) ---------------
// Each point is (z, y) in the cabinet's LOCAL frame: z is depth (front is
// positive), y is height; polygons close back to their first point. The
// scene maps profile z onto the extrusion Shape's x and profile y onto its
// y, then rotates the mesh -90 deg about Y (brief section 3).

export interface ProfilePoint {
  x: number;
  y: number;
}

/** The plywood side-panel outline: toe-kick recess, sloped control panel,
 * screen opening, marquee overhang, back-top chamfer (11 points). */
export const SIDE_PROFILE: readonly ProfilePoint[] = [
  { x: -0.3, y: 0.0 }, // 0 back, floor
  { x: 0.24, y: 0.0 }, // 1 toe-kick, floor
  { x: 0.24, y: 0.1 }, // 2 top of toe-kick recess
  { x: 0.3, y: 0.1 }, // 3 front panel starts
  { x: 0.3, y: 0.9 }, // 4 front lip of control panel
  { x: 0.12, y: 0.97 }, // 5 rear of control panel
  { x: 0.02, y: 1.57 }, // 6 top of screen opening
  { x: 0.26, y: 1.63 }, // 7 marquee overhang, bottom front
  { x: 0.26, y: 1.8 }, // 8 marquee, top front
  { x: -0.18, y: 1.8 }, // 9 top, toward the back
  { x: -0.3, y: 1.66 }, // 10 back top chamfer
];

/** The solid core between the side panels; it sits slightly behind the side
 * panel edges so the sides stand proud and the screen is recessed (12
 * points). */
export const INNER_PROFILE: readonly ProfilePoint[] = [
  { x: -0.29, y: 0.0 }, // 0 back, floor
  { x: 0.23, y: 0.0 }, // 1 kick board, floor
  { x: 0.23, y: 0.1 }, // 2 top of kick board
  { x: 0.28, y: 0.1 }, // 3 front panel starts
  { x: 0.28, y: 0.895 }, // 4 front lip of control panel
  { x: 0.115, y: 0.965 }, // 5 rear of control panel
  { x: 0.06, y: 0.99 }, // 6 bottom of screen recess
  { x: -0.04, y: 1.57 }, // 7 top of screen recess
  { x: 0.25, y: 1.63 }, // 8 speaker panel meets marquee
  { x: 0.25, y: 1.795 }, // 9 marquee, top front
  { x: -0.18, y: 1.795 }, // 10 top
  { x: -0.29, y: 1.66 }, // 11 back top chamfer
];

// Story 3.6: the sit-down shell's profiles (11 / 12 / 4 points, same
// (z, y) local-frame idiom — front positive). Hard corners only (DW-29):
// toe-kick recess, shallow control deck, upright screen opening, marquee
// overhang, back-top chamfer. The body spans z -0.30..+0.05; the bench is
// a separate 4-point assembly that fills +0.05..+0.30 (the envelope).

/** The sit-down side-panel outline (11 points). */
export const SITDOWN_SIDE_PROFILE: readonly ProfilePoint[] = [
  { x: -0.3, y: 0.0 }, // 0 back, floor
  { x: -0.01, y: 0.0 }, // 1 toe-kick, floor
  { x: -0.01, y: 0.1 }, // 2 top of toe-kick recess
  { x: 0.05, y: 0.1 }, // 3 front panel starts
  { x: 0.05, y: 0.72 }, // 4 front lip of the shallow control deck
  { x: -0.1, y: 0.755 }, // 5 rear of the control deck
  { x: -0.02, y: 1.33 }, // 6 top of screen opening
  { x: 0.03, y: 1.33 }, // 7 marquee overhang, bottom front
  { x: 0.03, y: 1.45 }, // 8 marquee, top front
  { x: -0.18, y: 1.45 }, // 9 top, toward the back
  { x: -0.3, y: 1.35 }, // 10 back top chamfer
];

/** The sit-down solid core, inset so the sides stand proud and the screen
 * is recessed (12 points — the INNER_PROFILE idiom). */
export const SITDOWN_INNER_PROFILE: readonly ProfilePoint[] = [
  { x: -0.29, y: 0.0 }, // 0 back, floor
  { x: -0.02, y: 0.0 }, // 1 kick board, floor
  { x: -0.02, y: 0.09 }, // 2 top of kick board
  { x: 0.04, y: 0.09 }, // 3 front panel starts
  { x: 0.04, y: 0.715 }, // 4 front lip of the control deck
  { x: -0.105, y: 0.75 }, // 5 rear of the control deck
  { x: -0.05, y: 0.77 }, // 6 bottom of screen recess (under the 0.78 m face bottom)
  { x: -0.02, y: 1.325 }, // 7 top of screen recess (over the 1.30 m face top)
  { x: 0.025, y: 1.335 }, // 8 speaker panel meets marquee
  { x: 0.025, y: 1.445 }, // 9 marquee, top front
  { x: -0.18, y: 1.445 }, // 10 top
  { x: -0.29, y: 1.35 }, // 11 back top chamfer
];

/** The bench side-panel outline: the attached seat block from floor to
 * seat top, body front to the envelope's room edge (4 hard corners). */
export const SITDOWN_BENCH_SIDE_PROFILE: readonly ProfilePoint[] = [
  { x: 0.05, y: 0.0 }, // body front meets the bench, floor
  { x: 0.3, y: 0.0 }, // bench front edge, floor (the envelope edge)
  { x: 0.3, y: 0.42 }, // seat top at the bench front
  { x: 0.05, y: 0.42 }, // seat top back at the body front
];

// --- Part list (Story 2.0: SHELL_PART_MESHES is COMPUTED, never typed) -------
// Every cabinet part mesh per placement, in build order: the three profiled
// structural meshes, the front panel, the two side-art decals, the contact
// shadow, the screen sub-group, the control-panel sub-group (overlay +
// joystick + two play buttons with rings + start button), the marquee face
// and retainers, the three grille slats, then the two coin-door parts that
// stay WORLD-space posed meshes (the brief's one exception to the group)
// and the frame + reject button mounted beside them. The scene mesh-count formula
// multiplies this count by the placements — formula, never magic.
export const SHELL_PART_LABELS: readonly string[] = [
  "side-panel-left",
  "side-panel-right",
  "core",
  "front-panel",
  "side-art-left",
  "side-art-right",
  "contact-shadow",
  "screen-bezel",
  "screen-face",
  "control-overlay",
  "joystick-washer",
  "joystick-shaft",
  "joystick-ball",
  "play-button-1-ring",
  "play-button-1",
  "play-button-2-ring",
  "play-button-2",
  "start-button",
  "marquee-face",
  "marquee-retainer-lower",
  "marquee-retainer-upper",
  "grille-slat-1",
  "grille-slat-2",
  "grille-slat-3",
  "coin-door-panel",
  "coin-slot",
  "coin-door-frame",
  "coin-reject-button",
];

export const SHELL_PART_MESHES = SHELL_PART_LABELS.length;

// Story 3.6: the sit-down part list — same assembly idiom, the grille-slat
// trio replaced by the bench trio (bench side panels ride
// SITDOWN_BENCH_SIDE_PROFILE extrusions; the seat slab is a box between
// them). The control deck keeps the joystick + two play buttons + start
// button + overlay labels so the control-overlay signal law rides both
// shells. 28 parts; the coin-door family stays WORLD-posed as before.
export const SITDOWN_PART_LABELS: readonly string[] = [
  "side-panel-left",
  "side-panel-right",
  "core",
  "front-panel",
  "side-art-left",
  "side-art-right",
  "contact-shadow",
  "screen-bezel",
  "screen-face",
  "control-overlay",
  "joystick-washer",
  "joystick-shaft",
  "joystick-ball",
  "play-button-1-ring",
  "play-button-1",
  "play-button-2-ring",
  "play-button-2",
  "start-button",
  "marquee-face",
  "marquee-retainer-lower",
  "marquee-retainer-upper",
  "bench-panel-left",
  "bench-panel-right",
  "bench-seat",
  "coin-door-panel",
  "coin-slot",
  "coin-door-frame",
  "coin-reject-button",
];

export const SITDOWN_PART_MESHES = SITDOWN_PART_LABELS.length;

// --- The one shell map (Story 3.6) ------------------------------------------
// One geometry source, keyed not copied: every consumer (scene, seat, the
// audio panners, collision volumes, gen-placements QA witnesses) reads its
// shell through this map. A cabinetType outside the two standard shells has
// no modelled furniture — and the render tier says so LOUDLY (the
// cardContentFor throw sibling; a silently-defaulting sit-down pinball
// would dress the wrong room).
export const SHELL_BY_TYPE: Readonly<Record<string, CabinetShellSpec>> = Object.freeze({
  "stand-up": SHELL,
  "sit-down": SITDOWN_SHELL,
});

/** The shell a placement's cabinetType equips. An undefined type reads as
 * stand-up (the v1 default the record predates); any OTHER unlisted type —
 * pinball's corner shell is not modelled until its own epic — throws
 * naming the type (the loud guard; scene.ts lets it travel). */
export function shellForType(cabinetType: string | undefined): CabinetShellSpec {
  const shell = cabinetType === undefined ? SHELL : SHELL_BY_TYPE[cabinetType];
  if (shell == null) {
    throw new Error(
      `shellForType: cabinetType "${cabinetType}" has no modelled Core shell — the standard shells are stand-up and sit-down (Story 3.6); a pinball corner shell lands with its own epic`,
    );
  }
  return shell;
}

// --- Placement (Story 3.4, AD-10: the authored placement RECORD retires) ----
// The record shape (CabinetPlacement/ScreenZones, docs in layout.ts) and the
// placement list itself now belong to the Layout System: layoutRoom() replays
// the arcade-ledger.json history over the slot config at BUILD time and
// tools/gen-placements.mjs freezes the answer into
// generated/game-placements.ts. This module re-exports the generated list
// under the old name — every consumer (scene.ts, the audio manager, the
// scheduler, collision-volumes, main.ts) rides it unchanged, and the census
// tests re-anchor to "generated census, same value": the shipped room is
// value-identical to the deleted authored record (plus the additive
// cabinetType field). The B0 baseplate anchor (slot-config) is untouched.

export const cabinetPlacements: readonly CabinetPlacement[] = gamePlacements;

// --- Placement geometry (derived from the slot record — coord-free) ---------

export interface Vec2XZ {
  x: number;
  z: number;
}

export interface PlacementGeometry {
  /** Body footprint centre on the authored baseplate anchor. */
  center: Vec2XZ;
  /** Wall/room normal the front faces (from the slot record). */
  facing: Vec2XZ;
  /** The horizontal direction a visitor facing the front sees as "right"
   * (up x facing): the coin-door panel's width axis, and where the closed
   * panel extends from its left-edge hinge. */
  right: Vec2XZ;
  /** Body front-plane centre (the face the parts mount on). */
  front: Vec2XZ;
}

export function placementGeometry(slotId: string, cabinetType?: string): PlacementGeometry {
  // Story 3.4 (AD-25): a placement may stand on a Wall Slot OR a Pinball
  // Corner slot — both carry the same center/facing/footprint contract, so
  // the geometry law is identical; only the lookup pool grows.
  const slot = wallSlots.find((s) => s.id === slotId) ?? PINBALL_SLOTS.find((s) => s.id === slotId);
  if (slot == null) throw new Error(`cabinet placement: slot "${slotId}" does not exist in the Wall Slot or Pinball Corner config`);
  const f = { x: slot.facing.x, z: slot.facing.z };
  // up x facing — axis-aligned for authored runs (-0 normalized away so
  // exact-equality pins and downstream pose math stay FP-hygienic).
  const r = { x: f.z, z: f.x === 0 ? 0 : -f.x };
  // Story 3.6: the front plane is the SHELL's frontOffset, not body.depth/2
  // — the sit-down body is shallower than its envelope (the bench fills the
  // rest). The stand-up shell's frontOffset is body.depth / 2 exactly, so
  // every stand-up call (cabinetType omitted rides shellForType's default)
  // stays byte-identical.
  const depth = shellForType(cabinetType).frontOffset;
  return {
    center: { x: slot.center.x, z: slot.center.z },
    facing: f,
    right: r,
    front: { x: slot.center.x + f.x * depth, z: slot.center.z + f.z * depth },
  };
}

export function placementByVolumeId(volumeId: string): CabinetPlacement {
  const p = cabinetPlacements.find((c) => c.volumeId === volumeId);
  if (p == null) throw new Error(`no cabinet placement with volume id "${volumeId}"`);
  return p;
}

/** The shell's collision AABB, derived from the placement record — the
 * body box the volume list registers AND the scene extrudes (the one-
 * geometry-source law: blocking, targetability, occlusion, and extrusion
 * all read this entry). */
export function cabinetAABB(
  placement: CabinetPlacement,
): { min: { x: number; y: number; z: number }; max: { x: number; y: number; z: number } } {
  // Story 3.6: the collision box is the SHELL's `collision` (the stand-up
  // box equals its body exactly — byte-identical output), keyed off the
  // placement's cabinetType so the sit-down volume wraps body + bench.
  const shell = shellForType(placement.cabinetType);
  const g = placementGeometry(placement.slotId, placement.cabinetType);
  const halfAlong = shell.collision.width / 2;
  const halfDepth = shell.collision.depth / 2;
  const halfX = Math.abs(g.right.x) * halfAlong + Math.abs(g.facing.x) * halfDepth;
  const halfZ = Math.abs(g.right.z) * halfAlong + Math.abs(g.facing.z) * halfDepth;
  return {
    min: { x: g.center.x - halfX, y: 0, z: g.center.z - halfZ },
    max: { x: g.center.x + halfX, y: shell.collision.height, z: g.center.z + halfZ },
  };
}

// --- Coin-door state + toggle + pose law (AD-25: the fixture owns its
// interaction state; it mutates only inside the tick — the E handler runs
// from player.step, itself a kernel system) -----------------------------------

export interface CabinetRuntime {
  /** Attract phase counter, ticks mod CABINET_PHASE_CYCLE_TICKS. */
  phase: number;
  /** Open/closed per cabinet volume id (mockup "coin door ajar"). */
  coinDoors: Record<string, boolean>;
}

export function createCabinetRuntime(): CabinetRuntime {
  const coinDoors: Record<string, boolean> = {};
  for (const p of cabinetPlacements) coinDoors[p.volumeId] = false;
  return { phase: 0, coinDoors };
}

/** The default runtime the browser entry wires (tests build their own with
 * createCabinetRuntime — hermetic, order-free). */
export const cabinets: CabinetRuntime = createCabinetRuntime();

export function toggleCoinDoor(runtime: CabinetRuntime, volumeId: string): void {
  if (!(volumeId in runtime.coinDoors)) {
    throw new Error(`toggleCoinDoor: no cabinet volume "${volumeId}" (register handlers per placement)`);
  }
  runtime.coinDoors[volumeId] = !runtime.coinDoors[volumeId];
}

export function coinDoorOpen(runtime: CabinetRuntime, volumeId: string): boolean {
  return runtime.coinDoors[volumeId] === true;
}

/** Pose of one shell's coin-door panel AND the coin-slot detail riding it,
 * given open/closed. Closed: flush with the body front, panel centre on the
 * front plane. Open: swung 90 deg OUT about the panel's left vertical hinge
 * — deterministic position+rotation math, no trig FP: the 90 deg rotation is
 * the exact axis swap (x,z) -> (-z,x). */
export interface CabinetPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface DoorPose {
  panel: CabinetPose;
  slot: CabinetPose;
}

/** Closed yaw for an axis-aligned facing: the panel's local +X maps to the
 * visitor-right direction, its local +Z to the facing. Story 2.0 exports it
 * so the scene places the cabinet group with the SAME yaw law the coin-door
 * pose uses — one source, never duplicated. */
export function closedYaw(facing: Vec2XZ): number {
  if (facing.x === 0 && facing.z === 1) return 0;
  if (facing.x === 1 && facing.z === 0) return math.HALF_PI;
  if (facing.x === 0 && facing.z === -1) return math.PI;
  if (facing.x === -1 && facing.z === 0) return -math.HALF_PI;
  throw new Error("closedYaw: cabinet facings are axis-aligned authored slots");
}

export function coinDoorPose(volumeId: string, open: boolean): DoorPose {
  const p = placementByVolumeId(volumeId);
  return coinDoorPoseFor(placementGeometry(p.slotId, p.cabinetType), open, p.cabinetType);
}

/** Story 2.6: the SAME coin-door/slot pose law, reachable straight from a
 * placement geometry — the Audio Manager mounts cue panners at the closed
 * coin-slot pose of EVERY placed cabinet, including test-injected
 * placements that have no entry in the authored volume-id table (the
 * volume-id lookup would throw on them; the geometry never does). */
export function coinDoorPoseFor(g: ReturnType<typeof placementGeometry>, open: boolean, cabinetType?: string): DoorPose {
  // Story 3.6: the door/slot dims come from the placement's shell (the
  // stand-up default keeps the audio-manager and manager.test call sites
  // byte-identical).
  const door = shellForType(cabinetType).coinDoor;
  const slot = shellForType(cabinetType).coinSlot;
  const yaw0 = closedYaw(g.facing);
  // Closed panel centre: on the front plane, half-thickness proud of it.
  const panelX = g.front.x + g.facing.x * (door.thickness / 2);
  const panelZ = g.front.z + g.facing.z * (door.thickness / 2);
  const slotX = g.front.x + g.facing.x * (door.thickness + slot.thickness / 2);
  const slotZ = g.front.z + g.facing.z * (door.thickness + slot.thickness / 2);
  // The panel's LEFT vertical hinge (a visitor facing the front sees left):
  // the panel centre pulled half the panel width along -right.
  const hingeX = panelX - g.right.x * (door.width / 2);
  const hingeZ = panelZ - g.right.z * (door.width / 2);
  const swing = (px: number, pz: number): { x: number; z: number } => {
    if (!open) return { x: px, z: pz };
    // Rotate about the hinge by -90 deg about Y: (dx,dz) -> (-dz,dx).
    return { x: hingeX - (pz - hingeZ), z: hingeZ + (px - hingeX) };
  };
  const panelSwung = swing(panelX, panelZ);
  const slotSwung = swing(slotX, slotZ);
  const yaw = open ? yaw0 - math.HALF_PI : yaw0;
  return {
    panel: { x: panelSwung.x, y: door.centerY, z: panelSwung.z, yaw },
    slot: { x: slotSwung.x, y: slot.centerY, z: slotSwung.z, yaw },
  };
}

// --- Attract phase + paint-step law (liveness law: motion is kernel-tick
// state; the screen repaints only when its paint step changes) ----------------

/** Phase cycle length, ticks: ~4 s at 60 Hz (inference — a slow CRT drift;
 * the <=3/sec flash ceiling binds Epic 3, calm now: NEXT never flashes). */
export const CABINET_PHASE_CYCLE_TICKS = 240;

/** Ticks per screen paint step: the repaint cadence floor (inference) — the
 * scan band drifts one step every this many ticks, so equal tick counts
 * always land on the same paint step (determinism), and 30 ticks is three
 * steps (a dead screen fails the matrix's liveness row). */
export const SCREEN_PAINT_STEP_TICKS = 10;

export function stepCabinetPhase(runtime: CabinetRuntime, ticks: number): void {
  runtime.phase = (runtime.phase + ticks) % CABINET_PHASE_CYCLE_TICKS;
}

export function screenPaintStep(runtime: CabinetRuntime): number {
  return Math.floor(runtime.phase / SCREEN_PAINT_STEP_TICKS);
}

// --- Pin constants (the scene/test pins derive from these, never retype) ----

/** Marquee cap height, metres — Story 2.0 (UX-DR2/UX-DR6): ONE line at
 * 0.09m, emissive-lit from the in-body marquee face centred 1.71m, legible
 * to ~8m lit. The cap is never shrunk below it — a title that cannot fit
 * one line at the spacing floor throws loudly (the paintFlyer fit-law
 * sibling). The on-screen NEXT row has its own constant below (AD-28's
 * 0.18m floor survives untouched). */
export const MARQUEE_CAP_M = 0.09;

/** On-screen NEXT-row cap height, metres — AD-28's authored 0.18m minimum,
 * split out of the shared marquee constant by Story 2.0's contract change
 * so the one-line 0.09m marquee law never moves the NEXT floor. */
export const SCREEN_NEXT_CAP_M = 0.18;

/** Negative letter-spacing the marquee/screen fit law may tighten a line by,
 * in ems of the cap height — (inference; the spec's residual-risk note
 * pre-authorised this lever, and it was pulled in stage: at the 1.3 fake-
 * measure idiom's ~0.92em condensed advance, a 6-char word on the <=0.60m
 * body-width bar needs ~ -0.486em, so the first reading of -0.25em cannot
 * close the gap. The cap itself is NOT a lever — the 0.09m marquee floor and
 * the 0.18m NEXT floor are.) */
export const MARQUEE_LETTER_SPACING_EM_FLOOR = -0.5;

/** Attract-zone title cap, metres — (inference; the mockup's attract title
 * sits smaller than the marquee caps; the 0.18m floor binds the NEXT row,
 * which paints at SCREEN_NEXT_CAP_M). */
export const SCREEN_ATTRACT_CAP_M = 0.08;

/** Cabinet point lights in three's physical candela units: marquee spill
 * amber + screen halo cyan, hues from the placement record. Each hangs on
 * its face's centre axis 0.45m out (marquee face 0.56m, screen face 0.44m
 * — both emissive sheets on the 0.60m body), so the candela law binds: a
 * light's own contribution at a face point is INTENSITY / d². The first
 * reading reused the door-glow candela scale (15 cd at 0.30m = ~266
 * own-contribution on the face) and washed both painted faces white at
 * the smoke. This triple keeps each light's OWN contribution inside the
 * CABINET_FACE_ILLUMINANCE_CEILING / _FLOOR bounds below; summed scene
 * exposure (this pair + the sibling glow light + the 1.3 zone fill) is
 * the lead's smoke adjudication, as every brightness reading in this home
 * always has been.
 * (inference — candela-law derived at rework; "tuned by eye at the smoke"
 * binds at the lead's re-smoke.) */
export const CABINET_LIGHT_INTENSITY = 0.25;
/** Glow-light reach — the DW-58 row in core/tuning.ts (row A; stays
 * DISTINCT from SPILL_REACH_M, row B — the audit's light-attribution legs
 * filter the two families by these two constants). */
export const CABINET_LIGHT_REACH = CABINET_LIGHT_REACH_TUNING;

/** How far in front of the body front plane both cabinet glow lights hang,
 * metres along the facing (inference — the "tuned by eye at the smoke"
 * sibling of the intensity/reach pair; scene pins derive from it). 0.30m
 * failed the rework smoke — the light sat inside its own face's hot spot;
 * 0.45m spreads the inverse-square falloff across the face. Spill
 * containment is the intensity/reach pair's job — this hang reaches
 * slightly farther into the room, by design. */
export const CABINET_LIGHT_STANDOFF_M = 0.45;

/** Own-glow exposure bounds for the cabinet lights — each light's own
 * contribution at its face under the candela law (own-contribution =
 * INTENSITY / d², times the N·L incidence factor off-axis). The scene
 * pin checks the point directly under each light against the ceiling and
 * that face's far corner (cosined) against the floor, for the marquee and
 * the screen face each — the authored pair's incremental budget, NOT the
 * summed scene exposure (totals stay the smoke's call).
 *
 * Story 2.0 (DW-23): re-derived under ACES by measurement, not guessing.
 * three 0.187.0 maps linear light through ACESFilmicToneMapping
 * (exposure 1.0): color * 1/0.6, ACESInputMat, RRTAndODTFit
 * (v(v+0.0245786)-0.000090537) / (v(0.983729v+0.4329510)+0.238081),
 * ACESOutputMat, saturate — both matrices are gray-preserving (row sums
 * 1), so a grey evaluates as the scalar curve fit(x/0.6). Measured values:
 * foot x < 0.00221 -> 0; aces(0.17) ~= 0.20; aces(0.25) ~= 0.27;
 * aces(1.02) ~= 0.77; aces(0.66) ~= 0.66; aces(0.47) ~= 0.52;
 * aces(0.32) ~= 0.33; aces(1.18) ~= 0.80; aces(2.0) ~= 0.89.
 * Ceiling 1.18 = aces⁻¹(0.80): the screen face's own emissive sheet
 * (emissiveIntensity 1.0) tone-maps to 0.763, the marquee's (1.2) to
 * 0.804 — a lit point above 0.80 would out-shine the faces the machine
 * exists to show, so the ceiling ENCODES the brightest-sheet law that
 * scene.test.ts pins: no cabinet light's own contribution may out-shine
 * the BRIGHTEST emissive sheet — the brief's fixed 1.2 marquee tone-maps
 * to 0.804 and is the machine's brightest face, while the 1.0 screen at
 * 0.763 stays the face the machine exists to show.
 * The old ceiling 2 tone-mapped to 0.8875 — above both emissive faces
 * (the blown-out reading the old law let pass pre-ACES).
 * Floor 0.17 = aces⁻¹(0.20): own-glow that tone-maps under 0.20 is a dark
 * face, a Dead Machine by law (pre-ACES 0.5 clipped straight to 1.0, so
 * the old floor measured a quantity the frame no longer shows).
 * The authored triple (INTENSITY 0.25 / REACH 4 / standoff 0.45) sits
 * inside the band at the rebuilt geometry — own-peak 1.02 (marquee) and
 * 0.47 (screen), far corners 0.66 / 0.35 — so no re-tune was needed;
 * REACH 4 keeps the spill local (the face law is cutoff-independent at
 * these depths; at d = 4 m the cutoff zeroes the falloff).
 * (DW-23 re-derivation 2026-11-26 — measured over three 0.187.0's own
 * tonemapping_pars_fragment; by-eye binding stays at the lead's smoke.) */
export const CABINET_FACE_ILLUMINANCE_CEILING = 1.18;
export const CABINET_FACE_ILLUMINANCE_FLOOR = 0.17;
