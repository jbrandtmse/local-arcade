#!/usr/bin/env node
// L1 headless-gameplay gate (AD-8/AD-18, DW-80, Story 3.2): given a game id,
// drive its sim through the contract conformance runner IN NODE — no browser,
// dt pinned to 1/60, tick input the single `controls` field — and pin the
// four L1 laws: attract liveness (Dead Machine predicate), a canonical
// end event inside the game's measured tick budget (end-state law = cost
// law, ci/l1-budgets.json), twin determinism over every per-tick stateHash,
// and a network-poisoned sandbox (global fetch/XMLHttpRequest/WebSocket/
// EventSource/sendBeacon replaced with throwers — any contact is red; AD-16
// says the kernel owns the network, so a sim that reaches one proves the
// kernel boundary was crossed).
// Sole-seed-source law (AD-9): the seed comes from the game's manifest.json,
// NEVER from the registry entry's copy — the green report names the seed it
// consumed so the witness pins which one ran. The sim factory comes from
// generated/game-registry.ts (the kernel's only game surface, AD-1).
// Conventions copied from ci/lint-bans.mjs / ci/manifest-lint.mjs: `--root`
// points the walk at a fixture tree, `--game <id>` scopes to one game, a
// flag without its value is a usage error (exit 2), a walk that validates
// NOTHING is red (exit 1), never a vacuous green. Citations:
// `l1-gate: <game-id>: L1 red — <cause>`. Deterministic script (AD-18),
// zero LLM, no new dependency.
//
// The conformance runner is imported from THIS script's own core/contract
// surface (the harness is the repo's, never the fixture's); the fixture's
// --root tree supplies the manifest, the budgets, and the registry. Node
// type-strips the .ts imports (probe-verified posture, same as
// core/contract/conformance.test.ts importing generated/game-registry.ts).

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { runConformance } from "../core/contract/index.ts";

const args = process.argv.slice(2);
function flagValue(flag, usage) {
  const i = args.indexOf(flag);
  if (i < 0) return undefined;
  if (args[i + 1] === undefined) {
    console.error(`l1-gate: ${flag} requires a value (${usage})`);
    process.exit(2);
  }
  return args[i + 1];
}
const root = path.resolve(flagValue("--root", "the repo or fixture root to run") ?? process.cwd());
const onlyGame = flagValue("--game", "the game id to run L1 for");
const gamesDir = path.join(root, "games");

function statSyncSafe(p) {
  try {
    return statSync(p);
  } catch {
    return { isDirectory: () => false };
  }
}

// Network poison (AD-8 sandbox): installed BEFORE the registry import, so
// even a sim module's top-level code sees the throwers. The L1 sandbox is
// the same-origin law made executable: a sim that reaches any of these has
// crossed the kernel boundary (AD-16/AD-26 — the shipped bundle's only
// outbound call is the kernel's /api/report POST).
function poison(name) {
  return function () {
    throw new Error(`sandbox-clean broken: the sim reached for the poisoned global ${name} — the sim's only input is controls; the kernel owns the network (AD-8/AD-16/AD-26)`);
  };
}
for (const name of ["fetch", "XMLHttpRequest", "WebSocket", "EventSource"]) globalThis[name] = poison(name);
try {
  if (typeof globalThis.navigator === "object" && globalThis.navigator !== null) {
    globalThis.navigator.sendBeacon = poison("navigator.sendBeacon");
  } else {
    Object.defineProperty(globalThis, "navigator", { value: { sendBeacon: poison("navigator.sendBeacon") }, configurable: true });
  }
} catch {
  Object.defineProperty(globalThis, "navigator", { value: { sendBeacon: poison("navigator.sendBeacon") }, configurable: true });
}

const red = [];
const green = [];

// Anti-vacuous-green guards (the lint-bans/manifest-lint pair law).
if (!statSyncSafe(gamesDir).isDirectory()) {
  console.error(`l1-gate: no games/ directory under ${root} (point --root at a repo root; the L1 gate NOTHING here)`);
  process.exit(1);
}
let gameIds;
if (onlyGame !== undefined) {
  if (!statSyncSafe(path.join(gamesDir, onlyGame)).isDirectory()) {
    console.error(`l1-gate: no games/${onlyGame}/ under ${root} (--game named no game — the run validated NOTHING)`);
    process.exit(1);
  }
  gameIds = [onlyGame];
} else {
  gameIds = readdirSync(gamesDir).filter((name) => statSyncSafe(path.join(gamesDir, name)).isDirectory()).sort();
  if (gameIds.length === 0) {
    console.error(`l1-gate: games/ under ${root} holds no game directories (the run validated NOTHING)`);
    process.exit(1);
  }
}

// The sim-factory surface (AD-1/AD-9): the generated registry, imported
// under the poisoned sandbox so sim module-init code is covered too.
const registryPath = path.join(root, "generated", "game-registry.ts");
if (!existsSync(registryPath)) {
  console.error(`l1-gate: no generated/game-registry.ts under ${root} — L1 pulls every createSim from the generated registry (AD-1/AD-9; regenerate with npm run registry)`);
  process.exit(1);
}
let gameRegistry;
try {
  ({ gameRegistry } = await import(pathToFileURL(registryPath).href));
} catch (err) {
  console.error(`l1-gate: generated/game-registry.ts did not import: ${String(err)}`);
  process.exit(1);
}
if (!Array.isArray(gameRegistry)) {
  console.error(`l1-gate: ${path.relative(root, registryPath)} does not export a gameRegistry array — the registry seed source is broken (AD-9)`);
  process.exit(1);
}

// Per-game tick budgets (DW-80): <root>/ci/l1-budgets.json. The file is
// optional (the default cap is the current generous 40000 ceiling), but a
// corrupt file is red — silently falling back to the default would let a
// budget typo make a game's L1 cost unbounded again.
const budgetsPath = path.join(root, "ci", "l1-budgets.json");
let budgets = { defaultAutoplayCap: 40000, games: {} };
if (existsSync(budgetsPath)) {
  try {
    budgets = JSON.parse(readFileSync(budgetsPath, "utf8"));
  } catch (err) {
    console.error(`l1-gate: ${path.relative(root, budgetsPath)} is not valid JSON: ${String(err)}`);
    process.exit(1);
  }
  // Valid JSON that isn't an object (null, a bare number, an array) parses
  // clean and would silently fall back to the default cap — the same
  // "budget typo makes cost unbounded" failure the corrupt-file red guards.
  if (budgets === null || typeof budgets !== "object" || Array.isArray(budgets)) {
    console.error(`l1-gate: ${path.relative(root, budgetsPath)} must be a JSON object with defaultAutoplayCap/games — got ${Array.isArray(budgets) ? "an array" : String(budgets)} (DW-80)`);
    process.exit(1);
  }
  if (budgets.games !== undefined && (budgets.games === null || typeof budgets.games !== "object" || Array.isArray(budgets.games))) {
    console.error(`l1-gate: ${path.relative(root, budgetsPath)} "games" must be a JSON object mapping game ids to budget entries — got ${Array.isArray(budgets.games) ? "an array" : String(budgets.games)} (DW-80)`);
    process.exit(1);
  }
}

for (const gameId of gameIds) {
  const manifestPath = path.join(gamesDir, gameId, "manifest.json");
  if (!existsSync(manifestPath)) {
    red.push(`l1-gate: ${gameId}: L1 red — no manifest.json (L1 reads seed/controls/presentationOnly from the manifest; AD-9)`);
    continue;
  }
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  } catch (err) {
    red.push(`l1-gate: ${gameId}: L1 red — manifest.json is not valid JSON: ${String(err)}`);
    continue;
  }
  // AD-9 sole-seed-source: the manifest carries the seed. (The full schema
  // shape is manifest-lint's leg; L1 only needs these three fields and
  // reds a missing one so the run never invents a seed of its own.)
  const seed = manifest?.seed;
  if (typeof seed !== "number" || !Number.isFinite(seed)) {
    red.push(`l1-gate: ${gameId}: L1 red — manifest.json seed is not a finite number (got ${JSON.stringify(seed)}); the manifest is the only seed source (AD-9)`);
    continue;
  }
  const controls = manifest?.controls;
  if (!controls || typeof controls !== "object" || !Array.isArray(controls.axes) || !Array.isArray(controls.buttons) || !Array.isArray(controls.aim)) {
    red.push(`l1-gate: ${gameId}: L1 red — manifest.json controls must carry axes/buttons/aim arrays (the seat maps only declared slots; AD-7/AD-9)`);
    continue;
  }
  const presentationOnly = manifest?.presentationOnly === true;
  const entry = gameRegistry.find((e) => e?.id === gameId);
  if (entry === undefined) {
    red.push(`l1-gate: ${gameId}: L1 red — generated/game-registry.ts has no entry for this game (createSim is unreachable; regenerate with npm run registry; AD-1/AD-9)`);
    continue;
  }
  if (typeof entry.createSim !== "function") {
    red.push(`l1-gate: ${gameId}: L1 red — the registry entry's createSim is not a function (AD-9)`);
    continue;
  }
  // DW-80 entry-shape law (CR pass): an entry that is PRESENT must be an
  // object with a positive-integer autoplayCap. A scalar entry — the bare
  // `"mini": 11686` typo — would chain ?.autoplayCap to undefined and
  // fall back to the default cap in silence, the exact unbounded-cost
  // failure the guards above exist to close. Entry ABSENT stays legal:
  // that is the spec's "an unrecorded game falls to the default cap".
  const entryBudget = budgets?.games?.[gameId];
  let budget;
  if (entryBudget !== undefined) {
    if (entryBudget === null || typeof entryBudget !== "object" || Array.isArray(entryBudget)) {
      red.push(`l1-gate: ${gameId}: L1 red — the ci/l1-budgets.json entry for this game must be an object with an autoplayCap (got ${JSON.stringify(entryBudget)}); a scalar entry would fall to the default cap in silence (DW-80)`);
      continue;
    }
    budget = entryBudget.autoplayCap;
  } else {
    budget = budgets?.defaultAutoplayCap ?? 40000;
  }
  if (!Number.isInteger(budget) || budget <= 0) {
    red.push(`l1-gate: ${gameId}: L1 red — the recorded tick budget is not a positive integer (got ${JSON.stringify(budget)}); fix ci/l1-budgets.json (DW-80)`);
    continue;
  }
  let report;
  try {
    report = runConformance(entry.createSim, controls, seed, { autoplayCap: budget, presentationOnly });
  } catch (err) {
    red.push(`l1-gate: ${gameId}: L1 red — ${String(err?.message ?? err)} [game ${gameId}, tick budget ${budget}]`);
    continue;
  }
  const laws = [
    `attract-liveness: ${report.attractHashes.length} attract cycles each changed the stateHash`,
    presentationOnly
      ? "end-event/twin-determinism: autoplay skipped (presentationOnly; AD-8)"
      : `end-event: ${report.autoplayRuns[0].endEvent.type} at tick ${report.autoplayRuns[0].endTick} (budget ${budget} ticks); twin-determinism: 2 autoplay runs identical over ${report.autoplayRuns[0].stateHashes.length} per-tick stateHashes`,
    "sandbox-clean: no poisoned network global (fetch, XMLHttpRequest, WebSocket, EventSource, sendBeacon) was reached",
  ];
  green.push(`l1-gate: ${gameId} L1 GREEN — seed ${seed} read from games/${gameId}/manifest.json (AD-9${entry.seed !== seed ? `, NOT the registry entry's ${entry.seed} — the manifest is the sole seed source` : ""}); ${laws.join("; ")}`);
}

if (red.length > 0) {
  for (const line of red) console.error(line);
  console.error(`l1-gate: ${red.length} game(s) red at L1 (red gate = game cannot be placed)`);
  process.exit(1);
}
for (const line of green) console.log(line);
