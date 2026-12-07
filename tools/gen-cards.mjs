#!/usr/bin/env node
// Story 3.5 (FR-9/AD-11/AD-24): the Instruction Card generator — the third
// byte-stable generated artifact. For every LIVE winner of arcade-ledger.json
// (highest revision per id, op registered|refurbished), compose its cabinet's
// Instruction Card: heading from Manifest.title, rules lines VERBATIM from
// the Manifest's rules asset (CRLF-tolerant split — green on LF proves
// nothing), CONTROLS lines derived from the seat service's OWN key table
// (core/input/seat-keys.ts — one source, DW-78: a card never advertises
// keys the kernel would not route), attribution VERBATIM from
// Manifest.attribution. Composition follows the fit law in
// core/room/cards.ts (the same model surfaces.ts paintCard re-checks at
// runtime — one law, never two).
//
// Law legs:
// - One validator, never two: validateLedger from tools/ledger-validate.mjs
//   gates the history; winners are its output, never a second end-state
//   computation.
// - Pre-emission death: dead rules bytes (missing/empty/blank-only file —
//   manifest-lint proves shape only), an 11th non-empty rule line, a line
//   past CARD_RULE_LINE_MAX_CHARS, an unbound declared control slot, or a
//   composed card that does not fit the sheet at the floors ALL stop the
//   tool BEFORE a byte is written, citing id + tripped budget (the counted
//   rows for a too-tall layout; the offending SOURCE line for an
//   unwrappable word — folded row counts would misname the input to fix).
// - Byte-stable emission (registry/placements precedent): fixed template,
//   no timestamps, winners ordered by gameId, fixed field order — the
//   drift gate `git diff --exit-code -- generated/` covers this file too.
// - AD-1: the emitted module imports NO game code — types from
//   core/room/cards.ts only.
// - The seat-key table is READ from the root (dynamic import of
//   <root>/core/input/seat-keys.ts): the generator writes nothing under
//   core/ — a fixture second winner changes only that fixture's own table
//   row, never the repo's Core (FR-8 posture + the 3.9 deferred tension).
//   Story 3.9 (DW-90) resolved that tension: an id with NO row of its own
//   composes CONTROLS from the UNION of every row's bindings (first-seen
//   per slot, deterministic) — admission touches zero Core source; a slot
//   no row binds still refuses exactly as before (DW-78 intact).
// - Candidate tier (Story 3.9, DW-83): `--candidate <gameId>` (with
//   `--op`, default registered) splices the virtual row the append ladder
//   is about to land into the winner scan (law in tools/candidate-row.mjs,
//   shared with the sibling generators) — the candidate's card is composed
//   and pre-emission-gated on the same run that lands the row. Without
//   --candidate the committed path is byte-identical.
// - Story 3.13 (gate ruling 8: exactly +1 record family): claim-check
//   sheets, one per PLACED Cabinet (AD-25: the fixture rides placements).
//   The whole family is GATED on the root carrying BOTH the sheet law
//   (<root>/core/room/claim-check.ts) and the placement census
//   (<root>/generated/game-placements.ts — the law module's import chain
//   pulls cabinets.ts, which imports that census; the gates precede the
//   import). A root predating either (the 3.5 fixture trees) emits the
//   empty family — existing emissions stay byte-green. The pose/text/
//   dimension law is read from the ROOT (one source, the seat-keys
//   posture); stockHex rides the PAPER_CARD token from <root>/core/room/
//   tokens.ts at generation time. ci/character-lint.mjs judges the join
//   (volumeId, both directions), the room-sign kind, the paper-card
//   stock, and text membership in CLAIM_CHECK_TEXTS.
// Conventions (the ci/gate sibling law): `--root`/`--out`, flag-without-value
// exits 2, citations `path: id: message` (generator posture), anti-vacuous-
// green (a root with neither arcade-ledger.json nor games/ verifies nothing
// — red). Deterministic (AD-18), zero LLM, no new dependency.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

import { validateLedger } from "./ledger-validate.mjs";
import { buildCandidateRow, mergeCandidateWinners, CANDIDATE_OPS } from "./candidate-row.mjs";
import {
  CARD_BODY_CAP_M,
  CARD_HEADING_CAP_M,
  CARD_RULE_LINE_MAX_CHARS,
  CARD_RULE_LINES_MAX,
  cardControlsLines,
  fitCardContent,
  modelWrapRows,
  usableHeightM,
} from "../core/room/cards.ts";

// Names the source line whose widest WORD has no legal wrap point (the
// fit model's -1 passthrough only reports THAT some word is too wide, and
// fitCardContent zeroes the offending group's row count — a citation that
// recites those folded counts misdirects the author). Checked in draw
// order so the citation names the first thing a reader would fix.
function unwrappableSource(rec) {
  if (modelWrapRows(rec.heading, CARD_HEADING_CAP_M) === -1) return `heading ${JSON.stringify(rec.heading)}`;
  for (const [i, l] of rec.rulesLines.entries()) {
    if (modelWrapRows(l, CARD_BODY_CAP_M) === -1) return `rules line ${String(i + 1)} ${JSON.stringify(l)}`;
  }
  for (const [i, l] of rec.controlsLines.entries()) {
    if (modelWrapRows(l, CARD_BODY_CAP_M) === -1) return `controls line ${String(i + 1)} ${JSON.stringify(l)}`;
  }
  if (modelWrapRows(rec.attribution, CARD_BODY_CAP_M) === -1) return `attribution ${JSON.stringify(rec.attribution)}`;
  return "a card source line";
}

// Story 3.9 (DW-90): the DW-78-safe union fallback for ids with no seat-key
// row of their own — every slot ANY row binds, alternatives appended in
// table order, first-seen per slot. A slot no row binds produces no entry,
// so cardControlsLines still names it unbound and the DW-78 refusal fires.
// The fallback fires for EVERY winner/candidate without its own row —
// committed emissions included (galaga stands unrowed; its card's controls
// ride the union). With more than one table row the union is the cross-game
// byte coupling recorded at the call site: editing or reordering ANY row's
// bindings moves an unrowed id's committed card bytes.
function unionSeatKeys(seatKeys) {
  const axes = {};
  const buttons = {};
  for (const row of Object.values(seatKeys)) {
    for (const [slot, spec] of Object.entries(row?.axes ?? {})) {
      const at = (axes[slot] ??= { minus: [], plus: [] });
      for (const code of spec?.minus ?? []) if (!at.minus.includes(code)) at.minus.push(code);
      for (const code of spec?.plus ?? []) if (!at.plus.includes(code)) at.plus.push(code);
    }
    for (const [slot, codes] of Object.entries(row?.buttons ?? {})) {
      const bt = (buttons[slot] ??= []);
      for (const code of codes ?? []) if (!bt.includes(code)) bt.push(code);
    }
  }
  return { axes, buttons };
}

async function main() {
  const args = process.argv.slice(2);
  for (const flag of ["--root", "--out", "--candidate", "--op"]) {
    const i = args.indexOf(flag);
    if (i >= 0 && args[i + 1] === undefined) {
      console.error(`gen-cards: ${flag} requires a value`);
      process.exit(2);
    }
  }
  const rootIdx = args.indexOf("--root");
  const root = path.resolve(rootIdx >= 0 ? args[rootIdx + 1] : process.cwd());
  const outIdx = args.indexOf("--out");
  const outPath = path.resolve(outIdx >= 0 ? args[outIdx + 1] : path.join(root, "generated", "game-card-content.ts"));
  const candidateIdx = args.indexOf("--candidate");
  const candidateId = candidateIdx >= 0 ? args[candidateIdx + 1] : undefined;
  const opIdx = args.indexOf("--op");
  const candidateOp = opIdx >= 0 ? args[opIdx + 1] : "registered";

  // Anti-vacuous-green (the depcheck/layout-lint posture): a root with
  // neither tree verifies NOTHING.
  const hasLedger = existsSync(path.join(root, "arcade-ledger.json"));
  const hasGames = existsSync(path.join(root, "games"));
  if (!hasLedger && !hasGames) {
    console.error(`gen-cards: ${root} has neither arcade-ledger.json nor games/ — this generator verified nothing (anti-vacuous-green posture)`);
    process.exit(1);
  }

  if (candidateId !== undefined && !CANDIDATE_OPS.includes(candidateOp)) {
    console.error(`gen-cards: --op must be one of: ${CANDIDATE_OPS.join(", ")} (got ${JSON.stringify(candidateOp)})`);
    process.exit(2);
  }

  // One validator, never two. Story 3.9 candidate tier: `--candidate
  // <gameId>` splices the virtual row the append is about to land into the
  // winner scan (tools/candidate-row.mjs; the layout-lint posture) — the
  // candidate's card is composed and lettering-gated on THIS push, not the
  // next (DW-83's pre-registration tier inside the append ladder). The
  // committed path (no --candidate) is byte-identical, and the ledger is
  // never written here (AD-9: ledger-append is the only writer).
  let winners;
  if (candidateId !== undefined) {
    const built = buildCandidateRow(root, candidateId, candidateOp);
    if (built.fatal !== undefined) {
      console.error(`gen-cards: ${built.fatal}`);
      process.exit(1);
    }
    if (built.bootstrap) {
      winners = mergeCandidateWinners([], built.row);
    } else {
      const { errors, winners: committed } = validateLedger(root, built.row);
      if (errors.length > 0) {
        for (const e of errors) console.error(`gen-cards: ${e}`);
        console.error(`gen-cards: ${errors.length} ledger violation(s) — cards derive from a valid history (AD-9/AD-11)`);
        process.exit(1);
      }
      winners = mergeCandidateWinners(committed, built.row);
    }
  } else {
    const { errors, winners: committed } = validateLedger(root);
    if (errors.length > 0) {
      for (const e of errors) console.error(`gen-cards: ${e}`);
      console.error(`gen-cards: ${errors.length} ledger violation(s) — cards derive from a valid history (AD-9/AD-11)`);
      process.exit(1);
    }
    winners = committed;
  }
  const live = winners.filter((w) => w.op === "registered" || w.op === "refurbished");

  // The seat-key table, imported from the ROOT (one source law): the same
  // table the kernel routes devices through. The generator only READS it —
  // emission never touches core/ (the zero-Core-diff posture for adding a
  // Game; the table's Core home itself is adjudicated at 3.9).
  let seatKeys;
  try {
    const mod = await import(pathToFileURL(path.join(root, "core", "input", "seat-keys.ts")).href);
    if (mod.SEAT_KEYS == null || typeof mod.SEAT_KEYS !== "object") {
      console.error(`gen-cards: core/input/seat-keys.ts exports no SEAT_KEYS table — the CONTROLS block has no single source (DW-78)`);
      process.exit(1);
    }
    seatKeys = mod.SEAT_KEYS;
  } catch (err) {
    console.error(`gen-cards: core/input/seat-keys.ts unreadable: ${String(err)} — the seat-key table is the card's one CONTROLS source`);
    process.exit(1);
  }

  // Compose every winner's card, collecting citations; ANY violation dies
  // before a byte is emitted.
  const fatal = [];
  const records = [];
  for (const row of live) {
    const id = row.gameId;
    const cite = `games/${id}/manifest.json: ${id}:`;
    const manifestPath = path.join(root, "games", id, "manifest.json");
    let manifest;
    try {
      manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    } catch (err) {
      fatal.push(`${cite} live winner's Manifest unreadable: ${String(err)}`);
      continue;
    }
    if (typeof manifest.title !== "string" || manifest.title.trim() === "") {
      fatal.push(`${cite} title must be a non-empty string — the card heading has no source (AD-12)`);
      continue;
    }
    if (typeof manifest.attribution !== "string" || manifest.attribution.trim() === "") {
      fatal.push(`${cite} attribution must be a non-empty string — an Instruction Card exists to carry it (AD-24/FR-9)`);
      continue;
    }
    // Rules bytes: the bytes law lives HERE (manifest-lint proves the
    // field's shape only). CRLF-tolerant split; blank-only/empty/missing
    // asset is a pre-emission death citing id + path.
    const rulesPath = typeof manifest.rulesText === "string" ? manifest.rulesText : "";
    const rulesAbs = path.join(root, "games", id, rulesPath);
    let rulesLines = [];
    if (rulesPath === "" || !existsSync(rulesAbs)) {
      fatal.push(`games/${id}/${rulesPath || "rulesText"}: ${id}: rules asset missing — the card's rules lines have no bytes (FR-9)`);
    } else {
      rulesLines = readFileSync(rulesAbs, "utf8").split(/\r?\n/).filter((l) => l.trim() !== "");
      if (rulesLines.length === 0) {
        fatal.push(`games/${id}/${rulesPath}: ${id}: rules asset carries no non-empty line — the card's rules lines have no bytes (FR-9)`);
      } else if (rulesLines.length > CARD_RULE_LINES_MAX) {
        fatal.push(`games/${id}/${rulesPath}: ${id}: instruction card budget tripped — ${String(rulesLines.length)} rule lines exceed the ${String(CARD_RULE_LINES_MAX)}-line cap (UX-DR7)`);
      } else {
        for (const [i, line] of rulesLines.entries()) {
          if (line.length > CARD_RULE_LINE_MAX_CHARS) {
            fatal.push(`games/${id}/${rulesPath}: ${id}: instruction card budget tripped — rule line ${String(i + 1)} is ${String(line.length)} chars, past CARD_RULE_LINE_MAX_CHARS ${String(CARD_RULE_LINE_MAX_CHARS)} (UX-DR7)`);
          }
        }
      }
    }
    // CONTROLS block: derived from the seat-key table; an unbound declared
    // slot refuses generation (DW-78). Story 3.9 (DW-90): an id with NO row
    // of its own in the table (a candidate admitted with zero Core edits —
    // the seat-key table's Core home is exactly what 3.9 refuses to move)
    // falls back to the UNION of every row's bindings, first-seen per slot
    // in table order (deterministic bytes). Honest altitude, recorded at
    // review: this is CARD-level composition only. The kernel routes seat
    // keys PER gameId (the seat-track wiring reads SEAT_KEYS[gameId]), so a
    // table-unrowed game keeps the plain coin-door law at runtime — its
    // seat-binding home is the DW-90/DW-28 follow-up, not this story. The
    // union is also a cross-game byte coupling: a Core edit to ANY row's
    // bindings (e.g. moon-patrol's) moves the unrowed game's committed card
    // bytes and reddens the drift trio through no change of that game's —
    // deliberate under the zero-Core-edit ruling, recorded so the coupling
    // never surprises. A slot NO row binds still throws (the DW-78 refusal
    // is untouched). An id WITH its own row never sees the fallback —
    // committed emissions stay byte-identical (additivity).
    let controlsLines = [];
    try {
      controlsLines = cardControlsLines(id, manifest.controls ?? {}, seatKeys[id] ?? unionSeatKeys(seatKeys));
    } catch (err) {
      fatal.push(`${String(err)} — games/${id}/manifest.json controls vs core/input/seat-keys.ts`);
    }
    const record = {
      gameId: id,
      kind: "instruction-card",
      heading: manifest.title.toUpperCase(),
      rulesLines,
      controlsLines,
      attribution: manifest.attribution,
    };
    // Fit law (core/room/cards.ts model): rows x floor leading vs the
    // sheet, plus the word-too-wide case — refuse naming the rows.
    const fit = fitCardContent(record);
    if (fit.unwrappable) {
      fatal.push(`generated/game-card-content.ts: ${id}: instruction card overflow — ${unwrappableSource(record)} carries a single word past the card sheet's usable width at the typography floors (no legal wrap point; the offending source is named, not the folded row counts)`);
    } else if (fit.usedHeightM > usableHeightM()) {
      fatal.push(`generated/game-card-content.ts: ${id}: instruction card overflow — ${String(fit.headingRows + fit.bodyRows)} rows at the floor leading need ${fit.usedHeightM.toFixed(4)} m, the sheet offers ${usableHeightM().toFixed(4)} m (heading ${String(fit.headingRows)}, body ${String(fit.bodyRows)}: rules ${String(rulesLines.length)} + CONTROLS + controls ${String(controlsLines.length)} + attribution)`);
    }
    records.push(record);
  }

  // Claim-check sheets (Story 3.13/FR-18/AD-25/AD-26:235) — see the header
  // law: GATED family, one record per placement, volumeId order for byte
  // stability. The law, the pose, the text, the dimensions, and the stock
  // hex all come from the ROOT (one source law; the generator hand-copies
  // no coordinate).
  const claimSheets = [];
  let claimGateOn = false;
  {
    const lawPath = path.join(root, "core", "room", "claim-check.ts");
    const placementsPath = path.join(root, "generated", "game-placements.ts");
    if (existsSync(lawPath) && existsSync(placementsPath)) {
      claimGateOn = true;
      let law;
      let placementsMod;
      let tokens;
      try {
        law = await import(pathToFileURL(lawPath).href);
        placementsMod = await import(pathToFileURL(placementsPath).href);
        tokens = await import(pathToFileURL(path.join(root, "core", "room", "tokens.ts")).href);
      } catch (err) {
        fatal.push(`gen-cards: claim-check family unreadable: ${String(err)} — core/room/claim-check.ts, generated/game-placements.ts, and core/room/tokens.ts must all import for the sheet family (AD-25/AD-26:235)`);
      }
      if (law !== undefined && placementsMod !== undefined && tokens !== undefined) {
        if (typeof law.claimCheckSheetPose !== "function" || typeof law.CLAIM_CHECK_SHEET_TEXT !== "string" ||
            typeof law.CLAIM_CHECK_SHEET_WIDTH_M !== "number" || typeof law.CLAIM_CHECK_SHEET_HEIGHT_M !== "number" ||
            typeof law.CLAIM_CHECK_CAP_HEIGHT_M !== "number") {
          fatal.push(`gen-cards: core/room/claim-check.ts: exports no readable sheet law (claimCheckSheetPose / CLAIM_CHECK_SHEET_TEXT / the dimension floors) — the sheet family has no single source (AD-26:235)`);
        } else if (!Array.isArray(placementsMod.gamePlacements)) {
          fatal.push(`gen-cards: generated/game-placements.ts: exports no gamePlacements list — the sheet census rides placements (AD-25; run tools/gen-placements.mjs)`);
        } else if (typeof tokens.PAPER_CARD !== "number") {
          fatal.push(`gen-cards: core/room/tokens.ts: exports no PAPER_CARD token — the sheet stock hex has no source (UX-DR11)`);
        } else {
          const placed = [...placementsMod.gamePlacements].sort((a, b) => String(a?.volumeId ?? "").localeCompare(String(b?.volumeId ?? "")));
          for (const p of placed) {
            if (typeof p?.volumeId !== "string" || typeof p?.slotId !== "string") {
              fatal.push(`generated/game-placements.ts: ${String(p?.volumeId ?? "?")}: placement carries no volumeId/slotId — the claim-check sheet record joins on volumeId and poses from slotId (AD-25)`);
              continue;
            }
            const pose = law.claimCheckSheetPose(p.slotId, p.cabinetType);
            claimSheets.push({
              volumeId: p.volumeId,
              slotId: p.slotId,
              kind: "room-sign",
              stock: "paper-card",
              stockHex: tokens.PAPER_CARD,
              position: pose.position,
              facing: pose.facing,
              width: law.CLAIM_CHECK_SHEET_WIDTH_M,
              height: law.CLAIM_CHECK_SHEET_HEIGHT_M,
              capHeight: law.CLAIM_CHECK_CAP_HEIGHT_M,
              text: law.CLAIM_CHECK_SHEET_TEXT,
            });
          }
        }
      }
    }
  }
  if (fatal.length > 0) {
    for (const e of fatal) console.error(`gen-cards: ${e}`);
    console.error(`gen-cards: ${fatal.length} card violation(s) — no bytes emitted (pre-emission death posture)`);
    process.exit(1);
  }

  // Byte-stable emission: fixed template, winners in gameId order (the
  // validator's sort), fixed field order, no timestamps.
  const provenance = live.map(
    (row) => `//   winner ${row.gameId} rev ${String(row.revision)} ${row.op} ref ${row.manifestRef}`,
  );
  const emitted = `// GENERATED by tools/gen-cards.mjs — do not edit; regenerate.
// Story 3.5 (FR-9/AD-24/AD-11): the Instruction Cards the build composes
// from the winning ledger revisions — heading from Manifest.title, rules
// lines VERBATIM from the Manifest's rules asset (CRLF-tolerant read),
// CONTROLS derived from the seat service's own key table
// (core/input/seat-keys.ts — the card never advertises what the kernel
// will not route, DW-78), attribution VERBATIM from Manifest.attribution
// (AD-12: the Manifest is its single source; AD-24: attribution appears
// ONLY on instruction cards). Content rides the placements (AD-10); the
// fit at the typography floors (core/room/cards.ts) was proved pre-emission.
// Zero game-code imports (AD-1): types from core/room/cards.ts only.

// Ledger winners provenance (live winners, gameId order — regenerate to refresh):
${provenance.length > 0 ? provenance.join("\n") : "//   (no live winners — zero cards)"}
import type { CardContentRecord } from "../core/room/cards.ts";
import type { ClaimCheckSheetRecord } from "../core/room/claim-check.ts";

export const gameCardContent: readonly CardContentRecord[] = [
${records
  .map(
    (r) =>
      `  { gameId: ${JSON.stringify(r.gameId)}, kind: ${JSON.stringify(r.kind)}, heading: ${JSON.stringify(r.heading)}, rulesLines: [${r.rulesLines.map((l) => JSON.stringify(l)).join(", ")}], controlsLines: [${r.controlsLines.map((l) => JSON.stringify(l)).join(", ")}], attribution: ${JSON.stringify(r.attribution)} },`,
  )
  .join("\n")}
];

// Claim-check sheets (Story 3.13/FR-18/AD-25/AD-26:235): one stub per
// placed Cabinet, volumeId order — the pose derived through the ROOT's own
// sheet law (core/room/claim-check.ts claimCheckSheetPose; the generator
// hand-copies no coordinate), the text a member of the authored
// CLAIM_CHECK_TEXTS set, paper-card stock (UX-DR11; stockHex rides the
// PAPER_CARD token at generation time). The census joins
// generated/game-placements.ts by volumeId (AD-25: the fixture rides
// placements); ci/character-lint.mjs judges the join both directions, the
// room-sign kind, the paper-card stock, and text membership. Gated family:
// a root without the sheet law or the placement census emits the empty
// array. The mesh leg that CONSUMES these records rides scene.ts (deferred
// past this story — the record is the contract).
export const claimCheckSheets: readonly ClaimCheckSheetRecord[] = [
${claimSheets
  .map(
    (s) =>
      `  { volumeId: ${JSON.stringify(s.volumeId)}, slotId: ${JSON.stringify(s.slotId)}, kind: ${JSON.stringify(s.kind)}, stock: ${JSON.stringify(s.stock)}, stockHex: ${String(s.stockHex)}, position: { x: ${String(s.position.x)}, y: ${String(s.position.y)}, z: ${String(s.position.z)} }, facing: { x: ${String(s.facing.x)}, z: ${String(s.facing.z)} }, width: ${String(s.width)}, height: ${String(s.height)}, capHeight: ${String(s.capHeight)}, text: ${JSON.stringify(s.text)} },`,
  )
  .join("\n")}
];
`;

  mkdirSync(path.dirname(outPath), { recursive: true });
  writeFileSync(outPath, emitted, "utf8");
  // The sheet census clause prints ONLY when the family gate was active,
  // and lands at the END of the line — the clone-QA pins in card-e2e
  // (:312)/sitdown-e2e (:334) anchor the contiguous 3.5-era substring
  // "emitted N instruction card(s) from N live winner(s)", and a root
  // without the sheet law keeps that whole line byte-identical (ruling 8
  // gate law: the clone at 3.5-era HEAD never sees this clause).
  const sheetPart = claimGateOn ? ` + ${String(claimSheets.length)} claim-check sheet(s) joined to placements by volumeId` : "";
  console.log(
    `gen-cards: emitted ${String(records.length)} instruction card(s) from ${String(live.length)} live winner(s) to ${path.relative(root, outPath).replace(/\\/g, "/")} — budgets ${String(CARD_RULE_LINES_MAX)} lines x ${String(CARD_RULE_LINE_MAX_CHARS)} chars, fit at the floors proved pre-emission${sheetPart}`,
  );
}

main();
