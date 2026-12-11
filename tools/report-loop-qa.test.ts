// Story 3.13 (FR-18, CAP-13, AC9, epics:771): the Flow-4 loop executed for
// REAL — fault → recording → submit → pull → tools/replay at the same tick,
// against a locally-spawned real ingest. Two tiers, one law-chain:
//
// TOOLS TIER (no browser needed): spawn the REAL services/report-ingest/
// server.mjs (real node:http, --port 0, temp --store); submit the two
// committed fixture recordings through the SHIPPED client core/report.ts in
// Node (the tools-tier baseUrl path — the room never takes it, AC4(v));
// poll the STORE DIRECTORY on disk; re-drive the pulled fault bytes at the
// CONTRACT tier (core/contract/replayer.ts, the same shipped replayRecording
// tools/replay.mjs shells over) with a DETERMINISTIC THROW FACTORY: the
// re-fire is BYTE-IDENTICAL ({tick, errorId} equal to the pulled marker) at
// endTick === fault.tick — CAP-13:76's reproduction law (Decided 6c).
//
// BROWSER TIER (loud-skip without Chrome — replay-browser-qa idiom): the
// live app on Vite DEV behind a test-tier same-origin node:http Façade
// (ruling 5: a few lines inside THIS file, never a deployable config —
// 3.15 owns nginx): GETs proxy to vite, POST /api/report proxies to the
// ingest, so core/report.ts's literal relative fetch is genuinely
// same-origin. Fault through the room's own fault law — the l2-audit
// replay-live idiom (l2-audit.mjs:970–1001: runway ≥ 240 cycles on the open
// autoplay row, arcadeDebug.containment.injectFault, sealed-census +1) —
// read the card's OFFER SET through arcadeDebug.claimCheck (law path, zero
// UI, the same sanctioned seam), submit IN-PAGE (clean row before the fault,
// fault-sealed row with the untrusted note after), pull both from the store,
// and spawn the SHIPPED CLI by path (spawn-with-hard-timeout idiom):
// the same-session CLEAN row exits 0 "reproduced — … recorded hashes
// matched" (browser-recorded bytes replayed by Node — DW-7's cross-engine
// posture end-to-end, Decided 6d); the FAULT row exits 1 NAMING the marker
// at the recorded tick (Decided 6b, the localization law).
//
// THE HOOK LAW (why the two fault rows carry different markers — Decided 6
// pinned honestly): containment's injectFault fires at hook "inject"
// (containment.ts:166), so a browser row carries "…inject#N"; the shipped
// replayer wraps EVERY tick at hook "tick" (replayer.ts:281–286), so a
// contract-tier re-drive can only re-fire a "…tick#N" marker BYTE-IDENTI-
// CALLY (supervisor.ts:88 template + the pre-seed law at :65–71). Hence:
// the byte-identical re-fire rides the committed faulted fixture (its
// "…tick#" marker — 3.12 AC2 idiom), the browser inject row rides the CLI's
// exit-1 NAMING leg, and the honest MISMATCH is pinned below (a throw
// factory at the inject row's tick re-fires byte-SAME tick with the
// "…tick#" hook — match FALSE — because a synthetic room fault is by
// definition not seed+inputs-derivable; games/** stays byte-frozen, ruling
// 6's rejected poison route).
import test from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createServer } from "vite";

import { discoverBrowser, launch } from "./browser/chrome.mjs";
import { CdpClient } from "./browser/cdp.mjs";
import { loadRecording, replayRecording } from "../core/contract/index.ts";
import { buildReportPayload, submitReport } from "../core/report.ts";
import { ENTRY_TIMEOUT_MS } from "../core/entry.ts";
import { cabinetPlacements, placementGeometry } from "../core/room/cabinets.ts";
import { BUNDLE_REF } from "../generated/build-identity.ts";
import { gameRegistry } from "../generated/game-registry.ts";
import type { RunRecording } from "../core/recorder.ts";

const REPO = path.resolve(import.meta.dirname, "..");
const INGEST = path.join(REPO, "services", "report-ingest", "server.mjs");
const CLI = path.join(REPO, "tools", "replay.mjs");
const FIX_CLEAN = path.join(REPO, "tools", "fixtures", "replay-moon-patrol-clean.rec.json");
const FIX_FAULT = path.join(REPO, "tools", "fixtures", "replay-moon-patrol-faulted.rec.json");
const ENTRY = gameRegistry.find((e) => e.id === "moon-patrol")!;
const haveBrowser = discoverBrowser("chrome") != null;

/** Spawn the REAL ingest on an ephemeral port over a fresh temp --store;
 * resolves when its listening line names the actual port (server.mjs:327). */
async function spawnIngest(): Promise<{ base: string; storeDir: string; close: () => Promise<void> }> {
  const storeDir = mkdtempSync(path.join(os.tmpdir(), "arcade-loop-store-"));
  const child = spawn(process.execPath, [INGEST, "--port", "0", "--store", storeDir], {
    cwd: REPO,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let stderr = "";
  child.stderr.on("data", (d) => { stderr += String(d); });
  const base = await new Promise<string>((resolve, reject) => {
    const deadline = setTimeout(() => {
      // Close-before-rethrow at the spawn site (wedge postmortem law, Story
      // 3.17 rework): a timed-out-but-alive ingest child is a live
      // ChildProcess handle — behind an uncaught reject it holds this file's
      // runner alive after the verdict. The already-exited reject path below
      // can leak nothing (the child is gone).
      child.kill("SIGKILL");
      reject(new Error(`ingest never announced its port; stderr: ${stderr}`));
    }, 15_000);
    let buf = "";
    child.stdout.on("data", (d) => {
      buf += String(d);
      const m = /listening on (http:\/\/127\.0\.0\.1:\d+)/.exec(buf);
      if (m != null) { clearTimeout(deadline); resolve(m[1]); }
    });
    child.once("exit", (code) => { clearTimeout(deadline); reject(new Error(`ingest exited (${String(code)}) before listening; stderr: ${stderr}`)); });
  });
  return {
    base,
    storeDir,
    async close() {
      // QA fix (3.13 witness runs): close() must be IDEMPOTENT — a witness
      // plant that kills the ingest mid-test must not hang the finally-block
      // close on an already-exited child (the exit event fired once; a second
      // once("exit") await never settles, and the hang MASKS the plant's RED).
      if (child.exitCode == null && child.signalCode == null) {
        child.kill("SIGKILL");
        await new Promise((r) => child.once("exit", r));
      }
      rmSync(storeDir, { recursive: true, force: true });
    },
  };
}

/** The tools-tier base law (core/report.ts:23–29 + :71–79): the shipped
 * client names the literal "/api/report" and receives opts.baseUrl INSIDE
 * the init; undici ignores the non-standard key, so the tools tier resolves
 * the same literal path against the base around the real global fetch —
 * test-tier only (ruling 5); the shipped browser fetch ignores it entirely
 * and the AC4(v) source pin keeps the room from ever passing one. */
async function withBaseFetch<T>(base: string, fn: () => Promise<T>): Promise<T> {
  const real = globalThis.fetch;
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const odd = init as (RequestInit & { baseUrl?: string }) | undefined;
    const url = typeof input === "string" && input.startsWith("/") && odd?.baseUrl != null
      ? new URL(input, odd.baseUrl).href
      : input;
    const { baseUrl: _dropped, ...clean } = odd ?? {};
    return real(url as RequestInfo, clean);
  }) as typeof fetch;
  try {
    return await fn();
  } finally {
    globalThis.fetch = real;
  }
}

function pollStore(storeDir: string, count: number, timeoutMs: number): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + timeoutMs;
    const poll = () => {
      const names = readdirSync(storeDir);
      if (names.length >= count) resolve(names);
      else if (Date.now() > deadline) reject(new Error(`store held ${String(names.length)} of ${String(count)} files within ${String(timeoutMs)} ms`));
      else setTimeout(poll, 100);
    };
    poll();
  });
}

interface StoredDoc {
  recording: RunRecording;
  note?: string;
  tags: { bundle: string; game: string };
  ledgerRevision: number | null;
}

/** Pull the stored reports from DISK (the store directory is the pull
 * target — AC9's "polls the STORE DIRECTORY"), each {recording, note?,
 * tags, ledgerRevision} — and hand the recording bytes to the CLI in a
 * pulled-file (the CLI law is one recording per file, replay.mjs:29). */
function pull(storeDir: string, names: string[]): Map<string, StoredDoc> {
  const docs = new Map<string, StoredDoc>();
  for (const n of names) {
    docs.set(n, JSON.parse(readFileSync(path.join(storeDir, n), "utf8")) as StoredDoc);
  }
  return docs;
}

function toPulledFile(doc: StoredDoc, tag: string): string {
  const file = path.join(mkdtempSync(path.join(os.tmpdir(), "arcade-loop-pull-")), `${tag}.rec.json`);
  writeFileSync(file, JSON.stringify(doc.recording, null, 1), "utf8");
  return file;
}

/** The DETERMINISTIC THROW FACTORY (3.12 AC2 idiom): wrap the registered
 * sim so its Nth tick call throws exactly once — replayRecording's every-
 * tick supervisor wrap (replayer.ts:281–286) converts the throw into a
 * "…tick#" marker the counter pre-seed (supervisor.ts:65–71) names
 * byte-identically at the fault tick. games/** never learns about it
 * (ruling 6 — the factory lives in the test). */
function throwFactoryAt(throwsAtCall: number) {
  return (seed: number) => {
    const inner = ENTRY.createSim(seed) as unknown as Record<string, unknown>;
    let calls = 0;
    let fired = false;
    return {
      ...inner,
      tick: (dt: number, input: unknown) => {
        calls += 1;
        if (!fired && calls === throwsAtCall) {
          fired = true;
          throw new Error(`loop-qa deterministic throw at cycle ${String(throwsAtCall)}`);
        }
        (inner.tick as (d: number, i: unknown) => void)(dt, input);
      },
    };
  };
}

// ---- tools tier: real ingest + shipped client + disk pull + contract tier -
test("3.13 loop, tools tier: the committed rows ride core/report.ts over REAL HTTP to the spawned ingest, pull from the STORE DIR, and the pulled fault bytes re-fire the BYTE-IDENTICAL marker at endTick === fault.tick (CAP-13:76, Decided 6c)", { timeout: 120_000 }, async () => {
  const ing = await spawnIngest();
  try {
    const cleanRaw = readFileSync(FIX_CLEAN, "utf8");
    const faultRaw = readFileSync(FIX_FAULT, "utf8");
    const HOSTILE_NOTE = "loop-qa untrusted note <script>alert(1)</script> Mind the HUD sticker";
    await withBaseFetch(ing.base, async () => {
      const a1 = await submitReport(buildReportPayload(JSON.parse(cleanRaw) as RunRecording), { baseUrl: ing.base });
      assert.deepEqual(a1, { ok: true, status: 200 }, "the clean row's ack");
      const a2 = await submitReport(buildReportPayload(JSON.parse(faultRaw) as RunRecording, HOSTILE_NOTE), { baseUrl: ing.base });
      assert.deepEqual(a2, { ok: true, status: 200 }, "the fault row's ack (stored+tagged, never rejected — CAP-13:76, ruling 3)");
    });
    const names = await pollStore(ing.storeDir, 2, 10_000);
    const docs = pull(ing.storeDir, names);
    const cleanDocs = [...docs.values()].filter((d) => d.recording.fault === undefined);
    const faultDocs = [...docs.values()].filter((d) => d.recording.fault !== undefined);
    assert.equal(cleanDocs.length, 1, "the clean submission stored exactly once");
    assert.equal(faultDocs.length, 1, "the fault submission stored exactly once");
    const faultDoc = faultDocs[0]!;
    assert.equal(faultDoc.note, HOSTILE_NOTE, "the untrusted note stored VERBATIM (FR-18: the note is data, never rendered — the never-rendered legs are AC3's core-tier pins)");
    for (const d of docs.values()) {
      assert.equal(d.tags.game, "known", "moon-patrol is in the ledger (AD-9)");
      assert.equal(Number.isInteger(d.ledgerRevision) && (d.ledgerRevision as number) > 0, true, "the ledger's winning revision is stamped (AC6iii/iv cross-checked in the ingest suite)");
      assert.equal(d.tags.bundle, d.recording.bundleRef === BUNDLE_REF ? "current" : "stale", "the bundle tag derives from the pulled bytes vs the live BUNDLE_REF constant (witnesses read the constant, never f63bc145)");
    }
    // The contract tier on the PULLED fault bytes: the same shipped
    // replayRecording the CLI shells over, driven by the throw factory at
    // the fault tick. staleOk is the tools-tier override (AC7's scan pins
    // zero occurrences in core/**+games/**; tools/** is exempt).
    const rec = loadRecording(JSON.stringify(faultDoc.recording), { staleOk: true });
    assert.deepEqual(rec, faultDoc.recording, "load law round-trips the pulled bytes");
    const res = replayRecording(throwFactoryAt(rec.fault!.tick - rec.openTick), rec);
    assert.equal(res.endReason, "marker", `the pulled marker must re-fire as a marker match, got ${res.endReason}`);
    assert.equal(res.ok, true, "the byte-identical re-fire reproduces (CAP-13:76)");
    assert.equal(res.endTick, rec.fault!.tick, "endTick === fault.tick — the same tick, not merely the same fault");
    assert.deepEqual(res.fault, { expected: { tick: rec.fault!.tick, errorId: rec.fault!.errorId }, fired: { tick: rec.fault!.tick, errorId: rec.fault!.errorId }, match: true }, "BYTE-IDENTICAL errorId including the counter (3.12 AC2 precedent, replayer.test.ts:341)");
  } finally {
    await ing.close();
  }
});

// ---- browser tier: the live room, the façade, the card, the shipped CLI --
test("3.13 loop, browser tier: the live room faults through its own law, the card offers the fault-sealed row, both rows submit IN-PAGE over the same-origin façade, and the SHIPPED CLI names the inject marker / exits 0 on the same-session clean row (AC9, Decided 6b/d)", {
  timeout: 300_000,
  skip: haveBrowser ? false : "loud skip: no Chrome binary on the standard paths or ARCADE_CHROME — the loop's room tier needs the live room",
}, async () => {
  const ing = await spawnIngest();
  const vite = await createServer({
    configFile: path.join(REPO, "vite.config.ts"),
    root: REPO,
    logLevel: "error",
    server: { host: "127.0.0.1", port: 0, hmr: false },
  });
  await vite.listen();
  // Named close chain for the boot shape (room-voices idiom, wedge
  // postmortem law, Story 3.17 rework): between the vite open below and the
  // body's try taking ownership, EVERY throw closes whatever is already
  // open — ingest, vite, façade, Chrome — before rethrowing. A handle left
  // behind an uncaught boot throw holds this file's runner alive past its
  // verdict (the wedge class that stalled npm test).
  let facade: http.Server | null = null;
  const closeBootShape = async (): Promise<void> => {
    if (facade != null) facade.close();
    await vite.close().catch(() => undefined);
    await ing.close();
  };
  const vAddr = vite.httpServer?.address();
  if (vAddr == null || typeof vAddr === "string") {
    await closeBootShape();
    throw new Error("vite dev server has no TCP address");
  }
  const viteBase = `http://127.0.0.1:${String(vAddr.port)}`;
  // The same-origin façade (ruling 5): the ONLY thing standing between the
  // page's literal relative POST and same-origin truth; POST /api/report
  // rides to the ingest, everything else to vite. A TEST FIXTURE — never a
  // deployable config, never shipped (3.15 owns nginx, epics:798).
  const facadeSrv = http.createServer((req, res) => {
    const target = req.method === "POST" && req.url === "/api/report" ? ing.base : viteBase;
    const upstream = http.request(
      new URL(req.url ?? "/", target),
      { method: req.method, headers: { ...req.headers, host: new URL(target).host } },
      (up) => {
        res.statusCode = up.statusCode ?? 502;
        for (const [k, v] of Object.entries(up.headers)) if (v != null) res.setHeader(k, v);
        up.pipe(res);
      },
    );
    upstream.on("error", () => { res.statusCode = 502; res.end("façade upstream error"); });
    req.pipe(upstream);
  });
  facade = facadeSrv; // hand the open server to the close chain before it can be listened on
  await new Promise<void>((r) => facadeSrv.listen(0, "127.0.0.1", r));
  const fAddr = facadeSrv.address();
  if (fAddr == null || typeof fAddr === "string") {
    await closeBootShape();
    throw new Error("façade has no TCP address");
  }
  const base = `http://127.0.0.1:${String(fAddr.port)}`;
  // launch() sits behind its own close chain: a launch throw must not strand
  // the ingest, the vite serve or the façade (the boot-red wedge class).
  let b: Awaited<ReturnType<typeof launch>> | null = null;
  try {
    b = await launch("chrome");
  } catch (e) {
    await closeBootShape();
    throw e;
  }
  const tempFiles: string[] = [];
  try {
    const cdp = await CdpClient.connect(b.wsUrl);
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const s = await cdp.attachTo(targetId);
    await cdp.pageEnable(s);
    await cdp.runtimeEnable(s);
    await cdp.send("Network.enable", {}, s);
    const net: { url: string; type: string }[] = [];
    cdp.on("Network.requestWillBeSent", (p: { sessionId?: string; type?: string; request?: { url?: string } }) => {
      if (p.sessionId !== s) return;
      net.push({ url: p.request?.url ?? "", type: p.type ?? "?" });
    });
    const egress = () => net.filter((r) => ["Fetch", "XHR", "Ping", "EventSource", "WebSocket"].includes(r.type));
    const reports = () => egress().filter((r) => r.url.endsWith("/api/report"));

    const loaded = cdp.waitFor("Page.loadEventFired", 20_000, s);
    await cdp.pageNavigate(base, s);
    await loaded;
    const waitPage = async (expr: string, timeoutMs: number, what: string) => {
      const deadline = Date.now() + timeoutMs;
      for (;;) {
        if ((await cdp.evaluate(expr, s, { awaitPromise: true })) === true) return;
        if (Date.now() > deadline) throw new Error(`${what} not reached within ${String(timeoutMs)} ms`);
        await new Promise((r) => setTimeout(r, 200));
      }
    };
    // The l2 boot posture (l2-audit.mjs:359–367): the room boots unattended
    // behind the site page; the recorder/scheduler laws run without any
    // entry click — the loop scripts the LAW path, zero UI (l2's replay-
    // live idiom, l2-audit.mjs:970–1001).
    // DW-144-class re-anchor (Story 3.9 CI rework): the control-wait budget
    // is the ENTRY LAW's own ceiling (core/entry.ts: ENTRY_TIMEOUT_MS =
    // 90_000 wall, ENTRY_TIMEOUT_TICKS = 5400 ticks), NOT a hand-picked
    // census-1 budget — a test's wall allowance may never be tighter than
    // the law it witnesses. The old 40_000 died on the 2-core runner (CI
    // run 47872792173, leg 46 014/47 309 ms) once Story 3.9 made the shipped
    // room two Cabinets. Measured healthy reach at the rework: load→control
    // 6.6 s idle, 8.4 s under 6-core CPU contention — the wait also starts
    // AFTER arcadeDebug is up (mid-beat), so 90 s is strictly more generous
    // than the law's whole-boot ceiling. Wall-clock allowance only; every
    // semantic bar below is byte-untouched.
    await waitPage("window.arcadeDebug != null", 30_000, "window.arcadeDebug (a missing surface means the boot THREW)");
    await waitPage("window.arcadeDebug.entry.phase() === 'control'", ENTRY_TIMEOUT_MS, 'entry.phase() === "control"');

    const vid = await cdp.evaluate("window.arcadeDebug.claimCheck.state()[0].volumeId", s);
    assert.equal(typeof vid, "string", "the claim-check service is placement-keyed — main wired it at boot");
    const vg = JSON.stringify(vid);

    // AC2(i), the loop-tier slice: across a live attract/autoplay window the
    // page fires ZERO egress — the fetch fires ONLY at submit (epics:769).
    await new Promise((r) => setTimeout(r, 3_000));
    assert.deepEqual(egress(), [], "zero fetch/XHR/beacon/WebSocket across the live window — the room plays with no network (AC2 witness i)");

    // Offer-set law at the room tier: the card's offered bytes ARE the
    // newest SEALED localStorage row (never the tail — storage.ts:692–695),
    // and it is CLEAN before any fault was scripted.
    await waitPage(`window.arcadeDebug.claimCheck.view(${vg}).row != null`, 60_000, "the card's first sealed offer (the boot attract/autoplay seal)");
    const offer1 = (await cdp.evaluate(`(() => {
      const rows = JSON.parse(window.localStorage.getItem("arcade.rec.moon-patrol") || "[]");
      return { offered: window.arcadeDebug.claimCheck.view(${vg}).row, newest: rows[rows.length - 1] ?? null };
    })()`, s, { awaitPromise: true })) as { offered: unknown; newest: unknown };
    assert.deepEqual(offer1.offered, offer1.newest, "offered bytes deepEqual the newest SEALED row (AC1's read law at the room tier)");
    assert.notEqual(offer1.offered, null, "something-on-file after the first seal");
    assert.equal((offer1.offered as RunRecording).fault, undefined, "the pre-fault offer is a CLEAN row");

    const submit1 = (await cdp.evaluate(`window.arcadeDebug.claimCheck.submit(${vg})`, s, { awaitPromise: true })) as { sent: boolean; status?: number };
    assert.deepEqual(submit1, { sent: true, status: 200 }, "the room's OWN client POSTed the clean row through the façade (same-origin, ruling 5)");

    // Fault through the room's own law — the l2 replay-live runway idiom.
    // Story 3.9 CI rework iteration 2: the awaited in-page allowance rides
    // a NAMED constant — the tools/browser/cdp.test.ts ceiling walk now
    // REJECTS bare `Date.now() + <digits>` in the in-page long-poll class
    // (the class the wake-room-qa:235 runway carried when CI run
    // 47951715471 killed it; an in-page wait can never outlive DW-144's
    // 120 s per-command ceiling anyway). Value byte-unchanged: this leg
    // passed on the 60 s budget at the runner (green evidence), so only
    // the spelling moved; the 240-cycle predicate is untouched.
    const LOOP_QA_RUNWAY_WAIT_MS = 60_000;
    const runway = await cdp.evaluate(`new Promise((resolve) => { const deadline = Date.now() + ${String(LOOP_QA_RUNWAY_WAIT_MS)}; const poll = () => { const d = window.arcadeDebug; const runs = d.recorder.state().open.filter((r) => r.gameId === "moon-patrol" && r.mode === "autoplay"); const r = runs[runs.length - 1]; const age = r == null ? -1 : d.loop.tickCount - r.openTick; if (age >= 240) resolve(true); else if (Date.now() > deadline) resolve(false); else setTimeout(poll, 250); }; poll(); })`, s, { awaitPromise: true });
    assert.equal(runway, true, `no OPEN autoplay row reached 240 cycles of runway within ${String(LOOP_QA_RUNWAY_WAIT_MS)} ms — the l2 fault law needs the live dwell (the replay-live leg of tools/l2-audit.mjs)`);
    const rowsBefore = await cdp.evaluate('JSON.parse(window.localStorage.getItem("arcade.rec.moon-patrol") || "[]").length', s);
    await cdp.evaluate('window.arcadeDebug.containment.injectFault("moon-patrol", "loop-qa scripted fault")', s);
    await waitPage(`window.arcadeDebug.claimCheck.view(${vg}).row.fault != null`, 15_000, "the fault-sealed row becomes the offer (AD-26 fault-sealing: the marker IS the evidence)");
    const rowsAfter = await cdp.evaluate('JSON.parse(window.localStorage.getItem("arcade.rec.moon-patrol") || "[]").length', s);
    assert.equal(rowsAfter, rowsBefore + 1, "the scripted fault fault-sealed exactly one live row (l2-audit.mjs:980 posture)");

    const HOSTILE_NOTE = "loop-qa untrusted note <script>alert(1)</script>";
    const submit2 = (await cdp.evaluate(`window.arcadeDebug.claimCheck.submit(${vg}, ${JSON.stringify(HOSTILE_NOTE)})`, s, { awaitPromise: true })) as { sent: boolean; status?: number };
    assert.deepEqual(submit2, { sent: true, status: 200 }, "the room's OWN client POSTed the fault-sealed row + the note");

    // The POST fired ONLY at the two submits — exactly two egress requests,
    // both to the façade origin, none before (epics:769).
    assert.equal(reports().length, 2, `exactly two /api/report requests across the window (observed egress: ${JSON.stringify(egress())})`);
    for (const r of reports()) assert.equal(r.url, `${base}/api/report`, "the POST is SAME-ORIGIN to the page's own origin (the façade is its origin — ruling 5, the shipped relative literal)");
    await pollStore(ing.storeDir, 2, 10_000);
    const docs = pull(ing.storeDir, readdirSync(ing.storeDir));
    const cleanDoc = [...docs.values()].find((d) => d.recording.fault === undefined)!;
    const injectDoc = [...docs.values()].find((d) => d.recording.fault !== undefined)!;
    assert.equal(injectDoc.note, HOSTILE_NOTE, "the in-page note stored verbatim (AD-26:235 {recording, note?})");
    for (const d of [cleanDoc, injectDoc]) {
      assert.equal(d.tags.bundle, "current", "same-session rows carry the live BUNDLE_REF");
      assert.equal(d.tags.game, "known");
    }
    const fault = injectDoc.recording.fault!;
    assert.match(fault.errorId, /^moon-patrol\.inject#\d+$/, "the room's fault law marked the row at hook \"inject\" (containment.ts:166) — the two-tier physics of Decided 6 start here");

    // QA provenance (V3-iii): the PULLED rows are THIS session's rows, not
    // fixture copies — their boot nonce is the live offer's boot (a fresh
    // nonce per boot), and it is provably NOT the committed fixtures' boot.
    // A plant that seeds the store with fixture copies instead of pulling
    // the submitted rows REDs here as well as the note/errorId legs.
    const sessionBoot = (offer1.offered as RunRecording).bootEpoch;
    assert.equal(cleanDoc.recording.bootEpoch, sessionBoot, "the pulled clean row shares the live boot nonce the card offered");
    assert.equal(injectDoc.recording.bootEpoch, sessionBoot, "the pulled fault row shares the same boot nonce");
    assert.notEqual(
      sessionBoot,
      (JSON.parse(readFileSync(FIX_CLEAN, "utf8")) as RunRecording).bootEpoch,
      "the same-session boot ≠ the committed fixture's boot — pulled bytes cannot be fixture copies (AC9 anti-copy provenance)",
    );

    // The SHIPPED CLI by path (spawn-with-hard-timeout idiom; replacing the
    // spawn with an in-process replayer reddens the "replay: " prefix parse —
    // AC9 witness iii). Clean same-session row first (Decided 6d): browser-
    // recorded bytes, Node re-drive — DW-7's cross-engine posture.
    const cleanFile = toPulledFile(cleanDoc, "clean");
    tempFiles.push(cleanFile);
    const cliClean = spawnSync(process.execPath, [CLI, cleanFile], { cwd: REPO, encoding: "utf8", timeout: 120_000 });
    assert.equal(cliClean.status, 0, `CLI on the clean pulled row must exit 0; stdout ${cliClean.stdout} stderr ${cliClean.stderr}`);
    assert.match(cliClean.stdout, /^replay: moon-patrol reproduced — \d+ recorded hashes matched, (final|budget) end at tick \d+$/m, "the shipped CLI's reproduced line, parsed from the SPAWNED process's own stdout (anti-bypass, AC9 witness iii)");

    // The fault row: exit 1 NAMING the marker at the recorded tick
    // (Decided 6b, the localization law) — the real sim never throws where
    // the inject marker sits, and that honesty is the point.
    const faultFile = toPulledFile(injectDoc, "inject");
    tempFiles.push(faultFile);
    const cliFault = spawnSync(process.execPath, [CLI, faultFile], { cwd: REPO, encoding: "utf8", timeout: 120_000 });
    assert.equal(cliFault.status, 1, "a synthetic inject marker CANNOT exit-0 reproduce without games/** — the rejected poison route (Decided 6)");
    assert.ok(
      cliFault.stdout.includes(`fault marker NOT reproduced — recorded ${fault.errorId} at tick ${String(fault.tick)}; the re-drive fired no fault`),
      `the CLI names the marker AT the recorded tick; stdout: ${cliFault.stdout}`,
    );

    // The honest mismatch, pinned (Decided 6c's other half): the same pull
    // at the contract tier with the throw factory fires at the SAME tick —
    // but hook "tick" (replayer.ts:281–286) cannot re-emit an ".inject#" id
    // byte-identically (supervisor.ts:88). The byte-identical leg rides the
    // ".tick#"-shaped pulled row above; this leg pins WHY the two rows are
    // two rows.
    const rec = loadRecording(JSON.stringify(injectDoc.recording), { staleOk: true });
    const res = replayRecording(throwFactoryAt(fault.tick - rec.openTick), rec);
    assert.equal(res.endTick, fault.tick, "the re-drive DOES fire at the recorded tick — byte-SAME tick…");
    assert.equal(res.fault?.match, false, "…but not byte-IDENTICAL: hook-shaped ids decide, and a synthetic inject marker is not seed+inputs-derivable (CAP-13:76 read honestly)");
    assert.equal(res.fault?.fired?.errorId, `moon-patrol.tick#${fault.errorId.match(/#(\d+)$/)?.[1] ?? "1"}`, "the pre-seed law (supervisor.ts:65–71) still names the recorded COUNTER — the hook segment is the only difference");

    // GAP-C (QA reachability, AC1/UX-DR18's E law at the ROOM volume): no
    // shipped leg presses E at a faulted Cabinet THROUGH main's 3.13
    // composite in the live room — the l2 wait-claim/replay-live presses
    // ride the seat and coin-door consumers only. This block proves the
    // CARD's consumer resolves at the placed Cabinet's volume: trusted
    // presses, the l2 wait-claim approach pose (l2-audit.mjs:574–578), zero
    // synthetic opens. E#1 falls through to the untouched 1.4 coin-door law
    // (door closed -> it opens, NO sheet); E#2 at the faulted Cabinet with
    // the door now open MOUNTS the sheet (main.ts's 3.13 re-registration
    // ran); the offer set still reads the ring at that moment; E#3 dismisses
    // through the same single verb. Plant: strip main's composite
    // re-registration to seat/toggle only -> E#2 never mounts -> RED.
    await cdp.evaluate("window.arcadeDebug.sitePage.close()", s); // the page owns the keyboard while open (2.5 law)
    const reachPlacement = cabinetPlacements.find((c) => c.volumeId === vid)!;
    const reachGeom = placementGeometry(reachPlacement.slotId, reachPlacement.cabinetType);
    const near = { x: reachGeom.front.x + reachGeom.facing.x * 0.55, z: reachGeom.front.z + reachGeom.facing.z * 0.55 };
    const yaw = Math.atan2(-(reachGeom.center.x - near.x), -(reachGeom.center.z - near.z));
    await cdp.evaluate(`window.arcadeDebug.player.teleport({ x: ${String(near.x)}, z: ${String(near.z)}, yaw: ${String(yaw)}, pitch: 0 })`, s);
    await new Promise((r) => setTimeout(r, 250));
    const reachTarget = await cdp.evaluate("window.arcadeDebug.player.state.targetId", s);
    assert.equal(reachTarget, vid, `the E-target probe resolves the placed Cabinet's volume from the TARGET_REACH stance (expected ${String(vid)}, got ${String(reachTarget)})`);
    // CR flake hardening (3.13 CR): a trusted E TAP is not a delivered
    // PRESS. The edge latches in the input layer (core/input/index.ts:156)
    // but delivery needs the take-frame to pass the look-gate
    // (player.ts:255 `view.interact.pressed && state.targetId !== null`) —
    // a flicker on that tick SWALLOWS the press (observed pre-hardening:
    // posture identical around E#3, the tap simply never reached the
    // handler). So each step taps until its POSTURE is reached, bounded —
    // the final-state asserts below stay byte-identical witnesses, and a
    // neutered composite can never reach the posture at ANY tap count (the
    // plant stays RED), the bound just converts an infinite stall into a
    // named failure.
    const doorOpenNow = async () => (await cdp.evaluate(`window.arcadeDebug.cabinets.coinDoors[${JSON.stringify(vid)}] === true`, s)) === true;
    const sheetOpen = async () => (await cdp.evaluate(`window.arcadeDebug.claimCheck.isOpenFor(${vg})`, s)) === true;
    const tapUntil = async (done: () => Promise<boolean>, maxTaps: number) => {
      let taps = 0;
      for (let i = 0; i < maxTaps; i++) {
        await cdp.keyTap("e", "KeyE", 69, s);
        taps += 1;
        await new Promise((r) => setTimeout(r, 250));
        if (await done()) break;
      }
      return taps;
    };
    await tapUntil(async () => (await doorOpenNow()) && !(await sheetOpen()), 4);
    assert.equal(await doorOpenNow(), true, "E#1's delivered press opened the 1.4 coin door (bounded trusted taps — a swallowed edge retries, a real regression names)");
    assert.equal(await sheetOpen(), false, "E#1 falls through to the 1.4 coin-door law — the sheet is NOT yet mounted (the door was closed)");
    await tapUntil(async () => await sheetOpen(), 4);
    assert.equal(await sheetOpen(), true, "E#2 at the FAULTED Cabinet with the door open MOUNTS the sheet — main's 3.13 composite ran in the live room");
    const reachOffer = (await cdp.evaluate(`(() => { const rows = JSON.parse(window.localStorage.getItem("arcade.rec.moon-patrol") || "[]"); return { offered: window.arcadeDebug.claimCheck.view(${vg}).row, newest: rows[rows.length - 1] ?? null }; })()`, s, { awaitPromise: true })) as { offered: unknown; newest: unknown };
    assert.notEqual(reachOffer.offered, null, "the offer set reads the ring at the moment of reachability (a sealed fault row is offered)");
    assert.deepEqual(reachOffer.offered, reachOffer.newest, "the reachable card's offer is the newest SEALED row — the offer law holds at the volume, not just in the service");
    assert.equal((reachOffer.offered as RunRecording).fault !== undefined, true, "the reachable offer IS the fault-sealed row — the misbehaving-Cabinet affordance, live");
    await tapUntil(async () => !(await sheetOpen()), 4);
    assert.equal(await sheetOpen(), false, "E#3 dismisses through the same single verb (UX-DR18)");
    await cdp.evaluate("window.arcadeDebug.player.teleport({ x: 0, z: 5, yaw: 0, pitch: 0 })", s);
  } finally {
    for (const f of tempFiles) rmSync(path.dirname(f), { recursive: true, force: true });
    if (b != null) await b.close().catch(() => undefined);
    if (facade != null) facade.close();
    await vite.close();
    await ing.close();
  }
});
