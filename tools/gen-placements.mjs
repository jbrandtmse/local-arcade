#!/usr/bin/env node
// Story 3.4 (AD-10/AD-11): the placements generator — runs the Layout System
// (core/room/layout.ts layoutRoom) over the arcade-ledger.json history and
// the authored slot config, and freezes the answer into
// generated/game-placements.ts. Placement is therefore a PURE build-time
// function of (ledger rows in seq order + slot config): git order is never
// the arcade's order (AD-11), no placement is hand-authored (the record in
// cabinets.ts retired), and the shipped bundle carries the frozen answer —
// zero layout math at runtime (FR-16).
//
// Law legs:
// - One validator, never two: validateLedger from tools/ledger-validate.mjs
//   gates the history first; layoutRoom is then handed the rows ONLY to
//   replay their order + op, and it re-reads nothing else.
// - Refusal law (FR-17): if the history itself produces ANY refusal, the
//   generator dies with row-cited messages BEFORE writing a byte — the
//   generated file can never describe a lint-red room.
// - Byte-stable emission (registry-drift precedent): fixed template, no
//   timestamps, sorted/filter-ordered token imports, fixed field order —
//   same inputs, byte-identical output, so `node tools/gen-placements.mjs
//   && git diff --exit-code -- generated/` is a real gate.
// - AD-1: the emitted module imports NO game code — records carry gameId
//   only; the imports land on core/room type + slot-config revision +
//   tokens (a leaf triangle, never the games/ tree).
// - Candidate tier (Story 3.9, DW-83's pre-registration posture):
//   `--candidate <gameId>` (with `--op`, default registered) virtual-appends
//   the row the append ladder is about to land (law in
//   tools/candidate-row.mjs — the ci/layout-lint.mjs `--game` candidate
//   generalized): it rides validateLedger's candidate tie-check and is
//   replayed as the LAST row through the same fill law, so the not-yet-
//   registered game lands at the next free Wall Slot exactly as the
//   committed replay will after the row lands. Without --candidate the
//   committed path is byte-identical to before (additivity).

// Conventions (the ci/gate sibling law): `--root` points at a repo root and
// `--out` at the emission path; a flag without its value is a usage error
// (exit 2); citations name the row/manifest; deterministic script (AD-18),
// zero LLM, no new dependency.

import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

import { validateLedger } from "./ledger-validate.mjs";
import { buildCandidateRow, CANDIDATE_OPS } from "./candidate-row.mjs";
import { layoutRoom } from "../core/room/layout.ts";
import { GLOW_CYAN, GLOW_MARQUEE, GLOW_SITDOWN, GLOW_VIOLET } from "../core/room/tokens.ts";
import { PINBALL_SLOT_REVISION, WALL_SLOT_REVISION } from "../core/room/slot-config.ts";

// Story 3.6 (DW-85): GLOW_SITDOWN joins the token check — a sit-down
// placement's hue passes the hue->token-name check and rides the import
// line in this fixed order; the REPO census (cyan + marquee only) emits
// byte-identical bytes because the filter keeps TOKEN_NAMES order and the
// shipped history never uses the new token.
const TOKEN_NAMES = [
  ["GLOW_CYAN", GLOW_CYAN],
  ["GLOW_MARQUEE", GLOW_MARQUEE],
  ["GLOW_SITDOWN", GLOW_SITDOWN],
  ["GLOW_VIOLET", GLOW_VIOLET],
];

// The Manifest view the Layout System consumes — one loader, shared with
// ci/layout-lint.mjs (the ladder legs never re-implement each other's law).
// Returns { views: Map<gameId, {title, busy, cabinetType}>, fatal: string[] }
// for every id a claiming row (registered/refurbished) names.
export function collectManifestViews(root, rows) {
  const views = new Map();
  const fatal = [];
  const claimIds = [];
  for (const row of rows) {
    if (row.op === "registered" || row.op === "refurbished") {
      if (typeof row.gameId === "string" && !claimIds.includes(row.gameId)) {
        claimIds.push(row.gameId);
      }
    }
  }
  for (const id of claimIds) {
    const manifestPath = path.join(root, "games", id, "manifest.json");
    if (!existsSync(manifestPath)) {
      fatal.push(`games/${id}/manifest.json: a replay row names ${id} but no Manifest is on disk — the replay cannot view what to place (AD-9/AD-12)`);
      continue;
    }
    let manifest;
    try {
      manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    } catch (err) {
      fatal.push(`games/${id}/manifest.json: not valid JSON: ${String(err)}`);
      continue;
    }
    if (typeof manifest.title !== "string" || manifest.title.length === 0) {
      fatal.push(`games/${id}/manifest.json: title must be a non-empty string for placement (AD-12)`);
      continue;
    }
    if (typeof manifest.busy !== "number" || !Number.isFinite(manifest.busy)) {
      fatal.push(`games/${id}/manifest.json: busy must be a finite number for placement (AD-12)`);
      continue;
    }
    if (typeof manifest.cabinetType !== "string" || manifest.cabinetType.length === 0) {
      fatal.push(`games/${id}/manifest.json: cabinetType must be a non-empty string — the Layout System's zone/fill branch and 3.6's shell selection read it (AD-12)`);
      continue;
    }
    views.set(id, { title: manifest.title, busy: manifest.busy, cabinetType: manifest.cabinetType });
  }
  return { views, fatal };
}

function main() {
  const args = process.argv.slice(2);
  for (const flag of ["--root", "--out", "--candidate", "--op"]) {
    const i = args.indexOf(flag);
    if (i >= 0 && args[i + 1] === undefined) {
      console.error(`gen-placements: ${flag} requires a value`);
      process.exit(2);
    }
  }
  const rootIdx = args.indexOf("--root");
  const root = path.resolve(rootIdx >= 0 ? args[rootIdx + 1] : process.cwd());
  const outIdx = args.indexOf("--out");
  const outPath = path.resolve(outIdx >= 0 ? args[outIdx + 1] : path.join(root, "generated", "game-placements.ts"));
  const candidateIdx = args.indexOf("--candidate");
  const candidateId = candidateIdx >= 0 ? args[candidateIdx + 1] : undefined;
  const opIdx = args.indexOf("--op");
  const candidateOp = opIdx >= 0 ? args[opIdx + 1] : "registered";
  if (candidateId !== undefined && !CANDIDATE_OPS.includes(candidateOp)) {
    console.error(`gen-placements: --op must be one of: ${CANDIDATE_OPS.join(", ")} (got ${JSON.stringify(candidateOp)})`);
    process.exit(2);
  }

  const dieLedger = (errors) => {
    for (const e of errors) console.error(`gen-placements: ${e}`);
    console.error(`gen-placements: ${errors.length} ledger violation(s) — the placement history derives from a valid ledger (AD-9/AD-11)`);
    process.exit(1);
  };

  // One validator, never two (ledger-validate is the history's law).
  // Story 3.9 candidate tier: `--candidate <gameId>` virtual-appends the
  // row the append is about to land (tools/candidate-row.mjs; the layout-
  // lint posture) — it rides the validator's candidate tie-check and joins
  // the replay as the LAST row (the :307/:325 layout-lint pattern). The
  // bootstrap posture mirrors layout-lint: no ledger file at all + a
  // candidate = validator skipped, only `registered` legal (refused above
  // the row build). No --candidate: the committed path byte-unchanged.
  const ledgerPath = path.join(root, "arcade-ledger.json");
  let rows;
  if (candidateId !== undefined) {
    const built = buildCandidateRow(root, candidateId, candidateOp);
    if (built.fatal !== undefined) {
      console.error(`gen-placements: ${built.fatal}`);
      process.exit(1);
    }
    if (built.bootstrap) {
      rows = [built.row];
    } else {
      const { errors } = validateLedger(root, built.row);
      if (errors.length > 0) dieLedger(errors);
      rows = [...JSON.parse(readFileSync(ledgerPath, "utf8")), built.row];
    }
  } else {
    const { errors } = validateLedger(root);
    if (errors.length > 0) dieLedger(errors);
    // Rows in seq order = the history to replay (validateLedger proved seq
    // is 1..n; read the file again only for that order — the rows are never
    // re-validated here).
    rows = JSON.parse(readFileSync(ledgerPath, "utf8"));
  }

  // Manifest views: every id a claiming row (registered/refurbished) names
  // gets its on-disk Manifest; validateLedger proved the live winners' files
  // and hashes. An unreadable Manifest for a historical id is cited, not
  // crashed on.
  const { views: manifestsById, fatal } = collectManifestViews(root, rows);
  if (fatal.length > 0) {
    for (const e of fatal) console.error(`gen-placements: ${e}`);
    console.error(`gen-placements: ${fatal.length} Manifest view violation(s) — no bytes emitted (FR-17 posture)`);
    process.exit(1);
  }

  // THE law: replay the history over the authored slot config.
  const { placements, refusals, rowOutcomes } = layoutRoom(rows, manifestsById);
  if (refusals.length > 0) {
    const slotOfRow = new Map(placements.map((p) => [p.gameId, p.slotId]));
    for (const r of refusals) {
      console.error(`gen-placements: layout refusal — ${r.gameId} (${r.reason}): ${r.detail}${slotOfRow.has(r.gameId) ? ` (a placement for the id EXISTS at ${slotOfRow.get(r.gameId)} — history inconsistency)` : ""}`);
    }
    console.error(`gen-placements: the ledger history itself produces ${refusals.length} refusal(s) — a lint-red room never gets emitted (FR-17/AD-10)`);
    process.exit(1);
  }

  // Hue -> token-name map for emission (a placement hue that is not a token
  // name would mean layoutRoom drifted from tokens.ts — cite, do not emit).
  const hueName = new Map(TOKEN_NAMES.map(([name, value]) => [value, name]));
  const fatalHue = [];
  for (const p of placements) {
    if (!hueName.has(p.hue)) fatalHue.push(`placement ${p.volumeId}: hue ${p.hue} is not a core/room/tokens.ts glow token`);
    if (!hueName.has(p.marqueeHue)) fatalHue.push(`placement ${p.volumeId}: marqueeHue ${p.marqueeHue} is not a core/room/tokens.ts glow token`);
  }
  if (fatalHue.length > 0) {
    for (const e of fatalHue) console.error(`gen-placements: ${e}`);
    process.exit(1);
  }

  // Byte-stable emission: fixed template, imports filtered to the tokens
  // actually used (fixed order), fixed record field order, no timestamps.
  const usedTokens = TOKEN_NAMES.filter(([, value]) => placements.some((p) => p.hue === value || p.marqueeHue === value)).map(([name]) => name);
  const tokenImport = usedTokens.length > 0 ? `import { ${usedTokens.join(", ")} } from "../core/room/tokens.ts";\n` : "";

  // Row-by-row provenance reads the replay's own per-row outcomes (layout
  // Room rowOutcomes — aligned by index), never an end-state guess: a
  // registered row of a since-removed id DID claim a slot at its moment;
  // a `removed` row for an id that never stood returns nothing. The emitted
  // bytes are the witness of the replay, so every label states its row's
  // truth.
  const provenance = rows.map((row, i) => {
    const rec = rowOutcomes[i];
    const claim =
      rec.outcome === "placed" ? `-> ${String(rec.slotId)}`
      : rec.outcome === "kept" ? "-> (no claim: id already standing)"
      : rec.outcome === "released" ? `-> slot ${String(rec.slotId)} returned to pool`
      : rec.outcome === "noop" ? "-> (no slot held — nothing returned)"
      : "-> refused"; // unreachable here: any refusal pre-empts emission
    return `//   row ${i + 1}: ${row.gameId} rev ${row.revision} ${row.op} ref ${row.manifestRef} ${claim}`;
  });

  const records = placements
    .map((p) => {
      const fields = [
        `volumeId: ${JSON.stringify(p.volumeId)}`,
        `slotId: ${JSON.stringify(p.slotId)}`,
        `title: ${JSON.stringify(p.title)}`,
        `screenZones: { attract: ${JSON.stringify(p.screenZones.attract)}, next: ${JSON.stringify(p.screenZones.next)}, score: [] }`,
        `hue: ${hueName.get(p.hue)}`,
        `marqueeHue: ${hueName.get(p.marqueeHue)}`,
        `gameId: ${JSON.stringify(p.gameId)}`,
      ];
      if (p.busy === true) fields.push("busy: true");
      fields.push(`cabinetType: ${JSON.stringify(p.cabinetType)}`);
      return `  { ${fields.join(", ")} },`;
    })
    .join("\n");

  const emitted = `// GENERATED by tools/gen-placements.mjs — do not edit; regenerate.
// Story 3.4 (AD-10/AD-11): the Layout System's frozen answer — the
// arcade-ledger.json history replayed over the authored Wall Slot + Pinball
// Corner slot config by core/room/layout.ts layoutRoom() at BUILD time.
// Placement is a pure function of (ledger + config), never of git order and
// never of a hand-authored record; the runtime consumes this list as-is
// (FR-16). Zero game-code imports (AD-1): records carry gameId only.
import type { CabinetPlacement } from "../core/room/layout.ts";
import { PINBALL_SLOT_REVISION, WALL_SLOT_REVISION } from "../core/room/slot-config.ts";
${tokenImport}
// PLACEMENT_SLOT_REVISION: the slot-config revision pair these bytes were
// computed against — provenance beside the bytes (AD-10).
export const PLACEMENT_SLOT_REVISION = \`\${WALL_SLOT_REVISION} + \${PINBALL_SLOT_REVISION}\`;

// Ledger replay provenance (rows in seq order — regenerate to refresh):
${provenance.length > 0 ? provenance.join("\n") : "//   (empty history — zero placements)"}
export const gamePlacements: readonly CabinetPlacement[] = [
${records}
];
`;

  mkdirSync(path.dirname(outPath), { recursive: true });
  writeFileSync(outPath, emitted, "utf8");
  console.log(
    `gen-placements: emitted ${placements.length} placement(s) from ${rows.length} ledger row(s) to ${path.relative(root, outPath).replace(/\\/g, "/")} — slot-config ${WALL_SLOT_REVISION} + ${PINBALL_SLOT_REVISION}`,
  );
}

// Importable by ci/layout-lint.mjs (collectManifestViews — one Manifest-view
// law, never two): the CLI legs run only when this file is the invoked
// script. The identity comparison runs through realpathSync on the invoked
// path (the ledger-validate idiom) so a junction/symlinked checkout still
// emits instead of silently exiting having written nothing.
if (process.argv[1] !== undefined && pathToFileURL(realpathSync(path.resolve(process.argv[1]))).href === import.meta.url) {
  main();
}
