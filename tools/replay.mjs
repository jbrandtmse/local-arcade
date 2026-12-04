#!/usr/bin/env node
// Story 3.12 headless replay CLI (AD-2/AD-5/AD-26): the thin shell over the
// SHIPPED replayer core (core/contract/replayer.ts) — arg parse, exit codes,
// localized output. All replay law (load posture, tick alignment, fault
// marker re-fire, end detection) lives at the contract seam; this file adds
// no replay law of its own, so the CLI and the in-room service can never
// drift apart (3.12 Decided 1 — one harness, every tier). Imports ride
// core/contract/index.ts and generated/game-registry.ts directly — the
// ci/l1-gate.mjs native-TS idiom (Node type-strips .ts; engines-pinned LTS).
//
// Output law (epics:755 "periodic hashes localize divergence"): a failing
// drive NAMES the first differing cycle with its expected/actual hashes —
// never a bare verdict. Stale rows REFUSE at load naming both refs (AC8/
// ruling 6); --stale-ok is the explicit builder cross-build override and its
// output stays localized from the first REAL divergence. The registry is the
// only sim surface (AD-1): an unknown gameId refuses — no sim is fabricated.
//
// Exit codes (Code Map: exit 0/1): 0 = the recording reproduced; 1 = refused
// (malformed / stale / unknown game) or diverged (localized). Deterministic,
// zero LLM, zero network, no new dependency.

import { readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { BUNDLE_REF } from "../generated/build-identity.ts";
import { gameRegistry } from "../generated/game-registry.ts";
import { loadRecording, replayRecording } from "../core/contract/index.ts";

const USAGE = "usage: node tools/replay.mjs <recording.json> [--stale-ok]";

const args = process.argv.slice(2);
const staleOk = args.includes("--stale-ok");
const positionals = args.filter((a) => a !== "--stale-ok");
if (positionals.length !== 1) {
  console.error(`replay: ${positionals.length === 0 ? "no recording file given" : `expected exactly one recording file, got ${String(positionals.length)}`} — ${USAGE}`);
  process.exit(1);
}

let raw;
try {
  raw = readFileSync(path.resolve(positionals[0]), "utf8");
} catch {
  console.error(`replay: cannot read recording file ${positionals[0]}`);
  process.exit(1);
}

// Load posture lives at the seam: malformed JSON and broken shapes refuse
// with named reasons (the ring tolerant-reader idiom), and a stale
// bundleRef refuses naming BOTH refs unless --stale-ok was passed.
let rec;
try {
  rec = loadRecording(raw, { staleOk });
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}

const entry = gameRegistry.find((e) => e.id === rec.gameId);
if (entry === undefined) {
  console.error(`replay: no registry entry for gameId "${rec.gameId}" — the sealed build's generated registry is the only sim surface (AD-1)`);
  process.exit(1);
}

if (staleOk && rec.bundleRef !== BUNDLE_REF) {
  console.log(`replay: stale-ok — recording.bundleRef ${rec.bundleRef} != current BUNDLE_REF ${BUNDLE_REF}; driving anyway (builder cross-build posture, 3.12 ruling 6)`);
}

const res = replayRecording(entry.createSim, rec);

if (res.ok) {
  if (res.endReason === "marker") {
    console.log(`replay: ${res.gameId} reproduced — fault marker ${res.fault.expected.errorId} re-fired BYTE-IDENTICALLY at tick ${String(res.endTick)}; ${String(res.samplesCompared)} recorded hashes matched`);
  } else {
    console.log(`replay: ${res.gameId} reproduced — ${String(res.samplesCompared)} recorded hashes matched, ${res.endReason} end at tick ${String(res.endTick)}`);
  }
  process.exit(0);
}

if (res.firstDivergence) {
  console.log(`replay: ${res.gameId} first differing cycle ${String(res.firstDivergence.tick)}: expected ${res.firstDivergence.expected} actual ${res.firstDivergence.actual}`);
}
if (res.fault !== undefined && res.fault.match !== true) {
  const fired = res.fault.fired === undefined
    ? "the re-drive fired no fault"
    : `the re-drive fired ${res.fault.fired.errorId} at tick ${String(res.fault.fired.tick)}`;
  console.log(`replay: ${res.gameId} fault marker NOT reproduced — recorded ${res.fault.expected.errorId} at tick ${String(res.fault.expected.tick)}; ${fired}`);
}
if (res.endReason === "not-ended") {
  console.log(`replay: ${res.gameId} sealed end never re-presented within the drive bound — last matched sample at tick ${String(res.samples.length === 0 ? rec.openTick : res.samples[res.samples.length - 1].tick)}`);
}
process.exit(1);
