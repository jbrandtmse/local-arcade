#!/usr/bin/env node
// Story 3.7 (FR-17, AD-8 L2, AD-18, AD-20 target): the L2 ROOM AUDIT — the
// executed tier over the real BUILT room. Zero new dependencies: a
// hand-written CDP client (tools/browser/cdp.mjs) over Node's global
// WebSocket drives a headless Chrome/Edge (tools/browser/chrome.mjs)
// against dist/ served on an EPHEMERAL loopback port (the fixed dev ports
// 4639/4641 and the owner's :5174 are never bound, never touched). The page
// is driven only through window.arcadeDebug (the shipped QA surface,
// AD-24) plus CDP TRUSTED input (keyboard, mouse, clicks) — no mocked room,
// no census of one hand-picked cabinet: the per-placement legs run once per
// row of generated/game-placements.ts (DW-56/57).
// Gate grammar (every ci/ gate): usage error exit 2 (a flag without its
// value, an unknown --browser, a missing dist/index.html NAMING the build
// step, a missing browser binary naming EVERY probed path — never a silent
// skip); a red leg exit 1 (the citation names exactly what was measured:
// both stateHashes, the fps + the floor, the waypoint + stuck position,
// the surface + rate); green exit 0. Citation form: `l2-audit: <leg>:
// <cite>`. Anti-vacuous-green (the l1-gate posture): the expected-leg
// census is declared up front and the run REDS when executed != expected —
// a leg that silently stopped running is itself the failure. Every measured
// number names its environment (l1-budgets precedent): Browser.getVersion
// product + the headless posture + Node.
// Hermetic runtime: own static server, own browsers with scratch user-data
// dirs, torn down in finally whatever happened between. External
// navigations are OBSERVED VIA CDP FETCH INTERCEPTION AND ABORTED — the
// harness never fetches them (the sealed bundle's only outbound call stays
// the kernel's /api/report POST, AD-16). Never shipped bundle code (AD-18);
// the scheduled workflow mirrors ci.yml and carries zero gate logic (AD-20).
//
// Mutation witnesses the spec pre-names are applied by the LEAD, not here.

import { existsSync, readFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { BROWSER_KINDS, discoverBrowser, launch, probedPathsMessage } from "./browser/chrome.mjs";
import { CdpClient } from "./browser/cdp.mjs";
import { spawnGate } from "./spawn-retry.ts";
import {
  AIM_MULTIPLIER_REFERENCE,
  CABINET_LIGHT_REACH,
  FLASH_RATE_CEILING_PER_SEC,
  FLICK_YAW_BUDGET_RAD,
  FLICK_YAW_MIN_RAD,
  FRAMERATE_FLOOR_FPS,
  MOUSE_SENSITIVITY,
  PATRON_ARRIVAL_ODDS_DENOM,
  PATRON_REACTION_WINDOW_TICKS,
} from "../core/tuning.ts";
import { PRESET_SEED_REDUCED } from "../core/settings.ts";
import { CANVAS_LABEL, ISSUES_URL } from "../core/site-page.ts";
import { CARD_BODY_CAP_M, CARD_CONTROLS_HEADING, CARD_EM_WIDTH, CARD_HEADING_CAP_M, CARD_LEADING_MIN_RATIO, CARD_SHEET_HEIGHT_M, CARD_SHEET_WIDTH_M, CARD_MARGIN_M, modelWrapRows } from "../core/room/cards.ts";
import { CARD_BODY_STACK, CARD_NARROW_STACK } from "../core/room/surfaces.ts";
import { collisionVolumes, ENTRY_SPAWN } from "../core/room/collision-volumes.ts";
import { placementGeometry } from "../core/room/cabinets.ts";
import { SPILL_REACH_M } from "../core/room/atmosphere.ts";
import { AISLE_MIN_CLEARANCE } from "../core/room/layout.ts";
import { ATTRACT_DWELL_TICKS, WAIT_LEAVE_DWELL_TICKS } from "../core/patrons/scheduler.ts";
import { BANTER_SIGN_CAP_HEIGHT_M, banterSignSurfaces } from "../core/room/banter-signs.ts";
import { HANDOFF_TEXTS } from "../core/room/handoff-scripts.ts";
import { PATRON_FIRST_RUN_END_TICKS, runnerAllowanceMs } from "./runner-clock.mjs";
import { ENTRY_TIMEOUT_MS } from "../core/entry.ts";
import { gamePlacements } from "../generated/game-placements.ts";
import { gameRegistry } from "../generated/game-registry.ts";
import { gameCardContent } from "../generated/game-card-content.ts";

// --- in-page long-poll allowances (Story 3.9 CI rework iteration 2) --------
// The awaited in-page poll idiom must never carry a bare wall literal: the
// tools/browser/cdp.test.ts ceiling walk now REJECTS the class (a bare
// in-page deadline at wake-room-qa:235 died there — and an awaited in-page
// wait can never outlive DW-144's 120 s per-command ceiling in cdp.mjs
// anyway, so any allowance that must ride the runner-class tick floor
// belongs node-side). These four stay IN-PAGE because each is a short
// healthy-slowness bound on the audit posture whose budgets are
// byte-unchanged from the iteration-1 audit (witnessed 27-leg GREEN in
// this tree's full local run) — their runner-class witness is the
// SCHEDULED room-regression run, which executes this audit as its own
// step after npm test (room-regression-scheduled.yml); push CI's npm test
// census runs only the quick-subset legs (l2-audit.test.ts and
// l2-audit-qa.test.ts both spawn --quick, never these legs). So they ride
// named constants (values byte-unchanged, manually reviewable) instead of
// bare digits, exactly like the dwell release below already did via
// dwellMs.
const AUDIT_CAUSALITY_WAIT_MS = 60_000; // patron-causality: first registry-impulse dispatch
const AUDIT_OCCUPANCY_WAIT_MS = 60_000; // wait-claim: Patron reaches patron-autoplay
const AUDIT_RUNWAY_WAIT_MS = 60_000; // replay-live: OPEN autoplay row reaches 240 cycles
const AUDIT_LIFT_WAIT_MS = 8_000; // replay-live: the fault chain lifts the Cabinet back to attract

// Story 3.9 smoke rework iteration 3: the framerate leg discards this many
// ms of rAF frames BEFORE its 2000 ms count opens — boot/settle frames (GL
// warm-up, first-paint scheduling) must never sit inside the measured
// window. The measured class (2026-12-08 smoke forensics): two live
// renderers co-running under npm-test load fell to 19.7/21.1 fps against
// the floor of 24, while the same pair on an idle box holds 26.2-26.4 —
// the under-floor class rides the loaded co-run, and a count opened mid
// page-settle; never co-scheduling live-room suites at the tier
// (tools/run-tests.mjs, cap 1) closes the scheduling half, this window
// closes the settle half. The 2000 ms count, the FRAMERATE_FLOOR_FPS pass
// bar and the measured-fps-vs-floor citation GRAMMAR are the leg's stable
// law; the discard window (and the citation's settle wording) is new, and
// the leg itself refuses a discard that did not run (the settleMs guard
// below) so the executed smoke and every audit run witness the discard.
const FRAMERATE_WARMUP_MS = 600;

// Story 3.17: the two new observation legs carry NODE-side poll loops (the
// waitPage idiom), so their budgets ride the runner-class clock
// (tools/runner-clock.mjs) instead of an in-page wall literal — a TICK-
// progress wait may never budget at 60 Hz. The figure-observe budget is the
// arrival law's own cadence: the seeded stream fires one Patron arrival per
// PATRON_ARRIVAL_ODDS_DENOM open launches (core/patrons/scheduler.ts), each
// launch sitting behind ATTRACT_DWELL_TICKS + one run (the pinned first-run
// proxy, PATRON_FIRST_RUN_END_TICKS, is the repo's only measured run-length
// law), plus one run of margin — at RUNNER_CLASS_MIN_TICKS_PER_SEC that is
// a ceiling no healthy box ever approaches (the local wait is a few poll
// cycles) and the slowest witnessed class still sees a full arrival cycle.
// The paint budget needs only the hold's start edge: the NEAR stance lands
// the head line's start on the very next dispatched tick, so one dwell's
// tick cadence + the same as margin is generous by construction.
const FIGURE_OBSERVE_WAIT_MS = runnerAllowanceMs(
  PATRON_ARRIVAL_ODDS_DENOM * (ATTRACT_DWELL_TICKS + PATRON_FIRST_RUN_END_TICKS),
  ATTRACT_DWELL_TICKS + PATRON_FIRST_RUN_END_TICKS,
);
const BANTER_PAINT_WAIT_MS = runnerAllowanceMs(ATTRACT_DWELL_TICKS, ATTRACT_DWELL_TICKS);

// --- args (usage grammar: exit 2; the CHECKS run in main() — importing this
// module from tools/l2-audit.test.ts must never exit or side-effect the
// test process) -----------------------------------------------------------------

const args = process.argv.slice(2);
const USAGE = "usage: node tools/l2-audit.mjs [--root <dir>] [--browser chrome|edge] [--quick]";
function flagValue(flag) {
  const i = args.indexOf(flag);
  if (i < 0) return undefined;
  if (args[i + 1] === undefined || args[i + 1].startsWith("--")) {
    console.error(`l2-audit: ${flag} requires a value — ${USAGE}`);
    process.exit(2);
  }
  return args[i + 1];
}

// --- pure helpers (pinned at the tools/l2-audit.test.ts tier) ---------------

/** Parse "rgb(r, g, b)" / "rgba(r, g, b, a)" into an [r,g,b] triple. */
export function parseRgb(css) {
  const m = /rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/.exec(String(css));
  if (m == null) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

/** WCAG relative-luminance contrast ratio (the site-contrast leg's law —
 * computed from computed styles, never eyeballed). */
export function contrastRatio(a, b) {
  const lum = (rgb) => {
    const lin = rgb.map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  };
  const l1 = lum(a);
  const l2 = lum(b);
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

/** Flash counting (the flashes-rate law): a flash is a DISCRETE on/off flip
 * in a boolean sample series, rate = flips / span-seconds. A continuous
 * pulse swell never crosses the lit threshold twice within one swell, so
 * the shipped law measures 0 flips/s by construction — only genuine
 * strobing can cross the ceiling. */
export function flipsPerSecond(flags, spanS) {
  let flips = 0;
  for (let i = 1; i < flags.length; i++) if (flags[i] !== flags[i - 1]) flips++;
  return spanS > 0 ? flips / spanS : 0;
}

// --- static server over dist/ (EPHEMERAL loopback port) ---------------------

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".map": "application/json",
};
function serveDist(dir) {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, "http://localhost").pathname.replace(/^\/+/, ""));
    const file = path.resolve(dir, rel === "" ? "index.html" : rel);
    if (!file.startsWith(dir + path.sep) || !existsSync(file)) {
      res.writeHead(404).end("not found");
      return;
    }
    res.setHeader("content-type", MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream");
    res.end(readFileSync(file));
  });
  return new Promise((resolve) =>
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port })),
  );
}

// --- library vs main: the helper tier (tools/l2-audit.test.ts) imports this
// module; the audit body below runs ONLY as the CLI. --------------------------

const isMain =
  process.argv[1] != null && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

async function main() {
  const root = path.resolve(flagValue("--root") ?? process.cwd());
  const browserKind = flagValue("--browser") ?? "chrome";
  const quick = args.includes("--quick"); // the executed-smoke subset (the test tier)
  for (const a of args) {
    if (a.startsWith("--") && a !== "--quick" && a !== "--root" && a !== "--browser") {
      console.error(`l2-audit: unknown flag ${a} — ${USAGE}`);
      process.exit(2);
    }
  }
  if (!BROWSER_KINDS.includes(browserKind)) {
    console.error(`l2-audit: --browser must be one of ${BROWSER_KINDS.join(", ")} (got "${browserKind}") — ${USAGE}; AD-17 enforces BOTH targets`);
    process.exit(2);
  }
  const distDir = path.resolve(root, "dist");
  if (!existsSync(path.join(distDir, "index.html"))) {
    console.error(`l2-audit: no dist/index.html under ${root} — the L2 audit audits the BUILT bundle: run npm run build first`);
    process.exit(2);
  }
  const browserPath = discoverBrowser(browserKind);
  if (browserPath == null) {
    console.error(`l2-audit: ${probedPathsMessage([browserKind])} — never a silent skip (install the browser or set ARCADE_CHROME / ARCADE_EDGE)`);
    process.exit(2);
  }

// --- leg census (anti-vacuous-green) -----------------------------------------

const N = gamePlacements.length;
const FIXED_LEGS = [
  "boot",
  "site-contrast",
  "ax-canvas-label",
  "issues-intercept",
  "settings-rendered",
  "focus-landing",
  "settings-mid-lock",
  "renderer-posture",
  "framerate",
  "screenshot-proxy",
  "patron-causality",
  "wait-claim",
  "flick-budget",
  "aisle-walker",
  "flashes-rate",
  "visual-order",
  "light-reach-attribution",
  "card-font",
  "character-lint",
  "webgl-less",
  "reduced-motion-boot",
  "liveness-audit",
  "patron-figures",
  "banter-signs",
  "replay-live",
];
const QUICK_LEGS = ["boot", "renderer-posture", "framerate", "screenshot-proxy", "ax-canvas-label"];
const perPlacement = (prefix) => gamePlacements.map((p) => `${prefix}:${prefix === "dead-machine" ? p.volumeId : p.slotId}`);
const EXPECTED_LEGS = quick ? QUICK_LEGS : [...FIXED_LEGS, ...perPlacement("dead-machine"), ...perPlacement("aisle-approach")];

const executed = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class AuditRed extends Error {
  constructor(leg, message) {
    super(message);
    this.leg = leg;
  }
}

const doorFront = collisionVolumes.find((v) => v.id === "door-front");
const streetVolume = collisionVolumes.find((v) => v.id === "street-floor");
if (doorFront == null || streetVolume == null) {
  // Red grammar (citation line + exit 1), never a bare stack: an
  // authored-data regression is a room verdict, and the ledger-append
  // relayer reads the citation verbatim.
  console.error("l2-audit: harness: authored door-front / street-floor volumes missing — the exit-crossing predicate must be DERIVED from the volume list, never retyped — L2 red");
  process.exit(1);
}
const streetEdgeZ = streetVolume.min.z;

const run = await serveDist(distDir);
// Story 3.14 (ruling 5): the L2 audit runs the whole suite over the AUDIT
// posture — ?audit=1 forces every Cabinet awake, so every pre-3.14 leg keeps
// the all-advance room it was witnessed against (the latch never sleeps a
// game under audit) while the liveness-audit leg reads the wake core's own
// state() read-back. serveDist strips the query (pathname only); the
// webgl-less / reduced-motion second-instance navs carry the same suffix —
// harmless, that page never boots the room.
const base = `http://127.0.0.1:${String(run.port)}/?audit=1`;
const sessions = [];
let env = `${browserKind} (${browserPath})`;
let red = null;

function cite(leg, text) {
  executed.push(leg);
  console.log(`l2-audit: ${leg}: ${text}`);
}

try {
  const active = new Set(EXPECTED_LEGS);
  let framesDiffer = false; // the dead-machine fault-marker fallback (AD-26)

  async function leg(name, fn) {
    if (!active.has(name)) return;
    try {
      const text = await fn();
      cite(name, text);
    } catch (err) {
      if (err instanceof AuditRed) throw err;
      throw new AuditRed(name, `harness error in leg: ${String(err?.stack ?? err)}`);
    }
  }

  async function openBrowser(extraArgs = []) {
    // A named window size, never the default: headless-new's default viewport
    // (measured 764x485 on this box) puts page content below the fold and
    // fixed-coordinate trusted clicks (the canvas at 640,360) off-target.
    const b = await launch(browserKind, { args: ["--window-size=1280,900", ...extraArgs] });
    sessions.push(b);
    const cdp = await CdpClient.connect(b.wsUrl);
    return { cdp };
  }

  const { cdp } = await openBrowser();
  const version = await cdp.send("Browser.getVersion");
  env = `${version.product} (headless) via ${browserKind} at ${browserPath}; node ${process.version}`;

  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const s = await cdp.attachTo(targetId);
  await cdp.pageEnable(s);
  await cdp.runtimeEnable(s);

  const pageErrors = [];
  cdp.on("Runtime.exceptionThrown", (p) => {
    if (p.sessionId === s) pageErrors.push(String(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  });

  // Patron causality patch installed PRE-boot (addScriptToEvaluateOnNewDocument
  // lands it before the page's module scripts): wrap scheduler.dispatch +
  // presenter.react ON THE SAME OBJECTS the shipped consumers hold (the
  // scheduler calls opts.presenter.react through the object, main.ts calls
  // scheduler.dispatch through the object — property writes on the shared
  // object are seen by both). Every dispatch carrying a registry-impulse
  // event is recorded together with the reactions that fired INSIDE the same
  // dispatch call — the measurement window IS PATRON_REACTION_WINDOW_TICKS
  // (one tick = one dispatch), asserted, not assumed.
  const impulsesByGame = {};
  for (const entry of gameRegistry) {
    if (entry.impulses != null) impulsesByGame[entry.id] = entry.impulses;
  }
  await cdp.send(
    "Page.addScriptToEvaluateOnNewDocument",
    {
      source: `(() => {
      window.__l2 = { dispatches: [], active: null };
      const start = () => {
        const d = window.arcadeDebug;
        if (d == null) { setTimeout(start, 50); return; }
        const origDispatch = d.scheduler.dispatch.bind(d.scheduler);
        const origReact = d.presenter.react.bind(d.presenter);
        const impulses = ${JSON.stringify(impulsesByGame)};
        d.scheduler.dispatch = (records, tick) => {
          const expected = (records || [])
            .map((r) => (impulses[r.gameId] || {})[r.event && r.event.type])
            .filter((k) => k != null);
          window.__l2.active = [];
          const r = origDispatch(records, tick);
          const got = window.__l2.active;
          window.__l2.active = null;
          if (expected.length > 0) window.__l2.dispatches.push({ tick, expected, got });
          return r;
        };
        d.presenter.react = (kind, tick) => {
          if (window.__l2.active != null) window.__l2.active.push(kind);
          return origReact(kind, tick);
        };
      };
      start();
    })()`,
    },
    s, // the PAGE session — the browser session has no Page domain
  );

  // The issues-link interception: observe + ABORT, scoped to the one URL so
  // the audit can never gate its own subresources.
  const intercepted = [];
  await cdp.fetchEnable([{ urlPattern: ISSUES_URL, requestStage: "Request" }], s);
  cdp.on("Fetch.requestPaused", async (p) => {
    if (p.sessionId !== s) return;
    intercepted.push(p.request.url);
    await cdp.fetchFailRequest(p.requestId, "Aborted", s).catch(() => undefined);
  });

  const evalIn = (expr, opts) => cdp.evaluate(expr, s, opts);
  async function waitPage(expr, timeoutMs, what) {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const v = await evalIn(expr);
      if (v === true) return;
      if (Date.now() > deadline) throw new AuditRed("boot", `${what} not reached within ${String(timeoutMs)} ms`);
      await sleep(200);
    }
  }
  async function trustedClick(x, y) {
    await cdp.mouse("mouseMoved", x, y, s);
    await cdp.mouse("mousePressed", x, y, s);
    await cdp.mouse("mouseReleased", x, y, s);
  }
  // The click target is scrolled into view BEFORE its rect is measured:
  // the site page can run below the fold of the headless viewport (measured
  // 764x485 with the default window), and a trusted click at a below-fold
  // coordinate lands on nothing — elementFromPoint there is null. Scrolling
  // is page-side layout, not input; the click itself stays browser-trusted.
  async function rectCenter(selector, expr) {
    return evalIn(
      `(() => { const el = ${expr ?? `document.querySelector(${JSON.stringify(selector)})`}; if (el == null) return null; el.scrollIntoView({ block: "center", inline: "center" }); const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`,
    );
  }

  // ---- boot ----
  await leg("boot", async () => {
    const loaded = cdp.waitFor("Page.loadEventFired", 15000, s);
    await cdp.pageNavigate(base, s);
    await loaded;
    await waitPage("window.arcadeDebug != null", 20000, "window.arcadeDebug (a missing surface means the boot THREW — the site-page failure path is DW-12/15 evidence, not an audit crash)");
    // DW-144-class re-anchor (Story 3.9 CI rework): the control-wait budget
    // is the ENTRY LAW's own ceiling (core/entry.ts ENTRY_TIMEOUT_MS =
    // 90_000 wall / ENTRY_TIMEOUT_TICKS = 5400 ticks), never a hand-picked
    // census-1 constant — a boot leg's wall allowance may never be tighter
    // than the entry law it witnesses, and the census-2 room booted past
    // 30–46 s on the 2-core runner (CI run 47872792173). Pinned at
    // tools/l2-audit.test.ts against this exact source.
    await waitPage("window.arcadeDebug.entry.phase() === 'control'", ENTRY_TIMEOUT_MS, 'entry.phase() === "control" (the entry beat completes unattended)');
    if (pageErrors.length > 0) throw new AuditRed("boot", `the shipped page threw at boot: ${pageErrors[0]}`);
    return `dist/ booted over ${base} on ${env}; entry reached phase "control" unattended (site page open over the live room)`;
  });

  // ---- site-contrast ----
  await leg("site-contrast", async () => {
    const c = await evalIn(`(() => {
      const entry = document.querySelector('[data-entry="enter"]');
      const h1 = document.querySelector("h1");
      if (entry == null || h1 == null) return null;
      const bgChain = (el) => { let e = el; while (e != null) { const b = getComputedStyle(e).backgroundColor; if (b !== "rgba(0, 0, 0, 0)" && b !== "transparent") return b; e = e.parentElement; } return "rgb(255, 255, 255)"; };
      return { eFg: getComputedStyle(entry).color, eBg: bgChain(entry), hFg: getComputedStyle(h1).color, hBg: bgChain(h1) };
    })()`);
    if (c == null) throw new AuditRed("site-contrast", "no [data-entry=enter] control or h1 on the site page — nothing to contrast");
    const fgE = parseRgb(c.eFg);
    const bgE = parseRgb(c.eBg);
    const fgH = parseRgb(c.hFg);
    const bgH = parseRgb(c.hBg);
    if (fgE == null || bgE == null || fgH == null || bgH == null) {
      throw new AuditRed("site-contrast", `computed colours unparseable: entry ${c.eFg} on ${c.eBg}, h1 ${c.hFg} on ${c.hBg}`);
    }
    const eRatio = contrastRatio(fgE, bgE);
    const hRatio = contrastRatio(fgH, bgH);
    if (eRatio < 4.5 || hRatio < 4.5) {
      throw new AuditRed("site-contrast", `computed WCAG ratios entry=${eRatio.toFixed(2)} h1=${hRatio.toFixed(2)} — the AA body-text floor is 4.5; measured on the rendered site page`);
    }
    return `computed WCAG ratios entry=${eRatio.toFixed(2)}, h1=${hRatio.toFixed(2)} (>= 4.5) against their own computed colours on ${env}`;
  });

  // ---- ax-canvas-label ----
  const axNode = async () => {
    const tree = await cdp.fullAxTree(s);
    return tree.nodes.find((n) => n.name?.value === CANVAS_LABEL) ?? null;
  };
  await leg("ax-canvas-label", async () => {
    await cdp.send("Accessibility.enable", {}, s);
    const node = await axNode();
    if (node == null) throw new AuditRed("ax-canvas-label", `the Accessibility.getFullAXTree carries NO node named "${CANVAS_LABEL}" — the revealed room is invisible to assistive tech`);
    return `AX tree carries "${node.name.value}" at role ${String(node.role?.value)} (recorded from the LIVE tree, not the attribute string)`;
  });

  // ---- issues-intercept ----
  await leg("issues-intercept", async () => {
    const rect = await rectCenter(`a[href="${ISSUES_URL}"]`);
    if (rect == null) throw new AuditRed("issues-intercept", `no anchor[href="${ISSUES_URL}"] on the site page — the issues seam is gone`);
    await trustedClick(rect.x, rect.y);
    // Poll for the interception rather than one fixed sleep: the request
    // reaches the Request stage fast, but a headless click->navigation hop
    // gets no budget to race the audit's clock.
    const deadline = Date.now() + 3000;
    while (!intercepted.includes(ISSUES_URL) && Date.now() < deadline) await sleep(100);
    if (!intercepted.includes(ISSUES_URL)) {
      throw new AuditRed("issues-intercept", `the trusted click produced no observed request for ${ISSUES_URL} (observed: ${JSON.stringify(intercepted)})`);
    }
    return `trusted click navigated to ${ISSUES_URL}; OBSERVED via CDP Fetch interception and ABORTED (Fetch.failRequest Aborted) — the harness never fetched it (sealed-bundle posture)`;
  });

  // ---- settings-rendered ----
  await leg("settings-rendered", async () => {
    const skip = await rectCenter('a[href="#settings"]');
    if (skip == null) throw new AuditRed("settings-rendered", "no skip link on the site page");
    await trustedClick(skip.x, skip.y);
    const st = await evalIn(`(() => {
      const kids = Array.from(document.body.children);
      const panel = document.querySelector('[data-panel="settings"]');
      const ctl = panel == null ? null : panel.querySelector("input, button, select");
      if (ctl != null) ctl.focus();
      const cs = ctl == null ? null : getComputedStyle(ctl);
      return {
        panelIdx: kids.findIndex((k) => k.getAttribute("data-panel") === "settings"),
        vignIdx: kids.findIndex((k) => k.getAttribute("data-overlay") === "vignette"),
        pageOpen: window.arcadeDebug.sitePage.state() === "open",
        ring: cs == null ? "" : cs.outlineStyle !== "none" ? cs.outlineWidth + " " + cs.outlineStyle : cs.boxShadow,
        focused: ctl != null && document.activeElement === ctl,
        backText: panel == null ? false : Array.from(panel.querySelectorAll("button")).some((b) => b.textContent.trim() === "Back to the arcade"),
      };
    })()`);
    if (st.panelIdx < 0) throw new AuditRed("settings-rendered", "the skip link opened NO [data-panel=settings] panel");
    if (!(st.panelIdx > st.vignIdx)) throw new AuditRed("settings-rendered", `panel at body child ${String(st.panelIdx)} does not sit AFTER the vignette (${String(st.vignIdx)}) — the no-zIndex DOM-order law broke in the real DOM`);
    if (!st.pageOpen) throw new AuditRed("settings-rendered", "the site page closed behind the panel (skip row: the page stays open)");
    if (!st.focused || st.ring === "" || st.ring === "none") throw new AuditRed("settings-rendered", `no rendered focus ring on the focused control (outline/box-shadow="${String(st.ring)}")`);
    if (!st.backText) throw new AuditRed("settings-rendered", 'the rendered panel carries no "Back to the arcade" button');
    const back = await rectCenter(null, `Array.from(document.querySelectorAll('[data-panel="settings"] button')).find((b) => b.textContent.trim() === "Back to the arcade")`);
    await trustedClick(back.x, back.y);
    await sleep(150);
    if (!(await evalIn("document.querySelector('[data-panel=\"settings\"]') == null"))) {
      throw new AuditRed("settings-rendered", "the Back button's trusted click did not close the panel");
    }
    return `skip link opened the real panel ABOVE the vignette by DOM order (child ${String(st.panelIdx)} > ${String(st.vignIdx)}), focus ring renders (${String(st.ring)}), Back trusted-click closes; page stayed open`;
  });

  // ---- focus-landing ----
  await leg("focus-landing", async () => {
    await evalIn("document.activeElement?.blur?.()");
    let tabs = 0;
    for (;;) {
      const on = await evalIn('document.activeElement?.getAttribute?.("data-entry") === "enter"');
      if (on) break;
      if (tabs >= 8) throw new AuditRed("focus-landing", "8 trusted Tabs never landed on the entry control — it is not keyboard-reachable");
      await cdp.keyTap("Tab", "Tab", 9, s);
      tabs++;
    }
    await cdp.keyTap("Enter", "Enter", 13, s);
    await sleep(150);
    const landing = await evalIn(`(() => { const a = document.activeElement; return { tag: a == null ? "none" : a.tagName, label: a == null ? "" : String(a.getAttribute("aria-label")), pageClosed: window.arcadeDebug.sitePage.state() === "closed" }; })()`);
    if (!landing.pageClosed) throw new AuditRed("focus-landing", `trusted Enter on the focused entry control (${String(tabs + 1)} Tab(s)) did not close the site page`);
    if (landing.tag !== "CANVAS") throw new AuditRed("focus-landing", `after dismissal focus is on <${landing.tag}> — DW-65 requires the canvas (tabindex=-1 + programmatic focus), never body/entry`);
    if (landing.label !== CANVAS_LABEL) throw new AuditRed("focus-landing", `the focused canvas announces aria-label "${landing.label}", not "${CANVAS_LABEL}"`);
    if ((await axNode()) == null) throw new AuditRed("focus-landing", "after dismissal the AX tree lost the canvas-label node");
    return `keyboard path executed: ${String(tabs + 1)} trusted Tab(s) reached entry, trusted Enter dismissed the page and focus landed on the CANVAS (aria-label "${CANVAS_LABEL}" still announced in the AX tree)`;
  });

  // ---- settings-mid-lock (I/O row: settings opens mid pointer-lock) ----
  await leg("settings-mid-lock", async () => {
    await evalIn('window.arcadeDebug.settings.commit({ lookSource: "mouse" })');
    await evalIn(`(() => {
      window.__lock = { events: 0 };
      document.addEventListener("pointerlockchange", () => { window.__lock.events++; });
      return true;
    })()`);
    await trustedClick(640, 360); // the shipped silent (re)arm: canvas click -> requestPointerLock
    const deadline = Date.now() + 4000;
    let locked = false;
    while (Date.now() < deadline) {
      locked = await evalIn("document.pointerLockElement != null");
      if (locked) break;
      await sleep(150);
    }
    if (!locked) throw new AuditRed("settings-mid-lock", "a trusted canvas click under the mouse look source never produced document.pointerLockElement — the shipped silent (re)arm did not fire in the real browser");
    // Walk out through the door: the exit law opens the exit view (the
    // settings panel) on the crossing, and openExitView releases the lock
    // SILENTLY (main.ts:706) — the pointerlockchange count is the row's
    // witness that the release path ran (no prompt, no message).
    await evalIn(`window.arcadeDebug.player.teleport({ x: 0, z: ${String(streetEdgeZ + 0.4)}, yaw: 0, pitch: 0 })`);
    await sleep(400);
    const mid = await evalIn(`(() => {
      const panel = document.querySelector('[data-panel="settings"]');
      const r = panel == null ? null : panel.getBoundingClientRect();
      return { events: window.__lock.events, panel: r != null, w: r == null ? 0 : Math.round(r.width), h: r == null ? 0 : Math.round(r.height), lockedNow: document.pointerLockElement != null };
    })()`);
    if (!mid.panel) throw new AuditRed("settings-mid-lock", "walking out across the door plane opened NO settings panel (exit law broken in the built room)");
    if (mid.events < 1) throw new AuditRed("settings-mid-lock", "the panel opened mid-lock with ZERO pointerlockchange events observed — the silent release law never ran");
    if (mid.lockedNow) throw new AuditRed("settings-mid-lock", `the panel is open but pointer lock is HELD (events=${String(mid.events)}) — the cursor stays hidden and the panel strands (AC7's release law)`);
    if (mid.w < 50 || mid.h < 50) throw new AuditRed("settings-mid-lock", `the open panel computes to ${String(mid.w)}x${String(mid.h)} px — not the authored panel`);
    await evalIn(`window.arcadeDebug.player.teleport({ x: 0, z: ${String(doorFront.min.z - 1.2)}, yaw: 0, pitch: 0 })`);
    await sleep(400);
    if (!(await evalIn("document.querySelector('[data-panel=\"settings\"]') == null"))) {
      throw new AuditRed("settings-mid-lock", "walking back in through the door did not close the crossing-opened panel (the close-side law)");
    }
    return `trusted canvas click LOCKED the pointer; walking out opened the settings panel (${String(mid.w)}x${String(mid.h)} px computed) with ${String(mid.events)} pointerlockchange event(s) and the lock SILENTLY released; walking back in closed it`;
  });

  // ---- renderer-posture ----
  await leg("renderer-posture", async () => {
    const p = await evalIn("window.arcadeDebug.renderer");
    if (p.toneMapping !== "ACESFilmic" || p.toneMappingExposure !== 1 || p.outputColorSpace !== "srgb" || !(p.maxAnisotropy >= 1)) {
      throw new AuditRed("renderer-posture", `shipped posture row reads ${JSON.stringify(p)} — expected ACESFilmic / exposure 1 / srgb / maxAnisotropy >= 1 on a real GL context (the boot tier pins the same row off the shim)`);
    }
    return `arcadeDebug.renderer reads ${JSON.stringify(p)} on ${env} — the shipped tone/colour posture, now measured off a real GL context`;
  });

  // ---- framerate ----
  await leg("framerate", async () => {
    const { fps, settleMs } = await evalIn(`new Promise((resolve) => { const warmStart = performance.now(); const warmUntil = performance.now() + ${String(FRAMERATE_WARMUP_MS)}; const settle = () => { if (performance.now() < warmUntil) requestAnimationFrame(settle); else { let n = 0; const t0 = performance.now(); const step = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(step); else resolve({ fps: n / ((performance.now() - t0) / 1000), settleMs: t0 - warmStart }); }; requestAnimationFrame(step); } }; requestAnimationFrame(settle); })`, { awaitPromise: true });
    if (!(settleMs >= FRAMERATE_WARMUP_MS)) {
      throw new AuditRed("framerate", `the discarded settle window measured ${String(Math.round(settleMs))} ms — below FRAMERATE_WARMUP_MS=${String(FRAMERATE_WARMUP_MS)}: the rAF count must not open before the discard has actually elapsed (a gutted discard is a RED leg here, not a silent re-open of the settle-noise class)`);
    }
    if (!(fps >= FRAMERATE_FLOOR_FPS)) {
      throw new AuditRed("framerate", `measured ${fps.toFixed(1)} fps over 2000 ms after a ${String(FRAMERATE_WARMUP_MS)} ms discarded settle window (settled ${String(Math.round(settleMs))} ms) — under the configured floor FRAMERATE_FLOOR_FPS=${String(FRAMERATE_FLOOR_FPS)} (core/tuning.ts)`);
    }
    return `measured ${fps.toFixed(1)} fps (rAF count over 2000 ms after ${String(FRAMERATE_WARMUP_MS)} ms discarded, settled ${String(Math.round(settleMs))} ms) vs floor ${String(FRAMERATE_FLOOR_FPS)} — measured@${env}`;
  });

  // ---- screenshot-proxy ----
  await leg("screenshot-proxy", async () => {
    // The frames must capture the ROOM: in the quick subset the trusted-
    // Enter dismissal (the focus-landing leg) has not run yet, so close the
    // page programmatically first — the room animation, not the static
    // page, is what this leg is allowed to prove.
    const dismissed = await evalIn(`(() => {
      if (window.arcadeDebug.sitePage.state() !== "open") return false;
      document.querySelector('[data-entry="enter"]')?.click();
      return true;
    })()`);
    await sleep(300);
    const shot1 = await cdp.captureScreenshot(s);
    await sleep(350);
    const shot2 = await cdp.captureScreenshot(s);
    framesDiffer = shot1.data !== shot2.data;
    if (!framesDiffer) {
      throw new AuditRed("screenshot-proxy", "two Page.captureScreenshot frames 350 ms apart are BYTE-IDENTICAL — the room is FROZEN on the real page (the framerate leg names fps + floor; this leg names the freeze)");
    }
    return `two screenshots 350 ms apart DIFFER (${String(shot1.data.length)} vs ${String(shot2.data.length)} base64 bytes)${dismissed ? " (the site page was open at the capture and closed programmatically first — the room itself is what moved)" : ""} — the shipped animation reaches the canvas; this witness doubles as the fault-marker fallback for dead-machine legs (AD-26)`;
  });

  // ---- patron-causality ----
  await leg("patron-causality", async () => {
    const got = await evalIn(`new Promise((resolve) => { const deadline = Date.now() + ${String(AUDIT_CAUSALITY_WAIT_MS)}; const poll = () => { if (window.__l2.dispatches.length >= 1) resolve(true); else if (Date.now() > deadline) resolve(false); else setTimeout(poll, 250); }; poll(); })`, { awaitPromise: true });
    const all = await evalIn("window.__l2.dispatches");
    if (!got) {
      throw new AuditRed("patron-causality", `${String(AUDIT_CAUSALITY_WAIT_MS)} ms (AUDIT_CAUSALITY_WAIT_MS) produced NO dispatch carrying a registry-impulse sim event — the Patron never played, or the impulse law stopped firing (placements: ${JSON.stringify(gamePlacements.map((p) => ({ slot: p.slotId, busy: p.busy })))})`);
    }
    const mismatches = all.filter((d) => [...d.expected].sort().join(",") !== [...d.got].sort().join(","));
    if (mismatches.length > 0) {
      const m = mismatches[0];
      throw new AuditRed("patron-causality", `sim events -> presenter reactions not 1:1: ${String(mismatches.length)} of ${String(all.length)} impulse dispatch(es) mismatched; first at tick ${String(m.tick)}: expected [${m.expected.join(", ")}] got [${m.got.join(", ")}]`);
    }
    return `${String(all.length)} dispatch tick(s) carried ${String(all.reduce((a, d) => a + d.expected.length, 0))} registry-impulse event(s) (gameRegistry.impulses); every one reacted via presenter.react WITHIN the same dispatch call — the ${String(PATRON_REACTION_WINDOW_TICKS)}-tick window (core/tuning.ts) holds; the wrappers ride the LIVE scheduler/presenter objects`;
  });

  // ---- wait-claim ----
  await leg("wait-claim", async () => {
    const p0 = gamePlacements[0];
    const g0 = placementGeometry(p0.slotId, p0.cabinetType);
    const near = { x: g0.front.x + g0.facing.x * 0.55, z: g0.front.z + g0.facing.z * 0.55 };
    const yaw = Math.atan2(-(g0.center.x - near.x), -(g0.center.z - near.z));
    // Wait for the Patron to actually occupy the cabinet — a trusted E with
    // nobody playing would SEAT the player (presence beats queue) and no
    // wait queue would form.
    const occupied = await evalIn(`new Promise((resolve) => { const deadline = Date.now() + ${String(AUDIT_OCCUPANCY_WAIT_MS)}; const poll = () => { const c = window.arcadeDebug.scheduler.state().cabinets.find((c) => c.volumeId === ${JSON.stringify(p0.volumeId)}) || {}; if (c.occupancy === "patron-autoplay") resolve(true); else if (Date.now() > deadline) resolve(false); else setTimeout(poll, 250); }; poll(); })`, { awaitPromise: true });
    if (!occupied) throw new AuditRed("wait-claim", `${String(AUDIT_OCCUPANCY_WAIT_MS)} ms (AUDIT_OCCUPANCY_WAIT_MS) with the Patron never at ${p0.volumeId} (occupancy never reached patron-autoplay) — the wait ritual is unobservable`);
    await evalIn(`window.arcadeDebug.player.teleport({ x: ${String(near.x)}, z: ${String(near.z)}, yaw: ${String(yaw)}, pitch: 0 })`);
    await sleep(150);
    // Two trusted presses, measured honestly: the FIRST runs the 1.4 coin-
    // door law (seat.ts:382 — the Patron plays scheduler-side, the door is
    // still closed, so the first E opens the door and returns); the claim
    // forms on the second. And if the door was already open, the second is
    // the STICKY re-affirm (DW-67) and the queue holds at one either way.
    await cdp.keyTap("e", "KeyE", 69, s);
    await sleep(250);
    await cdp.keyTap("e", "KeyE", 69, s); // the wait claim (or its reaffirm)
    await sleep(250);
    const queued = await evalIn(`((window.arcadeDebug.scheduler.state().cabinets.find((c) => c.volumeId === ${JSON.stringify(p0.volumeId)}) || {}).queue || []).length`);
    if (queued < 1) throw new AuditRed("wait-claim", `two trusted E presses at ${p0.volumeId} (Patron playing, TARGET_REACH stance, centered on the shell) left queue length ${String(queued)} — the claim never formed in the real room`);
    await evalIn("window.arcadeDebug.player.teleport({ x: 0, z: 5.0, yaw: 0, pitch: 0 })");
    const dwellMs = (WAIT_LEAVE_DWELL_TICKS / 60) * 1000 + 8000;
    const released = await evalIn(`new Promise((resolve) => { const deadline = Date.now() + ${String(dwellMs)}; const poll = () => { const q = ((window.arcadeDebug.scheduler.state().cabinets.find((c) => c.volumeId === ${JSON.stringify(p0.volumeId)}) || {}).queue || []).length; if (q === 0) resolve(true); else if (Date.now() > deadline) resolve(false); else setTimeout(poll, 250); }; poll(); })`, { awaitPromise: true });
    if (!released) throw new AuditRed("wait-claim", `queue still held after an out-of-reach dwell past WAIT_LEAVE_DWELL_TICKS=${String(WAIT_LEAVE_DWELL_TICKS)} ticks + margin — the claim never released in the built room`);
    return `trusted E at ${p0.volumeId} (Patron playing) formed the wait queue (len ${String(queued)}) after the first press ran the coin-door law; the out-of-reach dwell (${String(WAIT_LEAVE_DWELL_TICKS)} ticks + margin) released it — the DW-67 queue law executed on browser-trusted input; the AT blip pair + canvas announcement ride the L1 manager tier (the canvas label above is the page-level AT surface)`;
  });

  // ---- the walker (trusted W + drag-look through the SHIPPED laws) ----
  const walkTo = async (wp, tolerance = 0.7) => {
    for (let iter = 0; iter < 24; iter++) {
      const pose = await evalIn("(() => { const p = window.arcadeDebug.player.state; return { x: p.x, z: p.z, yaw: p.yaw }; })()");
      const dx = wp.x - pose.x;
      const dz = wp.z - pose.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= tolerance) return { pose, dist };
      const desired = Math.atan2(-dx, -dz);
      let dyaw = desired - pose.yaw;
      while (dyaw > Math.PI) dyaw -= 2 * Math.PI;
      while (dyaw < -Math.PI) dyaw += 2 * Math.PI;
      if (Math.abs(dyaw) > 0.05) {
        // The shipped drag law: yaw -= dx * MOUSE_SENSITIVITY * (sensitivity
        // / AIM_MULTIPLIER_REFERENCE). Invert it for the px delta, bounded
        // to one 600 px drag; the loop re-aims from the LIVE pose every
        // iteration, so a wrong step can't wander.
        const mult = (await evalIn("window.arcadeDebug.settings.rows().sensitivity")) / AIM_MULTIPLIER_REFERENCE;
        const dragPx = Math.max(-600, Math.min(600, Math.round(-dyaw / (MOUSE_SENSITIVITY * mult))));
        await cdp.mouse("mouseMoved", 640, 360, s);
        await cdp.mouse("mousePressed", 640, 360, s);
        await cdp.mouse("mouseMoved", 640 + dragPx, 360, s, { buttons: 1 });
        await cdp.mouse("mouseReleased", 640 + dragPx, 360, s);
      }
      await cdp.keyDown("w", s, { code: "KeyW", keyCode: 87 });
      let best = dist;
      let stall = 0;
      for (let step = 0; step < 24; step++) {
        await sleep(150);
        const now = await evalIn("Math.hypot(" + String(wp.x) + " - window.arcadeDebug.player.state.x, " + String(wp.z) + " - window.arcadeDebug.player.state.z)");
        if (now <= tolerance) {
          // Release W before returning: the shipped input service still
          // holds the key otherwise and the next leg's first keyDown is a
          // no-op repeat with the player already drifting.
          await cdp.keyUp("w", s, { code: "KeyW", keyCode: 87 });
          const p2 = await evalIn("(() => ({ x: window.arcadeDebug.player.state.x, z: window.arcadeDebug.player.state.z }))()");
          return { pose: p2, dist: now };
        }
        if (now < best - 0.05) {
          best = now;
          stall = 0;
        } else {
          stall++;
          if (stall >= 4) break;
        }
      }
      await cdp.keyUp("w", s, { code: "KeyW", keyCode: 87 });
      if (best >= dist - 0.05) {
        // stalled (corner/pillar): strafe right once, re-aim next round.
        await cdp.keyDown("d", s, { code: "KeyD", keyCode: 68 });
        await sleep(350);
        await cdp.keyUp("d", s, { code: "KeyD", keyCode: 68 });
      }
    }
    const pose = await evalIn("(() => ({ x: window.arcadeDebug.player.state.x, z: window.arcadeDebug.player.state.z }))()");
    return { pose, dist: Math.hypot(wp.x - pose.x, wp.z - pose.z) };
  };

  await leg("aisle-walker", async () => {
    await evalIn('window.arcadeDebug.settings.commit({ lookSource: "drag" })'); // drag-look for the walk: no lock churn
    await evalIn(`window.arcadeDebug.player.teleport({ x: ${String(ENTRY_SPAWN.x)}, z: ${String(ENTRY_SPAWN.z)}, yaw: ${String(ENTRY_SPAWN.yaw)}, pitch: 0 })`);
    await sleep(150);
    const r = await walkTo({ x: 0, z: 0 });
    if (r.dist > 0.7) {
      throw new AuditRed("aisle-walker", `walker BLOCKED at waypoint "aisle-mid" (0, 0): stuck at (${r.pose.x.toFixed(2)}, ${r.pose.z.toFixed(2)}), ${r.dist.toFixed(2)} m short, after 24 W-key attempts`);
    }
    return `spawn -> aisle mid (0, 0): trusted W-key + drag-look walk through the SHIPPED player/input services (final ${r.dist.toFixed(2)} m, tol 0.7)`;
  });

  for (const p of gamePlacements) {
    await leg(`aisle-approach:${p.slotId}`, async () => {
      const g = placementGeometry(p.slotId, p.cabinetType);
      const wp = { x: g.front.x + g.facing.x * (AISLE_MIN_CLEARANCE / 2 + 0.2), z: g.front.z + g.facing.z * (AISLE_MIN_CLEARANCE / 2 + 0.2) };
      const r = await walkTo(wp);
      if (r.dist > 0.7) {
        throw new AuditRed(`aisle-approach:${p.slotId}`, `walker BLOCKED approaching slot ${p.slotId}: stuck at (${r.pose.x.toFixed(2)}, ${r.pose.z.toFixed(2)}), ${r.dist.toFixed(2)} m from the approach point`);
      }
      return `approached ${p.slotId} (${p.gameId}, ${p.cabinetType}) to within ${r.dist.toFixed(2)} m of its front plane (AISLE_MIN_CLEARANCE ${String(AISLE_MIN_CLEARANCE)} m posture)`;
    });
  }

  // ---- flick-budget (DW-75's comfort window, measured in the real page) ----
  await leg("flick-budget", async () => {
    // The scripted fast flick: one 1000 px flick delivered as two trusted
    // 500 px drags (each step's turn is far under PI, so the wrapped-yaw
    // unwrap between reads is exact) through the SHIPPED drag-look law —
    // the same plumbing the walker rides, drag mode already committed.
    const before = await evalIn("(() => { const p = window.arcadeDebug.player.state; return { x: p.x, z: p.z, yaw: p.yaw, pitch: p.pitch }; })()");
    let turn = 0;
    let prevYaw = before.yaw;
    for (const endX of [640, 1140]) {
      const startX = endX - 500;
      await cdp.mouse("mouseMoved", startX, 360, s);
      await cdp.mouse("mousePressed", startX, 360, s);
      await cdp.mouse("mouseMoved", endX, 360, s, { buttons: 1 });
      await cdp.mouse("mouseReleased", endX, 360, s);
      await sleep(250);
      const yaw = await evalIn("window.arcadeDebug.player.state.yaw");
      let d = yaw - prevYaw;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      turn += Math.abs(d);
      prevYaw = yaw;
    }
    await evalIn(`window.arcadeDebug.player.teleport({ x: ${String(before.x)}, z: ${String(before.z)}, yaw: ${String(before.yaw)}, pitch: ${String(before.pitch)} })`);
    if (!(turn >= FLICK_YAW_MIN_RAD && turn <= FLICK_YAW_BUDGET_RAD)) {
      throw new AuditRed("flick-budget", `a scripted 1000 px flick turned ${turn.toFixed(3)} rad — outside the settled DW-75 window [FLICK_YAW_MIN_RAD=${FLICK_YAW_MIN_RAD.toFixed(3)}, FLICK_YAW_BUDGET_RAD=${FLICK_YAW_BUDGET_RAD.toFixed(3)}] (core/tuning.ts; MOUSE_SENSITIVITY=${String(MOUSE_SENSITIVITY)} rad/px at the default sensitivity row — mutation witness: revert the row to 0.0025 and this leg reddens at 2.5 rad)`);
    }
    return `scripted 1000 px flick (two trusted 500 px drags through the shipped drag-look law) turned ${turn.toFixed(3)} rad — inside the DW-75 window [${FLICK_YAW_MIN_RAD.toFixed(3)}, ${FLICK_YAW_BUDGET_RAD.toFixed(3)}] (measured@${env}; the felt comfort is the L3 seat)`;
  });

  // ---- dead-machine (per placement; fault markers fall back per AD-26) ----
  for (const p of gamePlacements) {
    await leg(`dead-machine:${p.volumeId}`, async () => {
      const a = await evalIn(`(() => { const i = window.arcadeDebug.instances.get(${JSON.stringify(p.gameId)}); return i == null ? null : i.stateHash(); })()`);
      if (a == null) throw new AuditRed(`dead-machine:${p.volumeId}`, `no live instance for gameId ${p.gameId} in arcadeDebug.instances — the placement's game never attached`);
      const faulted = await evalIn(`window.arcadeDebug.containment.faultedFor(${JSON.stringify(p.gameId)})`);
      await sleep(1000);
      const b = await evalIn(`window.arcadeDebug.instances.get(${JSON.stringify(p.gameId)}).stateHash()`);
      if (faulted) {
        if (!framesDiffer) {
          throw new AuditRed(`dead-machine:${p.volumeId}`, `${p.volumeId} carries a containment fault marker AND the frames are identical — the frame-diff proxy (AD-26) says the room is dead too`);
        }
        return `${p.volumeId} (${p.gameId}) is fault-marked (AD-26): judged by the frame-diff proxy — the screenshot-proxy leg measured frames differing`;
      }
      if (a === b) throw new AuditRed(`dead-machine:${p.volumeId}`, `${p.volumeId} (${p.gameId}) is DEAD: attract stateHash ${String(a)} === ${String(b)} over 1000 ms and no fault marker covers it`);
      return `attract liveness: stateHash ${String(a)} -> ${String(b)} over 1000 ms, fault-free (the Dead Machine predicate against the LIVE guarded instance)`;
    });
  }

  // ---- flashes-rate ----
  await leg("flashes-rate", async () => {
    const sampled = await evalIn(`new Promise((resolve) => {
      const series = [];
      const t0 = performance.now();
      const grab = () => {
        series.push(window.arcadeDebug.atmosphere.map((r) => ({ id: r.volumeId, g: r.glowIntensity })));
        if (performance.now() - t0 < 3000) requestAnimationFrame(grab);
        else resolve({ ms: performance.now() - t0, series });
      };
      requestAnimationFrame(grab);
    })`, { awaitPromise: true });
    const spanS = sampled.ms / 1000;
    const ids = sampled.series[0]?.map((r) => r.id) ?? [];
    let worst = { id: "none", rate: 0 };
    for (const id of ids) {
      const gs = sampled.series.map((snap) => snap.find((r) => r.id === id)?.g ?? 0);
      // The threshold is the ROW'S OWN mid-band (min..max of its sampled
      // glow), NOT a fixed floor: a near-pose row glows 0.175-0.25 and
      // sits permanently above a 0.15 floor, a far row permanently below
      // it — a fixed-floor boolean never flips on either, and a 30 Hz
      // strobe clone measured 0.00 flips past the leg GREEN (the CR
      // witness). A row's own band flips once on and once off per swell;
      // a static row (hi === lo) measures 0 by construction.
      const lo = Math.min(...gs);
      const hi = Math.max(...gs);
      const flags = gs.map((g) => g > (lo + hi) / 2);
      const rate = flipsPerSecond(flags, spanS);
      if (rate > worst.rate) worst = { id, rate };
      if (rate > FLASH_RATE_CEILING_PER_SEC) {
        throw new AuditRed("flashes-rate", `lit surface ${id} flipped ${String(Math.round(rate * spanS))}x in ${spanS.toFixed(1)} s = ${rate.toFixed(2)} on/off flips per second — over FLASH_RATE_CEILING_PER_SEC=${String(FLASH_RATE_CEILING_PER_SEC)} (core/tuning.ts)`);
      }
    }
    return `sampled ${String(ids.length)} glow row(s) over ${spanS.toFixed(1)} s: worst ${worst.id} at ${worst.rate.toFixed(2)} flips/s vs ceiling ${String(FLASH_RATE_CEILING_PER_SEC)}/s (boolean-flip law on each row's own sampled mid-band: one swell = one on + one off; a static row measures 0 by construction)`;
  });

  // ---- visual-order (DW-56: the haze gradient read live) ----
  await leg("visual-order", async () => {
    const rows = await evalIn("window.arcadeDebug.atmosphere.map((r) => ({ id: r.volumeId, d: r.distanceM, h: r.hazeFactor }))");
    const sorted = [...rows].sort((a, b) => a.d - b.d);
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].h > sorted[i - 1].h + 1e-9) {
        throw new AuditRed("visual-order", `haze ordering broken at the live pose: ${sorted[i].id} (d=${sorted[i].d.toFixed(2)} m, haze=${sorted[i].h.toFixed(3)}) hazes MORE than nearer ${sorted[i - 1].id} (d=${sorted[i - 1].d.toFixed(2)} m, haze=${sorted[i - 1].h.toFixed(3)})`);
      }
    }
    return `live rows distance-ordered and monotone: ${sorted.map((r) => `${r.id} d=${r.d.toFixed(2)}m h=${r.h.toFixed(3)}`).join("; ")} — the gradient's NUMBERS (the by-eye order stays the L3 seat)`;
  });

  // ---- light-reach-attribution (DW-58) ----
  await leg("light-reach-attribution", async () => {
    if (CABINET_LIGHT_REACH === SPILL_REACH_M) {
      throw new AuditRed("light-reach-attribution", `CABINET_LIGHT_REACH (${String(CABINET_LIGHT_REACH)} m) and SPILL_REACH_M (${String(SPILL_REACH_M)} m) collapsed to one number — the DW-58 attribution split is gone`);
    }
    const rows = await evalIn("window.arcadeDebug.atmosphere.map((r) => ({ id: r.volumeId, g: r.glowIntensity, h: r.hazeFactor }))");
    const bad = rows.find((r) => r.g > r.h + 1e-6);
    if (bad != null) {
      throw new AuditRed("light-reach-attribution", `live row ${bad.id}: glowIntensity ${bad.g.toFixed(4)} exceeds its hazeFactor ${bad.h.toFixed(4)} x intensity law — halo/spill no longer read as haze-scaled`);
    }
    return `two distinct reach rows on the built page (cabinet halo ${String(CABINET_LIGHT_REACH)} m vs pillar spill ${String(SPILL_REACH_M)} m; config rows core/tuning.ts + core/room/atmosphere.ts) and every live glow row stays under its haze law`;
  });

  // ---- card-font (real-font wrap reconciliation, DW-91) ----
  // The painter (surfaces.ts paintCard) re-wraps with the REAL browser font
  // at runtime; the generator (cards.ts modelWrapRows) counts rows under the
  // CARD_EM_WIDTH em model. The leg runs the PAINTER's wrap law in-page with
  // the shipped stacks (break at single spaces, greedy, the row's own font)
  // and reconciles: no real word overflows the sheet, the real row counts
  // still fit the sheet's usable height, and the model's rows agree within
  // one row per card. DW-91's measured em advances are cited either way —
  // keep 0.55 with the band recorded, or the red names the retune.
  await leg("card-font", async () => {
    const availPx = Math.round(CARD_SHEET_WIDTH_M * 1000) - 2 * Math.round(CARD_MARGIN_M * 1000);
    const headingPx = Math.round(CARD_HEADING_CAP_M * 1000);
    const bodyPx = Math.round(CARD_BODY_CAP_M * 1000);
    const cards = gameCardContent.map((c) => ({ heading: c.heading, rulesLines: c.rulesLines, controlsLines: c.controlsLines, attribution: c.attribution }));
    const measured = await evalIn(`(() => {
      const ctx = document.createElement("canvas").getContext("2d");
      const cards = ${JSON.stringify(cards)};
      const controlsHeading = ${JSON.stringify(CARD_CONTROLS_HEADING)};
      const narrow = ${JSON.stringify(CARD_NARROW_STACK)};
      const bodyStack = ${JSON.stringify(CARD_BODY_STACK)};
      const avail = ${String(availPx)};
      const headingFont = "600 " + ${String(headingPx)} + "px " + narrow;
      const bodyFont = "600 " + ${String(bodyPx)} + "px " + narrow;
      const attributionFont = ${String(bodyPx)} + "px " + bodyStack;
      // The painter's wrap law (surfaces.ts wrapWords): single spaces only.
      const wrap = (text, font) => {
        ctx.font = font;
        let rows = 0;
        let current = "";
        let worstWord = 0;
        for (const wd of text.split(" ").filter((x) => x !== "")) {
          const ww = ctx.measureText(wd).width;
          if (ww > worstWord) worstWord = ww;
          const cand = current === "" ? wd : current + " " + wd;
          if (current === "" || ctx.measureText(cand).width <= avail) current = cand;
          else { rows += 1; current = wd; }
        }
        if (current !== "") rows += 1;
        return { rows, worstWord };
      };
      let hRows = 0;
      let bRows = 0;
      let worstWord = 0;
      let worstWordFont = "";
      let emSum = 0;
      let emChars = 0;
      const perCard = [];
      for (const c of cards) {
        let cardB = 0;
        const rh = wrap(c.heading, headingFont);
        hRows += rh.rows;
        if (rh.worstWord > worstWord) { worstWord = rh.worstWord; worstWordFont = "heading"; }
        for (const src of [...c.rulesLines, controlsHeading, ...c.controlsLines]) {
          const rb = wrap(src, bodyFont);
          bRows += rb.rows;
          cardB += rb.rows;
          if (rb.worstWord > worstWord) { worstWord = rb.worstWord; worstWordFont = "body"; }
        }
        const ra = wrap(c.attribution, attributionFont);
        bRows += ra.rows;
        cardB += ra.rows;
        if (ra.worstWord > worstWord) { worstWord = ra.worstWord; worstWordFont = "attribution"; }
        // DW-91 em advance: mean per-glyph advance in ems over the shipped
        // strings, both stacks at their shipped px.
        ctx.font = headingFont;
        emSum += ctx.measureText(c.heading).width / ${String(headingPx)};
        emChars += c.heading.length;
        for (const src of [...c.rulesLines, controlsHeading, ...c.controlsLines]) {
          ctx.font = bodyFont;
          emSum += ctx.measureText(src).width / ${String(bodyPx)};
          emChars += src.length;
        }
        ctx.font = attributionFont;
        emSum += ctx.measureText(c.attribution).width / ${String(bodyPx)};
        emChars += c.attribution.length;
        perCard.push({ h: rh.rows, b: cardB });
      }
      return { hRows, bRows, perCard, worstWord: Math.round(worstWord), worstWordFont, em: emSum / emChars, avail, fonts: document.fonts == null ? "n/a" : document.fonts.status };
    })()`);
    if (measured.worstWord > measured.avail) {
      throw new AuditRed("card-font", `real-font measurement: a single ${measured.worstWordFont} WORD is ${String(measured.worstWord)}px — wider than the ${String(measured.avail)}px sheet under the shipped stacks (no legal wrap point in the painter's law)`);
    }
    // Sheet-fit AND band reconciliation are PER-CARD laws: every Instruction
    // Card paints its OWN sheet (surfaces.ts paintCard), so each card's real
    // rows must fit one usable sheet and reconcile one model count. Pre-3.9
    // both checks ran on the two totals — invisible at census 1, a false red
    // at census 2 (card 0's model rows compared against the TWO-card measured
    // total). The worst-word and mean-em measurements stay room-wide.
    const usableH = CARD_SHEET_HEIGHT_M - 2 * CARD_MARGIN_M;
    let worstUsed = 0;
    for (const [i, rec] of gameCardContent.entries()) {
      const real = measured.perCard[i];
      const realUsedM = real.h * CARD_LEADING_MIN_RATIO * CARD_HEADING_CAP_M + real.b * CARD_LEADING_MIN_RATIO * CARD_BODY_CAP_M;
      if (realUsedM > usableH) {
        throw new AuditRed("card-font", `card ${String(i)}: the real-font wrap (${String(real.h)} heading + ${String(real.b)} body rows = ${String(realUsedM.toFixed(3))} m) exceeds the ${String(usableH)} m usable sheet — the painter overflows where the em model promised fit`);
      }
      if (realUsedM > worstUsed) worstUsed = realUsedM;
      const mh = modelWrapRows(rec.heading, CARD_HEADING_CAP_M);
      let mb = 0;
      for (const src of [...rec.rulesLines, CARD_CONTROLS_HEADING, ...rec.controlsLines, rec.attribution]) mb += modelWrapRows(src, CARD_BODY_CAP_M);
      if (Math.abs(mb - real.b) > 1 || Math.abs(mh - real.h) > 1) {
        throw new AuditRed("card-font", `card ${String(i)}: the em model wraps ${String(mh)}+${String(mb)} rows, the real fallback fonts wrap ${String(real.h)}+${String(real.b)} — beyond the one-row reconciliation band; CARD_EM_WIDTH=${String(CARD_EM_WIDTH)} wants the measured em (${String(measured.em.toFixed(3))}), retune once and re-run tools/gen-cards.mjs`);
      }
    }
    return `real-font wrap (${measured.fonts} fonts, ${String(measured.perCard.length)} card(s)): ${String(measured.hRows)} heading + ${String(measured.bRows)} body rows total; every card's own wrap fits the ${String(usableH)} m sheet (worst ${String(worstUsed.toFixed(3))} m used), widest real word ${String(measured.worstWord)}px of ${String(measured.avail)}px; model rows reconcile within the one-row band FOR EVERY CARD; measured mean em advance ${String(measured.em.toFixed(3))} vs CARD_EM_WIDTH=${String(CARD_EM_WIDTH)} — model KEPT with the band recorded (DW-91) — on ${env}`;
  });

  // ---- character-lint (spawned: DW-43 stays its own owner) ----
  await leg("character-lint", async () => {
    const cl = spawnGate(path.join(root, "ci", "character-lint.mjs"), ["--root", root]);
    if (cl.status !== 0) throw new AuditRed("character-lint", `spawned ci/character-lint.mjs exited ${String(cl.status)}: ${(cl.stderr || cl.stdout).trim()}`);
    return `spawned ci/character-lint.mjs GREEN over the built room's records: ${cl.stdout.trim().split("\n").pop()}`;
  });

  // ---- webgl-less (second browser instance: the failure block) ----
  await leg("webgl-less", async () => {
    const w = await openBrowser(["--disable-3d-apis"]);
    const wt = await w.cdp.send("Target.createTarget", { url: "about:blank" });
    const ws = await w.cdp.attachTo(wt.targetId);
    await w.cdp.pageEnable(ws);
    await w.cdp.runtimeEnable(ws);
    const wErrors = [];
    w.cdp.on("Runtime.exceptionThrown", (p) => { if (p.sessionId === ws) wErrors.push(String(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text)); });
    w.cdp.on("Runtime.consoleAPICalled", (p) => { if (p.sessionId === ws && p.type === "error") wErrors.push((p.args ?? []).map((a) => a.value ?? a.description ?? "").join(" ")); });
    const wLoad = w.cdp.waitFor("Page.loadEventFired", 15000, ws);
    await w.cdp.pageNavigate(base, ws);
    await wLoad;
    await sleep(500);
    const fb = await w.cdp.evaluate(`(() => ({
      arcadeDebug: window.arcadeDebug != null,
      block: Array.from(document.querySelectorAll("h1,h2,p,div")).some((el) => el.textContent.includes("The arcade didn't open.")),
      line: Array.from(document.querySelectorAll("h1,h2,p,div")).some((el) => el.textContent.includes("Needs a modern desktop browser with 3D support")),
      reload: Array.from(document.querySelectorAll("button,a")).some((el) => el.textContent.trim() === "Reload."),
      canvases: document.querySelectorAll("canvas").length,
    }))()`, ws);
    if (fb.arcadeDebug) throw new AuditRed("webgl-less", "the WebGL-less boot REACHED arcadeDebug — the room booted into a dead canvas instead of the probe denial");
    if (!fb.block || !fb.line || !fb.reload) {
      throw new AuditRed("webgl-less", `the failure block did not render fully (block=${String(fb.block)} line=${String(fb.line)} reload=${String(fb.reload)}) — page-level, not a half-loaded entry`);
    }
    if (fb.canvases !== 0) throw new AuditRed("webgl-less", `${String(fb.canvases)} canvas node(s) in the DOM after the failed probe — the entry half-loaded`);
    if (wErrors.length > 0) throw new AuditRed("webgl-less", `the probe's silent denial was not silent: ${wErrors[0]}`);
    return `second ${browserKind} instance with --disable-3d-apis: probe denied, the failure block rendered PAGE-LEVEL ("The arcade didn't open." / "Needs a modern desktop browser with 3D support" / "Reload."), zero canvases, zero console errors`;
  });

  // ---- reduced-motion-boot (real matchMedia at boot) ----
  await leg("reduced-motion-boot", async () => {
    const m = await openBrowser();
    const mt = await m.cdp.send("Target.createTarget", { url: "about:blank" });
    const ms = await m.cdp.attachTo(mt.targetId);
    await m.cdp.pageEnable(ms);
    await m.cdp.runtimeEnable(ms);
    await m.cdp.setEmulatedMedia("reduce", ms);
    const mLoad = m.cdp.waitFor("Page.loadEventFired", 15000, ms);
    await m.cdp.pageNavigate(base, ms);
    await mLoad;
    await m.cdp.evaluate("new Promise((resolve) => { const poll = () => (window.arcadeDebug != null ? resolve(true) : setTimeout(poll, 100)); poll(); })", ms, { awaitPromise: true });
    const rm = await m.cdp.evaluate(`(() => ({
      matches: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      preset: window.arcadeDebug.settings.rows().preset,
    }))()`, ms);
    if (!rm.matches) {
      throw new AuditRed("reduced-motion-boot", "Emulation.setEmulatedMedia(prefers-reduced-motion=reduce) did NOT reach window.matchMedia — the settings seed port would read a fake global, and the L1 matchMedia stub hides it there");
    }
    if (rm.preset !== PRESET_SEED_REDUCED) {
      throw new AuditRed("reduced-motion-boot", `the reduced-motion first-visit seed read preset "${String(rm.preset)}", not PRESET_SEED_REDUCED "${String(PRESET_SEED_REDUCED)}" — the seed mapping regressed under the REAL matchMedia (mutation witness: the seed law regressing away from PRESET_SEED_REDUCED reddens here)`);
    }
    return `emulated prefers-reduced-motion reaches the REAL window.matchMedia at boot (matches=true); the first-visit seed law (settings.ts PRESET_SEED_REDUCED: reduced -> full) seeded preset "${String(rm.preset)}" (its felt comfort is the L3 seat)`;
  });

  // ---- liveness-audit (Story 3.14, ruling 5 + Decided 5, executed) ---------
  // The wake core read through the BUILT bundle: the suite boots over
  // `?audit=1` (the base above), so arcadeDebug.wake.state() must report the
  // audit posture — every placement awake, every advance flag true, and a
  // MOVING tick: the system still runs under audit (the read-back is live-
  // and-open evidence, never a frozen constant). mutation: drop the wake
  // wiring in core/main.ts and `wake` is absent on the built page (the state
  // read throws -> harness error -> this leg reds); regress the audit force
  // to a dead snapshot and the tick compare reds; strip the flag from `base`
  // and the audit read reds.
  await leg("liveness-audit", async () => {
    const st1 = await evalIn("window.arcadeDebug.wake.state()");
    if (st1 == null) throw new AuditRed("liveness-audit", "arcadeDebug.wake.state() is null on the built page — the wake system is not wired into the shipped boot (Story 3.14)");
    if (st1.audit !== true) throw new AuditRed("liveness-audit", `the built page reports audit=${String(st1.audit)} — the L2 suite must boot over the ?audit=1 posture (ruling 5)`);
    await sleep(400);
    const st2 = await evalIn("window.arcadeDebug.wake.state()");
    if (!(st2.tick > st1.tick)) throw new AuditRed("liveness-audit", `the wake system is NOT stepping under audit (tick ${String(st1.tick)} -> ${String(st2.tick)}) — Decided 5: the audit posture forces the awake SET, it never freezes the system`);
    for (const p of gamePlacements) {
      if (!st2.awakeIds.includes(p.volumeId)) throw new AuditRed("liveness-audit", `${p.volumeId} is not in the audit awakeIds [${st2.awakeIds.join(", ")}] — the force does not reach every placement of the built room`);
      if (st2.advance[p.volumeId] !== true) throw new AuditRed("liveness-audit", `${p.volumeId} advance flag is ${String(st2.advance[p.volumeId])} under audit — the loop latch would gate a game the audit says is awake`);
    }
    return `wake read-back over ${base}: audit=true, ${String(st2.awakeIds.length)} placement(s) all awake and advancing (${st2.awakeIds.join(", ")}), state().tick moving ${String(st1.tick)} -> ${String(st2.tick)} across 400 ms — the wake core runs in the sealed bundle, and the audit posture is the all-awake forcing, not a frozen read-back`;
  });

  // ---- patron-figures (Story 3.17, DW-68's L2 half, witness 8) -----------
  // The figure PAIR in the built room: the seated figure is visible per busy
  // Cabinet while scheduler.figureActive() holds (the Patron AT the machine —
  // exact 1.6 meaning kept), and a waiting figure is visible somewhere while
  // figureWaiting() holds (THE DW-68 predicate: a queued Patron member
  // stands where the drama is). Sampled from the named across-the-room seat
  // ENTRY_SPAWN — no zoom, no UI, no E press: the pair are kernel
  // predicates, and the arrival roll's gate stays open with no standing
  // VISITOR member there. Every sample CROSS-CHECKS the predicates against
  // state() — figureActive against occupancy patron-autoplay, figureWaiting
  // against the queue's Patron membership — so the leg cannot pass by
  // sampling the wrong seam. Mutation witness 8 (remove the waiting figure's
  // visibility while the announce holds) reddens the frame half at the
  // main-glue tier; here the predicate's observable half reddens: the
  // queue-announce window never shows a Patron standing.
  await leg("patron-figures", async () => {
    const busyPlacements = gamePlacements.filter((p) => p.busy === true);
    await evalIn(`window.arcadeDebug.player.teleport({ x: ${String(ENTRY_SPAWN.x)}, z: ${String(ENTRY_SPAWN.z)}, yaw: ${String(ENTRY_SPAWN.yaw)}, pitch: 0 })`);
    const deadline = Date.now() + FIGURE_OBSERVE_WAIT_MS;
    let captured = null;
    for (;;) {
      const rows = await evalIn(`(() => {
        const d = window.arcadeDebug;
        return d.scheduler.state().cabinets.map((c) => ({
          volumeId: c.volumeId,
          occupancy: c.occupancy,
          queue: c.queue,
          active: d.scheduler.figureActive(c.volumeId),
          waiting: d.scheduler.figureWaiting(c.volumeId),
        }));
      })()`);
      if (rows.length !== busyPlacements.length) {
        throw new AuditRed("patron-figures", `the scheduler tracks ${String(rows.length)} cabinet(s) but the built room places ${String(busyPlacements.length)} busy placement(s) — every busy Cabinet must carry a figure pair`);
      }
      for (const row of rows) {
        if (row.active !== (row.occupancy === "patron-autoplay")) {
          throw new AuditRed("patron-figures", `the seated-figure predicate is off-occupancy at ${row.volumeId}: figureActive() reads ${String(row.active)} while state() occupancy is "${String(row.occupancy)}" — figureActive() keeps its exact 1.6 meaning (the Patron AT the machine); the baseline occupancy pins forbid merging it with the wait predicate`);
        }
        if (row.waiting !== row.queue.some((m) => m.kind === "patron")) {
          throw new AuditRed("patron-figures", `the waiting-figure predicate is off-queue at ${row.volumeId}: figureWaiting() reads ${String(row.waiting)} while queue is ${JSON.stringify(row.queue)} — figureWaiting() IS the DW-68 predicate: a queued Patron member stands`);
        }
      }
      if (rows.every((r) => r.active) && rows.some((r) => r.waiting)) {
        captured = rows;
        break;
      }
      if (Date.now() > deadline) {
        throw new AuditRed("patron-figures", `${String(FIGURE_OBSERVE_WAIT_MS)} ms (runner-clock derived: ${String(PATRON_ARRIVAL_ODDS_DENOM)} open launches x (ATTRACT_DWELL_TICKS + PATRON_FIRST_RUN_END_TICKS) + one run margin at RUNNER_CLASS_MIN_TICKS_PER_SEC) from the ENTRY_SPAWN seat produced NO frame where every busy Cabinet shows its seated Patron AND some Cabinet shows a queued Patron standing — last sample: ${JSON.stringify(rows)}`);
      }
      await sleep(250);
    }
    const waiting = captured.filter((r) => r.waiting).map((r) => r.volumeId);
    return `${String(captured.length)} busy Cabinet(s) sampled from the named across-the-room ENTRY_SPAWN seat (no zoom, no UI, no E): every one read figureActive() === (occupancy "patron-autoplay") in the SAME frame, and [${waiting.join(", ")}] also read figureWaiting() === a queued Patron member standing (queue ${JSON.stringify(captured.find((r) => r.waiting).queue)}) — the seated + waiting figure pair stands together in the built room (DW-68), and both predicates matched state() at every sample of the poll`;
  });

  // ---- banter-signs (Story 3.17, AC3/UX-DR9, witnesses 5 + 10) -----------
  // The diegetic sheet in the built room, witnessed at the sheet's OWN paint
  // (witness 10): one sheet per busy placement (the AD-24 membership join —
  // the generated banterSignSurfaces census node-side, arcadeDebug.banter's
  // painted-mirror key set page-side), every cap at the 0.06 m room-sign
  // floor, and a line ACTUALLY PAINTED at sample time read from
  // arcadeDebug.banter.painted — the mirror the frame writes from each
  // sheet's real paint, never a drain-seam record (the loopback-1 monkey
  // seam over drainDialogueLines is retired: the shipped surface is the
  // mirror). The painted line must be this Cabinet's authored namespace: a
  // line from the tree its generated registry entry EMBEDS (witness 5's
  // removed embedding empties that set and this leg names it) or from the
  // room-level handoff exchange. The NEAR law rides: the sheet paints only
  // from a stance inside TARGET_REACH of the Cabinet body — the leg walks
  // the visitor up to it (the wait-claim stance idiom) instead of
  // witnessing from across the room, which is what makes the paint edge
  // observable at all.
  await leg("banter-signs", async () => {
    const busyPlacements = gamePlacements.filter((p) => p.busy === true);
    const sheets = banterSignSurfaces;
    const byVolume = new Set(sheets.map((s) => s.volumeId));
    for (const p of busyPlacements) {
      if (!byVolume.has(p.volumeId)) throw new AuditRed("banter-signs", `busy placement ${p.volumeId} has no banter sheet in the generated census [${[...byVolume].join(", ")}] — one sheet per busy Cabinet (AD-24 membership)`);
    }
    for (const s of sheets) {
      if (!busyPlacements.some((p) => p.volumeId === s.volumeId)) {
        throw new AuditRed("banter-signs", `banter sheet ${s.volumeId} has no busy placement behind it — orphan paper`);
      }
      if (!(BANTER_SIGN_CAP_HEIGHT_M >= 0.06) || !(s.capHeight >= 0.06) || !(s.capHeight >= BANTER_SIGN_CAP_HEIGHT_M)) {
        throw new AuditRed("banter-signs", `sheet ${s.volumeId} letters at cap ${String(s.capHeight)} m — under the ${String(BANTER_SIGN_CAP_HEIGHT_M)} m room-sign floor (AD-24)`);
      }
    }
    if (sheets.length !== busyPlacements.length) {
      throw new AuditRed("banter-signs", `${String(sheets.length)} banter sheet(s) for ${String(busyPlacements.length)} busy placement(s) — exactly one per placement (the join checked BOTH directions)`);
    }
    // The sheet that paints authored TREE lines: the placement whose registry
    // entry embeds a dialogue tree (galaga at B1). An entry with no tree at
    // all voices only the handoff exchange — a built census with NO tree-
    // carrying placement at all means the embedding is gone (witness 5).
    const gp = busyPlacements.find((p) => (gameRegistry.find((e) => e.id === p.gameId)?.dialogue ?? null) != null);
    if (gp == null) {
      throw new AuditRed("banter-signs", `no busy placement's generated registry entry embeds a dialogue tree — the banter sheet has nothing authored to paint (mutation witness 5: remove the gen-registry embedding and the built bundle goes mute here, naming it)`);
    }
    const entry = gameRegistry.find((e) => e.id === gp.gameId);
    const treeLines = Object.values(entry.dialogue ?? {}).flat().map((n) => n.line);
    if (treeLines.length === 0) {
      throw new AuditRed("banter-signs", `the registry entry for ${gp.gameId} embeds a dialogue key set with zero lines — an authored tree that voices nothing is not embedded banter (witness 5)`);
    }
    const allowed = new Map([...treeLines.map((l) => [l, `the embedded ${gp.gameId} tree`]), ...HANDOFF_TEXTS.map((l) => [l, "the authored room-level handoff exchange"])]);
    const paintedKeys = await evalIn("window.arcadeDebug.banter == null ? null : Array.from(window.arcadeDebug.banter.painted.keys())");
    if (paintedKeys == null) {
      throw new AuditRed("banter-signs", "arcadeDebug.banter is absent on the built page — the painted-state mirror is not wired (mutation witness 10: delete the mirror and its consumer and the sheet's real paint becomes unwitnessable, red HERE)");
    }
    if (JSON.stringify([...paintedKeys].sort()) !== JSON.stringify(busyPlacements.map((p) => p.volumeId).sort())) {
      throw new AuditRed("banter-signs", `the built page's painted-mirror covers [${paintedKeys.join(", ")}] but the busy placements are [${busyPlacements.map((p) => p.volumeId).join(", ")}] — every busy Cabinet's sheet must reach the mirror`);
    }
    const g0 = placementGeometry(gp.slotId, gp.cabinetType);
    const near = { x: g0.front.x + g0.facing.x * 0.55, z: g0.front.z + g0.facing.z * 0.55 };
    const yaw = Math.atan2(-(g0.center.x - near.x), -(g0.center.z - near.z));
    await evalIn(`window.arcadeDebug.player.teleport({ x: ${String(near.x)}, z: ${String(near.z)}, yaw: ${String(yaw)}, pitch: 0 })`);
    // Node-side poll (the waitPage idiom, not an in-page promise): the
    // runner-clock-derived ceiling sits far above DW-144's 120 s per-command
    // deadline, and an awaited in-page wait can never outlive that ceiling —
    // so this wait belongs node-side, exactly as the figure leg's does.
    let painted = null;
    const paintDeadline = Date.now() + BANTER_PAINT_WAIT_MS;
    for (;;) {
      const line = await evalIn(`window.arcadeDebug.banter.painted.get(${JSON.stringify(gp.volumeId)})`);
      if (typeof line === "string" && line !== "") {
        painted = line;
        break;
      }
      if (Date.now() > paintDeadline) break;
      await sleep(250);
    }
    if (painted == null) {
      throw new AuditRed("banter-signs", `${gp.volumeId}'s sheet painted NOTHING within ${String(BANTER_PAINT_WAIT_MS)} ms (runner-clock derived: the NEAR stance lands the head line's start edge within one ATTRACT_DWELL_TICKS cadence + margin) of the visitor standing 0.55 m off the Cabinet body — the hold drained or the sheet stayed blank (mutation witness 10: blind the painted-mirror writers and the leg paints nothing too, red at the same half)`);
    }
    if (!allowed.has(painted)) {
      throw new AuditRed("banter-signs", `${gp.volumeId}'s sheet painted "${painted}" — not one line of ${gp.gameId}'s embedded tree nor of the authored handoff exchange (${String(treeLines.length)} tree line(s) + ${String(HANDOFF_TEXTS.length)} handoff line(s) are the only text the stage may voice)`);
    }
    const sheet = sheets.find((s) => s.volumeId === gp.volumeId);
    return `${String(sheets.length)} sheet(s) for ${String(busyPlacements.length)} busy placement(s) (join held BOTH ways), caps at the ${String(BANTER_SIGN_CAP_HEIGHT_M)} m room-sign floor (smallest measured ${String(Math.min(...sheets.map((s) => s.capHeight)))} m), page mirror covers every busy volumeId, and ${gp.volumeId}'s sheet (${String(sheet.width)} x ${String(sheet.height)} m paper) ACTUALLY PAINTED "${painted}" — ${allowed.get(painted)} — at the sample moment, with the visitor stood 0.55 m off the body box (the NEAR law's diegetic reach; no zoom, no UI)`;
  });

  // ---- replay-live (Story 3.12 GAP-C closure: the spec I/O row "L2 whole-
  // room audit | replay legs live | audit green; a scripted replay during
  // audit reads live (never a Dead-Machine defect)"). Scripted LAST on the
  // first page so the injected fault cannot touch any other leg (the
  // static-row legs are fault-tolerant, the two second-browser legs own
  // fresh instances). Law path, zero UI: the sanctioned
  // arcadeDebug.containment.injectFault trigger (the Story 1.7 idiom — the
  // REAL fault chain, hook "inject") fault-seals the LIVE autoplay row
  // (recorder.onFault: ring seal + faultClosed), the fault law lifts the
  // Cabinet back to attract, and arcadeDebug.replay.enter re-drives that
  // sealed evidence on a FRESH re-seeded instance swapped into the face. The
  // face is sampled at the SAME seam the dead-machine legs use
  // (instances.get(gameId).stateHash()); CAP-7 INVERTS the Dead-Machine
  // predicate across the window: pairwise-distinct hashes, never the
  // quarantine stub's 08f44b07b5901a25 (containment stateHashOf({}) — the
  // same pin core/replay.test.ts runs). CAP-13: the sealed-row census never
  // moves across the window. GAP-C plant-RED witness: neuter the face swap
  // at core/replay.ts:203 (enter() keeps the quarantined incumbent in the
  // face) and this leg reddens on the hash comparison.
  const rp = gamePlacements.find((p) => p.gameId != null);
  await leg("replay-live", async () => {
    if (rp?.gameId == null) throw new AuditRed("replay-live", "no game placement carries a gameId — nothing to script a replay window on");
    const gid = rp.gameId;
    const g = JSON.stringify(gid);
    const runway = await evalIn(`new Promise((resolve) => { const deadline = Date.now() + ${String(AUDIT_RUNWAY_WAIT_MS)}; const poll = () => { const d = window.arcadeDebug; const runs = d.recorder.state().open.filter((r) => r.gameId === ${g} && r.mode === "autoplay"); const r = runs[runs.length - 1]; const age = r == null ? -1 : d.loop.tickCount - r.openTick; if (age >= 240) resolve(true); else if (Date.now() > deadline) resolve(false); else setTimeout(poll, 250); }; poll(); })`, { awaitPromise: true });
    if (runway !== true) throw new AuditRed("replay-live", `${gid}: no OPEN autoplay recording reached 240 cycles of runway within ${String(AUDIT_RUNWAY_WAIT_MS)} ms (AUDIT_RUNWAY_WAIT_MS) — the audit cannot script a replay window (the boot-attach open + the dwell launch law)`);
    const sealedRows = `JSON.parse(window.localStorage.getItem("arcade.rec.${gid}") || "[]").length`;
    const rowsBefore = await evalIn(sealedRows);
    await evalIn(`window.arcadeDebug.containment.injectFault(${g}, "l2 replay-live scripted fault")`);
    const rowsAfterFault = await evalIn(sealedRows);
    if (rowsAfterFault !== rowsBefore + 1) throw new AuditRed("replay-live", `the scripted fault did not fault-seal exactly one live row for ${gid} (sealed rows ${String(rowsBefore)} -> ${String(rowsAfterFault)}) — no sealed evidence, nothing to replay`);
    const closed = await evalIn("window.arcadeDebug.recorder.state().faultClosed");
    if (!closed.includes(gid)) throw new AuditRed("replay-live", `the fault chain sealed the row but left no faultClosed marker for ${gid} (${JSON.stringify(closed)})`);
    const lifted = await evalIn(`new Promise((resolve) => { const deadline = Date.now() + ${String(AUDIT_LIFT_WAIT_MS)}; const poll = () => { const c = window.arcadeDebug.scheduler.state().cabinets.find((c) => c.gameId === ${g}) || {}; if (c.occupancy === "attract") resolve(true); else if (Date.now() > deadline) resolve(false); else setTimeout(poll, 100); }; poll(); })`, { awaitPromise: true });
    if (lifted !== true) throw new AuditRed("replay-live", `${rp.volumeId} never lifted back to attract within ${String(AUDIT_LIFT_WAIT_MS)} ms (AUDIT_LIFT_WAIT_MS) of the scripted fault — main's occupiedFor gate (occupancy === "patron-autoplay") keeps replay entry refused`);
    if ((await evalIn(`window.arcadeDebug.replay.enter(${g})`)) !== true) throw new AuditRed("replay-live", `replay.enter("${gid}") refused on the fault-sealed row — the scripted window never opened (a stale refusal? the ring read? the exclusion gate?)`);
    const faceHash = () => evalIn(`window.arcadeDebug.instances.get(${g}).stateHash()`);
    const h1 = await faceHash();
    await sleep(400);
    const h2 = await faceHash();
    await sleep(400);
    const h3 = await faceHash();
    const live = await evalIn(`(() => { const s = window.arcadeDebug.replay.state().sessions.find((x) => x.gameId === ${g}); return s == null ? null : { kind: s.kind, tick: s.tick }; })()`);
    const rowsAfter = await evalIn(sealedRows);
    const STUB = "08f44b07b5901a25"; // the quarantine stub's hash — containment.ts stateHashOf({})
    if (live == null) throw new AuditRed("replay-live", "the replay session vanished before the window's third sample — the in-room drive died early (the local stall watcher? a break takeover?)");
    if (live.kind !== "replay") throw new AuditRed("replay-live", `the session view's kernel kind is "${String(live.kind)}", not "replay"`);
    if (h1 === STUB || h2 === STUB || h3 === STUB || h1 === h2 || h2 === h3) {
      throw new AuditRed("replay-live", `${rp.volumeId} reads as a DEAD MACHINE across its replay window: face stateHash ${String(h1)} -> ${String(h2)} -> ${String(h3)} (quarantine stub ${STUB}) — CAP-7 wants the replayed window to read LIVE through the swapped-in fresh instance`);
    }
    if (rowsAfter !== rowsAfterFault) throw new AuditRed("replay-live", `the replay window moved the sealed-row census ${String(rowsAfterFault)} -> ${String(rowsAfter)} — CAP-13: replays are never captured`);
    return `${rp.volumeId} (${gid}): scripted replay window reads LIVE — arcadeDebug.containment.injectFault fault-sealed the live autoplay row (${String(rowsBefore)} -> ${String(rowsAfterFault)} sealed rows; ${rp.volumeId} lifted back to attract by the fault law), arcadeDebug.replay.enter swapped a fresh re-seeded instance into the face, and the face stateHash advanced ${String(h1)} -> ${String(h2)} -> ${String(h3)} over ~800 ms at the SAME seam the dead-machine legs read (never the ${STUB} quarantine stub — the Dead-Machine predicate inverted, CAP-7; session kind "replay", tick ${String(live.tick)}); sealed-row census unchanged across the window (${String(rowsAfterFault)} -> ${String(rowsAfter)}, CAP-13); faultClosed [${JSON.stringify(closed)}]`;
  });
} catch (err) {
  red = err instanceof AuditRed ? err : new AuditRed("harness", String(err?.stack ?? err));
} finally {
  for (const b of sessions) await b.close().catch(() => undefined);
  run.server.close();
}

if (red != null) {
  console.error(`l2-audit: ${red.leg}: L2 red — ${red.message}`);
  console.error(`l2-audit: legs executed before the red: ${String(executed.length)} of ${String(EXPECTED_LEGS.length)} [${executed.join(", ")}]`);
  process.exit(1);
}

// ---- anti-vacuous-green census ----
const missing = EXPECTED_LEGS.filter((l) => !executed.includes(l));
const unexpected = executed.filter((l) => !EXPECTED_LEGS.includes(l));
if (missing.length > 0 || unexpected.length > 0 || executed.length !== EXPECTED_LEGS.length) {
  console.error(`l2-audit: leg census red — executed ${String(executed.length)} of ${String(EXPECTED_LEGS.length)} expected; missing [${missing.join(", ")}]; unexpected [${unexpected.join(", ")}] — an unrun leg is itself the failure`);
  process.exit(1);
}
  console.log(`l2-audit: L2 GREEN — ${String(executed.length)} legs${quick ? " (quick smoke subset)" : ` (incl. ${String(2 * N)} per-placement legs over ${String(N)} placement(s))`} on ${env}; dist/ untouched, ledger + generated artifacts byte-unchanged by this tool`);
}

if (isMain) await main();
