// Story 3.13 (FR-18, CAP-13, AD-25@221, AD-26:235): the claim-check sheet —
// the AD-25 fixture's physical DATA home. The sheet stands at every PLACED
// Cabinet (placement-ridden, zero per-game authoring: one record per
// generated placement, like Instruction Cards), rides paper-card stock
// (UX-DR11), and its signage is a room-sign-family surface — the kind is
// already in the AD-24 quartet at core/room/signage.ts:28, so the family
// vocabulary is imported, never retyped (AD-24).
//
// THE TEXT LAW: every line the sheet can ever show is an AUTHORED CONSTANT
// in this module — the panel heading (CLAIM_CHECK_HEADING), the static
// lettering (CLAIM_CHECK_SHEET_TEXT, the generated record's text), the
// staged variants the fixture service repaints (CLAIM_CHECK_STAGED), and
// the panel's action labels (CLAIM_CHECK_ACTION_LABELS). ci/character-lint.mjs
// judges the generated record's text against CLAIM_CHECK_TEXTS (membership,
// not taste — AC2(iii): "rendering any non-authored string on the sheet →
// RED"); the failure line is byte-verbatim from epics.md:761 ("Couldn't
// send. Take the card with you."). The note is NEVER among them (AC3: the
// note's only data path is the payload). Rule 14: non-ASCII written as
// escapes, never raw bytes.
//
// THE POSE LAW: the sheet sits in the COIN-DOOR NEIGHBOURHOOD — AD-26:235
// makes exact placement "story-time", and this story pins it: the closed
// coin-door panel pose (coinDoorPoseFor, cabinets.ts — the door.ts idiom the
// Code Map names) shifted to the visitor's right of the door, at the slot's
// height, on the body front plane proud of the paper. gen-cards derives the
// record through THIS law (one source; the generator never hand-copies a
// coordinate), and the mesh leg that consumes the pose records lives behind
// scene.ts — untouched by this story (see the report's deferral note).
//
// Leaf room module (depcheck/AD-1 shape like cards.ts): imports the signage
// family types + the paper token + the cabinets pose law only. No DOM, no
// camera, no generated/ import — the generated module imports THESE types.

import { PAPER_CARD } from "./tokens.ts";
import type { SignKind, SignStock } from "./signage.ts";
import { coinDoorPoseFor, placementGeometry, shellForType, type Vec2XZ } from "./cabinets.ts";

/** The generated claim-check sheet record's family kind — the room-sign
 * family of AD-26:235, declared by the quartet, not a new vocabulary row
 * (gate ruling 8: room-sign is already in the SignKind quartet). */
export type ClaimCheckSheetKind = Extract<SignKind, "room-sign">;
export type ClaimCheckSheetStock = SignStock;

/** One generated claim-check sheet, per placed Cabinet (tools/gen-cards.mjs
 * into generated/game-card-content.ts's claimCheckSheets array — keyed by
 * the placement's volumeId, the same join character-lint cross-checks). */
export interface ClaimCheckSheetRecord {
  /** The placement this sheet belongs to (the cross-join key). */
  volumeId: string;
  slotId: string;
  kind: ClaimCheckSheetKind;
  stock: ClaimCheckSheetStock;
  /** Token hex of the stock — the paper-card sheet, like the flyer. */
  stockHex: number;
  position: { x: number; y: number; z: number };
  facing: Vec2XZ;
  width: number;
  height: number;
  capHeight: number;
  /** The static sheet lettering — a member of CLAIM_CHECK_TEXTS. Pure
   * ASCII like every authored string here (Rule 14): the apostrophe is
   * the plain ASCII one, no escapes in play. */
  text: string;
}

// --- The authored text set (the one membership law character-lint pins) ----

/** The staging panel's heading: the visible h2 line AND the region's
 * aria-label — one authored string serving both, upper-case like every
 * other paper lettering. */
export const CLAIM_CHECK_HEADING = "CLAIM CHECK";

/** The sheet's static lettering (the generated record's text): the fiction
 * every card carries — upper-case print lettering like every other paper
 * surface (the flyer's idiom, WELCOME_FLYER.text). */
export const CLAIM_CHECK_SHEET_TEXT = "SOMETHING'S WRONG WITH THIS MACHINE";

/** The staged variants the fixture service repaints (core/claim-check.ts).
 * The failed line is epics.md:761 BYTE-VERBATIM. Sentence case stays for
 * the staging copy (it is the arcade's voice on the outside-fiction panel,
 * UX-DR11); the sheet lettering stays upper-case (print-family idiom). */
export const CLAIM_CHECK_STAGED = {
  /** Offer staged: sealed bytes on file — the actions are live. */
  available: "The last run is on file. Take the card, or send it.",
  /** The offer was just claimed/sent — sent receipt. */
  sent: "Sent. The report is on its way.",
  /** Submit failed (dead endpoint / HTTP refusal) — the download fallback
   * stays live beside this line (AC2(ii)). */
  failed: "Couldn't send. Take the card with you.",
  /** Sheet present, nothing sealed yet (fresh boot, in-progress tail never
   * offered — storage.ts:692–695): no download bytes, no submit, no watch. */
  nothingOnFile: "Nothing on file yet. The card waits.",
} as const;

/** The panel's action labels (anchor/button/label text) — authored
 * constants like every other rendered line, so the membership law covers
 * the WHOLE panel, not just the lettering. Sentence case is the arcade's
 * outside-fiction voice (UX-DR11), same register as the staged variants. */
export const CLAIM_CHECK_ACTION_LABELS = {
  download: "Download the card",
  note: "Note (optional)",
  send: "Send it",
  watch: "Watch it here",
  close: "Leave the card",
} as const;

/** The membership set (AC2(iii) source-pin + character-lint family leg):
 * heading + static lettering + every staged variant + every action label.
 * Rendering any string outside this set on a claim-check surface is red. */
export const CLAIM_CHECK_TEXTS: readonly string[] = [
  CLAIM_CHECK_HEADING,
  CLAIM_CHECK_SHEET_TEXT,
  CLAIM_CHECK_STAGED.available,
  CLAIM_CHECK_STAGED.sent,
  CLAIM_CHECK_STAGED.failed,
  CLAIM_CHECK_STAGED.nothingOnFile,
  CLAIM_CHECK_ACTION_LABELS.download,
  CLAIM_CHECK_ACTION_LABELS.note,
  CLAIM_CHECK_ACTION_LABELS.send,
  CLAIM_CHECK_ACTION_LABELS.watch,
  CLAIM_CHECK_ACTION_LABELS.close,
];

// --- Sheet geometry (pinned literals; the claim-check.test.ts legs pin) -----

/** The stub is SMALLER than the Instruction Card it shares the front panel
 * with — a torn claim check, not the rules sheet (inference; the mesh leg
 * re-pins fit when it lands): 0.10 x 0.08 m, one letter line at the
 * room-sign cap floor (>= 60 mm, DESIGN.md typography via WELCOME_FLYER). */
export const CLAIM_CHECK_SHEET_WIDTH_M = 0.1;
export const CLAIM_CHECK_SHEET_HEIGHT_M = 0.08;
export const CLAIM_CHECK_CAP_HEIGHT_M = 0.06;
/** Standoff past the CLOSED coin-door panel plane (paper on the panel's
 * right, proud of everything on the front face — inference). */
export const CLAIM_CHECK_STANDOFF_M = 0.004;
/** Gap between the coin-door panel's right edge and the sheet's left edge. */
export const CLAIM_CHECK_GAP_M = 0.01;

/** The sheet's pose for one placement — the coin-door-neighbourhood law
 * (header). Reads the CLOSED panel pose (the sheet is present regardless of
 * door state, the Instruction Card's passive-surface law, cards.ts:32) and
 * shifts it to the visitor's right along the panel's width axis. */
export function claimCheckSheetPose(
  slotId: string,
  cabinetType?: string,
): { position: { x: number; y: number; z: number }; facing: Vec2XZ } {
  const g = placementGeometry(slotId, cabinetType);
  const closed = coinDoorPoseFor(g, false, cabinetType);
  const shell = shellForType(cabinetType);
  const rightShift = shell.coinDoor.width / 2 + CLAIM_CHECK_GAP_M + CLAIM_CHECK_SHEET_WIDTH_M / 2;
  return {
    position: {
      x: closed.panel.x + g.right.x * rightShift + g.facing.x * CLAIM_CHECK_STANDOFF_M,
      y: shell.coinSlot.centerY,
      z: closed.panel.z + g.right.z * rightShift + g.facing.z * CLAIM_CHECK_STANDOFF_M,
    },
    facing: { x: g.facing.x, z: g.facing.z },
  };
}
