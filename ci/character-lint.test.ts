// Story 3.5 (AD-24/DW-21/UX-DR19/AD-8): the character lint tested — the
// shipped repo greens all three legs; the vocabulary cross-pin (the lint's
// PRINT_KINDS vs the SignKind union in core/room/signage.ts — "one law,
// never two" enforced as a byte-level pin); and per I/O-matrix fixture
// trees: undeclared family, attribution marker off-card (refused) vs the
// SAME marker inside generated card content (legal — the shipped
// attribution's posture), a planted model token in screen attract lettering,
// banned non-diegetic UI markers, an empty-inventory (anti-vacuous-green)
// refusal, missing census modules, and usage exit 2. Fixture trees are
// self-contained lettering-data modules (the lint imports them for VALUES).
// Spawn style + startup-crash retry from tools/spawn-retry.ts. Rule 19:
// mutation lines in-assertion.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnGate } from "../tools/spawn-retry.ts";
import { ATTRIBUTION_MARKER, BANNED_UI_TOKENS, PRINT_KINDS, SCREEN_ZONE_FAMILY } from "./character-lint.mjs";
import { signSurfaces } from "../core/room/signage.ts";

const TOOL = path.resolve(import.meta.dirname, "character-lint.mjs");
const REPO = path.resolve(import.meta.dirname, "..");

const fixtureRoots: string[] = [];
process.on("exit", () => {
  for (const d of fixtureRoots) rmSync(d, { recursive: true, force: true, maxRetries: 3 });
});

interface Census {
  surfaces?: string;
  placements?: string;
  cards?: string;
  // Story 3.13 family leg gate: the sheet-text law home. Absent (every
  // pre-3.13 fixture below) = the leg never fires and the verdict is
  // byte-identical to the 3.5 baseline.
  claimLaw?: string;
  // Story 3.17 family leg gate: the handoff exchange law home + the
  // banter census + the per-game dialogue asset (the embed source).
  banterLaw?: string; // core/room/handoff-scripts.ts
  banterSigns?: string; // core/room/banter-signs.ts
  dialogueAsset?: [gameId: string, json: string]; // games/<gameId>/assets/dialogue.json
}

// Build a fixture root from lettering-data source strings (default: one
// clean family-declared census for each record kind).
function censusFixture(c: Census): string {
  const root = mkdtempSync(path.join(os.tmpdir(), "character-lint-"));
  writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: "character-lint-fixture", private: true, type: "module" }));
  mkdirSync(path.join(root, "core", "room"), { recursive: true });
  mkdirSync(path.join(root, "generated"), { recursive: true });
  if (c.surfaces !== undefined) writeFileSync(path.join(root, "core", "room", "signage.ts"), c.surfaces);
  if (c.placements !== undefined) writeFileSync(path.join(root, "generated", "game-placements.ts"), c.placements);
  if (c.cards !== undefined) writeFileSync(path.join(root, "generated", "game-card-content.ts"), c.cards);
  if (c.claimLaw !== undefined) writeFileSync(path.join(root, "core", "room", "claim-check.ts"), c.claimLaw);
  if (c.banterLaw !== undefined) writeFileSync(path.join(root, "core", "room", "handoff-scripts.ts"), c.banterLaw);
  if (c.banterSigns !== undefined) writeFileSync(path.join(root, "core", "room", "banter-signs.ts"), c.banterSigns);
  if (c.dialogueAsset !== undefined) {
    mkdirSync(path.join(root, "games", c.dialogueAsset[0], "assets"), { recursive: true });
    writeFileSync(path.join(root, "games", c.dialogueAsset[0], "assets", "dialogue.json"), c.dialogueAsset[1]);
  }
  fixtureRoots.push(root);
  return root;
}

const CLEAN_SURFACES = 'export const signSurfaces = [{ id: "welcome-flyer", kind: "room-sign", text: "MOVE: W A S D" }];\n';
const CLEAN_PLACEMENTS = 'export const gamePlacements = [{ volumeId: "cabinet-B0", slotId: "B0", title: "Mini Machine", screenZones: { attract: "Mini Machine", next: "NEXT", score: [] }, gameId: "mini", busy: true, cabinetType: "stand-up" }];\n';
const CLEAN_CARDS = 'export const gameCardContent = [{ gameId: "mini", kind: "instruction-card", heading: "MINI MACHINE", rulesLines: ["Burn the loops."], controlsLines: ["move: LEFT ARROW / RIGHT ARROW", "fire: Z"], attribution: "an AI-generated showcase, honestly labeled" }];\n';

// Story 3.13 family leg fixtures: the law stub is a plain DATA module (the
// lint reads CLAIM_CHECK_TEXTS only — the real module's pose/geometry chain
// never enters the lint). The sheet text is a member of the stub law, so
// the CLEAN census greens; every planted mutation below trips exactly one
// sheet leg.
const CLEAN_CLAIM_LAW = 'export const CLAIM_CHECK_TEXTS = ["CLAIM CHECK", "SOMETHING\'S WRONG WITH THIS MACHINE"];\n';
const CLEAN_CARDS_SHEETS = CLEAN_CARDS + 'export const claimCheckSheets = [{ volumeId: "cabinet-B0", slotId: "B0", kind: "room-sign", stock: "paper-card", stockHex: 15923412, position: { x: 0.5, y: 0.9, z: 1.5 }, facing: { x: 0, z: -1 }, width: 0.1, height: 0.08, capHeight: 0.06, text: "SOMETHING\'S WRONG WITH THIS MACHINE" }];\n';

// Story 3.17 family leg fixtures: the handoff law and the banter census
// are plain DATA stubs (the real banter-signs.ts pose chain reaches
// cabinets.ts; the lint reads only the census VALUES). The dialogue
// asset is planted at the CONVENTIONAL embed path — the lint joins the
// SOURCE, the byte-identity of the embed is the generator's own leg.
const CLEAN_BANTER_LAW = 'export const HANDOFF_LINES = { out: [{ id: "o1", line: "Sitting this one out. Back soon." }], in: [{ id: "i1", line: "My turn. Watch the low lane." }] };\nexport const HANDOFF_TEXTS = [...HANDOFF_LINES.out.map((n) => n.line), ...HANDOFF_LINES.in.map((n) => n.line)];\n';
const CLEAN_BANTER_SIGNS = 'export const banterSignSurfaces = [{ volumeId: "cabinet-B0", slotId: "B0", kind: "room-sign", stock: "paper-card", stockHex: 15923412, position: { x: 0.5, y: 0.9, z: 1.5 }, facing: { x: 0, z: -1 }, width: 0.66, height: 0.42, capHeight: 0.06 }];\n';
const CLEAN_DIALOGUE = JSON.stringify({ schemaVersion: 1, tree: { gameover: [{ id: "g1", line: "Tough break. Fresh try next." }] } });

// The shipped card's own attribution contains an attribution-shaped token
// ("not model-authored") and passes because it sits inside card content —
// the fixture's CLEAN_CARDS mirrors that posture with a DIFFERENT marker so
// the allowlist pin is not vacuous.

test("the shipped repo passes all three legs: quartet families, attribution inside the card, screen-zone laws, no banned UI markers", () => {
  const res = spawnGate(TOOL, ["--root", REPO]);
  assert.equal(res.status, 0, `the shipped lettering census must green (mutation: plant an attribution marker in a marquee title in generated/game-placements.ts — or in the Welcome Flyer's text — and this leg reddens):\n${res.stderr}`);
  assert.match(res.stdout, /attribution confined to cards, screen-zone laws hold, no banned UI markers \(GREEN\)/, "the lint's own report relayed:\n" + res.stdout);
  // 3.13 additive: the shipped repo carries the sheet law, so the family
  // leg is gated ON — one stub per placed Cabinet. Story 3.9 re-anchor
  // (1 -> 2): galaga's placed Cabinet grows the census to two.
  assert.match(res.stdout, /2 placement\(s\).*\+ 2 claim-check sheet\(s\)/, "the claim-check family counts against the shipped census — one stub per placed Cabinet (mutation: hand-edit generated/game-card-content.ts to drop the claimCheckSheets array and the census-death leg fires before the join can green-pass):\n" + res.stdout);
  // Story 3.17 additive: the banter family gates on handoff-scripts.ts —
  // one subtitle sign per BUSY Cabinet, both shipped placements busy.
  assert.match(res.stdout, /\+ 2 banter sheet\(s\)/, "the 3.17 banter family counts against the shipped census (mutation: plant a \"ChatGPT\"-bearing line into games/galaga/assets/dialogue.json — the voiceable-pool marker scan reddens THIS leg before the census count even prints; plant capHeight 0.05 in core/room/banter-signs.ts and the AD-24 floor citation reddens):\n" + res.stdout);
});

test("the lint's PRINT_KINDS vocabulary IS the SignKind union in the whitelist home — one taxonomy, pinned byte-for-byte (AD-24)", () => {
  const signage = readFileSync(path.join(REPO, "core", "room", "signage.ts"), "utf8").replace(/\r\n/g, "\n");
  const line = signage.split("\n").find((l) => l.includes("export type SignKind"));
  assert.ok(line, "signage.ts declares the SignKind union on one line");
  const kinds = [...(line.matchAll(/"([a-z-]+)"/g))].map((m) => m[1]);
  assert.deepEqual(kinds, [...PRINT_KINDS], "the union members and the lint's PRINT_KINDS are the same list in the same order (mutation: add a fifth kind to the union without teaching the lint — the lint would call it an undeclared family, and this pin reddens first, naming the drift)");
  assert.equal(SCREEN_ZONE_FAMILY, "screen-zone", "the DW-21 declared family name is pinned data (extension branch: the print quartet stays AD-24's verbatim)");
  // The shipped census obeys the quartet through the type tier; at runtime:
  for (const s of signSurfaces) assert.ok(PRINT_KINDS.includes(s.kind), `authored surface ${s.id} declares quartet kind ${s.kind}`);
  // UX-DR19's list is the spec's six, pinned as named data:
  assert.deepEqual([...BANNED_UI_TOKENS], ["HUD", "crosshair", "waypoint", "minimap", "tooltip", "are you sure"], "the banned-marker vocabulary, exactly the six the spec names (mutation: soften the list and this pin reddens — UX-DR19's machine check shrinks silently)");
  assert.ok(ATTRIBUTION_MARKER.test("not model-authored") && ATTRIBUTION_MARKER.test("AI-generated") && ATTRIBUTION_MARKER.test("ChatGPT") && ATTRIBUTION_MARKER.test("language model"), "the marker family catches the shipped attribution's word AND the planted variants (mutation: narrow the pattern and the shipped card's honest label still greens while smuggled variants slip, red here)");
});

test("leg A: a text record mapping to no declared family is refused — room-text kind and card kind both (mutation: remove the quartet check and the record ships lettering the taxonomy never sanctioned)", () => {
  const undeclaredSurface = censusFixture({
    surfaces: 'export const signSurfaces = [{ id: "backwall-graffiti", kind: "graffiti", text: "FREE PIE TODAY" }];\n',
    placements: CLEAN_PLACEMENTS,
    cards: CLEAN_CARDS,
  });
  const res = spawnGate(TOOL, ["--root", undeclaredSurface]);
  assert.equal(res.status, 1);
  assert.match(res.stderr, /core\/room\/signage\.ts: backwall-graffiti: text record kind "graffiti" maps to no declared family/, "citation names source + record + kind + the family law (DW-21/AD-24):\n" + res.stderr);

  const undeclaredCard = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: CLEAN_PLACEMENTS,
    cards: 'export const gameCardContent = [{ gameId: "mini", kind: "poster", heading: "MINI", rulesLines: [], controlsLines: [], attribution: "fixture" }];\n',
  });
  const res2 = spawnGate(TOOL, ["--root", undeclaredCard]);
  assert.equal(res2.status, 1);
  assert.match(res2.stderr, /generated\/game-card-content\.ts: mini: card record kind "poster" maps to no declared family/, "the generated census is judged by the same law — nameplate stays Epic-4 vocabulary until a record claims it legitimately:\n" + res2.stderr);
});

test("leg A cross-join (AD-10): the placement census and the card census must name the same gameIds — an orphan on either side is refused", () => {
  const cardless = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: CLEAN_PLACEMENTS,
    cards: 'export const gameCardContent = [{ gameId: "other", kind: "instruction-card", heading: "OTHER", rulesLines: ["x"], controlsLines: [], attribution: "fixture" }];\n',
  });
  const res = spawnGate(TOOL, ["--root", cardless]);
  assert.equal(res.status, 1, "a seated placement with no card record is refused (mutation: delete the placement<->card cross-join and this census greens at L0 — the scene then throws in cardContentFor only at scene build, i.e. the loud death moves to runtime, red here)");
  assert.match(res.stderr, /game-placements\.ts: mini: placement has no instruction-card record/, "the citation names the placement's gameId and points at the generator that seats it:\n" + res.stderr);
  const orphanCard = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: "export const gamePlacements = [];\n",
    cards: CLEAN_CARDS,
  });
  const res2 = spawnGate(TOOL, ["--root", orphanCard]);
  assert.equal(res2.status, 1);
  assert.match(res2.stderr, /game-card-content\.ts: mini: card record has no placement/, "the same drift seen from the paper side: a card with no cabinet under its gameId (mutation: check only placements->cards and this leg greens, red here):\n" + res2.stderr);
});

// Story 3.13 family leg (gate ruling 8): the claim-check sheet census is
// judged ONLY when the root carries core/room/claim-check.ts — every
// fixture above predates the gate and stays byte-identical. The legs: the
// one-to-one volumeId join both directions (AD-25), kind/stock shape,
// MEMBERSHIP in the authored CLAIM_CHECK_TEXTS (AC2(iii) at L0), the
// sheet-is-not-card-content marker posture, UX-DR19, and the mandatory-
// census death when the law is present but the export is not (the join
// alone would green-pass on emptiness — it dies at the census instead).
test("3.13 claim-check family leg: one-to-one placement join, room-sign/paper-card shape, CLAIM_CHECK_TEXTS membership, markers and banned tokens refused on the sheet", () => {
  const clean = censusFixture({ surfaces: CLEAN_SURFACES, placements: CLEAN_PLACEMENTS, cards: CLEAN_CARDS_SHEETS, claimLaw: CLEAN_CLAIM_LAW });
  const res = spawnGate(TOOL, ["--root", clean]);
  assert.equal(res.status, 0, `a one-to-one claim-check census must green (mutation: delete the sheet record from the cards module — the placement-join fixture below reddens, and THIS fixture's green is what makes that red mean something):\n${res.stderr}`);
  assert.match(res.stdout, /\+ 1 claim-check sheet\(s\)/, "the family counts in the report ONLY with the gate open (roots without the law keep the pre-3.13 report bytes — mutation: ungated the leg and every fixture above grows this line, red on their pins):\n" + res.stdout);

  const nonAuthored = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: CLEAN_PLACEMENTS,
    cards: CLEAN_CARDS + 'export const claimCheckSheets = [{ volumeId: "cabinet-B0", slotId: "B0", kind: "room-sign", stock: "paper-card", stockHex: 15923412, position: { x: 0.5, y: 0.9, z: 1.5 }, facing: { x: 0, z: -1 }, width: 0.1, height: 0.08, capHeight: 0.06, text: "ASK THE CLERK" }];\n',
    claimLaw: CLEAN_CLAIM_LAW,
  });
  const res2 = spawnGate(TOOL, ["--root", nonAuthored]);
  assert.equal(res2.status, 1);
  assert.match(res2.stderr, /cabinet-B0 claim-check sheet: sheet text "ASK THE CLERK" is NOT a member of the authored CLAIM_CHECK_TEXTS set/, "membership, not taste — any non-authored string on the sheet is refused (AC2(iii); mutation: replace the membership check with a non-empty-string check and this census greens, red here):\n" + res2.stderr);

  const badKind = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: CLEAN_PLACEMENTS,
    cards: CLEAN_CARDS + 'export const claimCheckSheets = [{ volumeId: "cabinet-B0", slotId: "B0", kind: "marquee", stock: "paper-card", stockHex: 15923412, position: { x: 0.5, y: 0.9, z: 1.5 }, facing: { x: 0, z: -1 }, width: 0.1, height: 0.08, capHeight: 0.06, text: "SOMETHING\'S WRONG WITH THIS MACHINE" }];\n',
    claimLaw: CLEAN_CLAIM_LAW,
  });
  const res3 = spawnGate(TOOL, ["--root", badKind]);
  assert.equal(res3.status, 1);
  assert.match(res3.stderr, /cabinet-B0 claim-check sheet: sheet record kind "marquee" maps to no declared family/, "the stub is the room-sign kind — 3.13 added no fifth family to the quartet (mutation: accept any quartet kind and the stub claims to be a marquee, red here):\n" + res3.stderr);
  const badStock = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: CLEAN_PLACEMENTS,
    cards: CLEAN_CARDS + 'export const claimCheckSheets = [{ volumeId: "cabinet-B0", slotId: "B0", kind: "room-sign", stock: "cardboard", stockHex: 15923412, position: { x: 0.5, y: 0.9, z: 1.5 }, facing: { x: 0, z: -1 }, width: 0.1, height: 0.08, capHeight: 0.06, text: "SOMETHING\'S WRONG WITH THIS MACHINE" }];\n',
    claimLaw: CLEAN_CLAIM_LAW,
  });
  const res4 = spawnGate(TOOL, ["--root", badStock]);
  assert.equal(res4.status, 1);
  assert.match(res4.stderr, /sheet stock "cardboard" is not "paper-card"/, "the claim check is paper (UX-DR11):\n" + res4.stderr);

  const sheetless = censusFixture({ surfaces: CLEAN_SURFACES, placements: CLEAN_PLACEMENTS, cards: CLEAN_CARDS + "export const claimCheckSheets = [];\n", claimLaw: CLEAN_CLAIM_LAW });
  const res5 = spawnGate(TOOL, ["--root", sheetless]);
  assert.equal(res5.status, 1, "every placed Cabinet carries a stub — the fixture rides placements (AD-25)");
  assert.match(res5.stderr, /game-placements\.ts: cabinet-B0: placement has no claim-check sheet/, "citation names the placement and points at the generator (mutation: drop the placement->sheet direction and a card law that forgets a cabinet greens, red here):\n" + res5.stderr);
  const orphanSheet = censusFixture({ surfaces: CLEAN_SURFACES, placements: "export const gamePlacements = [];\n", cards: CLEAN_CARDS_SHEETS, claimLaw: CLEAN_CLAIM_LAW });
  const res6 = spawnGate(TOOL, ["--root", orphanSheet]);
  assert.equal(res6.status, 1);
  assert.match(res6.stderr, /cabinet-B0 claim-check sheet: sheet record has no placement/, "the same drift from the paper side (mutation: check only placements->sheets and an orphan stub greens, red here):\n" + res6.stderr);

  // 3.13 CR (F1): the AC1-witness law is EXACTLY ONE record per placement —
  // the set-based join cannot see a duplicate (the second stub shares the
  // first's volumeId and passes both directions), so the family leg counts.
  // Plant (CR-observed before the fix): two stubs for cabinet-B0 greened
  // the whole gate — the duplicate law was narrated, not enforced.
  const dupSheet = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: CLEAN_PLACEMENTS,
    cards: CLEAN_CARDS + 'export const claimCheckSheets = [{ volumeId: "cabinet-B0", slotId: "B0", kind: "room-sign", stock: "paper-card", stockHex: 15923412, position: { x: 0.5, y: 0.9, z: 1.5 }, facing: { x: 0, z: -1 }, width: 0.1, height: 0.08, capHeight: 0.06, text: "SOMETHING\'S WRONG WITH THIS MACHINE" }, { volumeId: "cabinet-B0", slotId: "B0", kind: "room-sign", stock: "paper-card", stockHex: 15923412, position: { x: 0.5, y: 0.9, z: 1.5 }, facing: { x: 0, z: -1 }, width: 0.1, height: 0.08, capHeight: 0.06, text: "SOMETHING\'S WRONG WITH THIS MACHINE" }];\n',
    claimLaw: CLEAN_CLAIM_LAW,
  });
  const resDup = spawnGate(TOOL, ["--root", dupSheet]);
  assert.equal(resDup.status, 1, "EXACTLY one claim-check record per placement (AC1 witness v / gate ruling 8) — a second stub for the same volumeId passes the set-based join and must die at a count");
  assert.match(resDup.stderr, /cabinet-B0 claim-check sheet: 2 claim-check sheets for one placement — exactly ONE/, "the count leg names the duplicate (mutation: keep only the set-based join and a hand-duplicated stub greens, red here):\n" + resDup.stderr);

  const noCensus = censusFixture({ surfaces: CLEAN_SURFACES, placements: CLEAN_PLACEMENTS, cards: CLEAN_CARDS, claimLaw: CLEAN_CLAIM_LAW });
  const res7 = spawnGate(TOOL, ["--root", noCensus]);
  assert.equal(res7.status, 1, "with the law present the census is MANDATORY — a hand-stripped export must not green-pass as an empty family");
  assert.match(res7.stderr, /game-card-content\.ts: exports no claimCheckSheets list/, "the census module must carry the family (mutation: default claimSheets to [] when the export is absent and the join above only fires per-placement — with zero placements the whole family vanishes silently, red here):\n" + res7.stderr);

  const markerSheet = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: CLEAN_PLACEMENTS,
    cards: CLEAN_CARDS + 'export const claimCheckSheets = [{ volumeId: "cabinet-B0", slotId: "B0", kind: "room-sign", stock: "paper-card", stockHex: 15923412, position: { x: 0.5, y: 0.9, z: 1.5 }, facing: { x: 0, z: -1 }, width: 0.1, height: 0.08, capHeight: 0.06, text: "a ChatGPT corner note" }];\n',
    claimLaw: 'export const CLAIM_CHECK_TEXTS = ["SOMETHING\'S WRONG WITH THIS MACHINE", "a ChatGPT corner note"];\n',
  });
  const res8 = spawnGate(TOOL, ["--root", markerSheet]);
  assert.equal(res8.status, 1, "the sheet is NOT card content — the marker ban applies in full (the membership leg greens here, so ONLY the marker leg answers)");
  assert.match(res8.stderr, /cabinet-B0 claim-check sheet: attribution marker "ChatGPT" outside instruction-card content/, "AD-24's allowlist is card bodies only — a stub on the Cabinet never announces machine authorship (mutation: scan sheets with insideCard=true and this citation vanishes, red here):\n" + res8.stderr);
  const bannedSheet = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: CLEAN_PLACEMENTS,
    cards: CLEAN_CARDS + 'export const claimCheckSheets = [{ volumeId: "cabinet-B0", slotId: "B0", kind: "room-sign", stock: "paper-card", stockHex: 15923412, position: { x: 0.5, y: 0.9, z: 1.5 }, facing: { x: 0, z: -1 }, width: 0.1, height: 0.08, capHeight: 0.06, text: "Mind the HUD sticker" }];\n',
    claimLaw: 'export const CLAIM_CHECK_TEXTS = ["SOMETHING\'S WRONG WITH THIS MACHINE", "Mind the HUD sticker"];\n',
  });
  const res9 = spawnGate(TOOL, ["--root", bannedSheet]);
  assert.equal(res9.status, 1);
  assert.match(res9.stderr, /cabinet-B0 claim-check sheet: prints the banned non-diegetic UI marker "HUD"/, "UX-DR19 binds the sheet too (mutation: drop the claimSheets loop from leg C and this census greens at L0, red here):\n" + res9.stderr);
});

// Story 3.17 family leg: the banter sign census (kind/stock/cap floor),
// its one-per-BUSY-placement join both directions + duplicate count, the
// mandatory-census death, and the VOICEABLE POOL (embedded dialogue trees
// at the conventional asset path ∪ the handoff exchange) riding the
// Leg B marker ban and the Leg C UX-DR19 ban — the membership loop NAMES
// offenders instead of skipping them. Gated on core/room/handoff-
// scripts.ts: every fixture above predates the gate, and the gate-OFF
// posture (no "banter sheet" in the report) is pinned below.
test("3.17 banter family leg: room-sign/paper-card/cap-floor shape, one-per-busy join both ways + count, census death, voiceable pool scanned for markers and banned tokens, non-array branch RED-named", () => {
  const clean = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: CLEAN_PLACEMENTS,
    cards: CLEAN_CARDS,
    banterLaw: CLEAN_BANTER_LAW,
    banterSigns: CLEAN_BANTER_SIGNS,
    dialogueAsset: ["mini", CLEAN_DIALOGUE],
  });
  const res = spawnGate(TOOL, ["--root", clean]);
  assert.equal(res.status, 0, `a one-per-busy banter census with a clean voiceable pool must green (mutation: delete the sheet from the census — the busy-join fixture below reddens, and THIS green makes that red mean something):\n${res.stderr}`);
  assert.match(res.stdout, /\+ 1 banter sheet\(s\)/, "the family counts ONLY with the gate open");
  // The gate-OFF posture: a lawless root keeps its pre-3.17 report bytes.
  const noLaw = censusFixture({ surfaces: CLEAN_SURFACES, placements: CLEAN_PLACEMENTS, cards: CLEAN_CARDS, banterSigns: CLEAN_BANTER_SIGNS, dialogueAsset: ["mini", CLEAN_DIALOGUE] });
  const resNoLaw = spawnGate(TOOL, ["--root", noLaw]);
  assert.equal(resNoLaw.status, 0);
  assert.ok(!resNoLaw.stdout.includes("banter sheet"), "no core/room/handoff-scripts.ts = the banter leg never fires — the pre-3.17 verdicts stay byte-identical (mutation: ungated the leg and every older fixture's report grows, red on their pins):\n" + resNoLaw.stdout);

  const shapeBad = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: CLEAN_PLACEMENTS,
    cards: CLEAN_CARDS,
    banterLaw: CLEAN_BANTER_LAW,
    banterSigns: 'export const banterSignSurfaces = [{ volumeId: "cabinet-B0", slotId: "B0", kind: "marquee", stock: "cardboard", stockHex: 15923412, position: { x: 0.5, y: 0.9, z: 1.5 }, facing: { x: 0, z: -1 }, width: 0.66, height: 0.42, capHeight: 0.05 }];\n',
  });
  const resShape = spawnGate(TOOL, ["--root", shapeBad]);
  assert.equal(resShape.status, 1);
  assert.match(resShape.stderr, /cabinet-B0 banter sheet: sheet record kind "marquee" maps to no declared family/, "the sign is the quartet's room-sign kind (mutation: accept any kind and the subtitle sign claims to be a marquee, red here):\n" + resShape.stderr);
  assert.match(resShape.stderr, /sheet stock "cardboard" is not "paper-card"/, "the sign is paper (UX-DR11):\n" + resShape.stderr);
  assert.match(resShape.stderr, /cap 0\.05 sits under the 0\.06 m room-sign floor/, "AD-24's typography floor is a machine check, not a comment (mutation: drop the cap check and a 30 mm cap letters the sign into illegibility, red here):\n" + resShape.stderr);

  const sheetless = censusFixture({ surfaces: CLEAN_SURFACES, placements: CLEAN_PLACEMENTS, cards: CLEAN_CARDS, banterLaw: CLEAN_BANTER_LAW, banterSigns: "export const banterSignSurfaces = [];\n" });
  const resMissing = spawnGate(TOOL, ["--root", sheetless]);
  assert.equal(resMissing.status, 1, "every BUSY placement carries a subtitle sign");
  assert.match(resMissing.stderr, /game-placements\.ts: cabinet-B0: busy placement has no banter sheet/, "the join names the placement (mutation: drop the placements->sheets direction and a Cabinet that speaks but prints nothing greens, red here):\n" + resMissing.stderr);
  const orphan = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: 'export const gamePlacements = [{ volumeId: "cabinet-B0", slotId: "B0", title: "Mini Machine", screenZones: { attract: "Mini Machine", next: "NEXT", score: [] }, gameId: "mini", busy: false, cabinetType: "stand-up" }];\n',
    cards: CLEAN_CARDS,
    banterLaw: CLEAN_BANTER_LAW,
    banterSigns: CLEAN_BANTER_SIGNS,
  });
  const resOrphan = spawnGate(TOOL, ["--root", orphan]);
  assert.equal(resOrphan.status, 1);
  assert.match(resOrphan.stderr, /cabinet-B0 banter sheet: sheet record has no busy placement/, "an idle Cabinet carries no sign (the census is filter(busy); mutation: join against ALL placements and the idle Cabinet's phantom sheet greens, red here):\n" + resOrphan.stderr);
  const dup = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: CLEAN_PLACEMENTS,
    cards: CLEAN_CARDS,
    banterLaw: CLEAN_BANTER_LAW,
    banterSigns: 'export const banterSignSurfaces = [{ volumeId: "cabinet-B0", slotId: "B0", kind: "room-sign", stock: "paper-card", stockHex: 15923412, position: { x: 0.5, y: 0.9, z: 1.5 }, facing: { x: 0, z: -1 }, width: 0.66, height: 0.42, capHeight: 0.06 }, { volumeId: "cabinet-B0", slotId: "B0", kind: "room-sign", stock: "paper-card", stockHex: 15923412, position: { x: 0.5, y: 0.9, z: 1.5 }, facing: { x: 0, z: -1 }, width: 0.66, height: 0.42, capHeight: 0.06 }];\n',
  });
  const resDup = spawnGate(TOOL, ["--root", dup]);
  assert.equal(resDup.status, 1, "EXACTLY one banter sheet per busy placement — the duplicate passes the set-join and must die at the count");
  assert.match(resDup.stderr, /cabinet-B0 banter sheet: 2 banter sheets for one placement — exactly ONE/, "the count leg mirrors the claim-check duplicate law (mutation: keep only the set-based join and a hand-duplicated sign greens, red here):\n" + resDup.stderr);

  const noCensus = censusFixture({ surfaces: CLEAN_SURFACES, placements: CLEAN_PLACEMENTS, cards: CLEAN_CARDS, banterLaw: CLEAN_BANTER_LAW, banterSigns: "export const someOtherThing = 1;\n" });
  const resDeath = spawnGate(TOOL, ["--root", noCensus]);
  assert.equal(resDeath.status, 1, "with the law present the census is MANDATORY — a stripped export must not green-pass as an empty family");
  assert.match(resDeath.stderr, /banter-signs\.ts: exports no banterSignSurfaces list/, "the census module must carry the family (mutation: default banterSheets to [] when the export is absent and the joins fire per-placement — with zero placements the family vanishes silently, red here):\n" + resDeath.stderr);
  const emptyLaw = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: CLEAN_PLACEMENTS,
    cards: CLEAN_CARDS,
    banterLaw: 'export const HANDOFF_LINES = { out: [], in: [{ id: "i1", line: "My turn." }] };\nexport const HANDOFF_TEXTS = ["My turn."];\n',
    banterSigns: CLEAN_BANTER_SIGNS,
  });
  const resEmpty = spawnGate(TOOL, ["--root", emptyLaw]);
  assert.equal(resEmpty.status, 1, "an EMPTY handoff branch set makes the stage's rotation vacuous — the sign would silently voice nothing (KEEP-16 at the lint tier)");
  assert.match(resEmpty.stderr, /HANDOFF_LINES\.out and \.in must be NON-EMPTY arrays/);

  // The voiceable pool: an authored tree line that trips UX-DR19 and an
  // authored handoff line that betrays machine authorship are both RED —
  // banter paper is room lettering, never card content.
  const bannedTreeLine = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: CLEAN_PLACEMENTS,
    cards: CLEAN_CARDS,
    banterLaw: CLEAN_BANTER_LAW,
    banterSigns: CLEAN_BANTER_SIGNS,
    dialogueAsset: ["mini", JSON.stringify({ schemaVersion: 1, tree: { gameover: [{ id: "g1", line: "Watch the HUD glow." }] } })],
  });
  const resPool = spawnGate(TOOL, ["--root", bannedTreeLine]);
  assert.equal(resPool.status, 1);
  assert.match(resPool.stderr, /games\/mini\/assets\/dialogue\.json: mini dialogue "gameover"\[0\]: prints the banned non-diegetic UI marker "HUD"/, "the embedded tree rides the banned-token scan from the ASSET source (mutation: scan only the handoff lines and a planted dialogue asset ships UI chrome on the diegetic sign, red here):\n" + resPool.stderr);
  const markerHandoff = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: CLEAN_PLACEMENTS,
    cards: CLEAN_CARDS,
    banterLaw: 'export const HANDOFF_LINES = { out: [{ id: "o1", line: "a ChatGPT wrote this line" }], in: [{ id: "i1", line: "My turn. Watch the low lane." }] };\nexport const HANDOFF_TEXTS = ["a ChatGPT wrote this line", "My turn. Watch the low lane."];\n',
    banterSigns: CLEAN_BANTER_SIGNS,
  });
  const resHandoff = spawnGate(TOOL, ["--root", markerHandoff]);
  assert.equal(resHandoff.status, 1);
  assert.match(resHandoff.stderr, /core\/room\/handoff-scripts\.ts: handoff-out\[0\]: attribution marker "ChatGPT" outside instruction-card content/, "the exchange is room paper — AD-24's card allowlist never covers it (mutation: skip the handoff lines in leg B and the room itself announces machine authorship, red here):\n" + resHandoff.stderr);

  // Membership loop NAMES offenders: a non-array branch must redden with
  // the game + event citation, never green as a silently-quiet branch.
  const brokenBranch = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: CLEAN_PLACEMENTS,
    cards: CLEAN_CARDS,
    banterLaw: CLEAN_BANTER_LAW,
    banterSigns: CLEAN_BANTER_SIGNS,
    dialogueAsset: ["mini", JSON.stringify({ schemaVersion: 1, tree: { gameover: "oops — a string, not a branch" } })],
  });
  const resBroken = spawnGate(TOOL, ["--root", brokenBranch]);
  assert.equal(resBroken.status, 1, "a typo'd branch reddens — the membership loop names offenders (mutation: write `Array.isArray(branch) ? branch : []` and the typo'd branch voices NOTHING with a GREEN build, the sign goes quiet silently, red here)");
  assert.match(resBroken.stderr, /mini dialogue branch "gameover": is not a non-empty array/, "the citation names the game AND the event slot:\n" + resBroken.stderr);
  const absentAsset = censusFixture({ surfaces: CLEAN_SURFACES, placements: CLEAN_PLACEMENTS, cards: CLEAN_CARDS, banterLaw: CLEAN_BANTER_LAW, banterSigns: CLEAN_BANTER_SIGNS });
  const resAbsent = spawnGate(TOOL, ["--root", absentAsset]);
  assert.equal(resAbsent.status, 0, "an absent dialogue asset = the game voices nothing from a tree (the shipped moon-patrol posture); the handoff exchange still voices");
});

test("leg B: an attribution marker OFF-card reddens, the SAME marker inside generated card content stays legal (the shipped attribution's posture)", () => {
  // Off-card: the marquee announces machine authorship. attract mirrors the
  // title so ONLY the marker leg answers (isolation of the refusal).
  const offCard = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: 'export const gamePlacements = [{ volumeId: "cabinet-B0", slotId: "B0", title: "AI-GENERATED RUN", screenZones: { attract: "AI-GENERATED RUN", next: "NEXT", score: [] }, gameId: "mini", busy: true, cabinetType: "stand-up" }];\n',
    cards: CLEAN_CARDS,
  });
  const res = spawnGate(TOOL, ["--root", offCard]);
  assert.equal(res.status, 1, "the same words legal inside the card are refused on the marquee — placement, not vocabulary, carries the law");
  assert.match(res.stderr, /marquee title: attribution marker "AI-GENERATED" outside instruction-card content/, "citation names the lettering source AND the marker (mutation: delete the card allowlist from ci/character-lint.mjs and CLEAN_CARDS below reddens with the same citation — the honest attribution on paper becomes a violation, red here):\n" + res.stderr);
  const roomText = censusFixture({
    surfaces: 'export const signSurfaces = [{ id: "welcome-flyer", kind: "room-sign", text: "MOVE: W A S D — a ChatGPT showcase" }];\n',
    placements: CLEAN_PLACEMENTS,
    cards: CLEAN_CARDS,
  });
  const res2 = spawnGate(TOOL, ["--root", roomText]);
  assert.equal(res2.status, 1);
  assert.match(res2.stderr, /core\/room\/signage\.ts: welcome-flyer: attribution marker "ChatGPT"/, "authored room-text is scanned too — the marker family catches the model-name tokens verbatim:\n" + res2.stderr);
  // In-card: the marker-bearing CLEAN_CARDS census greens the whole lint
  // (this is the allowlist's other half — never vacuously green alone:
  // the off-card legs above prove the pattern bites).
  const insideCard = censusFixture({ surfaces: CLEAN_SURFACES, placements: CLEAN_PLACEMENTS, cards: CLEAN_CARDS });
  const ok = spawnGate(TOOL, ["--root", insideCard]);
  assert.equal(ok.status, 0, `marker inside card content must stay legal (the shipped attribution ends "not model-authored" for exactly this reason):\n${ok.stderr}`);
});

test("leg C: the screen-zone family's own laws — attract must be the placement title's words, next must be NEXT; a planted model token in attract lettering reddens (DW-21)", () => {
  const zoneLaw = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: 'export const gamePlacements = [{ volumeId: "cabinet-B0", slotId: "B0", title: "Mini Machine", screenZones: { attract: "NOW SHOWING", next: "UP NEXT", score: [] }, gameId: "mini", busy: true, cabinetType: "stand-up" }];\n',
    cards: CLEAN_CARDS,
  });
  const res = spawnGate(TOOL, ["--root", zoneLaw]);
  assert.equal(res.status, 1);
  assert.match(res.stderr, /cabinet-B0 screen zone attract: screen-zone law broken/, "attract citation names the zone (mutation: accept any attract string and the DW-21 family has no laws at all — red here):\n" + res.stderr);
  assert.match(res.stderr, /screen zone next: screen-zone law broken/, "next citation too (mutation: let next vary and the announce glyph's law loses its machine check, red here)");
  const plantedToken = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: 'export const gamePlacements = [{ volumeId: "cabinet-B0", slotId: "B0", title: "Claude Engine", screenZones: { attract: "Claude Engine", next: "NEXT", score: [] }, gameId: "mini", busy: true, cabinetType: "stand-up" }];\n',
    cards: CLEAN_CARDS,
  });
  const res2 = spawnGate(TOOL, ["--root", plantedToken]);
  assert.equal(res2.status, 1, "a model token planted in attract lettering is refused (matrix row 7)");
  assert.match(res2.stderr, /screen zone attract: attribution marker "Claude"/, "the marker leg judges the screen-zone family like the print kinds — the family is not an allowlist (mutation: skip zones in leg B and this citation vanishes while the zone laws still green — red here):\n" + res2.stderr);
});

test("leg C: UX-DR19 — a banned non-diegetic UI marker in ANY room lettering reddens, card paper included", () => {
  const bannedScreen = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: 'export const gamePlacements = [{ volumeId: "cabinet-B0", slotId: "B0", title: "HUD", screenZones: { attract: "HUD", next: "NEXT", score: [] }, gameId: "mini", busy: true, cabinetType: "stand-up" }];\n',
    cards: CLEAN_CARDS,
  });
  const res = spawnGate(TOOL, ["--root", bannedScreen]);
  assert.equal(res.status, 1);
  assert.match(res.stderr, /marquee title: prints the banned non-diegetic UI marker "HUD"/, "citation names the source + the banned token (UX-DR19) (mutation: match case-sensitively and 'hud' in lettering slips past — the match here is /i with word boundaries, red on mutation):\n" + res.stderr);
  const bannedCard = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: CLEAN_PLACEMENTS,
    cards: 'export const gameCardContent = [{ gameId: "mini", kind: "instruction-card", heading: "MINI", rulesLines: ["Watch the minimap for coins."], controlsLines: [], attribution: "fixture" }];\n',
  });
  const res2 = spawnGate(TOOL, ["--root", bannedCard]);
  assert.equal(res2.status, 1, "card content is room paper too — the marker ban is not print-kind-only");
  assert.match(res2.stderr, /game-card-content\.ts: mini rule line 1: prints the banned non-diegetic UI marker "minimap"/, "the rules line rides the card into the room, so the ban rides it:\n" + res2.stderr);
});

test("legs B/C judge the SCORE rows by index — the score: [] fixtures elsewhere make the score sub-loops vacuous, these plant one (DW-21 family, UX-DR19)", () => {
  const markerScore = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: 'export const gamePlacements = [{ volumeId: "cabinet-B0", slotId: "B0", title: "Mini Machine", screenZones: { attract: "Mini Machine", next: "NEXT", score: ["a ChatGPT highlight"] }, gameId: "mini", busy: true, cabinetType: "stand-up" }];\n',
    cards: CLEAN_CARDS,
  });
  const res = spawnGate(TOOL, ["--root", markerScore]);
  assert.equal(res.status, 1);
  assert.match(res.stderr, /screen zone score\[0\]: attribution marker "ChatGPT" outside instruction-card content/, "the score-row marker scan bites — every other fixture carries score: [], so deleting the score sub-loop in leg B leaves this census green (mutation: drop the score loop from leg B and this citation vanishes, red here):\n" + res.stderr);
  const bannedScore = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: 'export const gamePlacements = [{ volumeId: "cabinet-B0", slotId: "B0", title: "Mini Machine", screenZones: { attract: "Mini Machine", next: "NEXT", score: ["Watch the HUD"] }, gameId: "mini", busy: true, cabinetType: "stand-up" }];\n',
    cards: CLEAN_CARDS,
  });
  const res2 = spawnGate(TOOL, ["--root", bannedScore]);
  assert.equal(res2.status, 1);
  assert.match(res2.stderr, /screen zone score\[0\]: prints the banned non-diegetic UI marker "HUD"/, "UX-DR19 binds the whole screen-zone family, score rows included (mutation: scan only attract/next in leg C and this census greens at L0, red here):\n" + res2.stderr);
});

test("leg C's banned scan covers the lettering sites the first fixture missed — room-text, card heading, CONTROLS lines, attribution (UX-DR19: the ban is per lettering site, not per kind)", () => {
  const bannedRoom = censusFixture({
    surfaces: 'export const signSurfaces = [{ id: "welcome-flyer", kind: "room-sign", text: "MOVE: W A S D — press tooltip to continue" }];\n',
    placements: CLEAN_PLACEMENTS,
    cards: CLEAN_CARDS,
  });
  const res = spawnGate(TOOL, ["--root", bannedRoom]);
  assert.equal(res.status, 1);
  assert.match(res.stderr, /core\/room\/signage\.ts: welcome-flyer: prints the banned non-diegetic UI marker "tooltip"/, "authored room-text rides the banned scan (leg B scans markers only — dropping the roomSurfaces loop from leg C greens this census, red here):\n" + res.stderr);
  const bannedCard = censusFixture({
    surfaces: CLEAN_SURFACES,
    placements: CLEAN_PLACEMENTS,
    cards: 'export const gameCardContent = [{ gameId: "mini", kind: "instruction-card", heading: "MINI WAYPOINT", rulesLines: ["Burn the loops."], controlsLines: ["fire: crosshair"], attribution: "a minimap of provenance" }];\n',
  });
  const res2 = spawnGate(TOOL, ["--root", bannedCard]);
  assert.equal(res2.status, 1);
  assert.match(res2.stderr, /mini heading: prints the banned non-diegetic UI marker "waypoint"/, "the heading site (mutation: scan only rulesLines in the card loop and the heading slips, red here):\n" + res2.stderr);
  assert.match(res2.stderr, /mini control line 1: prints the banned non-diegetic UI marker "crosshair"/, "the CONTROLS site (mutation: drop the controlsLines loop and paper prints a reticle instruction, red here):\n" + res2.stderr);
  assert.match(res2.stderr, /mini attribution: prints the banned non-diegetic UI marker "minimap"/, "the attribution site (mutation: drop the attribution scan and the card's one honest line smuggles a UI token, red here):\n" + res2.stderr);
});

test("leg A placement shape errors keep their citations when the EMPTY-inventory exit fires — the anti-vacuous verdict must say WHY it is empty", () => {
  const malformed = censusFixture({
    surfaces: "export const signSurfaces = [];\n",
    placements: 'export const gamePlacements = [{ volumeId: "cabinet-B0", slotId: "B0", gameId: "mini", busy: true, cabinetType: "stand-up" }];\n',
    cards: "export const gameCardContent = [];\n",
  });
  const res = spawnGate(TOOL, ["--root", malformed]);
  assert.equal(res.status, 1);
  assert.match(res.stderr, /cabinet-B0: placement carries no title string/, "the marquee-shape citation prints even though the census is EMPTY (mutation: delete the error-print loop from the inventory === 0 branch and only the EMPTY line survives — the shape violation is discarded, red here)");
  assert.match(res.stderr, /cabinet-B0: placement carries no screenZones record/, "the screen-zone-shape citation too (mutation: drop the screenZones shape check and the malformed placement greens Leg A entirely, red here)");
  assert.match(res.stderr, /EMPTY lettering inventory/, "and the emptiness verdict itself still fires (anti-vacuous-green posture intact):\n" + res.stderr);
});

test("anti-vacuous-green: an empty lettering inventory is red, and a root with neither whitelist home nor generated census is red (never a silent 0)", () => {
  const empty = censusFixture({
    surfaces: "export const signSurfaces = [];\n",
    placements: "export const gamePlacements = [];\n",
    cards: "export const gameCardContent = [];\n",
  });
  const res = spawnGate(TOOL, ["--root", empty]);
  assert.equal(res.status, 1);
  assert.match(res.stderr, /EMPTY lettering inventory/, "zero records verified nothing — red, not green:\n" + res.stderr);
  const bare = censusFixture({ surfaces: CLEAN_SURFACES }); // no placements, no cards
  const res2 = spawnGate(TOOL, ["--root", bare]);
  assert.equal(res2.status, 1, "a missing generated census module is red — the lettering census must exist to be judged (mutation: skip absent modules silently and a pre-generation checkout green-passes having seen nothing, red here)");
  assert.match(res2.stderr, /generated\/game-placements\.ts missing/);
});

test("usage: --root without a value exits 2", () => {
  const res = spawnGate(TOOL, ["--root"]);
  assert.equal(res.status, 2, "--root requires a value — usage errors stay distinct from verdicts (mutation: default --root to cwd with no flag and a stray invocation lints the wrong tree, red here)");
  assert.match(res.stderr, /--root requires a value/);
});
