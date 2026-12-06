#!/usr/bin/env node
// Story 3.4 (AD-10/FR-17): the layout L0 leg — the Layout System's refusal
// law checked at gate time, before anything expensive runs. It replays the
// committed arcade-ledger.json history through core/room/layout.ts
// layoutRoom() (THE same pure function tools/gen-placements.mjs freezes at
// build — one law, never two), and with `--game <id>` virtual-appends that
// game's candidate row, op from `--op <registered|refurbished|removed>`
// (Story 3.8; default `registered`): a `registered` candidate either finds a
// lint-passing slot or is refused deterministically ("room full" when the
// Wall Slot pool is exhausted, "aisle lint" when free slots exist but none
// clears AISLE_MIN_CLEARANCE); a `refurbished` candidate for a standing id
// claims NOTHING — the replay shows it keeping its slot at the SAME slotId;
// a `removed` candidate RELEASES its slot to the fill pool. The DW-86
// op-history tie applies to the virtual candidate too (this tool may be
// invoked standalone): a `refurbished`/`removed` candidate for a not-standing
// id is refused with the tie citation. A refusal is RED here —
// tools/ledger-append runs this leg in its ladder, so a refused game never
// reaches the ledger (a red gate = game cannot be placed).
//
// Postures (the ci/gate sibling law):
// - `--root` points at a repo root; a flag without its value exits 2.
// - `--slot-config <path>` (Story 3.16, DW-87): a scratch slot-config
//   JSON ({wallSlots?, pinballSlots?} — the pure-data records of
//   core/room/slot-config.ts:30–42/:105–115) fed VERBATIM into
//   layoutRoom's EXISTING opts seam (core/room/layout.ts:287–291) at
//   BOTH the history and the candidate replay. Placement law never
//   changes — the seam feeds inputs, not decisions (AD-10 purity);
//   absent keys keep the authored pool, and a no-flag invocation is
//   byte-identical to today. A missing file, unparseable JSON, a
//   non-object document, a non-array pool, an unknown top-level key, an
//   unknown flag (of ANY dash shape — argv is classified positionally,
//   so a single-dash typo or a stray positional argument exits 2 NAMED
//   too, and a flag taken as another flag's value is refused as the
//   value problem it is), a value flag given twice, a slot record
//   outside the shape layoutRoom READS (non-empty id, integer index,
//   finite center, axis-unit facing, positive footprint dimensions —
//   WallSlot's wall label is never read and never validated), or a slot
//   id repeated in the document OR against the authored pool the
//   document does not override (layoutRoom keys ids as ONE last-write
//   map across both pools, authored records included)
//   exits 2 NAMED (operator error like the other flags), never a verdict
//   — the seam refuses garbage instead of feeding it to the pure
//   function.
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
import { PINBALL_SLOTS, wallSlots } from "../core/room/slot-config.ts";

const REFUSAL_HEADLINE = {
  "room-full": "room full",
  "aisle-lint": "aisle lint",
  "pinball-full": "pinball corner full",
};

function main() {
  const args = process.argv.slice(2);
  const FLAGS = ["--root", "--game", "--op", "--slot-config"];
  // argv is classified POSITIONALLY (CR 3.16 cr-2: the prefix+indexOf
  // posture misread a value that looks like a flag as an unknown flag,
  // silently ignored single-dash typos and stray positionals — the same
  // authored-pool drift the unknown-key guard refuses at the JSON tier —
  // and took a flag as another flag's VALUE, resolving the weird
  // "./--game" root into a verdict-shaped exit instead of named usage):
  // every token is a known flag or exactly one consumed value.
  const values = new Map();
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!a.startsWith("-")) {
      console.error(`layout-lint: unexpected argument ${JSON.stringify(a)} — every argument is one of ${FLAGS.join(" ")} with one value each`);
      process.exit(2);
    }
    if (!FLAGS.includes(a)) {
      // A typo'd flag (of any dash shape: -slot-conf, --slot-conf) would
      // otherwise be silently ignored — an authored-pool verdict handed
      // back while the operator believes the override is in force.
      console.error(`layout-lint: unknown flag ${JSON.stringify(a)} — the flags are: ${FLAGS.join(" ")}`);
      process.exit(2);
    }
    if (values.has(a)) {
      // A value flag given twice silently keeps only the first occurrence
      // — the operator's second intent drops out (the same half-override
      // class the unknown-key guard refuses at the JSON tier). Refuse the
      // operator, NAMED. (CR 3.16 witness; cr-2: the guard binds ALL FOUR
      // value flags, and the usage legs now walk each — a --slot-config-
      // only witness let the generic half ship unpinned.)
      console.error(`layout-lint: ${a} given more than once — one value per flag per run (the first would silently win)`);
      process.exit(2);
    }
    const v = args[i + 1];
    if (v === undefined) {
      console.error(`layout-lint: ${a} requires a value`);
      process.exit(2);
    }
    if (v.startsWith("-")) {
      // A value that looks like a flag is a MISSING value (`--root
      // --game mini`): refuse it NAMED as the flag's value problem —
      // never diagnose the value as a flag, never resolve "./--game".
      console.error(`layout-lint: ${a} value looks like a flag: ${JSON.stringify(v)} — a value is a path or id, never a flag`);
      process.exit(2);
    }
    values.set(a, v);
    i += 1;
  }
  const root = path.resolve(values.get("--root") ?? process.cwd());
  const game = values.get("--game");
  const hasOp = values.has("--op");
  const op = values.get("--op") ?? "registered";

  // The candidate id is shape-checked like the ledger's own row law and the
  // append tool's: a path-escape or upper-case id is a usage error, not a
  // verdict on a game the ledger could never carry.
  const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  if (game !== undefined && !KEBAB.test(game)) {
    console.error(`layout-lint: --game must be a kebab-case game id, got ${JSON.stringify(game)}`);
    process.exit(2);
  }
  // Story 3.8: the candidate op rides the ledger's own op vocabulary —
  // anything else is a usage error; `--op` without `--game` describes no
  // candidate (the whole-tree replay posture has no row to tie).
  if (game === undefined && hasOp) {
    console.error("layout-lint: --op requires --game (the op describes the virtual candidate row)");
    process.exit(2);
  }
  const OPS = ["registered", "refurbished", "removed"];
  if (!OPS.includes(op)) {
    console.error(`layout-lint: --op must be one of: ${OPS.join(", ")}, got ${JSON.stringify(op)}`);
    process.exit(2);
  }
  // Story 3.16 (DW-87): the --slot-config override seam (head comment
  // above). The parsed JSON is the layoutRoom opts object itself — the
  // two pool keys are passed verbatim (absent key = authored pool), so
  // the seam feeds the PURE function's inputs and touches no placement
  // law (AD-10). Usage errors exit 2 NAMED, before any verdict.
  const slotOpts = {};
  if (values.has("--slot-config")) {
    const slotPath = path.resolve(values.get("--slot-config"));
    if (!existsSync(slotPath)) {
      console.error(`layout-lint: --slot-config file not found: ${slotPath}`);
      process.exit(2);
    }
    let slotDoc;
    try {
      slotDoc = JSON.parse(readFileSync(slotPath, "utf8"));
    } catch (err) {
      console.error(`layout-lint: --slot-config ${slotPath} is not parseable JSON: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(2);
    }
    if (slotDoc === null || typeof slotDoc !== "object" || Array.isArray(slotDoc)) {
      console.error(`layout-lint: --slot-config ${slotPath} must be a JSON object with optional wallSlots/pinballSlots arrays (the slot-config.ts record shapes)`);
      process.exit(2);
    }
    for (const key of Object.keys(slotDoc)) {
      if (key !== "wallSlots" && key !== "pinballSlots") {
        // A typo'd key (`wall_slots`, `wallSlot`) would silently keep the
        // authored pool while the operator believes the override is in
        // force — the gate would then hand back an authored-config verdict
        // with no hint. Refuse the operator, NAMED, never verdict silently.
        console.error(`layout-lint: --slot-config has unknown key ${JSON.stringify(key)} — only wallSlots/pinballSlots are read (omit a key to keep the authored pool)`);
        process.exit(2);
      }
    }
    const isXY = (v) =>
      v !== null && typeof v === "object" && !Array.isArray(v) &&
      typeof v.x === "number" && Number.isFinite(v.x) &&
      typeof v.z === "number" && Number.isFinite(v.z);
    // Slot ids are ONE id-space across both pools: layoutRoom builds a
    // single slotById map over [...wallPool, ...pinPool] (layout.ts:298)
    // and the ownerBySlot claims span pools (:369). A duplicate — within
    // one pool or across pools — last-writes phantom geometry into that
    // map, the silently-wrong verdict this family refuses. (CR 3.16: the
    // per-key Set let cross-pool duplicates through on a "separate maps"
    // premise the subject contradicts.)
    const seenIds = new Set();
    // CR 3.16 cr-2: the authored pool of a key the document does NOT
    // override rides into that same map (slotOpts keeps the key absent →
    // layout.ts falls back to the authored records). So the visible
    // id-space for a PARTIAL override includes the untouched authored
    // ids: a wallSlots-only document may not reuse P0–P2 (and a
    // pinballSlots-only one may not reuse B/L/R). Seed the guard with
    // the authored records of every omitted key — otherwise the dup
    // guard sees only the document and the last-write phantom ships.
    if (slotDoc.wallSlots === undefined) {
      for (const s of wallSlots) seenIds.add(s.id);
    }
    if (slotDoc.pinballSlots === undefined) {
      for (const s of PINBALL_SLOTS) seenIds.add(s.id);
    }
    for (const key of ["wallSlots", "pinballSlots"]) {
      if (slotDoc[key] !== undefined) {
        if (!Array.isArray(slotDoc[key])) {
          console.error(`layout-lint: --slot-config ${key} must be an array of slot records (omit the key to keep the authored pool)`);
          process.exit(2);
        }
        for (const s of slotDoc[key]) {
          // Records are fed VERBATIM to layoutRoom, which reads id/index/
          // center/facing/footprint (layout.ts envelope :165–177, fill
          // :368–375): a non-record or a field-less one is an operator
          // error wearing either a TypeError stack or a NaN-envelope
          // aisle refusal — both are verdict-shaped garbage. Refuse at 2.
          const shaped =
            s !== null && typeof s === "object" && !Array.isArray(s) &&
            typeof s.id === "string" && s.id.length > 0 &&
            Number.isInteger(s.index) &&
            isXY(s.center) && isXY(s.facing) &&
            // envelope/aisleClearance branch on Math.abs(facing.x) === 1
            // (layout.ts:166, :184): a diagonal or zero facing would be
            // misclassified onto the wrong axis — a wrong verdict, not a
            // refusal. The authored pools are all axis-unit {±1,0}/{0,±1}.
            (Math.abs(s.facing.x) === 1 ? s.facing.z === 0 : s.facing.x === 0 && Math.abs(s.facing.z) === 1) &&
            s.footprint !== null && typeof s.footprint === "object" && !Array.isArray(s.footprint) &&
            // A zero or negative footprint dimension inverts/collapses the
            // envelope AABB (layout.ts:167–168) — phantom free corridors,
            // never a named exit.
            typeof s.footprint.alongWall === "number" && Number.isFinite(s.footprint.alongWall) && s.footprint.alongWall > 0 &&
            typeof s.footprint.depth === "number" && Number.isFinite(s.footprint.depth) && s.footprint.depth > 0;
          if (!shaped) {
            console.error(`layout-lint: --slot-config ${key} holds a record outside the slot-config.ts shape — exactly the fields layoutRoom READS: non-empty id, integer index, finite center/facing {x,z}, axis-unit facing ({±1,0} or {0,±1}), POSITIVE footprint {alongWall,depth} (the WallSlot wall label is never read; PinballSlot has none) — records feed layoutRoom verbatim, never a verdict`);
            process.exit(2);
          }
          if (seenIds.has(s.id)) {
            console.error(`layout-lint: --slot-config ${key} repeats slot id ${JSON.stringify(s.id)} — slot ids are ONE last-write space across BOTH pools INCLUDING the authored pool a partial override does not mention (layout.ts slotById keys the fallback records too), a duplicate anywhere is a silently wrong verdict`);
            process.exit(2);
          }
          seenIds.add(s.id);
        }
        slotOpts[key] = slotDoc[key];
      }
    }
  }
  // The row tools/ledger-append WOULD add for the candidate — same row law
  // (op from --op, Story 3.8), not yet in the file. Schema is manifest-lint's
  // leg (earlier in the ladder); its Manifest is viewed through the ONE
  // Manifest-view law (collectManifestViews), never a weaker local copy.
  const candidateRow = game === undefined ? undefined : { gameId: game, op };

  const ledgerPath = path.join(root, "arcade-ledger.json");
  const gamesDir = path.join(root, "games");
  const hasLedger = existsSync(ledgerPath);
  const hasGames = existsSync(gamesDir);
  if (!hasLedger && !hasGames) {
    console.error(`layout-lint: ${root} has neither arcade-ledger.json nor games/ — this leg verified nothing (anti-vacuous-green posture)`);
    process.exit(1);
  }

  // Story 3.8 CR (DW-86, bootstrap half of the candidate tie): the
  // validator's tie runs only over a COMMITTED history — the bootstrap
  // posture has none and skips the validator, so the candidate tier ties
  // here. No history means no standing id: a `refurbished` candidate has
  // no slot to keep and REFUSES with the tie citation (without this the
  // candidate falls through layoutRoom's fill scan onto a fresh slot —
  // relocation smuggled through op history, what the tie exists to
  // refuse). The bootstrap admits exactly one legal first row: the default
  // `registered` (green posture above); a `removed` first candidate is
  // refused by the release branch's held-slot law below.
  if (!hasLedger && candidateRow !== undefined && candidateRow.op === "refurbished") {
    console.error(`layout-lint: candidate row (${game}): op "refurbished" for a not-standing id — no committed history exists at all, so the id has no standing registered/refurbished row and no slot to refurbish (the op-history tie — DW-86; AD-9/AD-10)`);
    process.exit(1);
  }

  if (hasLedger) {
    // The candidate rides the validator call (Story 3.8): the DW-86 tie
    // applies to the virtual row too, and a refurbish's edited Manifest is
    // IN FLIGHT — its committed row's old hash legitimately lags until the
    // new row lands (the validator exempts exactly that id's re-hash).
    const { errors } = validateLedger(root, candidateRow);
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
  const history = layoutRoom(rows, views, slotOpts);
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
  const { placements, refusals } = layoutRoom([...rows, candidateRow], views, slotOpts);
  if (candidateRow.op === "removed") {
    // A `removed` candidate claims nothing — its verdict is the RELEASE:
    // the held slot returns to the fill pool (re-claimable only through a
    // later `registered` row — reclaim is fill, not relocation, AD-9/AD-10).
    const held = history.placements.find((p) => p.gameId === game);
    if (held === undefined || placements.some((p) => p.gameId === game)) {
      console.error(`layout-lint: ${game} REFUSED — a removed candidate releases no slot (the committed history holds none, or the replay still places the id): op-history tie / law violation (DW-86)`);
      process.exit(1);
    }
    console.log(`layout-lint: ${game} REMOVES — slot ${held.slotId} released to the fill pool (row splices out; the slot is indistinguishable from unfilled, AD-9)`);
    return;
  }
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
