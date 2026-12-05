// Story 3.13 AC3/AC4 co-located suite for core/report.ts: the payload law
// ({recording, note?} ONLY + PII canaries + the builder touches no device
// store), the ONE-fetch-site census across core/**+games/** (the dual
// falsifiability partner of the sealed-check recognizer — gate ruling 4),
// the recognizer-shape source pin, and the base-url source pin (AC4(v):
// same-origin is structural; tools tier owns the override).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { moduleSpecifiers, stripComments } from "../ci/scan-support.mjs";
import { buildReportPayload, submitReport, type ReportPayload } from "./report.ts";
import type { RunRecording } from "./recorder.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const REPORT_SLOT_FETCH = /\bfetch\(\s*["']\/api\/report["']\s*,\s*\{[^}]*method:\s*["']POST["']/; // the sealed-check.mjs:68 law, mirrored to pin the SOURCE shape
const METHOD_FIRST_STRICT = /\bfetch\(\s*["']\/api\/report["']\s*,\s*\{\s*method:\s*"POST"/; // stricter than the recognizer: method is literally the first property

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

// Census scope: shipped runtime code — every core/**/*.ts and every
// games/**/*.{js,ts}, minus every *.test.* (the house scan law: the
// harnesses themselves may speak to local test servers).
function shippedSources(): { rel: string; src: string; stripped: string }[] {
  const files: string[] = [];
  for (const f of walk(path.join(ROOT, "core"))) if (f.endsWith(".ts")) files.push(f);
  for (const f of walk(path.join(ROOT, "games"))) if (f.endsWith(".js") || f.endsWith(".ts")) files.push(f);
  return files
    .filter((f) => !path.basename(f).includes(".test."))
    .map((f) => {
      const src = readFileSync(f, "utf8").replace(/\r\n/g, "\n");
      return { rel: path.relative(ROOT, f).split(path.sep).join("/"), src, stripped: stripComments(src) };
    });
}

const row = (): RunRecording => ({
  gameId: "moon-patrol",
  bundleRef: "f".repeat(64),
  seed: 7,
  mode: "attract",
  openTick: 0,
  bootEpoch: "a1b2c3d4-0000-4000-8000-000000000000",
  inputChanges: [],
  stateHashes: [{ tick: 0, hash: "0123456789abcdef" }],
  finalStateHash: "0123456789abcdef",
});

test("payload law: buildReportPayload is {recording, note?} and NOTHING else", () => {
  const r = row();
  const bare = buildReportPayload(r);
  assert.deepEqual(Object.keys(bare), ["recording"], "no note, no note-key");
  assert.deepEqual(bare, { recording: r });
  const withNote = buildReportPayload(r, "the joystick sticks");
  assert.deepEqual(Object.keys(withNote), ["recording", "note"], "exactly two top-level keys, never a third (AC3(iii) extra-key witness fires against this builder)");
  assert.equal(withNote.note, "the joystick sticks");
  assert.equal((withNote.recording as RunRecording).gameId, "moon-patrol", "the row rides verbatim — the builder copies no fields, it wraps the ring bytes");
  const noteEmpty = buildReportPayload(r, "");
  assert.deepEqual(Object.keys(noteEmpty), ["recording", "note"], "an empty note was passed -> it rides (optionality is the CALLER's absence, not the empty string)");
});

test("PII posture: the built payload carries no identity, and the builder touches no device store / identity source", () => {
  const payload: ReportPayload = buildReportPayload(row(), "score: 9999 — J. Brandt");
  const text = JSON.stringify(payload);
  for (const canary of ["visitorId", "initials", "localStorage", "session"]) {
    assert.ok(!text.includes(canary), `payload text must carry no "${canary}" (3.11 construction law, NFR-5)`);
  }
  const src = stripComments(readFileSync(path.join(ROOT, "core", "report.ts"), "utf8").replace(/\r\n/g, "\n"));
  for (const banned of ["localStorage", "visitorId", "currentSeed", "arcade."]) {
    assert.ok(!src.includes(banned), `core/report.ts source references "${banned}" — the payload builder is ring-bytes + note ONLY (mutation witness: builder appends visitorId() -> this leg REDs)`);
  }
});

test("census: exactly ONE fetch site across core/**+games/**, in core/report.ts, in the recognizer shape (AC4 dual falsifiability)", () => {
  const sources = shippedSources();
  assert.ok(sources.length > 20, "the census walk saw a plausible shipped tree (anti-vacuous)");
  const sites: { rel: string; at: number }[] = [];
  const mentions: string[] = [];
  let beacon = 0;
  let ws = 0;
  let xhr = 0;
  let es = 0;
  for (const { rel, stripped } of sources) {
    for (const m of stripped.matchAll(/\bfetch\s*\(/g)) sites.push({ rel, at: m.index ?? 0 });
    if (rel !== "core/report.ts" && /\bfetch\b/.test(stripped)) mentions.push(rel);
    beacon += (stripped.match(/\bsendBeacon\b/g) ?? []).length;
    ws += (stripped.match(/\bWebSocket\b/g) ?? []).length;
    xhr += (stripped.match(/\bXMLHttpRequest\b/g) ?? []).length;
    es += (stripped.match(/\bEventSource\b/g) ?? []).length;
  }
  assert.deepEqual(sites.map((s) => s.rel), ["core/report.ts"], `the bundle's ONE standing outbound site must be core/report.ts — found ${String(sites.length)}: ${String(sites.map((s) => s.rel).join(", "))}`);
  // Token-level leg (CR F2): the call-form census above is BLIND to an
  // alias — `const smuggle = fetch; smuggle("/api/report", ...)` never
  // matches /\bfetch\s*\(/, and window["fetch"] evades it the same way, at
  // BOTH the source census and the dist recognizer. The standing exception
  // is one site in core/report.ts: NO other shipped file may even mention
  // the fetch global. (Tripwire against accident, not against an
  // adversarial kernel edit — same posture as every text gate here.)
  assert.deepEqual(mentions, [], `shipped files outside core/report.ts must never mention the fetch global — found: ${String(mentions.join(", "))} (mutation witness: \`const smuggle = fetch;\` in core/claim-check.ts reddens THIS leg while the call-form census stays GREEN)`);
  assert.deepEqual([beacon, ws, xhr, es], [0, 0, 0, 0], "the other enumerated primitives have NO exception (sealed-check.mjs:57–59 law) — none may occur in shipped sources at all");
  const reportSrc = sources.find((s) => s.rel === "core/report.ts")!.stripped;
  assert.ok(REPORT_SLOT_FETCH.test(reportSrc), "the shipped source site sits in the recognizer's measured shape — the sealed scan's window sees the same text it scans after minify (a shape drift reddens HERE at test time, not only at build)");
  assert.ok(METHOD_FIRST_STRICT.test(reportSrc), "method:\"POST\" is the FIRST property before any nested brace (the [^}]* window law)");
});

test("base-url source pin (AC4(v)): baseUrl is defined ONLY in core/report.ts and referenced NOWHERE else in shipped sources", () => {
  for (const { rel, stripped } of shippedSources()) {
    if (rel === "core/report.ts") continue;
    assert.ok(!stripped.includes("baseUrl"), `${rel} references baseUrl — the room's same-origin law is structural, not config (AC4(v))`);
  }
  const self = stripComments(readFileSync(path.join(ROOT, "core", "report.ts"), "utf8").replace(/\r\n/g, "\n"));
  assert.ok(self.includes("baseUrl"), "the tools-tier seam must exist (anti-vacuous pin)");
});

test("runtime purity: core/report.ts imports NOTHING but the recorder type — no node:, no stores", () => {
  const src = readFileSync(path.join(ROOT, "core", "report.ts"), "utf8").replace(/\r\n/g, "\n");
  const specs = moduleSpecifiers(src).map((s) => s.spec);
  assert.deepEqual(specs, ["./recorder.ts"], "the egress module's only import is the row type (Code Map: 'no node: imports (runtime code)')");
});

test("submit shape (runtime tier): the room path POSTs the literal relative path — and the tools tier's baseUrl rides the init for a base-aware harness fetch", async () => {
  const realFetch = globalThis.fetch;
  const seen: { input: string; methodFirst: boolean; init: Record<string, unknown> }[] = [];
  try {
    globalThis.fetch = ((input: string, init: RequestInit) => {
      seen.push({ input, methodFirst: Object.keys(init)[0] === "method", init: init as Record<string, unknown> });
      return Promise.resolve({ ok: true, status: 200 } as Response);
    }) as typeof globalThis.fetch;
    const ack = await submitReport(buildReportPayload(row()), { baseUrl: "http://127.0.0.1:9" });
    assert.deepEqual(ack, { ok: true, status: 200 }, "the ack is the RESPONSE outcome — the fixture stages on it and never reads the body (AC3: the note is never rendered)");
    assert.equal(seen.length, 1, "exactly one call per submit");
    assert.equal(seen[0]!.input, "/api/report", "the fetch TARGET is the relative literal — baseUrl never enters the URL argument (same-origin is structural)");
    assert.equal(seen[0]!.init.method, "POST");
    assert.ok(seen[0]!.methodFirst, "method is the first init property at runtime too (the recognizer shape, runtime twin)");
    assert.equal(seen[0]!.init.baseUrl, "http://127.0.0.1:9", "the tools tier's base rides the init for the base-aware harness fetch (test tier only — ruling 5)");
    const room = await submitReport(buildReportPayload(row()));
    assert.deepEqual(room, { ok: true, status: 200 });
    assert.ok(!("baseUrl" in seen[1]!.init), "the room call (no opts) sends a plain RequestInit — the extension key is absent, not undefined");
  } finally {
    globalThis.fetch = realFetch;
  }
});
