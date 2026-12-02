// Story 3.5 (FR-9/AD-24/UX-DR2): the Instruction Card law home tested —
// the sheet geometry + typography floors pinned as literals (floors and
// budgets never move; the sheet was tuned per the spec's allowance to
// reach the >= 20% fit slack on shipped content), the one fit model the
// generator and the painter guards share, the code-label map, and the
// CONTROLS derivation's single-source law: the card's lines deep-equal a
// derivation of the SAME seat-key table the kernel routes (DW-78) — an
// unbound declared slot throws naming gameId:slot. Rule 19: each pin
// carries its mutation line in the assertion message.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  CARD_BODY_CAP_M,
  CARD_CODE_LABELS,
  CARD_CONTROLS_HEADING,
  CARD_EM_WIDTH,
  CARD_HEADING_CAP_M,
  CARD_LEADING_MIN_RATIO,
  CARD_MARGIN_M,
  CARD_RULE_LINE_MAX_CHARS,
  CARD_RULE_LINES_MAX,
  CARD_SHEET_HEIGHT_M,
  CARD_SHEET_WIDTH_M,
  cardCodeLabel,
  cardControlsLines,
  fitCardContent,
  modelWrapRows,
  usableHeightM,
  usableWidthM,
  type CardContentRecord,
} from "./cards.ts";
import { SHELL } from "./cabinets.ts";
import { gameCardContent } from "../../generated/game-card-content.ts";
import { SEAT_KEYS } from "../input/seat-keys.ts";

const REPO = path.resolve(import.meta.dirname, "..", "..");

// --- literals: the floors, budgets, and the tuned sheet --------------------

test("typography floors and print budgets are the pinned literals — the law says floors and budgets never move (UX-DR2, UX-DR7)", () => {
  assert.equal(CARD_HEADING_CAP_M, 0.02, "heading cap 0.020 m (mutation: shrink the cap to squeeze content and the legibility floor breaks — the spec's 'floors never move' dies, red here)");
  assert.equal(CARD_BODY_CAP_M, 0.012, "body cap 0.012 m (mutation: shrink and the paper family's body floor breaks, red here)");
  assert.equal(CARD_LEADING_MIN_RATIO, 1.35, "leading floor 1.35x cap — the paper family's one leading law, the flyer's floor (mutation: relax it and rows pack under the legibility floor, red here)");
  assert.equal(CARD_RULE_LINES_MAX, 10, "at most 10 rule lines — the law pinned at ci/manifest-lint.test.ts, re-pinned at the generator (mutation: raise the cap and the print budget stops being a budget, red here)");
  assert.equal(CARD_RULE_LINE_MAX_CHARS, 80, "at most 80 chars per rule line — clears the shipped 68-char longest line with slack, bounds absurd input (mutation: remove the cap and a 400-char rules line passes the budget leg — fit may still save the sheet but the budget law is gone, red here)");
  assert.equal(CARD_CONTROLS_HEADING, "CONTROLS", "the diegetic block heading is derived layout, never per-game content (mutation: translate/rename it per game and the derivation law breaks, red here)");
});

test("the sheet is the tuned literal and stands inside the cabinet's front panel — 0.26 x 0.46 could not hold the shipped card at the floors with the >= 20% slack (spec: implement may tune geometry within the floors, then re-pin)", () => {
  assert.equal(CARD_SHEET_WIDTH_M, 0.5, "sheet width 0.50 m (re-pinned from the 0.26 draft; mutation: shrink back toward 0.26 and the shipped card's slack pin below drops under 0.2 — red there)");
  assert.equal(CARD_SHEET_HEIGHT_M, 0.6, "sheet height 0.60 m (re-pinned from the 0.46 draft — same mutation as the width)");
  assert.equal(CARD_MARGIN_M, 0.012, "the paper-family gutter: 12 px at 1000 px/m, the flyer/marquee gutter");
  assert.ok(CARD_SHEET_WIDTH_M <= 0.562, "the sheet fits the 0.562 m front panel across");
  assert.ok(CARD_SHEET_HEIGHT_M <= 0.8, "the sheet fits the 0.8 m front panel tall");
  // Centred on the coin-door centerY: the sheet spans that centre +-half
  // height and must stay inside the panel's y-span (0.1 - 0.9).
  const lo = SHELL.coinDoor.centerY - CARD_SHEET_HEIGHT_M / 2;
  const hi = SHELL.coinDoor.centerY + CARD_SHEET_HEIGHT_M / 2;
  assert.ok(lo >= 0.1 && hi <= 0.9, `centred at the coin-door centerY (${SHELL.coinDoor.centerY}) the sheet spans [${lo}, ${hi}] — inside the panel's [0.1, 0.9] (mutation: move the mount centre and the card clips the panel, red here)`);
  assert.equal(usableWidthM(), CARD_SHEET_WIDTH_M - 2 * CARD_MARGIN_M, "usable width = sheet minus two gutters (formula, not a magic number)");
  assert.equal(usableHeightM(), CARD_SHEET_HEIGHT_M - 2 * CARD_MARGIN_M, "usable height = sheet minus two gutters (formula)");
});

// --- the one wrap/fit model -------------------------------------------------

test("the em-width wrap model counts rows and names the unwrappable word — the generator and painter guards share THIS model (one law, never two)", () => {
  const bodyMaxChars = Math.floor(usableWidthM() / (CARD_EM_WIDTH * CARD_BODY_CAP_M));
  assert.equal(modelWrapRows("one two three", CARD_BODY_CAP_M), 1, "a short line is one row");
  assert.equal(
    modelWrapRows("x".repeat(bodyMaxChars) + " " + "y".repeat(bodyMaxChars), CARD_BODY_CAP_M),
    2,
    "two max-fit words take two rows (mutation: change the join arithmetic (no space counted) and this stops being two — the fit model would under-count rows, red here)",
  );
  assert.equal(modelWrapRows("x".repeat(bodyMaxChars + 1), CARD_BODY_CAP_M), -1, "a single word past the usable width is the -1 overflow signal (mutation: return a row count for an unwrappable word and the generator emits a card the painter will throw on, red here)");
  // The tab/NBSP pins straddle the row boundary: under the single-space
  // split (the painter's law) a tab- or NBSP-joined pair is ONE word past
  // the width — the -1 signal — where a /\s+/ split would falsely report
  // two wrappable rows.
  assert.equal(modelWrapRows("x".repeat(bodyMaxChars) + "\t" + "y".repeat(bodyMaxChars), CARD_BODY_CAP_M), -1, "a TAB is not a legal wrap point — the model splits at single spaces, surfaces.ts wrapWords' exact law: the tabbed pair is ONE over-wide word (mutation: restore the split to /\\s+/ in modelWrapRows and this pair reports 2 rows while the painter still sees ONE measured word — the generator promises a wrap the painter throws on, red here)");
  assert.equal(modelWrapRows("x".repeat(bodyMaxChars) + "\u00A0" + "y".repeat(bodyMaxChars), CARD_BODY_CAP_M), -1, "a NO-BREAK SPACE is likewise charged as word glyphs, never a wrap point (same mutation as the tab pin, red here)");
  assert.ok(bodyMaxChars >= 70, "the model's body width clears the 68-char shipped longest line — em width 0.55 is above the fallback stack's average advance (header-labeled (inference); the lead's browser smoke is the real-font witness)");
});

test("the shipped generated card fits the sheet at the floors with >= 20% slack (spec I/O row 1)", () => {
  const rec = gameCardContent.find((c) => c.gameId === "moon-patrol");
  assert.ok(rec, "moon-patrol's generated card exists");
  assert.equal(rec.rulesLines.length, 8, "the shipped rules asset carries its 8 non-empty lines");
  const fit = fitCardContent(rec);
  assert.equal(fit.unwrappable, false, "no shipped word overruns the sheet at the floors");
  assert.equal(fit.headingRows, 1, "the heading 'MOON PATROL' is one row at the heading cap");
  assert.ok(
    fit.bodyRows >= rec.rulesLines.length + 1 + rec.controlsLines.length + 1,
    "body rows = rules + CONTROLS heading + controls lines + at least one attribution row, each at least one row (mutation: count the heading in bodyRows or drop the CONTROLS row and this composition law reddens)",
  );
  assert.ok(fit.usedHeightM <= usableHeightM(), "the composed card fits: used <= usable at the floor leading");
  assert.ok(
    fit.slack >= 0.2,
    `the fit holds >= 20% slack on shipped content (got ${(fit.slack * 100).toFixed(1)}%) — this is WHY the sheet is 0.50 x 0.60 (mutation: revert CARD_SHEET_* toward the 0.26 x 0.46 draft and this pin reddens — the draft cannot hold the shipped card at the floors)`,
  );
});

test("the fit model reddens in-model: rows past the sheet, and the unwrappable word (the generator's refusal is this same computation)", () => {
  const fat: CardContentRecord = {
    gameId: "fat",
    kind: "instruction-card",
    heading: "FAT GAME",
    // Ten rules lines of 300 chars each: the 80-char BUDGET would stop the
    // generator before this record composes — the point here is the model
    // leg ALONE: ~5 wrapped rows per line blows the sheet's row budget.
    rulesLines: Array.from({ length: CARD_RULE_LINES_MAX }, () => "word ".repeat(60).trim()),
    controlsLines: ["move: LEFT ARROW / RIGHT ARROW"],
    attribution: "fixture",
  };
  const fit = fitCardContent(fat);
  assert.ok(!fit.unwrappable && fit.usedHeightM > usableHeightM(), `a legal-under-budget card can still overflow the sheet at the floors — used ${fit.usedHeightM.toFixed(4)} > usable ${usableHeightM()} (mutation: compare used against the FULL sheet height (margins forgotten) and this overflow slips through the generator, red here)`);
  const wide: CardContentRecord = { gameId: "wide", kind: "instruction-card", heading: "W", rulesLines: ["a".repeat(200)], controlsLines: [], attribution: "fixture" };
  assert.equal(fitCardContent(wide).unwrappable, true, "a 200-char word is the unwrappable signal (mutation: word-wrap silently mid-word in the model and this stays false, red here)");
});

// --- CONTROLS: single-source law (DW-78) ------------------------------------

test("CONTROLS code labels come from the named map — arrows spelled out, Key codes bare, unknown codes verbatim (never invented)", () => {
  assert.equal(cardCodeLabel("ArrowLeft"), "LEFT ARROW", "named map entry");
  assert.equal(cardCodeLabel("Enter"), "ENTER", "named map entry");
  assert.equal(cardCodeLabel("KeyZ"), "Z", "Key-prefixed codes print their bare letter");
  assert.equal(cardCodeLabel("Numpad5"), "Numpad5", "an unmapped code prints verbatim — the card never invents a label (mutation: fall back to a made-up friendly name and the paper lies about a key that does not read that way, red here)");
  assert.equal(CARD_CODE_LABELS["ArrowLeft"], "LEFT ARROW", "the map is the named data the painter and generator share");
});

test("the shipped CONTROLS block deep-equals a derivation of the SAME seat-key table the kernel routes (DW-78 single source; the seat-controls advertised==working pin survives the move)", () => {
  const manifest = JSON.parse(readFileSync(path.join(REPO, "games", "moon-patrol", "manifest.json"), "utf8")) as {
    controls: { axes: string[]; buttons: string[] };
  };
  const keys = SEAT_KEYS["moon-patrol"];
  assert.ok(keys, "the seat-key table carries a moon-patrol row");
  const derived = cardControlsLines("moon-patrol", manifest.controls, keys);
  const rec = gameCardContent.find((c) => c.gameId === "moon-patrol");
  assert.ok(rec);
  assert.deepEqual(rec.controlsLines, derived, "the GENERATED block equals a fresh derivation of the live table — one source, generation imports it (mutation: delete the moon-patrol row from core/input/seat-keys.ts — the kernel routes nothing AND cardControlsLines throws, so BOTH the pin below and the regenerated card die; the card can never advertise keys the kernel won't route)");
  assert.deepEqual(derived, ["move: LEFT ARROW or A / RIGHT ARROW or D", "start: ENTER", "jump: X or K", "fire: Z or J"], "the shipped four lines, spelled at the floors of the I/O matrix");
});

test("a declared control slot with no seat-key row throws naming gameId:slot — the generation refusal (stronger than a keys-less line)", () => {
  const keys = SEAT_KEYS["moon-patrol"];
  assert.throws(
    () => cardControlsLines("moon-patrol", { axes: ["strafe"], buttons: [] }, keys),
    (err: unknown) => /moon-patrol:strafe/.test(String(err)),
    "an unbound AXIS slot refuses, naming gameId:slot (mutation: default missing slots to an empty code list and the card prints a bare 'strafe:' line — paper advertising nothing the kernel routes, red here)",
  );
  assert.throws(
    () => cardControlsLines("other-game", { axes: [], buttons: ["fire"] }, undefined),
    (err: unknown) => /other-game:fire/.test(String(err)),
    "a game with NO table row at all refuses every declared slot (mutation: return [] for a missing row and a fresh Game ships an empty CONTROLS block, red here)",
  );
  assert.throws(
    () => cardControlsLines("moon-patrol", { axes: [], buttons: [], aim: ["reticle"] }, SEAT_KEYS["moon-patrol"]),
    (err: unknown) => /moon-patrol:reticle/.test(String(err)),
    "a declared AIM slot refuses even with a fully-bound row: the seat-key table has no aim leg, so the card can never advertise an aim the kernel will not route (mutation: iterate only axes/buttons in cardControlsLines and aim slots pass silently — the shipped manifest's aim array would paper over a future declared reticle, red here)",
  );
});
