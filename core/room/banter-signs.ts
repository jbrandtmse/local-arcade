// Story 3.17 (AD-24/FR-4, AC3): the banter sign — the cabinet-side
// diegetic subtitle room-sign every busy Cabinet carries, so fired
// dialogue lines paint where the drama is (no DOM, no HUD, no zoom).
//
// THE CENSUS LAW: the signSurfaces whitelist at signage.ts stays the one
// Welcome-Flyer record, untouched — this story's census is its OWN list
// (3.17 review pass 2: "extend the :71-73 list in place" was corrected —
// every gate that judges banter sheets lives here, and the paper-signage
// family's exactly-one-whitelist pins never move). One record per BUSY
// placement — the placement-ridden idiom claim-check.ts pioneered: the
// flag is room data on the placement record, never a hand-typed list.
//
// THE POSE LAW: the claim-check coin-door-neighbourhood idiom, verbatim
// shape (claim-check.ts:143-159): the CLOSED coin-door panel pose,
// shifted to the visitor's right at the slot's height, proud of the front
// plane. The banter sheet is the wider sibling of the claim-check stub
// (it letter-wraps spoken lines, not one shout), so at the 0.06 m
// room-sign cap floor the shipped sheet fits the LONGEST authored banter
// line — the embedded trees ∪ HANDOFF_TEXTS — inside its height at the
// shared paper-family leading floor. That fit is not folklore: the three
// executed painter legs in core/room/surfaces.test.ts paint every one of
// those lines at THESE dims (3.17 review pass 2: the painter shipped
// once with no local host — witness 12).
//
// Leaf room module (depcheck/AD-1 shape like claim-check.ts): imports the
// signage quartet types + the paper token + the cabinets pose law only.
// No DOM, no generated/ import — character-lint and main.ts import THESE.

import { PAPER_CARD } from "./tokens.ts";
import type { SignKind, SignStock } from "./signage.ts";
import { coinDoorPoseFor, cabinetPlacements, placementGeometry, shellForType, type Vec2XZ } from "./cabinets.ts";

/** The banter sign's family kind — the AD-24 quartet's room-sign, declared
 * from the quartet, never a fifth kind (AC3's wording law). */
export type BanterSignKind = Extract<SignKind, "room-sign">;
export type BanterSignStock = SignStock;

/** One banter sign, per busy placement (the census every gate joins:
 * character-lint's exactly-one-per-busy-pair leg, main.ts's sheet-build
 * loop, the L2 banter-signs leg's cap/membership sample). */
export interface BanterSignSurface {
  /** The placement this sheet belongs to (the join key). */
  volumeId: string;
  slotId: string;
  kind: BanterSignKind;
  stock: BanterSignStock;
  /** Token hex of the stock — paper-card stock, like the flyer and the
   * claim-check stub (UX-DR11). */
  stockHex: number;
  position: { x: number; y: number; z: number };
  facing: Vec2XZ;
  width: number;
  height: number;
  capHeight: number;
}

// --- Sheet geometry (pinned literals; the fit legs + pose legs pin) ----------

/** The sheet is the WIDE sibling of the claim-check stub: it carries
 * wrapped spoken lines at the room-sign cap floor, so the paper runs
 * 0.66 x 0.42 m. The dims are fit-law arithmetic, not folklore: at the
 * 0.06 m cap (60 px at SURFACE_PX_PER_M) and the shared 1.35x leading
 * floor, the 12 px margins leave 636 px usable, and the worst wrapped
 * line in the census (embedded trees ∪ HANDOFF_TEXTS — the longest
 * galaga branch wraps to 4 lines) needs 5 leading pitches, i.e. at
 * least 5 x 81 px = 0.405 m of height. 0.42 m clears it; a planted
 * over-tall line must die loudly instead (the executed painter legs in
 * core/room/surfaces.test.ts paint every census line at THESE dims and
 * plant the over-tall one). */
export const BANTER_SIGN_SHEET_WIDTH_M = 0.66;
export const BANTER_SIGN_SHEET_HEIGHT_M = 0.42;
/** The AD-24 room-sign cap floor (>= 0.06 m — DESIGN.md typography, the
 * WELCOME_FLYER / claim-check precedent). The painter's cap == this row,
 * never re-lettered per line. */
export const BANTER_SIGN_CAP_HEIGHT_M = 0.06;
/** Standoff past the CLOSED coin-door panel plane (paper proud of the
 * front face — the claim-check idiom). */
export const BANTER_SIGN_STANDOFF_M = 0.004;
/** Gap between the coin-door panel's right edge and the sheet's left edge
 * (sits wider than the claim-check stub's 0.01 — inference, the sheet is
 * wider; the mesh follows the sheet's own width). */
export const BANTER_SIGN_GAP_M = 0.02;

/** The sheet's pose for one placement — the coin-door-neighbourhood law,
 * the claim-check sibling (the sheet's vertical centre rides the coin
 * slot's height, like claim-check.ts:154, so its bottom edge stays clear
 * of the floor on EVERY shipped shell, sit-down included). */
export function banterSignPose(
  slotId: string,
  cabinetType?: string,
): { position: { x: number; y: number; z: number }; facing: Vec2XZ } {
  const g = placementGeometry(slotId, cabinetType);
  const closed = coinDoorPoseFor(g, false, cabinetType);
  const shell = shellForType(cabinetType);
  const rightShift = shell.coinDoor.width / 2 + BANTER_SIGN_GAP_M + BANTER_SIGN_SHEET_WIDTH_M / 2;
  return {
    position: {
      x: closed.panel.x + g.right.x * rightShift + g.facing.x * BANTER_SIGN_STANDOFF_M,
      y: shell.coinSlot.centerY,
      z: closed.panel.z + g.right.z * rightShift + g.facing.z * BANTER_SIGN_STANDOFF_M,
    },
    facing: { x: g.facing.x, z: g.facing.z },
  };
}

/** THE census (one banter sign per BUSY placement — placement-ridden like
 * the claim-check sheets and the Instruction Cards; "a later story
 * extends this list and the character-lint count moves with it" is the
 * signSurfaces law, and this list carries it for the banter family). */
export const banterSignSurfaces: readonly BanterSignSurface[] = cabinetPlacements
  .filter((p) => p.busy === true)
  .map((p) => {
    const pose = banterSignPose(p.slotId, p.cabinetType);
    return {
      volumeId: p.volumeId,
      slotId: p.slotId,
      kind: "room-sign" as const,
      stock: "paper-card" as const,
      stockHex: PAPER_CARD,
      position: pose.position,
      facing: pose.facing,
      width: BANTER_SIGN_SHEET_WIDTH_M,
      height: BANTER_SIGN_SHEET_HEIGHT_M,
      capHeight: BANTER_SIGN_CAP_HEIGHT_M,
    };
  });
