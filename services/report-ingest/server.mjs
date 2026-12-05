#!/usr/bin/env node
// Story 3.13 (FR-18, CAP-13, AD-26 Reporting sub-rule @spine:235): the thin
// report ingest — the ONE server-side receiver for the bundle's single
// standing outbound exception (the same-origin POST from core/report.ts).
// Node 26 stdlib ONLY (spine §Stack:281; package.json dependencies byte-
// unchanged — AC5's deps leg pins it): no framework, no auth (FR-18:68),
// no rate-limiter dependency (the limiter below is the in-memory fixed
// window the spec names).
//
// Direct-import purity leg (server.test.ts scans this module's import
// specifiers): node: stdlib + core/contract/ (the ONE load law) + the
// generated/ identity const + the single core/tuning.ts row the size cap
// DERIVES from (gate ruling 11: RECORDING_BYTE_BUDGET_BYTES at
// core/tuning.ts:147). No framework, no core/main.ts, no games/**, no
// tools/. (Transitively the shipped load law reaches core/supervisor.ts by
// construction — the closure of the LAW, not of this file's imports; the
// leg scans this file's own specifiers, and AC5(iv) names express +
// core/main.ts as the plant deaths.)
//
// Laws this file owns:
// - Routes: POST /api/report ONLY; every other method/path is a named 404
//   (no auth gate exists — an auth layer would contradict FR-18's open
//   receiver).
// - Size: MAX_BODY_BYTES = 2 × RECORDING_BYTE_BUDGET_BYTES — DERIVED from
//   the single-config row at core/tuning.ts:147, never a second literal.
//   content-length check AND a hard stream cap (a lying header still
//   lands 413 named, nothing written). Size-capping alone is NOT the
//   numeric law: a tampered "tick":1e400 parses to Infinity and would
//   spin an end-search — that is what the shipped load law refuses, below.
// - Rate: fixed-window, in-memory, per client IP; the window and cap are
//   NAMED constants (3.12 CR posture: a bounded refusal, never a hang).
// - Load-validation BEFORE any accept and before any replay machinery:
//   every submission's recording rides the SHIPPED core/contract
//   loadRecording law — one numeric/tick law, never re-implemented (AD-2;
//   the 3.12 CR hang class fails as a named 400, bounded). The freshness
//   clause of that law is read with the builder override ({staleOk:true})
//   ONLY so the ingest can TAG a non-current bundleRef instead of
//   rejecting it (ruling 3: "tagged rather than silently accepting" fails
//   in BOTH directions) — the staleness verdict here is the tag law
//   below, computed against the startup read of
//   generated/build-identity.ts. The ingest NEVER drives a replay (no
//   replayRecording call site — the suite scans it).
// - Known revisions at startup (Decided 3): generated/build-identity.ts +
//   arcade-ledger.json (winning revision per gameId, AD-9@125 semantics).
//   No hand-maintained list, no git, no bundleRef history.
// - Tags are STORED FIELDS, not verdicts: every structurally-valid
//   submission gets 200 + a file in --store carrying
//   {receivedAt, recording, note, tags:{bundle, game}, ledgerRevision};
//   stale/unknown are stored+tagged, never rejected.
// - Storage law (DW-110, Decided 1 ratified — the DOCUMENTED BOUNDED
//   STORE): the ingest is append-only and NEVER deletes or prunes a
//   stored report — nothing in this file rotates, trims or ages files
//   out. The store's bound is the owner's pull → verify → clear runbook
//   cadence (deploy/README.md), never code here: the store is the
//   droplet's ONLY non-reproducible state, so a startup/keep-last-N
//   prune (the mapped alternative) stays UNADOPTED. Header contract —
//   zero behavior change; the never-deletes posture plus one file per
//   accepted report is what every server.test.ts count leg witnesses.
//
// CLI (the ci/tools sibling conventions): --port (0 = ephemeral for tests),
// --store <dir>, --ledger <path> (default the repo root's
// arcade-ledger.json), --trusted-proxy <ip-or-cidr> (DW-109 — see the law
// block below; default OFF); flag-without-value exits 2. The co-located suite
// imports the named constants and SPAWNS the real node:http server on
// port 0 (the isMain guard binds the listener only as the CLI).

import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

import { loadRecording } from "../../core/contract/index.ts";
import { RECORDING_BYTE_BUDGET_BYTES } from "../../core/tuning.ts";
import { BUNDLE_REF } from "../../generated/build-identity.ts";

// --- named law constants ------------------------------------------------------

/** Size cap — DERIVED (the 3.7 one-config law): 2x the recording byte
 * budget row at core/tuning.ts:147. A structurally-valid sealed row fits
 * the budget; 2x is the headroom for the envelope (recording + note + the
 * POST's JSON framing). */
export const MAX_BODY_BYTES = 2 * RECORDING_BYTE_BUDGET_BYTES;

/** Fixed rate-limit window, ms (in-memory, per client IP). */
export const REPORT_WINDOW_MS = 60_000;

/** Requests to POST /api/report allowed per client IP per window. */
export const REPORT_MAX_PER_WINDOW = 20;

/** Note cap, chars (FR-18: the note is untrusted free text; the ingest
 * caps it, the room never renders it). */
export const REPORT_NOTE_MAX_CHARS = 2000;

/** The one accepted route. */
export const ROUTE = "/api/report";

// --- DW-109 (Story 3.15, Decided 4): proxy trust ---------------------------------
// One flag, --trusted-proxy <ip-or-cidr>, default OFF: absent, every window
// keys on the socket peer exactly as shipped in 3.13 (byte-identical
// posture). Present, a header-derived key is honored ONLY when the socket
// peer itself is inside the trusted set — and then the key is the RIGHTMOST
// X-Forwarded-For entry, because nginx appends the true peer LAST
// (deploy/nginx/arcade.conf's $proxy_add_x_forwarded_for): everything to
// the left of the rightmost entry is attacker-chosen. An untrusted socket
// peer means nobody forwarded this request — headers are noise.

/** Parse one --trusted-proxy value: a bare IPv4 (== prefix 32, exactly
 * itself) or an IPv4 CIDR (prefix 0..32). Returns {octets, prefix} or null
 * for anything else (the CLI exits 2, named, on null). */
export function parseTrustedProxy(raw) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/(\d{1,2}))?$/.exec(String(raw));
  if (m === null) return null;
  const octets = [m[1], m[2], m[3], m[4]].map(Number);
  if (octets.some((o) => o > 255)) return null;
  const prefix = m[5] === undefined ? 32 : Number(m[5]);
  if (prefix > 32) return null;
  return { octets, prefix };
}

/** The forwarded chain's key: the LAST non-empty entry of a (possibly
 * duplicated, possibly space-padded) X-Forwarded-For header, or null when
 * the header carries nothing. RIGHTMOST is the entry the trusted proxy
 * vouches for; leftmost-keying is the DW-109 mutation the suite names. */
export function rightmostForwarded(value) {
  if (value === undefined) return null;
  const flat = (Array.isArray(value) ? value : [value])
    .flatMap((v) => String(v).split(","))
    .map((v) => v.trim())
    .filter((v) => v !== "");
  return flat.length === 0 ? null : flat[flat.length - 1];
}

/** True iff `addr` (socket-peer form — IPv4-mapped ::ffff:a.b.c.d reduced)
 * is inside one of the parsed trust entries. Anything unparseable —
 * "unknown", a raw IPv6 peer — is never trusted: the flag's whole point is
 * that trust is a statement about the PEER, not the payload. */
export function ipTrusted(addr, entries) {
  const s = String(addr ?? "");
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(s);
  const dotted = mapped !== null ? mapped[1] : s;
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(dotted);
  if (m === null) return false;
  const octets = [m[1], m[2], m[3], m[4]].map(Number);
  if (octets.some((o) => o > 255)) return false;
  return entries.some((e) => {
    for (let i = 0; i < 4; i++) {
      const keep = Math.max(0, Math.min(8, e.prefix - i * 8));
      const mask = keep === 0 ? 0 : (0xff << (8 - keep)) & 0xff;
      if ((octets[i] & mask) !== (e.octets[i] & mask)) return false;
    }
    return true;
  });
}

// --- ledger winners (AD-9 semantics, read at startup) -------------------------
// Highest revision wins per gameId (the append-only ledger's winner law,
// same semantics as tools/ledger-validate.mjs — the suite cross-checks the
// two agree, AC6(iv); the ingest keeps this read dependency-free because
// tools/ sits OUTSIDE this service's import purity set).

function readWinners(ledgerPath) {
  const rows = JSON.parse(readFileSync(ledgerPath, "utf8"));
  if (!Array.isArray(rows)) throw new Error(`ledger at ${ledgerPath} is not an array`);
  const winners = new Map(); // gameId -> {revision, op}
  for (const row of rows) {
    if (row == null || typeof row.gameId !== "string" || typeof row.revision !== "number") continue;
    const prev = winners.get(row.gameId);
    if (prev === undefined || row.revision >= prev.revision) {
      winners.set(row.gameId, { revision: row.revision, op: typeof row.op === "string" ? row.op : "registered" });
    }
  }
  return winners;
}

const isMain =
  process.argv[1] != null && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  const args = process.argv.slice(2);
  for (const flag of ["--port", "--store", "--ledger", "--trusted-proxy"]) {
    const i = args.indexOf(flag);
    if (i >= 0 && args[i + 1] === undefined) {
      console.error(`report-ingest: ${flag} requires a value (0 = ephemeral port for --port)`);
      process.exit(2);
    }
  }
  const argValue = (flag, fallback) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : fallback;
  };
  const cliRoot = path.resolve(import.meta.dirname, "..", "..");
  const port = Number(argValue("--port", "8787"));
  if (!Number.isInteger(port) || port < 0 || port > 65_535) {
    console.error(`report-ingest: --port must be an integer in [0, 65535] (0 = ephemeral) — got "${String(argValue("--port", "8787"))}"`);
    process.exit(2);
  }
  const storeDir = path.resolve(argValue("--store", path.join(process.cwd(), "report-store")));
  const ledgerPath = path.resolve(argValue("--ledger", path.join(cliRoot, "arcade-ledger.json")));
  // DW-109 (Decided 4): ONE flag, parsed before any listener exists — a
  // malformed trust set is a usage error (exit 2), never a half-trusted
  // server. null (flag absent) keeps the 3.13 per-socket posture byte-
  // identical.
  const trustedRaw = argValue("--trusted-proxy", null);
  let trustedEntries = null;
  if (trustedRaw !== null) {
    const parsed = parseTrustedProxy(trustedRaw);
    if (parsed === null) {
      console.error(`report-ingest: --trusted-proxy must be an IPv4 address or IPv4 CIDR (e.g. 127.0.0.1 or 127.0.0.0/8) — got "${String(trustedRaw)}"`);
      process.exit(2);
    }
    trustedEntries = [parsed];
  }

  // Startup reads (Decided 3): the two repo truths, no hand-maintained list.
  let winners;
  try {
    winners = readWinners(ledgerPath);
  } catch (err) {
    console.error(`report-ingest: arcade-ledger.json unreadable at ${ledgerPath}: ${String(err)} — known revisions derive from the ledger (AD-9)`);
    process.exit(1);
  }
  mkdirSync(storeDir, { recursive: true });

  const stampCounts = new Map(); // client IP -> {windowStart, count} — fixed window
  let fileSeq = 0;

  const rateLimited = (ip) => {
    const now = Date.now();
    const s = stampCounts.get(ip) ?? { windowStart: now, count: 0 };
    if (now - s.windowStart >= REPORT_WINDOW_MS) {
      s.windowStart = now;
      s.count = 0;
    }
    s.count += 1;
    stampCounts.set(ip, s);
    return s.count > REPORT_MAX_PER_WINDOW;
  };

  // DW-109's window key. Default (flag absent): the socket peer, exactly
  // the 3.13 bytes. Flag present AND the socket peer inside the trusted
  // set: the RIGHTMOST forwarded entry (the one nginx appended —
  // deploy/nginx/arcade.conf); no header or an all-empty chain falls back
  // to the socket. Trusted set present but the socket NOT in it: header
  // noise, socket keys. The trusted-peer gate is what makes reading the
  // header safe at all.
  const clientKey = (req) => {
    const peer = req.socket.remoteAddress ?? "unknown";
    if (trustedEntries === null) return peer;
    if (!ipTrusted(peer, trustedEntries)) return peer;
    const forwarded = rightmostForwarded(req.headers["x-forwarded-for"]);
    return forwarded !== null ? forwarded : peer;
  };

  const safeName = (gameId) => {
    // The stored filename rides the (shape-validated, untrusted-content)
    // gameId — one basename segment, never a path.
    const clean = gameId.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 64);
    return `${clean}--${String(Date.now())}--${String(fileSeq++)}.json`;
  };

  const server = createServer((req, res) => {
    // DW-109: the window key (default posture byte-identical to 3.13 —
    // with the flag absent clientKey returns the socket peer verbatim).
    const ip = clientKey(req);
    const url = (req.url ?? "").split("?")[0];

    if (req.method !== "POST" || url !== ROUTE) {
      res.writeHead(404, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: `no route: ${String(req.method)} ${url} — the ingest serves POST ${ROUTE} only (no auth gate: FR-18)` }));
      return;
    }
    if (rateLimited(ip)) {
      res.writeHead(429, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: `rate limited — more than ${String(REPORT_MAX_PER_WINDOW)} reports from this client within ${String(REPORT_WINDOW_MS)} ms (fixed window, in-memory)` }));
      return;
    }

    // Hard caps — a body is never read past MAX_BODY_BYTES by either the
    // declared header or the actual stream, and nothing lands on disk on
    // any refusal path. `answered` guards the late req "error"/"aborted"
    // that req.destroy() itself fires, so a refusal never double-answers.
    const chunks = [];
    let received = 0;
    let answered = false;

    const declared = Number(req.headers["content-length"]);
    if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
      answered = true;
      res.writeHead(413, { "content-type": "application/json" });
      // The refusal flushes BEFORE the socket dies (end-callback destroy) —
      // destroying first can discard a response on a congested inbound
      // stream, and the named refusal is the whole point of the cap.
      res.end(JSON.stringify({ error: `report too large — ${String(declared)} bytes exceeds the ${String(MAX_BODY_BYTES)}-byte cap (2 x RECORDING_BYTE_BUDGET_BYTES, derived from core/tuning.ts:147)` }), () => {
        req.destroy();
      });
      return;
    }

    // Hard stream cap: a lying/absent content-length never streams past
    // the cap either.
    req.on("data", (c) => {
      received += c.length;
      if (received > MAX_BODY_BYTES) {
        if (!answered) {
          answered = true;
          res.writeHead(413, { "content-type": "application/json" });
          // No socket destroy here (the header-cap path may destroy — its
          // request is unfinishable by construction): destroying a socket
          // with unread inbound data sends an RST, and an RST discards the
          // very response bytes the client still needs — the named 413
          // would vanish. The request is DRAINED instead (chunks past the
          // cap are dropped, never buffered — memory stays bounded), and
          // the idle-socket timeout below bounds a client that streams
          // forever.
          res.end(JSON.stringify({ error: `report too large — stream exceeded the ${String(MAX_BODY_BYTES)}-byte cap (2 x RECORDING_BYTE_BUDGET_BYTES, derived from core/tuning.ts:147)` }));
        }
        return; // chunks past the cap are never collected, answered or not
      }
      chunks.push(c);
    });
    req.on("error", () => {
      if (!answered) {
        answered = true;
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "report refused — the request stream ended broken" }));
      }
    });
    req.on("end", () => {
      if (answered) return;
      answered = true;
      const bodyText = Buffer.concat(chunks).toString("utf8");
      let body;
      try {
        body = JSON.parse(bodyText);
      } catch {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "report refused — malformed report JSON (the {recording, note?} envelope must parse)" }));
        return;
      }
      if (
        body === null ||
        typeof body !== "object" ||
        Array.isArray(body) ||
        body.recording === null ||
        typeof body.recording !== "object" ||
        Array.isArray(body.recording)
      ) {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: `report refused — expected the {recording, note?} envelope (AD-26:235 verbatim: recording bytes + note ONLY)` }));
        return;
      }
      const recordingRaw = JSON.stringify(body.recording);
      // THE load law — the shipped one, before any accept: malformed or
      // tampered numerics (the 1e400 -> Infinity class, fractional or
      // negative ticks) refuse with the named bounded 400. staleOk here is
      // NOT a room override (the room never carries it — the scan leg
      // pins the core/**+games/** count at 0): it lets the ingest read
      // every structurally-valid row past the freshness clause so it can
      // TAG staleness instead of rejecting it (ruling 3; the freshness
      // law itself stays byte-untouched at the single source).
      let rec;
      try {
        rec = loadRecording(recordingRaw, { staleOk: true });
      } catch (err) {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: `report refused — ${String(err instanceof Error ? err.message : err)}` }));
        return;
      }
      let note;
      if (body.note !== undefined) {
        if (typeof body.note !== "string") {
          res.writeHead(400, { "content-type": "application/json" });
          res.end(JSON.stringify({ error: "report refused — note must be a string when present (untrusted free text, capped)" }));
          return;
        }
        if (body.note.length > REPORT_NOTE_MAX_CHARS) {
          res.writeHead(400, { "content-type": "application/json" });
          res.end(JSON.stringify({ error: `report refused — note is ${String(body.note.length)} chars, past REPORT_NOTE_MAX_CHARS ${String(REPORT_NOTE_MAX_CHARS)}` }));
          return;
        }
        note = body.note;
      }
      // Tag law (Decided 3): stored fields, not verdicts. stale = any
      // address other than the ingest's single known current BUNDLE_REF;
      // known = the gameId's live ledger winner (a `removed` winner left
      // the room — unknown with a null revision stamp).
      const bundle = rec.bundleRef === BUNDLE_REF ? "current" : "stale";
      const winner = winners.get(rec.gameId);
      const known = winner !== undefined && winner.op !== "removed";
      const doc = {
        receivedAt: new Date().toISOString(),
        recording: rec,
        ...(note !== undefined ? { note } : {}),
        tags: { bundle, game: known ? "known" : "unknown" },
        ledgerRevision: known ? winner.revision : null,
      };
      const file = path.join(storeDir, safeName(rec.gameId));
      try {
        writeFileSync(file, JSON.stringify(doc, null, 1) + "\n", "utf8");
      } catch (err) {
        res.writeHead(500, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: `report refused — the store write failed: ${String(err)}` }));
        return;
      }
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true, tags: doc.tags, ledgerRevision: doc.ledgerRevision, file: path.basename(file) }));
    });
  });

  // Bounded posture, named: an idle socket (mid-headers or keep-alive) dies
  // at 30 s — the hang-refusal twin of the size cap and the rate cap.
  server.on("connection", (sock) => {
    sock.setTimeout(30_000);
    sock.on("timeout", () => sock.destroy());
  });

  server.listen(port, "127.0.0.1", () => {
    const actual = server.address().port;
    const knownText = [...winners.entries()]
      .filter(([, w]) => w.op !== "removed")
      .map(([id, w]) => `${id} rev ${String(w.revision)}`)
      .join(", ");
    console.log(`report-ingest: known BUNDLE_REF ${BUNDLE_REF}`);
    console.log(`report-ingest: known ledger revisions (winners, AD-9): ${knownText === "" ? "none" : knownText}`);
    console.log(`report-ingest: listening on http://127.0.0.1:${String(actual)} store=${storeDir} cap=${String(MAX_BODY_BYTES)} window=${String(REPORT_WINDOW_MS)}ms/${String(REPORT_MAX_PER_WINDOW)} note-cap=${String(REPORT_NOTE_MAX_CHARS)}`);
  });
}
