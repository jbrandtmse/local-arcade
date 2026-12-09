// Story 1.3 (AC6/AC7): pins for the injected-canvas painters — every pixel
// goes onto a caller-provided surface (the injectable-source pattern of
// core/input/index.ts), so the whole paint layer is headless-testable and
// the entry's DOM append count stays one. The fake canvas records exactly
// what is painted: the Welcome Flyer must carry the verbatim control line
// and nothing else, in exactly two token colours (Paper Card + Card Ink);
// the carpet must use exactly the two carpet tokens (no third colour, no
// painted glow). Rework pass 1 (smoke: the split lines clipped at the sheet
// edges): paintFlyer word-wraps, the fake context gains measureText (a
// deterministic generous per-character estimate), the verbatim pins check
// character order + substring membership (wrap points are metric-
// dependent), and a containment pin guards the new fit contract.
// Story 3.5 adds the Instruction Card painter's own executed host: the
// card canvas CONTENT is pinned at the scene-QA tier; these pins hold the
// painter's layout laws themselves — the two cap sizes, the exact floor
// leading, and paintCard's runtime overflow throw.
// Story 3.17 (witness 12) adds the banter painter's executed host: the
// painter shipped once with NO local host — these three legs are it. The
// blank seed paints blank paper (idle sheets never letter-cast and never
// throw), EVERY authored banter line — the galaga tree embedded in the
// registry ∪ HANDOFF_TEXTS — paints at the shipped 0.66 x 0.42 m dims at
// the 0.06 m cap under the fake metric (banter-signs.ts's fit arithmetic
// is folklore until these legs run it), and a planted over-tall line plus
// a planted over-wide word die loudly NAMING the banter sheet.
import test from "node:test";
import assert from "node:assert/strict";
import {
  CARD_MARGIN_PX,
  FLYER_LEADING_MIN_RATIO,
  FLYER_MARGIN_PX,
  FLYER_PX_PER_M,
  paintBanterSign,
  paintCarpet,
  paintCard,
  paintFlyer,
  SURFACE_PX_PER_M,
  type PaintContext,
  type PaintSurface,
} from "./surfaces.ts";
import {
  CARD_BODY_CAP_M,
  CARD_HEADING_CAP_M,
  CARD_LEADING_MIN_RATIO,
  CARD_MARGIN_M,
  CARD_SHEET_HEIGHT_M,
  CARD_SHEET_WIDTH_M,
  type CardContentRecord,
} from "./cards.ts";
import { gameCardContent } from "../../generated/game-card-content.ts";
import { gameRegistry } from "../../generated/game-registry.ts";
import { WELCOME_FLYER } from "./signage.ts";
import { CARPET_BASE, CARPET_PATTERN, CARD_INK, PAPER_CARD, toCss } from "./tokens.ts";
import { HANDOFF_TEXTS } from "./handoff-scripts.ts";
import { BANTER_SIGN_CAP_HEIGHT_M, BANTER_SIGN_SHEET_HEIGHT_M, BANTER_SIGN_SHEET_WIDTH_M } from "./banter-signs.ts";

// Middle dot built by code point so every string literal stays ASCII (Rule 14;
// comments carry the project's conventional em dashes).
const DOT = String.fromCharCode(0xb7);
const SEP = ` ${DOT} `;
// Painted-line width estimate: the fake context models text as 0.92em per
// character (deterministic; generous - well above any narrow era-print or
// plain-sans face - yet fine-grained enough that a candidate line can land
// inside the wrap budget's margin window, so the margin term itself is
// observable, not just the canvas-fit term). A font string without a px
// size fails the fake loudly instead of collapsing every width to zero
// (review pass 3).
function fakeTextWidth(text: string, font: string): number {
  const m = /(\d+(?:\.\d+)?)px/.exec(font);
  if (!m) throw new Error("fake measureText: font string carries no px size");
  return text.length * 0.92 * Number(m[1]);
}

interface RecordedRect {
  x: number;
  y: number;
  w: number;
  h: number;
  style: string;
}

interface RecordedText {
  text: string;
  x: number;
  y: number;
  w: number;
  style: string;
}

interface Recording {
  rects: RecordedRect[];
  texts: RecordedText[];
  font: string | null;
  textAlign: string | null;
}

function fakeCanvas(width: number, height: number, rec: Recording): PaintSurface {
  const ctx: PaintContext = {
    fillStyle: "#000000",
    font: "",
    textAlign: "",
    // 1.4 seam: the fake models the real letterSpacing property as a stored
    // string; measureText below deliberately ignores it (widths are the
    // zero-spacing natural widths the fit law solves against).
    letterSpacing: "",
    fillRect(x, y, w, h) {
      rec.rects.push({ x, y, w, h, style: ctx.fillStyle as string });
    },
    fillText(text, x, y) {
      rec.texts.push({ text, x, y, w: ctx.measureText(text).width, style: ctx.fillStyle as string });
      rec.font = ctx.font;
      rec.textAlign = ctx.textAlign;
    },
    measureText(text) {
      return { width: fakeTextWidth(text, ctx.font) };
    },
  };
  return { width, height, getContext: (kind) => (kind === "2d" ? ctx : null) };
}

function makeRecorder(): { factory: (w: number, h: number) => PaintSurface; sizes: [number, number][]; rec: Recording } {
  const rec: Recording = { rects: [], texts: [], font: null, textAlign: null };
  const sizes: [number, number][] = [];
  const factory = (w: number, h: number): PaintSurface => {
    sizes.push([w, h]);
    return fakeCanvas(w, h, rec);
  };
  return { factory, sizes, rec };
}

test("paintFlyer puts the verbatim control line on the sheet: word-wrapped inside the signage sheet metres, nothing else printed, Paper Card + Card Ink only (AC6)", () => {
  const { factory, sizes, rec } = makeRecorder();
  const paper = toCss(PAPER_CARD);
  const ink = toCss(CARD_INK);
  paintFlyer(factory, WELCOME_FLYER.text, paper, ink, WELCOME_FLYER.capHeight, WELCOME_FLYER.width, WELCOME_FLYER.height);

  assert.equal(sizes.length, 1, "one canvas for the flyer");
  // The canvas follows the signage record's sheet metres at the unchanged
  // PX_PER_M — the mesh and the texture share one aspect (no stretch).
  assert.deepEqual(
    sizes[0],
    [Math.round(WELCOME_FLYER.width * FLYER_PX_PER_M), Math.round(WELCOME_FLYER.height * FLYER_PX_PER_M)],
    "canvas size derives from the sheet metres (rework pass 1 widening)",
  );
  // The verbatim line, character order + substring membership: every
  // painted line sits inside the authored string, and the painted
  // characters, in painted order, rebuild it minus the middot separators
  // and the spaces a wrap dropped (wrap points are font-dependent, so the
  // exact split points are not pinned here — the record's verbatim string
  // is pinned byte-for-byte in room.test.ts, AC6).
  const segments = WELCOME_FLYER.text.split(SEP);
  for (const t of rec.texts) {
    assert.ok(WELCOME_FLYER.text.includes(t.text), `painted line "${t.text}" is a substring of the verbatim text`);
  }
  // Word-boundary wrap: every token of every painted line is a whole word
  // of the verbatim string - the wrap law breaks lines at spaces, never
  // mid-word (review pass 3: substring + char order alone tolerate it).
  const words = WELCOME_FLYER.text.split(new RegExp("[\\s" + DOT + "]+", "u"));
  for (const t of rec.texts) {
    for (const w of t.text.split(" ")) {
      assert.ok(words.includes(w), `painted line "${t.text}" breaks no word of the verbatim text`);
    }
  }
  assert.equal(
    rec.texts.map((t) => t.text).join("").replace(/\s+/g, ""),
    segments.join("").replace(/\s+/g, ""),
    "painted characters are the verbatim control line in order",
  );
  assert.ok(
    rec.texts.length > segments.length,
    "the widest split lines were word-wrapped, not painted whole (rework pass 1)",
  );
  // Nothing but the control line is ever printed (no invented copy).
  for (const t of rec.texts) assert.ok(t.text !== "", "no empty painted line");
  // Exactly the two stock colours; the sheet ground is Paper Card, the
  // print is Card Ink.
  const styles = new Set([...rec.rects.map((r) => r.style), ...rec.texts.map((t) => t.style)]);
  assert.deepEqual([...styles].sort(), [ink, paper].sort());
  assert.equal(rec.rects.length, 1);
  assert.equal(rec.rects[0]!.style, paper);
  assert.deepEqual(
    [rec.rects[0]!.x, rec.rects[0]!.y, rec.rects[0]!.w, rec.rects[0]!.h],
    [0, 0, sizes[0]![0], sizes[0]![1]],
    "the paper fills the sheet",
  );
  assert.equal(rec.textAlign, "center");
  assert.ok(rec.font !== null && rec.font.includes(`${Math.round(WELCOME_FLYER.capHeight * FLYER_PX_PER_M)}px`), "cap height 0.06m -> 60px text");
});

test("rework pass 1 containment pin: every painted flyer line MEASURES inside the canvas with the margin, and the baselines stay in canvas with non-overlapping leading (AC6 legibility, Rule 19)", () => {
  const { factory, sizes, rec } = makeRecorder();
  paintFlyer(
    factory,
    WELCOME_FLYER.text,
    toCss(PAPER_CARD),
    toCss(CARD_INK),
    WELCOME_FLYER.capHeight,
    WELCOME_FLYER.width,
    WELCOME_FLYER.height,
  );
  assert.ok(rec.texts.length >= 2, "the sheet carries wrapped lines, not one clipped row");
  const [sheetW, sheetH] = sizes[0]!;
  const leadingFloor = FLYER_LEADING_MIN_RATIO * WELCOME_FLYER.capHeight * FLYER_PX_PER_M;
  let prevBaseline = 0;
  for (const t of rec.texts) {
    // The smoke bug, pinned at the source: a painted line whose measured
    // width exceeds the canvas width (minus margins) turns this red.
    assert.ok(
      t.w <= sheetW - 2 * FLYER_MARGIN_PX,
      `painted line "${t.text}" measures ${t.w}px - must fit ${sheetW}px minus 2x${FLYER_MARGIN_PX}px margin`,
    );
    // Centred on the sheet: the measured extent stays inside with margin.
    assert.ok(
      t.x - t.w / 2 >= FLYER_MARGIN_PX && t.x + t.w / 2 <= sheetW - FLYER_MARGIN_PX,
      `painted line "${t.text}" stays inside the canvas with margin`,
    );
    // Baselines: inside the canvas, top-to-bottom, never closer than the
    // legibility leading floor (the wrap-height law from the painter side).
    assert.ok(t.y > 0 && t.y < sheetH, `baseline for "${t.text}" stays inside the canvas`);
    assert.ok(
      t.y - prevBaseline >= leadingFloor,
      `leading before "${t.text}" stays at or above the ${FLYER_LEADING_MIN_RATIO}x cap floor`,
    );
    prevBaseline = t.y;
  }
});

test("rework pass 1 fit law: a word wider than the usable sheet and an over-tall wrapped layout each die loudly - smoke fails visibly, never clips silently", () => {
  const { factory } = makeRecorder();
  // Word-too-wide: a 280px sheet leaves 256px usable; "MOVE:" measures
  // 5 x 0.92 x 60 = 276px under the fake metric, so the first word trips.
  // (1.0m height keeps the leading law out of reach so this pin observes
  // ONLY the word law: without the word throw the layout would still fit.)
  assert.throws(
    () => paintFlyer(factory, WELCOME_FLYER.text, toCss(PAPER_CARD), toCss(CARD_INK), WELCOME_FLYER.capHeight, 0.28, 1.0),
    /does not fit the flyer sheet \(/,
  );
  // Leading floor: the wrapped layout needs 7 * 1.35 * capPx = 567px of
  // height; a 0.50m sheet is 500px, so the layout trips the height law.
  assert.throws(
    () => paintFlyer(factory, WELCOME_FLYER.text, toCss(PAPER_CARD), toCss(CARD_INK), WELCOME_FLYER.capHeight, WELCOME_FLYER.width, 0.5),
    /do not fit the flyer sheet height/,
  );
});

// --- Story 3.5: the Instruction Card painter's own layout host ------------

test("paintCard lays the shipped record at the two floor caps with EXACT floor leading, every row measuring inside the sheet (AC3 painter leg: the fit guard's fits side)", () => {
  const { factory, sizes, rec } = makeRecorder();
  const paper = toCss(PAPER_CARD);
  const ink = toCss(CARD_INK);
  const content = gameCardContent.find((c) => c.gameId === "moon-patrol");
  assert.ok(content, "the generated census carries the shipped moon-patrol card");
  paintCard(factory, content, paper, ink);
  assert.equal(sizes.length, 1, "one canvas for the card");
  const sheetW = CARD_SHEET_WIDTH_M * SURFACE_PX_PER_M;
  const sheetH = CARD_SHEET_HEIGHT_M * SURFACE_PX_PER_M;
  assert.deepEqual(sizes[0], [sheetW, sheetH], "the canvas follows the card sheet metres (no texture stretch)");
  // Per-row cap size, derived from the fake's deterministic 0.92em metric:
  // width / (0.92 x chars) is the px size the row was measured at. Only the
  // two floors are legal; the leading before every row is EXACTLY 1.35x
  // that row's cap \u2014 never squeezed, never padded.
  const headingCapPx = CARD_HEADING_CAP_M * SURFACE_PX_PER_M;
  const bodyCapPx = CARD_BODY_CAP_M * SURFACE_PX_PER_M;
  let prevBaseline = CARD_MARGIN_M * SURFACE_PX_PER_M;
  let sawHeadingRow = false;
  for (const t of rec.texts) {
    const px = t.w / (0.92 * t.text.length);
    if (Math.abs(px - headingCapPx) < 1e-6) sawHeadingRow = true;
    else assert.ok(Math.abs(px - bodyCapPx) < 1e-6, `row "${t.text}" paints at cap ${px}px \u2014 outside the two floors ${headingCapPx}/${bodyCapPx} (mutation: paint the heading at the body cap and this leg loses its heading row while the scene tier still sees the right strings \u2014 the painter law is ONLY pinned here, red here)`);
    assert.ok(t.w <= sheetW - 2 * CARD_MARGIN_PX, `row "${t.text}" measures ${t.w}px \u2014 must stay inside ${sheetW}px minus 2x${CARD_MARGIN_PX}px gutter`);
    assert.ok(
      Math.abs(t.y - (prevBaseline + CARD_LEADING_MIN_RATIO * px)) < 1e-6,
      `leading before "${t.text}" is not exactly ${CARD_LEADING_MIN_RATIO}x its ${px}px cap (mutation: pitch every row at the body floor and heading rows squeeze \u2014 one leading law for the paper family, lost, red here)`,
    );
    prevBaseline = t.y;
  }
  assert.ok(sawHeadingRow, "at least one row paints at the heading cap");
  assert.ok(prevBaseline < sheetH - CARD_MARGIN_M * SURFACE_PX_PER_M, "the last baseline stays inside the sheet with gutter");
  const styles = new Set([...rec.rects.map((r) => r.style), ...rec.texts.map((t) => t.style)]);
  assert.deepEqual([...styles].sort(), [ink, paper].sort(), "Paper Card ground, Card Ink print, no third colour");
});

test("paintCard's fit guard is a real runtime throw: an over-tall layout and a word past the usable width both die loudly, never clip (the runtime half of the one fit law)", () => {
  const { factory } = makeRecorder();
  const paper = toCss(PAPER_CARD);
  const ink = toCss(CARD_INK);
  // Over-tall at the floors: 10 rule lines (16 words each, 3 fake-metric
  // rows per line) + CONTROLS + 4 control rows + a long attribution far
  // exceed the ~34 body baselines the 0.60 m sheet offers at 1.35x leading.
  const fat: CardContentRecord = {
    gameId: "fat-fixture",
    kind: "instruction-card",
    heading: "FAT",
    rulesLines: Array.from({ length: 10 }, () => "word ".repeat(16).trim()),
    controlsLines: ["move: LEFT ARROW / RIGHT ARROW", "start: ENTER", "jump: X", "fire: Z"],
    attribution: "provenance ".repeat(60).trim(),
  };
  assert.throws(
    () => paintCard(factory, fat, paper, ink),
    /do not fit the card sheet/,
    "the laid-out line count exceeds the sheet at the leading floor (mutation: delete the throw in paintCard's baseline loop and the rows run silently off the canvas bottom \u2014 the generator's pre-emission proof stays, the runtime guard against a wider real font is gone, red here)",
  );
  // Word past the usable width: a single 60-char word measures 60 x 0.92 x
  // 12 = 662.4px against the 476px usable sheet \u2014 the shared wrap law
  // refuses before any baseline is laid.
  const wide: CardContentRecord = { ...fat, heading: "WIDE", rulesLines: ["x".repeat(60)], attribution: "fixture" };
  assert.throws(
    () => paintCard(factory, wide, paper, ink),
    /paintCard: word "x{60}" does not fit the card sheet \(/,
    'the wrap throw names the card noun (the flyer law stays byte-identical through the shared helper) (mutation: let wrapWords mid-word-split instead of throwing and the sheet prints a squeezed glyph column, red here)',
  );
});

test("paintCarpet uses exactly the two carpet tokens \u2014 base ground plus pattern motif rects, never a third colour (AC4/AC7)", () => {
  const { factory, sizes, rec } = makeRecorder();
  const base = toCss(CARPET_BASE);
  const pattern = toCss(CARPET_PATTERN);
  paintCarpet(factory, base, pattern);

  assert.equal(sizes.length, 1, "one canvas for the carpet");
  assert.equal(rec.texts.length, 0, "no text on the carpet");
  const styles = new Set(rec.rects.map((r) => r.style));
  assert.deepEqual([...styles].sort(), [base, pattern].sort()); // exactly two, never a third
  assert.equal(rec.rects[0]!.style, base);
  assert.deepEqual(
    [rec.rects[0]!.x, rec.rects[0]!.y, rec.rects[0]!.w, rec.rects[0]!.h],
    [0, 0, sizes[0]![0], sizes[0]![1]],
    "the base fill covers the whole canvas",
  );
  assert.ok(rec.rects.length > 1, "the motif is actually painted (pattern rects follow the ground)");
  const patternRects = rec.rects.filter((r) => r.style === pattern);
  assert.ok(patternRects.length >= 2, "the octagon rosette motif repeats across the carpet");
});

test("painters take the canvas ONLY from the injected factory (injectable-source pattern; DOM stays at one node)", () => {
  // A factory that returns nothing usable trips the loud guard instead of
  // falling back to any global canvas.
  assert.throws(() => paintCarpet(() => ({ width: 4, height: 4, getContext: () => null }), "#111111", "#222222"), /no 2d context/);
  // A factory handing back a non-surface (no getContext at all) also dies
  // with the loud guard — never with a raw TypeError two calls later.
  assert.throws(
    () => paintFlyer(
      () => ({ width: 4, height: 4 }) as unknown as PaintSurface,
      WELCOME_FLYER.text,
      "#ffffff",
      "#000000",
      WELCOME_FLYER.capHeight,
      WELCOME_FLYER.width,
      WELCOME_FLYER.height,
    ),
    /no 2d context/,
  );
});

// --- Story 3.17 (witness 12): the banter painter's executed host ------------

const BANTER_DIMS = [BANTER_SIGN_SHEET_WIDTH_M, BANTER_SIGN_SHEET_HEIGHT_M, BANTER_SIGN_CAP_HEIGHT_M] as const;

test("banter blank seed: line null (and empty) paints BLANK PAPER only — zero letters, no throw, one canvas at the sheet metres (an idle sheet is not an error; the sheet's default state must stay paintable at every stage)", () => {
  const paper = toCss(PAPER_CARD);
  const ink = toCss(CARD_INK);
  for (const blank of [null, ""]) {
    const { factory, sizes, rec } = makeRecorder();
    paintBanterSign(factory, blank, paper, ink, BANTER_DIMS[2], BANTER_DIMS[0], BANTER_DIMS[1]);
    assert.deepEqual(sizes[0], [660, 420], "canvas follows the shipped sheet metres at SURFACE_PX_PER_M (0.66 x 0.42 m)");
    assert.equal(rec.texts.length, 0, `blank seed ${JSON.stringify(blank)}: no letters at all (mutation: letter-casting the blank paints an undefined-token onto a diegetic sign, red here)`);
    assert.equal(rec.rects.length, 1);
    assert.equal(rec.rects[0]!.style, paper, "the paper ground is the only paint");
    assert.deepEqual([rec.rects[0]!.x, rec.rects[0]!.y, rec.rects[0]!.w, rec.rects[0]!.h], [0, 0, 660, 420], "the paper fills the sheet");
  }
});

test("banter fit census (witness 12): EVERY authored line the sign can voice — the galaga tree embedded in the registry ∪ HANDOFF_TEXTS — paints at the shipped dims under the fake metric: no throw, cap font 60px, characters in order, every row inside the usable width, leading at the floor (the fit arithmetic in banter-signs.ts:59-73 is proven, not folklore)", () => {
  const galaga = gameRegistry.find((e) => e.id === "galaga")!;
  const treeLines = Object.values(galaga.dialogue ?? {}).flat().map((n) => n.line);
  assert.ok(treeLines.length > 0, "the embedded galaga tree carries branches (the ∪ operand must be real text, not an empty scan)");
  assert.ok(HANDOFF_TEXTS.length > 0, "the handoff set carries text");
  const paper = toCss(PAPER_CARD);
  const ink = toCss(CARD_INK);
  const sheetW = Math.round(BANTER_SIGN_SHEET_WIDTH_M * SURFACE_PX_PER_M);
  const sheetH = Math.round(BANTER_SIGN_SHEET_HEIGHT_M * SURFACE_PX_PER_M);
  const capPx = Math.round(BANTER_SIGN_CAP_HEIGHT_M * SURFACE_PX_PER_M);
  const lines = [...treeLines, ...HANDOFF_TEXTS];
  for (const line of lines) {
    const { factory, sizes, rec } = makeRecorder();
    paintBanterSign(factory, line, paper, ink, BANTER_DIMS[2], BANTER_DIMS[0], BANTER_DIMS[1]);
    assert.deepEqual(sizes[0], [sheetW, sheetH], `"${line}" paints at the shipped dims (a planted smaller sheet would let these legs pass on nothing)`);
    assert.ok(rec.texts.length >= 1, `"${line}" paints at least one row`);
    assert.equal(
      rec.texts.map((t) => t.text).join("").replace(/\s+/g, ""),
      line.replace(/\s+/g, ""),
      `painted characters rebuild "${line}" in order (no invented or dropped words)`,
    );
    for (const t of rec.texts) {
      assert.ok(t.w <= sheetW - 2 * FLYER_MARGIN_PX, `"${line}": row "${t.text}" measures ${t.w}px inside the ${sheetW - 2 * FLYER_MARGIN_PX}px usable width`);
      assert.ok(t.y > 0 && t.y < sheetH, `"${line}": baseline for "${t.text}" stays on the sheet`);
      assert.ok(t.style === ink, `"${line}": print is Card Ink only`);
    }
    // Even centred leading; the fit law held (no throw) exactly when the
    // pitch stays at the 1.35x floor.
    assert.ok(
      rec.texts.length + 1 <= sheetH / (FLYER_LEADING_MIN_RATIO * capPx),
      `"${line}" wraps to ${rec.texts.length} rows — the ceiling the shipped height supports at the leading floor`,
    );
    assert.ok(rec.font !== null && rec.font.includes(`${capPx}px`), `"${line}": the cap row is ${capPx}px — never re-lettered per line (AD-24 floor)`);
    const styles = new Set([...rec.rects.map((r) => r.style), ...rec.texts.map((t) => t.style)]);
    assert.deepEqual([...styles].sort(), [ink, paper].sort(), `"${line}": paper ground + ink print, no third colour`);
  }
});

test("banter planted deaths (witness 12's other half): an over-tall wrapped line and a single over-wide word both die LOUDLY naming the banter sheet — the fit law rejects outsiders instead of squeezing glyphs off the mesh", () => {
  const { factory } = makeRecorder();
  const paper = toCss(PAPER_CARD);
  const ink = toCss(CARD_INK);
  // Over-tall: 40 two-letter words at the 60px cap wrap ~5 per row (fake
  // metric) — 8 rows need 9 leading pitches of >= 81px = 729px in a 420px
  // sheet. The height law trips (mutation: drop the throw and the rows
  // run silently off the mesh — the L2 painted-half poll would never see
  // it, red here).
  const tall = "ab ".repeat(40).trim();
  assert.throws(
    () => paintBanterSign(factory, tall, paper, ink, BANTER_DIMS[2], BANTER_DIMS[0], BANTER_DIMS[1]),
    /paintBanterSign: \d+ wrapped lines do not fit the banter sheet height at the 1\.35x leading floor/,
    "the planted over-tall line names the BANTER sheet (not flyer/card — the shared wrap helper must carry this painter's noun)",
  );
  // Over-wide single word: 12 chars x 0.92 x 60 = 662.4px past the 636px
  // usable width — the wrap law refuses before any baseline is laid.
  assert.throws(
    () => paintBanterSign(factory, "x".repeat(12), paper, ink, BANTER_DIMS[2], BANTER_DIMS[0], BANTER_DIMS[1]),
    /paintBanterSign: word "x{12}" does not fit the banter sheet \(/,
    "the planted word-too-wide names the banter sheet (mutation: let wrapWords mid-word-split and the sheet prints a squeezed glyph column, red here)",
  );
});
