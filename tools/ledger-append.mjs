#!/usr/bin/env node
// AD-9/FR-17 registration append tool (Story 3.3): the first MACHINE consumer
// of the gate verdict — given a game id, it runs the gate ladder present today
// as child processes (manifest-lint, lint-bans, depcheck, the Story 3.9
// generator legs — each census generator with --candidate <gameId>,
// DW-83's pre-registration tier —, layout-lint — the
// Story 3.4 placement leg: the candidate row virtual-appended must find a
// lint-passing slot, Story 3.4 —, per-game l1-gate;
// sealed-check only when <root>/dist/ exists — the contract-test skill's
// posture) and touches the ledger ONLY when every leg is green. ANY non-zero
// exit: the failing step's citations are relayed verbatim (stdio inherit),
// the tool exits with the step's code, and the ledger is never created nor
// rewritten — red gate = game cannot be placed (FR-17; L2 joins at 3.7).
// Story 3.9 (DW-93's byte-restore law): the generator legs rewrite
// <root>/generated/ mid-ladder; the tool snapshots the whole tree before the
// ladder and restores it byte-for-byte on EVERY exit, green or red — the
// censuses it gates with are disposable; the tool's one write stays the row.
// On green it validates the EXISTING ledger first (imports validateLedger
// from ledger-validate.mjs — one validator, never two: appending onto a
// tampered history is refused), then appends
// {gameId, seq: last+1, revision: per-id max+1, manifestRef, op}, where the
// op comes from `--op <registered|refurbished|removed>` (Story 3.8; default
// `registered` — every pre-3.8 flow byte-identical, no schema change). A
// `refurbished`/`removed` for a not-standing id REFUSES before the ladder
// with the op-history tie (DW-86), and the ladder is op-aware: `removed`
// sheds the candidate-scoped legs (a gate protects what ENTERS, never blocks
// what leaves — AD-8) while whole-tree legs stay. manifestRef = sha256 over the canonical JSON
// form (imported — CRLF/LF checkout difference never false-reds). Byte-stable
// serialization: 2-space JSON, LF; existing rows are never rewritten.
// Conventions: `--game <id>` REQUIRED (flag or value missing = usage exit 2),
// `--root` optional (default cwd) — gate scripts are the REPO's own ci/
// scripts, run against --root, the harness is the repo's never the fixture's
// (the ci/l1-gate.mjs posture). Deterministic (AD-18), zero LLM, no new dep.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { manifestRef, validateLedger } from "./ledger-validate.mjs";

const args = process.argv.slice(2);
function flagValue(flag, usage, required) {
  const i = args.indexOf(flag);
  if (i < 0) {
    if (required) {
      console.error(`ledger-append: ${flag} requires a value (${usage})`);
      process.exit(2);
    }
    return undefined;
  }
  if (args[i + 1] === undefined) {
    console.error(`ledger-append: ${flag} requires a value (${usage})`);
    process.exit(2);
  }
  return args[i + 1];
}

const gameId = flagValue("--game", "the game id to register", true);
const root = path.resolve(flagValue("--root", "the repo or fixture root to register into") ?? process.cwd());
// Story 3.8: the lifecycle op rides the SAME writer (the ledger's only one);
// the default keeps every pre-3.8 flow byte-identical.
const op = flagValue("--op", "the lifecycle op to append: registered, refurbished or removed (default registered)") ?? "registered";

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
if (!KEBAB.test(gameId)) {
  console.error(`ledger-append: --game must be a kebab-case game id, got ${JSON.stringify(gameId)}`);
  process.exit(1);
}
const OPS = ["registered", "refurbished", "removed"];
if (!OPS.includes(op)) {
  console.error(`ledger-append: --op must be one of: ${OPS.join(", ")}, got ${JSON.stringify(op)}`);
  process.exit(2);
}

// Story 3.8 (DW-86): the op-history tie lands BEFORE the expensive ladder —
// a `refurbished`/`removed` for a not-standing id has no slot, so it refuses
// here (exit 1, ledger bytes untouched) rather than as a post-ladder
// surprise. A missing ledger simply computes as not-standing — refusal,
// and (unlike the bootstrap append) nothing is written. An UNPARSEABLE
// history fails the same closed way: standing cannot be proven, so the
// refusal fires here too (exit 1, bytes untouched) — the tamper's
// row-indexed citations come from the validator legs on every flow that
// does reach them.
if (op !== "registered") {
  let preRows = [];
  const preLedgerPath = path.join(root, "arcade-ledger.json");
  if (existsSync(preLedgerPath)) {
    try {
      const parsed = JSON.parse(readFileSync(preLedgerPath, "utf8"));
      if (Array.isArray(parsed)) preRows = parsed;
    } catch {
      // fall through with empty rows — not-standing, refusal
    }
  }
  let stands = false;
  for (const row of preRows) {
    if (row === null || typeof row !== "object" || row.gameId !== gameId) continue;
    if (row.op === "registered" || row.op === "refurbished") stands = true;
    else if (row.op === "removed") stands = false;
  }
  if (!stands) {
    console.error(`ledger-append: --op ${op} refuses before the gate ladder: ${gameId} has no standing registered/refurbished row in arcade-ledger.json, so it has no slot to refurbish or release (the op-history tie — DW-86; refuse, not replace: AD-9/AD-10) — the ledger was NOT touched (nothing was appended)`);
    process.exit(1);
  }
}

// The gate ladder, executed verbatim as child processes — never re-implemented
// here (the skills contain no gate logic; neither does this tool: it only
// orchestrates). The repo's ci/ scripts run against --root so fixture trees
// are gated by the real scripts, not mocks.
// Story 3.8 (AD-8): the ladder is op-aware — a gate protects what ENTERS the
// room, never blocks what leaves, so `removed` sheds the candidate-scoped
// legs (manifest-lint, lint-bans, the generator legs, character-lint, l1,
// sealed/L2): a lint-red/Faulted Machine must stay removable. Whole-tree legs
// (depcheck, the layout-lint replay with the op-aware candidate) stay for
// every op.
const REPO_ROOT = path.resolve(import.meta.dirname, "..");
const fullLadder = [
  { name: "ci/manifest-lint.mjs", args: ["--root", root, "--game", gameId] },
  { name: "ci/lint-bans.mjs", args: ["--root", root, "--game", gameId] },
  { name: "ci/depcheck.mjs", args: ["--root", root] },
  // Story 3.9 (DW-83's pre-registration tier): the generator legs sit after
  // the depcheck whole-tree leg and run each census generator with
  // `--candidate <gameId>` — the virtual row hashed off the CURRENT on-disk
  // Manifest, spliced before the winner scan (tools/candidate-row.mjs; the
  // ci/layout-lint.mjs candidate posture generalized). The candidate's
  // registry/placement/card bytes therefore EXIST for the character-lint,
  // placement and L1 legs below to gate on THIS push — the pre-registration
  // gap closes inside the ladder, never by a hand-planted census. The whole
  // generated/ tree is snapshotted before the ladder and byte-restored on
  // EVERY exit (below): the append tool stays the ledger's only writer and
  // never leaves census bytes behind — the committed censuses land on the
  // regen/drift step after the row does.
  { name: "tools/gen-registry.mjs", args: ["--root", root, "--candidate", gameId] },
  { name: "tools/gen-placements.mjs", args: ["--root", root, "--candidate", gameId] },
  { name: "tools/gen-cards.mjs", args: ["--root", root, "--candidate", gameId] },
  // Story 3.5 (AD-24/DW-21/UX-DR19/AD-8): the character leg sits beside the
  // depcheck whole-tree leg — it gates the ROOM's lettering census: the
  // authored room-text records and the generated placement/card lettering
  // already on disk when the ladder runs. A smuggled off-card attribution
  // or banned UI marker in any committed room lettering reddens here and
  // the ledger is never touched. Since the Story 3.9 generator legs above,
  // the candidate's OWN Manifest/rules lettering is part of that census
  // inside this very ladder — it reddens on this push, not on the next one.
  { name: "ci/character-lint.mjs", args: ["--root", root] },
  // Story 3.4 (AD-10/FR-17): the placement leg sits after the cheap L0 lint
  // legs and before the ~35 s L1 run — a room-full or aisle-lint refusal is
  // known in milliseconds, no reason to burn an L1 autoplay first.
  { name: "ci/layout-lint.mjs", args: ["--root", root, "--game", gameId] },
  { name: "ci/l1-gate.mjs", args: ["--root", root, "--game", gameId] },
];
let steps;
if (op === "removed") {
  steps = [
    { name: "ci/depcheck.mjs", args: ["--root", root] },
    { name: "ci/layout-lint.mjs", args: ["--root", root, "--game", gameId, "--op", "removed"] },
  ];
} else {
  steps = fullLadder;
  if (op === "refurbished") {
    // The refurbish candidate rides the placement leg with its real op: a
    // standing id must show "keeps its slot" at the SAME slotId (DW-86's
    // other half — the row claims nothing). Story 3.9: it rides the
    // generator legs too — the virtual row's op must match the row about to
    // land, so the winner scan REPLACES the standing entry (a `registered`
    // candidate for a standing id would re-claim and the validator tie would
    // not fire).
    for (const s of steps) {
      if (s.name.startsWith("tools/gen-")) s.args.push("--op", "refurbished");
    }
    steps.find((s) => s.name === "ci/layout-lint.mjs").args.push("--op", "refurbished");
  }
  if (existsSync(path.join(root, "dist"))) {
    steps.push({ name: "ci/sealed-check.mjs", args: ["--root", root] });
    // Story 3.7 (AD-8 L2, header ":11" promise kept): the room audit joins the
    // ladder AFTER the sealed check — a sealed bundle is the precondition the
    // audit navigates. L2_AUDIT overrides the script path for the test tier's
    // stub (same idiom the L1 tests use for injected gates); never for the
    // real gate run.
    const l2 = process.env.L2_AUDIT ?? "tools/l2-audit.mjs";
    steps.push({ name: l2, args: ["--root", root] });
  }
}

// Story 3.9 (DW-93's byte-restore law): the generator legs rewrite the
// census tree mid-ladder; the append tool is NOT a census writer. Snapshot
// every byte under <root>/generated/ before the ladder, and restore on EVERY
// exit — green or red, including a leg killed by a signal — so the tree ends
// exactly as it started (byte-identical, or no files at all where none were
// before). Only taken when the ladder carries the generator legs (any op
// except `removed`).
function snapshotGeneratedDir(dir) {
  const snap = new Map(); // posix-ish rel path -> bytes
  const walk = (abs, rel) => {
    for (const item of readdirSync(abs, { withFileTypes: true })) {
      const childRel = rel === "" ? item.name : `${rel}/${item.name}`;
      if (item.isDirectory()) walk(path.join(abs, item.name), childRel);
      else if (item.isFile()) snap.set(childRel, readFileSync(path.join(abs, item.name)));
    }
  };
  if (existsSync(dir)) walk(dir, "");
  return snap;
}

function restoreGeneratedDir(dir, snap) {
  if (existsSync(dir)) {
    if (snap.size === 0) {
      // No generated/ tree (or an empty one) existed before the ladder — the
      // generator legs may have CREATED the directory itself. Removing only
      // the files leaves an empty generated/ where the tree started with
      // none: the snapshot law is "exactly as it started", directory level
      // included (edge-case review). Mutation: drop this branch and a
      // bootstrap append leaves the empty directory behind.
      rmSync(dir, { recursive: true, force: true });
    } else {
      const walk = (abs, rel) => {
        for (const item of readdirSync(abs, { withFileTypes: true })) {
          const childRel = rel === "" ? item.name : `${rel}/${item.name}`;
          if (item.isDirectory()) walk(path.join(abs, item.name), childRel);
          else if (item.isFile() && !snap.has(childRel)) rmSync(path.join(abs, item.name), { force: true });
        }
      };
      walk(dir, "");
    }
  }
  for (const [rel, bytes] of snap) {
    const abs = path.join(dir, ...rel.split("/"));
    mkdirSync(path.dirname(abs), { recursive: true });
    writeFileSync(abs, bytes);
  }
}

const generatedDir = path.join(root, "generated");
const censusSnapshot = op === "removed" ? undefined : snapshotGeneratedDir(generatedDir);
let ladderFailure = null;
try {
  for (const step of steps) {
    const script = path.isAbsolute(step.name) ? step.name : path.join(REPO_ROOT, step.name);
    const res = spawnSync(process.execPath, [script, ...step.args], { stdio: "inherit" });
    if (res.status !== 0) {
      const why = res.status === null ? `killed by ${String(res.signal)}` : `exited ${String(res.status)}`;
      console.error(`ledger-append: ${step.name} ${why} — red gate = game cannot be placed; the ledger was NOT touched (nothing was appended)`);
      ladderFailure = res.status ?? 1;
      break;
    }
  }
} finally {
  if (censusSnapshot !== undefined) restoreGeneratedDir(generatedDir, censusSnapshot);
}
if (ladderFailure !== null) process.exit(ladderFailure);

// Green ladder. Validate the existing history before appending (a missing
// ledger is legal here — append is the bootstrap that CREATES it). The
// candidate rides the call (Story 3.8): a refurbish's edited Manifest is IN
// FLIGHT — the committed row's old hash legitimately lags the on-disk bytes
// until the new row lands (the validator exempts exactly that id's re-hash);
// every other obligation, and a removal's, stays strict — row first, then
// delete.
const ledgerPath = path.join(root, "arcade-ledger.json");
let rows = [];
if (existsSync(ledgerPath)) {
  const { errors } = validateLedger(root, { gameId, op });
  if (errors.length > 0) {
    for (const e of errors) console.error(`ledger-append: existing ledger invalid: ${e}`);
    console.error("ledger-append: existing arcade-ledger.json fails validation — refusing to append onto a tampered history; ledger untouched");
    process.exit(1);
  }
  rows = JSON.parse(readFileSync(ledgerPath, "utf8"));
}

const seq = (rows.length > 0 ? rows[rows.length - 1].seq : 0) + 1;
let topRevision = 0;
for (const row of rows) {
  if (row.gameId === gameId && Number.isInteger(row.revision)) topRevision = Math.max(topRevision, row.revision);
}

let ref;
try {
  ref = manifestRef(readFileSync(path.join(root, "games", gameId, "manifest.json"), "utf8"));
} catch (err) {
  console.error(`ledger-append: games/${gameId}/manifest.json unreadable at append time: ${String(err)}`);
  process.exit(1);
}

const row = { gameId, seq, revision: topRevision + 1, manifestRef: ref, op };
// Byte-stable serialization (2-space JSON, LF); existing rows are written back
// verbatim from the parsed array — never rewritten by hand.
writeFileSync(ledgerPath, JSON.stringify([...rows, row], null, 2) + "\n");
console.log(`ledger-append: ${gameId} rev ${String(row.revision)} ${op} (arcade-ledger.json seq ${String(seq)}) — gate ladder GREEN, row appended`);
