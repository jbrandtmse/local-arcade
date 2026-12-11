// Story 3.14 (AD-27, AC5/AC6/AC4): the wake law in the LIVE room, DEFAULT
// posture — no `?audit=1`, culling live. The GAP-C reachability pattern
// (report-loop-qa's app-serve + CDP harness, l2-audit's teleport idiom)
// re-paid on the wake law: a far+blind pose really sleeps the shipped
// Cabinet, its face hash really freezes except at the shared pulse, the
// approach really wakes it the SAME tick, the chair law really keeps a
// seated Visitor's machine un-gated, and the replay face really advances
// at system tier THROUGH culling (3.13's GAP-C legs keep their bite).
//
// Three tests, three boots:
//  TEST 1 (the culled room): sleep/pulse/approach/cone/audio-interlock/sit/
//  replay-through-culling, all against one boot the visitor teleports
//  through.
//  TEST 2 (DW-35's second arm, EXECUTED): a webglcontextlost event fired on
//  the live room canvas — the boot shim's addEventListener is a no-op, so
//  the tripwire's executed home is this tier (the main-glue pin's own word).
//  TEST 3 (replay purity, AC4(i)/AC3(ii) at the room tier): a boot where
//  the visitor NEVER teleports — spawn sits inside the near radius, so
//  every run in it is continuously-awake (a 50 ms SAMPLER asserts the wake
//  advance flag reads TRUE at EVERY sampled tick — the CAP-18 clause this
//  claim stands on; QA GAP cure) — the card's SEALED CLEAN offer, waited
//  for with a SPAN BAR (samples spanning at least one
//  IDLE_PULSE_PERIOD_TICKS), is exported through the sanctioned claimCheck
//  read, written to a temp file, and re-driven by the SHIPPED CLI: exit 0,
//  "reproduced — N recorded hashes matched". The span bar is the cure: the
//  FIRST sealed offer is the 6-tick attract row with ONE sample at tick 0,
//  which re-derives bit-identically under ANY gate posture (QA GAP finding:
//  a pulse-throttled gate left that row green — the purity claim was
//  vacuous on it). The Patron autoplay row (the whole run to its gameEnded
//  seal — end tick pinned by tools/runner-clock.test.ts — samples every 40)
//  is the non-vacuous witness. This is CAP-18's scoped guarantee executed
//  on live bytes (the slept-through superset stays the spec's STATED matrix
//  row — no fake green here; a run that DID sleep is exactly the test-1
//  session, and its rows are never claimed to reproduce).
//
// Loud-skip without Chrome (the replay-browser-qa idiom). Mutation bite
// (pre-named, spec witness 6): neuter the approach gate (advance never
// re-true at near) -> the hash-resume leg REDS; plant the audit flag into
// these boots -> the sleep legs REDS (the default posture IS the witness);
// neuter the webglcontextlost registration (rename the event string at
// core/main.ts:1173) -> TEST 2 reddens at the ONE-receipt assert (rec
// comes back empty) — the CR bite witness, plant restored byte-exact.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { createServer } from "vite";

import { discoverBrowser, launch } from "./browser/chrome.mjs";
import { CdpClient } from "./browser/cdp.mjs";
import { PATRON_FIRST_RUN_END_TICKS, runnerAllowanceMs } from "./runner-clock.mjs";
import { cabinetPlacements, placementGeometry } from "../core/room/cabinets.ts";
import { ENTRY_TIMEOUT_MS } from "../core/entry.ts";
import { ATTRACT_DWELL_TICKS } from "../core/patrons/scheduler.ts";
import { IDLE_PULSE_PERIOD_TICKS, NEAR_RADIUS_M } from "../core/tuning.ts";
import { BUNDLE_REF } from "../generated/build-identity.ts";
import type { RunRecording } from "../core/recorder.ts";

const REPO = path.resolve(import.meta.dirname, "..");
const CLI = path.join(REPO, "tools", "replay.mjs");
const STUB_HASH = "08f44b07b5901a25"; // the quarantine stub's hash — containment stateHashOf({})
const haveBrowser = discoverBrowser("chrome") != null;

const placement = cabinetPlacements.find((p) => p.gameId != null)!;
const GAME = placement.gameId!;
const VID = placement.volumeId;
const geom = placementGeometry(placement.slotId, placement.cabinetType);

// ---- iteration-2 wall allowances (Story 3.9 CI rework, DW-104/47951715471
// citation) -------------------------------------------------------------
// Every wait below OBSERVES TICK progress, so its wall figure is DERIVED
// from the pinned runner-class tick floor (tools/runner-clock.mjs:
// RUNNER_CLASS_MIN_TICKS_PER_SEC = 2.5, pinned and re-measured by
// tools/runner-clock.test.ts): CI run 47951715471's two attempts measured
// the live room advancing at ~2.5-3 ticks/s on the 2-core class — the
// bare in-page `90000` runway died at both (leg 179) and the twice-widened
// 480_000 span wait timed out in waitPage. Boot-phase waits keep riding
// ENTRY_TIMEOUT_MS (iteration-1's law, byte-untouched below). Node-side
// waitPage only: an awaited IN-PAGE long-poll can never outlive DW-144's
// 120 s per-command response ceiling (cdp.mjs RESPONSE_TIMEOUT_MS), and a
// floor-derived figure can — the tools/browser/cdp.test.ts ceiling walk's
// second arm reddens the bare in-page `Date.now() + <literal>` grammar as
// written (a reflowed spelling of the same class lands in the
// manual-review tier that same pin records — cost-bounded by DW-144's
// 120 s per-command deadline, never a silent park). Wall-clock allowance
// ONLY: the
// 240-cycle runway predicate, the span bar, the culling/wake/audio/chair
// asserts and the hash/CLI comparisons are byte-untouched.
const RUNWAY_CYCLES = 240; // the semantic bar (the emitted predicate below carries this same constant — one source, no drift)
const RUNWAY_WAIT_MS = runnerAllowanceMs(ATTRACT_DWELL_TICKS + RUNWAY_CYCLES, IDLE_PULSE_PERIOD_TICKS); // dwell launch (scheduler.ts:363) + the 240-cycle bar + one pulse of margin
const LIFT_WAIT_MS = runnerAllowanceMs(2 * IDLE_PULSE_PERIOD_TICKS); // the fault chain's lift back to attract, at the same floor
const SPAN_WAIT_MS = runnerAllowanceMs(ATTRACT_DWELL_TICKS + PATRON_FIRST_RUN_END_TICKS, 2 * IDLE_PULSE_PERIOD_TICKS); // boot attract dwell + the first Patron autoplay run to its gameEnded seal (re-measured headless by tools/runner-clock.test.ts, AD-4) + margin

/** Far+blind pose: 10 m BEHIND the cabinet center, facing 180° away —
 * planar distance 10 > NEAR_RADIUS_M AND cosBearing = -1 (the boot tier's
 * exact posture, re-used so the two tiers measure the SAME pose law). */
function farBlind(): { x: number; z: number; yaw: number } {
  return {
    x: geom.center.x - geom.facing.x * 10,
    z: geom.center.z - geom.facing.z * 10,
    yaw: Math.atan2(geom.facing.x, geom.facing.z),
  };
}
function farFacing(): { x: number; z: number; yaw: number } {
  const f = farBlind();
  return { x: f.x, z: f.z, yaw: Math.atan2(-geom.facing.x, -geom.facing.z) };
}
/** The l2 wait-claim approach stance (l2-audit.mjs:574–578 via
 * report-loop-qa:425–427): 0.55 m in front of the cabinet face, facing it
 * — TARGET_REACH stance, inside NEAR_RADIUS_M. */
function nearStance(): { x: number; z: number; yaw: number } {
  const x = geom.front.x + geom.facing.x * 0.55;
  const z = geom.front.z + geom.facing.z * 0.55;
  return { x, z, yaw: Math.atan2(-(geom.center.x - x), -(geom.center.z - z)) };
}

async function bootRoom(): Promise<{
  vite: Awaited<ReturnType<typeof createServer>>;
  browser: Awaited<ReturnType<typeof launch>>;
  cdp: CdpClient;
  s: string;
  base: string;
  waitPage: (expr: string, timeoutMs: number, what: string) => Promise<void>;
}> {
  const vite = await createServer({
    configFile: path.join(REPO, "vite.config.ts"),
    root: REPO,
    logLevel: "error",
    server: { host: "127.0.0.1", port: 0, hmr: false },
  });
  await vite.listen();
  const addr = vite.httpServer?.address();
  if (addr == null || typeof addr === "string") {
    // Close-before-rethrow (the wedge postmortem law, room-voices idiom):
    // a throw with the listen socket open keeps THIS file's runner child
    // alive after its verdict, and `node --test` never exits — the shape
    // that stalled the CI `Run npm test` step at this head (15-20 min past
    // the TAP verdict until the external kill). Every handle closed at its
    // own open path, whatever throws next.
    await vite.close().catch(() => undefined);
    throw new Error("vite dev server has no TCP address");
  }
  const base = `http://127.0.0.1:${String(addr.port)}/`;
  // Self-reporting boot (room-voices idiom, Story 3.17 rework): every
  // post-vite failure path closes the Chrome child and vite BEFORE
  // rethrowing and cites the page's own text, so a DW-153-class red boot
  // reports WHAT the room said and leaves the runner event loop empty —
  // a red leg must die and report, never wedge (measured pre-fix: a launch
  // throw past this point kept vite's Server handle open and the runner
  // stayed alive >150 s past its printed verdict).
  let browser: Awaited<ReturnType<typeof launch>> | null = null;
  let cdp: CdpClient | null = null;
  let s = "";
  try {
    // Reap-law witness seam (no-Chrome pin at the bottom of this file):
    // WAKE_ROOM_QA_BOOT_FAIL_AFTER_VITE=1 forces the throw between the
    // vite open and the launch — the pin asserts the rejection leaves no
    // 'TCPServerWrap'/'ChildProcess' handle behind. Drop the close-before-rethrow
    // in this catch and that pin reddens; the census never sets the env.
    if (process.env.WAKE_ROOM_QA_BOOT_FAIL_AFTER_VITE === "1") {
      throw new Error("forced post-vite boot failure — reap-law witness seam (tools/wake-room-qa.test.ts no-leak leg)");
    }
    // --autoplay-policy=no-user-gesture-required: CDP-dispatched trusted
    // input carries no sticky user activation in headless (observed: a
    // keydown tap leaves the context suspended), so the audible half of the
    // AC5 interlock could never be witnessed here otherwise. A TEST-TIER
    // browser flag (the l2 --disable-3d-apis precedent) — the shipped
    // gesture glue itself (click/mousedown/keydown -> requestResume) is
    // source-pinned in main-glue.test.ts:586-588, and the manager's
    // attempt law is manager.test.ts's seat.
    browser = await launch("chrome", { args: ["--autoplay-policy=no-user-gesture-required"] });
    cdp = await CdpClient.connect(browser.wsUrl);
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    s = await cdp.attachTo(targetId);
    await cdp.pageEnable(s);
    await cdp.runtimeEnable(s);
    const loaded = cdp.waitFor("Page.loadEventFired", 20_000, s);
    // DEFAULT posture: the URL carries NO ?audit=1 — culling is LIVE here
    // (the audit posture is l2's seat, ruled 5; mixing the two here would
    // sleep nothing and vacuate every leg below).
    await cdp.pageNavigate(base, s);
    await loaded;
    const waitPage = async (expr: string, timeoutMs: number, what: string): Promise<void> => {
      const deadline = Date.now() + timeoutMs;
      for (;;) {
        if ((await cdp?.evaluate(expr, s, { awaitPromise: true })) === true) return;
        if (Date.now() > deadline) throw new Error(`${what} not reached within ${String(timeoutMs)} ms`);
        await new Promise((r) => setTimeout(r, 200));
      }
    };
    await waitPage("window.arcadeDebug != null", 30_000, "window.arcadeDebug (a missing surface means the boot THREW)");
    // DW-144-class re-anchor (Story 3.9 CI rework): the control-wait budget
    // rides the ENTRY LAW's own ceiling (core/entry.ts: ENTRY_TIMEOUT_MS =
    // 90_000 wall, ENTRY_TIMEOUT_TICKS = 5400 ticks) — a test's wall
    // allowance may never be tighter than the law it witnesses. The census-1
    // 40_000 died on the 2-core runner once Story 3.9 made the shipped room
    // two Cabinets (CI run 47872792173, leg 46 014/47 309 ms). Measured
    // healthy reach: load→control 6.6 s idle, 8.4 s under 6-core CPU
    // contention; the wait starts mid-beat (after arcadeDebug is up), so 90 s
    // is strictly more generous than the law's whole-boot ceiling.
    // Wall-clock allowance only — every semantic bar below is untouched.
    await waitPage("window.arcadeDebug.entry.phase() === 'control'", ENTRY_TIMEOUT_MS, 'entry.phase() === "control"');
    return { vite, browser, cdp, s, base, waitPage };
  } catch (e) {
    let pageText = "<unreadable>";
    try {
      if (cdp != null && s !== "") pageText = String(await cdp.evaluate("document.body.innerText.slice(0, 400)", s));
    } catch { /* the page is the thing that died — keep the original error */ }
    if (browser != null) await browser.close().catch(() => undefined);
    await vite.close().catch(() => undefined);
    throw new Error(`${String((e as Error).message)} — page text at failure: ${JSON.stringify(pageText)}`);
  }
}

/** Sample the live face hash + wake tick in-page at `stepMs` cadence for
 * `count` samples — one evaluate, one Promise, no per-sample round-trip
 * jitter. The wake system's tick read-back is the kernel tick (systems
 * tail), so the window (t1, t2] names EXACTLY the loop ticks the instance
 * could have run. */
async function hashWindow(
  cdp: CdpClient,
  s: string,
  count: number,
  stepMs: number,
): Promise<Array<{ t: number; h: string }>> {
  return (await cdp.evaluate(
    `(() => new Promise((resolve) => {
      const out = [];
      const iv = setInterval(() => {
        out.push({ t: window.arcadeDebug.wake.state().tick, h: window.arcadeDebug.instances.get(${JSON.stringify(GAME)}).stateHash() });
        if (out.length >= ${String(count)}) { clearInterval(iv); resolve(out); }
      }, ${String(stepMs)});
    }))()`,
    s,
    { awaitPromise: true },
  )) as Array<{ t: number; h: string }>;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

test("Story 3.14 room tier (DEFAULT posture, culling LIVE): far+blind sleeps the Cabinet — hash frozen except at the shared pulse; approach wakes the SAME tick; the cone leg wakes at 10 m; the audio chain rows ride the SAME decision; a seated machine is never gated; the replay face advances THROUGH culling at system tier", {
  // Outer budget DERIVED (the test-2 / SMOKE_LEG idiom): the boot shape
  // launch() 20 s + arcadeDebug 30 s + ENTRY_TIMEOUT_MS, plus the two
  // tick-derived waits (RUNWAY_WAIT_MS, LIFT_WAIT_MS), plus a body
  // allowance for the teleports/samplers/taps/replay window. Iteration 2
  // (Story 3.9 CI rework): the old 420_000 rode the same 90 s in-page
  // runway that CI run 47951715471 killed (leg 179, 423 s) — the runner
  // class spends wall on TICKS, so the outer figure follows the derived
  // waits, never a hand widening.
  timeout: 20_000 + 30_000 + ENTRY_TIMEOUT_MS + RUNWAY_WAIT_MS + LIFT_WAIT_MS + 120_000,
  skip: haveBrowser ? false : "loud skip: no Chrome binary on the standard paths or ARCADE_CHROME — the wake law's room tier needs the live room",
}, async () => {
  const { vite, browser, cdp, s, waitPage } = await bootRoom();
  const ev = (expr: string) => cdp.evaluate(expr, s, { awaitPromise: true });
  try {
    // --- default posture at spawn: the near leg is LIVE-awake (the spawn
    // sits inside NEAR_RADIUS_M — the room diagonal never culls at boot,
    // which is why every 3.13-era leg stayed green untouched). ---
    const st0 = (await ev("window.arcadeDebug.wake.state()")) as { audit: boolean; tick: number; awakeIds: string[]; advance: Record<string, boolean> };
    assert.equal(st0.audit, false, "NO audit flag on these boots — culling is live (the matrix row \"No flag (shipped live posture)\")");
    assert.ok(st0.awakeIds.includes(VID), `${VID} is awake at the boot spawn (inside the near radius) — the default posture changes nothing observable at spawn (every 3.13-era leg byte-green)`);
    assert.equal(st0.advance[VID], true, "advance TRUE at spawn — the shipped room never gates today's one-Cabinet layout at spawn");

    // --- AC6(iii): a seated machine is NEVER gated (chair law) — run this
    // FIRST, in the boot attract window: seat takeover is refused against
    // a busy (patron-autoplay) machine, and the scheduler's dwell launch
    // (rearmTick 600, scheduler.ts:363) is gated !seatedAt, so a seated
    // Visitor holds the chair open before any Patron run exists. Open the
    // coin door (E#1), sit (E#2), sample advance + hash while seated,
    // stand (E#3). The bounded-tap posture idiom is report-loop-qa's CR
    // hardening (a swallowed trusted tap retries; a real regression
    // names). The E probe needs the TARGET_REACH stance (l2-audit's
    // wait-claim pose), so the block runs from the near stance; the
    // chair-beats-geometry row (seated at a forced-far cabinet) is
    // wake.test.ts AC1(iii)'s unit witness, honestly not doubled here. ---
    await ev("window.arcadeDebug.sitePage.close()"); // the page owns the keyboard while open (2.5 law)
    const vidQ = JSON.stringify(VID);
    const tapUntil = async (doneExpr: string, maxTaps: number) => {
      for (let i = 0; i < maxTaps; i++) {
        await cdp.keyTap("e", "KeyE", 69, s);
        await sleep(250);
        if ((await ev(doneExpr)) === true) return true;
      }
      return false;
    };
    const sit = nearStance();
    await ev(`window.arcadeDebug.player.teleport({ x: ${String(sit.x)}, z: ${String(sit.z)}, yaw: ${String(sit.yaw)}, pitch: 0 })`);
    await waitPage(`window.arcadeDebug.player.state.targetId === ${vidQ}`, 3_000, "the E-target probe resolves the placed Cabinet's volume from the TARGET_REACH stance");
    assert.equal(await tapUntil(`window.arcadeDebug.cabinets.coinDoors[${vidQ}] === true`, 4), true, "E#1 opened the coin door (the 1.4 law at the reached volume)");
    assert.equal(await tapUntil(`window.arcadeDebug.seat.seatedAt(${vidQ}) === true`, 4), true, "E#2 seated the Visitor at the Cabinet (the 1.4 seat cycle, live, in the attract window)");
    const seatedSt = (await ev(`new Promise((resolve) => { const out = []; const iv = setInterval(() => { out.push({ a: window.arcadeDebug.wake.state().advance[${vidQ}], h: window.arcadeDebug.instances.get(${JSON.stringify(GAME)}).stateHash() }); if (out.length >= 6) { clearInterval(iv); resolve(out); } }, 120); })`)) as Array<{ a: boolean; h: string }>;
    assert.equal(seatedSt.length, 6, "the seated sampler collected six live samples (a null result means the in-page sampler itself died — no vacuous pass over an empty set)");
    for (const row of seatedSt) {
      assert.equal(row.a, true, "a seated machine's advance is TRUE every sampled tick — ZERO sleep ticks (chair law; docs/game-authoring.md:112 \"never happens to a machine a visitor is playing\")");
    }
    for (let i = 1; i < seatedSt.length; i++) {
      assert.notEqual(seatedSt[i]!.h, seatedSt[i - 1]!.h, "the seated run's face advances every tick (the play IS the fiction's front rank — never dilated)");
    }
    assert.equal(await tapUntil(`window.arcadeDebug.seat.seatedAt(${vidQ}) === false`, 4), true, "E stands the Visitor back up (the seat cycle closes cleanly)");

    // The autoplay runway (l2 replay-live idiom — the replay-live leg of l2-audit.mjs): the
    // fault-seal leg below needs a live OPEN autoplay row with 240 ticks
    // of runway; the dwell launch law gives it unattended after stand-up
    // (the seated window above held the launch gate !seatedAt open — now
    // the Patron claims and the clock starts). Iteration-2 re-anchor
    // (Story 3.9 CI rework): the wait is node-side and the budget rides
    // the tick law — ATTRACT_DWELL_TICKS (600, the launch gate at
    // scheduler.ts:363) + the 240-cycle bar + one pulse of margin, at the
    // pinned runner-class floor (the bare in-page 90000 died at both
    // attempts of CI run 47951715471; ~2.5-3 ticks/s on the 2-core class
    // cannot land 840+ ticks in 90 s). The `age >= 240` predicate is
    // byte-identical; only the allowance moved.
    await waitPage(
      `(() => { const d = window.arcadeDebug; const runs = d.recorder.state().open.filter((r) => r.gameId === ${JSON.stringify(GAME)} && r.mode === "autoplay"); const r = runs[runs.length - 1]; const age = r == null ? -1 : d.loop.tickCount - r.openTick; return age >= ${String(RUNWAY_CYCLES)}; })()`,
      RUNWAY_WAIT_MS,
      `an OPEN autoplay row reaching ${String(RUNWAY_CYCLES)} cycles of runway (derived budget ${String(RUNWAY_WAIT_MS)} ms at the pinned runner-class floor) — the fault law has no live row to seal`,
    );

    // --- AC6(i): far+blind sleeps it. ---
    const fb = farBlind();
    await ev(`window.arcadeDebug.player.teleport({ x: ${String(fb.x)}, z: ${String(fb.z)}, yaw: ${String(fb.yaw)}, pitch: 0 })`);
    await waitPage(`window.arcadeDebug.wake.state().advance[${JSON.stringify(VID)}] === false`, 3_000, "advance false after the far+blind teleport (the gate CLOSES in the live room — a boot that never gates reddens here)");
    let st = (await ev("window.arcadeDebug.wake.state()")) as { awakeIds: string[] };
    assert.ok(!st.awakeIds.includes(VID), `${VID} left the awake set at 10 m behind+blind (the room-tier twin of the AC1 boundary legs)`);

    // The pulse law executed on the live face: across every NON-pulse
    // sample window the hash is FROZEN; across every window containing a
    // pulse tick it changes (exactly one tick()+events() per pulse).
    const win = await hashWindow(cdp, s, 26, 100);
    let pulseWindows = 0;
    for (let i = 1; i < win.length; i++) {
      const t1 = win[i - 1]!.t;
      const t2 = win[i]!.t;
      let pulsed = false;
      for (let m = t1 + 1; m <= t2; m++) if (m % IDLE_PULSE_PERIOD_TICKS === 0) pulsed = true;
      if (pulsed) {
        pulseWindows += 1;
        assert.notEqual(win[i]!.h, win[i - 1]!.h, `tick window ${String(t1)}->${String(t2)} contains a pulse tick — the sleeping face MUST change there (dilated, never starved: AC6's never-dead posture)`);
      } else {
        assert.equal(win[i]!.h, win[i - 1]!.h, `tick window ${String(t1)}->${String(t2)} holds NO pulse tick — a sleeping Cabinet's face hash is frozen (the mutation \"tick every tick\" reddens here)`);
      }
    }
    assert.ok(pulseWindows >= 1, `the ${String(win.length * 100)} ms sleep window crossed at least one shared pulse (period ${String(IDLE_PULSE_PERIOD_TICKS)})`);
    const sleepWin = win[win.length - 1]!.h;

    // --- AC5(i)/(ii): the audio chain reads the SAME decision — far+blind
    // means no budget seat (gain floor) AND advance false, one predicate,
    // two consequences. The graph needs a user gesture to run (autoplay
    // policy); the trusted Shift tap below arms it for the near leg. ---
    const chainFar = (await ev(`window.arcadeDebug.audio.state().chains.find((c) => c.volumeId === ${JSON.stringify(VID)})`)) as { distanceM: number; gain: number; audible: boolean };
    assert.ok(chainFar.distanceM > NEAR_RADIUS_M, `the Manager measured ${String(chainFar.distanceM)} m > NEAR_RADIUS_M at the far pose (the SAME speaker point the wake pass uses — one geometry, one ear)`);
    assert.equal(chainFar.gain, 0, "far+blind: ZERO budget seat — gain floor (the \"one predicate, two consequences\" row: the audio budget and the kernel gate agree)");
    assert.equal(chainFar.audible, false, "far+blind: nothing audible (AC5's sleeping-cabinet row at the room tier)");
    // The graph runs under the launch flag above; the keydown still rides
    // the shipped gesture glue (requestResume early-returns on a running
    // context — manager.ts:711, pinned there) and re-witnesses the window
    // keydown path the sit block above leaned on.
    await cdp.keyTap("Shift", "ShiftLeft", 16, s);
    const graphRunning = await ev(`window.arcadeDebug.audio.state().graphState === "running"`);
    assert.equal(graphRunning, true, "the AudioContext is not running — the audible half of the interlock leg cannot be witnessed (autoplay flag not in effect?)");

    // --- AC6(i): wake-on-approach, seamless (GAP-C class). ---
    const near = nearStance();
    await ev(`window.arcadeDebug.player.teleport({ x: ${String(near.x)}, z: ${String(near.z)}, yaw: ${String(near.yaw)}, pitch: 0 })`);
    await waitPage(`window.arcadeDebug.wake.state().advance[${JSON.stringify(VID)}] === true`, 3_000, "advance TRUE again at the approach stance — a neutered approach gate (plant: advance never re-true at near) reddens HERE (spec witness 6)");
    const nearWin = await hashWindow(cdp, s, 5, 150);
    for (let i = 1; i < nearWin.length; i++) {
      assert.notEqual(nearWin[i]!.h, nearWin[i - 1]!.h, `the awakened face advances EVERY tick after the approach (seamless — no resume seam, GAP-C re-paid on the wake law)`);
    }
    assert.notEqual(nearWin[0]!.h, sleepWin, "the resumed hash continues from the frozen one — the sleep window never forked the run (dilated time, AD-27c)");
    const stNear = (await ev("window.arcadeDebug.wake.state()")) as { awakeIds: string[] };
    assert.ok(stNear.awakeIds.includes(VID), "back inside the near radius, back in the awake set");
    const chainNear = (await ev(`window.arcadeDebug.audio.state().chains.find((c) => c.volumeId === ${JSON.stringify(VID)})`)) as { distanceM: number; gain: number; audible: boolean };
    assert.ok(chainNear.distanceM <= NEAR_RADIUS_M, "the Manager's chain row measures the approach inside the near radius");
    assert.ok(chainNear.gain > 0, "the budget seat RETURNED on approach — gain off the floor");
    assert.equal(chainNear.audible, true, "audible at the near stance with a running graph — and audible ⇒ awake end-to-end: the same sample shows the volume in the kernel awake set (AC5(i)'s interlock read at the room tier)");

    // --- AC1(ii) at the room tier: the cone leg wakes at 10 m (rotate in
    // place — geometry beyond the radius, the frustum leg carries it). ---
    await ev(`window.arcadeDebug.player.teleport({ x: ${String(fb.x)}, z: ${String(fb.z)}, yaw: ${String(fb.yaw)}, pitch: 0 })`);
    await waitPage(`window.arcadeDebug.wake.state().advance[${JSON.stringify(VID)}] === false`, 3_000, "asleep again at far+blind (the gate re-closes — the decision is recomputed FRESH every tick)");
    const ff = farFacing();
    await ev(`window.arcadeDebug.player.teleport({ x: ${String(ff.x)}, z: ${String(ff.z)}, yaw: ${String(ff.yaw)}, pitch: 0 })`);
    await waitPage(`window.arcadeDebug.wake.state().advance[${JSON.stringify(VID)}] === true`, 3_000, "rotate-into-cone at 10 m wakes it (the cosBearing leg in the live room)");
    const stCone = (await ev("window.arcadeDebug.wake.state()")) as { awakeIds: string[] };
    assert.ok(stCone.awakeIds.includes(VID), "the cone leg holds it in the awake set beyond the radius");

    // --- ruling 14 (QA confirmation leg, landed): the audio chain read-backs
    // are REAL measured values, not a near/far binary. At this 10 m cone pose
    // the same chain row reads an INTERMEDIATE distanceM (between the far and
    // the near measurement) and a still-served budget seat off the floor —
    // the Manager measures the SAME ear/speaker geometry along the ladder the
    // wake predicate decides on. A read-back that only knew "near vs far"
    // reddens here; so does the --autoplay-policy flag masking the interlock
    // (the graphRunning assert above fails LOUDLY instead of skipping). ---
    const chainCone = (await ev(`window.arcadeDebug.audio.state().chains.find((c) => c.volumeId === ${JSON.stringify(VID)})`)) as { distanceM: number; gain: number; audible: boolean };
    assert.ok(chainCone.distanceM > NEAR_RADIUS_M && chainCone.distanceM < 12, `the cone pose reads an intermediate chain distanceM (${String(chainCone.distanceM)} m) — the read-back MEASURES the ear-speaker range along the ladder (ruling 14), not a near/far flag`);
    assert.ok(chainCone.gain > 0, "10 m inside the cone still holds a budget seat (inside CULL_RADIUS_M, within nearest-N) — the gain row rides the SAME awake decision, off the floor at an intermediate rung");
    assert.equal(chainCone.audible, true, "audible at the cone pose with the graph running — the autoplay flag ENABLES the audible half it cannot fake (gain/audible come from the budget law, asserted zero at the far pose above)");

    // --- AC6(iv): the replay face advances THROUGH culling at system
    // tier. Sleep the incumbent (far+blind again), run the l2 replay-live
    // fault law, enter the replay, sample the swapped face. 3.13's GAP-C
    // bite lives on even with the loop gate closed (replay.ts step is a
    // kernel SYSTEM — AC7(v) never gates it). ---
    await ev(`window.arcadeDebug.player.teleport({ x: ${String(fb.x)}, z: ${String(fb.z)}, yaw: ${String(fb.yaw)}, pitch: 0 })`);
    await waitPage(`window.arcadeDebug.wake.state().advance[${vidQ}] === false`, 3_000, "the incumbent sleeps again before the replay window (the culling the replay must punch through)");
    const gQ = JSON.stringify(GAME);
    const rowsBefore = (await ev(`JSON.parse(window.localStorage.getItem("arcade.rec.${GAME}") || "[]").length`)) as number;
    await ev(`window.arcadeDebug.containment.injectFault(${gQ}, "wake-room-qa scripted fault")`);
    const rowsAfter = (await ev(`JSON.parse(window.localStorage.getItem("arcade.rec.${GAME}") || "[]").length`)) as number;
    assert.equal(rowsAfter, rowsBefore + 1, "the scripted fault fault-sealed exactly one live row (the l2 replay-live census posture — sleep opened/sealed nothing beside it, Decided 3)");
    // Same re-anchor as the runway above: the fault chain's lift is a
    // TICK fact (the scheduler re-arms), so the allowance rides the
    // runner-class clock — two shared-pulse periods of headroom at the
    // floor; the occupancy predicate is byte-identical.
    await waitPage(
      `(() => { const c = window.arcadeDebug.scheduler.state().cabinets.find((c) => c.gameId === ${gQ}) || {}; return c.occupancy === "attract"; })()`,
      LIFT_WAIT_MS,
      "the Cabinet lifting back to attract after the scripted fault (main's occupiedFor gate keeps replay entry refused until then)",
    );
    assert.equal((await ev(`window.arcadeDebug.replay.enter(${gQ})`)), true, "replay.enter opened the window on the fault-sealed row (a stale refusal? the ring read? the exclusion gate?)");
    const face1 = (await ev(`window.arcadeDebug.instances.get(${gQ}).stateHash()`)) as string;
    await sleep(400);
    const face2 = (await ev(`window.arcadeDebug.instances.get(${gQ}).stateHash()`)) as string;
    await sleep(400);
    const face3 = (await ev(`window.arcadeDebug.instances.get(${gQ}).stateHash()`)) as string;
    const stReplay = (await ev("window.arcadeDebug.wake.state()")) as { advance: Record<string, boolean> };
    assert.equal(stReplay.advance[VID], false, "the loop gate stayed CLOSED through the replay window (the visitor never came back) — the advance below is the SYSTEM tier, not the latch leaking");
    assert.ok(face1 !== STUB_HASH && face2 !== STUB_HASH && face3 !== STUB_HASH, "no sample read the Dead-Machine quarantine stub — CAP-7 through culling");
    assert.notEqual(face1, face2, "the replayed face advanced past culling (plant: gate the replay system -> the 3.13 GAP-C hash-advance leg REDS — spec witness 6)");
    assert.notEqual(face2, face3, "…and again — every tick, system tier, while the incumbent sleeps");
  } finally {
    await browser.close().catch(() => undefined);
    await vite.close();
  }
});

test("Story 3.14 room tier (DW-35's second arm, EXECUTED): a webglcontextlost fired on the live room canvas synthesizes exactly ONE receipt at hook \"render\", mounts the terminal workbench exactly ONCE (room canvas out, panel canvas in), no render is ever retried (one-shot latch + frame guard — never a per-frame flood), the kernel loop keeps ticking behind the panel, and a second loss event books its own receipt but cannot remount", {
  // Outer budget DERIVED from the boot law bootRoom() can legitimately
  // spend (Story 3.9 CI rework, DW-144 legibility): launch()'s 20 s
  // port-file bound + the 30 s arcadeDebug wait + the ENTRY_TIMEOUT_MS
  // control wait + this leg's body allowance — so the outer node:test
  // timeout can never bite a slow-but-alive boot before the wait grammar
  // reds naming itself (the SMOKE_LEG_TIMEOUT_MS derivation idiom at
  // tools/l2-audit.test.ts; value unchanged at today's law: 180 s).
  timeout: 20_000 + 30_000 + ENTRY_TIMEOUT_MS + 40_000,
  skip: haveBrowser ? false : "loud skip: no Chrome binary — webglcontextlost is a browser DOM event; its registration is source-pinned (main-glue), its execution needs the live canvas (the boot shim's addEventListener is a no-op — this tier is the arm's executed home)",
}, async () => {
  const { vite, browser, cdp, s, waitPage } = await bootRoom();
  const ev = (expr: string) => cdp.evaluate(expr, s, { awaitPromise: true });
  // The body-child canvas census — the exact scope the workbench law binds
  // (workbench.ts's ONE removeChild + ONE appendChild are body's), so a
  // nested or detached canvas can never count or hide.
  const census = `Array.from(document.body.children).filter((el) => el.tagName === "CANVAS").length`;
  try {
    await ev("window.arcadeDebug.sitePage.close()"); // the page owns the keyboard while open (2.5 law); the canvas census is the room's alone
    assert.equal(await ev("window.arcadeDebug.entry.state().framesRendered > 0"), true, "frames are marked before the loss (bootRoom already saw phase control) — a pre-first-frame wedge stays the entry stall law's (entry.ts byte-untouched; the listener's framesRendered guard is exactly that boundary)");
    const grabbed = await ev(`(() => { const c = document.querySelector('canvas[role="img"]'); if (c == null) return false; window.__dw35Canvas = c; return true; })()`);
    assert.equal(grabbed, true, 'the live room canvas carries the entry label pair (role="img", the 2.5 law) — the tripwire is registered on THIS element (core/main.ts:1173)');
    assert.equal(await ev(census), 1, "exactly ONE body canvas before the loss — the <=1-canvas law's healthy state, so every count below can only move through the mount path");
    const pre = (await ev("window.arcadeDebug.loop.supervisor.faults.map((f) => f.hook)")) as string[];
    assert.equal(pre.length, 0, `a healthy DEFAULT-posture boot carries ZERO supervisor faults (found: ${pre.join(",") || "none"}) — every receipt below is the tripwire's doing, nothing else`);
    // Fire the event on the live element. cancelable: true mirrors the real
    // WebGLContextEvent (a plain Event is faithful — the shipped listener
    // reads no event fields). OBSERVED, deliberately not asserted: the
    // dispatch reads back CANCELED — three's own WebGLRenderer registers a
    // webglcontextlost listener that calls preventDefault (three machinery
    // pre-dating 3.14, untouched by this story). That is NOT the tripwire's
    // cancel: main.ts's listener never calls preventDefault (the source's
    // no-restore posture), and the terminal law holds THROUGH three's
    // restore-request either way — the canvas is detached by the mount and
    // frame() returns at the guard, so a restored context never redraws the
    // fiction. Pinning three's cancel would bind the leg to a three minor
    // version, not to a story law — the receipts/mount censuses below are
    // the witnesses.
    await ev(`window.__dw35Canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true }))`);
    const rec = (await ev(`window.arcadeDebug.loop.supervisor.faults.filter((f) => f.hook === "render").map((f) => ({ errorId: f.errorId, message: f.message }))`)) as Array<{ errorId: string; message: string }>;
    assert.equal(rec.length, 1, "exactly ONE synthesized receipt at hook render — the invoke-a-throw idiom (containment.ts:137-146) EXECUTED at the browser tier (the boot-tier leg plants a shim render throw; THIS leg fires the real event through the shipped listener)");
    assert.equal(rec[0]!.errorId, "core.render.render#1", "the receipt carries the whole-scene gameId (the loop-systems idiom, never a game's) and #1 on the ring's counter (the zero-faults census above pins the pre-state)");
    assert.equal(rec[0]!.message, "webglcontextlost: the GL context is gone (DW-35 tripwire)", "the tripwire's message rides the receipt verbatim");
    await waitPage(`document.querySelector('canvas[role="img"]') === null && window.__dw35Canvas.isConnected === false`, 5_000, 'the room canvas is OUT of the DOM (mountWorkbench\'s remove-first law, executed against the context-loss receipt — the same mountWorkbench call site the 2.5 law pins)');
    assert.equal(await ev(census), 1, "exactly ONE body canvas after the mount — the workbench panel REPLACED the room (remove-first, append-second: the <=1-canvas law at the browser tier)");
    assert.equal(await ev(`document.body.querySelector("canvas") !== window.__dw35Canvas`), true, "the standing canvas is the panel's, not the room's (identity compare — a census that merely stayed 1 by luck reddens here)");
    // No render is ever retried: every following frame returns at the
    // workbenchMounted guard. The loop keeps stepping behind the panel
    // (AD-15's tick posture) — the room never crashes; the panel's Reload
    // is the user's only way back.
    const tick0 = (await ev("window.arcadeDebug.loop.tickCount")) as number;
    await sleep(400);
    assert.equal(await ev(`window.arcadeDebug.loop.supervisor.faults.filter((f) => f.hook === "render").length`), 1, "still exactly ONE render receipt across 400 ms of live frames — the one-shot latch + the frame guard own the once-posture (never a per-frame fault flood into the 64-record ring)");
    assert.ok(((await ev("window.arcadeDebug.loop.tickCount")) as number) > tick0, "the kernel loop keeps stepping behind the panel (AD-15: DW-35 contains the RENDER, never the tick)");
    // The one-shot latch spans events too: a second (synthetic) loss books
    // its own receipt but finds the latch already armed. Two REAL losses
    // need a context restore between them — the no-preventDefault posture
    // above forbids one — so the re-dispatch pins the latch directly (the
    // boot-tier double-fire plant's room-tier twin: exactly ONE mount
    // across both arms, receipts ride distinct events, never frames).
    await ev(`window.__dw35Canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true }))`);
    assert.equal(await ev(census), 1, "still exactly ONE body canvas — the second loss found the latch armed (never a second mount)");
    assert.equal(await ev(`document.body.querySelector("canvas") !== window.__dw35Canvas`), true, "the room canvas never came back — the workbench phase is TERMINAL on every path");
    assert.equal(await ev(`window.arcadeDebug.loop.supervisor.faults.filter((f) => f.hook === "render").length`), 2, "receipts ride distinct EVENTS, not frames: the second synthetic loss booked its own wedge and changed nothing else (the DW-3 ring holds it; the terminal posture is unchanged)");
  } finally {
    await browser.close().catch(() => undefined);
    await vite.close();
  }
});

test("Story 3.14 room tier (replay purity, AC4(i)): a continuously-awake live session (the visitor NEVER teleports — the wake advance flag is SAMPLED TRUE across the whole session) seals a CLEAN row whose samples span at least one pulse period and whose bytes the SHIPPED CLI reproduces — exit 0, every recorded hash matched at its tick (CAP-18's scoped guarantee executed, not asserted; the span bar is the QA GAP cure for the vacuous one-sample attract row)", {
  // Iteration-2 derivation (Story 3.9 CI rework, DW-104 runner-class
  // citation): the span-bar wait rides the TICK law, not a third
  // widening. The first CLEAN offer that can satisfy the bar is the FIRST
  // Patron autoplay run — the boot attract row is sealed at launch
  // (scheduler.ts launch(); the 6-tick one-sample row the QA GAP found
  // cannot carry the span), and the autoplay row seals at its canonical
  // end: ATTRACT_DWELL_TICKS (the dwell launch law) + PATRON_FIRST_RUN_
  // END_TICKS (headless re-measurement, tools/runner-clock.test.ts) at
  // the pinned runner-class floor of tools/runner-clock.mjs. CI run
  // 47951715471 timed the 480_000 second widening out at both attempts —
  // the measured ~2.5-3 ticks/s class cannot land the offer's ~10_000
  // ticks inside 480 s. Outer budget = boot (the launch()+arcadeDebug+
  // ENTRY_TIMEOUT_MS shape test 2 derives) + the span wait + the CLI
  // re-drive cap (spawnSync timeout: 120_000) + body allowance.
  // Wall-clock only — the span-bar predicate, the 50 ms sampler cadence
  // and the CLI repro asserts are byte-untouched; the ruling-18 bite
  // does not weaken.
  timeout: 20_000 + 30_000 + ENTRY_TIMEOUT_MS + SPAN_WAIT_MS + 120_000 + 60_000,
  skip: haveBrowser ? false : "loud skip: no Chrome binary — the purity leg re-drives a live sealed row through tools/replay.mjs",
}, async () => {
  const { vite, browser, cdp, s, waitPage } = await bootRoom();
  const tempDirs: string[] = [];
  try {
    // NO teleport, NO E-press, NO gesture in this test: the whole session
    // is continuously-awake by posture (the default-posture spawn leg
    // above proved the near radius holds it). The premise is now SAMPLED,
    // not asserted: the 50 ms in-page sampler latches __qaWakeFalse the
    // moment the Cabinet's wake advance flag reads non-TRUE at any sample
    // — the witness that this session qualifies for CAP-18's "no relevant
    // sim slept" clause and the FIRST witness a neutered gate reddens.
    // QA GAP cure (dev-gate witness run): this leg used to re-drive the
    // card's FIRST sealed offer — the 6-tick attract row, ONE sample at
    // tick 0 — which reproduces bit-identically under ANY gate posture
    // (a pulse-throttled gate left it green: the purity claim was vacuous
    // on that row). The offer is now awaited with a SPAN BAR: recorded
    // stateHash samples spanning at least one full IDLE_PULSE_PERIOD_TICKS
    // (the Patron autoplay row — the committed fixture's scale is ~240
    // ticks with samples every 40 — so any implementation that dilates a
    // continuously-awake instance forks the hashes inside the span). The
    // row this session seals is therefore a continuously-awake run long
    // enough for the bit-exact claim to bite — the CAP-18 clause the
    // claim covers.
    const vidQ = JSON.stringify(VID);
    await cdp.evaluate(
      `(() => { const w = window; w.__qaWakeFalse = false; const iv = setInterval(() => { if (w.arcadeDebug.wake.state().advance[${vidQ}] !== true) w.__qaWakeFalse = true; }, 50); w.__qaWakeStop = () => clearInterval(iv); return true; })()`,
      s,
    );
    await waitPage(
      `(() => { const r = window.arcadeDebug.claimCheck.view(${vidQ}).row; return r != null && r.fault === undefined && r.stateHashes.length >= 2 && r.stateHashes[r.stateHashes.length - 1].tick - r.stateHashes[0].tick >= ${String(IDLE_PULSE_PERIOD_TICKS)}; })()`,
      // Iteration-2 (Story 3.9 CI rework): DERIVED budget — the dwell
      // launch law (ATTRACT_DWELL_TICKS) plus the first Patron autoplay
      // run's measured end tick (PATRON_FIRST_RUN_END_TICKS, re-measured
      // headless in tools/runner-clock.test.ts; this run's seal is the
      // first CLEAN offer the span bar can accept) at the pinned runner-
      // class tick floor (tools/runner-clock.mjs). The old bare 480_000
      // was a hand widening that the measured 2-core rate cannot reach
      // (CI run 47509186744, then 47951715471 — both attempts). The SPAN
      // BAR predicate (>= one IDLE_PULSE_PERIOD_TICKS) is the semantic
      // bar and is byte-untouched.
      SPAN_WAIT_MS,
      "a sealed CLEAN offer whose recorded samples span >= one IDLE_PULSE_PERIOD_TICKS (the Patron autoplay row — the QA GAP-cure span bar: the first 6-tick attract offer carries one sample at tick 0 and re-derives under any gate posture, so it can never carry this claim)",
    );
    await cdp.evaluate(`window.__qaWakeStop()`, s);
    assert.equal(await cdp.evaluate(`window.__qaWakeFalse`, s), false, "the wake advance flag read TRUE at every sampled tick of the session — the run this row records is continuously-awake (the CAP-18 clause this leg's claim stands on; mutation: any posture that suspends a near-awake Cabinet — the pulse-only gate plant — reddens HERE first, and on the dilated hashes below)");
    const row = (await cdp.evaluate(`window.arcadeDebug.claimCheck.view(${vidQ}).row`, s, { awaitPromise: true })) as RunRecording | null;
    assert.ok(row != null, "the offer row read back as null");
    assert.equal(row.fault, undefined, "the purity row is CLEAN (a fault row is replay-live's seat, not this leg's)");
    assert.equal(row.bundleRef, BUNDLE_REF, "the live row carries the CURRENT BUNDLE_REF constant (the witnesses read the imported constant, never a hardcoded ref — AC10(iii) posture at the room tier)");
    assert.ok(
      row.stateHashes.length >= 2 && row.stateHashes[row.stateHashes.length - 1]!.tick - row.stateHashes[0]!.tick >= IDLE_PULSE_PERIOD_TICKS,
      "the node-side re-check of the span bar: the row the CLI re-drives spans a full shared-pulse period (any gate that dilates a continuously-awake instance forks recorded-vs-replayed hashes inside it)",
    );
    const dir = mkdtempSync(path.join(os.tmpdir(), "wake-room-qa-purity-"));
    tempDirs.push(dir);
    const file = path.join(dir, "awake-live-row.rec.json");
    writeFileSync(file, JSON.stringify(row, null, 1), "utf8");
    const cli = spawnSync(process.execPath, [CLI, file], { cwd: REPO, encoding: "utf8", timeout: 120_000 });
    assert.equal(cli.status, 0, `the SHIPPED CLI must exit 0 on a continuously-awake live row; stdout ${cli.stdout} stderr ${cli.stderr}`);
    assert.match(
      cli.stdout,
      /^replay: moon-patrol reproduced — \d+ recorded hashes matched, (final|budget) end at tick \d+$/m,
      "the reproduced line, parsed from the SPAWNED process's own stdout (3.13's anti-bypass idiom): every recorded hash matched AT ITS TICK — the gate never suspended this run, so the 3.12 currency is byte-green THROUGH the wake story (CAP-18 scope executed)",
    );
  } finally {
    for (const d of tempDirs) rmSync(d, { recursive: true, force: true });
    await browser.close().catch(() => undefined);
    await vite.close();
  }
});

// ---- the reap law, witnessed cheaply and deterministically (3.17 rework) --
// The law: a suite's verdict must not depend on its spawned children's exit —
// `node --test` exits within seconds of its final TAP line. The leak class:
// a boot helper opens handles (vite's listen socket, the chrome child) and a
// throw between the handle open and the caller's try/finally strands them;
// the live handle holds the runner's event loop open after the verdict (the
// pre-fix measurement: a launch throw past the vite open kept the runner
// alive >150 s past its printed verdict — hit the 180 s cap of the witness
// run, exit never). This leg forces bootRoom's post-vite failure path
// through its witness seam (no Chrome anywhere) and asserts the rejection
// leaves the handle baseline EXACTLY where it started — the cheap falsifier
// of the close-before-rethrow fix.
test("boot-reap law (no-Chrome, deterministic seam): bootRoom's forced post-vite failure REJECTS and leaves NO live handle behind — the process.getActiveResourcesInfo() census of the three leak-class kinds returns to its pre-call baseline after the rejection settles, exactly the condition that lets `node --test` exit within seconds of its final TAP line (wedge postmortem law; the boot file's THREE live-room legs ride this same bootRoom, so their red boots must report and die, never hold the runner) (mutation: drop the close-before-rethrow from bootRoom's catch and the 'TCPServerWrap' arm below reddens — the leaked listen socket keeps the runner alive after the verdict; the catch's browser-close arm cannot be witnessed without a launched browser — the seam throws before launch, honestly noted)", { timeout: 120_000 }, async () => {
  process.env.WAKE_ROOM_QA_BOOT_FAIL_AFTER_VITE = "1";
  // The REAL kind names, measured on this box: a LISTENING TCP handle
  // reports "TCPServerWrap" (getActiveResourcesInfo has no "Server" kind —
  // filtering on that would be vacuously green), a connected one "Socket",
  // a child process "ChildProcess" — exactly the vite-listen / chrome-child
  // classes this boot opens.
  const leakKinds = ["TCPServerWrap", "Socket", "ChildProcess"] as const;
  const count = (kind: string): number => process.getActiveResourcesInfo().filter((r) => r === kind).length;
  const before = leakKinds.map((k) => [k, count(k)] as const);
  try {
    await assert.rejects(bootRoom(), /forced post-vite boot failure/u, "the seam's boot REJECTS (a forced failure that hangs would wedge this leg itself — the old shape of the CI stall, leg-sized)");
  } finally {
    delete process.env.WAKE_ROOM_QA_BOOT_FAIL_AFTER_VITE;
  }
  // Poll back to the baseline within a deadline, THEN assert. Measured on
  // this box: vite.close() RESOLVES before its libuv handles are fully
  // released (a CloseReq is still in flight right after the await; every
  // handle is free by ~800 ms) — a fixed short sleep would red a correct
  // close as a fake leak. A never-closed handle never frees, so the poll
  // still reddens the real leak; the 5000 ms node-side bound is far under
  // RESPONSE_TIMEOUT_MS and far over the measured release time.
  const settleBy = Date.now() + 5_000;
  for (;;) {
    if (leakKinds.every((k) => count(k) === before.find(([kind]) => kind === k)![1]) || Date.now() > settleBy) break;
    await sleep(100);
  }
  for (const [kind, baseline] of before) {
    assert.equal(count(kind), baseline, `no surviving '${kind}' handle behind the rejection (baseline ${String(baseline)}) — bootRoom closed every handle it opened before rethrowing (mutation: remove the catch's vite close and the 'TCPServerWrap' arm reddens: the leaked listen socket holds the runner event loop open after the verdict, the measured >150 s wedge)`);
  }
});
