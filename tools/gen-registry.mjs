#!/usr/bin/env node
// Build-time game registry generator (AD-11/AD-9; Story 3.3 rewired onto the
// ledger: the arcade-ledger.json winner per id is the game list — the room's
// game presence is a function of the ledger, not git order; a `removed` winner
// emits nothing). Deterministic: sorted entries, fixed template, no
// timestamps — re-emit must be byte-identical. The generated module
// re-exports only the sim halves to the kernel tick site (AD-1/AD-2).
// seed/controls come from the winner's Manifest (AD-9: the sole seed source);
// source paths derive by convention (sim games/<id>/sim/index.js, adapter
// games/<id>/presentation/adapter.js, assets games/<id>/assets/*.json — the
// optional ones skipped when absent; ledger rows and Manifests carry none).
// The ledger is validated with tools/ledger-validate.mjs's validateLedger —
// one validator, never two. Zero LLM calls, pure deterministic script (AD-18).

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import process from "node:process";
import { validateLedger } from "./ledger-validate.mjs";
import { buildCandidateRow, mergeCandidateWinners, CANDIDATE_OPS } from "./candidate-row.mjs";

const args = process.argv.slice(2);
function argValue(name, fallback) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
}

for (const flag of ["--root", "--cwd", "--out", "--candidate", "--op"]) {
  const i = args.indexOf(flag);
  if (i >= 0 && args[i + 1] === undefined) {
    console.error(`gen-registry: ${flag} requires a value`);
    process.exit(2);
  }
}

// Story 3.9: `--root` joins `--cwd` as the root flag — the ci/gate sibling
// spelling the append ladder uses for every leg; `--cwd` stays the original
// spelling and neither changes behavior (when both are passed, --root wins).
const cwd = path.resolve(argValue("--root", argValue("--cwd", process.cwd())));
const outPath = path.resolve(cwd, argValue("--out", path.join("generated", "game-registry.ts")));

function fail(message) {
  console.error(`gen-registry: ${message}`);
  process.exit(1);
}

function dieLedger(errors) {
  for (const e of errors) console.error(`gen-registry: ${e}`);
  console.error(`gen-registry: arcade-ledger.json invalid — ${String(errors.length)} violation(s), nothing emitted (AD-9)`);
  process.exit(1);
}

const candidateId = argValue("--candidate", undefined);
const candidateOp = argValue("--op", "registered");
if (candidateId !== undefined && !CANDIDATE_OPS.includes(candidateOp)) {
  console.error(`gen-registry: --op must be one of: ${CANDIDATE_OPS.join(", ")} (got ${JSON.stringify(candidateOp)})`);
  process.exit(2);
}

// The ledger is the input (AD-9/AD-11): validate, then take the winner per id.
// Invalid history dies PRE-EMISSION — nothing is written on any ledger red.
// Story 3.9 (DW-83's pre-registration tier): `--candidate <gameId>` splices
// the virtual row (the one the append ladder is about to land, hashed off
// the CURRENT on-disk Manifest) into the winner scan — the layout-lint
// candidate posture, law in tools/candidate-row.mjs. The committed path
// (no --candidate) is byte-identical to before, and the ledger itself is
// never written here: tools/ledger-append.mjs stays its only writer (AD-9).
let winners;
if (candidateId !== undefined) {
  const built = buildCandidateRow(cwd, candidateId, candidateOp);
  if (built.fatal !== undefined) {
    console.error(`gen-registry: ${built.fatal}`);
    process.exit(1);
  }
  if (built.bootstrap) {
    // The bootstrap posture (mirrors ci/layout-lint.mjs): no history at all
    // — the validator has nothing to validate; buildCandidateRow already
    // refused any op but `registered` on this path.
    winners = mergeCandidateWinners([], built.row);
  } else {
    const { errors, winners: committed } = validateLedger(cwd, built.row);
    if (errors.length > 0) dieLedger(errors);
    winners = mergeCandidateWinners(committed, built.row);
  }
} else {
  const { errors, winners: committed } = validateLedger(cwd);
  if (errors.length > 0) dieLedger(errors);
  winners = committed;
}

// The kernel reaction library (Story 1.6, AD-23): authored impulse mappings
// may only name these reactions. Mirrors the REACTIONS table in
// core/patrons/presenter.ts — that suite source-pins the two lists together,
// so this script stays dependency-free (it must run under bare node).
const REACTIONS = ["flinch", "jump", "slam"];
const entries = [];
for (const winner of winners) {
  if (winner.op === "removed") continue; // the id left the room: no import, no entry
  const id = winner.gameId;
  // Winner Manifest (AD-9 sole seed source): seed/controls read here, nowhere
  // else. validateLedger already proved it exists and parses for live winners;
  // read defensively so a same-instant swap cannot turn into a stack crash.
  const manifestPath = path.join(cwd, "games", id, "manifest.json");
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  } catch (err) {
    fail(`winner (${id}): manifest.json unreadable: ${String(err)}`);
  }
  if (typeof manifest !== "object" || manifest === null || Array.isArray(manifest)) {
    fail(`winner (${id}): manifest.json must be a JSON object`);
  }
  const entry = { id };
  // Integer, not merely finite: the kernel scheduler validates integer
  // authored seeds at track() (32-bit derived-seed arithmetic), so the
  // build gate must not emit a seed the boot site would reject.
  if (manifest.seed !== undefined) {
    if (!Number.isInteger(manifest.seed)) {
      fail(`winner (${id}): seed must be an integer number when present`);
    }
    entry.seed = manifest.seed;
  }
  // Story 3.8 (CAP-11 half, AD-12): the authored score direction rides the
  // winner's Manifest onto the entry — the PB service's direction law with
  // no runtime fetch. Additive: absent on the Manifest = no field (the
  // service's whole-game default decides); a non-boolean value dies at the
  // build like the seed law.
  if (manifest.scoreHigherIsBetter !== undefined) {
    if (typeof manifest.scoreHigherIsBetter !== "boolean") {
      fail(`winner (${id}): scoreHigherIsBetter must be a boolean when present`);
    }
    entry.scoreHigherIsBetter = manifest.scoreHigherIsBetter;
  }
  // Convention-derived source paths (AD-9/AD-12: neither ledger row nor
  // Manifest carries paths). The sim half's home law (Story 1.10, DW-5;
  // AD-1/AD-2/AD-13) is now structural — the path IS games/<id>/sim/
  // index.js — and its existence stays enforced at build.
  const simRel = `games/${id}/sim/index.js`;
  if (!existsSync(path.resolve(cwd, simRel))) {
    fail(`winner (${id}): sim source not found: ${simRel} (sim paths derive by convention and must exist under games/${id}/sim/ — AD-1 plugin direction)`);
  }
  entry.simPath = simRel;
  const presRel = `games/${id}/presentation/adapter.js`;
  if (existsSync(path.resolve(cwd, presRel))) entry.presPath = presRel;
  // Controls come from the Manifest (AD-7 declared scheme). Strict at the
  // controls level: a typo like "butons" would emit the entry with a silently
  // missing slot leg (the emission below re-reads fixed keys), so an unknown
  // controls key must die like an unknown entry key used to.
  if (manifest.controls !== undefined) {
    const c = manifest.controls;
    if (typeof c !== "object" || c === null || Array.isArray(c)) {
      fail(`winner (${id}): controls must be an object`);
    }
    for (const key of Object.keys(c)) {
      if (key !== "vocab" && key !== "axes" && key !== "buttons" && key !== "aim") {
        fail(`winner (${id}): unknown controls field ${JSON.stringify(key)} (known: vocab, axes, buttons, aim)`);
      }
    }
    if (!Number.isFinite(c.vocab)) {
      fail(`winner (${id}): controls.vocab must be a finite number`);
    }
    for (const leg of ["axes", "buttons", "aim"]) {
      if (!Array.isArray(c[leg]) || !c[leg].every((s) => typeof s === "string")) {
        fail(`winner (${id}): controls.${leg} must be an array of strings`);
      }
    }
    entry.controls = c;
  }
  // Story 1.6: the authored impulse mapping is validated HERE and embedded
  // into the generated module as parsed data (AD-11/AD-18: the sealed build
  // fetches nothing; a bad mapping fails the build, never runtime). The asset
  // path is conventional (games/<id>/assets/impulse-mapping.json); absent =
  // no impulses block, present-but-bad = build death.
  const impulseRel = `games/${id}/assets/impulse-mapping.json`;
  if (existsSync(path.resolve(cwd, impulseRel))) {
    let mapping;
    try {
      mapping = JSON.parse(readFileSync(path.resolve(cwd, impulseRel), "utf8"));
    } catch (err) {
      fail(`winner (${id}): impulse mapping is not valid JSON: ${String(err)}`);
    }
    if (typeof mapping !== "object" || mapping === null || Array.isArray(mapping)) {
      fail(`winner (${id}): impulse mapping must be an object of event name -> reaction name`);
    }
    for (const [event, reaction] of Object.entries(mapping)) {
      if (typeof reaction !== "string" || !REACTIONS.includes(reaction)) {
        fail(`winner (${id}): impulse mapping value ${JSON.stringify(reaction)} for event ${JSON.stringify(event)} is not a kernel reaction (known: ${REACTIONS.join(", ")})`);
      }
    }
    // Fixed key order (sorted): byte-identical re-emits must not depend on
    // the asset file's key order — the same rule as the controls vocab legs.
    entry.impulses = Object.fromEntries(
      Object.entries(mapping).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
    );
  }
  // Story 3.17 (AD-25/DW-136 embedding half, AD-11/AD-18): the authored
  // dialogue tree is the sibling asset — conventional path
  // (games/<id>/assets/dialogue.json), validated HERE, embedded VERBATIM as
  // parsed data (the kernel dialogue stage re-validates nothing at track());
  // absent = the game voices nothing from a tree (the room-level handoff
  // exchange still voices); present-but-bad = build death naming the game.
  // The tree rides the same fixed-key-order law as impulses/controls:
  // sorted event keys, {id,line} node order — asset key order must never
  // leak into emitted bytes. The handoff cue keys are REFUSED here: the
  // room-level exchange is authored in core/room/handoff-scripts.ts (AD-25),
  // and a game asset must not be able to forge it.
  const dialogueRel = `games/${id}/assets/dialogue.json`;
  if (existsSync(path.resolve(cwd, dialogueRel))) {
    let asset;
    try {
      asset = JSON.parse(readFileSync(path.resolve(cwd, dialogueRel), "utf8"));
    } catch (err) {
      fail(`winner (${id}): dialogue asset is not valid JSON: ${String(err)}`);
    }
    if (typeof asset !== "object" || asset === null || Array.isArray(asset)) {
      fail(`winner (${id}): dialogue asset must be an object (schemaVersion, notes, tree)`);
    }
    for (const key of Object.keys(asset)) {
      if (key !== "schemaVersion" && key !== "notes" && key !== "tree") {
        fail(`winner (${id}): unknown dialogue asset field ${JSON.stringify(key)} (known: schemaVersion, notes, tree)`);
      }
    }
    if (asset.schemaVersion !== 1) {
      fail(`winner (${id}): dialogue asset schemaVersion must be exactly 1`);
    }
    if (asset.notes !== undefined && typeof asset.notes !== "string") {
      fail(`winner (${id}): dialogue asset notes must be a string when present`);
    }
    if (typeof asset.tree !== "object" || asset.tree === null || Array.isArray(asset.tree)) {
      fail(`winner (${id}): dialogue asset tree must be an object of event key -> non-empty branch array`);
    }
    const tree = {};
    for (const [event, branch] of Object.entries(asset.tree)) {
      if (event === "handoff-out" || event === "handoff-in") {
        fail(`winner (${id}): dialogue tree key ${JSON.stringify(event)} is reserved for the room-level handoff exchange (AD-25 — authored in core/room/handoff-scripts.ts, never in a game asset)`);
      }
      if (!Array.isArray(branch) || branch.length === 0) {
        fail(`winner (${id}): dialogue branch ${JSON.stringify(event)} must be a non-empty array of {id, line} nodes`);
      }
      const nodes = [];
      for (const [n, node] of branch.entries()) {
        if (typeof node !== "object" || node === null || Array.isArray(node)) {
          fail(`winner (${id}): dialogue node ${event}[${n}] must be an object {id, line}`);
        }
        for (const key of Object.keys(node)) {
          if (key !== "id" && key !== "line") {
            fail(`winner (${id}): dialogue node ${event}[${n}]: unknown field ${JSON.stringify(key)} (known: id, line)`);
          }
        }
        if (typeof node.id !== "string" || node.id === "") {
          fail(`winner (${id}): dialogue node ${event}[${n}]: id must be a non-empty string`);
        }
        if (typeof node.line !== "string" || node.line.trim() === "") {
          fail(`winner (${id}): dialogue node ${event}[${n}]: line must be a non-empty string`);
        }
        // Fixed node key order: the asset's key order must not leak into
        // emitted bytes — the same rule as the attract-sound notes.
        nodes.push({ id: node.id, line: node.line });
      }
      tree[event] = nodes;
    }
    entry.dialogue = Object.fromEntries(
      Object.entries(tree).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
    );
  }
  // Story 2.1 (AD-7/AD-18): the attract-loop RECIPE is the sibling asset —
  // conventional path (games/<id>/assets/attract-sound.json), validated HERE,
  // embedded as parsed data; a bad recipe fails the build, never the browser.
  const attractRel = `games/${id}/assets/attract-sound.json`;
  if (existsSync(path.resolve(cwd, attractRel))) {
    let recipe;
    try {
      recipe = JSON.parse(readFileSync(path.resolve(cwd, attractRel), "utf8"));
    } catch (err) {
      fail(`winner (${id}): attract sound recipe is not valid JSON: ${String(err)}`);
    }
    if (typeof recipe !== "object" || recipe === null || Array.isArray(recipe)) {
      fail(`winner (${id}): attract sound recipe must be an object (sampleRate, loopSeconds, wave, gain, notes)`);
    }
    for (const key of Object.keys(recipe)) {
      if (key !== "sampleRate" && key !== "loopSeconds" && key !== "wave" && key !== "gain" && key !== "notes") {
        fail(`winner (${id}): unknown attract sound recipe field ${JSON.stringify(key)} (known: sampleRate, loopSeconds, wave, gain, notes)`);
      }
    }
    // Bounds, not just positivity: createBuffer REJECTS sampleRates
    // outside the browser range and length 0 at boot — a shape-valid but
    // unusable recipe must die at the build gate (the fail-fast law), not
    // turn into a workbench swap in the browser.
    if (!Number.isInteger(recipe.sampleRate) || recipe.sampleRate < 8000 || recipe.sampleRate > 192000) {
      fail(`winner (${id}): attract sound recipe sampleRate must be an integer in [8000, 192000] (the AudioBuffer createBuffer range)`);
    }
    if (!Number.isFinite(recipe.loopSeconds) || recipe.loopSeconds <= 0) {
      fail(`winner (${id}): attract sound recipe loopSeconds must be a positive finite number`);
    }
    if (Math.round(recipe.loopSeconds * recipe.sampleRate) < 1) {
      fail(`winner (${id}): attract sound recipe renders an empty buffer (loopSeconds x sampleRate rounds to 0)`);
    }
    if (recipe.wave !== "square" && recipe.wave !== "triangle") {
      fail(`winner (${id}): attract sound recipe wave must be "square" or "triangle" (known: square, triangle)`);
    }
    if (!Number.isFinite(recipe.gain) || recipe.gain < 0 || recipe.gain > 1) {
      fail(`winner (${id}): attract sound recipe gain must be a finite number in [0, 1]`);
    }
    if (!Array.isArray(recipe.notes) || recipe.notes.length === 0) {
      fail(`winner (${id}): attract sound recipe notes must be a non-empty array`);
    }
    const notes = [];
    for (const [n, note] of recipe.notes.entries()) {
      if (typeof note !== "object" || note === null || Array.isArray(note)) {
        fail(`winner (${id}): attract sound note ${n} must be an object (start, end, freq, amp)`);
      }
      for (const key of Object.keys(note)) {
        if (key !== "start" && key !== "end" && key !== "freq" && key !== "amp") {
          fail(`winner (${id}): attract sound note ${n}: unknown field ${JSON.stringify(key)} (known: start, end, freq, amp)`);
        }
      }
      for (const leg of ["start", "end", "freq", "amp"]) {
        if (!Number.isFinite(note[leg])) {
          fail(`winner (${id}): attract sound note ${n}: ${leg} must be a finite number`);
        }
      }
      if (note.freq <= 0) {
        fail(`winner (${id}): attract sound note ${n}: freq must be positive`);
      }
      if (note.start < 0 || note.end <= note.start) {
        fail(`winner (${id}): attract sound note ${n}: must satisfy 0 <= start < end`);
      }
      if (note.end > recipe.loopSeconds) {
        fail(`winner (${id}): attract sound note ${n}: end ${String(note.end)} exceeds loopSeconds ${String(recipe.loopSeconds)}`);
      }
      if (note.amp < 0 || note.amp > 1) {
        fail(`winner (${id}): attract sound note ${n}: amp must be in [0, 1]`);
      }
      // Fixed key order: the asset's key order must not leak into emitted
      // bytes — the same rule as the controls vocab legs.
      notes.push({ start: note.start, end: note.end, freq: note.freq, amp: note.amp });
    }
    entry.attractSound = {
      sampleRate: recipe.sampleRate,
      loopSeconds: recipe.loopSeconds,
      wave: recipe.wave,
      gain: recipe.gain,
      notes,
    };
  }
  entries.push(entry);
}
entries.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

// Identifier per game: prefix + PascalCase(id) — 'g' for the sim half, 'p'
// for the presentation half; always valid, stable, and parallel names.
// "a1" and "a-1" would collide on gA1; fail loudly rather than emit a module
// with a duplicate import binding.
function localName(id, prefix) {
  return prefix + id.split("-").map((part) => part[0].toUpperCase() + part.slice(1)).join("");
}
const byName = new Map();
for (const entry of entries) {
  const name = localName(entry.id, "g");
  if (byName.has(name)) {
    fail(`identifier collision: "${byName.get(name)}" and "${entry.id}" both map to ${name}`);
  }
  byName.set(name, entry.id);
}

// Import specifiers are relative to the generated file, forward-slash style.
function relSpec(target) {
  let rel = path.relative(path.dirname(outPath), target).replaceAll("\\", "/");
  if (!rel.startsWith(".")) rel = `./${rel}`;
  return rel;
}

const lines = [
  "// GENERATED by tools/gen-registry.mjs - do not edit.",
  "// Re-exports the sim halves to the kernel tick site and presentation",
  "// halves to the render site (AD-1/AD-2/AD-11).",
  `import type { GameRegistryEntry } from "${relSpec(path.join(cwd, "core", "contract", "index.ts"))}";`,
  "",
];
for (const entry of entries) {
  lines.push(`import { createSim as ${localName(entry.id, "g")} } from "${relSpec(path.resolve(cwd, entry.simPath))}";`);
  if (entry.presPath !== undefined) {
    lines.push(`import { createPresentation as ${localName(entry.id, "p")} } from "${relSpec(path.resolve(cwd, entry.presPath))}";`);
  }
}
if (entries.length > 0) lines.push("");
lines.push("export const gameRegistry: GameRegistryEntry[] = [");
for (const entry of entries) {
  const fields = [`id: ${JSON.stringify(entry.id)}`];
  if (entry.seed !== undefined) fields.push(`seed: ${JSON.stringify(entry.seed)}`);
  if (entry.scoreHigherIsBetter !== undefined) fields.push(`scoreHigherIsBetter: ${JSON.stringify(entry.scoreHigherIsBetter)}`);
  fields.push(`createSim: ${localName(entry.id, "g")}`);
  if (entry.presPath !== undefined) fields.push(`createPresentation: ${localName(entry.id, "p")}`);
  if (entry.controls !== undefined) {
    // Fixed key order (vocab, axes, buttons, aim): byte-identical re-emits
    // must not depend on the Manifest's key order.
    fields.push(
      `controls: ${JSON.stringify({
        vocab: entry.controls.vocab,
        axes: entry.controls.axes,
        buttons: entry.controls.buttons,
        aim: entry.controls.aim,
      })}`,
    );
  }
  if (entry.impulses !== undefined) {
    // Parsed mapping data embedded in the module (already sorted at
    // validation time — the asset's key order cannot leak into bytes).
    fields.push(`impulses: ${JSON.stringify(entry.impulses)}`);
  }
  if (entry.dialogue !== undefined) {
    // Parsed dialogue tree embedded VERBATIM (event keys sorted at
    // validation time; {id,line} node order fixed — Story 3.17).
    fields.push(`dialogue: ${JSON.stringify(entry.dialogue)}`);
  }
  if (entry.attractSound !== undefined) {
    // Parsed attract-loop recipe data embedded in the module (fixed key
    // order established at validation time).
    fields.push(`attractSound: ${JSON.stringify(entry.attractSound)}`);
  }
  lines.push(`  { ${fields.join(", ")} },`);
}
lines.push("];", "");

mkdirSync(path.dirname(outPath), { recursive: true });
writeFileSync(outPath, lines.join("\n"));
console.log(`gen-registry: ${entries.length} entr${entries.length === 1 ? "y" : "ies"} -> ${outPath}`);

// --- identity leg (Story 3.11, AD-26/AD-18/AD-21) ---------------------------
// BUNDLE_REF: the content address of the SHIPPED bundle's inputs, baked as
// a const the runtime can read (core/recorder.ts stamps every recording
// with it — a 3.12 replay must know which exact bundle produced its inputs;
// AD-21's sealed-bundle law: the identity is computed BUILD-side, the
// shipped code does no fs/git work and makes no outbound call).
//
// The walk: core/** + games/** + generated/** — minus every `*.test.*`
// (test bytes are not bundle inputs) minus generated/build-identity.ts
// itself (a file cannot carry its own hash). Canonical bytes: utf8 with
// CRLF folded to LF — an autocrlf checkout and an LF checkout address the
// same logical content (the hash binds content, not checkout bytes). Per
// file: sha256 over the canonical bytes; the file list is sorted by posix
// path and chained as `<path>\n<file-sha>\n`; BUNDLE_REF is the sha256 of
// the whole chain. Deterministic and timestamp-free — byte-identical
// re-emit, the same law as the registry above. The leg runs AFTER the
// registry write, so a ledger red still dies pre-emission with NOTHING
// written (existing law).

const IDENTITY_ROOTS = ["core", "games", "generated"];
const IDENTITY_SELF = "generated/build-identity.ts";

function sha256Hex(text) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function canonicalText(filePath) {
  // EOL fold: \r\n -> \n (and a lone \r, defensive) — logical content only.
  return readFileSync(filePath, "utf8").replaceAll("\r\n", "\n").replaceAll("\r", "\n");
}

function walkBundleFiles(absDir, relDir, found) {
  for (const item of readdirSync(absDir, { withFileTypes: true })) {
    if (item.isDirectory()) {
      walkBundleFiles(path.join(absDir, item.name), relDir === "" ? item.name : `${relDir}/${item.name}`, found);
    } else if (item.isFile()) {
      found.push(relDir === "" ? item.name : `${relDir}/${item.name}`);
    }
  }
  return found;
}

const walked = [];
for (const root of IDENTITY_ROOTS) {
  const abs = path.join(cwd, root);
  if (!existsSync(abs)) continue; // a root that does not exist contributes nothing (fixture posture)
  walkBundleFiles(abs, root, walked);
}
const inputFiles = walked
  .filter((rel) => !/\.test\.[^/]*$/.test(rel.slice(rel.lastIndexOf("/") + 1)))
  .filter((rel) => rel !== IDENTITY_SELF)
  .sort();
let identityChain = "";
for (const rel of inputFiles) {
  identityChain += `${rel}\n${sha256Hex(canonicalText(path.join(cwd, ...rel.split("/"))))}\n`;
}
const bundleRef = sha256Hex(identityChain);

const identityLines = [
  "// GENERATED by tools/gen-registry.mjs - do not edit; regenerate.",
  "// BUNDLE_REF (AD-26): content address of the shipped bundle's inputs —",
  "// core/** + games/** + generated/** minus every *.test.* minus this",
  "// file; per file, sha256 over utf8 bytes with CRLF folded to LF, paths",
  "// sorted posix-style and chained as `<path>\\n<file-sha>\\n` before the",
  "// final hash. Build-side only — the bundle bakes this const, it does no",
  "// fs/git work and makes no outbound call (AD-18/AD-21). Regenerate with",
  "// `node tools/gen-registry.mjs` (the drift leg: git diff --exit-code).",
  `export const BUNDLE_REF = ${JSON.stringify(bundleRef)};`,
  "",
];
const identityPath = path.join(cwd, "generated", "build-identity.ts");
mkdirSync(path.dirname(identityPath), { recursive: true });
writeFileSync(identityPath, identityLines.join("\n"));
console.log(`gen-registry: BUNDLE_REF ${bundleRef} over ${inputFiles.length} input file(s) -> ${identityPath}`);
