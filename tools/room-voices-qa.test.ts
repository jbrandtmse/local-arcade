// Story 3.17 QA room tier: the voice laws of the room — Patron→Patron
// handoff, authored banter on the cabinet-side sheets, and the Settings
// rows that toggle the print — witnessed in the LIVE room (Rule 3: the
// user-facing story needs real-browser evidence; dev's L2 banter/patron
// legs ride the ?audit=1 posture on the smoke/scheduled tier only, and
// the subtitles-OFF behavioral toggle was DECLINED there under the
// no-UI law — this suite drives the real Settings panel and closes that
// residual risk).
//
// Three boots, three tests (wake-room-qa's shape re-paid: bootRoom's
// wait grammar, the DEFAULT posture, loud skip without Chrome, the
// derived wall allowances):
//   BOOT A — moon-patrol (NO authored tree): the seeded Patron arrival
//     lands a {kind,tick} queue member at the derived break tick
//     (ATTRACT_DWELL_TICKS + PATRON_FIRST_RUN_END_TICKS), DW-68 stands
//     the wait figure, the sign stays BLANK the whole time (the no-tree
//     negative arm: dialogue.ts feedEvent voices nothing without a
//     tree), and at the second canonical break the Patron→Patron
//     handoff runs: the room-level out/in exchange paints in pair order
//     (rotation occurrence 0 texts, verbatim) with a FULL dwell between,
//     the queue drains, and the relaunch continues the derivedSeed chain
//     (runCount/lastSeed read live).
//   BOOT B — galaga (full authored tree): every paint is a member of
//     the ON-DISK asset ∪ HANDOFF_TEXTS (membership joins node-side
//     against games/galaga/assets/dialogue.json, so a generated-side
//     drift reddens), head-to-head paints are a FULL dwell apart, the
//     break drain keeps its four-record FIFO (break line, start cue,
//     out, in — the pair lands in order at occurrence 0), and the
//     per-eventId coalesce law BOUNDS the queue depth at the distinct-
//     eventId count while the fire-rate backlog hammers it. The NEAR
//     freeze law runs live: walk away past TARGET_REACH and the text
//     stands frozen past a full dwell; re-approach restarts a FRESH
//     dwell from the re-approach tick.
//   BOOT C — the Settings panel, TRUSTED clicks: the banter-subtitles
//     switch is clicked in the real panel; OFF repaints the sheet to
//     blank paper while the hold keeps FEEDING and STEPPING (the depth
//     keeps churning and stays bounded — the print hides, the law does
//     not stop, which is exactly the residual-risk-1 variant L2 could
//     not witness); ON brings the print back; the banter-volume slider
//     committed to 0 by trusted Home key still leaves the sign painting
//     (the two rows stay independently faithful; the WebAudio gain row
//     itself is manager.test.ts's seat, not observable through this
//     mirror).
//
// Wall allowances: every tick-progress wait is DERIVED from
// tools/runner-clock.mjs (RUNNER_CLASS_MIN_TICKS_PER_SEC = 2.5 floor,
// PATRON_FIRST_RUN_END_TICKS re-measured by tools/runner-clock.test.ts)
// and from HEADLESS RE-MEASUREMENTS of the later derived runs' break
// ticks (the runner-clock.test.ts re-measure idiom, run in-suite —
// AD-4 determinism says the live room lands on those ticks; DW-147's
// settled lesson forbids hand-picked budgets). Boot-phase waits ride
// ENTRY_TIMEOUT_MS untouched — and (DW-161, rework iteration 3) every
// bootRoom await additionally races the boot ceiling, so a hung boot
// reddens named within its deadline instead of parking this file and
// eating the browser-QA phase budget (witnessed by the no-Chrome
// ceiling leg at the end of this file).
//
// Mutation bite (QA demonstrations, recorded in the spec's Verification
// block): the no-tree negative reddens on a dialogue.ts feedEvent
// fallback plant; the dwell/drain legs redden on a surfaces.ts retire-
// threshold plant; membership reddens on a generated/game-registry.ts
// line swap (restored by git checkout, generator NEVER run); the depth
// bound reddens on a feed-coalesce removal; the OFF legs redden on a
// composition-ternary plant and on a hold-step gating plant; the live
// apply reddens on a settings-ui bsub-commit neuter. Every plant was
// witnessed red and reverted byte-clean.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { createServer } from "vite";

import { discoverBrowser, launch } from "./browser/chrome.mjs";
import { CdpClient } from "./browser/cdp.mjs";
import { budgetFromEnv } from "./run-tests.mjs";
import { PATRON_FIRST_RUN_END_TICKS, runnerAllowanceMs } from "./runner-clock.mjs";
import { cabinetPlacements, placementGeometry } from "../core/room/cabinets.ts";
import { ENTRY_TIMEOUT_MS } from "../core/entry.ts";
import { ATTRACT_DWELL_TICKS, derivedSeed } from "../core/patrons/scheduler.ts";
import { HANDOFF_LINES, HANDOFF_TEXTS } from "../core/room/handoff-scripts.ts";
import { BANTER_SIGN_DWELL_TICKS, IDLE_PULSE_PERIOD_TICKS } from "../core/tuning.ts";
import { createGameInstance } from "../core/contract/index.ts";
import { gameRegistry } from "../generated/game-registry.ts";

const REPO = path.resolve(import.meta.dirname, "..");
const haveBrowser = discoverBrowser("chrome") != null;

const MP = gameRegistry.find((e) => e.id === "moon-patrol")!;
const GA = gameRegistry.find((e) => e.id === "galaga")!;
const mpPlacement = cabinetPlacements.find((p) => p.gameId === "moon-patrol")!;
const gaPlacement = cabinetPlacements.find((p) => p.gameId === "galaga")!;
const MP_VID = mpPlacement.volumeId; // cabinet-B0
const GA_VID = gaPlacement.volumeId; // cabinet-B1

// The membership set is joined node-side against the ON-DISK asset —
// never against the embedded generated/ copy (the copy is what a plant
// edits; the asset ∪ HANDOFF_TEXTS is the law's source, the same set
// ci/character-lint judges).
const galagaAsset = JSON.parse(readFileSync(path.join(REPO, "games", "galaga", "assets", "dialogue.json"), "utf8")) as { tree: Record<string, Array<{ id: string; line: string }>> };
const ASSET_LINES = new Set(Object.values(galagaAsset.tree).flatMap((branches) => branches.map((n) => n.line)));
const PAINTABLE = new Set<string>([...ASSET_LINES, ...HANDOFF_TEXTS]);

// Headless re-measurement of the LATER derived runs' canonical break
// ticks (the runner-clock.test.ts idiom, AD-4: the same derived seed
// breaks at the same sim tick on every machine, so the live waits can
// derive from these instead of being hand-widened).
const NOIN = { controls: { axes: {}, buttons: {} } };
const DT = 1 / 60;
function breakTickOf(entry: typeof MP, r: number): number {
  const runSeed = derivedSeed(entry.seed!, r);
  const g = createGameInstance(entry.createSim, runSeed);
  g.autoplay(runSeed);
  for (let t = 0; t < 30_000; t++) {
    g.tick(DT, NOIN);
    const evs = g.events();
    const gi = evs.findIndex((e) => e.type === "gameEnded" || e.type === "roundBreak");
    if (gi >= 0) return t;
  }
  return -1;
}

// Distinct authored eventIds a Cabinet's sign can ever hold: the asset
// tree's branch ids (start included) + the handoff pair's. The coalesce
// law never queues two pending records for one eventId, and depth() is
// queue-only (the head painting away never counts) — so depth <= ids-1.
const GA_EVENT_IDS = Object.values(galagaAsset.tree).reduce((n, branches) => n + branches.length, 0);
const GA_DEPTH_BOUND = GA_EVENT_IDS + HANDOFF_TEXTS.length - 1;

const OUT_TEXTS = HANDOFF_LINES.out.map((n) => n.line);
const IN_TEXTS = HANDOFF_LINES.in.map((n) => n.line);

// Sampling slack: the in-page recorder detects a paint change at most
// RECORDER_STEP_MS late; at the 60 Hz design rate that is 6 ticks. The
// dwell-gap floors subtract this slack, never the other way.
const RECORDER_STEP_MS = 100;
const SLACK_TICKS = 10;

function stanceFor(placement: (typeof cabinetPlacements)[number]): { x: number; z: number; yaw: number } {
  const g = placementGeometry(placement.slotId, placement.cabinetType);
  const x = g.front.x + g.facing.x * 0.55;
  const z = g.front.z + g.facing.z * 0.55;
  return { x, z, yaw: Math.atan2(-(g.center.x - x), -(g.center.z - z)) };
}
function farFor(placement: (typeof cabinetPlacements)[number]): { x: number; z: number; yaw: number } {
  const g = placementGeometry(placement.slotId, placement.cabinetType);
  return {
    x: g.center.x - g.facing.x * 10,
    z: g.center.z - g.facing.z * 10,
    yaw: Math.atan2(g.facing.x, g.facing.z),
  };
}
const teleport = (st: { x: number; z: number; yaw: number }) =>
  `window.arcadeDebug.player.teleport({ x: ${String(st.x)}, z: ${String(st.z)}, yaw: ${String(st.yaw)}, pitch: 0 })`;

interface BanterSample {
  t: number;
  p: Record<string, string | null>;
  d: Record<string, number>;
}

// DW-161 localization (rework iteration 3, HIGH-3): CI run 48755334669
// ran this file for 1,408,622 ms and cancelled it mid-boot — a boot-path
// await never settled with the event loop drained ("Promise resolution is
// still pending but the event loop has already resolved"). The boot
// sequence is the suite's only UNBOUNDED await region: createServer/
// listen have no deadline of their own, and the per-test tick-wait
// allowances derive from the 2.5 ticks/s floor and can stack into many
// minutes. Boot-phase law: EVERY await inside bootRoom races ONE wall
// ceiling (BOOT_CEILING_DEFAULT_MS, sized from the summed boot-phase
// bounds: vite serve + launch 20 s + connect 15 s + load 20 s +
// arcadeDebug 60 s + ENTRY 90 s, with margin) — a hung boot REDDENS with
// the hung step named, inside its deadline, and never parks this file to
// eat the browser-QA phase budget. The close-before-rethrow paths were
// audited clean by two review layers; the bound sits at the boot/wait
// path itself. ROOM_VOICES_QA_BOOT_CEILING_MS (positive-int) and
// ROOM_VOICES_QA_BOOT_HANG_AFTER_VITE=1 are the deterministic witness
// seams for the no-Chrome ceiling leg below (same pattern as
// WAKE_ROOM_QA_BOOT_FAIL_AFTER_VITE).
const BOOT_CEILING_DEFAULT_MS = 240_000;

function bootCeilingMs(): number {
  // Same positive-integer grammar as the run-tests budget knobs (DW-164 —
  // one helper, three knob sites: the regex gate rejects parseInt
  // prefix-lenient garbage like "1e6"/"30k" before it can misread a
  // seconds ceiling as milliseconds).
  return budgetFromEnv(process.env.ROOM_VOICES_QA_BOOT_CEILING_MS, BOOT_CEILING_DEFAULT_MS);
}

function makeBootGuard() {
  const ceiling = bootCeilingMs();
  const endAt = Date.now() + ceiling;
  // state.dead flips SYNCHRONOUSLY when the ceiling fires. Late-handle
  // ownership hangs off it, not off a "consumed" flag: a consumed-style
  // flag is set only after the guard's consumer resumes, but the capture
  // side branch's .then was registered FIRST, so it runs BEFORE the
  // consumer on a green resolution — it would close the very handle the
  // boot is about to use. The ceiling flag inverts the test: a late
  // handle is an orphan ONLY after the ceiling killed its await; before
  // that, the side branch just captures it for the normal close paths.
  const state = { dead: false };
  function guard<T>(promise: Promise<T>, what: string): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        state.dead = true;
        reject(new Error(`bootRoom ceiling: ${what} never settled within the ${String(ceiling)} ms boot ceiling (DW-161: a hung boot reddens, naming the hung step, within its deadline — it does not park the file or eat the phase budget)`));
      }, Math.max(0, endAt - Date.now()));
    });
    // A promise that LOSES the ceiling race must not later reject into an
    // unhandledRejection (a late vite/launch failure after the named red
    // would crash the file with an unrelated error): give it a handled
    // side branch; the race keeps its own subscription either way.
    promise.then(undefined, () => undefined);
    return Promise.race([promise, deadline]).finally(() => {
      clearTimeout(timer);
    }) as Promise<T>;
  }
  return { guard, state };
}

async function bootRoom(): Promise<{
  vite: Awaited<ReturnType<typeof createServer>>;
  browser: Awaited<ReturnType<typeof launch>>;
  cdp: CdpClient;
  s: string;
  waitPage: (expr: string, timeoutMs: number, what: string) => Promise<void>;
}> {
  const { guard, state } = makeBootGuard();
  // The ceiling must not CREATE a second leak class: when it kills an await
  // whose handle lands LATE (createServer resolving after the red, chrome
  // launching after the red), the late handle needs an owner. Each unbounded
  // boot handle is captured the moment its promise is made; the ceiling's
  // state.dead flag decides who closes it — a pre-ceiling resolution is
  // captured for the normal close paths, a post-ceiling arrival closes
  // itself. (A "consumed" flag instead would be closed-by-microtask-order:
  // the capture branch runs before the consumer resumes, on green too.)
  let viteHandle: Awaited<ReturnType<typeof createServer>> | null = null;
  const createP = createServer({
    configFile: path.join(REPO, "vite.config.ts"),
    root: REPO,
    logLevel: "error",
    server: { host: "127.0.0.1", port: 0, hmr: false },
  });
  createP.then(
    (late) => {
      if (state.dead) void late.close().catch(() => undefined);
      else viteHandle = late;
    },
    () => undefined,
  );
  let browser: Awaited<ReturnType<typeof launch>> | null = null;
  let cdp: CdpClient | null = null;
  let s = "";
  try {
    const vite = await guard(createP, "vite createServer");
    viteHandle = vite;
    await guard(vite.listen(), "vite listen");
    const addr = vite.httpServer?.address();
    if (addr == null || typeof addr === "string") {
      throw new Error("vite dev server has no TCP address");
    }
    const base = `http://127.0.0.1:${String(addr.port)}/`;
    if (process.env.ROOM_VOICES_QA_BOOT_HANG_AFTER_VITE === "1") {
      // DW-161 witness seam: stand in for the never-settling boot await —
      // the boot stops HERE and only the guard's ceiling ends it (the
      // no-Chrome ceiling leg shortens the ceiling to witness it).
      await guard(new Promise<never>(() => undefined), "witness seam (ROOM_VOICES_QA_BOOT_HANG_AFTER_VITE=1 — boot stopped right after vite listen)");
    }
    // Self-reporting leg law (wedge postmortem, lead-kill 2026-12-09 16:21Z
    // after a 139-min hang): a throw ANYWHERE in bootRoom used to leak the
    // vite server and the Chrome child — the caller's finally never gets
    // the handles — and the leaked handles keep the runner's event loop
    // alive forever: a RED leg must die and report, never wedge. Every
    // failure path now closes the vite server and the Chrome child it
    // made (late arrivals included) before rethrowing — the CDP socket
    // seat is DW-167's, open — and names the page's own text (the boot catch
    // writes the failure block into the body) so the red says WHAT the
    // room said, not just that it timed out. The presence wait carries
    // 60 s of boot-phase environment slack (GPU-crash headless boots
    // measure slow here; the entry beat still rides the law's
    // ENTRY_TIMEOUT_MS untouched — and the whole sequence rides the
    // boot ceiling, the guard above).
    // DW-153 (lead classification, 2026-12-09): this box's real-GPU headless
    // Chrome intermittently throws WebGLRenderer construction (boot failure
    // block; healthy boots interleave on the same head — boot A green, boot C
    // attempt 1 booted clean before its selector bug). Lead-authorized
    // one-SW-GL-rerun-per-arm: the software-GL args ride THIS args line ONLY
    // when QA_SWIFTSHADER=1 is set — standalone legs on this box; the
    // run-tests.mjs census runs default args, CI-shape, so its evidence
    // stays valid for the shipping class (lead ruling: an inherited SW-GL
    // census is void evidence). tools/browser/chrome.mjs stays untouched.
    // DW-153 close-path (a) (lead ruling, bootc-7 geometry): the headless
    // window measures 485 px inner height here — the skip link (rect y
    // 494.5..532.5 in the entry overlay's fixed scroller, no scroll-behavior
    // CSS in core) sits below the fold and CANNOT be aimed inside the
    // viewport. The fix is the codebase's OWN named-window-size law, not a
    // rig flag: tools/l2-audit.mjs:326-329 pins "--window-size=1280,900"
    // with the comment "A named window size, never the default: headless-new's
    // default viewport (measured 764x485 on this box) puts page content below
    // the fold and fixed-coordinate trusted clicks (the canvas at 640,360)
    // off-target" — and its settings-rendered leg (the exact skip-link +
    // Back trusted clicks this leg mirrors) is GREEN at that size. The
    // viewport size is arm geometry, not a GL rig: it rides EVERY launch
    // un-gated so the committed arm passes the arg-free CI census identically
    // (the lead's arg-free law governs the GL rig: QA_SWIFTSHADER stays the
    // only env gate, standalone legs on this box).
    const rigArgs = process.env.QA_SWIFTSHADER === "1"
      ? ["--disable-gpu", "--use-gl=angle", "--use-angle=swiftshader"]
      : [];
    const launchP = launch("chrome", { args: ["--autoplay-policy=no-user-gesture-required", "--window-size=1280,900", ...rigArgs] });
    launchP.then(
      (late) => {
        if (state.dead) void late.close().catch(() => undefined);
        else browser = late;
      },
      () => undefined,
    );
    browser = await guard(launchP, "chrome launch");
    const connectP = CdpClient.connect(browser.wsUrl);
    connectP.then((late) => { if (state.dead) late.close(); else cdp = late; }, () => undefined);
    cdp = await guard(connectP, "CDP connect");
    const { targetId } = await guard(cdp.send("Target.createTarget", { url: "about:blank" }), "Target.createTarget");
    s = await guard(cdp.attachTo(targetId), "CDP attach");
    await guard(cdp.pageEnable(s), "Page.enable");
    await guard(cdp.runtimeEnable(s), "Runtime.enable");
    const loaded = cdp.waitFor("Page.loadEventFired", 20_000, s);
    // If a guarded step before this await dies, `loaded` must not become an
    // unhandledRejection 20 s later (the guard only side-branches promises
    // it is handed): give it its own handled branch now.
    loaded.then(undefined, () => undefined);
    await guard(cdp.pageNavigate(base, s), "Page.navigate");
    await guard(loaded, "Page.loadEventFired");
    const waitPage = async (expr: string, timeoutMs: number, what: string): Promise<void> => {
      const deadline = Date.now() + timeoutMs;
      for (;;) {
        if ((await cdp?.evaluate(expr, s, { awaitPromise: true })) === true) return;
        if (Date.now() > deadline) throw new Error(`${what} not reached within ${String(timeoutMs)} ms`);
        await new Promise((r) => setTimeout(r, 200));
      }
    };
    await guard(waitPage("window.arcadeDebug != null", 60_000, "window.arcadeDebug (a missing surface means the boot THREW)"), "wait window.arcadeDebug");
    await guard(waitPage("window.arcadeDebug.entry.phase() === 'control'", ENTRY_TIMEOUT_MS, 'entry.phase() === "control"'), "wait entry phase control");
    return { vite, browser, cdp, s, waitPage };
  } catch (e) {
    let pageText = "<unreadable>";
    try {
      if (cdp != null && s !== "") pageText = String(await cdp.evaluate("document.body.innerText.slice(0, 400)", s));
    } catch { /* the page is the thing that died — keep the original error */ }
    if (browser != null) await browser.close().catch(() => undefined);
    // viteHandle, not the try-scoped vite: the ceiling can red BEFORE the
    // createServer await returns, and the createP side branch will still
    // land the server late — whoever reaches it first closes it, and this
    // catch closes whatever the side branch captured by now.
    if (viteHandle != null) await viteHandle.close().catch(() => undefined);
    throw new Error(`${String((e as Error).message)} — page text at failure: ${JSON.stringify(pageText)}`);
  }
}

/** The painted-state recorder: an in-page 100 ms sampler that PUSHES
 * only on a painted/depth change across ANY sheet (the mirror rows are
 * plain data — AD-24), stamped with loop.tickCount. Drained node-side
 * in bounded chunks (DW-144: one awaited in-page promise can never
 * outlive the 120 s per-command ceiling, so the recorder is a standing
 * page-side buffer, not a long-poll). */
async function startBanterRecorder(cdp: CdpClient, s: string): Promise<void> {
  await cdp.evaluate(
    `(() => { const w = window; w.__rvRec = []; w.__rvStop = () => clearInterval(w.__rvIv); let prev = null; w.__rvIv = setInterval(() => { const t = w.arcadeDebug.loop.tickCount; const p = {}; const d = {}; let changed = prev == null; for (const k of w.arcadeDebug.banter.painted.keys()) { const pv = w.arcadeDebug.banter.painted.get(k) ?? null; const dv = w.arcadeDebug.banter.depth.get(k) ?? 0; p[k] = pv; d[k] = dv; if (prev != null && (prev.p[k] !== pv || prev.d[k] !== dv)) changed = true; } if (changed) { w.__rvRec.push({ t, p, d }); prev = { p, d }; } }, ${String(RECORDER_STEP_MS)}); return true; })()`,
    s,
  );
}
async function drainRecorder(cdp: CdpClient, s: string): Promise<BanterSample[]> {
  return (await cdp.evaluate(`(() => { const out = window.__rvRec; window.__rvRec = []; return out; })()`, s)) as BanterSample[];
}

/** A TRUSTED mouse click at the live element's box centre (l2-audit's
 * settings-rendered posture): the real Blink hit-test, not a synthetic
 * element.click() — the Settings laws are user-facing and ride the same
 * trusted-input footing as the room's E taps. */
async function trustedClick(cdp: CdpClient, s: string, elementExpr: string, what: string): Promise<void> {
  // Arm fix (bootc-4-swgl forensics, lead ruling): the site page is a
  // position:fixed root with its own overflowY:auto scroller
  // (site-page.ts:188-193) — a below-the-fold link's rect sits outside
  // the visible viewport, and a dispatchMouseEvent aimed there hits
  // NOTHING. Scroll the target into view before measuring, then PROVE
  // the point actually hits the target (self or descendant) before
  // pressing — an occluded/clipped point is a named RED at the click,
  // not a mystery miss at a later wait.
  const at = (await cdp.evaluate(
    `(() => { const el = ${elementExpr}; if (el == null) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`,
    s,
  )) as { x: number; y: number } | null;
  if (at == null) throw new Error(`trustedClick: no element for ${what}`);
  // Pre-aim containment law (DW-153 close-path (a), lead ruling): a rect
  // aim outside the live viewport is an ARM bug (below-fold aim, bootc-7
  // geometry: y 494.5..532.5 vs ih 485) — redden HERE, at the aim, not at
  // a later null hit-test.
  const vp = (await cdp.evaluate(`({ iw: window.innerWidth, ih: window.innerHeight })`, s)) as { iw: number; ih: number };
  if (at.x < 0 || at.y < 0 || at.x >= vp.iw || at.y >= vp.ih) {
    throw new Error(`trustedClick(${what}): aim point (${String(at.x)},${String(at.y)}) is OUTSIDE the ${String(vp.iw)}x${String(vp.ih)} viewport — below-fold aim is an arm bug (the rig must size a window the aim fits; DW-153 close-path (a))`);
  }
  const hit = (await cdp.evaluate(
    `(() => { const el = ${elementExpr}; const t = document.elementFromPoint(${String(at.x)}, ${String(at.y)}); return { top: t == null ? "null" : t.tagName + "." + String(t.className).slice(0, 40), isTarget: t != null && el != null && (t === el || el.contains(t)) }; })()`,
    s,
  )) as { top: string; isTarget: boolean };
  if (!hit.isTarget) {
    // Space-naming geometry (lead ruling after bootc-6-swgl null-hit):
    // rect space vs CDP input space vs viewport dims vs scaling.
    const geo = (await cdp.evaluate(
      `(() => { const el = ${elementExpr}; const r = el == null ? null : el.getBoundingClientRect(); return { rect: r == null ? null : { x: r.left, y: r.top, w: r.width, h: r.height }, point: { x: ${String(at.x)}, y: ${String(at.y)} }, iw: window.innerWidth, ih: window.innerHeight, dpr: window.devicePixelRatio, vv: window.visualViewport == null ? null : { scale: window.visualViewport.scale, w: window.visualViewport.width, h: window.visualViewport.height, offX: window.visualViewport.offsetLeft, offY: window.visualViewport.offsetTop } }; })()`,
      s,
    )) as Record<string, unknown>;
    const diag = await captureFailure(cdp, s, `click-miss-${String(what).replace(/\W+/gu, "-")}`);
    throw new Error(`trustedClick(${what}): the trusted point (${String(at.x)},${String(at.y)}) hits ${hit.top}, NOT the target — geometry: ${JSON.stringify(geo)} — ${diag}`);
  }
  await cdp.mouse("mouseMoved", at.x, at.y, s);
  await cdp.mouse("mousePressed", at.x, at.y, s, { buttons: 1 });
  await cdp.mouse("mouseReleased", at.x, at.y, s);
}

// Failure-moment forensics (lead ruling after bootc-4-swgl: capture
// page text + a screenshot + DOM state at the failing wait, so the next
// classification is not blind). Writes to the QA scratch dir, never the
// repo tree.
async function captureFailure(cdp: CdpClient, s: string, tag: string): Promise<string> {
  const dir = path.join(os.tmpdir(), "arcade-room-voices-qa");
  mkdirSync(dir, { recursive: true });
  let text = "<unreadable>";
  try { text = String(await cdp.evaluate("document.body.innerText.slice(0, 600)", s)); } catch { /* page dead */ }
  let shot = "";
  try {
    const r = (await cdp.send("Page.captureScreenshot", {}, s)) as { data?: string };
    if (typeof r.data === "string") {
      shot = path.join(dir, `bootC-${tag}-${String(Date.now())}.png`);
      writeFileSync(shot, Buffer.from(r.data, "base64"));
    }
  } catch { /* screenshot best-effort */ }
  return `page text: ${JSON.stringify(text)}${shot === "" ? "" : ` | screenshot: ${shot}`}`;
}

const paintedOf = (vid: string): string => `window.arcadeDebug.banter.painted.get(${JSON.stringify(vid)})`;

// DW-153 rider (lead ruling, 2026-12-09): under the QA_SWIFTSHADER rig the
// frame-driven DOM transitions (skip link -> panel mount, Back -> unmount,
// OFF repaint) measure slower under SwiftShader — the bootc-3-swgl
// classification's rig-induced slowness. Standalone legs get a 3x budget
// ONLY when the same env flag that adds the GL args is set; the arg-free
// census keeps the 5 s semantics untouched.
const DOM_TRANSITION_WAIT_MS = process.env.QA_SWIFTSHADER === "1" ? 15_000 : 5_000;

test("room-voices QA boot A (moon-patrol, no authored tree): the seeded Patron arrival lands at the derived break tick as a {kind,tick} queue member with DW-68's wait figure standing, the banter sheet stays BLANK while that Patron waits (the no-tree negative arm), and the Patron→Patron handoff at the next break paints the room-level out/in exchange in pair order at a FULL dwell apart while the relaunch continues the derivedSeed chain (mutation: dialogue.ts feedEvent falling back to a voiced line when the Cabinet has NO tree reddens the blank-sheet arm)", {
  timeout:
    20_000 + 30_000 + ENTRY_TIMEOUT_MS +
    runnerAllowanceMs(ATTRACT_DWELL_TICKS + PATRON_FIRST_RUN_END_TICKS + 240, IDLE_PULSE_PERIOD_TICKS) +
    // the handoff leg: two Patron runs (the first end tick pinned by
    // tools/runner-clock.test.ts; the second re-measured in-suite via
    // the runner-clock.test.ts headless idiom, AD-4) + the dwell + margin
    runnerAllowanceMs(ATTRACT_DWELL_TICKS + PATRON_FIRST_RUN_END_TICKS + breakTickOf(MP, 1) + BANTER_SIGN_DWELL_TICKS + 240, 2 * IDLE_PULSE_PERIOD_TICKS) +
    120_000,
  skip: haveBrowser ? false : "loud skip: no Chrome binary on the standard paths or ARCADE_CHROME — the handoff/voice laws' room tier needs the live room",
}, async () => {
  const mpQ = JSON.stringify(MP.id);
  const vidQ = JSON.stringify(MP_VID);
  const arrivalTicks = ATTRACT_DWELL_TICKS + PATRON_FIRST_RUN_END_TICKS;
  const run1Break = breakTickOf(MP, 1); // the relaunch's own break length (derived chain)
  assert.ok(run1Break > 0, `the moon-patrol run at derivedSeed(${String(MP.seed)}, 1) must reach a canonical break headless (AD-4) — got ${String(run1Break)}`);
  const { vite, browser, cdp, s, waitPage } = await bootRoom();
  const ev = (expr: string) => cdp.evaluate(expr, s, { awaitPromise: true });
  try {
    await ev("window.arcadeDebug.sitePage.close()"); // the page owns the keyboard while open (2.5 law)
    await ev(teleport(stanceFor(mpPlacement))); // near the moon-patrol Cabinet: awake AND inside the sheet's TARGET_REACH near law
    await startBanterRecorder(cdp, s);

    // --- the seeded arrival at the derived break tick ---
    await waitPage(
      `(() => { const c = window.arcadeDebug.scheduler.state().cabinets.find((c) => c.gameId === ${mpQ}); return c != null && c.queue.length > 0; })()`,
      runnerAllowanceMs(arrivalTicks + 240, IDLE_PULSE_PERIOD_TICKS),
      `the Patron arrival member (the seeded roll at the derived break tick ${String(arrivalTicks)} = ATTRACT_DWELL_TICKS + PATRON_FIRST_RUN_END_TICKS) — the queue stays empty forever (mutation: neuter the arrival roll) reddens here`,
    );
    const atArrival = (await ev(`window.arcadeDebug.scheduler.state().cabinets.find((c) => c.gameId === ${mpQ})`)) as {
      occupancy: string; runCount: number; lastSeed: number; queue: Array<{ kind: string; tick: number }>;
    };
    assert.equal(atArrival.queue.length, 1, "exactly one member queued at the arrival (roll 1 is this seed's firing roll; roll 0 missed)");
    assert.equal(atArrival.queue[0]!.kind, "patron", "the member is a Patron (AD-16: {kind,tick} is the whole identity)");
    assert.ok(
      atArrival.queue[0]!.tick >= arrivalTicks && atArrival.queue[0]!.tick <= arrivalTicks + 2,
      `the arrival stamp is the derived break tick ${String(arrivalTicks)} (up to the dispatch/tick-order frame — the room's loop tier, not the seam rig's hand-fed ticks): got ${String(atArrival.queue[0]!.tick)}`,
    );
    assert.equal(atArrival.occupancy, "patron-autoplay", "the incumbent Patron still holds the machine while the newcomer waits");
    assert.equal(atArrival.runCount, 2, "the break relaunch ran the second derived run");
    assert.equal(atArrival.lastSeed, derivedSeed(MP.seed!, 1), "run 2 rides derivedSeed(entry.seed, 1) — the same roll that fired the arrival");
    assert.equal(await ev(`window.arcadeDebug.scheduler.figureWaiting(${vidQ})`), true, "DW-68: the queued Patron STANDS waiting (the wait figure lives in the live room, not only the L2 audit tier)");
    assert.equal(await ev(`window.arcadeDebug.scheduler.figureActive(${vidQ})`), true, "and the incumbent's figure keeps driving — the two predicates stay distinct (DW-68 never merged them)");
    assert.equal(await ev(paintedOf(MP_VID)), null, "the no-tree Cabinet's sheet is STILL blank at the arrival, one full Patron run (hundreds of dispatched sim events) after boot (mutation: a treeless feedEvent fallback in dialogue.ts paints here — red)");
    assert.equal(await ev(`window.arcadeDebug.banter.depth.get(${vidQ})`), 0, "and the hold has never queued a record for it (the silence is at the stage, upstream of the hold)");

    // --- the handoff at the NEXT derived break: the blank sheet speaks ---
    await waitPage(
      `${paintedOf(MP_VID)} != null`,
      runnerAllowanceMs(arrivalTicks + run1Break + BANTER_SIGN_DWELL_TICKS + 240, 2 * IDLE_PULSE_PERIOD_TICKS),
      "the moon-patrol banter sheet's FIRST-EVER paint — the handoff-out line at the Patron→Patron break (the sheet is blank until then because moon-patrol has no authored tree)",
    );
    // let the pair complete (the in line starts one FULL dwell after out)
    await waitPage(
      `(() => { const p = ${paintedOf(MP_VID)}; return p != null && ${JSON.stringify(IN_TEXTS)}.includes(p); })()`,
      runnerAllowanceMs(BANTER_SIGN_DWELL_TICKS + 240, IDLE_PULSE_PERIOD_TICKS),
      "the settling in-line after the parting out-line (pair order is the AC's handoff law)",
    );
    const samples = await drainRecorder(cdp, s);
    await cdp.evaluate(`window.__rvStop()`, s);

    // The negative arm: the recorder's first sample (taken the moment
    // it was injected, thousands of moon-patrol sim events into the
    // first run) is blank/empty, the LIVE read at the arrival was blank
    // too (asserted above), and NOTHING painted on the no-tree Cabinet
    // before the handoff pair — its hundreds of dispatched sim events
    // (fire, explode, hit… the run is fire-hailing the whole time)
    // voice NOTHING (mutation: dialogue.ts feedEvent's null-guard
    // replaced by a fallback queue line reddens these arms).
    const paint = samples.filter((x) => x.p[MP_VID] != null);
    assert.ok(paint.length >= 2, `the recorder witnessed the pair paint (found ${String(paint.length)} non-null samples — an empty stream is vacuity, not a pass)`);
    const firstPaintIdx = samples.findIndex((x) => x.p[MP_VID] != null);
    assert.ok(firstPaintIdx >= 1, "at least one recorder sample precedes the first paint (the blank pre-window is sampled, not inferred)");
    for (const x of samples.slice(0, firstPaintIdx)) {
      assert.equal(x.p[MP_VID], null, "no line ever painted on the no-tree Cabinet before the handoff");
      assert.equal(x.d[MP_VID], 0, "and its hold never queued a record either (the stage, not the hold, is what the missing tree silences)");
    }

    // Pair order + rotation occurrence 0 (per Cabinet, deterministic) +
    // the FULL dwell between: occurrence 0 of each handoff slot paints
    // branch[0] — "Sitting this one out. Back soon." then "Thanks. I've
    // eyed this all day." — with the in line starting a FULL dwell after
    // the out line (the queue is a FIFO; the head never truncates).
    const changes = samples.filter((x, i) => x.p[MP_VID] !== (i === 0 ? null : samples[i - 1]!.p[MP_VID]));
    assert.equal(changes[0]!.p[MP_VID], OUT_TEXTS[0], `the parting line is handoff-out rotation occurrence 0 (got ${String(changes[0]!.p[MP_VID])})`);
    assert.equal(changes[1]!.p[MP_VID], IN_TEXTS[0], `the settling line is handoff-in rotation occurrence 0, straight after (got ${String(changes[1]!.p[MP_VID])})`);
    const gap = changes[1]!.t - changes[0]!.t;
    assert.ok(
      gap >= BANTER_SIGN_DWELL_TICKS - SLACK_TICKS,
      `out->in is a FULL ${String(BANTER_SIGN_DWELL_TICKS)}-tick dwell apart (observed ${String(gap)} ticks; the recorder adds at most ${String(SLACK_TICKS)} ticks of detection slack) (mutation: shorten the hold's retire threshold in core/room/surfaces.ts and this floor reddens)`,
    );
    assert.equal(changes[0]!.d[MP_VID], 1, "at the out-line's start the in-line is queued behind it (one handoff break queues the pair; the hold never collapses it to one)");

    // Post-handoff kernel state, read live: the queue drained, the wait
    // figure sits down, and the relaunch continues the SAME derived
    // chain (the handoff is not a fresh roster — AD-16).
    const after = (await ev(`window.arcadeDebug.scheduler.state().cabinets.find((c) => c.gameId === ${mpQ})`)) as {
      occupancy: string; runCount: number; lastSeed: number; queue: unknown[];
    };
    assert.deepEqual(after.queue, [], "the handoff consumed the head member — the queue is empty again");
    assert.equal(after.occupancy, "patron-autoplay", "Patron→Patron keeps the machine in autoplay (the human seat seam untouched)");
    assert.equal(after.runCount, 3, "the handoff relaunch ran the third derived run");
    assert.equal(after.lastSeed, derivedSeed(MP.seed!, 2), "the incoming Patron drives the derivedSeed(seed, 2) run — the chain never restarts at the handoff");
    assert.equal(await ev(`window.arcadeDebug.scheduler.figureWaiting(${vidQ})`), false, "nobody waits once the Patron has taken the machine");
  } finally {
    await browser.close().catch(() => undefined);
    await vite.close();
  }
});

test("room-voices QA boot B (galaga, authored tree): every paint is an authored member (on-disk asset ∪ HANDOFF_TEXTS), head-to-head paints are a FULL dwell apart, the fire-rate backlog is BOUNDED by the per-eventId coalesce law, the handoff exchange lands in order at occurrence 0, and the NEAR freeze/re-approach law runs live (walk away: the text stands frozen past a full dwell; re-approach: a FRESH dwell from the re-approach tick) (mutations: the generated game-registry carrying an outsider line, the feed coalesce removed, and the dwell shortened each redden their arms)", {
  timeout:
    20_000 + 30_000 + ENTRY_TIMEOUT_MS +
    runnerAllowanceMs(ATTRACT_DWELL_TICKS + 240, IDLE_PULSE_PERIOD_TICKS) + // first paint (the run-open start cue)
    runnerAllowanceMs(ATTRACT_DWELL_TICKS + breakTickOf(GA, 0) + breakTickOf(GA, 1) + breakTickOf(GA, 2) + 4 * BANTER_SIGN_DWELL_TICKS + 1800, 2 * IDLE_PULSE_PERIOD_TICKS) + // galaga's own Patron handoff (roll 2 fires at this entry's third launch) + the break-drain queue's dwells + sleep-late margin
    runnerAllowanceMs(2 * BANTER_SIGN_DWELL_TICKS + 240, IDLE_PULSE_PERIOD_TICKS) + // in-line -> next line
    runnerAllowanceMs(BANTER_SIGN_DWELL_TICKS + 600, IDLE_PULSE_PERIOD_TICKS) * 2 + // the freeze + re-approach legs
    180_000,
  skip: haveBrowser ? false : "loud skip: no Chrome binary — the banter paint laws' room tier needs the live room",
}, async () => {
  const br = [breakTickOf(GA, 0), breakTickOf(GA, 1), breakTickOf(GA, 2)];
  assert.ok(br.every((b) => b > 0), `the galaga derived runs reach canonical breaks headless (AD-4) — got ${String(br)}`);
  const { vite, browser, cdp, s, waitPage } = await bootRoom();
  const ev = (expr: string) => cdp.evaluate(expr, s, { awaitPromise: true });
  try {
    await ev("window.arcadeDebug.sitePage.close()");
    await ev(teleport(stanceFor(gaPlacement))); // near the galaga Cabinet: awake AND inside the sheet's near law
    await startBanterRecorder(cdp, s);

    await waitPage(
      `${paintedOf(GA_VID)} != null`,
      runnerAllowanceMs(ATTRACT_DWELL_TICKS + 240, IDLE_PULSE_PERIOD_TICKS),
      "the galaga sheet's first paint — the kernel `start` run-open cue (the asset's `start` branch, never a sim-emitted event)",
    );
    await waitPage(
      `(() => { const p = ${paintedOf(GA_VID)}; return p != null && ${JSON.stringify(OUT_TEXTS)}.includes(p); })()`,
      runnerAllowanceMs(ATTRACT_DWELL_TICKS + br[0]! + br[1]! + br[2]! + 4 * BANTER_SIGN_DWELL_TICKS + 1800, 2 * IDLE_PULSE_PERIOD_TICKS),
      `galaga's OWN Patron→Patron handoff-out line (arrival roll 2 fires at this entry's third launch — derived from the ${String(br.map((b) => String(b)).join("+"))} re-measured break chain)`,
    );
    await waitPage(
      `(() => { const p = ${paintedOf(GA_VID)}; return p != null && ${JSON.stringify(IN_TEXTS)}.includes(p); })()`,
      runnerAllowanceMs(BANTER_SIGN_DWELL_TICKS + 240, IDLE_PULSE_PERIOD_TICKS),
      "the handoff in-line one dwell after the out-line",
    );
    await waitPage(
      `(() => { const p = ${paintedOf(GA_VID)}; return p != null && !${JSON.stringify(IN_TEXTS)}.includes(p); })()`,
      runnerAllowanceMs(2 * BANTER_SIGN_DWELL_TICKS + 240, IDLE_PULSE_PERIOD_TICKS),
      "the line after the pair (the next queued record paints when the in-line's dwell retires — the drain order keeps running)",
    );
    const mid = await drainRecorder(cdp, s);

    // --- the NEAR freeze / re-approach law, live: the hold FREEZES the
    // dwell when the visitor leaves TARGET_REACH (the sheet keeps its
    // text past a full dwell), and RE-APPROACH restarts a FRESH full
    // dwell (never a resumed one). ---
    const paintedNow = (await ev(paintedOf(GA_VID))) as string | null;
    assert.ok(paintedNow != null, "a line is painting at the re-approach arm's start (the drain legs above guarantee it)");
    const far = farFor(gaPlacement);
    await ev(teleport(far));
    const tFar = (await ev("window.arcadeDebug.loop.tickCount")) as number;
    await waitPage(
      `window.arcadeDebug.loop.tickCount - ${String(tFar)} >= ${String(BANTER_SIGN_DWELL_TICKS + 300)}`,
      runnerAllowanceMs(BANTER_SIGN_DWELL_TICKS + 600, IDLE_PULSE_PERIOD_TICKS),
      `${String(BANTER_SIGN_DWELL_TICKS + 300)} ticks of live advance while the visitor stands far (the loop never gates — only the sheet's dwell freezes)`,
    );
    assert.equal(await ev(paintedOf(GA_VID)), paintedNow, "the frozen text stands past a FULL dwell while the visitor is away (the FREEZE arm — mutation: let the dwell advance while near=false reddens here)");
    const nearAgain = stanceFor(gaPlacement);
    await ev(teleport(nearAgain));
    const tNear = (await ev("window.arcadeDebug.loop.tickCount")) as number;
    await waitPage(
      `${paintedOf(GA_VID)} !== ${JSON.stringify(paintedNow)}`,
      runnerAllowanceMs(BANTER_SIGN_DWELL_TICKS + 600, IDLE_PULSE_PERIOD_TICKS),
      "the text finally changes after the re-approach (the frozen dwell never resumes — it restarts fresh, then retires)",
    );
    const changedAt = (await ev("window.arcadeDebug.loop.tickCount")) as number;
    assert.ok(
      changedAt - tNear >= BANTER_SIGN_DWELL_TICKS - SLACK_TICKS,
      `the re-approach restarts a FRESH full dwell: the frozen line survived ${String(changedAt - tNear)} ticks from the re-approach tick (floor ${String(BANTER_SIGN_DWELL_TICKS - SLACK_TICKS)} — mutation: drop the 'startTick = tick' fresh-dwell line in surfaces.ts and the line dies on the OLD partially-spent dwell, red here)`,
    );

    const samples = [...mid, ...(await drainRecorder(cdp, s))];
    await cdp.evaluate(`window.__rvStop()`, s);

    // --- membership: the paint stream ⊆ the ON-DISK asset ∪ the
    // handoff texts (the join is against the asset file, so a
    // generated/game-registry.ts line-swap plant shows up as an
    // outsider, exactly as character-lint would — and did, witnessed).
    const seen = new Set<string>();
    for (const x of samples) if (x.p[GA_VID] != null) seen.add(x.p[GA_VID]!);
    const outsiders = [...seen].filter((line) => !PAINTABLE.has(line));
    assert.deepEqual(outsiders, [], `every galaga paint is an authored member (asset ∪ HANDOFF_TEXTS); outsiders: ${outsiders.join(" | ") || "none"}`);
    const treeSeen = [...seen].filter((line) => ASSET_LINES.has(line));
    assert.ok(treeSeen.length >= 3, `the tree half is NON-VACUOUS: at least three distinct authored tree lines painted (got ${String(treeSeen.length)}: ${treeSeen.join(" | ")})`);
    assert.ok([...seen].some((line) => OUT_TEXTS.includes(line)) && [...seen].some((line) => IN_TEXTS.includes(line)), "both halves of the room-level exchange painted on the game's own sheet (AD-25: the scripts are cross-cabinet, the sheet is where they voice)");

    // --- pair order at occurrence 0 (rotation is per Cabinet, not per
    // game): galaga's FIRST handoff paints out[0] then in[0]. ---
    const gaChanges = samples.filter((x, i) => x.p[GA_VID] !== (i === 0 ? null : samples[i - 1]!.p[GA_VID]));
    const outs = gaChanges.filter((x) => OUT_TEXTS.includes(x.p[GA_VID] ?? ""));
    const ins = gaChanges.filter((x) => IN_TEXTS.includes(x.p[GA_VID] ?? ""));
    assert.ok(outs.length >= 1 && ins.length >= 1, "the pair observed");
    assert.ok(outs[0]!.t < ins[0]!.t, "the parting line PAINTED before the settling line (pair order, AC handoff law)");
    assert.equal(outs[0]!.p[GA_VID], OUT_TEXTS[0], "galaga's first handoff-out is rotation occurrence 0");
    assert.equal(ins[0]!.p[GA_VID], IN_TEXTS[0], "...and its first handoff-in is rotation occurrence 0 (the counters are per Cabinet — the moon-patrol handoff of boot A never touched them)");

    // --- the FULL-dwell floor between head-to-head paints (skip the
    // FIRST start: it may have begun before the recorder was injected;
    // every later start is fully observed). ---
    const starts = gaChanges.filter((x) => x.p[GA_VID] != null);
    assert.ok(starts.length >= 4, `the galaga sheet saw at least four paint STARTS across the session (got ${String(starts.length)}) — the dwell floor below has a real population`);
    for (let i = 2; i < starts.length; i++) {
      const g = starts[i]!.t - starts[i - 1]!.t;
      assert.ok(
        g >= BANTER_SIGN_DWELL_TICKS - SLACK_TICKS,
        `head-to-head paints are a FULL dwell apart (${String(BANTER_SIGN_DWELL_TICKS)} ticks, slack ${String(SLACK_TICKS)}): observed ${String(g)} at start ${String(i)} (mutation: shorten the surfaces.ts retire threshold reddens here)`,
      );
    }

    // --- the coalesce/backlog bound: galaga's fire-rate + the break
    // drain (up to four records per break) hammer one sheet, and the
    // per-eventId coalesce law keeps depth() at the distinct-eventId
    // count (queue-only; the head never counts). Without the coalesce
    // arm the backlog crosses the bound inside this window — witnessed
    // red at the plant. ---
    const depths = samples.map((x) => x.d[GA_VID] ?? 0);
    const maxDepth = Math.max(...depths);
    assert.ok(maxDepth >= 1, `the hold actually queued lines behind the head at least once (max depth ${String(maxDepth)}) — the bound below is not vacuous`);
    assert.ok(
      maxDepth <= GA_DEPTH_BOUND,
      `depth stays under the distinct-eventId bound ${String(GA_DEPTH_BOUND)} (galaga asset branch ids ${String(GA_EVENT_IDS)} + handoff pair ${String(HANDOFF_TEXTS.length)}, minus the painting head) — observed max ${String(maxDepth)} (mutation: delete the feed coalesce in surfaces.ts: the fire/explode backlog re-queues the SAME eventId over and over and the depth blows through this bound)`,
    );
  } finally {
    await browser.close().catch(() => undefined);
    await vite.close();
  }
});

test("room-voices QA boot C (the Settings panel, TRUSTED clicks): the banter-subtitles switch is flipped in the real rendered panel — OFF repaints the sheet to blank paper WHILE THE HOLD KEEPS RUNNING (the depth keeps churning and stays under the coalesce bound, the loop keeps ticking — the print hides, the law does not stop: the residual-risk-1 gate-wrap variant L2 declined to witness), ON brings the print back, and the banter-volume row committed to 0 by a trusted Home key still leaves the sign painting (mutation: neuter the bsub commit in settings-ui.ts, or flip the composition ternary, or gate the hold's step on the row — each reddens its arm)", {
  timeout:
    20_000 + 30_000 + ENTRY_TIMEOUT_MS +
    runnerAllowanceMs(ATTRACT_DWELL_TICKS + 240, IDLE_PULSE_PERIOD_TICKS) + // first paint before the toggle
    runnerAllowanceMs(3000, 2 * IDLE_PULSE_PERIOD_TICKS) + // the OFF window (>= 3000 ticks of live feeding)
    runnerAllowanceMs(2 * BANTER_SIGN_DWELL_TICKS + 240, IDLE_PULSE_PERIOD_TICKS) + // print back after ON
    runnerAllowanceMs(4 * BANTER_SIGN_DWELL_TICKS + 1200, 2 * IDLE_PULSE_PERIOD_TICKS) + // the volume-row arm's next paint
    180_000,
  skip: haveBrowser ? false : "loud skip: no Chrome binary — the Settings rows' live apply + the composition gate are browser-DOM laws",
}, async () => {
  const { vite, browser, cdp, s, waitPage } = await bootRoom();
  const ev = (expr: string) => cdp.evaluate(expr, s, { awaitPromise: true });
  const panelOpen = `document.querySelector('[data-panel="settings"]') != null`;
  const backExpr = `Array.from(document.querySelectorAll('[data-panel="settings"] button')).find((b) => b.textContent.trim() === "Back to the arcade")`;
  try {
    // NO sitePage.close() here (first-run red, Rule 19): the skip link
    // lives IN the site page (site-page.ts:286-291) — closing the page
    // first would strip the link and leave no second path into the exit
    // view (the #settings hash hook is load-only). The panel mounts ABOVE
    // the page (2.5 boot-tier pin), trusted clicks hit it there, and the
    // open page never gates the room (2.4 BH-9 posture) — every room law
    // this leg witnesses runs behind/above it.
    await ev(teleport(stanceFor(gaPlacement))); // keep galaga NEAR (the hold steps while near) and AWAKE (events keep feeding)
    await startBanterRecorder(cdp, s);

    await waitPage(
      `${paintedOf(GA_VID)} != null`,
      runnerAllowanceMs(ATTRACT_DWELL_TICKS + 240, IDLE_PULSE_PERIOD_TICKS),
      "a galaga line is painting BEFORE the toggle (the OFF arm's transition needs an ON witness first — otherwise the blank is vacuous)",
    );

    // --- the real panel, trusted clicks (l2 settings-rendered's own
    // posture: the skip link opens it, the Back button closes it). ---
    await trustedClick(cdp, s, `document.querySelector('a[href="#settings"]')`, "the settings skip link");
    // Click-landing evidence trail (bootc-4-swgl forensics): DOM state
    // right after the trusted click, printed — did the click reach the
    // openExitView path at all?
    const clickTrace = (await ev(`(() => ({ link: document.querySelector('a[href="#settings"]') != null, panel: document.querySelector('[data-panel="settings"]') != null, active: document.activeElement == null ? "null" : document.activeElement.tagName }))()`)) as Record<string, unknown>;
    console.log(`boot C post-click: ${JSON.stringify(clickTrace)}`);
    try {
      await waitPage(panelOpen, DOM_TRANSITION_WAIT_MS, "the [data-panel=settings] panel opened from the skip link");
    } catch (e) {
      throw new Error(`${String((e as Error).message)} — ${await captureFailure(cdp, s, "panel-open")}`);
    }
    await trustedClick(cdp, s, `document.querySelector('[data-panel="settings"] [data-row="banter-subtitles"] button')`, "the banter-subtitles switch");
    assert.equal(await ev(`window.arcadeDebug.settings.rows().banterSubtitles`), false, "the trusted click flipped the row through the REAL settings-ui commit path (mutation: neuter the bsub click's commit in core/settings-ui.ts and this stays true — red here)");
    await trustedClick(cdp, s, backExpr, "Back to the arcade");
    await waitPage(`!(${panelOpen})`, DOM_TRANSITION_WAIT_MS, "the Back button closed the panel (the room is fully live again for the OFF-window legs)");
    // ARM fix (bootc-9 forensics, :647 red, 2 samples / depth flat
    // 4->5 across 925 ticks): the exit view's Back button TELEPORTS the
    // visitor to ENTRY_SPAWN (main.ts:1046-1051, pre-3.17 re-entry law)
    // — from there B1 is FAR, the hold FREEZES (the correct NEAR law:
    // dwell advances only while near), and no depth churn is possible no
    // matter what the ternary does. Re-approach BEFORE the OFF window:
    // near is also the wake predicate, so the Cabinet autoplays and the
    // feed keeps flowing through the window.
    await ev(teleport(stanceFor(gaPlacement)));

    // --- OFF: the print hides — and ONLY the print. The sheet goes
    // blank, and across >= 3000 ticks of live feeding the hold keeps
    // queueing, starting and retiring lines (depth churns across >= 3
    // distinct values) and stays under the coalesce bound. The gate-
    // wrap variant (step/cue swallowed along with the print) shows up
    // as an UNBOUNDED depth backlog over this window — witnessed red
    // at the plant. ---
    await waitPage(`${paintedOf(GA_VID)} === null`, DOM_TRANSITION_WAIT_MS, "the OFF sheet repaints to BLANK PAPER within a few live frames (main.ts:1567's ternary is THE gate — flip it and this stays painted, red here)");
    // ARM fix (bootc-8 forensics, :635): drainRecorder flushes the WHOLE
    // standing buffer since recorder START — without this flush the
    // "OFF-window" subject set carried the pre-flip history, and the
    // observed "Fighter's hot. Watch the first dives." was the occurrence-
    // 0 first-PAINT sample (index 0 of the session), not a mid-window
    // print slip. The OFF window's subject set starts at the blank-repaint
    // observation: flush at tOff. (Boot B's shape mid-drained for exactly
    // this reason; boot C had forgotten the flush.)
    await drainRecorder(cdp, s);
    const tOff = (await ev("window.arcadeDebug.loop.tickCount")) as number;
    await waitPage(
      `window.arcadeDebug.loop.tickCount - ${String(tOff)} >= 3000`,
      runnerAllowanceMs(3000, 2 * IDLE_PULSE_PERIOD_TICKS),
      "3000 ticks of live OFF-window advance (the loop never pauses for a Settings row — if it did, this leg could never witness hold liveness)",
    );
    const offSamples = await drainRecorder(cdp, s);
    // Lead forensics mandate: print the OFF-window subject frames (t is
    // loop-tick stamped) so a red here is self-evidencing — flip-boundary
    // vs mid-window is readable without another run.
    const offDump = JSON.stringify(offSamples.slice(0, 6));
    console.log(`boot C OFF-window samples: ${String(offSamples.length)} total, tOff=${String(tOff)} — first six: ${offDump}`);
    assert.ok(offSamples.length >= 3, `the hold's state kept CHANGING during the OFF window (${String(offSamples.length)} change samples) — the feed/step law keeps running under the hidden print (mutation: gate banterHold.step on banterSubtitlesOn and the state freezes at one value, red here)`);
    for (const x of offSamples) {
      assert.equal(x.p[GA_VID], null, "the print stays blank the whole OFF window (a single repaint is not the law — EVERY frame keeps the ternary)");
    }
    const offDepths = new Set(offSamples.map((x) => x.d[GA_VID] ?? 0));
    assert.ok(offDepths.size >= 3, `the OFF-window depth took at least three distinct values (${[...offDepths].join(",")}) — queueing AND retiring live under the blank sheet`);
    const offMax = Math.max(...offSamples.map((x) => x.d[GA_VID] ?? 0));
    assert.ok(
      offMax <= GA_DEPTH_BOUND,
      `and the OFF-window backlog still obeys the coalesce bound ${String(GA_DEPTH_BOUND)} (observed max ${String(offMax)}) — a swallowed step would grow the queue forever here`,
    );

    // --- ON again: the print returns within one dwell. ---
    await trustedClick(cdp, s, `document.querySelector('a[href="#settings"]')`, "the settings skip link (again)");
    await waitPage(panelOpen, DOM_TRANSITION_WAIT_MS, "the panel reopened");
    await trustedClick(cdp, s, `document.querySelector('[data-panel="settings"] [data-row="banter-subtitles"] button')`, "the banter-subtitles switch (back ON)");
    assert.equal(await ev(`window.arcadeDebug.settings.rows().banterSubtitles`), true, "the second trusted click restored the row (a latch that only ever turns off reddens here)");
    await trustedClick(cdp, s, backExpr, "Back to the arcade");
    await waitPage(`!(${panelOpen})`, DOM_TRANSITION_WAIT_MS, "the panel closed again");
    await waitPage(
      `${paintedOf(GA_VID)} != null`,
      runnerAllowanceMs(2 * BANTER_SIGN_DWELL_TICKS + 240, IDLE_PULSE_PERIOD_TICKS),
      "the print came back on the hold's current line (the two rows stay independently faithful: UX-DR9)",
    );

    // --- the banter-VOLUME row: a trusted Home key on the focused real
    // slider commits 0; the sign KEEPS painting (volume gates the cue's
    // gain, never the composition — "the sign keeps painting either
    // way", manager.ts). The gain figure itself is not observable
    // through this mirror (manager.test.ts's seat); the independence
    // arm is what the room tier can honestly witness. ---
    await trustedClick(cdp, s, `document.querySelector('a[href="#settings"]')`, "the settings skip link (third open)");
    await waitPage(panelOpen, DOM_TRANSITION_WAIT_MS, "the panel reopened for the volume arm");
    await trustedClick(cdp, s, `document.querySelector('[data-panel="settings"] [data-row="banter-volume"] input')`, "the banter-volume slider (focus it)");
    await cdp.keyTap("Home", "Home", 36, s); // the real keyboard path on a focused range input: Home -> the min rung (0)
    assert.equal(await ev(`window.arcadeDebug.settings.rows().banterVolume`), 0, "the trusted Home key committed banterVolume 0 through the real input->commit path");
    await trustedClick(cdp, s, backExpr, "Back to the arcade");
    await waitPage(`!(${panelOpen})`, DOM_TRANSITION_WAIT_MS, "the panel closed");
    await waitPage(
      `(() => { const p = ${paintedOf(GA_VID)}; const on = window.arcadeDebug.settings.rows().banterSubtitles === true; return p != null && on; })()`,
      runnerAllowanceMs(4 * BANTER_SIGN_DWELL_TICKS + 1200, 2 * IDLE_PULSE_PERIOD_TICKS),
      "at volume 0 the sign STILL paints (zero is silence, not blindness — the volume row gates the cue gain only)",
    );
    await cdp.evaluate(`window.__rvStop()`, s);
  } finally {
    await browser.close().catch(() => undefined);
    await vite.close();
  }
});

// DW-161 ceiling witness (rework iteration 3, HIGH-3): CI run
// 48755334669 ran this file for 1,408,622 ms and node CANCELLED it —
// "Promise resolution is still pending but the event loop has already
// resolved": a boot-path await that never settled while the loop
// drained. The bound lives AT the boot path: every awaited boot leg in
// bootRoom's try body races the ONE ceiling (pinned as a source scan by
// the leg below); the catch's close paths are internally bounded and
// outside that region. This leg witnesses the law hermetically and with
// NO Chrome: the seam stops the boot right after vite listen, the env
// knob shortens the ceiling to 30 s (vite's own create/listen phase
// keeps direction-law headroom on a cold runner — the seam is the
// subject, not vite), and the red must arrive, name the hung step and
// the ceiling figure, and land at (not before, not parked past) the
// deadline. The late vite handle's owner is the state.dead side branch
// plus the catch, so the red path still closes the vite server and the
// Chrome child it made (the CDP socket seat is DW-167's, open).
test("room-voices QA boot ceiling (DW-161, no-Chrome witness): a never-settling boot await reddens NAMED at its 30 s boot ceiling — the ROOM_VOICES_QA_BOOT_HANG_AFTER_VITE seam parks the boot after vite listen and only the guard's deadline ends it, inside its own deadline; the 30 s ceiling leaves the vite createServer/listen phase real headroom on a cold CI runner (the seam, not vite, is what must hang — a 3 s ceiling would make a slow-but-alive vite boot the flaky subject, breaking DW-144's direction law inside the witness itself) (mutation: await the seam promise UNGUARDED and this leg goes nameless — no ceiling error, no red until the leg's own 120 s timeout, and the un-owned vite keeps the loop alive after it)", {
  timeout: 120_000,
}, async () => {
  const prevCeiling = process.env.ROOM_VOICES_QA_BOOT_CEILING_MS;
  const prevSeam = process.env.ROOM_VOICES_QA_BOOT_HANG_AFTER_VITE;
  process.env.ROOM_VOICES_QA_BOOT_CEILING_MS = "30000";
  process.env.ROOM_VOICES_QA_BOOT_HANG_AFTER_VITE = "1";
  const t0 = Date.now();
  try {
    const err = await bootRoom().then(() => null, (e: unknown) => e as Error);
    const waited = Date.now() - t0;
    assert.ok(err != null, "the hung boot REDDENED (DW-161: a never-settling boot await ends in a named rejection — it does not park the file to eat the browser-QA phase budget)");
    assert.match(err.message, /bootRoom ceiling: witness seam/u, "the named red points AT the hung step (the seam was reached — vite itself booted alive, the direction-law headroom held)");
    assert.match(err.message, /never settled within the 30000 ms boot ceiling/u, "the red names the ceiling figure the env knob set (the knob is real, not decoration)");
    assert.ok(waited >= 29_000, `the red landed AT the ceiling, not before it: waited ${String(waited)} ms of 30000 — the guard waits its own deadline (mutation: a ceiling that fires at 0 would red early here)`);
    assert.ok(waited < 50_000, `the red landed far inside the leg's own 120 s timeout (waited ${String(waited)} ms) — the boot deadline ended the boot, not the test harness`);
  } finally {
    if (prevCeiling === undefined) delete process.env.ROOM_VOICES_QA_BOOT_CEILING_MS;
    else process.env.ROOM_VOICES_QA_BOOT_CEILING_MS = prevCeiling;
    if (prevSeam === undefined) delete process.env.ROOM_VOICES_QA_BOOT_HANG_AFTER_VITE;
    else process.env.ROOM_VOICES_QA_BOOT_HANG_AFTER_VITE = prevSeam;
  }
});

// Per-step falsifiability (coverage law, DW-161): the seam leg above
// witnesses the guard on ONE step; the ceiling must nonetheless wrap
// EVERY boot step. Source scan: inside bootRoom's try body (the catch
// region is EXCLUDED — its close/evaluate calls are internally bounded),
// no boot handle or wait may be handed to `await` bare — each must go
// through guard(). Deterministic, boots nothing.
test("room-voices boot-guard source pin (DW-161): every awaited boot step in bootRoom's try body races the ONE ceiling — no launchP/createP/connectP/loaded/cdp-call/waitPage/vite call reaches `await` bare; the catch region is excluded by law (internally bounded close paths) (mutation: hand ANY boot step to await bare — e.g. `browser = await launchP` — and this pin reddens without booting anything)", () => {
  const src = readFileSync(new URL(import.meta.url), "utf8");
  const start = src.indexOf("async function bootRoom(");
  const end = src.indexOf("  } catch (e) {", start);
  assert.ok(start >= 0 && end > start, "the pin found bootRoom's try body between its head and its catch — a rename must redden the pin, not silence it");
  const body = src.slice(start, end);
  const bare = /await\s+(?:launchP|createP|connectP|loaded\b|waitPage\(|cdp\.[a-zA-Z]|vite\.)/u;
  const hit = bare.exec(body);
  assert.ok(hit == null, `unguarded boot await in the try body: ${String(hit == null ? "" : hit[0])} — every boot step must race the ceiling (DW-161)`);
  const guards = body.match(/await guard\(/gu) ?? [];
  assert.ok(guards.length >= 12, `the pinned region actually carries the guards (${String(guards.length)} 'await guard(' sites) — a zero-hit scan would be vacuity, not a pass`);
});
