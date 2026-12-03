#!/usr/bin/env node
// AD-9 ledger validator (Story 3.3): validates the repo-root arcade-ledger.json
// at every build (AD-9/AD-11 — the build consumes the winning revision per id;
// git order is never the arcade's order record). Row law: rows carry EXACTLY
// {gameId, seq, revision, manifestRef, op} with op ∈ registered|refurbished|
// removed; seq strictly increasing from 1 (row i carries seq i+1 — a gap is a
// deleted row, i.e. tamper); revision strictly increasing per id with no
// duplicate (gameId, revision) — one winner per id, the highest revision;
// manifestRef is the 64-hex sha256 over the CANONICAL JSON form (parse →
// recursive key sort → stable stringify) of the winner's manifest bytes, so a
// CRLF/LF checkout difference never false-reds while content drift and tamper
// always do (the hermeticity law). `seed` lives ONLY in the Manifest (AD-9).
// A `removed` winner is legal and carries no live manifest obligation.
// Story 3.8 (DW-86): the op-history TIE — a `refurbished`/`removed` row is
// legal only for an id STANDING at its moment (a prior `registered`/
// `refurbished` row whose `removed` has not landed). A not-standing id has no
// slot, so honoring such a row would let op history do what AD-10 forbids
// outright (fall through the fill scan and claim a fresh slot). The tie also
// applies to an optional `candidate` row { gameId, op } the caller is about to
// append; a `refurbished` candidate skips that id's committed live winner's
// manifest-OBLIGATION block (existence, parse, re-hash — the re-hash is what
// legitimately lags while the edit is in flight; the caller tiers hold the
// file itself, see the winner-loop comment), while every other live winner
// stays strictly re-hashed and a `removed` candidate exempts nothing (the
// departing build's files must stand until the row lands — row first, then
// delete). The exported validateLedger(root) is imported by
// tools/gen-registry.mjs — one validator, never two.
// Conventions (the ci/gate sibling law): `--root` points at a repo root, a
// flag without its value is a usage error (exit 2), a missing ledger file is
// RED (build tamper posture — never a vacuous green), an EMPTY ledger is green
// with zero winners (the Story 1.1 empty-registry posture); citations are
// row-indexed. Deterministic script (AD-18), zero LLM, no new dependency.

import { existsSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX64 = /^[0-9a-f]{64}$/;
const OPS = ["registered", "refurbished", "removed"];
const ROW_KEYS = ["gameId", "seq", "revision", "manifestRef", "op"];

// Canonical JSON form (Decided-in-stage): parse → recursively key-sort →
// stable stringify. A raw-bytes hash would false-red across CRLF/LF checkouts;
// content drift and tamper are what the hash must catch, formatting churn is
// not content.
export function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = canonicalize(value[key]);
    return out;
  }
  return value;
}

// sha256 hex over the canonical JSON of a manifest text (throws on invalid
// JSON — callers cite it).
export function manifestRef(manifestText) {
  return createHash("sha256").update(JSON.stringify(canonicalize(JSON.parse(manifestText))), "utf8").digest("hex");
}

// The one ledger validator. Returns { errors: string[], winners: row[] } —
// winners are the highest-revision row per id, sorted by id; errors are
// row-indexed citation lines (no script prefix: the CLI adds `ledger-validate:`,
// and gen-registry adds its own).
export function validateLedger(root, candidate) {
  const errors = [];
  const winners = new Map(); // gameId -> { row, index }
  const standing = new Map(); // gameId -> id stands at this point in the replay (DW-86 tie)
  const ledgerPath = path.join(root, "arcade-ledger.json");
  if (!existsSync(ledgerPath)) {
    errors.push("arcade-ledger.json: no ledger file at the repo root — the registration history IS the arcade's order record; a missing ledger is build tamper posture, never a vacuous green (AD-9)");
    return { errors, winners: [] };
  }
  let rows;
  try {
    rows = JSON.parse(readFileSync(ledgerPath, "utf8"));
  } catch (err) {
    errors.push(`arcade-ledger.json: not valid JSON: ${String(err)}`);
    return { errors, winners: [] };
  }
  if (!Array.isArray(rows)) {
    errors.push("arcade-ledger.json: ledger must be a JSON array of rows {gameId, seq, revision, manifestRef, op} (AD-9)");
    return { errors, winners: [] };
  }
  const lastRev = new Map();
  for (const [i, row] of rows.entries()) {
    const cite = `arcade-ledger.json row ${i}`;
    if (typeof row !== "object" || row === null || Array.isArray(row)) {
      errors.push(`${cite}: each ledger row must be a JSON object (AD-9)`);
      continue;
    }
    // Exact key set — a planted extra field or a missing one is tamper-shaped
    // (the gen-registry entry-indexed error law, ledger edition).
    for (const key of Object.keys(row)) {
      if (!ROW_KEYS.includes(key)) {
        errors.push(`${cite}: unknown row field ${JSON.stringify(key)} (ledger rows carry exactly: gameId, seq, revision, manifestRef, op — AD-9)`);
      }
    }
    for (const key of ROW_KEYS) {
      if (!(key in row)) errors.push(`${cite}: missing row field ${JSON.stringify(key)} (AD-9)`);
    }
    const id = typeof row.gameId === "string" ? row.gameId : "";
    const named = id ? `${cite} (${id})` : cite;
    if (typeof row.gameId !== "string" || !KEBAB.test(row.gameId)) {
      errors.push(`${cite}: gameId must be kebab-case, got ${JSON.stringify(row.gameId)}`);
    }
    // seq: row i (0-based) must carry seq i+1 — strictly increasing from 1,
    // no gaps (a gap means a row was deleted from an append-only history).
    if (row.seq !== i + 1) {
      errors.push(`${named}: seq must be exactly ${i + 1} — rows are strictly append-only, seq strictly increasing from 1 with no gaps (a deleted row is tamper; AD-9), got ${JSON.stringify(row.seq)}`);
    }
    const prev = lastRev.get(row.gameId);
    if (!Number.isInteger(row.revision) || row.revision < 1) {
      errors.push(`${named}: revision must be an integer >= 1, got ${JSON.stringify(row.revision)}`);
    } else if (prev === undefined) {
      lastRev.set(row.gameId, row.revision);
      winners.set(row.gameId, { row, index: i });
    } else if (row.revision === prev) {
      errors.push(`${named}: duplicate (gameId, revision) ${String(row.revision)} — two rows at the same revision split the winner; revision strictly increases per id (AD-9)`);
    } else if (row.revision < prev) {
      errors.push(`${named}: revision must strictly increase per id (got ${String(row.revision)} after revision ${prev}) — the highest revision wins (AD-9)`);
    } else {
      lastRev.set(row.gameId, row.revision);
      winners.set(row.gameId, { row, index: i });
    }
    if (!OPS.includes(row.op)) {
      errors.push(`${named}: op must be one of: ${OPS.join(", ")} (got ${JSON.stringify(row.op)}; the vocabulary is pinned — AD-9)`);
    } else if (typeof row.gameId === "string") {
      // DW-86 op-history tie (Story 3.8): a `refurbished`/`removed` row is
      // legal only while the id stands — a prior `registered`/`refurbished`
      // row whose `removed` has not landed. A not-standing id has no slot,
      // so honoring such a row would smuggle a relocation through op history
      // (fall through layoutRoom's fill scan onto a fresh slot). Refuse, not
      // replace (AD-9 same-id-same-slot; AD-10 never-move).
      if (row.op === "registered") {
        standing.set(row.gameId, true);
      } else if (!standing.get(row.gameId)) {
        errors.push(`${named}: op "${String(row.op)}" for a not-standing id — the id has no standing registered/refurbished row at seq ${String(row.seq)}, so it has no slot to refurbish or release (the op-history tie — DW-86; AD-9/AD-10)`);
      } else if (row.op === "removed") {
        standing.set(row.gameId, false);
      }
    }
    if (typeof row.manifestRef !== "string" || !HEX64.test(row.manifestRef)) {
      errors.push(`${named}: manifestRef must be a 64-char lowercase-hex sha256, got ${JSON.stringify(row.manifestRef)} (AD-9)`);
    }
  }
  // Winner manifest obligations (live winners only — a `removed` winner has no
  // live manifest; its id simply leaves the room): the Manifest exists, parses,
  // and its canonical-JSON hash equals the row's manifestRef.
  const refurbishEditInFlight = candidate !== undefined && candidate.op === "refurbished" && typeof candidate.gameId === "string";
  for (const { row, index } of winners.values()) {
    if (row.op === "removed") continue;
    // A `refurbished` candidate for this id means the Manifest edit is IN
    // FLIGHT (the new row, not yet appended, carries the new hash) — this
    // id's committed live winner SKIPS THE WHOLE obligation block (file
    // exists, parse, re-hash): the re-hash is what legitimately lags, and
    // every caller that passes this candidate holds the on-disk file to
    // the rest itself — layout-lint's collectManifestViews view law reds
    // a claim candidate (registered OR refurbished) whose Manifest is gone
    // or unparseable, and the append ladder's manifest-lint leg plus this
    // tool's own Manifest read die before any row lands. Every other live
    // winner, and a `removed` candidate's, stays strictly checked.
    if (refurbishEditInFlight && row.gameId === candidate.gameId) continue;
    // A non-string gameId is already cited by the row-shape law above; its
    // manifest-path obligation is undefined — walking it into path.join here
    // would turn the clean row-indexed red into an uncaught TypeError stack.
    if (typeof row.gameId !== "string") continue;
    const cite = `arcade-ledger.json row ${index} (${row.gameId})`;
    const manifestPath = path.join(root, "games", row.gameId, "manifest.json");
    if (!existsSync(manifestPath)) {
      errors.push(`${cite}: live winner has no games/${row.gameId}/manifest.json — the Manifest is the winner's obligation; seed/controls live only there (AD-9/AD-12)`);
      continue;
    }
    let ref;
    try {
      ref = manifestRef(readFileSync(manifestPath, "utf8"));
    } catch (err) {
      errors.push(`${cite}: games/${row.gameId}/manifest.json is not valid JSON: ${String(err)}`);
      continue;
    }
    if (ref !== row.manifestRef) {
      errors.push(`${cite}: manifestRef does not match sha256 of games/${row.gameId}/manifest.json canonical JSON — row carries ${row.manifestRef}, manifest hashes to ${ref}; content drift/tamper with no new row (AD-9)`);
    }
  }
  // The tie mirrors at the candidate tier (Story 3.8): the tool may be
  // invoked standalone, so the virtual-appended candidate is tied too.
  if (candidate !== undefined) {
    const cid = typeof candidate.gameId === "string" ? candidate.gameId : "";
    const cite = `candidate row${cid ? ` (${cid})` : ""}`;
    if (typeof candidate.gameId !== "string" || !KEBAB.test(candidate.gameId)) {
      errors.push(`${cite}: gameId must be kebab-case, got ${JSON.stringify(candidate.gameId)}`);
    }
    if (!OPS.includes(candidate.op)) {
      errors.push(`${cite}: op must be one of: ${OPS.join(", ")} (got ${JSON.stringify(candidate.op)}; the vocabulary is pinned — AD-9)`);
    } else if (candidate.op !== "registered" && typeof candidate.gameId === "string" && !standing.get(candidate.gameId)) {
      errors.push(`${cite}: op "${String(candidate.op)}" for a not-standing id — the committed history leaves the id with no standing registered/refurbished row, so it has no slot to refurbish or release (the op-history tie — DW-86; AD-9/AD-10)`);
    }
  }
  return {
    errors,
    winners: [...winners.values()]
      .map((w) => w.row)
      .sort((a, b) => (a.gameId < b.gameId ? -1 : a.gameId > b.gameId ? 1 : 0)),
  };
}

function main() {
  const args = process.argv.slice(2);
  const rootIdx = args.indexOf("--root");
  if (rootIdx >= 0 && args[rootIdx + 1] === undefined) {
    console.error("ledger-validate: --root requires a value (the repo root whose arcade-ledger.json is validated)");
    process.exit(2);
  }
  const root = path.resolve(rootIdx >= 0 ? args[rootIdx + 1] : process.cwd());
  const { errors, winners } = validateLedger(root);
  if (errors.length > 0) {
    for (const e of errors) console.error(`ledger-validate: ${e}`);
    console.error(`ledger-validate: ${errors.length} ledger violation(s) (AD-9)`);
    process.exit(1);
  }
  const live = winners.filter((w) => w.op !== "removed");
  console.log(
    `ledger-validate: arcade-ledger.json GREEN — ${winners.length} winner(s), ${live.length} live: ${live.map((w) => `${w.gameId} rev ${w.revision}`).join(", ") || "none"}`,
  );
}

// Importable by tools/gen-registry.mjs (one validator, never two): the CLI
// legs run only when this file is the invoked script, not when imported.
// The identity comparison runs through realpathSync on the invoked path:
// Node resolves import.meta.url through the real path, so an invoked path
// that differs from it (a junction/symlinked checkout) must still match —
// comparing the raw invoked path here would silently skip main() and exit
// 0 having validated nothing, the one vacuous green this tool exists to
// refuse (AD-9 tamper posture).
if (process.argv[1] !== undefined && pathToFileURL(realpathSync(path.resolve(process.argv[1]))).href === import.meta.url) {
  main();
}
