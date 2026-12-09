#!/usr/bin/env node
// Story 3.5 (AD-24/DW-21/UX-DR19/AD-8): the character lint — the L0 leg that
// keeps the room's lettering in character. Whole-tree like depcheck (the law
// is about WHERE text appears, not which game — no `--game`). It reads the
// room's lettering census from --root and judges it by three legs:
//
// Leg A — family taxonomy: every text-bearing record maps to a declared
//   family. AD-24's four print kinds (the quartet pinned as PRINT_KINDS
//   below — ci/character-lint.test.ts cross-pins this list byte-for-byte
//   against the SignKind union in core/room/signage.ts, the whitelist home)
//   plus the DW-21 screen-zone family for the Core-owned screen strings
//   (attract|next|score — a declared non-print family the spine's taxonomy
//   note pre-answered; AD-24 and the spine are NOT touched). A text record
//   mapping to no declared family is red, citing source + family law.
// Leg B — attribution placement (AD-24): attribution-shaped markers are
//   legal ONLY inside instruction-card content (nameplate: Epic 4
//   vocabulary, no rendered records yet). The shipped moon-patrol
//   attribution ends "not model-authored" and passes BECAUSE it lives
//   inside the generated card; the same token in a marquee, a room-sign,
//   or a screen zone is red.
// Leg C — screen-zone family laws + UX-DR19: the screen-zone family is
//   judged by its own laws (attract = the placement title's words, next =
//   "NEXT"), and UX-DR19's banned non-diegetic UI marker tokens are absent
//   from every room lettering value — authored room-text records,
//   placements, and card content alike (paper must stay diegetic too).
// Family leg (Story 3.13, gate ruling 8) — claim-check sheets: GATED on
//   the root carrying core/room/claim-check.ts (the sheet-text law home; a
//   pre-3.13 tree — the 3.5 fixture censuses — has no law and no sheets,
//   and its verdicts stay byte-identical). Judged when gated: kind is the
//   already-declared room-sign print kind (no fifth family), stock is
//   paper-card, text is a MEMBER of the law module's CLAIM_CHECK_TEXTS
//   (AC2(iii) at L0: a non-authored sheet string is RED), the census joins
//   placements by volumeId BOTH directions (AD-25: the fixture rides
//   placements), and the sheet is NOT card content — attribution markers
//   and banned UI markers are refused on it like any room lettering.
// Family leg (Story 3.17) — banter signs: GATED on the root carrying
//   core/room/handoff-scripts.ts (the room-level exchange law home; a
//   pre-3.17 tree keeps its verdict bytes). Judged when gated: the
//   banterSignSurfaces census (core/room/banter-signs.ts) is MANDATORY —
//   kind room-sign, stock paper-card, cap at the 0.06 m room-sign floor
//   (AD-24 typography — never re-lettered per line), joined to the BUSY
//   placements BOTH directions with a duplicate COUNT; and every line the
//   sign can voice — the embedded dialogue tree read from the
//   conventional asset path (games/<id>/assets/dialogue.json, the
//   gen-registry embed source; absent = the game voices nothing, the
//   moon-patrol case) ∪ the handoff exchange's HANDOFF_LINES — rides the
//   Leg B marker scan and the Leg C UX-DR19 scan (banter paper is room
//   lettering, never card content). The membership loop NAMES offenders
//   (a non-array branch, an empty-text node) instead of skipping them.
//
// Postures (the ci/gate sibling law — depcheck/layout-lint conventions):
// - `--root` points at a repo root; a flag without its value exits 2.
// - Anti-vacuous green: a root that yields an EMPTY text inventory (no
//   room-text records, no placements, no cards) verified nothing — red,
//   never a silent 0.
// - Citations name the source path + record id (lint posture; values, not
//   source lines, carry the violation). Deterministic (AD-18), zero LLM.
// Data is imported from --root (the lettering census lives in data files);
// the LAW (vocabulary, patterns) is this file's pinned named data.

import { existsSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

// --- Named data: the family vocabulary (pinned; test cross-pins SignKind) --

/** AD-24's verbatim print-kind quartet — the spine's list, kept in the
 * lint as data because a TS type erases at runtime. ci/character-lint.
 * test.ts parses the SignKind union from core/room/signage.ts and fails
 * if these two vocabularies drift ("one law, never two" as a pin). */
export const PRINT_KINDS = Object.freeze(["room-sign", "marquee", "instruction-card", "nameplate"]);

/** The DW-21 declared screen-zone family — not a print kind, never print
 * stock; judged by its own laws (leg C). */
export const SCREEN_ZONE_FAMILY = "screen-zone";

/** Attribution-shaped markers (AD-24): the words that betray machine
 * authorship. Pinned as named data so the test suite can plant each one. */
export const ATTRIBUTION_MARKER = /AI[- ]?generated|model[- ]authored|LLM|language model|GPT[- ]?\d*|ChatGPT|Claude|Gemini|Anthropic|OpenAI/i;

/** UX-DR19's banned non-diegetic UI markers — the flat-UI vocabulary the
 * room must never print (word-boundary matched, case-insensitive). */
export const BANNED_UI_TOKENS = Object.freeze(["HUD", "crosshair", "waypoint", "minimap", "tooltip", "are you sure"]);

const MARK = "character-lint:";

function findMarker(text) {
  const m = ATTRIBUTION_MARKER.exec(text);
  return m === null ? undefined : m[0];
}

function findBanned(text) {
  for (const tok of BANNED_UI_TOKENS) {
    const re = new RegExp(`\\b${tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (re.test(text)) return tok;
  }
  return undefined;
}

/** One lettering item: where it lives (citation source + id), the family
 * it belongs to, and whether it sits INSIDE instruction-card content (the
 * only place attribution markers are legal, AD-24). */
function cite(source, id) {
  return `${source}: ${id}:`;
}

async function importFromRoot(root, rel) {
  const abs = path.join(root, rel);
  if (!existsSync(abs)) return undefined;
  return import(pathToFileURL(abs).href);
}

async function main() {
  const args = process.argv.slice(2);
  for (const flag of ["--root"]) {
    const i = args.indexOf(flag);
    if (i >= 0 && args[i + 1] === undefined) {
      console.error(`${MARK} ${flag} requires a value`);
      process.exit(2);
    }
  }
  const rootIdx = args.indexOf("--root");
  const root = path.resolve(rootIdx >= 0 ? args[rootIdx + 1] : process.cwd());

  const hasSignage = existsSync(path.join(root, "core", "room", "signage.ts"));
  const hasGen = existsSync(path.join(root, "generated"));
  if (!hasSignage && !hasGen) {
    console.error(`${MARK} ${root} has neither core/room/signage.ts nor generated/ — this leg verified nothing (anti-vacuous-green posture)`);
    process.exit(1);
  }

  // The lettering census, read from --root's data modules (the law is
  // here; the records are there). A census module that exists but exports
  // nothing parseable fails loud, never silently empty.
  let roomSurfaces;
  {
    const mod = await importFromRoot(root, "core/room/signage.ts");
    if (mod === undefined) {
      console.error(`${MARK} core/room/signage.ts missing under ${root} — the whitelist home must exist for the census (AD-24)`);
      process.exit(1);
    }
    if (!Array.isArray(mod.signSurfaces)) {
      console.error(`${MARK} core/room/signage.ts: exports no signSurfaces list — the authored room-text census is unreadable`);
      process.exit(1);
    }
    roomSurfaces = mod.signSurfaces;
  }
  let placements;
  {
    const mod = await importFromRoot(root, "generated/game-placements.ts");
    if (mod === undefined) {
      console.error(`${MARK} generated/game-placements.ts missing under ${root} — the lettering census has no marquee/screen records (run tools/gen-placements.mjs)`);
      process.exit(1);
    }
    if (!Array.isArray(mod.gamePlacements)) {
      console.error(`${MARK} generated/game-placements.ts: exports no gamePlacements list — the generated lettering census is unreadable`);
      process.exit(1);
    }
    placements = mod.gamePlacements;
  }
  let cards;
  let claimSheetsRaw;
  {
    const mod = await importFromRoot(root, "generated/game-card-content.ts");
    if (mod === undefined) {
      console.error(`${MARK} generated/game-card-content.ts missing under ${root} — the instruction-card census has no records (run tools/gen-cards.mjs)`);
      process.exit(1);
    }
    if (!Array.isArray(mod.gameCardContent)) {
      console.error(`${MARK} generated/game-card-content.ts: exports no gameCardContent list — the card census is unreadable`);
      process.exit(1);
    }
    cards = mod.gameCardContent;
    claimSheetsRaw = mod.claimCheckSheets;
  }

  // Story 3.13 family leg gate (see the header): a root WITHOUT the sheet
  // law has no claim-check lettering to judge — every pre-3.13 verdict is
  // byte-identical. WITH the law, the census is mandatory: the law module
  // imports its own chain (cabinets.ts reaches the placement census), so
  // a failing import is a loud death, never a silently skipped family —
  // and a generated module without claimCheckSheets is drift (the join
  // law below would green-pass on an empty census, so it dies here).
  let claimSheets = [];
  let claimLaw = [];
  const hasClaimLaw = existsSync(path.join(root, "core", "room", "claim-check.ts"));
  if (hasClaimLaw) {
    let lawMod;
    try {
      lawMod = await importFromRoot(root, "core/room/claim-check.ts");
    } catch (err) {
      console.error(`${MARK} core/room/claim-check.ts import failed: ${String(err)} — the sheet-text law must import for the family leg (its chain reaches cabinets.ts and the placement census)`);
      process.exit(1);
    }
    if (lawMod === undefined || !Array.isArray(lawMod.CLAIM_CHECK_TEXTS)) {
      console.error(`${MARK} core/room/claim-check.ts: exports no CLAIM_CHECK_TEXTS list — the authored sheet-text census has no membership source (AC2(iii))`);
      process.exit(1);
    }
    if (!Array.isArray(claimSheetsRaw)) {
      console.error(`${MARK} generated/game-card-content.ts: exports no claimCheckSheets list — the sheet census rides the generated card module (AD-25); run tools/gen-cards.mjs (mutation: hand-edit the census module to drop the export and the join below would green-pass on emptiness — it dies here instead)`);
      process.exit(1);
    }
    claimLaw = lawMod.CLAIM_CHECK_TEXTS;
    claimSheets = claimSheetsRaw;
  }

  const errors = [];
  let inventory = 0;

  // Story 3.17 family leg gate (see the header): the banter family fires
  // ONLY when the root carries core/room/handoff-scripts.ts. With the law
  // present the census is MANDATORY (a stripped export would otherwise
  // green-pass the joins on emptiness — it dies at the census instead),
  // and the voiceable-line pool is assembled HERE so legs B/C can judge
  // it like any other room lettering.
  let banterSheets = [];
  /** Every line the banter sign can voice, with its citation source:
   * embedded dialogue trees (∪ per busy placement's asset) + the
   * handoff exchange. Membership law: these are the ONLY texts the
   * stage may paint; offenders are NAMED, never skipped. */
  const banterLines = [];
  const hasBanterLaw = existsSync(path.join(root, "core", "room", "handoff-scripts.ts"));
  if (hasBanterLaw) {
    let handoffMod;
    try {
      handoffMod = await importFromRoot(root, "core/room/handoff-scripts.ts");
    } catch (err) {
      console.error(`${MARK} core/room/handoff-scripts.ts import failed: ${String(err)} — the banter family leg needs the room-level exchange law (a leaf module; its import must not drag a chain)`);
      process.exit(1);
    }
    const outSet = handoffMod?.HANDOFF_LINES?.out;
    const inSet = handoffMod?.HANDOFF_LINES?.in;
    if (!Array.isArray(outSet) || outSet.length === 0 || !Array.isArray(inSet) || inSet.length === 0) {
      console.error(`${MARK} core/room/handoff-scripts.ts: HANDOFF_LINES.out and .in must be NON-EMPTY arrays of {id,line} nodes — an empty branch set makes the stage's rotation vacuous (the sign would silently voice nothing, KEEP-16)`);
      process.exit(1);
    }
    if (!Array.isArray(handoffMod?.HANDOFF_TEXTS) || handoffMod.HANDOFF_TEXTS.length === 0) {
      console.error(`${MARK} core/room/handoff-scripts.ts: exports no HANDOFF_TEXTS list — the membership set for the exchange is unreadable`);
      process.exit(1);
    }
    for (const part of ["out", "in"]) {
      for (const [n, node] of handoffMod.HANDOFF_LINES[part].entries()) {
        if (typeof node?.id !== "string" || node.id === "" || typeof node?.line !== "string" || node.line.trim() === "") {
          console.error(`${MARK} core/room/handoff-scripts.ts: HANDOFF_LINES.${part}[${String(n)}] must be an {id,line} node with non-empty strings — every handoff line is authored text`);
          process.exit(1);
        }
        banterLines.push({ text: node.line, source: "core/room/handoff-scripts.ts", id: `handoff-${part}[${String(n)}]` });
      }
    }
    let signMod;
    try {
      signMod = await importFromRoot(root, "core/room/banter-signs.ts");
    } catch (err) {
      console.error(`${MARK} core/room/banter-signs.ts import failed: ${String(err)} — the banter census must import for the family leg (its chain reaches cabinets.ts and the placement census)`);
      process.exit(1);
    }
    if (!Array.isArray(signMod?.banterSignSurfaces)) {
      console.error(`${MARK} core/room/banter-signs.ts: exports no banterSignSurfaces list — the banter census has no source (mutation: hand-strip the export and the joins below would green-pass on emptiness — it dies here instead)`);
      process.exit(1);
    }
    banterSheets = signMod.banterSignSurfaces;

    // The per-game trees the sign can voice: the CONVENTIONAL asset path
    // as gen-registry reads it (the embed's byte-identity is pinned by
    // the generator's own identity leg — the lint judges the SOURCE
    // census, and never imports the generated registry, whose module
    // would drag game sim code into the L0 leg).
    for (const p of placements) {
      if (p?.busy !== true) continue; // an idle cabinet voices nothing
      const gid = String(p?.gameId ?? "");
      const rel = `games/${gid}/assets/dialogue.json`;
      const abs = path.resolve(root, rel);
      if (!existsSync(abs)) continue; // absent tree = voices nothing (the shipped moon-patrol case)
      let asset;
      try {
        asset = JSON.parse(readFileSync(abs, "utf8"));
      } catch (err) {
        errors.push(`${cite(rel, gid)} dialogue asset is not parseable JSON: ${String(err)} — the banter family reads the embedded tree source at L0`);
        continue;
      }
      const tree = asset?.tree;
      if (tree == null || typeof tree !== "object" || Array.isArray(tree)) {
        errors.push(`${cite(rel, gid)} dialogue asset carries no tree object — the banter census cannot assemble the voiceable line pool for this placement`);
        continue;
      }
      for (const [event, branch] of Object.entries(tree)) {
        // Membership loop NAMES offenders: a non-array branch reddens,
        // it is never skipped (`Array.isArray(x) ? x : []` would let a
        // typo'd branch silently voice nothing — the sign goes quiet
        // with a GREEN build, the exact drift this leg exists to catch).
        if (!Array.isArray(branch) || branch.length === 0) {
          errors.push(`${cite(rel, `${gid} dialogue branch ${JSON.stringify(event)}`)} is not a non-empty array of {id,line} nodes — every voiceable branch is authored text (the membership loop names it, never skips it)`);
          continue;
        }
        for (const [n, node] of branch.entries()) {
          if (typeof node?.line !== "string" || node.line.trim() === "") {
            errors.push(`${cite(rel, `${gid} dialogue node ${JSON.stringify(event)}[${String(n)}]`)} line is not a non-empty string — the stage paints authored text only`);
            continue;
          }
          banterLines.push({ text: node.line, source: rel, id: `${gid} dialogue ${JSON.stringify(event)}[${String(n)}]` });
        }
      }
    }
  }

  // ---- Leg A: family taxonomy -------------------------------------------
  // Authored room-text records: every kind must sit in the quartet.
  for (const s of roomSurfaces) {
    inventory += 1;
    if (!PRINT_KINDS.includes(s?.kind)) {
      errors.push(`${cite("core/room/signage.ts", String(s?.id ?? "?"))} text record kind ${JSON.stringify(s?.kind)} maps to no declared family — the AD-24 print quartet (${PRINT_KINDS.join(" | ")}) plus the ${SCREEN_ZONE_FAMILY} family are the whole taxonomy (AD-24/DW-21)`);
    }
  }
  // Generated cards: the instruction-card family only (nameplate stays
  // Epic 4 vocabulary — no rendered record may claim it early).
  for (const c of cards) {
    inventory += 1;
    if (c?.kind !== "instruction-card") {
      errors.push(`${cite("generated/game-card-content.ts", String(c?.gameId ?? "?"))} card record kind ${JSON.stringify(c?.kind)} maps to no declared family — generated Instruction Cards are the "instruction-card" kind (AD-24)`);
    }
  }
  // Placement lettering: the marquee title is the "marquee" kind BY THE
  // PLACEMENT'S EXISTENCE (1.4 law: the marquee record lives with its
  // placement); the screen zones map to the declared screen-zone family.
  for (const p of placements) {
    if (typeof p?.title !== "string") {
      errors.push(`${cite("generated/game-placements.ts", String(p?.volumeId ?? "?"))} placement carries no title string — its marquee lettering maps to no declared family (AD-24: marquee, title-only)`);
    } else {
      inventory += 1;
    }
    if (p?.screenZones === undefined || typeof p.screenZones !== "object") {
      errors.push(`${cite("generated/game-placements.ts", String(p?.volumeId ?? "?"))} placement carries no screenZones record — the Core-owned screen lettering maps to no declared family (DW-21)`);
    } else {
      inventory += 1;
    }
  }
  // AD-10/AD-24 cross-join: card content RIDES the placements — the two
  // generated censuses must name the same gameIds. A placement with no
  // card record is a cabinet the scene can seat but never paper (scene.ts
  // cardContentFor throws only at scene BUILD — an L0-leg gap); an orphan
  // card is the same drift seen from the paper side.
  {
    const cardIds = new Set(cards.map((c) => String(c?.gameId ?? "")));
    const placedIds = new Set(placements.map((p) => String(p?.gameId ?? "")));
    for (const p of placements) {
      if (!cardIds.has(String(p?.gameId ?? ""))) {
        errors.push(`${cite("generated/game-placements.ts", String(p?.gameId ?? "?"))} placement has no instruction-card record — cards ride placements (AD-10/AD-24); run tools/gen-cards.mjs`);
      }
    }
    for (const c of cards) {
      if (!placedIds.has(String(c?.gameId ?? ""))) {
        errors.push(`${cite("generated/game-card-content.ts", String(c?.gameId ?? "?"))} card record has no placement — card content rides placements (AD-10); the generated censuses drifted (run tools/gen-placements.mjs)`);
      }
    }
  }

  // ---- Family leg: claim-check sheets (Story 3.13; gated — see above) ----
  if (hasClaimLaw) {
    for (const sh of claimSheets) {
      inventory += 1;
      const sid = String(sh?.volumeId ?? "?");
      if (sh?.kind !== "room-sign") {
        errors.push(`${cite("generated/game-card-content.ts", `${sid} claim-check sheet`)} sheet record kind ${JSON.stringify(sh?.kind)} maps to no declared family — the claim-check stub is the "room-sign" print kind (AD-26:235; room-sign was ALREADY in the AD-24 quartet — 3.13 added no fifth family)`);
      }
      if (sh?.stock !== "paper-card") {
        errors.push(`${cite("generated/game-card-content.ts", `${sid} claim-check sheet`)} sheet stock ${JSON.stringify(sh?.stock)} is not "paper-card" — the claim check is paper (UX-DR11)`);
      }
      if (!claimLaw.includes(sh?.text)) {
        errors.push(`${cite("generated/game-card-content.ts", `${sid} claim-check sheet`)} sheet text ${JSON.stringify(sh?.text)} is NOT a member of the authored CLAIM_CHECK_TEXTS set — the sheet renders authored lettering ONLY (AC2(iii): rendering any non-authored string on the sheet is RED; the visitor note is never among them)`);
      }
    }
    // AD-25 cross-join: the sheet census rides PLACEMENTS (the fixture is
    // placement-ridden — zero per-game authoring), joined by volumeId in
    // BOTH directions: a placed Cabinet without a stub is a cabinet the
    // card law forgot; an orphan stub is the same drift from the paper side.
    {
      const sheetVids = new Set(claimSheets.map((sh) => String(sh?.volumeId ?? "")));
      const placementVids = new Set(placements.map((p) => String(p?.volumeId ?? "")));
      for (const p of placements) {
        if (!sheetVids.has(String(p?.volumeId ?? ""))) {
          errors.push(`${cite("generated/game-placements.ts", String(p?.volumeId ?? "?"))} placement has no claim-check sheet — the claim-check fixture rides placements: EVERY placed Cabinet carries a stub (AD-25); run tools/gen-cards.mjs`);
        }
      }
      for (const sh of claimSheets) {
        if (!placementVids.has(String(sh?.volumeId ?? ""))) {
          errors.push(`${cite("generated/game-card-content.ts", `${String(sh?.volumeId ?? "?")} claim-check sheet`)} sheet record has no placement — the sheet census rides placements (AD-25); the generated censuses drifted (run tools/gen-placements.mjs)`);
        }
      }
      // EXACTLY ONE stub per placement (AC1 witness v; gate ruling 8) — the
      // set-based join is blind to a duplicate (the second stub shares the
      // first's volumeId), so the family leg counts. gen-cards emits one
      // per placement: a duplicate is hand-edit drift of the generated file.
      const sheetCounts = new Map();
      for (const sh of claimSheets) {
        const vid = String(sh?.volumeId ?? "");
        sheetCounts.set(vid, (sheetCounts.get(vid) ?? 0) + 1);
      }
      for (const [vid, n] of sheetCounts) {
        if (n > 1) {
          errors.push(`${cite("generated/game-card-content.ts", `${vid} claim-check sheet`)} ${String(n)} claim-check sheets for one placement — exactly ONE stub per placed Cabinet (AC1 witness v; gate ruling 8); run tools/gen-cards.mjs — the generator emits one per placement, a duplicate is hand-edit drift of the generated census`);
        }
      }
    }
  }

  // ---- Family leg: banter signs (Story 3.17; gated — see above) ---------
  if (hasBanterLaw) {
    for (const sh of banterSheets) {
      inventory += 1;
      const sid = String(sh?.volumeId ?? "?");
      if (sh?.kind !== "room-sign") {
        errors.push(`${cite("core/room/banter-signs.ts", `${sid} banter sheet`)} sheet record kind ${JSON.stringify(sh?.kind)} maps to no declared family — the banter sign is the AD-24 quartet's "room-sign" kind (Extracted, never a fifth family)`);
      }
      if (sh?.stock !== "paper-card") {
        errors.push(`${cite("core/room/banter-signs.ts", `${sid} banter sheet`)} sheet stock ${JSON.stringify(sh?.stock)} is not "paper-card" — the banter sign is paper (UX-DR11, the flyer/claim-check family)`);
      }
      if (typeof sh?.capHeight !== "number" || sh.capHeight < 0.06) {
        errors.push(`${cite("core/room/banter-signs.ts", `${sid} banter sheet`)} cap ${JSON.stringify(sh?.capHeight)} sits under the 0.06 m room-sign floor — the sign is lettered AT the AD-24 typography floor, never re-scaled per line (the painter's cap rides this row)`);
      }
    }
    // The census rides BUSY placements (the banter-signs.ts census law),
    // joined BOTH directions + counted: a busy Cabinet with no sheet is
    // a cabinet that speaks but prints nothing; an orphan sheet is the
    // same drift from the paper side; a duplicate passes the set-join and
    // must die at the count (the claim-check counting law, mirrored).
    {
      const sheetVids = new Set(banterSheets.map((sh) => String(sh?.volumeId ?? "")));
      const busyVids = new Set(placements.filter((p) => p?.busy === true).map((p) => String(p?.volumeId ?? "")));
      for (const p of placements) {
        if (p?.busy === true && !sheetVids.has(String(p?.volumeId ?? ""))) {
          errors.push(`${cite("generated/game-placements.ts", String(p?.volumeId ?? "?"))} busy placement has no banter sheet — every BUSY Cabinet carries exactly one diegetic subtitle sign (AD-24/FR-4)`);
        }
      }
      for (const sh of banterSheets) {
        if (!busyVids.has(String(sh?.volumeId ?? ""))) {
          errors.push(`${cite("core/room/banter-signs.ts", `${String(sh?.volumeId ?? "?")} banter sheet`)} sheet record has no busy placement — the banter census is cabinetPlacements.filter(busy) (an idle cabinet voices nothing)`);
        }
      }
      const sheetCounts = new Map();
      for (const sh of banterSheets) {
        const vid = String(sh?.volumeId ?? "");
        sheetCounts.set(vid, (sheetCounts.get(vid) ?? 0) + 1);
      }
      for (const [vid, n] of sheetCounts) {
        if (n > 1) {
          errors.push(`${cite("core/room/banter-signs.ts", `${vid} banter sheet`)} ${String(n)} banter sheets for one placement — exactly ONE subtitle sign per busy Cabinet (the duplicate passes the set-join; the count catches it)`);
        }
      }
    }
  }

  // Anti-vacuous green: an empty inventory verified nothing. Collected Leg
  // A citations print FIRST — a shape-violated census is empty BY
  // DEFINITION (no title/screenZones records count toward the inventory),
  // and exiting on the EMPTY line alone would discard the citations that
  // say WHY it is empty.
  if (inventory === 0) {
    for (const e of errors) console.error(`${MARK} ${e}`);
    console.error(`${MARK} ${root} yields an EMPTY lettering inventory — no room-text records, no placement lettering, no cards: this leg verified nothing (anti-vacuous-green posture)`);
    process.exit(1);
  }

  // ---- Leg B: attribution markers live only inside cards (AD-24) --------
  const scanForMarker = (text, source, id, insideCard) => {
    const hit = findMarker(String(text ?? ""));
    if (hit !== undefined && !insideCard) {
      errors.push(`${cite(source, id)} attribution marker ${JSON.stringify(hit)} outside instruction-card content — attribution appears ONLY on instruction cards (and future nameplates): the room itself never announces machine authorship (AD-24)`);
    }
  };
  for (const s of roomSurfaces) {
    scanForMarker(s?.text, "core/room/signage.ts", String(s?.id ?? "?"), false);
  }
  for (const p of placements) {
    const vid = String(p?.volumeId ?? "?");
    scanForMarker(p?.title, "generated/game-placements.ts", `${vid} marquee title`, false);
    const z = p?.screenZones ?? {};
    scanForMarker(z.attract, "generated/game-placements.ts", `${vid} screen zone attract`, false);
    scanForMarker(z.next, "generated/game-placements.ts", `${vid} screen zone next`, false);
    for (const [i, row] of (Array.isArray(z.score) ? z.score : []).entries()) {
      scanForMarker(row, "generated/game-placements.ts", `${vid} screen zone score[${String(i)}]`, false);
    }
  }
  // Card content is the allowlist — but it is still room paper: leg C
  // judges it too. The attribution itself is the legal carrier.
  for (const c of cards) {
    // (intentionally no marker scan here: AD-24 allows markers inside
    // card content; the shipped attribution proves the allowlist green.)
    void c;
  }
  // The claim-check sheet is NOT card content — the marker ban applies in
  // full (the stub sits on the Cabinet, in the fiction, and never
  // announces machine authorship; AD-24's allowlist is card bodies only).
  if (hasClaimLaw) {
    for (const sh of claimSheets) {
      scanForMarker(sh?.text, "generated/game-card-content.ts", `${String(sh?.volumeId ?? "?")} claim-check sheet`, false);
    }
  }
  // Spoken banter is room lettering like any other: the handoff exchange
  // and the embedded trees are authored constants, and an authored line
  // that betrays machine authorship is RED (the banter sheet is not card
  // content — AD-24's allowlist is card bodies only).
  for (const l of banterLines) {
    scanForMarker(l.text, l.source, l.id, false);
  }

  // ---- Leg C: screen-zone family laws + UX-DR19 banned markers ----------
  for (const p of placements) {
    const vid = String(p?.volumeId ?? "?");
    const z = p?.screenZones ?? {};
    // Screen-zone family's own laws (DW-21 adjudication): attract = the
    // placement title's words; next = "NEXT".
    const titleWords = String(p?.title ?? "").trim().toLowerCase().split(/\s+/).join(" ");
    const attractWords = String(z.attract ?? "").trim().toLowerCase().split(/\s+/).join(" ");
    if (attractWords !== titleWords) {
      errors.push(`${cite("generated/game-placements.ts", `${vid} screen zone attract`)} screen-zone law broken — attract must be the placement title's words, got ${JSON.stringify(z.attract)} for title ${JSON.stringify(p?.title)} (DW-21: the screen-zone family's own law)`);
    }
    if (String(z.next ?? "") !== "NEXT") {
      errors.push(`${cite("generated/game-placements.ts", `${vid} screen zone next`)} screen-zone law broken — next must be "NEXT", got ${JSON.stringify(z.next)} (DW-21: the screen-zone family's own law)`);
    }
  }
  // UX-DR19: no non-diegetic UI marker token in ANY room lettering —
  // authored records, placements, and card content (paper included).
  const scanBanned = (text, source, id) => {
    const hit = findBanned(String(text ?? ""));
    if (hit !== undefined) {
      errors.push(`${cite(source, id)} prints the banned non-diegetic UI marker ${JSON.stringify(hit)} — the room never advertises HUD/crosshair/waypoint/minimap/tooltip/confirmation chrome (UX-DR19)`);
    }
  };
  for (const s of roomSurfaces) {
    scanBanned(s?.text, "core/room/signage.ts", String(s?.id ?? "?"));
  }
  for (const p of placements) {
    const vid = String(p?.volumeId ?? "?");
    scanBanned(p?.title, "generated/game-placements.ts", `${vid} marquee title`);
    const z = p?.screenZones ?? {};
    scanBanned(z.attract, "generated/game-placements.ts", `${vid} screen zone attract`);
    scanBanned(z.next, "generated/game-placements.ts", `${vid} screen zone next`);
    for (const [i, row] of (Array.isArray(z.score) ? z.score : []).entries()) {
      scanBanned(row, "generated/game-placements.ts", `${vid} screen zone score[${String(i)}]`);
    }
  }
  for (const c of cards) {
    const cid = String(c?.gameId ?? "?");
    scanBanned(c?.heading, "generated/game-card-content.ts", `${cid} heading`);
    for (const [i, l] of (Array.isArray(c?.rulesLines) ? c.rulesLines : []).entries()) {
      scanBanned(l, "generated/game-card-content.ts", `${cid} rule line ${String(i + 1)}`);
    }
    for (const [i, l] of (Array.isArray(c?.controlsLines) ? c.controlsLines : []).entries()) {
      scanBanned(l, "generated/game-card-content.ts", `${cid} control line ${String(i + 1)}`);
    }
    scanBanned(c?.attribution, "generated/game-card-content.ts", `${cid} attribution`);
  }
  if (hasClaimLaw) {
    for (const sh of claimSheets) {
      scanBanned(sh?.text, "generated/game-card-content.ts", `${String(sh?.volumeId ?? "?")} claim-check sheet`);
    }
  }
  // UX-DR19 binds the whole voiceable pool: no dialogue branch or handoff
  // line may print flat-UI chrome on the diegetic sheet.
  for (const l of banterLines) {
    scanBanned(l.text, l.source, l.id);
  }

  if (errors.length > 0) {
    for (const e of errors) console.error(`${MARK} ${e}`);
    console.error(`${MARK} ${errors.length} character violation(s) — the room's lettering is off-character (AD-24/DW-21/UX-DR19)`);
    process.exit(1);
  }
  const claimPart = hasClaimLaw ? ` + ${String(claimSheets.length)} claim-check sheet(s)` : "";
  const banterPart = hasBanterLaw ? ` + ${String(banterSheets.length)} banter sheet(s)` : "";
  console.log(
    `${MARK} ${root}: ${String(inventory)} lettering item(s) across ${String(roomSurfaces.length)} room-text record(s), ${String(placements.length)} placement(s) (${String(placements.length * 2)} marquee/screen-zone records), ${String(cards.length)} instruction card(s)${claimPart}${banterPart} — families declared, attribution confined to cards, screen-zone laws hold, no banned UI markers (GREEN)`,
  );
}

// Importable by the test tiers (ci/character-lint.test.ts cross-pins the
// named vocabulary; the scene QA tier re-uses ATTRIBUTION_MARKER as ONE
// law, never a second copy): the CLI legs run only when this file is the
// invoked script. The identity comparison runs through realpathSync on the
// invoked path (the ledger-validate idiom) so a junction/symlinked checkout
// still lints instead of silently exiting having verified nothing.
if (process.argv[1] !== undefined && pathToFileURL(realpathSync(path.resolve(process.argv[1]))).href === import.meta.url) {
  main();
}
