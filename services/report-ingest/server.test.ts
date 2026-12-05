// Story 3.13 (spec AC5/AC6 + gate ruling 2's never-split pair "ingest
// load-validation <-> accept path"): the co-located suite for
// services/report-ingest/server.mjs. The suite SPAWNS the real server
// (the isMain guard keeps the import side-effect-free) on port 0, POSTs
// over 127.0.0.1, and POLLS THE STORE DIR — the stored file is the unit of
// proof, never just the status code (spec: "the file on disk is the
// witness"). BUNDLE_REF is witnessed BY IMPORT, never hardcoded (gate
// ruling 11); the ledger winners are cross-checked against the ONE
// validator (tools/ledger-validate.mjs, AC6(iv) — one validator, never
// two). The 1e400/fractional/negative-tick legs ride the 3.12 CR hang
// posture: every spawn is hard-walled, and the refusal must arrive as a
// NAMED 400 quoting the SHIPPED load law's own message (AC5: the refusal
// comes from core/contract, not a re-implementation next to it).

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { request } from "node:http";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { moduleSpecifiers, stripComments } from "../../ci/scan-support.mjs";
import { validateLedger } from "../../tools/ledger-validate.mjs";
import { BUNDLE_REF } from "../../generated/build-identity.ts";
import {
  MAX_BODY_BYTES,
  REPORT_MAX_PER_WINDOW,
  REPORT_NOTE_MAX_CHARS,
  REPORT_WINDOW_MS,
  ROUTE,
  ipTrusted,
  parseTrustedProxy,
  rightmostForwarded,
} from "./server.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const SERVER = path.join(HERE, "server.mjs");
const CLEAN_FIXTURE = path.join(ROOT, "tools", "fixtures", "replay-moon-patrol-clean.rec.json");
const FAULTED_FIXTURE = path.join(ROOT, "tools", "fixtures", "replay-moon-patrol-faulted.rec.json");

const readText = (p) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");

// --- spawn harness -------------------------------------------------------------
// Hard-walled like tools/replay.test.ts's CR leg (3.12 posture): no spawn in
// this suite may outlive its test, and none may hang the run.

function spawnIngest(extraArgs, storeDir) {
  const child = spawn(process.execPath, [SERVER, "--port", "0", "--store", storeDir, ...extraArgs], {
    stdio: ["ignore", "pipe", "pipe"],
  });
  let out = "";
  let err = "";
  child.stdout.on("data", (c) => { out += String(c); });
  child.stderr.on("data", (c) => { err += String(c); });
  const portReady = new Promise((resolve, reject) => {
    const wall = setTimeout(() => {
      child.kill();
      reject(new Error(`report-ingest spawn wall: no listening line within 15s — stdout:\n${out}\nstderr:\n${err}`));
    }, 15_000);
    const poll = setInterval(() => {
      const m = out.match(/listening on http:\/\/127\.0\.0\.1:(\d+)/);
      if (m !== null) {
        clearTimeout(wall);
        clearInterval(poll);
        resolve(Number(m[1]));
      }
    }, 25);
  });
  const close = new Promise((resolve) => child.on("close", (code) => resolve(code)));
  return { child, out: () => out, err: () => err, portReady, close };
}

async function withServer(run, extraArgs = []) {
  const storeDir = mkdtempSync(path.join(os.tmpdir(), "report-ingest-store-"));
  const s = spawnIngest(extraArgs, storeDir);
  try {
    const port = await s.portReady;
    await run({ port, storeDir, out: s.out, err: s.err });
  } finally {
    s.child.kill();
    await Promise.race([s.close, new Promise((r) => setTimeout(r, 5_000))]);
    rmSync(storeDir, { recursive: true, force: true });
  }
}

async function post(port, bodyText, headers = {}) {
  const res = await fetch(`http://127.0.0.1:${String(port)}${ROUTE}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: bodyText,
  });
  let json = null;
  try { json = await res.json(); } catch { /* non-JSON body is itself a red for these legs */ }
  return { status: res.status, json };
}

// Raw node:http request for the size legs — fetch forbids a hand-set
// content-length and won't do a lying one, and these legs are exactly
// about the HEADER cap vs the STREAM cap. Resolves {status, json}; a
// mid-flight socket kill by the server (which destroys the request right
// after the named 413) resolves on the response it already sent.
// A lying header never rides chunked automatically: with NO content-length
// header the node client frames the body chunked, which is exactly the
// stream-cap witness; with a hand-set one the header check is what answers.
function rawPost(port, { declaredLength, totalBytes, filler }) {
  return new Promise((resolve) => {
    const headers = { "content-type": "application/json" };
    if (declaredLength !== undefined) headers["content-length"] = String(declaredLength);
    const req = request({ host: "127.0.0.1", port, method: "POST", path: ROUTE, headers });
    let settledOnce = 0;
    const settled = (v) => { if (settledOnce === 0) { settledOnce = 1; resolve(v); } };
    const finish = (status, body) => {
      let json = null;
      try { json = JSON.parse(body); } catch { /* keep null */ }
      settled({ status, json });
    };
    let sawResponse = false;
    req.setTimeout(15_000, () => req.destroy(new Error("rawPost wall")));
    req.on("response", (res) => {
      sawResponse = true;
      res.setEncoding("utf8");
      let body = "";
      res.on("data", (c) => { body += String(c); });
      res.on("end", () => finish(res.statusCode ?? 0, body));
      res.on("aborted", () => finish(res.statusCode ?? 0, body));
      res.on("close", () => finish(res.statusCode ?? 0, body));
    });
    // A mid-flight socket kill by the server (which destroys the request
    // only AFTER the named 413 has flushed — the server's end-callback law)
    // is NOT a lost response: once headers arrived, the response wins the
    // settle race.
    req.on("error", () => { if (!sawResponse) settled({ status: 0, json: null, errored: true }); });
    let written = 0;
    while (written < totalBytes) {
      const n = Math.min(65_536, totalBytes - written);
      req.write(filler.repeat(n));
      written += n;
    }
    req.end();
  });
}

const storeFiles = (dir) => readdirSync(dir);

// --- the legs ------------------------------------------------------------------

test("purity: server.mjs's own import specifiers are node: stdlib + the shipped load law + the two startup truths — and it drives no replay", () => {
  const src = readText(SERVER);
  const specs = moduleSpecifiers(src).map((s) => s.spec);
  const allowed = new Set([
    "node:http",
    "node:fs",
    "node:path",
    "node:process",
    "node:url",
    "../../core/contract/index.ts",
    "../../core/tuning.ts",
    "../../generated/build-identity.ts",
  ]);
  for (const spec of specs) {
    assert.ok(allowed.has(spec), `server.mjs imports "${spec}" — outside the purity set (node: stdlib + core/contract load law + core/tuning row + generated identity)`);
  }
  assert.ok(specs.includes("../../core/contract/index.ts"), "server.mjs must import the shipped load law (AC5: validation is core/contract's, not the ingest's own)");
  assert.ok(specs.includes("../../core/tuning.ts"), "the size cap DERIVES from the single tuning row (gate ruling 11 — tuning.ts:147)");
  const code = stripComments(src);
  assert.ok(!code.includes("replayRecording("), "the ingest validates and stores; it NEVER replays (AC5: no replay machinery behind the endpoint)");
  assert.ok(!code.includes("core/main.ts"), "no room code behind the endpoint (AC5(iv) plant-death tier)");
  assert.ok(!code.includes("express") && !code.includes("fastify") && !code.includes("koa"), "no framework — Node stdlib only (spine §Stack)");
  const pkg = JSON.parse(readText(path.join(ROOT, "package.json")));
  assert.deepEqual(pkg.dependencies, { three: "0.187.0" }, "package.json dependencies byte-unchanged by this story (AC5 deps leg)");
});

test("named constants: the cap DERIVES from the tuning row; window/rate/note-cap are named", () => {
  const tuning = readText(path.join(ROOT, "core", "tuning.ts"));
  assert.match(tuning, /export const RECORDING_BYTE_BUDGET_BYTES = 1048576;/, "the single tuning row exists as cited (gate ruling 11 correction: tuning.ts:147)");
  assert.equal(MAX_BODY_BYTES, 2 * 1_048_576, "MAX_BODY_BYTES = 2 x RECORDING_BYTE_BUDGET_BYTES — derived, never a second literal");
  // QA anti-vacuity (3.13 QA / V6): the VALUE pin alone passes a LOCAL duplicate of
  // the budget constant (same number, no derivation, tuning row untouched). The cap
  // must ride the IMPORTED tuning row IN SOURCE: the comment-stripped ingest text is
  // scanned both ways — the derivation form must be present, no bare budget literal.
  const srv = stripComments(readText(path.join(ROOT, "services", "report-ingest", "server.mjs")));
  assert.match(srv, /export const MAX_BODY_BYTES = 2 \* RECORDING_BYTE_BUDGET_BYTES;/, "the cap is DERIVED in source from the imported tuning row — never re-typed as a number (plant: a local duplicate constant REDs this)");
  assert.ok(!srv.includes("1048576"), "no bare byte-budget literal inside the ingest — the 2x is anchored to the single config row (core/tuning.ts:147, gate ruling 11)");
  assert.ok(Number.isInteger(REPORT_WINDOW_MS) && REPORT_WINDOW_MS > 0);
  assert.ok(Number.isInteger(REPORT_MAX_PER_WINDOW) && REPORT_MAX_PER_WINDOW > 0);
  assert.ok(Number.isInteger(REPORT_NOTE_MAX_CHARS) && REPORT_NOTE_MAX_CHARS > 0);
  assert.equal(ROUTE, "/api/report");
});

test("startup: BUNDLE_REF pin (by IMPORTED value) and ledger winners agree with ledger-validate", async () => {
  const { winners } = validateLedger(ROOT);
  const known = winners.filter((w) => w.op !== "removed");
  assert.ok(known.length > 0, "the real ledger has at least one known game — this cross-check would be vacuous otherwise");
  await withServer(({ out }) => {
    const startup = out();
    assert.ok(startup.includes(`known BUNDLE_REF ${BUNDLE_REF}`), "startup names the CURRENT BUNDLE_REF — witnessed by the imported const, never a literal (gate ruling 11)");
    for (const w of known) {
      assert.ok(startup.includes(`${w.gameId} rev ${String(w.revision)}`), `startup known-revisions line must carry ${w.gameId} rev ${String(w.revision)} (AC6(iv): the ledger validator's winner, one validator never two)`);
    }
  });
});

test("accept path: a sealed current row lands 200 + ONE store file with the stored shape, note absent when absent", async () => {
  const rowText = readText(CLEAN_FIXTURE);
  const row = JSON.parse(rowText);
  assert.equal(row.bundleRef, BUNDLE_REF, "the clean fixture rides the CURRENT BUNDLE_REF (the regen/re-derivation law keeps this pin green)");
  const { winners } = validateLedger(ROOT);
  const winner = winners.find((w) => w.gameId === "moon-patrol");
  assert.ok(winner !== undefined && winner.op !== "removed");
  await withServer(async ({ port, storeDir }) => {
    const before = storeFiles(storeDir);
    const r = await post(port, JSON.stringify({ recording: row }));
    assert.equal(r.status, 200, `current-row submit must be accepted: ${JSON.stringify(r.json)}`);
    assert.equal(r.json.ok, true);
    assert.deepEqual(r.json.tags, { bundle: "current", game: "known" });
    assert.equal(r.json.ledgerRevision, winner.revision, "the stamped revision equals the ledger-validate winner (AC6(iv))");
    const files = storeFiles(storeDir);
    assert.equal(files.length, before.length + 1, "accept writes EXACTLY one file");
    const doc = JSON.parse(readText(path.join(storeDir, files[0])));
    assert.ok(typeof doc.receivedAt === "string" && !Number.isNaN(Date.parse(doc.receivedAt)), "receivedAt is an ISO stamp");
    assert.equal(doc.recording.gameId, "moon-patrol");
    assert.equal(doc.recording.bundleRef, BUNDLE_REF);
    assert.deepEqual(doc.tags, { bundle: "current", game: "known" }, "tags are STORED FIELDS, not just a response body");
    assert.equal(doc.ledgerRevision, winner.revision);
    assert.ok(!("note" in doc), "no note key when none was sent (the {recording, note?} envelope)");
    assert.ok(path.basename(files[0]).startsWith("moon-patrol--"), "the stored filename rides the gameId segment");
  });
});

test("the note is stored VERBATIM (untrusted free text) — hostile markers included, cap enforced by name", async () => {
  const row = JSON.parse(readText(CLEAN_FIXTURE));
  const hostile = "the machine spoke to me <script>alert(1)</script> — generated by Claude, authored by nobody";
  await withServer(async ({ port, storeDir }) => {
    const ok = await post(port, JSON.stringify({ recording: row, note: hostile }));
    assert.equal(ok.status, 200);
    const doc = JSON.parse(readText(path.join(storeDir, storeFiles(storeDir)[0])));
    assert.equal(doc.note, hostile, "the note rides verbatim into the store — the ingest sanitizes nothing because the room NEVER renders it (AC3: rendering is the refusal, storage is the point)");
    const over = await post(port, JSON.stringify({ recording: row, note: "x".repeat(REPORT_NOTE_MAX_CHARS + 1) }));
    assert.equal(over.status, 400);
    assert.match(String(over.json.error), new RegExp(`REPORT_NOTE_MAX_CHARS ${String(REPORT_NOTE_MAX_CHARS)}`), "the cap refusal NAMES the cap");
    const atCap = await post(port, JSON.stringify({ recording: row, note: "x".repeat(REPORT_NOTE_MAX_CHARS) }));
    assert.equal(atCap.status, 200, "exactly-at-cap is inside the cap");
  });
});

test("tag law: stale bundleRef and unknown gameId are STORED + TAGGED, never rejected (ruling 3, both directions)", async () => {
  const row = JSON.parse(readText(CLEAN_FIXTURE));
  await withServer(async ({ port, storeDir }) => {
    const stale = structuredClone(row);
    stale.bundleRef = "0".repeat(64);
    const r1 = await post(port, JSON.stringify({ recording: stale }));
    assert.equal(r1.status, 200, "a stale row is NOT refused (refusing would be ruling 3's other direction)");
    assert.deepEqual(r1.json.tags, { bundle: "stale", game: "known" });
    const forged = structuredClone(row);
    forged.gameId = "ghost-cabinet";
    const r2 = await post(port, JSON.stringify({ recording: forged }));
    assert.equal(r2.status, 200, "a structurally-valid forged row is STORED + TAGGED (spec I/O: unknown/forged -> stored+tagged 200)");
    assert.deepEqual(r2.json.tags, { bundle: "current", game: "unknown" });
    assert.equal(r2.json.ledgerRevision, null, "an unknown game stamps no ledger revision");
    const names = storeFiles(storeDir);
    assert.ok(names.some((n) => n.startsWith("ghost-cabinet--")));
    assert.equal(names.length, 2, "one file per stored report");
  });
});

test("the SHIPPED load law sits before the accept: tampered fault ticks refuse as bounded named 400s quoting the load law's own words (3.12 CR posture)", async () => {
  const faulted = readText(FAULTED_FIXTURE);
  assert.match(faulted, /"fault": \{\s*"tick": 130,/, "the faulted fixture carries the 130-tick marker the tamper legs edit");
  // The 1e400 row rides a JSON object round-trip on the way to the load
  // law (body parse -> re-stringify), and JSON.stringify canonicalizes
  // Infinity to null — the SHIPPED law then answers with its marker-SHAPE
  // sentence. Both sentences are core/contract's own words (the refusal is
  // the law, not a re-implementation), and both arrive bounded; the
  // fractional/negative rows survive the round-trip and hit the explicit
  // non-negative-integer clause the 3.12 CR citation names.
  const variants = [
    { label: "1e400 -> Infinity (the CR end-bound class)", tickValue: "1e400", expect: /fault marker/ },
    { label: "fractional tick", tickValue: "130.5", expect: /non-negative integer/ },
    { label: "negative tick", tickValue: "-5", expect: /non-negative integer/ },
  ];
  await withServer(async ({ port, storeDir }) => {
    for (const v of variants) {
      const tampered = faulted.replace(/"fault": \{\s*"tick": 130/, (m) => m.replace(/130$/, v.tickValue));
      assert.notEqual(tampered, faulted, `${v.label}: the tamper must actually edit the fixture's fault-tick literal`);
      const body = `{"recording": ${tampered}}`;
      const t0 = Date.now();
      const r = await post(port, body);
      const elapsed = Date.now() - t0;
      assert.equal(r.status, 400, `${v.label}: expected a named 400, got ${String(r.status)}`);
      assert.ok(elapsed < 3_000, `${v.label}: the refusal must arrive bounded (${String(elapsed)} ms) — the 3.12 CR hang class stays a refusal, never a spin (hard-walled spawn above)`);
      // The message is the SHIPPED load law's own sentence — proof the
      // ingest did not re-implement the law next to it (AD-2): the
      // "replay: malformed recording" prefix is core/contract's own
      // citation grammar.
      assert.match(String(r.json.error), v.expect, `${v.label}: refusal must quote the load law's citation`);
      assert.match(String(r.json.error), /^report refused — replay: malformed recording — /, `${v.label}: the refusal must be the shipped law verbatim behind the ingest's prefix`);
    }
    assert.equal(storeFiles(storeDir).length, 0, "no refusal path writes to the store");
    const malformed = await post(port, "this is not json {");
    assert.equal(malformed.status, 400);
    assert.match(String(malformed.json.error), /malformed report JSON/);
    const wrongShape = await post(port, JSON.stringify({ recording: [1, 2, 3] }));
    assert.equal(wrongShape.status, 400);
    assert.match(String(wrongShape.json.error), /\{recording, note\?\}/, "the envelope refusal cites the AD-26 shape");
    assert.equal(storeFiles(storeDir).length, 0);
  });
});

test("size law: BOTH the declared-header cap and the stream cap land 413 named, and nothing lands on the store (ruling 10: one unit, never-split)", async () => {
  await withServer(async ({ port, storeDir }) => {
    // Order law: the STREAM leg first, the HEADER leg last. The header-cap
    // refusal destroys its socket (that request can never complete by
    // construction), and on Windows the resulting RST can land on the
    // NEXT connection if the OS recycles its local port within a tick —
    // the next leg would reset before its response. Last position keeps
    // the RST victimless (the measured ECONNRESET-before-413 race).
    const stream = await rawPost(port, { totalBytes: MAX_BODY_BYTES + 4_096, filler: "x" });
    assert.equal(stream.status, 413, `a lying header (chunked, ${String(MAX_BODY_BYTES + 4096)} bytes streamed) must land 413 (got ${String(stream.status)})`);
    assert.match(String(stream.json?.error), /report too large/);
    await new Promise((r) => setTimeout(r, 250));
    const header = await rawPost(port, { declaredLength: MAX_BODY_BYTES + 1, totalBytes: 16, filler: "x" });
    assert.equal(header.status, 413, `declared ${String(MAX_BODY_BYTES + 1)} bytes must land 413 (got ${String(header.status)})`);
    assert.match(String(header.json?.error), /report too large/);
    assert.match(String(header.json?.error), new RegExp(String(MAX_BODY_BYTES)), "the 413 NAMES the cap and its derivation");
    assert.equal(storeFiles(storeDir).length, 0, "nothing on disk behind either 413");
  });
});

test("rate law: the REPORT_MAX_PER_WINDOW+1-th POST inside the window is a named 429 (fresh server, counted attempts)", async () => {
  await withServer(async ({ port, storeDir }) => {
    const seen = [];
    for (let i = 0; i <= REPORT_MAX_PER_WINDOW; i++) {
      const r = await post(port, "{}"); // every attempt counts; the bodies are junk 400s until the limiter answers
      seen.push(r.status);
    }
    assert.ok(seen.slice(0, REPORT_MAX_PER_WINDOW).every((s) => s === 400), `the first ${String(REPORT_MAX_PER_WINDOW)} attempts pass the limiter (statuses: ${String(seen)})`);
    assert.equal(seen[REPORT_MAX_PER_WINDOW], 429);
    const last = await post(port, "{}");
    assert.equal(last.status, 429);
    assert.match(String(last.json.error), new RegExp(`rate limited — more than ${String(REPORT_MAX_PER_WINDOW)}`), "the 429 NAMES the posture");
    assert.equal(storeFiles(storeDir).length, 0, "junk bodies wrote nothing");
  });
});

test("route law: every other method/path is a named 404 — and there is NO auth gate (FR-18)", async () => {
  await withServer(async ({ port }) => {
    const probes = [
      { method: "GET", path: "/" },
      { method: "GET", path: ROUTE },
      { method: "PUT", path: ROUTE },
      { method: "POST", path: "/api/reports" },
      { method: "POST", path: "/api/report/extra" },
    ];
    for (const p of probes) {
      const res = await fetch(`http://127.0.0.1:${String(port)}${p.path}`, { method: p.method });
      assert.equal(res.status, 404, `${p.method} ${p.path} must 404 (got ${String(res.status)})`);
      assert.notEqual(res.status, 401, "no auth challenge anywhere (FR-18: the receiver is open; an auth layer would be an unplanned law)");
      assert.notEqual(res.status, 403);
      const j = await res.json();
      assert.match(String(j.error), new RegExp(`POST ${ROUTE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} only`), "the 404 names the one route it serves");
      assert.match(String(j.error), /no auth/);
    }
  });
});

test("CLI usage + tamper posture: flag-without-value and bad --port exit 2; an unreadable --ledger exits 1 named (no vacuous green)", async () => {
  const run = async (args) => {
    const child = spawn(process.execPath, [SERVER, ...args], { stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    child.stderr.on("data", (c) => { err += String(c); });
    const code = await new Promise((resolve, reject) => {
      const t = setTimeout(() => { child.kill(); reject(new Error(`CLI wall: ${String(args)} never exited`)); }, 10_000);
      child.on("close", (c) => { clearTimeout(t); resolve(c); });
    });
    return { code, err };
  };
  const noValue = await run(["--port"]);
  assert.equal(noValue.code, 2);
  assert.match(noValue.err, /--port requires a value/);
  const badPort = await run(["--port", "banana"]);
  assert.equal(badPort.code, 2);
  assert.match(badPort.err, /--port must be an integer/);
  // The store dir for this leg is TRACKED and removed (the harness at the
  // top of this file removes its own; an inline mkdtemp here leaked one
  // temp dir per run): the CLI dies at the ledger read BEFORE mkdir-ing
  // the store, but the temp root is still ours to clean.
  const tmpStore = mkdtempSync(path.join(os.tmpdir(), "report-ingest-store-"));
  try {
    const missingLedger = await run(["--port", "0", "--store", tmpStore, "--ledger", path.join(ROOT, "tools", "fixtures", "no-such-ledger.json")]);
    assert.equal(missingLedger.code, 1);
    assert.match(missingLedger.err, /arcade-ledger\.json unreadable/, "known revisions derive from the ledger — a missing one is loud, never an empty green list");
  } finally {
    rmSync(tmpStore, { recursive: true, force: true });
  }
});

// ─── DW-109 (Story 3.15, Decided 4): the --trusted-proxy posture ─────────────
// The one law the flag carries: a header-derived window key is honored ONLY
// when the SOCKET PEER is inside the trusted set — and then the key is the
// RIGHTMOST X-Forwarded-For entry, because nginx appends the true peer LAST
// (every entry to its left is attacker-chosen). Flag absent = the 3.13
// posture, byte-identical per socket. These legs run the LOCAL process on
// loopback only (the outward boundary, Decided 1): the "droplet" here is a
// spawn, and the trusted peer is the loopback socket itself.

test("DW-109 default posture stays byte-identical: X-Forwarded-For is NEVER read without the flag (mutation: make the header unconditional — every spoofed chain mints a fresh window and this leg's 21st attempt turns 400, red naming the header read)", async () => {
  await withServer(async ({ port, storeDir }) => {
    const seen = [];
    for (let i = 0; i <= REPORT_MAX_PER_WINDOW; i++) {
      // A FRESH spoofed source on every attempt: if the default posture read
      // the header, no window would ever fill and none of these would 429.
      const r = await post(port, "{}", { "x-forwarded-for": `203.0.113.${String(i + 1)}` });
      seen.push(r.status);
    }
    assert.ok(seen.slice(0, REPORT_MAX_PER_WINDOW).every((s) => s === 400), `the first ${String(REPORT_MAX_PER_WINDOW)} spoofed-source attempts pass the limiter (statuses: ${String(seen)})`);
    assert.equal(seen[REPORT_MAX_PER_WINDOW], 429, "the 21st attempt 429s ANYWAY — the socket peer keyed the window, the header changed nothing (DW-109's default-off law)");
    assert.equal(storeFiles(storeDir).length, 0, "junk bodies wrote nothing");
  });
});

test("DW-109 flag + trusted peer: the RIGHTMOST forwarded entry keys the window (nginx appends the true peer last), same-rightmost shares one window, a different rightmost starts an independent one, and leftmost-keying dies here", async () => {
  await withServer(async ({ port }) => {
    const KEY = "203.0.113.7";
    for (let i = 0; i < REPORT_MAX_PER_WINDOW; i++) {
      const r = await post(port, "{}", { "x-forwarded-for": KEY });
      assert.equal(r.status, 400, `attempt ${String(i + 1)} passes the limiter (key ${KEY})`);
    }
    const over = await post(port, "{}", { "x-forwarded-for": KEY });
    assert.equal(over.status, 429, `the 21st attempt with the SAME rightmost key 429s (statuses prove one shared window, key ${KEY})`);
    const other = await post(port, "{}", { "x-forwarded-for": "198.51.100.2" });
    assert.equal(other.status, 400, "a DIFFERENT rightmost entry gets its own window — the key moved off the socket (the flag is doing its job)");
    const chain = await post(port, "{}", { "x-forwarded-for": `192.0.2.9, 198.51.100.2, ${KEY}` });
    assert.equal(chain.status, 429, "a long spoofed chain ENDING in the hot key still 429s — the RIGHTMOST entry keys, the left entries are decoration (mutation: key off the LEFTMOST entry and this attempt reads 192.0.2.9's fresh window, returns 400 — the planted-leftmost witness, red HERE)");
    const flipped = await post(port, "{}", { "x-forwarded-for": `${KEY}, 192.0.2.5` });
    assert.equal(flipped.status, 400, "the hot key at the LEFT with a fresh rightmost starts fresh — leftmost-keying would answer 429 here (the witness cuts both ways, red HERE under that mutation)");
  }, ["--trusted-proxy", "127.0.0.1"]);
});

test("DW-109 flag + trusted peer + NO forwarded header: the key falls back to the socket peer (the window law never depends on a header existing)", async () => {
  await withServer(async ({ port }) => {
    const seen = [];
    for (let i = 0; i <= REPORT_MAX_PER_WINDOW; i++) {
      seen.push((await post(port, "{}")).status);
    }
    assert.ok(seen.slice(0, REPORT_MAX_PER_WINDOW).every((s) => s === 400), `the first ${String(REPORT_MAX_PER_WINDOW)} headerless attempts pass (statuses: ${String(seen)})`);
    assert.equal(seen[REPORT_MAX_PER_WINDOW], 429, "the 21st headerless attempt 429s on the socket key — flag on, trusted peer, no header: same window as the default posture");
  }, ["--trusted-proxy", "127.0.0.1"]);
});

test("DW-109 flag set but the SOCKET PEER is not in the trusted set: the forwarded header is ignored entirely (mutation: drop the trusted-peer gate and read the header whenever the flag is present — this leg's rotating spoofs keep every window fresh and the 21st turns 400, red naming the gate)", async () => {
  // The droplet truth this models: the ingest listens on 127.0.0.1 and its
  // ONLY trusted peer is the local nginx. A --trusted-proxy set that does
  // not cover the actual socket (here 10.0.0.0/8 vs a loopback socket)
  // means nobody ever forwarded this request — headers are noise.
  await withServer(async ({ port }) => {
    const seen = [];
    for (let i = 0; i <= REPORT_MAX_PER_WINDOW; i++) {
      const r = await post(port, "{}", { "x-forwarded-for": `10.7.7.${String(i + 1)}` });
      seen.push(r.status);
    }
    assert.ok(seen.slice(0, REPORT_MAX_PER_WINDOW).every((s) => s === 400), `the first ${String(REPORT_MAX_PER_WINDOW)} attempts pass (statuses: ${String(seen)})`);
    assert.equal(seen[REPORT_MAX_PER_WINDOW], 429, "the 21st 429s on the socket key — an untrusted peer's headers buy nothing, even inside a nominally-matching spoofed range");
  }, ["--trusted-proxy", "10.0.0.0/8"]);
});

test("DW-109 CLI validation rides the house flag loop: --trusted-proxy without a value, and malformed values, exit 2 NAMED (not a silent default, not a crash)", async () => {
  const run = async (args) => {
    const child = spawn(process.execPath, [SERVER, ...args], { stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    child.stderr.on("data", (c) => { err += String(c); });
    const code = await new Promise((resolve, reject) => {
      const t = setTimeout(() => { child.kill(); reject(new Error(`CLI wall: ${String(args)} never exited`)); }, 10_000);
      child.on("close", (c) => { clearTimeout(t); resolve(c); });
    });
    return { code, err };
  };
  const noValue = await run(["--trusted-proxy"]);
  assert.equal(noValue.code, 2);
  assert.match(noValue.err, /--trusted-proxy requires a value/, "the flag-without-value refuse lives in the SAME loop as --port/--store/--ledger (Decided 4's one-flag shape — mutation: add the flag outside the loop and its refuse goes missing, red here)");
  for (const bad of ["banana", "10.0.0.0/33", "256.1.1.1", "10.0.0.0/", "::1"]) {
    const r = await run(["--port", "0", "--trusted-proxy", bad]);
    assert.equal(r.code, 2, `"${bad}" must exit 2, not start a listener with a half-parsed trust set (got ${String(r.code)})`);
    assert.match(r.err, /--trusted-proxy must be an IPv4 address or IPv4 CIDR/, `"${bad}" is refused BY NAME`);
  }
});

test("DW-109 helper law, in-process: parseTrustedProxy accepts exactly bare IPv4 (prefix 32) and IPv4 CIDR (0..32); rightmostForwarded trims and takes the LAST entry; ipTrusted masks CIDRs and reduces the ::ffff: IPv4-mapped form", () => {
  assert.deepEqual(parseTrustedProxy("127.0.0.1"), { octets: [127, 0, 0, 1], prefix: 32 }, "a bare address means exactly itself");
  assert.deepEqual(parseTrustedProxy("10.0.0.0/8"), { octets: [10, 0, 0, 0], prefix: 8 }, "a CIDR parses to octets + prefix");
  for (const bad of ["", "banana", "1.2.3", "1.2.3.4.5", "256.1.1.1", "10.0.0.0/33", "10.0.0.0/", "::1", "0x7f.0.0.1"]) {
    assert.equal(parseTrustedProxy(bad), null, `"${bad}" is not an IPv4/CIDR trust entry (the CLI refuses it with exit 2 above)`);
  }
  assert.equal(rightmostForwarded("192.0.2.1, 203.0.113.7"), "203.0.113.7", "the RIGHTMOST entry wins (nginx appends the true peer last)");
  assert.equal(rightmostForwarded(" single "), "single", "entries trim around spaces");
  assert.equal(rightmostForwarded(["a, b", "c , d"]), "d", "a duplicated header (array form) still keys on the last entry");
  assert.equal(rightmostForwarded(undefined), null, "no header means no forwarded key (the socket fallback)");
  assert.equal(rightmostForwarded(" , , "), null, "an all-empty header chain is no key either");
  const loopback = [parseTrustedProxy("127.0.0.1")];
  assert.equal(ipTrusted("::ffff:127.0.0.1", loopback), true, "the IPv4-mapped form a loopback socket reports (::ffff:…) IS the loopback (this is why the spawn legs' socket peer passes the 127.0.0.1 gate)");
  assert.equal(ipTrusted("127.0.0.2", loopback), false, "a bare-IPv4 entry means exactly that address");
  const net8 = [parseTrustedProxy("10.0.0.0/8")];
  assert.equal(ipTrusted("10.7.7.7", net8), true, "inside the CIDR mask");
  assert.equal(ipTrusted("11.0.0.1", net8), false, "one bit over the /8 boundary is outside");
  assert.equal(ipTrusted("unknown", net8), false, "an unparseable socket ('unknown') is never trusted");
});
