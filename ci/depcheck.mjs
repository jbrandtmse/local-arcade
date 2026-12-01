#!/usr/bin/env node
// AD-1 dependency-direction gate: Core source imports no games/** at
// authoring time — the only game-facing surface at runtime is the
// build-generated registry. Story 1.5 adds the AD-2 purity legs: a game's
// SIM SOURCE (non-test files under a `sim` directory) imports nothing but
// its own sim tree — the kernel reaches it only through injected ctx
// (rng/math/gated), so no core, node, or engine import may hide in a sim.
// The PRESENTATION SOURCE (non-test files under a `presentation`
// directory) imports three + Core + its own game plugin only (AD-2's
// per-half ban): cross-game, other bare, and absolute specifiers fail.
// Sim/presentation TESTS are exempt: the I/O matrix demands they drive the
// halves through the REAL wrapper, which lives in core (test-only, never
// in the bundle).
// This deterministic script (AD-18, zero LLM) fails any planted violation,
// citing file:line.
// Tokenizes with the pinned TypeScript compiler API (typescript/unstable/ast
// scanner; TS7's native port has no legacy JS compiler API) - no new deps.
// DW-46 (Story 2.8): the token walk lives once in ci/scan-support.mjs with
// template-substitution-frame tracking, so a `${}`-bearing template can no
// longer swallow the rest of the file and blind every gate to the specifiers
// after it.
// DW-73 (Story 3.2): the shared walk is regex-aware and fails LOUD when it
// still desyncs (unclosed substitution frame at EOF); this gate turns that
// propagated desync into a per-file red citation at the desynced frame's
// opening position and exits 1 — a desynced scan never green-passes. The
// gate also carries the sibling guards its peers (manifest-lint, lint-bans)
// already own: `--root` without a value is a usage error (exit 2), and a
// walk root without BOTH core/ and games/ is red — an exit-0 over a
// mispointed root would be a vacuous green.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { computeLineStarts } from "typescript/unstable/ast";
import { moduleSpecifiers, ScannerDesyncError } from "./scan-support.mjs";

const args = process.argv.slice(2);
const rootIdx = args.indexOf("--root");
if (rootIdx >= 0 && args[rootIdx + 1] === undefined) {
  console.error("depcheck: --root requires a value (the repo root to walk)");
  process.exit(2);
}
const root = path.resolve(rootIdx >= 0 ? args[rootIdx + 1] : process.cwd());
const coreDir = path.join(root, "core");
const gamesDir = path.join(root, "games");

// Anti-vacuous-green law (shared with ci/manifest-lint.mjs and
// ci/lint-bans.mjs): a --root whose walk reaches neither of the two trees it
// gates must not exit 0 — a mistyped root green-passing NOTHING is the same
// failure this suite reddens in its siblings.
function statSyncSafe(p) {
  try {
    return statSync(p);
  } catch {
    return { isDirectory: () => false };
  }
}
for (const [name, dir] of [["core/", coreDir], ["games/", gamesDir]]) {
  if (!statSyncSafe(dir).isDirectory()) {
    console.error(`depcheck: no ${name} directory under ${root} (point --root at a repo root; AD-1/AD-2 gate NOTHING here)`);
    process.exit(1);
  }
}

// A specifier touches the games tree when it has a `games` path segment
// ("games/x/sim", "../games/x/sim", "./games/...", "...\\games\\...").
const GAMES_SPEC = /(?:^|[\\/])games(?:[\\/]|$)/;

// Test files are never shipped in the sealed bundle; the matrix demands sim
// tests wire the REAL core wrapper, so the AD-2 purity leg skips them.
const TEST_FILE = /\.test\.(?:ts|mts|cts|js|mjs|cjs)$/;

// The directory guards' other half: both trees may EXIST as empty
// skeletons, and a walk over empty trees has still validated NOTHING — the
// same vacuous-green shape one level in. (Placed after TEST_FILE: the list
// helpers are hoisted but read it; the three legs consume these lists.)
const coreFiles = listSourceFiles(coreDir);
const simFiles = simSourceFiles(gamesDir);
const presFiles = presSourceFiles(gamesDir);
// The message's law is NON-test sources: coreFiles also collects
// *.test.ts (they ride the AD-1 leg), so counting them here would
// green-pass a core/ of nothing but tests over empty games trees — the
// exact vacuous-green shape this guard exists to close (CR pass).
if (coreFiles.filter((f) => !TEST_FILE.test(f)).length + simFiles.length + presFiles.length === 0) {
  console.error(`depcheck: no non-test source file under ${root}'s core/ or games/** sim|presentation trees — the walk validated NOTHING (AD-1/AD-2)`);
  process.exit(1);
}

function listSourceFiles(dir) {
  const found = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) found.push(...listSourceFiles(full));
    else if (/\.(?:ts|mts|cts|js|mjs|cjs)$/.test(name)) found.push(full);
  }
  return found;
}

// One file's import specifiers + line/col, shared by both gates. A DW-73
// token-walk desync becomes a per-file red citation (at the unclosed
// substitution frame's opening position) instead of a silent partial scan —
// the caller treats it as a violation and never scans a desynced file's
// specifiers.
function specHits(file) {
  const text = readFileSync(file, "utf8");
  const lineStarts = computeLineStarts(text);
  let specs;
  try {
    specs = moduleSpecifiers(text);
  } catch (err) {
    if (err instanceof ScannerDesyncError) {
      const { line, col } = lineAndCol(lineStarts, err.desyncPos);
      return { hits: [], desync: `${path.relative(root, file)}:${line}:${col}: token-walk desync (DW-73): ${err.message}` };
    }
    throw err;
  }
  return { hits: specs.map(({ spec, pos }) => ({ spec, ...lineAndCol(lineStarts, pos) })), desync: null };
}

function lineAndCol(lineStarts, pos) {
  let lo = 0;
  let hi = lineStarts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (lineStarts[mid] <= pos) lo = mid;
    else hi = mid - 1;
  }
  return { line: lo + 1, col: pos - lineStarts[lo] + 1 };
}

const violations = [];
for (const file of coreFiles) {
  const { hits, desync } = specHits(file);
  if (desync) {
    violations.push(desync);
    continue;
  }
  for (const { spec, line, col } of hits) {
    if (GAMES_SPEC.test(spec)) {
      violations.push(`${path.relative(root, file)}:${line}:${col}: Core imports games/**: "${spec}"`);
    }
  }
}

// AD-2 leg: a sim source file lives under a `sim` directory component; its
// import graph must close inside that sim root (relative specifiers that
// resolve there). Bare, absolute, and escaping specifiers are all violations.
function simSourceFiles(dir) {
  if (!existsSync(dir)) return [];
  return listSourceFiles(dir).filter(
    (f) => !TEST_FILE.test(f) && path.relative(dir, f).split(path.sep).includes("sim"),
  );
}

function simRootOf(file) {
  const parts = file.split(path.sep);
  return parts.slice(0, parts.indexOf("sim") + 1).join(path.sep);
}

for (const file of simFiles) {
  const simRoot = simRootOf(file);
  const { hits, desync } = specHits(file);
  if (desync) {
    violations.push(desync);
    continue;
  }
  for (const { spec, line, col } of hits) {
    const escaped =
      !spec.startsWith(".") ||
      path.isAbsolute(spec) ||
      !(path.resolve(path.dirname(file), spec) === simRoot ||
        path.resolve(path.dirname(file), spec).startsWith(simRoot + path.sep));
    if (escaped) {
      violations.push(`${path.relative(root, file)}:${line}:${col}: sim imports outside its own sim tree (AD-2): "${spec}"`);
    }
  }
}

// AD-2 presentation leg: a presentation source file lives under a
// `presentation` directory component; AD-2 allows it exactly three import
// targets — three (bare, exactly), Core (relative resolving into core/**),
// and its own game plugin (relative resolving inside games/<game-id>/, its
// own sim and presentation siblings). Cross-game, other bare, and absolute
// specifiers are violations.
function presSourceFiles(dir) {
  if (!existsSync(dir)) return [];
  return listSourceFiles(dir).filter(
    (f) => !TEST_FILE.test(f) && path.relative(dir, f).split(path.sep).includes("presentation"),
  );
}

function gameRootOf(file) {
  const rel = path.relative(gamesDir, file);
  const sepIdx = rel.indexOf(path.sep);
  return sepIdx < 0 ? gamesDir : path.join(gamesDir, rel.slice(0, sepIdx));
}

for (const file of presFiles) {
  const gameRoot = gameRootOf(file);
  const { hits, desync } = specHits(file);
  if (desync) {
    violations.push(desync);
    continue;
  }
  for (const { spec, line, col } of hits) {
    let allowed = spec === "three";
    if (!allowed && spec.startsWith(".") && !path.isAbsolute(spec)) {
      const target = path.resolve(path.dirname(file), spec);
      allowed =
        target === coreDir ||
        target.startsWith(coreDir + path.sep) ||
        target === gameRoot ||
        target.startsWith(gameRoot + path.sep);
    }
    if (!allowed) {
      violations.push(`${path.relative(root, file)}:${line}:${col}: presentation imports outside three/Core/its own game (AD-2): "${spec}"`);
    }
  }
}

if (violations.length > 0) {
  for (const v of violations) console.error(`depcheck: ${v}`);
  console.error(`depcheck: ${violations.length} import-direction violation(s) found (AD-1: the registry is Core's only game surface; AD-2: a sim imports only its own sim tree; a presentation imports three/Core/its own game only)`);
  process.exit(1);
}
