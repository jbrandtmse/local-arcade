#!/usr/bin/env node
// Story 3.9 (DW-83's pre-registration tier): the `--candidate <gameId>` law
// shared by the three census generators (tools/gen-registry.mjs,
// tools/gen-placements.mjs, tools/gen-cards.mjs) and the append ladder. A
// candidate is a VIRTUAL ledger row — the row tools/ledger-append.mjs is
// about to land — spliced into the winner scan / history replay BEFORE
// emission, so the generators can gate and describe a not-yet-registered
// game (the ci/layout-lint.mjs `--game` candidate posture, generalized).
//
// The row carries the ledger's EXACT key set {gameId, seq, revision,
// manifestRef, op}: seq = committed last seq + 1, revision = per-id max + 1
// (0 -> 1), manifestRef = manifestRef() over the CURRENT on-disk Manifest —
// the same bytes the append will hash when the row lands, and the validator's
// candidate tie-check (ledger-validate.mjs :191-202) stays the ONE op-history
// law; the generators add no second tie.
//
// Law:
// - Committed-path additivity: the tier runs ONLY when --candidate was
//   passed; without it every generator behaves byte-identically to before.
// - The candidate NEVER touches arcade-ledger.json — ledger-append.mjs is
//   and stays the ledger's only writer (AD-9 append law).
// - Bootstrap posture mirrors ci/layout-lint.mjs: no ledger file at all + a
//   candidate = the validator is skipped (there is no history to validate)
//   and only `registered` is legal — a `refurbished`/`removed` candidate for
//   a not-standing id refuses with the DW-86 op-history tie.
// - Merge law: the candidate REPLACES the committed winner for its id (a
//   refurbish never double-adds its entry); a `removed` candidate drops it.
// Deterministic (AD-18), zero LLM, no new dependency.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { manifestRef } from "./ledger-validate.mjs";

export const CANDIDATE_OPS = ["registered", "refurbished", "removed"];

/**
 * Build the virtual candidate row. Returns { row, bootstrap } or
 * { fatal } — a citation line WITHOUT a script prefix (each caller prints
 * it with its own generator prefix).
 */
export function buildCandidateRow(root, gameId, op = "registered") {
  const cite = `candidate row (${gameId})`;
  let ref;
  try {
    ref = manifestRef(readFileSync(path.join(root, "games", gameId, "manifest.json"), "utf8"));
  } catch (err) {
    return { fatal: `${cite}: games/${gameId}/manifest.json unreadable — the candidate's manifestRef is the hash of the CURRENT on-disk Manifest, the bytes the append will land when the row lands: ${String(err)}` };
  }
  const ledgerPath = path.join(root, "arcade-ledger.json");
  const bootstrap = !existsSync(ledgerPath);
  let committed = [];
  if (!bootstrap) {
    try {
      const parsed = JSON.parse(readFileSync(ledgerPath, "utf8"));
      if (Array.isArray(parsed)) committed = parsed;
    } catch {
      // Lenient by design: this read only computes seq/revision. An
      // unparseable history is cited by the validator leg the caller runs —
      // no generator emits a byte before those errors pre-empt it.
    }
  }
  if (bootstrap && op !== "registered") {
    return { fatal: `${cite}: op "${op}" for a not-standing id — no committed history exists at all, so the id has no slot to ${op === "refurbished" ? "refurbish" : "release"} (the op-history tie — DW-86; AD-9/AD-10)` };
  }
  let seq = 1;
  for (const row of committed) {
    if (Number.isInteger(row?.seq)) seq = Math.max(seq, row.seq + 1);
  }
  let topRevision = 0;
  for (const row of committed) {
    if (row?.gameId === gameId && Number.isInteger(row.revision)) topRevision = Math.max(topRevision, row.revision);
  }
  return { row: { gameId, seq, revision: topRevision + 1, manifestRef: ref, op }, bootstrap };
}

/**
 * The winner scan with the candidate spliced in: the committed winners with
 * the candidate id's entry REPLACED by the virtual row (never double-added;
 * a `removed` candidate drops the id), re-sorted by gameId — the validator's
 * winner order, so committed-path emissions and candidate-path emissions
 * share one ordering law.
 */
export function mergeCandidateWinners(winners, candidateRow) {
  const merged = winners.filter((w) => w.gameId !== candidateRow.gameId);
  if (candidateRow.op !== "removed") merged.push(candidateRow);
  merged.sort((a, b) => (a.gameId < b.gameId ? -1 : a.gameId > b.gameId ? 1 : 0));
  return merged;
}
