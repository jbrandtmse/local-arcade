// Story 3.5 (FR-9/AD-24): the Instruction Card law home — the record type
// generated/game-card-content.ts is typed by, the sheet geometry the mesh
// and the painter share, and the ONE fit model both tools/gen-cards.mjs
// (pre-emission refusal) and surfaces.ts paintCard (runtime throw) run
// against — one law, never two. Sibling pattern: core/room/layout.ts
// (types + pure law) <-> generated/game-placements.ts (frozen bytes).
// Leaf module (depcheck/AD-1 shape like layout.ts): imports only a Core
// type; the generated module imports THESE types and nothing else.
//
// Content law: a card is composed ONLY from the winner Manifest (title,
// attribution verbatim, declared controls) + the rules asset bytes + the
// seat service's own key table (core/input/seat-keys.ts) — never
// hand-authored per game. Print budget: at most CARD_RULE_LINES_MAX
// non-empty rule lines (the law already pinned at ci/manifest-lint.test.ts:
// 283-289, re-pinned at the generator), each at most
// CARD_RULE_LINE_MAX_CHARS characters (the planning docs' "capped length",
// UX-DR7 — the number is implementation detail; 80 clears the shipped 68-
// char longest line with slack while bounding absurd input).
//
// Typography floors (UX-DR2, never moved): heading cap 0.020 m, body cap
// 0.012 m; leading never below 1.35x the row cap (the flyer's floor,
// FLYER_LEADING_MIN_RATIO — one leading law for the paper family).
//
// Sheet geometry (pinned literals, tunable within the floors only):
// 0.50 x 0.60 m centred on the coin-door centerY (SHELL.coinDoor.centerY),
// inside the 0.562 x 0.8 front panel (x +-0.25 within +-0.281; y spans
// 0.28-0.88 of the panel's 0.1-0.9). The story's initial 0.26 x 0.46 draft
// cannot hold the shipped card at the floors with the >= 20% fit slack the
// spec demands (the 68-char rules lines wrap heavily at the 0.012 m body
// cap), so implement tuned the sheet per the spec's own allowance and
// re-pinned the literals; floors and budgets never moved. The card mounts
// on the body front plane BEHIND the coin door (AD-25 keeps the door a
// core-owned fixture: the card is a passive painted surface, present
// regardless of door state).
//
// Wrap model (INFERRED — Story 3.5 frontmatter deferred item): no webfont
// ships and no browser measurement exists in this pipeline, so the model
// advances every glyph at CARD_EM_WIDTH em — chosen above the fallback
// stack's typical average advance (Archivo Narrow ~0.45-0.50 em, Arial
// ~0.50 em) so the fit law dominates what the sealed bundle actually
// draws. The lead's browser smoke is the real-font witness.

import type { SeatKeyMap } from "../seat.ts";

/** The AD-24 print family an Instruction Card record belongs to (the
 * kind value the generated records carry; ci/character-lint.mjs maps it to
 * the attribution allowance — markers are legal ONLY inside this family). */
export type CardFamily = "instruction-card";

/** One generated Instruction Card, per live ledger winner. Strings are
 * verbatim: rules lines come straight from the rules asset (CRLF-tolerant
 * split), the attribution straight from the Manifest; controlsLines are
 * derived from the seat-key table (one line per declared slot). */
export interface CardContentRecord {
  gameId: string;
  kind: CardFamily;
  /** Heading row: the Manifest title uppercased at GENERATION time
   * (tools/gen-cards.mjs emits title.toUpperCase()); the painter law
   * re-uppercases at draw time — idempotent on generated records, still
   * the law for any hand-built one. */
  heading: string;
  rulesLines: readonly string[];
  controlsLines: readonly string[];
  attribution: string;
}

// --- Sheet geometry + typography floors (pinned literals; tests pin) -----

export const CARD_SHEET_WIDTH_M = 0.5;
export const CARD_SHEET_HEIGHT_M = 0.6;
/** Painted-sheet gutter in metres — the paper-family gutter the flyer and
 * marquee paint at 12 px at 1000 px/m (FLYER_MARGIN_PX/MARQUEE_MARGIN_PX). */
export const CARD_MARGIN_M = 0.012;
export const CARD_HEADING_CAP_M = 0.02;
export const CARD_BODY_CAP_M = 0.012;
export const CARD_LEADING_MIN_RATIO = 1.35;
/** Conservative wrap model (header-labeled (inference) — see module law). */
export const CARD_EM_WIDTH = 0.55;

// --- Print budgets (never move) -------------------------------------------

export const CARD_RULE_LINES_MAX = 10;
export const CARD_RULE_LINE_MAX_CHARS = 80;

/** Diegetic block heading the CONTROLS lines sit under (derived layout,
 * never per-game content). */
export const CARD_CONTROLS_HEADING = "CONTROLS";

// --- The one fit model (generator + painter guards share it) ---------------

/** Greedy word-wrap row count of one source line at a cap height, under
 * the em-width model; -1 means a single WORD exceeds the usable sheet
 * width (no legal wrap point — an overflow signal, not a row count). */
export function modelWrapRows(text: string, capM: number): number {
  const maxChars = Math.max(0, Math.floor(usableWidthM() / (CARD_EM_WIDTH * capM)));
  let rows = 0;
  let current = 0;
  // The split law is the PAINTER's law: surfaces.ts wrapWords breaks at
  // single spaces ONLY, so a tab/NO-BREAK SPACE inside a source line is
  // word glyphs here too, never a wrap point. Splitting on /\s+/ would
  // promise the generator a legal wrap the painter never honors — green
  // fit at generation, paint-time throw at runtime.
  for (const word of text.split(" ").filter((w) => w !== "")) {
    if (word.length > maxChars) return -1;
    const joined = current === 0 ? word.length : current + 1 + word.length;
    if (joined <= maxChars) current = joined;
    else {
      rows += 1;
      current = word.length;
    }
  }
  if (current > 0) rows += 1;
  return rows;
}

export function usableWidthM(): number {
  return CARD_SHEET_WIDTH_M - 2 * CARD_MARGIN_M;
}

export function usableHeightM(): number {
  return CARD_SHEET_HEIGHT_M - 2 * CARD_MARGIN_M;
}

export interface CardFit {
  headingRows: number;
  /** rules + CONTROLS heading + control lines + attribution, wrapped. */
  bodyRows: number;
  /** Rows x their floor leading, in metres. */
  usedHeightM: number;
  /** -1 passthrough: a word that cannot wrap anywhere (budget tripped). */
  unwrappable: boolean;
  slack: number;
}

/** Fit arithmetic for one composed card at the floors. The generator
 * refuses when usedHeightM exceeds usableHeightM() (or a word cannot wrap);
 * the >= 0.2 slack line is a pin on shipped content, not the refusal law. */
export function fitCardContent(rec: CardContentRecord): CardFit {
  const headingRows = modelWrapRows(rec.heading, CARD_HEADING_CAP_M);
  const bodySources = [
    ...rec.rulesLines,
    CARD_CONTROLS_HEADING,
    ...rec.controlsLines,
    rec.attribution,
  ];
  let bodyRows = 0;
  let unwrappable = headingRows === -1;
  for (const src of bodySources) {
    const n = modelWrapRows(src, CARD_BODY_CAP_M);
    if (n === -1) unwrappable = true;
    else bodyRows += n;
  }
  const usedHeightM =
    Math.max(0, headingRows) * CARD_LEADING_MIN_RATIO * CARD_HEADING_CAP_M +
    bodyRows * CARD_LEADING_MIN_RATIO * CARD_BODY_CAP_M;
  const usable = usableHeightM();
  return {
    headingRows: Math.max(0, headingRows),
    bodyRows,
    usedHeightM,
    unwrappable,
    slack: (usable - usedHeightM) / usable,
  };
}

// --- CONTROLS derivation (single-source law, DW-78) ------------------------

/** KeyboardEvent.code -> diegetic ASCII label. Named map for the spelled
 * out ones; Key-prefixed codes print their bare letter. A code outside
 * both shapes prints verbatim (the card never invents a label). */
export const CARD_CODE_LABELS: Readonly<Record<string, string>> = Object.freeze({
  ArrowLeft: "LEFT ARROW",
  ArrowRight: "RIGHT ARROW",
  ArrowUp: "UP ARROW",
  ArrowDown: "DOWN ARROW",
  Enter: "ENTER",
  Space: "SPACE",
});

export function cardCodeLabel(code: string): string {
  const named = CARD_CODE_LABELS[code];
  if (named !== undefined) return named;
  if (/^Key[A-Za-z]$/.test(code)) return code.slice(3);
  return code;
}

/**
 * The CONTROLS block: one line per declared control slot, derived from
 * the seat-key table the kernel itself routes from (one source, DW-78).
 * Axes read "slot: <minus> / <plus>" (each direction's alternatives
 * joined by " or "); buttons read "slot: <alternatives>". A declared slot
 * with no binding in the table THROWS naming `${gameId}:${slot}` — the
 * card must never advertise keys the kernel would not route, so this throw
 * is the generator's pre-emission refusal. The seat-key table has no aim
 * leg at all — a declared AIM slot is therefore ALWAYS an unbound slot and
 * is refused on every row, however complete the axes/buttons bindings are.
 */
export function cardControlsLines(
  gameId: string,
  controls: { axes?: readonly string[]; buttons?: readonly string[]; aim?: readonly string[] },
  keys: SeatKeyMap | undefined,
): string[] {
  const lines: string[] = [];
  const unbound: string[] = [];
  const codeList = (codes: readonly string[] | undefined): string | undefined =>
    codes !== undefined && codes.length > 0 ? codes.map(cardCodeLabel).join(" or ") : undefined;
  for (const slot of controls.axes ?? []) {
    const axis = keys?.axes[slot];
    const minus = codeList(axis?.minus);
    const plus = codeList(axis?.plus);
    if (minus === undefined || plus === undefined) {
      unbound.push(`${gameId}:${slot}`);
      continue;
    }
    lines.push(`${slot}: ${minus} / ${plus}`);
  }
  for (const slot of controls.buttons ?? []) {
    const button = codeList(keys?.buttons[slot]);
    if (button === undefined) {
      unbound.push(`${gameId}:${slot}`);
      continue;
    }
    lines.push(`${slot}: ${button}`);
  }
  // The seat-key table (SeatKeyMap) carries axes + buttons only — there is
  // no aim routing in the kernel, so EVERY declared aim slot is unbound by
  // construction and refuses the card (DW-78: no advertised aim reticle
  // the kernel cannot route).
  for (const slot of controls.aim ?? []) {
    unbound.push(`${gameId}:${slot}`);
  }
  if (unbound.length > 0) {
    throw new Error(
      `${unbound.join(", ")} — declared control slot${unbound.length > 1 ? "s" : ""} with no binding in the seat-key table: the card would advertise keys the kernel will not route (DW-78)`,
    );
  }
  return lines;
}
