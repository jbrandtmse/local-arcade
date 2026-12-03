#!/usr/bin/env node
// AD-9/FR-17 registration append tool (Story 3.3): the first MACHINE consumer
// of the gate verdict — given a game id, it runs the gate ladder present today
// as child processes (manifest-lint, lint-bans, depcheck, layout-lint — the
// Story 3.4 placement leg: the candidate row virtual-appended must find a
// lint-passing slot, Story 3.4 —, per-game l1-gate;
// sealed-check only when <root>/dist/ exists — the contract-test skill's
// posture) and touches the ledger ONLY when every leg is green. ANY non-zero
// exit: the failing step's citations are relayed verbatim (stdio inherit),
// the tool exits with the step's code, and the ledger is never created nor
// rewritten — red gate = game cannot be placed (FR-17; L2 joins at 3.7).
// On green it validates the EXISTING ledger first (imports validateLedger
// from ledger-validate.mjs — one validator, never two: appending onto a
// tampered history is refused), then appends
// {gameId, seq: last+1, revision: per-id max+1, manifestRef, op: "registered"}
// — this story emits only `registered` (the refurbish/remove flows land at
// 3.8 without a schema change). manifestRef = sha256 over the canonical JSON
// form (imported — CRLF/LF checkout difference never false-reds). Byte-stable
// serialization: 2-space JSON, LF; existing rows are never rewritten.
// Conventions: `--game <id>` REQUIRED (flag or value missing = usage exit 2),
// `--root` optional (default cwd) — gate scripts are the REPO's own ci/
// scripts, run against --root, the harness is the repo's never the fixture's
// (the ci/l1-gate.mjs posture). Deterministic (AD-18), zero LLM, no new dep.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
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

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
if (!KEBAB.test(gameId)) {
  console.error(`ledger-append: --game must be a kebab-case game id, got ${JSON.stringify(gameId)}`);
  process.exit(1);
}

// The gate ladder, executed verbatim as child processes — never re-implemented
// here (the skills contain no gate logic; neither does this tool: it only
// orchestrates). The repo's ci/ scripts run against --root so fixture trees
// are gated by the real scripts, not mocks.
const REPO_ROOT = path.resolve(import.meta.dirname, "..");
const steps = [
  { name: "ci/manifest-lint.mjs", args: ["--root", root, "--game", gameId] },
  { name: "ci/lint-bans.mjs", args: ["--root", root, "--game", gameId] },
  { name: "ci/depcheck.mjs", args: ["--root", root] },
  // Story 3.5 (AD-24/DW-21/UX-DR19/AD-8): the character leg sits beside the
  // depcheck whole-tree leg — it gates the ROOM's lettering census: the
  // authored room-text records and the generated placement/card lettering
  // already on disk when the ladder runs. A smuggled off-card attribution
  // or banned UI marker in any committed room lettering reddens here and
  // the ledger is never touched. A brand-new candidate's own Manifest/rules
  // text enters that census only once gen-cards regenerates — the CI drift
  // step regenerates all three generated/ artifacts and reddens a stale
  // one, so the candidate's lettering is linted on the next push.
  { name: "ci/character-lint.mjs", args: ["--root", root] },
  // Story 3.4 (AD-10/FR-17): the placement leg sits after the cheap L0 lint
  // legs and before the ~35 s L1 run — a room-full or aisle-lint refusal is
  // known in milliseconds, no reason to burn an L1 autoplay first.
  { name: "ci/layout-lint.mjs", args: ["--root", root, "--game", gameId] },
  { name: "ci/l1-gate.mjs", args: ["--root", root, "--game", gameId] },
];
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

for (const step of steps) {
  const script = path.isAbsolute(step.name) ? step.name : path.join(REPO_ROOT, step.name);
  const res = spawnSync(process.execPath, [script, ...step.args], { stdio: "inherit" });
  if (res.status !== 0) {
    const why = res.status === null ? `killed by ${String(res.signal)}` : `exited ${String(res.status)}`;
    console.error(`ledger-append: ${step.name} ${why} — red gate = game cannot be placed; the ledger was NOT touched (nothing was appended)`);
    process.exit(res.status ?? 1);
  }
}

// Green ladder. Validate the existing history before appending (a missing
// ledger is legal here — append is the bootstrap that CREATES it).
const ledgerPath = path.join(root, "arcade-ledger.json");
let rows = [];
if (existsSync(ledgerPath)) {
  const { errors } = validateLedger(root);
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

const row = { gameId, seq, revision: topRevision + 1, manifestRef: ref, op: "registered" };
// Byte-stable serialization (2-space JSON, LF); existing rows are written back
// verbatim from the parsed array — never rewritten by hand.
writeFileSync(ledgerPath, JSON.stringify([...rows, row], null, 2) + "\n");
console.log(`ledger-append: ${gameId} rev ${String(row.revision)} registered (arcade-ledger.json seq ${String(seq)}) — gate ladder GREEN, row appended`);
