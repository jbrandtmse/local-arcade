#!/usr/bin/env node
// Sealed-bundle gate (AD-18/AD-26, Story 3.2): the shipped dist must be a
// closed world. The static scan walks every built file for the outbound
// primitives — fetch, XMLHttpRequest, WebSocket, EventSource, sendBeacon,
// WebTransport, RTCPeerConnection, importScripts, new Worker, dynamic
// import() — and the ONLY allowances are machine-enumerated AT BUILD TIME:
//   1. the stock vite modulepreload shim, recognized STRUCTURALLY (the
//      preload-guard `.ep` dedupe flag beside a `fetch(<ident>.href, <opts>)`
//      call — the shim vite itself injects, measured verbatim in the 3.2
//      dist posture), and
//   2. the standing same-origin /api/report POST slot (AD-16/AD-26: the
//      kernel-owned report is the bundle's one sanctioned outbound call,
//      pre-enumerated as a literal "/api/report" first argument — it
//      pre-authorizes the kernel seam without hiding any other egress).
// Anything else is red with chunk+site citations (file:line:col). The scan
// also writes a machine-readable report BESIDE the bundle (dist/
// sealed-report.json — deliberately NOT under generated/, which is the
// registry generator's territory). A missing or empty dist is red, never a
// vacuous green: an unscanned bundle has not been shown sealed.
// Conventions copied from the sibling ci gates: `--root <dir>` (dist lives
// at <root>/dist), flag-without-value is a usage error (exit 2), red is
// exit 1 with `sealed-check: <citation>` lines. Deterministic (AD-18): the
// report carries no timestamps, zero LLM, no new dependency.

import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

const args = process.argv.slice(2);
const rootIdx = args.indexOf("--root");
if (rootIdx >= 0 && args[rootIdx + 1] === undefined) {
  console.error("sealed-check: --root requires a value (the repo root whose dist/ is scanned)");
  process.exit(2);
}
const root = path.resolve(rootIdx >= 0 ? args[rootIdx + 1] : process.cwd());
const distDir = path.join(root, "dist");
const REPORT_NAME = "sealed-report.json";

// The outbound-primitive table (spec vocabulary). Patterns are word-
// bounded identifier scans over the built text: minification cannot split
// these names, and `prefetch`/`webSocketClient`-style words never match.
// Dynamic import is the call form `import(` — static `import x from` and
// `import.meta` never match.
const PRIMITIVES = [
  { name: "fetch", re: /\bfetch\s*\(/g },
  { name: "XMLHttpRequest", re: /\bXMLHttpRequest\b/g },
  { name: "WebSocket", re: /\bWebSocket\b/g },
  { name: "EventSource", re: /\bEventSource\b/g },
  { name: "sendBeacon", re: /\bsendBeacon\b/g },
  { name: "WebTransport", re: /\bWebTransport\b/g },
  { name: "RTCPeerConnection", re: /\bRTCPeerConnection\b/g },
  { name: "importScripts", re: /\bimportScripts\b/g },
  { name: "new Worker", re: /\bnew\s+(?:Worker|SharedWorker)\b/g },
  { name: "dynamic import()", re: /\bimport\s*\(/g },
];

// Exception recognizers, run in order per fetch-call match site (the other
// nine primitives have NO exception — the /api/report law is POST-via-
// fetch; anything else reaching them crossed the kernel boundary).
const VITE_PRELOAD_FETCH = /\bfetch\(\s*[A-Za-z_$][\w$]*\.href\s*,/;
// The standing exception is the report POST — AD-18's one exception and
// the spec's "exactly the /api/report POST" (AD-26). A GET/DELETE to the
// same URL is a different outbound call and gets NO exception: the
// recognizer is method-aware, structural like the shim rule (measured
// minified shape `fetch("/api/report",{method:"POST",...})`). If AD-26's
// kernel POST lands in a shape this literal window cannot see, the gate
// reddens LOUD and the recognizer updates then — never a silent widening.
// DELIBERATE UPDATE, executed at 3.13 exactly per this law: the FIRST real
// POST reddened the gate LOUD, and the measured minified site names why —
// the rolldown/oxc minifier re-encodes UNAMBIGUOUS string VALUES as
// template literals (measured 3.13 build: ``fetch(`/api/report`,{method:
// `POST`,headers:{"content-type":`application/json`},...})``; a whole-bundle
// survey counts 2553 backtick values vs 18 double-quoted ones, the latter
// only quote-bearing JSON payloads). The update widens ONLY the quote
// DELIMITER class at the same two slots (URL, method) — the slot stays the
// /api/report literal, `method:` still sits before the first nested brace
// in the [^}]* window, and method-awareness is PINNED under backticks by
// sealed-check.test.ts (a planted backtick GET stays red).
const REPORT_SLOT_FETCH = /\bfetch\(\s*["'`]\/api\/report["'`]\s*,\s*\{[^}]*method:\s*["'`]POST["'`]/;
function classifyFetch(text, at) {
  if (VITE_PRELOAD_FETCH.test(text.slice(at, at + 64))) {
    // The shim's own guard flag sits beside the call: `if (e.ep) return;
    // e.ep = !0; ... fetch(e.href, opts)` — structural, not a name allow-
    // list, so a planted `fetch(x.href, y)` WITHOUT the .ep guard still
    // reds (measured minified shape of vite 8's modulepreload polyfill).
    const window = text.slice(Math.max(0, at - 300), at);
    // The guard flag as a COMPLETE token (`.ep` not followed by an
    // identifier char): `e.epic` or `.epl` beside a planted fetch must not
    // buy the shim's pass.
    if (/\.ep(?![\w$])/.test(window)) return "vite-modulepreload-shim";
  }
  if (REPORT_SLOT_FETCH.test(text.slice(at, at + 64))) return "standing-exception:/api/report";
  return null;
}

function listFiles(dir) {
  const found = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) found.push(...listFiles(full));
    // Only dist's OWN report entry is output, never input — a planted
    // `assets/sealed-report.json` still gets scanned.
    else if (full !== path.join(distDir, REPORT_NAME)) found.push(full);
  }
  return found;
}

// Anti-vacuous-green law: no dist, or an empty one, has NOT been shown
// sealed — red, with the build command named. (Usage exit 2 is reserved
// for the flag-without-value case, like the sibling gates.)
if (!existsSync(distDir) || !statSync(distDir).isDirectory()) {
  console.error(`sealed-check: no dist/ directory under ${root} — build first (npm run build); an unscanned bundle is not a sealed bundle`);
  process.exit(1);
}
const files = listFiles(distDir).sort();
if (files.length === 0) {
  console.error(`sealed-check: dist/ under ${root} holds no built files — nothing was shown sealed (run npm run build)`);
  process.exit(1);
}

const violations = [];
const exceptions = [];
for (const file of files) {
  const rel = path.relative(distDir, file).split(path.sep).join("/");
  const text = readFileSync(file, "latin1"); // byte-preserving scan: no binary asset can hide a primitive in a decode error
  const lineStarts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === "\n") lineStarts.push(i + 1);
  const cite = (at) => {
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid] <= at) lo = mid;
      else hi = mid - 1;
    }
    return `${rel}:${lo + 1}:${at - lineStarts[lo] + 1}`;
  };
  for (const { name, re } of PRIMITIVES) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      if (name === "fetch") {
        const kind = classifyFetch(text, m.index);
        if (kind !== null) {
          exceptions.push({ file: rel, at: cite(m.index), primitive: name, exception: kind });
          continue;
        }
      }
      violations.push(`sealed-check: ${cite(m.index)}: outbound primitive ${name} in the built bundle — the sealed bundle's only egress is the kernel-owned same-origin POST to /api/report (AD-18/AD-26)`);
    }
  }
}

const report = {
  schema: "sealed-report/v1",
  dist: "dist",
  filesScanned: files.length,
  primitivesScanned: PRIMITIVES.map((p) => p.name),
  exceptions,
  violations: violations.map((v) => v.replace(/^sealed-check: /, "")),
  verdict: violations.length === 0 ? "green" : "red",
};
writeFileSync(path.join(distDir, REPORT_NAME), JSON.stringify(report, null, 2) + "\n");

if (violations.length > 0) {
  for (const v of violations) console.error(v);
  console.error(`sealed-check: ${violations.length} sealed-bundle violation(s) (report written to dist/${REPORT_NAME})`);
  process.exit(1);
}
const byKind = new Map();
for (const e of exceptions) byKind.set(e.exception, (byKind.get(e.exception) ?? 0) + 1);
const exText = byKind.size === 0 ? "none" : [...byKind.entries()].map(([k, n]) => `${k} x${n}`).join(", ");
console.log(`sealed-check: dist GREEN — ${files.length} built file(s) scanned, 0 unexcepted outbound primitives; machine-enumerated exceptions: ${exText} (report: dist/${REPORT_NAME})`);
