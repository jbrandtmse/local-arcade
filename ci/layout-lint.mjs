#!/usr/bin/env node
// Story 3.4 (AD-10/FR-17): the layout L0 leg — the Layout System's refusal
// law checked at gate time, before anything expensive runs. It replays the
// committed arcade-ledger.json history through core/room/layout.ts
// layoutRoom() (THE same pure function tools/gen-placements.mjs freezes at
// build — one law, never two), and with `--game <id>` virtual-appends that
// game's candidate `registered` row: the candidate either finds a lint-
// passing slot or is refused deterministically ("room full" when the Wall
// Slot pool is exhausted, "aisle lint" when free slots exist but none
// clears AISLE_MIN_CLEARANCE). A refusal is RED here — tools/ledger-append
// runs this leg in its ladder, so a refused game never reaches the ledger
// (a red gate = game cannot be placed).
//
// Postures (the ci/gate sibling law):
// - `--root` points at a repo root; a flag without its value exits 2.
// - Anti-vacuous green: a root with neither arcade-ledger.json nor games/
//   verifies NOTHING — red (the depcheck root guard, layout edition).
// - Bootstrap: no ledger but games/ authored = empty history, GREEN with a
//   note (the Story 3.3 append-tool bootstrap posture — the first
//   registration is exactly this case; tools/ledger-append bootstraps the
//   file after this leg passes).
// - A committed history that replays with refusals is RED (tamper/rot
//   posture — the room can never enter lint-red, FR-17).
// - Citations name the row/game; deterministic script (AD-18), zero LLM.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

import { validateLedger } from "../tools/ledger-validate.mjs";
import { collectManifestViews } from "../tools/gen-placements.mjs";
import { AISLE_MIN_CLEARANCE, layoutRoom } from "../core/room/layout.ts";

const REFUSAL_HEADLINE = {
  "room-full": "room full",
  "aisle-lint": "aisle lint",
  "pinball-full": "pinball corner full",
};

function main() {
  const args = process.argv.slice(2);
  for (const flag of ["--root", "--game"]) {
    const i = args.indexOf(flag);
    if (i >= 0 && args[i + 1] === undefined) {
      console.error(`layout-lint: ${flag} requires a value`);
      process.exit(2);
    }
  }
  const rootIdx = args.indexOf("--root");
  const root = path.resolve(rootIdx >= 0 ? args[rootIdx + 1] : process.cwd());
  const gameIdx = args.indexOf("--game");
  const game = gameIdx >= 0 ? args[gameIdx + 1] : undefined;

  // The candidate id is shape-checked like the ledger's own row law and the
  // append tool's: a path-escape or upper-case id is a usage error, not a
  // verdict on a game the ledger could never carry.
  const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  if (game !== undefined && !KEBAB.test(game)) {
    console.error(`layout-lint: --game must be a kebab-case game id, got ${JSON.stringify(game)}`);
    process.exit(2);
  }
  // The row tools/ledger-append WOULD add for the candidate — same row law
  // (op registered), not yet in the file. Schema is manifest-lint's leg
  // (earlier in the ladder); its Manifest is viewed through the ONE
  // Manifest-view law (collectManifestViews), never a weaker local copy.
  const candidateRow = game === undefined ? undefined : { gameId: game, op: "registered" };

  const ledgerPath = path.join(root, "arcade-ledger.json");
  const gamesDir = path.join(root, "games");
  const hasLedger = existsSync(ledgerPath);
  const hasGames = existsSync(gamesDir);
  if (!hasLedger && !hasGames) {
    console.error(`layout-lint: ${root} has neither arcade-ledger.json nor games/ — this leg verified nothing (anti-vacuous-green posture)`);
    process.exit(1);
  }

  if (hasLedger) {
    const { errors } = validateLedger(root);
    if (errors.length > 0) {
      for (const e of errors) console.error(`layout-lint: ${e}`);
      console.error(`layout-lint: ${errors.length} ledger violation(s) — placement replays only a valid history (AD-9/AD-11)`);
      process.exit(1);
    }
  }

  // Rows in seq order — replayed, never re-validated (validateLedger is the
  // one validator, AD-9).
  const rows = hasLedger ? JSON.parse(readFileSync(ledgerPath, "utf8")) : [];
  // Views for the committed rows AND the candidate row run through the ONE
  // Manifest-view law (collectManifestViews — the ladder legs never
  // re-implement each other's field checks, and the candidate is held to
  // exactly what the generator will demand at build).
  const { views, fatal } = collectManifestViews(root, candidateRow ? [...rows, candidateRow] : rows);
  if (fatal.length > 0) {
    for (const e of fatal) console.error(`layout-lint: ${e}`);
    console.error(`layout-lint: ${fatal.length} Manifest view violation(s)`);
    process.exit(1);
  }

  // The COMMITTED history replays FIRST, unfiltered: a history that refuses
  // anything is red on its own — the generated room can never describe a
  // lint-red layout (FR-17). This must precede any candidate verdict, and
  // never by id-filtered subtraction: a committed refusal that happens to
  // name the candidate's own id is still a rot signal (the masking filter
  // once hid exactly that).
  const history = layoutRoom(rows, views);
  if (history.refusals.length > 0) {
    for (const r of history.refusals) {
      console.error(`layout-lint: committed history refuses ${r.gameId} (${REFUSAL_HEADLINE[r.reason] ?? r.reason}): ${r.detail}`);
    }
    console.error(`layout-lint: the committed history replays lint-RED — the ledger/Manifest pair has drifted or a slot config changed under it (AD-10/FR-17)`);
    process.exit(1);
  }

  if (game === undefined) {
    const note = hasLedger ? "" : " (no ledger yet — empty history; the first registration bootstraps it, Story 3.3 posture)";
    const listing = history.placements.map((p) => `${p.slotId} ${p.gameId}`).join(", ") || "none";
    console.log(`layout-lint: arcade-ledger.json replays lint-GREEN — ${history.placements.length} placement(s): ${listing}; aisle law ${AISLE_MIN_CLEARANCE} m holds for every front plane${note}`);
    return;
  }

  // Green history — now the candidate verdict: the same replay with the
  // virtual row appended.
  const { placements, refusals } = layoutRoom([...rows, candidateRow], views);
  const placed = placements.find((p) => p.gameId === game);
  if (placed !== undefined) {
    // The standing note states what the REPLAY shows: the id held a slot at
    // the end of the committed history. Deriving it from the row list lies
    // when the id's earlier claim was itself refused or its machine removed.
    const reNote = history.placements.some((p) => p.gameId === game) ? " — id already stands, keeps its slot (machines never move, AD-10)" : "";
    console.log(`layout-lint: ${game} PLACES at ${placed.slotId} (aisle clearance >= ${AISLE_MIN_CLEARANCE} m GREEN)${reNote}`);
    return;
  }
  const refusal = refusals.find((r) => r.gameId === game);
  if (refusal !== undefined) {
    console.error(`layout-lint: ${game} REFUSED — ${REFUSAL_HEADLINE[refusal.reason] ?? refusal.reason}: ${refusal.detail}`);
    console.error(`layout-lint: ${game} cannot be placed — the append stops here and the ledger is never touched (red gate = game cannot be placed; FR-17)`);
    process.exit(1);
  }
  // Unreachable: layoutRoom accounts every claiming row as placed or
  // refused; landing here means the law itself broke — fail loud, never green.
  console.error(`layout-lint: ${game} vanished from the replay — layoutRoom accounted neither a placement nor a refusal (law violation, report this)`);
  process.exit(1);
}

main();
