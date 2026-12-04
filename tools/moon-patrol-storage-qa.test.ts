// Story 3.10 QA stage (gate ruling 3 + CAP-11/AD-16): the injected-port law
// and PB continuity AT THE STORAGE LAYER. Three legs:
//
// 1. The injected-port-only scan (gate ruling 3): "the adapter must be
//    injected-port-only — no new StorageService / import-of-constructor, no
//    raw \"arcade.\" key strings inside games/moon-patrol/** — the
//    presentation half may only consume the service it is handed". The leg
//    walks every scannable file under games/moon-patrol/ and names the
//    offending file in the failure (QA witness: planting `new StorageService`
//    or a raw "arcade." key string into any source — e.g. sprites.js —
//    reddens this leg with that file cited). The sanctioned seam is the Core
//    factory + the injected port (the 3.10 split-ban in
//    core/no-ui-dom.test.ts already blesses createStorageService/
//    browserStoragePort); the positive anchor below pins the seam is real,
//    so the scan can never go vacuous by the adapter dropping injection.
// 2. PB continuity both shapes at the storage layer under the DIRECTION-
//    PRESERVING refurbish (fixture idiom — Map-backed ports, planted pre-
//    reimplementation records, never the real arcade-ledger.json): an
//    un-stamped best and a hib-stamped best both stay LIVE with no LEGACY
//    mark, read through a resolver wired from the REAL on-disk manifest
//    direction (QA witness: flipping games/moon-patrol/manifest.json
//    scoreHigherIsBetter -> false reddens the "no legacy" assertions here —
//    witness 4's storage-layer ride).
// 3. The detection leg (CAP-11 half, the flip class): the same planted bytes
//    under a flipped resolver read LEGACY — excluded from rowsFor, marked in
//    state() — and the device bytes stay byte-identical (read-time legacy,
//    AD-16: the flip never rewrites stored records).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { PB_KEY_PREFIX, VISITOR_KEY, createStorageService, type StoragePort } from "../core/storage.ts";

const REPO = path.resolve(import.meta.dirname, "..");
const GAME_DIR = path.join(REPO, "games", "moon-patrol");
const GAME_ID = "moon-patrol";

// ---------- leg 1: the injected-port scan ----------

function scanFiles(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...scanFiles(p));
    else if (/\.(js|ts|mjs|json|txt)$/.test(e.name)) out.push(p);
  }
  return out.sort();
}

interface Violation {
  file: string;
  rule: string;
  line: string;
}

function injectedPortViolations(): Violation[] {
  const found: Violation[] = [];
  for (const abs of scanFiles(GAME_DIR)) {
    const rel = path.relative(REPO, abs).replaceAll("\\", "/");
    const src = readFileSync(abs, "utf8");
    const flag = (rule: string, line: string) => found.push({ file: rel, rule, line: line.trim().slice(0, 120) });
    for (const ln of src.split(/\r?\n/)) {
      // no storage-CLASS construction in the game half
      if (/\bnew\s+StorageService\b/.test(ln)) flag("StorageService construction (new)", ln);
      // no raw arcade.* device key — the keys come only from Core's exported pins
      if (/["'`]arcade\./.test(ln)) flag("raw \"arcade.\" device key string", ln);
    }
    // no import-of-constructor: a value import whose clause carries the
    // StorageService specifier (an `import type` / `type`-qualified clause is
    // the allowed type-only form — there is no value export to import anyway,
    // StorageService is an interface in core/storage.ts:175)
    for (const m of src.matchAll(/import\s+([\s\S]*?)from\s*["'][^"']+["']/g)) {
      const clause = m[1];
      const hits = [...clause.matchAll(/(\btype\s+)?\bStorageService\b/g)];
      for (const h of hits) if (h[1] === undefined) flag("StorageService value-import (constructor import)", m[0]);
    }
  }
  return found;
}

test("3.10 gate ruling 3: games/moon-patrol/** is injected-port-only — no StorageService construction/import, no raw arcade.* keys (offending file named)", () => {
  const files = scanFiles(GAME_DIR);
  assert.ok(files.some((f) => f.endsWith(path.join("presentation", "adapter.js"))), "the scan reaches the presentation half (adapter.js)");
  assert.ok(files.length >= 15, `the scan covers the whole game package (${files.length} scannable files) — a new file lands under the scan automatically`);

  const v = injectedPortViolations();
  assert.deepEqual(
    v,
    [],
    `injected-port law (gate ruling 3): ${v.map((x) => `${x.file}: ${x.rule} — "${x.line}"`).join("; ") || "clean"}`,
  );

  // Positive anchor (anti-vacuity): the sanctioned seam is present and REAL —
  // the adapter takes the port as a parameter and hands it to the Core
  // factory; it never constructs a storage class itself.
  const adapter = readFileSync(path.join(GAME_DIR, "presentation", "adapter.js"), "utf8");
  assert.match(adapter, /createStorageService\(/, "the adapter consumes the service through the Core factory seam");
  assert.match(
    adapter,
    /createStorageService\(\{[^}]*storagePort/,
    "the handed storagePort is the port the factory actually receives (injection is real, not defaulted away silently — mutation: swap the factory's storage: for browserStoragePort() alone and this anchor REDS)",
  );
  assert.equal((adapter.match(/\bnew\s+StorageService\b/g) ?? []).length, 0, "the factory call is not a construction of a storage class");
});

// ---------- legs 2 + 3: PB continuity at the storage layer ----------

interface RecordingPort extends StoragePort {
  writes: Array<[string, string]>;
  snapshot(): Map<string, string>;
}

function device(visitorUid: string, pbRecord: unknown): RecordingPort {
  const m = new Map<string, string>([
    [VISITOR_KEY, visitorUid],
    [`${PB_KEY_PREFIX}${visitorUid}.${GAME_ID}`, JSON.stringify(pbRecord)],
  ]);
  const writes: Array<[string, string]> = [];
  return {
    writes,
    getItem: (k) => (m.has(k) ? m.get(k)! : null),
    setItem: (k, v) => {
      m.set(k, v);
      writes.push([k, v]);
    },
    snapshot: () => new Map(m),
  };
}

// The direction-preserving refurbish reads the direction from the ON-DISK
// manifest (the refurbish-continuity idiom): witness 4's storage-layer ride —
// flip manifest.json scoreHigherIsBetter -> false and leg 2's "no legacy"
// assertions below RED.
function directionFromDisk(gameId: string): boolean | undefined {
  const manifest = JSON.parse(readFileSync(path.join(GAME_DIR, "manifest.json"), "utf8")) as { scoreHigherIsBetter?: boolean };
  return gameId === GAME_ID ? manifest.scoreHigherIsBetter === true : undefined;
}

// The two pre-reimplementation best shapes (the planted pair from the real
// refurbish, mirrored in a fixture — never the real arcade-ledger.json):
// an UN-STAMPED record (pre-`hib` law, self-describes with the M0 higher-
// wins default) and a hib-STAMPED record.
const UN_STAMPED = { initials: "XYZ", score: 1200 };
const STAMPED = { initials: "ABC", score: 48100, hib: true };

test("3.10 CAP-11/AD-16 QA: un-stamped AND hib-stamped pre-reimplementation bests stay LIVE with no legacy flag through a direction-preserving refurbish (storage layer)", () => {
  const cases: Array<[string, unknown, readonly string[]]> = [
    ["un-stamped", UN_STAMPED, ["XYZ 1200"]],
    ["hib-stamped", STAMPED, ["ABC 48100"]],
  ];
  for (const [label, record, expectedRows] of cases) {
    const port = device("2b1cb6bf-5b26-4d2a-9f1a-7c1e5c2b9a10", record);
    const before = port.snapshot();
    const svc = createStorageService({ storage: port, higherIsBetterFor: directionFromDisk });
    const rows = svc.rowsFor(GAME_ID);
    assert.deepEqual(rows, [...expectedRows], `${label} best renders live through rowsFor (the direction on disk is higher-wins — a direction-PRESERVING refurbish keeps it comparable)`);
    const st = svc.state();
    const pb = st.personalBests[GAME_ID];
    assert.ok(pb, `${label}: the PB is in the debug view`);
    assert.equal(pb.legacy, false, `${label}: NO legacy flag under the direction-preserving refurbish (CAP-11 continuity)`);
    assert.equal(pb.hib, true, `${label}: the record self-describes higher-wins (un-stamped reads the M0 default; stamped carries its hib)`);
    assert.deepEqual(port.writes, [], `${label}: the read path never rewrites device bytes (AD-16 continuity — legacy would be read-time even on a flip)`);
    assert.deepEqual(port.snapshot(), before, `${label}: device bytes byte-identical after the read`);
    assert.equal(st.degraded, false, `${label}: a healthy injected port never degrades`);
  }
});

test("3.10 CAP-11 QA: the same planted bests read LEGACY under a flipped direction — excluded from rowsFor, marked in state(), device bytes untouched", () => {
  for (const [label, record] of [["un-stamped", UN_STAMPED], ["hib-stamped", STAMPED]] as Array<[string, unknown]>) {
    const port = device("2b1cb6bf-5b26-4d2a-9f1a-7c1e5c2b9a10", record);
    const planted = port.snapshot();
    const svc = createStorageService({ storage: port, higherIsBetterFor: () => false }); // the flip class
    assert.deepEqual(svc.rowsFor(GAME_ID), [], `${label}: a direction-incomparable best is EXCLUDED from the table, never ranked (CAP-11 honesty)`);
    const pb = svc.state().personalBests[GAME_ID];
    assert.ok(pb, `${label}: the incomparable PB still surfaces in the debug view`);
    assert.equal(pb.legacy, true, `${label}: marked LEGACY at read time`);
    assert.deepEqual(port.writes, [], `${label}: the flip never rewrites the device bytes — legacy is a read-time comparison (AD-16)`);
    assert.deepEqual(port.snapshot(), planted, `${label}: stored record byte-identical — the PB survives keyed on the stable gameId`);
  }
});
