#!/usr/bin/env node
// L0 Manifest schema gate (AD-12, Story 3.1): walks games/*/manifest.json —
// every game directory must carry one — and validates each against the
// declarative field spec in ci/manifest-schema.json. Hand-rolled validator:
// no JSON-Schema library, no new dependency (gen-registry's shape-validation
// is the sibling precedent; its entry-indexed error law becomes the
// field-path citation law here — every violation names the dotted field
// path, and unknown keys are rejected at every object level).
//
// Citation shape: manifest-lint: <repo-rel path>: <field.path>: <message>
// (missing-manifest cites the game directory). Exit 0 green / non-zero red;
// `--root <dir>` points the walk at a fixture tree (the lint-bans/depcheck
// fixture convention) and `--game <id>` narrows it to one game (Story 3.2
// touched-game CI). Deterministic script (AD-18), zero LLM.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import process from "node:process";

const args = process.argv.slice(2);
const rootIdx = args.indexOf("--root");
if (rootIdx >= 0 && args[rootIdx + 1] === undefined) {
  console.error("manifest-lint: --root requires a value (the repo or fixture root to walk)");
  process.exit(2);
}
const root = path.resolve(rootIdx >= 0 ? args[rootIdx + 1] : process.cwd());
const gamesDir = path.join(root, "games");

// Story 3.2 L0 scoping: `--game <id>` narrows the walk to one game directory
// (the touched-game CI runs) — same usage-error and anti-vacuous posture as
// ci/lint-bans.mjs's --game: a missing value is a usage error (exit 2), a
// --game naming no game validated NOTHING and is red (exit 1).
const gameIdx = args.indexOf("--game");
if (gameIdx >= 0 && args[gameIdx + 1] === undefined) {
  console.error("manifest-lint: --game requires a value (the game id to scope the walk to)");
  process.exit(2);
}
const onlyGame = gameIdx >= 0 ? args[gameIdx + 1] : undefined;

// The schema ships beside this script (the validator has no other input).
const schema = JSON.parse(readFileSync(path.join(import.meta.dirname, "manifest-schema.json"), "utf8"));

// Named pattern table (schema references patterns by name, never by raw
// regex, so the grammar is pinned in one place): kebab mirrors
// tools/gen-registry.mjs's KEBAB law; slot names are kebab-with-a-leading
// letter; commit is a full lowercase hex SHA (buildRef, AD-11); assetPath is
// a relative repo-style path (no absolute, no drive, no `..` escape).
const PATTERNS = {
  kebab: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  slot: /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/,
  commit: /^[0-9a-f]{40}$/,
  assetPath: /^[A-Za-z0-9][A-Za-z0-9._/-]*$/,
};

function statSyncSafe(p) {
  try {
    return statSync(p);
  } catch {
    return { isDirectory: () => false };
  }
}

function isPlainObject(v) {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function shown(v) {
  return typeof v === "string" ? JSON.stringify(v) : String(v);
}

function checkScalar(value, spec, fieldPath, errors) {
  switch (spec.type) {
    case "string":
      if (typeof value !== "string") {
        errors.push(`${fieldPath}: must be a string, got ${JSON.stringify(value)}`);
        return;
      }
      if (spec.nonEmpty && value === "") {
        errors.push(`${fieldPath}: must not be empty`);
        return;
      }
      break;
    case "integer":
      if (!Number.isInteger(value)) {
        errors.push(`${fieldPath}: must be an integer, got ${shown(value)}`);
        return;
      }
      break;
    case "number":
      if (typeof value !== "number" || !Number.isFinite(value)) {
        errors.push(`${fieldPath}: must be a finite number, got ${shown(value)}`);
        return;
      }
      break;
    case "boolean":
      if (typeof value !== "boolean") {
        errors.push(`${fieldPath}: must be a boolean, got ${JSON.stringify(value)}`);
        return;
      }
      break;
    default:
      errors.push(`${fieldPath}: schema declares unknown type ${JSON.stringify(spec.type)}`);
      return;
  }
  if (spec.const !== undefined && value !== spec.const) {
    errors.push(`${fieldPath}: must be exactly ${String(spec.const)} (vocabulary pinned; a future bump adds a new schema row, never retypes this one)`);
  }
  if (spec.enum && !spec.enum.includes(value)) {
    errors.push(`${fieldPath}: must be one of: ${spec.enum.join(", ")} (got ${JSON.stringify(value)})`);
  }
  if (typeof value === "number" && spec.min !== undefined && value < spec.min) {
    errors.push(`${fieldPath}: must be in [${String(spec.min)}, ${String(spec.max)}], got ${shown(value)}`);
  } else if (typeof value === "number" && spec.max !== undefined && value > spec.max) {
    errors.push(`${fieldPath}: must be in [${String(spec.min)}, ${String(spec.max)}], got ${shown(value)}`);
  }
  if (spec.pattern && typeof value === "string") {
    const p = PATTERNS[spec.pattern];
    if (p === undefined) {
      errors.push(`${fieldPath}: schema declares unknown pattern ${JSON.stringify(spec.pattern)}`);
    } else if (!p.test(value)) {
      errors.push(`${fieldPath}: must match the ${spec.pattern} pattern, got ${JSON.stringify(value)}`);
    }
    // The assetPath law includes no upward traversal: the character class
    // admits `..` segments, so the segment check owns that half of the law.
    if (p !== undefined && spec.pattern === "assetPath" && value.split("/").includes("..")) {
      errors.push(`${fieldPath}: asset paths stay inside the game directory (no ".." segment), got ${JSON.stringify(value)}`);
    }
  }
  // The id = directory-name law (AD-9/AD-12): the kebab pattern is checked
  // above; here the value must equal the games/<id> directory it lives in.
  if (spec.matchesDir && typeof value === "string" && value !== ctxGameId) {
    errors.push(`${fieldPath}: id must equal the game directory name "${ctxGameId}", got ${JSON.stringify(value)}`);
  }
}

// One file's game id for the matchesDir law — set per manifest walked.
let ctxGameId = "";

function checkStringArray(value, spec, fieldPath, errors) {
  if (!Array.isArray(value)) {
    errors.push(`${fieldPath}: must be an array of strings`);
    return;
  }
  const seen = new Set();
  const p = spec.pattern ? PATTERNS[spec.pattern] : undefined;
  if (spec.pattern && p === undefined) {
    errors.push(`${fieldPath}: schema declares unknown pattern ${JSON.stringify(spec.pattern)}`);
  }
  for (const [i, item] of value.entries()) {
    if (typeof item !== "string") {
      errors.push(`${fieldPath}[${i}]: must be a string, got ${JSON.stringify(item)}`);
      continue;
    }
    if (p !== undefined && !p.test(item)) {
      errors.push(`${fieldPath}[${i}]: must match the ${spec.pattern} pattern, got ${JSON.stringify(item)}`);
    }
    if (seen.has(item)) errors.push(`${fieldPath}[${i}]: duplicate slot ${JSON.stringify(item)}`);
    else seen.add(item);
  }
}

// Recursive field check against a schema node's `fields` map: unknown keys
// rejected first (the field-path citation law), then each declared field by
// requiredness/type/bound/enum/pattern.
function checkFields(obj, node, prefix, errors) {
  const known = Object.keys(node.fields);
  for (const key of Object.keys(obj)) {
    if (!known.includes(key)) {
      const p = prefix ? `${prefix}.${key}` : key;
      errors.push(`${p}: unknown key ${JSON.stringify(key)} (known: ${known.join(", ")})`);
    }
  }
  for (const key of known) {
    const spec = node.fields[key];
    const p = prefix ? `${prefix}.${key}` : key;
    if (!(key in obj)) {
      if (spec.required) errors.push(`${p}: missing required field ${JSON.stringify(key)}`);
      continue;
    }
    const value = obj[key];
    if (spec.type === "object") {
      if (!isPlainObject(value)) {
        errors.push(`${p}: must be an object, got ${Array.isArray(value) ? "an array" : shown(value)}`);
        continue;
      }
      checkFields(value, spec, p, errors);
    } else if (spec.type === "stringArray") {
      checkStringArray(value, spec, p, errors);
    } else {
      checkScalar(value, spec, p, errors);
    }
  }
}

const errors = [];
if (statSyncSafe(gamesDir).isDirectory()) {
  const gameDirs = readdirSync(gamesDir).sort();
  if (onlyGame !== undefined && !statSyncSafe(path.join(gamesDir, onlyGame)).isDirectory()) {
    // The --game red-NOTHING sibling of the missing-games law: a scope
    // naming no game validated nothing, and an exit-0 would be a vacuous
    // green for the touched-game CI leg.
    errors.push(`games/${onlyGame}: no games/${onlyGame}/ under ${root} (--game named no game — the walk validated NOTHING; AD-12)`);
  }
  if (gameDirs.length === 0) {
    // An existing-but-empty games/ validates NOTHING either — same
    // anti-vacuous-green law as the missing-games else-leg below.
    errors.push(`games/: no game directories under ${root} (the walk validated NOTHING; AD-12)`);
  }
  for (const gameId of gameDirs) {
    if (onlyGame !== undefined && gameId !== onlyGame) continue; // --game scoping
    const gameDir = path.join(gamesDir, gameId);
    if (!statSyncSafe(gameDir).isDirectory()) continue;
    const manifestPath = path.join(gameDir, "manifest.json");
    if (!existsSync(manifestPath)) {
      errors.push(`games/${gameId}: no manifest.json (every game directory carries one, written against ci/manifest-schema.json; AD-12)`);
      continue;
    }
    const rel = `games/${gameId}/manifest.json`;
    let doc;
    try {
      doc = JSON.parse(readFileSync(manifestPath, "utf8"));
    } catch (err) {
      errors.push(`${rel}: not valid JSON: ${String(err)}`);
      continue;
    }
    if (!isPlainObject(doc)) {
      errors.push(`${rel}: manifest must be a JSON object`);
      continue;
    }
    ctxGameId = gameId;
    const fileErrors = [];
    checkFields(doc, schema, "", fileErrors);
    // Citation law (header): every field violation is prefixed with the
    // repo-relative manifest path, then cites the dotted field path.
    for (const e of fileErrors) errors.push(`${rel}: ${e}`);
  }
} else {
  // No games/ at all: the walk validated NOTHING — an exit-0 here would be
  // a vacuous green (a wrong --root would walk nothing and "pass").
  errors.push(`games/: no games/ directory under ${root} (point --root at a repo root; AD-12)`);
}

if (errors.length > 0) {
  for (const e of errors) console.error(`manifest-lint: ${e}`);
  console.error(`manifest-lint: ${errors.length} manifest schema violation(s) (AD-12)`);
  process.exit(1);
}
