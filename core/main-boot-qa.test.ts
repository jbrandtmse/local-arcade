// Story 2.3 QA executable tier (the residual risk the implement stage
// flagged): the shipped frame() glow block executes at no text tier — the
// main-glue pins prove the LINES ship, not that they WRITE. This file boots
// the shipped core/main.ts boot path inside Node (real three behind a
// module-hook shim whose WebGLRenderer is a no-op stub and whose
// PointLight construction is recorded), drives the entry beat to "control"
// on a deterministic rAF pump clock, and observes the arcadeDebug.atmos-
// phere rows plus the recorded light intensities across a synthetic walk:
// near-vs-far haze ordering, the glow product law, and every pillar-bleed
// node lit from its SOURCE cabinet's numbers (hue + SPILL_INTENSITY). A
// semantic rewrite inside the pinned lines (haze scaled, pulse dropped,
// bleed mis-hued) reddens THIS tier while every text pin stays green.
// Story 2.4 extends this tier (the spec's named executable consumer tier):
// the fake-global set gains matchMedia (the first-visit seed port), a Map-
// backed localStorage (the settings store — the return-visit leg needs it;
// the port-THROW degrade leg lives in settings.test.ts, where no such
// global exists), a recording createElement whose elements keep attrs/
// style/listeners so panel commits can be FIRED, an exitPointerLock
// recorder, and a location stub for the #settings hook. The new pins read
// each consumer at its own tier: audio master gain, the live camera's fov,
// the shipped input table/aim multiplier through dispatched key + drag
// events, the tempo cadence off the loop, the walk-out panel/queue-cost
// law, the deep-link second boot, and the settings-vs-stateHash identity
// row across two boots of the same seeded instance.
// Story 2.5 extends the fake-global set once more: the recording element's
// getContext answers webgl2 CONFIGURABLY (truthy default keeps the three
// shipped boots passing the probe gate; null drives the probe-fail fourth
// boot), fired events gain a preventDefault recorder (the skip link's
// never-a-hash-clear law), and the location stub grows a reload recorder
// (the failure block's injected-reload leg). The shim's domElement records
// setAttribute, so the canvas entry-label pair is readable at the boot
// tier. The 2.5 legs: page-first body order + the recorded label pair,
// the skip link reaching the REAL openExitView, entry-click dismissal,
// the probe-fail boot (zero canvases ever appended), the fail-after-append
// boot (the catch hands a page-owned failure over with the appended canvas
// removed first — the every-path law executed), and the construction-throw
// boot (the BEFORE-append fault shape: the catch's bootCanvas guard never
// hands the page a phantom receipt).
// Hermeticity: this file creates its own stub globals at boot and never
// touches :5173, generated/, or any other suite's state (per-file process
// isolation under node --test).
// Story 2.8 (DW-62) finishes the hermeticity inside the file: every boot
// leg now reads only BOOT-SCOPED handles — the bootWith() seam takes counter
// baselines around its re-import and returns that boot's appends/removals/
// cameras/lights/matchMedia/pointer-lock windows plus its own debug handle —
// and the walk-out/back/skip legs self-arm their settings and leave the
// exit view CLOSED. No leg picks global records by live index (slice(-N),
// bodyAppended[0], camerasBuilt[1]) or asserts absolute counter VALUES
// (panelCount===3, matchMedia length, boot2AtPump): windows are captured-
// length slices, deltas not absolutes; ordering pins compare indices
// WITHIN one boot (the skip leg's page/canvas/vignette-below-panel pins),
// and alignCadence's pump-count read is cadence alignment, not an
// assertion. boot-1 stays the file's fixture, snapshotted once into
// `boot1`. Every leg passes SOLO by name-pattern — the pattern is a REGEX,
// so probe with a regex-safe fragment and check the leg's own name appears
// in the run output — and node --test runs each changed file in its own
// process
// (per-file isolation) so the files pass in any order. Story 2.8 also
// lands the DW-24 executed camera leg here: the shim camera is a real three
// PerspectiveCamera, so the Euler the shipped frame() writes is readable —
// big drags through the shipped input path, |rotation.x| <= 85 deg and
// order YXZ at every pumped frame, falsified by swapping main.ts's
// rotation.set argument order (no law edited). Story 3.6 extends the fake
// canvas with a fillText recorder (paints[] + clearPaints — purely
// observational) so the DW-76 queue-slate leg can read the LIVE B0 face
// canvas after a pump, and rides the same real-camera readability for the
// DW-77 zoom pump: the seated camera's standoff/yaw/pitch/fov sampled
// across the ramp. Story 3.6 QA adds the ramp-OUT leg: the scheduler's
// canonical-end attract flip (gameEnded under a seated Visitor — the
// matrix row's named provenance, never a synthetic attract()) walks the
// live camera back out on TICK state while the Visitor stays seated — the
// zoom's mode-provenance witnessed at the boot tier, not just the seat
// tier. Story 3.7 adds the boot-tier twins of two audit legs: DW-65's
// focus landing (the site page's Enter CLICK now also focuses the canvas —
// the shim domElement grew a focus recorder and a tabindex attr pin) and
// DW-44's renderer posture row (arcadeDebug.renderer read off the live
// renderer — tone curve name, exposure, colour space, anisotropy cap).
// No shipped law is edited by any leg.

import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

const SHIM_URL = new URL("./main-boot-three-shim.mjs", import.meta.url).href;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "three" && context.parentURL !== SHIM_URL) {
      return { url: SHIM_URL, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

// --- the browser edge this process stands in for (this test's own state) ---

interface LightRec {
  intensity: number;
  distance: number;
  color: { getHex: () => number };
  position: { x: number; y: number; z: number };
}

// Story 3.6 boot tier: the fake ctx RECORDS fillTexts on its owning canvas
// (text/x/y/font) — observational only, the painters' laws never see it.
// The queue-slate leg reads the LIVE B0 face canvas after a pump to prove
// the shipped frame() routes the queued flag into the real composite.
interface PaintRec {
  text: string;
  x: number;
  y: number;
  font: string;
}

function makeFakeCtx(owner: { paints: PaintRec[] }) {
  const ctx: Record<string, unknown> = {
    fillStyle: "",
    strokeStyle: "",
    font: "",
    textAlign: "",
    letterSpacing: "",
    lineWidth: 0,
    globalAlpha: 1,
    globalCompositeOperation: "source-over",
    fillRect() {},
    fillText(text: string, x: number, y: number) {
      owner.paints.push({ text, x, y, font: String(ctx.font) });
    },
    fill() {},
    clearRect() {},
    drawImage() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    rect() {},
    arc() {},
    // Story 3.6 boot tier: the vendored moon-patrol presentation draws an
    // ellipse in one of its states (observed at tick 2638 during the slate
    // leg) — without this leg the draw fault flips the face to the fallback
    // painter mid-leg and the "live composite face" reading stops being
    // true. Recording stays observational.
    ellipse() {},
    clip() {},
    stroke() {},
    setTransform() {},
    createRadialGradient() {
      return { addColorStop() {} };
    },
    createLinearGradient() {
      return { addColorStop() {} };
    },
    measureText(text: string) {
      const m = /(\d+(?:\.\d+)?)px/.exec(String(ctx.font ?? ""));
      const capPx = m != null ? Number(m[1]) : 16;
      // Proportionate fake metric: narrower than every real condensed stack,
      // so the painters' FIT laws (they throw when a line is too WIDE) pass
      // as they do in the browser smoke.
      return { width: text.length * 0.45 * capPx };
    },
  };
  return ctx;
}

const fakeCanvases: FakeCanvas[] = [];

class FakeCanvas {
  width: number;
  height: number;
  private ctx: Record<string, unknown> | null = null;
  paints: PaintRec[] = [];
  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    fakeCanvases.push(this);
  }
  getContext(kind: string) {
    if (kind !== "2d") return null;
    if (this.ctx == null) this.ctx = makeFakeCtx(this);
    return this.ctx;
  }
  clearPaints(): void {
    this.paints.length = 0;
  }
}

// The 2.4 element recorder: attrs, inline style, listeners (FIRED by the
// panel-commit pins), text/value/checked — the census settings-ui.test.ts
// checks at the fake-doc tier is EXECUTED here against the real module.
class FakeUiElement {
  tag: string;
  attrs = new Map<string, string>();
  listeners = new Map<string, Array<(ev?: unknown) => void>>();
  children: FakeUiElement[] = [];
  style: Record<string, string> = {};
  textContent = "";
  value = "";
  checked = false;
  width = 0;
  height = 0;
  constructor(tag: string) {
    this.tag = tag;
  }
  setAttribute(k: string, v: string): void {
    this.attrs.set(k, v);
  }
  getAttribute(k: string): string | null {
    return this.attrs.get(k) ?? null;
  }
  appendChild(n: FakeUiElement): FakeUiElement {
    this.children.push(n);
    return n;
  }
  removeChild(n: FakeUiElement): FakeUiElement {
    const i = this.children.indexOf(n);
    if (i >= 0) this.children.splice(i, 1);
    return n;
  }
  addEventListener(t: string, h: (ev?: unknown) => void): void {
    const arr = this.listeners.get(t) ?? [];
    arr.push(h);
    this.listeners.set(t, arr);
  }
  getContext(kind: string): unknown {
    if (kind === "webgl2") {
      // 2.5 probe seam: the support probe's answer is test state. "truthy"
      // (default) keeps every shipped boot passing the gate; the probe-fail
      // leg flips it to "null" for its own boot. The probe canvas is still
      // never appended — the body record proves it.
      return webgl2Mode === "truthy" ? { drawingBufferWidth: 0 } : null;
    }
    return null; // workbench's canvas path only; the room paints on OffscreenCanvas
  }
  fire(t: string, ev?: unknown): void {
    if (ev != null && typeof ev === "object") {
      // 2.5 (skip link): fired events grow a preventDefault recorder when
      // the caller's event carries none — the never-a-hash-clear law is
      // observable at the boot tier.
      const e = ev as Record<string, unknown>;
      if (typeof e.preventDefault !== "function") {
        e.preventDefault = () => {
          preventDefaultCalls += 1;
        };
      }
    }
    for (const h of this.listeners.get(t) ?? []) h(ev);
  }
}

function collectTree(el: FakeUiElement): FakeUiElement[] {
  return el.children.flatMap((c) => [c, ...collectTree(c)]);
}

const bodyAppended: FakeUiElement[] = [];
const bodyRemoved: FakeUiElement[] = [];
let exitPointerLockCalls = 0;
// 2.5 boot-tier state: the probe answer (truthy = supported), the fired-
// event preventDefault recorder, and the location.reload() recorder.
let webgl2Mode: "truthy" | "null" = "truthy";
let preventDefaultCalls = 0;
let reloadCalls = 0;
const matchMediaQueries: string[] = [];

let rafQueue: Array<() => void> = [];
let pumpsRun = 0;
(globalThis as Record<string, unknown>).requestAnimationFrame = (cb: () => void) => {
  rafQueue.push(cb);
  return rafQueue.length;
};
(globalThis as Record<string, unknown>).OffscreenCanvas = FakeCanvas;
// The 2.4 device-edge stubs: the reduced-motion seed port (never matches —
// the no-signal first visit seeds `low`), a Map-backed device store (the
// settings + identity persistence legs), and a location stub for the
// #settings hook. The port-THROW degrade posture is settings.test.ts /
// storage.test.ts territory (no localStorage global there at all).
(globalThis as Record<string, unknown>).matchMedia = (q: string) => {
  matchMediaQueries.push(q);
  return { matches: false, media: q, addEventListener() {} };
};
const storeMap = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => storeMap.get(k) ?? null,
  setItem: (k: string, v: string) => {
    storeMap.set(k, v);
  },
};
// 2.5: the location stub grows a reload recorder (the failure block's
// injected onReload reaches it through main.ts glue; the page module
// itself never names the primitive).
// Story 3.14 (ruling 5): the stub grows a `search` row (default "" keeps
// every existing call site byte-equivalent) — the `?audit=1` wake posture
// reads location.search exactly once at boot, and the audit leg below
// plants it.
function setLocationStub(hash: string, search = ""): void {
  (globalThis as Record<string, unknown>).location = {
    hash,
    search,
    reload: () => {
      reloadCalls += 1;
    },
  };
}
setLocationStub("");
(globalThis as Record<string, unknown>).document = {
  body: {
    appendChild: (n: FakeUiElement) => {
      bodyAppended.push(n);
      return n;
    },
    removeChild: (n: FakeUiElement) => {
      bodyRemoved.push(n);
      return n;
    },
  },
  documentElement: { addEventListener() {} },
  addEventListener() {},
  pointerLockElement: null,
  createElement: (tag: string) => new FakeUiElement(tag),
  exitPointerLock: () => {
    exitPointerLockCalls += 1;
  },
};
const windowListeners = new Map<string, Array<(ev?: unknown) => void>>();
(globalThis as Record<string, unknown>).window = {
  innerWidth: 1280,
  innerHeight: 720,
  devicePixelRatio: 1,
  addEventListener: (t: string, h: (ev?: unknown) => void) => {
    const arr = windowListeners.get(t) ?? [];
    arr.push(h);
    windowListeners.set(t, arr);
  },
  removeEventListener: (t: string, h: (ev?: unknown) => void) => {
    const arr = windowListeners.get(t) ?? [];
    const i = arr.indexOf(h);
    if (i >= 0) arr.splice(i, 1);
  },
};
function fireWindow(type: string, ev: unknown): void {
  for (const h of windowListeners.get(type) ?? []) h(ev);
}
// No AudioContext global (the silent-graph path) -- it degrades by
// construction, unstubbed.

// Deterministic pump clock: +17 ms per pump > MS_PER_TICK, so each pump
// advances the accumulator one tick; the ~0.333 ms/pump residue makes every
// ~50th pump run two ticks (MAX_CATCHUP never engaged — the whole schedule
// is fixed by the fake clock, identical on every run).
let fakeMs = 0;
Object.defineProperty(globalThis, "performance", {
  value: { now: () => fakeMs },
  configurable: true,
});

function pump(count: number): void {
  for (let i = 0; i < count; i++) {
    pumpsRun += 1;
    fakeMs += 17;
    const batch = rafQueue;
    rafQueue = [];
    for (const cb of batch) cb();
  }
}

// --- boot the shipped entry (the boot catch's site-page failure handoff
// leaves window.arcadeDebug undefined -- asserted below, loudly, on any
// boot throw) ---

const mainModule = await import("./main.ts");
void mainModule;
interface ShimCamera {
  fov: number;
  ctorFov: number;
  rotation: { x: number; y: number; order: string };
}
const shim = (await import("./main-boot-three-shim.mjs")) as unknown as {
  pointLightsBuilt: LightRec[];
  camerasBuilt: ShimCamera[];
};
const debug = (globalThis as Record<string, any>).window.arcadeDebug;

// DW-62 (Story 2.8): boot-1 is the file's fixture — but the legs read a
// SNAPSHOT of its handles, never live indices into the module-global
// records. A later boot's camera/light/append can no longer alias into a
// boot-1 leg's expectations (the old slice(-N) / bodyAppended[0] /
// camerasBuilt[1] shapes were order-of-arrival state).
const boot1 = {
  appended: bodyAppended.slice(),
  removed: bodyRemoved.slice(),
  cameras: shim.camerasBuilt.slice(),
  lights: shim.pointLightsBuilt.slice(),
  media: matchMediaQueries.slice(),
};
// DW-62 discipline for the Story 3.6 legs: boot-1's canvases snapshotted
// at the same moment — the queue-slate leg reads ITS room's face canvas,
// never a later boot's twin (every later boot builds its own room).
const boot1Canvases = fakeCanvases.slice();

// The boot SEEDS of the atmosphere legs are law-derived, not constants — the
// first frame overwrites the rows, so before any pump is their only window.
{
  const seed = debug.atmosphere[0]!;
  assert.equal(seed.pulseApplied, glowPulse(0), "the boot seed's pulse is glowPulse(0), not a hard-coded 1 the pulse law can never emit at phase 0 (mutation: seed pulseApplied: 1 in main.ts -> red here)");
  assert.equal(seed.hazeFactor, hazeFactor(0), "the boot seed's haze is hazeFactor(0) (mutation: seed hazeFactor: 1 -> red here)");
  assert.equal(seed.glowIntensity, CABINET_LIGHT_INTENSITY * glowPulse(0) * hazeFactor(0), "the boot seed glow is the law product composition, not a re-typed nominal");
}

pump(1);
let guard = 0;
while (debug != null && debug.entry.phase() !== "control" && guard < 3000) {
  pump(1);
  guard++;
}

import { CABINET_LIGHT_INTENSITY, CABINET_LIGHT_REACH, CABINET_PHASE_CYCLE_TICKS, SHELL, cabinetAABB, cabinetPlacements, placementGeometry } from "./room/cabinets.ts";
import { collisionVolumes, ENTRY_SPAWN, INTERIOR } from "./room/collision-volumes.ts";
import { SETTINGS_KEY, defaults, encodeRows, type SettingsRows } from "./settings.ts";
import { CANVAS_LABEL } from "./site-page.ts";
import { BOB_AMPLITUDE, EYE_HEIGHT, MOUSE_SENSITIVITY, PITCH_LIMIT, TARGET_REACH } from "./player.ts";
import { SURFACE_PX_PER_M, SCREEN_EDGE_RATIO, SCREEN_QUEUED_CAP_M } from "./room/surfaces.ts";
import { PLAY_ZOOM_RAMP_TICKS } from "./seat.ts";
import { WAIT_LEAVE_DWELL_TICKS } from "./patrons/scheduler.ts";
import {
  HAZE_FLOOR,
  HAZE_NEAR_M,
  SPILL_INTENSITY,
  glowPulse,
  hazeFactor,
  spillAnchors,
  spillMountY,
} from "./room/atmosphere.ts";

const placement = cabinetPlacements[0]!;
const center = placementGeometry(placement.slotId).center;
const pillars = collisionVolumes.filter((v) => v.kind === "pillar");
const expectedBleed = cabinetPlacements.flatMap((p) =>
  pillars.flatMap((v) => spillAnchors(placementGeometry(p.slotId).center, v)),
);

function rowFor(volumeId: string) {
  const rows: Array<Record<string, number | string>> = debug.atmosphere;
  const row = rows.find((r) => r.volumeId === volumeId);
  assert.ok(row, `arcadeDebug.atmosphere carries a row for ${volumeId}`);
  return row as Record<string, number>;
}

function bleedLights(): LightRec[] {
  // buildSpillNodes runs AFTER buildRoomScene at boot (main.ts call or-
  // der) -- the last expectedBleed.length recorded PointLights are the
  // bleed tier, immune to the frame-side distance writes on other lights.
  // DW-62: scoped to BOOT-1's recorded lights -- a later boot's rig can
  // never shift this slice.
  return boot1.lights.slice(-expectedBleed.length);
}

function pairLights(): LightRec[] {
  return boot1.lights.filter((l) => l.distance === CABINET_LIGHT_REACH);
}

test("Story 2.3 boot tier (AC1/AC3): the shipped boot reaches entry phase control headless, and the shipped frame() glow block WRITES the arcadeDebug rows by its own law product at the spawn pose -- distance is the XZ Euclidean to the placement centre, haze is hazeFactor of it (the Near row at 1 inside HAZE_NEAR_M), glowIntensity is exactly CABINET_LIGHT_INTENSITY x pulseApplied x hazeFactor, pulseApplied is glowPulse of the cabinet phase counter, and the built halo/spill pair plus every bleed node settle to the row's numbers", () => {
  assert.ok(debug, "the shipped boot reached arcadeDebug (a boot throw lands on the site page's failure block and leaves it undefined)");
  assert.equal(debug.entry.phase(), "control", "the entry beat completes on the deterministic pump clock -- no browser, no rAF, no :5173");
  assert.equal(debug.atmosphere.length, cabinetPlacements.length, "one atmosphere row per lit cabinet");

  pump(1); // the frame re-writes the rows from this exact pose
  const state = debug.player.state;
  const row = rowFor(placement.volumeId);
  assert.equal(row.volumeId, placement.volumeId);
  const expectedDistance = Math.sqrt(
    (state.x - center.x) * (state.x - center.x) + (state.z - center.z) * (state.z - center.z),
  );
  assert.equal(row.distanceM, expectedDistance, "the frame measures the camera pose (the spawn pose at control) to the placement centre, XZ Euclidean");
  assert.equal(row.hazeFactor, hazeFactor(row.distanceM), "the row's haze IS hazeFactor of the row's distance (mutation: scale haze in frame() -> red here while every main-glue substring pin stays green)");
  assert.equal(row.hazeFactor, 1, "the door-to-machine spawn distance sits inside HAZE_NEAR_M -- the I/O matrix Near row reads haze exactly 1");
  assert.ok(row.distanceM < HAZE_NEAR_M);
  const phase = debug.cabinets.phase;
  assert.equal(
    row.pulseApplied, glowPulse(phase),
    "pulseApplied is glowPulse of the kernel phase counter at frame time — the boot registers the tick chain (loop.start()) BEFORE frame()'s own rAF leg, and the pump drains each rAF batch in registration order, so the frame reads this pump's phase; a stale-read rewrite (phase - 1) reds here",
  );
  assert.equal(row.glowIntensity, CABINET_LIGHT_INTENSITY * row.pulseApplied * row.hazeFactor, "the shipped glow product law, bit-exact (mutation: drop pulseApplied from the product -> red here)");
  assert.ok(row.pulseApplied >= 0.7 && row.pulseApplied <= 1, "the pulse stays in [floor, 1] at the executable tier -- never black (AD-27)");

  const pair = pairLights();
  assert.equal(pair.length, 2 * cabinetPlacements.length, "the recorded rig graph holds the built halo/spill pair per cabinet (reach-distinguished at construction)");
  for (const light of pair) {
    assert.equal(light.intensity, row.glowIntensity, "the frame writes the row's glow onto the pair -- a handle the frame never reaches ships dark (the inert-tier bug this story exists to fix)");
  }
  assert.ok(pair.every((l) => l.intensity > 0), "lit, not dark, once frame() has run");
});

test("Story 2.3 boot tier (AC2/AC3): the synthetic walk -- teleport to the far interior corner, and the shipped frame() carries the haze gradient there: distance strictly larger, haze strictly below 1 yet at or above the never-zero floor (never reads dead, UX-DR17), and every pillar-bleed node of the census (built dark at boot) lit from its OWN SOURCE placement's numbers -- hue is the placement's marquee family, intensity is exactly SPILL_INTENSITY x pulseApplied x hazeFactor of THAT row (Story 3.9: the formula and the pairing ride the census)", () => {
  // Snapshot the live row's numbers BEFORE the walk (rowFor hands back the
  // live leg object -- holding it across the walk would alias, not record).
  const nearDistance = rowFor(placement.volumeId).distanceM;
  const nearHaze = rowFor(placement.volumeId).hazeFactor;
  assert.equal(nearHaze, 1, "the walk starts at the spawn pose, inside the plateau");
  const halfX = INTERIOR.width / 2 - 0.5;
  const halfZ = INTERIOR.depth / 2 - 0.5;
  const corners = [
    { x: -halfX, z: -halfZ },
    { x: halfX, z: -halfZ },
    { x: -halfX, z: halfZ },
    { x: halfX, z: halfZ },
  ];
  const far = corners.reduce((best, c) =>
    Math.hypot(c.x - center.x, c.z - center.z) > Math.hypot(best.x - center.x, best.z - center.z) ? c : best,
  );
  // The walk rides the public player.teleport debug seam: if the seam's pose
  // contract moves this tier re-pins with it (DW-55 books its pitch-default
  // fix for Story 3.2).
  debug.player.teleport({ x: far.x, z: far.z, yaw: 0, pitch: 0 });
  pump(2);
  const row = rowFor(placement.volumeId);
  assert.ok(row.distanceM > nearDistance, "the walk is strictly farther from the source than the spawn pose");
  assert.ok(row.distanceM > HAZE_NEAR_M, `the far corner sits past the haze knee (${row.distanceM.toFixed(2)} m > ${HAZE_NEAR_M} m) on the authored room`);
  assert.ok(row.hazeFactor < 1, "haze strictly below 1 at the far pose -- the shipped frame() applies the gradient, not just ships the lines");
  assert.ok(row.hazeFactor >= HAZE_FLOOR && row.hazeFactor > 0, "never-zero at the executable tier: distant machines dim toward Room Black but never read dead (UX-DR17)");
  assert.equal(row.hazeFactor, hazeFactor(row.distanceM), "the far row is still the law over the walked distance (mutation: half the frame metric -> the far pose lands inside the plateau -> red here)");
  assert.equal(row.glowIntensity, CABINET_LIGHT_INTENSITY * row.pulseApplied * row.hazeFactor, "the product law holds at the far pose too");

  assert.equal(expectedBleed.length, 2 * pillars.length * 2 * cabinetPlacements.length, "the authored spill formula, census-driven (Story 3.9 re-anchor: TWO placements x 2 pillars x 2 relevant edges x 2 mounts — expectedBleed flatMaps the whole census, so the pin reads the census too; it went 8 -> 16 when the galaga row landed)");
  const bleed = bleedLights();
  assert.equal(bleed.length, expectedBleed.length, "the recorded boot rig graph holds every built bleed node");
  for (const a of expectedBleed) {
    const match = bleed.find((l) => Math.abs(l.position.x - a.x) < 1e-12 && Math.abs(l.position.z - a.z) < 1e-12 && Math.abs(l.position.y - spillMountY(a.mount)) < 1e-12);
    assert.ok(match, `a boot-built bleed node sits at the authored ${a.mount} anchor (${a.x}, ${a.z}) -- the frame ramps nodes that exist where the law mounts them`);
  }
  // Story 3.9 census-2 re-anchor: pair by BUILD ORDER, not by position.
  // spillAnchors is face-centred and source-distance-blind, so two sources
  // on the SAME side of a pillar share anchors exactly — B0 and B1 share the
  // back row's z, so a first-match-by-position loop grades one cabinet's
  // light by the other's row (pre-3.9 the census made that harmless).
  // buildSpillNodes nests placements-then-pillars, exactly like this list;
  // the frame ramps each node from its OWN source row (SpillNodeHandle.
  // volumeId), and the anchor-position asserts below keep the index pairing
  // honest instead of assumed.
  const paired = cabinetPlacements.flatMap((p) =>
    pillars.flatMap((v) => spillAnchors(placementGeometry(p.slotId).center, v).map((a) => ({ p, a }))),
  );
  assert.equal(paired.length, bleed.length, "the index pairing spans the whole recorded bleed tier");
  for (const [i, { p, a }] of paired.entries()) {
    const light = bleed[i]!;
    assert.ok(
      Math.abs(light.position.x - a.x) < 1e-12 && Math.abs(light.position.z - a.z) < 1e-12 && Math.abs(light.position.y - spillMountY(a.mount)) < 1e-12,
      `the ${String(i + 1)}th recorded bleed node sits at its ${p.slotId} ${a.mount} anchor (${a.x}, ${a.z}) -- the build-order pairing IS the mount law`,
    );
    assert.equal(light.color.getHex(), p.marqueeHue, "the bleed node is lit in its SOURCE cabinet's marquee family (mutation: hue the tier to p.hue in buildSpillNodes -> red here)");
    const pRow = rowFor(p.volumeId);
    assert.equal(light.intensity, SPILL_INTENSITY * pRow.pulseApplied * pRow.hazeFactor, `the frame writes ${p.slotId}'s OWN row's spill glow -- built dark at boot, lit from the SOURCE cabinet's numbers (AC2: the gradient carries into the pillar blind spots; Story 3.9: B0 and B1 read different haze at the walked pose, so the per-node product must ride the per-node SOURCE)`);
    assert.ok(light.intensity > 0, "the bleed tier is not inert at the executable tier");
  }
});

// --- Story 2.4 boot tier: settings ride every consumer at the executable
// tier (the spec's named consumer leg). The 2.3 tests above ran the room to
// control already; this block boots ONCE MORE only for the deep-link and
// identity legs. All of it is this file's own stub state: no :5173, no
// browser, no other suite. ---

const isPanel = (n: FakeUiElement): boolean => n.attrs?.get("data-panel") === "settings";
const panelCount = (list: FakeUiElement[]): number => list.filter(isPanel).length;

test("Story 2.4 boot tier (AC4/AC2): first visit boots the preset ON at the seeded value, the rows reach every consumer AT boot (master gain 1.0, camera CONSTRUCTED at FOV 60, vignette appended hidden), and the seed port is the local matchMedia read consulted exactly once", () => {
  assert.equal(debug.settings.state().stored, false, "first visit: seeded, NOT persisted until the first change (AC4 persist-on-change law, executed)");
  assert.equal(debug.settings.state().degraded, false, "the fake device store keeps the layer healthy (the port-throw degrade leg is settings.test.ts, where no localStorage global exists)");
  assert.equal(debug.settings.rows().preset, "low", "no OS reduced-motion signal -> seed `low` -> half bob (UX-DR20, executed at the consumer tier)");
  assert.deepEqual(boot1.media, ["(prefers-reduced-motion: reduce)"], "the seed port is the LOCAL matchMedia read, consulted exactly ONCE at boot-1 (AD-18: the bundle stays sealed; DW-62: read off the boot-1 snapshot — a later boot's media window is asserted in its own leg)");
  assert.equal(debug.audio.state().masterGain, 1, "master 100 -> gain 1.0 at boot: 2.1's graph byte-identity, executed");
  assert.equal(boot1.cameras[0]!.fov, 60, "the shipped camera is CONSTRUCTED at the row's FOV (the eager settings-before-camera boot order, executed — a default-boot room is byte-identical to 2.3)");
  const overlay = boot1.appended.find((n) => n.attrs?.get("data-overlay") === "vignette");
  assert.ok(overlay, "the vignette overlay exists at boot (created once by settings-ui)");
  assert.equal(overlay!.style.display, "none", "off by default (matrix vignette-off row)");
  assert.equal(overlay!.children.length, 0, "zero children");
  assert.equal(overlay!.textContent, "", "zero text");
  assert.equal(overlay!.listeners.size, 0, "zero listeners — pointer-events:none decoration, never interactive");
});

test("Story 2.4 boot tier (AC2): rows ride LIVE getters into the shipped consumers — a rebound table moves the walk to KeyQ (KeyW idles), the walk's bob amplitude is the low-preset half, and sensitivity 100 doubles the drag-look delta with no service rebuild", () => {
  debug.player.teleport({ x: 0, z: 0, yaw: 0, pitch: 0 });
  pump(1);
  debug.settings.commit({ binding: { forward: "KeyQ", back: "KeyS", left: "KeyA", right: "KeyD" } });
  const z0 = debug.player.state.z;
  fireWindow("keydown", { code: "KeyW", repeat: false });
  pump(4);
  assert.equal(debug.player.state.z, z0, "KeyW idles once rebound — the SHIPPED takeView maps through the settings table (replay currency unchanged)");
  fireWindow("keydown", { code: "KeyQ", repeat: false });
  pump(4);
  assert.ok(debug.player.state.z < z0, "KeyQ walks deeper into the room through the shipped chain (yaw 0 faces -Z, the three.js convention — interior is smaller z; a text-tier pin cannot show this)");
  assert.equal(debug.player.state.bobAmp, BOB_AMPLITUDE / 2, "the low preset's effective bob amplitude lands on player.step (UX-DR20 supersedes the 1.2 ±0.04 default)");
  fireWindow("keyup", { code: "KeyQ" });
  // The aim multiplier through the shipped drag path (silent fallback, no
  // lock granted: pointerLockElement stayed null the whole time).
  const yaw0 = debug.player.state.yaw;
  fireWindow("mousedown", { button: 0 });
  fireWindow("mousemove", { movementX: 20, movementY: 0 });
  fireWindow("mouseup", { button: 0 });
  pump(1);
  const d1 = debug.player.state.yaw - yaw0;
  assert.notEqual(d1, 0, "drag-look reaches yaw through the shipped input service at multiplier 1.0 (sens 50 = 1.0 identity)");
  debug.settings.commit({ sensitivity: 100 });
  const yaw1 = debug.player.state.yaw;
  fireWindow("mousedown", { button: 0 });
  fireWindow("mousemove", { movementX: 20, movementY: 0 });
  fireWindow("mouseup", { button: 0 });
  pump(1);
  // Tolerance, not equality: the law is yaw -= (dx * m) * MOUSE_SENSITIVITY,
  // so the 2x lands as fl(40*0.0035) while 2*d1 is 2*fl(20*0.0035) — 1 ulp
  // apart in binary. (20*2)*0.0035 would re-derive the expression instead.
  // (3.7: the DW-75 final rode in via core/tuning.ts — the number, not the law.)
  assert.ok(Math.abs(debug.player.state.yaw - yaw1 - 2 * d1) < 1e-12, "sensitivity 100 = exactly 2x the same physical delta (to float representation), landing through the LIVE getter (no rebuild — AD-7)");
  // Matrix "Look-source arrows", executed tier: panel down, source arrows —
  // a held arrow writes the SAME aim channel into yaw through the shipped
  // takeView (one channel, three producers; AD-26 replay shape unchanged).
  debug.settings.commit({ sensitivity: 50 });
  debug.settings.commit({ lookSource: "arrows" });
  const yaw2 = debug.player.state.yaw;
  fireWindow("keydown", { code: "ArrowLeft", repeat: false });
  pump(1);
  fireWindow("keyup", { code: "ArrowLeft" });
  assert.notEqual(debug.player.state.yaw, yaw2, "arrows mode turns the camera through the shipped chain (the arrow producer is real at the boot tier, not just the unit tier)");
});

// The pump clock adds one EXTRA loop tick every 50th pump (17 ms/pump over
// 1000/60 ms/tick: ticks = floor(1.02 * pump), doubling at pump %50 == 0).
// Cadence windows sit just after a boundary so exactly 8 single-tick pumps
// fall before the next double.
function alignCadence(): void {
  while (pumpsRun % 50 > 41) pump(1);
}

test("Story 2.4 boot tier (AC5): the calm row wraps the shipped tempo call site — +1 phase per loop tick at calm off, +1 per TWO ticks after the commit, pulse consumers keep running (liveness invisible, never dark)", () => {
  alignCadence();
  // The phase counter runs mod CABINET_PHASE_CYCLE_TICKS (cabinets.ts law) —
  // the window delta is read through the wrap so the pin holds at any phase
  // offset (the deltas 8 and 4 are far below the cycle; no aliasing).
  const dphase = (from: number): number => (debug.cabinets.phase - from + CABINET_PHASE_CYCLE_TICKS) % CABINET_PHASE_CYCLE_TICKS;
  const p0 = debug.cabinets.phase;
  pump(8);
  assert.equal(dphase(p0), 8, "calm off: the 1.4/2.3 cadence byte-unchanged (one phase tick per loop tick, exactly 8 loop ticks in the aligned window)");
  debug.settings.commit({ calmCabinets: true });
  alignCadence();
  const p1 = debug.cabinets.phase;
  pump(8);
  assert.equal(dphase(p1), 4, "calm ON: one phase tick per TWO loop ticks — the falsifier (a wrap advancing every tick) is red RIGHT HERE, executed off the loop record, not the text");
  assert.ok(debug.atmosphere[0]!.pulseApplied >= 0.7, "the pulse/glow consumers keep running on the slowed phase (AD-27 liveness)");
});

test("Story 2.4 boot tier (AC7): the literal walk-out — crossing the door plane outward mounts the same-document panel and releases the lock SILENTLY, the scheduler/seat see the visitor absent (the absence laws ARE the queue cost), and the panel's own slider/switch commits land on the LIVE camera, graph, and overlay", () => {
  // DW-62 (Story 2.8): the leg SELF-ARMS its settings (it used to ride the
  // live-getters leg's standing KeyQ rebound and arrows lookSource) and
  // reads only its own window of the body record — green solo, green in any
  // order — and it closes its own panel at the end, so the single
  // exit-view slot is never left taken for the next leg's crossing.
  debug.settings.commit({ binding: { forward: "KeyQ", back: "KeyS", left: "KeyA", right: "KeyD" }, lookSource: "arrows" });
  const appended0 = bodyAppended.length;
  const removed0 = bodyRemoved.length;
  const ownAppended = (): FakeUiElement[] => bodyAppended.slice(appended0);
  const ownRemoved = (): FakeUiElement[] => bodyRemoved.slice(removed0);
  const locks0 = exitPointerLockCalls;
  debug.player.teleport({ x: 0, z: 7, yaw: 0, pitch: 0 }); // past the street edge, inside the door gap
  let guard = 0;
  while (panelCount(ownAppended()) === 0 && guard < 20) {
    pump(1);
    guard += 1;
  }
  const root = ownAppended().find(isPanel);
  assert.ok(root, "crossing outward opened the exit view (the tick-pose detector executed — flip the door bit without this system and the walk-out matrix row is red)");
  assert.ok(exitPointerLockCalls > locks0, "pointer lock released silently — the exitPointerLock call is the whole announce (UX-DR18 posture)");
  pump(2);
  for (const c of debug.scheduler.state().cabinets) {
    assert.notEqual(c.occupancy, "visitor-seated", "no chair holds a visitor while the visitor is outside (the presence predicate reads tick pose)");
    assert.equal(c.queue.length, 0, "no claim survives the absence — the void/re-arm laws ARE the queue-position cost (no scheduler API was added)");
  }
  assert.equal(debug.seat.state().seated, false, "the chair law: empty while the visitor stands outside");
  // The panel is real DOM (settings-ui over the fake doc): fire its events.
  const nodes = [root!, ...collectTree(root!)];
  const master = nodes.find((el) => el.attrs.get("id") === "master");
  assert.ok(master, "the master slider exists in the mounted panel");
  master!.value = "40";
  master!.fire("input");
  assert.equal(debug.audio.state().masterGain, 0.4, "slider commit -> graph master gain settles v/100 LIVE (the applyRows seam, no reload)");
  assert.equal(JSON.parse(storeMap.get(SETTINGS_KEY)!).masterVolume, 40, "and it persisted to arcade.settings.v1 at once (matrix Slider-commit row)");
  const fovEl = nodes.find((el) => el.attrs.get("id") === "fov");
  fovEl!.value = "90";
  fovEl!.fire("input");
  assert.equal(boot1.cameras[0]!.fov, 90, "FOV commit lands on the LIVE camera instance (the construction-time 60 moved without any rebuild)");
  const vign = nodes.find((el) => el.attrs.get("id") === "vignette");
  vign!.fire("click");
  assert.equal(debug.settings.rows().vignette, true, "the switch commit flipped the row");
  const overlay = boot1.appended.find((n) => n.attrs?.get("data-overlay") === "vignette");
  assert.equal(overlay!.style.display, "block", "the overlay toggles DISPLAY ONLY (it carried zero text/children/listeners at boot)");
  // Review law (the page owns the keyboard while it is up): with the panel
  // mounted the LOOK channel is gated — arrows-mode arrows produce nothing,
  // a stray drag is consumed but never emitted — while MOVEMENT stays live
  // (crossing back is still the walk-in law, AC7). lookSource is "arrows"
  // from this leg's opening self-arm (DW-62), so the producer is armed.
  const zGate = debug.player.state.z;
  const yawGate = debug.player.state.yaw;
  fireWindow("keydown", { code: "ArrowLeft", repeat: false });
  fireWindow("mousedown", { button: 0 });
  fireWindow("mousemove", { movementX: 30, movementY: 0 });
  fireWindow("mouseup", { button: 0 });
  pump(2);
  fireWindow("keyup", { code: "ArrowLeft" });
  assert.equal(debug.player.state.yaw, yawGate, "arrows navigate the page, never the camera, while the panel is up (mutation: drop the lookEnabled wiring in main.ts -> yaw moves, red here)");
  fireWindow("keydown", { code: "KeyQ", repeat: false }); // this leg's own self-armed rebound (DW-62)
  pump(1);
  fireWindow("keyup", { code: "KeyQ" });
  assert.ok(debug.player.state.z < zGate, "MOVEMENT stays live under the look gate — the walk-back close law is executable from the page");
  // DW-62: the leg CLOSES its own panel (the walk-in crossing) so it ends
  // with the exit view shut — a solo run and the next leg's self-armed
  // outward crossing both start clean.
  debug.player.teleport({ x: 0, z: 5.9, yaw: 0, pitch: 0 }); // the dead-band's close side
  pump(2);
  assert.equal(panelCount(ownAppended()), 1, "this leg mounted exactly one panel in its window");
  assert.equal(panelCount(ownRemoved()), 1, "the inward crossing closed it (AC7) — the walk-out leg ends with the exit view CLOSED");
});

test("Story 2.4 boot tier (AC7): crossing back closes the panel; re-crossing re-mounts it lazily; Back-to-the-arcade returns the visitor to ENTRY_SPAWN in the SAME document — identity intact, no navigation, the loop never stopped", () => {
  // DW-62 (Story 2.8): the WHOLE arc self-arms — this leg performs its own
  // outward crossing first (it no longer rides the walk-out leg's open
  // panel), then runs the out / in / out / Back sequence on its OWN window
  // of the body record. Green solo, green in any file order; every count is
  // a delta inside that window.
  debug.settings.commit({ binding: { forward: "KeyQ", back: "KeyS", left: "KeyA", right: "KeyD" }, lookSource: "arrows" });
  const appended0 = bodyAppended.length;
  const removed0 = bodyRemoved.length;
  const ownAppended = (): FakeUiElement[] => bodyAppended.slice(appended0);
  const ownRemoved = (): FakeUiElement[] => bodyRemoved.slice(removed0);
  debug.player.teleport({ x: 0, z: 7, yaw: 0, pitch: 0 }); // outward — the arc starts here
  let guard = 0;
  while (panelCount(ownAppended()) === 0 && guard < 20) {
    pump(1);
    guard += 1;
  }
  assert.equal(panelCount(ownAppended()), 1, "the self-armed outward crossing mounted this leg's first panel");
  debug.player.teleport({ x: 0, z: 5.9, yaw: 0, pitch: 0 }); // at the door's inner face (the dead-band's close side)
  pump(2);
  assert.equal(panelCount(ownRemoved()), 1, "crossing inward closed it — no panel overlays in-room control (AC7)");
  const vidBefore = debug.storage.visitorId();
  debug.player.teleport({ x: 0, z: 7, yaw: 0, pitch: 0 });
  guard = 0;
  while (panelCount(ownAppended()) < 2 && guard < 20) {
    pump(1);
    guard += 1;
  }
  assert.equal(panelCount(ownAppended()), 2, "the second crossing re-mounted a FRESH panel (lazy mount, old one unmounted)");
  const root2 = ownAppended().filter(isPanel)[1]!;
  const back = collectTree(root2).find((el) => el.textContent === "Back to the arcade");
  assert.ok(back, "the Back control carries the mockup's words (copy law, executed)");
  // Review law (the pending capture is page-scoped): a rebind capture left
  // pending is CANCELLED at close — its keydown listener must never
  // outlive the page that armed it, and a cancelled capture commits
  // nothing.
  const rebindBtn = collectTree(root2).find((el) => el.attrs.has("data-rebind"));
  assert.ok(rebindBtn, "the Rebind control exists in the mounted panel (the glue's capture seam)");
  // Round-2 review (Rule 19): the "one capture pending at a time" law is
  // pinned in BOTH directions, and Escape's cancel is pinned at all — until
  // now only the close-arm cancel leg existed.
  const fwdRebind = collectTree(root2).find((el) => el.attrs.get("data-rebind") === "forward");
  const backRebind = collectTree(root2).find((el) => el.attrs.get("data-rebind") === "back");
  assert.ok(fwdRebind && backRebind, "each verb row carries its OWN Rebind control (per-verb capture seam)");
  const bindingA = { ...debug.settings.rows().binding };
  backRebind.fire("click"); // arms the back capture…
  fwdRebind.fire("click"); // …arming forward CANCELS it — only ONE capture stands (mutation: delete the pendingCapture() cancel line in captureKey -> the stale back listener also answers KeyV -> back (or the collision-guarded merge) reddens here)
  fireWindow("keydown", { code: "KeyV", repeat: false });
  fireWindow("keyup", { code: "KeyV" });
  assert.deepEqual(debug.settings.rows().binding, { ...bindingA, forward: "KeyV" }, "the cancelled capture never binds its verb; the NEWEST capture commits (KeyV was free; forward moves, back does not)");
  // Escape cancels the armed capture: no commit, and the row repaints.
  fwdRebind.fire("click");
  const bindingB = JSON.stringify(debug.settings.rows().binding);
  fireWindow("keydown", { code: "Escape", repeat: false });
  fireWindow("keyup", { code: "Escape" });
  assert.equal(JSON.stringify(debug.settings.rows().binding), bindingB, "Escape CANCELS a pending capture — no verb moves (mutation: reply e.code for Escape as well -> forward rebinds to Escape, red here)");
  rebindBtn.fire("click");
  const binding0 = JSON.stringify(debug.settings.rows().binding);
  back!.fire("click"); // close while the capture is STILL pending
  assert.equal(JSON.stringify(debug.settings.rows().binding), binding0, "closing with a capture pending commits nothing (mutation: drop the pendingCapture() call in closeExitView -> KeyZ below binds forward, red)");
  fireWindow("keydown", { code: "KeyZ", repeat: false });
  fireWindow("keyup", { code: "KeyZ" });
  pump(1);
  assert.equal(JSON.stringify(debug.settings.rows().binding), binding0, "and no stale capture listener survives the unmount to answer a later key");
  assert.deepEqual(
    { x: debug.player.state.x, z: debug.player.state.z },
    { x: ENTRY_SPAWN.x, z: ENTRY_SPAWN.z },
    "Back re-enters at the authored spawn (the teleport seam — no claim restored: the absence laws already ran)",
  );
  assert.equal(panelCount(ownRemoved()), 2, "panel gone — same document throughout (a reload would have reset the identity service; it did not)");
  assert.equal(debug.storage.visitorId(), vidBefore, "the session identity is UNCHANGED across the whole exit/re-enter arc — nothing reloaded");
  pump(2);
  assert.equal(debug.entry.phase(), "control", "the entry beat stayed control (it kept ticking behind the panel, never re-run)");
  assert.ok(debug.loop.tickCount > 0, "the room never stopped ticking");
});

// --- DW-24 (Story 2.8): the EXECUTED camera-basis tier -----------------------
// The shim camera is a REAL three PerspectiveCamera (the shim is unchanged),
// so main.ts's per-frame camera.rotation.set lands on a real Euler readable
// here. Big drags ride the SHIPPED input path (the exact mousedown /
// mousemove{movementX}/mouseup shape 2.4's drag leg uses — no lock granted),
// pump past cumulative yaw beyond four full turns, and hammer dy into both
// pitch clamps on alternate drags. At EVERY pumped frame the live Euler
// keeps |rotation.x| <= PITCH_LIMIT with order YXZ. The owner-reported
// browser flip stays labelled unreproduced at this tier (its repro tier is
// the Epic 3 harness + the lead's smoke); what closes DW-24 is the missing
// falsifiable pin: swapping the rotation.set ARGUMENT ORDER in core/main.ts
// (yaw into .x) puts values up to ±pi into rotation.x and reddens the band
// asserts below immediately.

test("DW-24 boot tier (executed, Story 2.8): twelve half-turn drags past cumulative 4 full turns with dy hammered into both clamps alternately — at every pumped frame the live camera's real Euler keeps |rotation.x| <= PITCH_LIMIT and order YXZ", () => {
  debug.player.teleport({ x: ENTRY_SPAWN.x, z: ENTRY_SPAWN.z, yaw: 0, pitch: 0 });
  pump(1);
  const cam = boot1.cameras[0]!;
  assert.equal(cam.rotation.order, "YXZ", "the camera basis law (main.ts camera.rotation.order) holds on the executed camera before the sweep");
  const halfTurnPx = Math.round(Math.PI / MOUSE_SENSITIVITY); // one half-turn of yaw per drag
  const hammerPx = Math.round((4 * PITCH_LIMIT) / MOUSE_SENSITIVITY); // blows pitch past either clamp in ONE step
  for (let i = 0; i < 12; i++) {
    const dx = -halfTurnPx;
    const dy = i % 2 === 0 ? -hammerPx : hammerPx;
    fireWindow("mousedown", { button: 0 });
    fireWindow("mousemove", { movementX: dx, movementY: dy });
    fireWindow("mouseup", { button: 0 });
    pump(1); // the loop's player.step consumes the aim, THEN frame() writes the camera from state (rAF registration order)
    const s = debug.player.state;
    assert.ok(Math.abs(s.pitch) <= PITCH_LIMIT, `player pitch ${String(s.pitch)} left the ±85° band at drag ${String(i + 1)}`);
    assert.ok(s.yaw >= -Math.PI && s.yaw < Math.PI, `player yaw ${String(s.yaw)} left [-pi, pi) at drag ${String(i + 1)}`);
    assert.ok(Math.abs(cam.rotation.x) <= PITCH_LIMIT + 1e-9, `the live camera's pitch Euler ${String(cam.rotation.x)} exceeded ±85° at drag ${String(i + 1)} — the floor-slam shape DW-24 reports (mutation: camera.rotation.set(yaw, pitch, 0) in core/main.ts lands yaw up to ±pi in .x — red here)`);
    assert.ok(cam.rotation.y >= -Math.PI && cam.rotation.y < Math.PI, `the live camera's yaw Euler ${String(cam.rotation.y)} left [-pi, pi) at drag ${String(i + 1)}`);
  }
  assert.ok(Math.abs(Math.abs(cam.rotation.x) - PITCH_LIMIT) < 1e-9, "the sweep ends pinned ON a clamp — both clamp branches drove the EXECUTED camera, not just the law (the falsifier of the four-turn claim: the per-frame band above holds at every drag, and this proves the last drag drove a real clamp)");
  assert.equal(cam.rotation.order, "YXZ", "the basis order survived the whole sweep");
  // leave the fixture the way the later legs expect it: authored spawn,
  // level view, exit view untouched (closed by the legs above).
  debug.player.teleport({ x: ENTRY_SPAWN.x, z: ENTRY_SPAWN.z, yaw: 0, pitch: 0 });
  pump(1);
});

// --- DW-62 (Story 2.8): the hermetic boot seam -------------------------------
// The 2.5 baseline-slice idiom (appended0) generalized to every shared
// record: bootWith() takes counter BASELINES around a fresh
// ./main.ts?gapfill-<n>-<seam> re-import and returns live WINDOWS of that
// boot's appends/removals/cameras/lights/matchMedia-calls and its
// pointer-lock delta, plus its own debug handle (unchanged from pre-boot
// when the boot fails). No leg reads live indices or absolute counters
// anymore; each boot leg passes SOLO by name-pattern and in any file order.
// arm/clean bracket the throw/probe seams so they are disarmed even when an
// assertion reds mid-leg.
interface Boot {
  debug: Record<string, any>;
  debugBefore: Record<string, any>;
  appended(): FakeUiElement[];
  removed(): FakeUiElement[];
  cameras(): ShimCamera[];
  lights(): LightRec[];
  media(): string[];
  locksDelta(): number;
}
let bootSeq = 0;
async function bootWith(seam: string, opts?: { arm?: () => void; clean?: () => void }): Promise<Boot> {
  const appended0 = bodyAppended.length;
  const removed0 = bodyRemoved.length;
  const cameras0 = shim.camerasBuilt.length;
  const lights0 = shim.pointLightsBuilt.length;
  const media0 = matchMediaQueries.length;
  const locks0 = exitPointerLockCalls;
  const debugBefore = (globalThis as Record<string, any>).window.arcadeDebug;
  bootSeq += 1;
  try {
    opts?.arm?.();
    await import(`./main.ts?gapfill-${String(bootSeq)}-${seam}`);
  } finally {
    opts?.clean?.();
  }
  return {
    debug: (globalThis as Record<string, any>).window.arcadeDebug,
    debugBefore,
    appended: () => bodyAppended.slice(appended0),
    removed: () => bodyRemoved.slice(removed0),
    cameras: () => shim.camerasBuilt.slice(cameras0),
    lights: () => shim.pointLightsBuilt.slice(lights0),
    media: () => matchMediaQueries.slice(media0),
    locksDelta: () => exitPointerLockCalls - locks0,
  };
}

// Settings X — the stored payload the deep-link and AC5 legs commit
// THEMSELVES (DW-62: boot-2 no longer rides boot-1's walk-out commits).
// A fixed non-default payload (KeyV rebound, sens 50, master 40, FOV 90,
// vignette ON, calm ON); every pin below reads only these values (master 40
// -> gain 0.4, FOV 90 -> the recorded constructor argument, vignette true ->
// the overlay boots on), independent of any other leg having run first.
const settingsX: SettingsRows = {
  ...defaults(),
  sensitivity: 50,
  lookSource: "arrows",
  binding: { forward: "KeyV", back: "KeyS", left: "KeyA", right: "KeyD" },
  masterVolume: 40,
  preset: "low",
  fov: 90,
  vignette: true,
  calmCabinets: true,
};

test("Story 2.4 boot tier (AC4/AC7): #settings at load boots STRAIGHT into the exit view over the still-ticking entry beat, and the return visit rides the stored rows verbatim — the seed port is NEVER consulted again, the stored FOV feeds camera CONSTRUCTION, and the stored vignette boots ON", async () => {
  // DW-62: this leg PRE-WRITES its own stored payload (settings X) and
  // reads only its own boot window + deltas — every old absolute
  // (panelCount===3, camerasBuilt.length===2, matchMedia length===1,
  // bodyAppended index picks) is now a window count. Green solo, green
  // reversed.
  setLocationStub("#settings");
  storeMap.set(SETTINGS_KEY, encodeRows(settingsX));
  const b2 = await bootWith("settings-at-load");
  setLocationStub(""); // DW-62 hygiene: the global hash stub is consumed by the boot hook AT IMPORT — restore it right away so no later leg inherits "#settings" (the skip leg's hash pin must not depend on an unrelated leg resetting the stub)
  const d2 = b2.debug;
  assert.notEqual(d2, b2.debugBefore, "the deep-link boot published a NEW arcadeDebug handle (a fault-contained boot leaves the PREVIOUS boot's handle — the deepEqual below is the content pin; this guard is the reachability pin)");
  assert.deepEqual(d2.settings.rows(), settingsX, "return visit: the stored payload rides verbatim (the matrix Return-visit row, executed across a real module re-import — the payload is THIS leg's pre-write, not boot-1's residue)");
  assert.equal(d2.settings.state().stored, true, "the deep-link boot is a RETURN visit, not a seed (AC4, executed)");
  assert.equal(b2.media().length, 0, "...and the seed port was NEVER consulted again on this boot (AC4's never-re-seed law, executed — boot-scoped media window, not the global counter)");
  assert.equal(panelCount(b2.appended()), 1, "the panel is UP AT BOOT — no walk needed (the hash hook, executed over the street/entry context; counted inside THIS boot's window)");
  assert.equal(d2.sitePage.state(), "open", "2.5 matrix #settings-at-load row: the site page AND the settings panel are both open at load — the panel above, later DOM order (the deep-link page is this boot's, mounted before the hash hook ran)");
  const page2 = b2.appended().find((n) => n.attrs?.get("data-page") === "site")!;
  assert.ok(page2 != null && b2.appended().indexOf(page2) < b2.appended().indexOf(b2.appended().filter(isPanel).at(-1)!), "2.5: this boot's page mounted BEFORE its deep-linked panel (mutation: mount the page after bootArcade and the panel precedes it — order reddens here and at the glue tier)");
  const cams2 = b2.cameras();
  assert.equal(cams2.length, 1, "the deep-link boot constructed exactly one camera (boot-scoped — the old absolute camerasBuilt.length===2 pinned arrival order, not the law)");
  assert.equal(cams2[0]!.ctorFov, settingsX.fov, "the RETURN-VISIT FOV feeds camera CONSTRUCTION — the recorded CONSTRUCTOR argument, not the post-apply live scalar (mutation: build the camera at hardcoded 60 in main.ts -> red here; applyRows alone never satisfies this)");
  assert.equal(cams2[0]!.fov, settingsX.fov, "and the live camera carries it after boot too (the boot applyRows leg)");
  const overlays = b2.appended().filter((n) => n.attrs?.get("data-overlay") === "vignette");
  assert.equal(overlays.length, 1, "one overlay in this boot (mount-once, never per panel)");
  assert.equal(overlays[0]!.style.display, "block", "the stored vignette=true rides applyRows AT boot onto THIS boot's overlay (the row was pre-written by this leg)");
  // Round-2 review (Rule 19): the STORED non-default master row must be
  // observed on the second graph — boot 1's 1.0 leg equals the manager's
  // own MASTER_GAIN_DEFAULT and cannot distinguish the boot call's
  // argument; until now the boot application rode only the main-glue text
  // pin. (Mutation: compute both boot sites from masterVolume 100 instead
  // of the stored 40 -> red here; the text pin co-reds, honestly.)
  assert.equal(d2.audio.state().masterGain, 0.4, "the stored master row (40, pre-written into the device store BY THIS LEG) boots onto the NEW graph at v/100 — the eager boot application executed, not just text-pinned");
  pump(6);
  assert.ok(d2.loop.tickCount > 0, "the loop ticks BEHIND the panel from load (matrix #settings row — the room never waits for the page)");
  assert.notEqual(d2.entry.phase(), "control", "the entry beat is still mid-run behind the panel (6 pumps = ~100 ms of fake clock)");
  assert.equal(panelCount(b2.removed()), 0, "the panel stays up while the visitor (at spawn) has not crossed");
  assert.ok(b2.locksDelta() > 0, "the deep-link open released the lock too (same code path as the walk-out)");
  // Review law (BH-1/EH-2): the spawn pose (5.6) sits inside the door's
  // close side — the CLOSE arm must be gated on an ACTUAL outward crossing,
  // or the detector tick-closes the panel the visitor opened by DEEP LINK.
  let entryGuard = 0;
  while (d2.entry.phase() !== "control" && entryGuard < 500) {
    pump(1);
    entryGuard += 1;
  }
  assert.equal(d2.entry.phase(), "control", "the entry beat still completes behind the deep-linked panel");
  assert.equal(panelCount(b2.removed()), 0, "the deep-linked panel SURVIVES the control handover (mutation: drop the openedByCrossing arm in the close condition -> the spawn pose tick-closes it, red here; the entry dolly is view-side, so the phase gate above is defensive — the text tier pins that guard)");
});

test("Story 2.4 boot tier (AC5): accommodations never fork a run — a self-booted instance X under settings X and a self-booted instance Y under settings Y (same authored seed, equal pump-age windows) produce byte-identical stateHash sequences", async () => {
  // DW-62: BOTH boots belong to this leg. It pre-writes its own settings X,
  // boots X, drives X to control + warm + sample; boots Y fresh, commits Y,
  // and repeats at an IDENTICAL pump-age from Y's own boot. The every-50th
  // pump double tick lands on the same sample in both loops because both
  // loops have burned exactly the same number of pumps since their own
  // boots — boot2AtPump and the age-index arithmetic are gone.
  setLocationStub("");
  storeMap.set(SETTINGS_KEY, encodeRows(settingsX));
  const bx = await bootWith("ac5-settings-X");
  assert.notEqual(bx.debug, bx.debugBefore, "the X boot published a NEW arcadeDebug handle (a fault-contained boot leaves the previous handle — the settingsX rows / sequence pins below are the content checks)");
  const instX = bx.debug.instances.get("moon-patrol");
  assert.ok(instX, "the X boot attached the registry game instance (the instances leg reads the LIVE guarded map)");
  const K = 120;
  const warm = 60;
  let gX = 0;
  while (bx.debug.entry.phase() !== "control" && gX < 500) {
    pump(1);
    gX += 1;
  }
  assert.equal(bx.debug.entry.phase(), "control", "the X boot reached control (the cabinet runtime advances the instance on every loop tick)");
  pump(warm);
  const seqX: string[] = [];
  for (let i = 0; i < K; i += 1) {
    pump(1);
    seqX.push(instX.stateHash());
  }
  const by = await bootWith("ac5-settings-Y");
  assert.notEqual(by.debug, by.debugBefore, "the Y boot published a NEW arcadeDebug handle (a fault-contained boot leaves the previous handle — the committed-rows assertion below is the content check)");
  by.debug.settings.commit({
    preset: "off",
    sensitivity: 25,
    fov: 110,
    masterVolume: 7,
    calmCabinets: false,
    vignette: false,
    binding: { forward: "KeyM", back: "KeyN", left: "KeyH", right: "KeyJ" },
  });
  assert.notEqual(by.debug.settings.rows().sensitivity, bx.debug.settings.rows().sensitivity, "the windows really run under different rows (X: sens 50 / Y: sens 25 — the falsifier: a settings change that mutates game state is red below)");
  const instY = by.debug.instances.get("moon-patrol");
  assert.ok(instY, "the Y boot attached the same-seed instance (the SAME generated registry module — the authored seed is shared)");
  let gY = 0;
  while (by.debug.entry.phase() !== "control" && gY < 500) {
    pump(1);
    gY += 1;
  }
  assert.equal(by.debug.entry.phase(), "control", "the Y boot reached control too");
  assert.equal(gX, gY, "both boots burned the SAME pump count to control — equal pump-age replaces boot2AtPump (equal age means equal loop-tick schedules, the every-50th double landing identically)");
  pump(warm);
  const seqY: string[] = [];
  for (let i = 0; i < K; i += 1) {
    pump(1);
    seqY.push(instY.stateHash());
  }
  assert.notEqual(seqX[0], seqX[K - 1], "the sim ADVANCED during the window (a frozen comparison would pass vacuously)");
  for (let i = 0; i < K; i += 1) {
    assert.equal(seqY[i], seqX[i], `sample ${String(i)} (pump-age ${String(gY + warm + i + 1)}): settings Y forked the seeded run (AC5 — accommodations are device-layer, never replay currency; AD-26)`);
  }
});

// --- Story 2.5 boot tier: the site page legs. DW-62: the page-order and
// skip/entry legs read BOOT-1's SNAPSHOT (boot1.appended) — the old
// `page1 = bodyAppended[0]` live index is gone — and the skip/entry leg
// closes the panel it opens, leaving boot-1's exit-view slot shut for every
// other leg's self-armed crossing. The probe-fail and throw-seam legs boot
// through bootWith() with their seams armed/cleaned around their own boot.
// All of it is this file's own stub state. ---

const b1page = boot1.appended[0]!;
const b1canvas = boot1.appended[1]!;
const b1vign = boot1.appended.find((n) => n.attrs?.get("data-overlay") === "vignette")!;

// 3.7 (DW-65): the renderer canvas IN the body record is the three shim's
// own domElement object (appended by identity — the 2.5 page-vs-canvas tag
// law), so its focus recorder lives outside the FakeUiElement shape. Read
// it through a narrow cast instead of growing the fake class.
function canvasFocusCalls(el: FakeUiElement): number {
  return (el as unknown as { focusCalls?: number }).focusCalls ?? 0;
}

test("Story 2.5 boot tier (AC1/AC2, default-boot legs): boot-1's page is the boot's FIRST body append (page, canvas, vignette order), bootArcade ran normally behind it (boot-1's camera is in the snapshot), and the renderer canvas carries the recorded entry label — role=img + aria-label equal to CANVAS_LABEL, plus 3.7's DW-65 tabindex=-1 (shim attribute recorder)", () => {
  assert.equal(b1page.attrs?.get("data-page"), "site", "the site-page root is boot-1's FIRST body append — mounted by bootSite() before the renderer exists, so every later surface paints above it (DW-62: read off the boot-1 snapshot, never the live record)");
  assert.equal(b1canvas.tag, "canvas", "the renderer canvas is appended AFTER the page (boot-1's own surface stack — the 2.4 body order re-pins with the page at its head)");
  assert.equal(b1canvas.attrs?.get("role"), "img", "AC2/UX-DR22: role=img SET on the renderer's own element (shim setAttribute recorder — without the recorder boot throws on the label line and arcadeDebug stays undefined)");
  assert.equal(b1canvas.attrs?.get("aria-label"), CANVAS_LABEL, "the aria-label is the single exported constant's value, recorded at construction (mutation: drop the setAttribute line and the record is empty — red here)");
  assert.equal(b1canvas.attrs?.get("tabindex"), "-1", "DW-65 (Story 3.7): the canvas joins the recorded attribute set with tabindex=-1 — OUT of the Tab ring (a game canvas is not a tab stop), reachable only by the programmatic focus the entry click performs (the executed landing is the entry leg's); mutation: drop the setAttribute line and the attr is never recorded");
  assert.equal(boot1.cameras.length, 1, "supported boot: bootArcade ran normally behind the page — boot-1's own camera is in the snapshot (the page-open-then-dismissed half is the skip/entry leg's; the open-AT-LOAD half the deep-link leg's — no leg asserts a page state another leg may have moved)");
  const vignIdx = boot1.appended.findIndex((n) => n.attrs?.get("data-overlay") === "vignette");
  assert.ok(vignIdx > 1, "the vignette overlay mounted ABOVE page+canvas in boot-1's own stack — panels join later, above everything, pinned per-leg by the walk-out/skip window counts and the skip leg's vignette-below-panel order pin (DW-62: boot-1's BOOT mounts no panel, so no live panelIdx)");
});

test("Story 2.5 boot tier (AC1 + Rule 1 Integration): the skip link reaches the REAL openExitView — a settings panel joins the body record ABOVE the page, the fake hash never moves, the page stays open behind — and the entry click dismisses the page through one idempotent body removal without disturbing the entry phase", () => {
  const nodes = [b1page, ...collectTree(b1page)];
  const skip = nodes.find((el) => el.attrs.get("href") === "#settings");
  assert.ok(skip, "the skip link exists in the mounted page at the boot tier");
  const panels0 = panelCount(bodyAppended);
  const removedPanels0 = panelCount(bodyRemoved);
  const appended0 = bodyAppended.length;
  const locks0 = exitPointerLockCalls;
  const removed0 = bodyRemoved.length;
  const prevented0 = preventDefaultCalls;
  skip.fire("click", {});
  assert.equal(preventDefaultCalls, prevented0 + 1, "the module prevented the default hash jump (never a reload, never a hash clear — the 2.4 BH-9 posture, executed)");
  assert.equal((globalThis as Record<string, any>).location.hash, "", "the stub hash never changed — the hash is read-only at this tier; the preventDefault pin above is the mechanism");
  assert.equal(panelCount(bodyAppended), panels0 + 1, "the REAL openExitView ran — a settings panel is in the body record (the skip seam drives the shipped path, not a mock handler)");
  assert.ok(exitPointerLockCalls > locks0, "the open is the shipped path (silent lock release)");
  assert.ok(bodyAppended.indexOf(b1page) < bodyAppended.length - 1, "the panel sits AFTER the page in DOM order — it paints above it (Decided-in-stage 6)");
  assert.equal(debug.sitePage.state(), "open", "the page stays open behind the panel (matrix Skip-link row; closing settings returns to the page)");
  assert.equal(bodyRemoved.length, removed0, "opening the panel removed nothing (same-document, no reload)");
  const entry = nodes.find((el) => el.attrs.get("data-entry") === "enter");
  assert.ok(entry, "the entry control exists at the boot tier");
  const focus0 = canvasFocusCalls(b1canvas);
  entry.fire("click");
  assert.equal(bodyRemoved.filter((n) => n === b1page).length, 1, "dismissal is exactly one body.removeChild of the page root (the page controller's own removal)");
  assert.equal(canvasFocusCalls(b1canvas), focus0 + 1, "DW-65 (Story 3.7, executed): the SAME click lands focus on the renderer canvas through the shipped onEnter — the page hands the visitor a focused, pointer-ready room (the canvas is tabindex=-1: programmatic focus works, Tab never stops there; mutation: delete the bootCanvas?.focus() call and the recorder stays at focus0 while the removal pin above stays green)");
  assert.equal(debug.sitePage.state(), "closed");
  entry.fire("click");
  assert.equal(bodyRemoved.filter((n) => n === b1page).length, 1, "the second click no-ops (close() is guarded; the control is gone with the root anyway)");
  assert.equal(canvasFocusCalls(b1canvas), focus0 + 2, "the fake tier keeps the detached control clickable, so the second click re-fires onEnter — focus re-lands on the SAME canvas (harmless; the shipped close-guard keeps it idempotent, and the real DOM never lets a detached control click — the browser tier's DW-65 leg in tools/l2-audit.mjs witnesses the single landing)");
  assert.equal(debug.entry.phase(), "control", "dismissal never disturbs the entry phase — the beat was never gated (Decided-in-stage 1; entry.ts stays byte-preserved)");
  assert.ok(!bodyRemoved.includes(b1canvas), "boot-1's canvas was never removed on the supported boot (DW-62: scoped to boot-1's OWN canvas — the canvas handoff belongs to the failure boots and is asserted in their own legs)");
  // DW-62: leave boot-1's exit view CLOSED — close the skip-opened panel
  // through its own Back control (the tick detector never closes a skip
  // opening — the openedByCrossing law), so a solo run and every other
  // leg's self-armed outward crossing both start with the slot free. The
  // window is the CAPTURED-LENGTH slice (the baseline idiom the other legs
  // use): panelCount is not a record index — slicing it in lands the Back
  // fire on an earlier leg's already-closed panel and leaves THIS leg's
  // panel open (the removal delta still reads +1 either way — a green that
  // lies in every subset run that precedes a panel).
  const panel1 = bodyAppended.slice(appended0).find(isPanel)!;
  assert.ok(
    bodyAppended.indexOf(b1vign) < bodyAppended.indexOf(panel1),
    "the panel THIS leg opened joins ABOVE the vignette overlay — panels paint over every boot surface (DW-62 re-pin of the 2.5 stacking law inside boot-1's own stack; mutation: mount the vignette overlay last and the panel lands beneath it — red here)",
  );
  const back = collectTree(panel1).find((el) => el.textContent === "Back to the arcade");
  assert.ok(back, "the skip-opened panel carries its Back control (the same-document return seam)");
  back!.fire("click");
  pump(1);
  assert.equal(panelCount(bodyRemoved) - removedPanels0, 1, "the panel THIS leg opened is closed by its own Back — the leg leaves the exit view SHUT");
});

test("Story 2.5 boot tier (AC3 falsifier leg): with the webgl2 answer null, bootArcade NEVER runs — the boot appends exactly ONE node (the page, showing the failure block), ZERO canvases, leaves window.arcadeDebug untouched, wires exactly one reload listener, and the failure page carries no skip link", async () => {
  // DW-62: self-booted through bootWith — the seam is armed/cleaned around
  // THIS boot only (every other boot in the process keeps the supported
  // answer even when a pin here reds), and every counter below is this
  // boot's own window or delta. Green solo by name-pattern.
  setLocationStub("");
  const reloads0 = reloadCalls;
  const b = await bootWith("site-fail", {
    arm: () => {
      webgl2Mode = "null";
    },
    clean: () => {
      webgl2Mode = "truthy";
    },
  });
  const added = b.appended();
  assert.equal(added.length, 1, "the failing boot appends EXACTLY ONE body node: the site page (mutation: drop the probe gate and bootArcade runs — canvas + vignette appear and this reddens)");
  assert.equal(added.filter((n) => n.tag === "canvas").length, 0, "ZERO canvases appended by the probe-fail boot — the entry never half-loads (mutation: move the gate after bootArcade and bootArcade's renderer canvas appears)");
  assert.equal(b.debug, b.debugBefore, "window.arcadeDebug is UNCHANGED — this boot never reached its assignment (bootArcade is the only arcadeDebug assignment site, so the pre-boot handle is proven unchanged by identity: earlier supported boots legitimately own it)");
  const page = added[0]!;
  assert.equal(page.attrs.get("data-page"), "site", "the failure page IS the site page (the failure block lands on the page, not on a painted canvas)");
  const nodes = [page, ...collectTree(page)];
  const texts = nodes.map((n) => n.textContent);
  assert.ok(texts.includes("The arcade didn't open."), "WORKBENCH_HEADING present ON the page (imported constant — Decided-in-stage 2)");
  assert.ok(texts.includes("Needs a modern desktop browser with 3D support"), "the UX-DR15 pre-canvas sentence present");
  assert.ok(texts.includes("Reload."), "the Reload action (imported WORKBENCH_ACTION)");
  const reloadBtns = nodes.filter((el) => el.attrs.has("data-reload"));
  assert.equal(reloadBtns.length, 1);
  assert.equal(reloadBtns[0]!.listeners.get("click")?.length, 1, "exactly one reload listener (AC3, executed tier)");
  reloadBtns[0]!.fire("click");
  assert.equal(reloadCalls, reloads0 + 1, "the glue's onReload reaches the location stub's reload recorder (the page module itself never names the primitive — workbench's injected-reload idiom)");
  assert.equal(nodes.filter((el) => el.attrs.get("href") === "#settings").length, 0, "the failure block carries NO skip link — the settings seam is unreachable on an unsupported boot (openSettingsHook stays its safe default)");
  assert.equal(nodes.filter((el) => el.attrs.has("data-entry")).length, 0, "and no entry control behind a failed boot");
});

test("Story 2.5 boot tier (matrix 'Boot throw after append' row, executed): a boot-phase fault AFTER the canvas append hands the failure to the page — the catch's removeCanvas-first ordering drops the appended canvas (body canvas count never exceeds 1 on this path), the page carries the failure block, and window.arcadeDebug stays its pre-boot value", async () => {
  // The shim seam throws at the FIRST PointLight construction — the room's
  // lights build only after main.ts appended the renderer canvas, so this
  // boot has a live canvas in the body when the catch runs (the 1.9 every-
  // path fault shape, now executed rather than substring-pinned).
  // DW-62: bootWith brackets the seam (disarmed even on a red pin, or later
  // boots inherit the fault) and every record below is this boot's window.
  setLocationStub("");
  const b = await bootWith("throw-after-append", {
    arm: () => {
      (globalThis as Record<string, unknown>).__threeShimThrow = "after-append"; // the shim seam: throw at the first room light
    },
    clean: () => {
      delete (globalThis as Record<string, unknown>).__threeShimThrow;
    },
  });
  const added = b.appended();
  const page = added[0]!;
  assert.equal(page.attrs.get("data-page"), "site", "the boot mounts the page first (the probe answers supported — the fault lands later)");
  assert.equal(added.filter((n) => n.tag === "canvas").length, 1, "exactly one canvas APPENDED on this boot — the append is the receipt the catch hands back");
  assert.equal(added.filter((n) => n.tag === "canvas").filter((n) => b.removed().includes(n)).length, 1, "that very canvas was REMOVED via the page controller (mutation: reorder the catch to showFailure BEFORE removeCanvas and a throwing failure-block build would strand the canvas — here the removal is proven executed, not substring-pinned)");
  const nodes = [page, ...collectTree(page)];
  assert.ok(nodes.map((n) => n.textContent).includes("The arcade didn't open."), "the page carries the failure block (WORKBENCH_HEADING) — the failure panel lives ON the page, not on a painted canvas");
  assert.equal(b.debug, b.debugBefore, "window.arcadeDebug UNCHANGED — the fault was contained at the device edge, the half-boot never published a handle");
});

test("Story 2.5 boot tier (QA: the BEFORE-append fault shape, executed): renderer construction — the boot gate's usual thrower — faults with no canvas ever receipted; the catch hands the page the failure block, appends nothing but the page, and never calls removeCanvas with the null bootCanvas (the guard executed)", async () => {
  // The 1.9 boot gate's ORIGINAL fault shape (construction throws, the
  // usual thrower) moved onto the page handoff in 2.5 and had never been
  // executed headless: the probe-fail leg bypasses the catch, and the
  // fail-after-append leg has the receipt live. This boot runs the catch
  // with bootCanvas never assigned — the guard's half of 1.9's every-path
  // law. DW-62: booted through bootWith with the seam bracketed; the
  // removal pin is this boot's OWN empty window, not a live diff.
  setLocationStub("");
  const b = await bootWith("throw-at-construction", {
    arm: () => {
      (globalThis as Record<string, unknown>).__threeShimThrow = "at-construction"; // the shim seam: throw AT the WebGLRenderer constructor
    },
    clean: () => {
      delete (globalThis as Record<string, unknown>).__threeShimThrow;
    },
  });
  const added = b.appended();
  assert.equal(added.length, 1, "exactly ONE node appended by the before-append fault boot: the site page (the renderer never constructed — not even its domElement exists)");
  assert.equal(added.filter((n) => n.tag === "canvas").length, 0, "ZERO canvas nodes ever enter the body record on this path");
  assert.equal(b.removed().length, 0, "ZERO removals IN THIS BOOT — the catch's `bootCanvas != null` guard stands, the page is never handed a phantom receipt (mutation: delete the guard and removeCanvas(null) records a removal — this reddens; showFailure still runs, so no other tier notices)");
  const page = added[0]!;
  assert.equal(page.attrs.get("data-page"), "site", "the page mounted before the throw — the failure block lands ON it");
  const nodes = [page, ...collectTree(page)];
  const texts = nodes.map((n) => n.textContent);
  assert.ok(texts.includes("The arcade didn't open."), "failure block present (WORKBENCH_HEADING via the catch's showFailure handoff)");
  assert.ok(texts.includes("Needs a modern desktop browser with 3D support"), "the UX-DR15 line present (the page's own lazy buildFailure — the probe answered supported, this is a THROW, not a probe fail)");
  assert.ok(texts.includes("Reload."), "the Reload action present");
  assert.equal(nodes.filter((el) => el.attrs.has("data-entry")).length, 0, "no entry control behind the failed boot");
  assert.equal(b.debug, b.debugBefore, "window.arcadeDebug UNCHANGED — bootArcade never reached its assignment");
});

// --- Story 3.6 (DW-76/DW-77): the queue slate + play-view zoom, EXECUTED ---
// The wiring the glue tier proves as source lines, executed here: the
// shipped frame() feeds the scheduler's QUEUE (not announce) into the live
// composite face, and the seat's zoom pose drives the real camera through
// the shipped camera branch. Both legs self-arm through the scheduler's own
// dwell/handover laws (no internal pokes), and the file's last legs leave
// the visitor standing with no chair held.

const b0Geom = placementGeometry(placement.slotId);
const b0Aabb = cabinetAABB(placement);

function presenceDist(x: number, z: number): number {
  // The scheduler's presence law re-derived from the SAME cabinetAABB
  // (clamped AABB distance) — the one-geometry-source reading, not a copy
  // of the scheduler's internals.
  const nx = Math.min(Math.max(x, b0Aabb.min.x), b0Aabb.max.x);
  const nz = Math.min(Math.max(z, b0Aabb.min.z), b0Aabb.max.z);
  return Math.sqrt((x - nx) * (x - nx) + (z - nz) * (z - nz));
}

function cabB0(): { occupancy: string; queue: Array<{ kind: string; tick: number }> } {
  const c = debug.scheduler.state().cabinets.find((e: { volumeId: string }) => e.volumeId === "cabinet-B0");
  assert.ok(c, "scheduler.state() carries the tracked cabinet-B0 (2.6's view)");
  return c;
}

function pressE(): void {
  fireWindow("keydown", { code: "KeyE", repeat: false });
  pump(1);
  fireWindow("keyup", { code: "KeyE" });
}

function waitPatronAtB0(budget: number): void {
  let guard = 0;
  while (cabB0().occupancy !== "patron-autoplay" && guard < budget) {
    pump(1);
    guard += 1;
  }
  assert.equal(
    cabB0().occupancy,
    "patron-autoplay",
    "the authored dwell launched a Patron run at B0 through the shipped scheduler (whole-file runs start inside a live run; solo runs pay the dwell) — the slate and the handover both need a live run",
  );
}

function b0FaceCanvas(): FakeCanvas {
  const faceW = Math.round(SHELL.screen.width * SURFACE_PX_PER_M);
  const faceH = Math.round(SHELL.screen.height * SURFACE_PX_PER_M);
  const cands = boot1Canvases.filter((cv) => cv.width === faceW && cv.height === faceH);
  // Story 3.9 census-2 re-anchor: boot-1's room now grows ONE live face
  // canvas PER placement. Face canvases are consumed in placement order
  // (B0's screen first — the same consumption order the scene suite's
  // lettering legs ride), so B0's face is the FIRST; the paint anchor below
  // proves the pairing instead of assuming it.
  assert.equal(cands.length, cabinetPlacements.length, "boot-1's room grows exactly one screen-face canvas PER placement (the 0.44 x 0.52 m face at 1000 px/m) — the slate leg reads the FIRST, B0's live face (placement-order consumption)");
  const face = cands[0]!;
  const alienWords = new Set(cabinetPlacements.slice(1).flatMap((p) => p.screenZones.attract.toUpperCase().split(/\s+/)));
  const painted = face.paints.map((r) => r.text.toUpperCase());
  assert.ok(
    !painted.some((t) => alienWords.has(t)),
    "the first face never lettered another placement's attract words — a mis-pairing reddens HERE or downstream (a positive attract-word anchor is history-dependent: earlier legs clearPaints() this very canvas, so the guard is negative). The frame maps placement -> face canvas by the SAME placement-order consumption, and each leg's own slate/NEXT asserts only land on the right face — the pairing is witnessed by the legs, never assumed by a text guess.",
  );
  return face;
}

test("Story 3.6 boot tier [DW-76] (mutation: feed the paint from the ANNOUNCE flag instead of the queue length — the released leg below keeps lettering QUEUED at an empty queue; drop the queued flag's paint argument — the held leg loses the slate; the announce-only repaint gate is glue-pinned): a held wait-claim letters exactly ONE 'QUEUED' slate on the live composite face at the bottom-margin baseline and clamped cap; once the out-of-reach dwell releases the queue the slate is gone one repaint later while the announced NEXT row keeps its letters", () => {
  waitPatronAtB0(3000);
  const face = b0FaceCanvas();
  const faceH = Math.round(SHELL.screen.height * SURFACE_PX_PER_M);
  const edge = Math.round(faceH * SCREEN_EDGE_RATIO);
  const queuedCap = Math.min(Math.round(SCREEN_QUEUED_CAP_M * SURFACE_PX_PER_M), edge);
  // The claim: stand inside the presence reach, press E at the occupied
  // cabinet — the seat routes to claimWait, the Patron keeps playing.
  const near = { x: b0Geom.front.x + b0Geom.facing.x * 0.45, z: b0Geom.front.z + b0Geom.facing.z * 0.45 };
  assert.ok(presenceDist(near.x, near.z) <= TARGET_REACH, "the stance is inside the presence law's reach (the SAME AABB the targeting ray reads)");
  debug.player.teleport({ x: near.x, z: near.z, yaw: Math.atan2(b0Geom.facing.x, b0Geom.facing.z), pitch: 0 });
  pressE(); // first press at a game Cabinet: the 1.4 coin-door law intact
  pressE(); // second press mid-play: the DW-67 wait-claim
  assert.equal(cabB0().queue.length, 1, "the second E press at the occupied cabinet left the STICKY wait-claim (queue 1) — the 1.4 door law runs BEFORE the sit law even at the boot tier");
  assert.equal(debug.seat.state().seated, false, "the claim does NOT seat the visitor — DW-67's sit-vs-wait law at the shipped entry");
  // Walk away: presence false keeps the claim through breaks (the Patron
  // relaunches, never hands over) until the out-of-reach dwell releases it.
  const farX = b0Geom.center.x > 0 ? -8 : 8;
  assert.ok(presenceDist(farX, ENTRY_SPAWN.z) > TARGET_REACH, "the far stance fails presence (the absence half of the dwell law)");
  debug.player.teleport({ x: farX, z: ENTRY_SPAWN.z, yaw: 0, pitch: 0 });
  face.clearPaints();
  // Pump to the NEXT repaint, never one blind tick: the repaint gate fires on
  // a flag flip (already consumed above) or the paint step (every 10 cabinet-
  // phase ticks, tempo-gated), so a single pump only lands on a boundary by
  // the tick parity of every leg before it — re-stitch a leg above and this
  // one reddens misleadingly. The bounded wait keeps the claim law intact
  // (the absence dwell is 1800 ticks, so this guard can never release it).
  let repaintGuard = 0;
  while (face.paints.length === 0 && repaintGuard < 60) {
    pump(1);
    repaintGuard += 1;
  }
  assert.ok(repaintGuard < 60, "a repaint lands well inside the paint-step bound (the step period is 10, tempo-gated — the guard is slack, not the law)");
  const on = face.paints.filter((p) => p.text === "QUEUED");
  assert.equal(on.length, 1, "the shipped frame() routes queue>0 into the LIVE face: exactly one QUEUED slate per composite (mutation: drop the trailing paint argument and the slate never appears here)");
  assert.equal(on[0]!.x, face.width / 2, "the slate is centered on the face axis (the shared lettering law)");
  assert.equal(on[0]!.y, faceH - edge + queuedCap, "the baseline rides the bottom-margin law ON THE SHIPPED FACE: NEXT baseline plus the clamped cap");
  assert.ok(/600 \d+px/.test(on[0]!.font) && Number(/(\d+(?:\.\d+)?)px/.exec(on[0]!.font)![1]) === queuedCap, "the shipped face paints the slate at the clamped cap font (the painter's Math.min clamp executed through the real composite path)");
  assert.ok(face.paints.some((p) => p.text === placement.screenZones.next.toUpperCase()), "announce stays TRUE through the absence (the Patron relaunches at breaks — no handover): the NEXT row keeps its letters");
  // The release: presence false for WAIT_LEAVE_DWELL_TICKS dispatches empties
  // the queue while the cabinet stays announced — the exact flip the
  // queued arm of the repaint gate exists to catch.
  let guard = 0;
  while (cabB0().queue.length > 0 && guard < WAIT_LEAVE_DWELL_TICKS + 600) {
    pump(1);
    guard += 1;
  }
  assert.equal(cabB0().queue.length, 0, "the out-of-reach dwell released the claim (no handover — the visitor left the machine)");
  assert.equal(cabB0().occupancy, "patron-autoplay", "the release spent no run: announce TRUE with the queue EMPTY — the 1->0 flip the slate must follow");
  face.clearPaints();
  let repaintGuard2 = 0;
  while (face.paints.length === 0 && repaintGuard2 < 60) {
    pump(1);
    repaintGuard2 += 1;
  }
  assert.ok(repaintGuard2 < 60, "and the post-clear repaint is bounded the same way (no paint-step parity ride)");
  assert.ok(!face.paints.some((p) => p.text === "QUEUED"), "the repaint after the clear shows the slate is GONE (mutation: feed the paint from the announce flag and this face keeps lettering QUEUED at an empty queue — red here; the announce-only repaint gate never repaints this flip — glue-pinned)");
  assert.ok(face.paints.some((p) => p.text === placement.screenZones.next.toUpperCase()), "and the announced face still letters NEXT (the clear withheld the slate, not the row)");
});

test("Story 3.6 boot tier [DW-77] (mutation: advance the zoom inside frame() — the mid-ramp standoff no longer tracks the tick and the exact-cap/solo-determinism asserts redden; write camera.fov in the seated branch — the FOV-invariance assert reddens, the glue's no-fov pin too; never advance zoomTicks — the first mid-ramp assert reddens at the sit stance): the claim is honoured at the Patron's break (seat takeover), and the seated zoom runs on TICK state through the shipped camera branch — the live camera tightens strictly between the sit and close stances mid-ramp, rides the front axis at the shell's play eye, lands EXACTLY on the shell's closeStandoff within PLAY_ZOOM_RAMP_TICKS pumps, HOLDS there, keeps the DW-24 Euler law and a constant FOV, and E hands the camera back to the standing branch", () => {
  waitPatronAtB0(3000);
  // The shim camera is a REAL three PerspectiveCamera (DW-24 tier) — the
  // recorded instance carries position too; the ShimCamera type just never
  // named it. Widen locally, no shim edit.
  const cam = boot1.cameras[0]! as unknown as {
    fov: number;
    position: { x: number; y: number; z: number };
    rotation: { x: number; y: number; order: string };
  };
  const fov0 = cam.fov;
  const near = { x: b0Geom.front.x + b0Geom.facing.x * 0.45, z: b0Geom.front.z + b0Geom.facing.z * 0.45 };
  debug.player.teleport({ x: near.x, z: near.z, yaw: Math.atan2(b0Geom.facing.x, b0Geom.facing.z), pitch: 0 });
  pressE(); // first press: the 1.4 coin-door law intact at the boot tier
  pressE(); // second press mid-play: the DW-67 wait-claim
  assert.equal(cabB0().queue.length, 1, "the claim stands (queue 1) — the handover comes at the Patron's break");
  // QA (Story 3.6): the guard was 8000 — SOLO-red on the shipped derived
  // seeds: the derived autoplay runs break only at ticks 9593/12547/9672
  // (runCounts 0/1/2 of seed 1982; the autoplay suite's pinned worst end is
  // 13648). In full-file context earlier legs catch a mid-run Patron and the
  // wait is short; solo the wait is the FULL first run. The bound is now
  // observation slack above that worst case — the handover law never moves.
  let guard = 0;
  while (debug.seat.state().seated !== true && guard < 14500) {
    pump(1);
    guard += 1;
  }
  assert.equal(debug.seat.state().seated, true, "presence beat queue head at the break: the shipped scheduler's takeOver seated the visitor (the zoom law's seat is reached through the REAL entry, not a rig)");
  const standoffOf = (): number => (cam.position.x - b0Geom.front.x) * b0Geom.facing.x + (cam.position.z - b0Geom.front.z) * b0Geom.facing.z;
  const lateralOf = (): number => (cam.position.x - b0Geom.front.x) * b0Geom.right.x + (cam.position.z - b0Geom.front.z) * b0Geom.right.z;
  pump(1);
  const s1 = standoffOf();
  assert.ok(s1 < SHELL.play.standoff - 1e-9 && s1 > SHELL.play.closeStandoff + 1e-9, "the very first seated frames already left the sit stance — but the ramp is tick-paced, still strictly between the shell's sit and close standoffs (mutation: never advance zoomTicks and this sits AT the sit stance — red)");
  assert.ok(Math.abs(lateralOf()) < 1e-9, "the zoom rides the FRONT AXIS — no lateral drift, no orbit");
  assert.ok(Math.abs(cam.position.y - SHELL.play.eyeHeight) <= BOB_AMPLITUDE, "the seated eye sits at the shell's play eye height (bob inside its authored amplitude)");
  pump(20);
  const sMid = standoffOf();
  assert.ok(sMid < s1, "the ramp advances MONOTONICALLY every tick (per tick, not per frame — AD-3/AD-15; a wall-clock step would solo-diverge)");
  const pitchMid = Math.abs(cam.rotation.x);
  const yawMid = cam.rotation.y;
  assert.ok(pitchMid <= PITCH_LIMIT, "the DW-24 pitch clamp holds on the zoom branch too (the executed Euler law extends to the seated pose)");
  assert.equal(cam.rotation.order, "YXZ", "the YXZ order is untouched in the seated branch");
  pump(PLAY_ZOOM_RAMP_TICKS);
  const sClose = standoffOf();
  assert.ok(Math.abs(sClose - SHELL.play.closeStandoff) < 1e-12, "the ramp lands EXACTLY on the shell's closeStandoff within PLAY_ZOOM_RAMP_TICKS pumps (ticks >= pumps on this clock; the seat suite's ramp law executed on the shipped camera)");
  pump(30);
  assert.ok(Math.abs(standoffOf() - sClose) < 1e-12, "the cap HOLDS — no overshoot, no wobble, no per-frame creep once the ramp completes");
  assert.ok(Math.abs(cam.rotation.x) > pitchMid, "the pitch STEEPENS as the stance tightens — the re-aim is pose state (atan2 law), not a crop");
  assert.equal(cam.rotation.y, yawMid, "the facing yaw is CONSTANT across the whole zoom");
  assert.equal(cam.fov, fov0, "FOV UNCHANGED through the whole sit->close ramp — DW-77's Never (zoom is pose, never a lens) executed: whatever the 2.4 leg's stored row left here moved ZERO times (solo runs: the 60 default moved zero times)");
  // Stand: the pose state drains WITH the seat; the standing branch returns.
  pressE();
  assert.equal(debug.seat.state().seated, false, "E stands again (the 1.5 law is intact under the zoom tier)");
  assert.equal(debug.seat.playViewPose(), null, "the play-view pose is NULL the tick the seat empties — the ramp is seat state, not camera residue");
  pump(1);
  assert.ok(Math.abs(cam.position.y - EYE_HEIGHT) <= BOB_AMPLITUDE, "the camera is back on the standing eye height — the null branch restored (the glue pin's executed twin)");
  assert.equal(cam.fov, fov0, "and the FOV never moved for the whole leg (final census)");
});

test("Story 3.6 boot tier [DW-77 ramp-OUT] (mutation: delete the scheduler's visitor-seated gameEnded flip (st.instance.attract()) — the machine never returns to attract under a seated Visitor, the bounded flip-guard runs out red, and the camera never leaves the close cap; skip the seat's zoom-out branch instead — the flip lands but the stance stays at the cap, red at the first OUT ramp assert): the zoom's provenance at the boot tier is the scheduler's canonical end — the seated Visitor's own run ends (gameEnded under occupancy visitor-seated, NO E press, no synthetic attract), the machine flips to attract IN PLACE, and the same tick-mode zoom law walks the live camera strictly back out to the sit stance and off within PLAY_ZOOM_RAMP_TICKS pumps while the Visitor stays seated, the FOV never moves, and the chair law holds (Enter would restart seat-local — pinned in seat.test.ts, not pressed here)", () => {
  waitPatronAtB0(3000);
  const cam = boot1.cameras[0]! as unknown as {
    fov: number;
    position: { x: number; y: number; z: number };
    rotation: { x: number; y: number; order: string };
  };
  const fov0 = cam.fov;
  const inst = debug.instances.get("moon-patrol") as { mode(): string };
  assert.ok(inst, "debug.instances carries the shipped moon-patrol instance (the flip is read off the LIVE instance, not a rig twin)");
  const near = { x: b0Geom.front.x + b0Geom.facing.x * 0.45, z: b0Geom.front.z + b0Geom.facing.z * 0.45 };
  debug.player.teleport({ x: near.x, z: near.z, yaw: Math.atan2(b0Geom.facing.x, b0Geom.facing.z), pitch: 0 });
  pressE(); // the 1.4 coin-door leg first
  pressE(); // wait-claim — honoured at the Patron's break (the 3.6 DW-77 handover)
  let guard = 0;
  while (debug.seat.state().seated !== true && guard < 14500) {
    pump(1);
    guard += 1;
  }
  assert.equal(debug.seat.state().seated, true, "handover seated the Visitor through the shipped scheduler (the bound rides the derived autoplay worst run — see the DW-77 leg's note)");
  const standoffOf = (): number => (cam.position.x - b0Geom.front.x) * b0Geom.facing.x + (cam.position.z - b0Geom.front.z) * b0Geom.facing.z;
  const lateralOf = (): number => (cam.position.x - b0Geom.front.x) * b0Geom.right.x + (cam.position.z - b0Geom.front.z) * b0Geom.right.z;
  // Ramp IN first — the leg's premise is a camera AT the close cap when the
  // machine's mode flips out of play. The kernel play seed is random per run
  // (kernelSeed), so every wait below is bounded and re-observed, never a
  // pinned tick count.
  let inGuard = 0;
  while (standoffOf() > SHELL.play.closeStandoff + 1e-12 && inGuard < PLAY_ZOOM_RAMP_TICKS + 60) {
    pump(1);
    inGuard += 1;
  }
  assert.ok(Math.abs(standoffOf() - SHELL.play.closeStandoff) < 1e-12, "the zoom rode to the close cap BEFORE the canonical end (the ramp-OUT starts from the cap, solo-deterministic)");
  assert.equal(inst.mode(), "play", "the Visitor's own run is live — the OUT ramp's trigger has NOT fired yet");
  // The scheduler's canonical end: no input, the Visitor's ship flies itself
  // into the surface until the lives run out — gameEnded drains under
  // occupancy visitor-seated and the scheduler flips the instance to attract
  // IN PLACE (the matrix row's named provenance; the seat's busy-skip leg
  // means the seat service cannot do this flip for a busy cabinet).
  let flipGuard = 0;
  while (inst.mode() === "play" && flipGuard < 14500) {
    pump(1);
    flipGuard += 1;
  }
  assert.equal(inst.mode(), "attract", "the SHIPPED scheduler's gameEnded flip (occupancy visitor-seated) returned the machine to attract — not a synthetic attract(), not the E-stand (mutation: delete scheduler.ts's st.instance.attract() in that branch and this guard runs out with the mode still play — red)");
  assert.equal(debug.seat.state().seated, true, "the flip left the Visitor SEATED (the chair law: game over returns the machine in place)");
  assert.equal(cabB0().occupancy, "visitor-seated", "occupancy never left the chair — no Patron relaunch, no handover churn: the mode flip is the ONLY thing that moved the zoom");
  // The OUT ramp on the live camera: tick-paced, front-axis, same law.
  const o0 = standoffOf();
  pump(1);
  const o1 = standoffOf();
  assert.ok(o1 > SHELL.play.closeStandoff + 1e-9 && o1 < SHELL.play.standoff - 1e-12, "one pump after the flip the stance already left the close cap, strictly between the shell's two standoffs — the zoom-out is the SAME seat law, mode-keyed (mutation: freeze zoomTicks outside play and the stance stays AT the cap, red)");
  assert.ok(o1 > o0, "the OUT ramp advances on the very next pump — TICK state, not a wall-clock lerp");
  assert.ok(Math.abs(lateralOf()) < 1e-9, "the OUT ramp rides the FRONT AXIS — no lateral drift, no orbit");
  pump(20);
  assert.ok(standoffOf() > o1, "monotone back out (per tick, deterministic)");
  assert.ok(debug.seat.playViewPose() !== null, "the play-view pose stays LIVE mid-ramp — the null branch has not returned early");
  assert.ok(Math.abs(cam.rotation.x) > 1e-6, "the seated re-aimed pitch still steers the camera mid-ramp (the pose, not a crop, owns the view)");
  pump(PLAY_ZOOM_RAMP_TICKS);
  assert.equal(debug.seat.playViewPose(), null, "the pose is NULL within PLAY_ZOOM_RAMP_TICKS pumps of the flip — the OUT ramp is bounded by the same named ticks as the IN ramp (the falsifiable arms for the branch law are THIS plus the mid-ramp advances above: at the rest stance the two camera branches coincide numerically — the player still stands at the sit pose — so no camera number alone separates them here)");
  assert.ok(Math.abs(standoffOf() - SHELL.play.standoff) < 0.05, "the last seated frames land back on the SIT stance before the branch flips (the ramp ends at the authored standoff, not past it)");
  assert.equal(cam.rotation.x, debug.player.state.pitch, "the camera writes the STANDING branch's literal — the player's own pitch (the sit pose's authored re-aim; the seated branch's CLOSE-stance atan2 pitch — steeper than the play pose's — has withdrawn)");
  assert.ok(Math.abs(cam.position.y - EYE_HEIGHT) <= BOB_AMPLITUDE, "the standing eye height restored — the null branch is the shipped branch, not a camera residue");
  assert.equal(inst.mode(), "attract", "the machine sits in attract UNDER the seated Visitor — Enter would restart seat-local (seat.test.ts pins that); no start code pressed here");
  assert.equal(debug.seat.state().seated, true, "the Visitor is STILL seated after the full zoom-out — the chair law witnessed at the boot tier in both zoom directions");
  assert.equal(cam.fov, fov0, "FOV never moved across the whole sit->close->out ride — DW-77's Never, now proven in both directions at the shipped camera");
  // Leave the fixture standing (every boot leg self-arms; the stand law then
  // re-arms B0 for any leg that runs after this one).
  pressE();
  assert.equal(debug.seat.state().seated, false, "cleanup: E stands (the 1.5 law intact after the scheduler flip)");
  pump(2);
});

test("Story 3.6 boot tier [DW-76 fallback] (mutation: drop main.ts's `!faceFaulted &&` arm at the fallback paint site — the faulted face letters QUEUED under the NEXT row and the never-slate assert reddens; delete the draw-fault flip `drawFaulted.add` — on the solo arm composite attempts never stop and the flip-guard runs out red; starve the fallback of the queued flip's repaint — the bounded repaint guard reddens, the 2.6 repaint law stays witnessed): the matrix row's THIRD clause executed — 'faulted cabinet: fallback face paints byte-unchanged — no slate' on the DRAW-fault path: a draw-faulted cabinet KEEPS its wait-claim queue (the scheduler's queue void is containment-only, scheduler.ts:290-297 — the sim half is healthy, 1.7's halves-fault-independently law), the shipped frame() flips its face to the fallback painter FOREVER, and that face still never letters the slate", () => {
  waitPatronAtB0(3000);
  const face = b0FaceCanvas();
  // Arm the draw fault deterministically: compositeScreen calls the face
  // ctx's drawImage every frame inside supervisor.invoke hook "draw" — a
  // throw there is the shipped 1.7 path (bounded log, face flips to the
  // fallback painter forever). No presentation state-hunt: the throw lands
  // on the very next draw leg. The recorder counts ATTEMPTS — once the flip
  // lands, the draw loop skips this face (main.ts :1088) and the count
  // freezes, which is the leg's proof the fallback owns the face. Solo,
  // THIS arm flips it; in full-file context an earlier leg's own draw fault
  // (DW-77's deep-autoplay pumps throw inside the vendored presentation —
  // an in-rig fact the file already rides) has already flipped it. The
  // forever-flip law makes the premise identical either way; the leg reads
  // the fallback face + live queue, never the fault's provenance.
  const ctx = face.getContext("2d") as Record<string, unknown>;
  let drawAttempts = 0;
  ctx.drawImage = () => {
    drawAttempts += 1;
    throw new Error("boot-qa draw-fault arm");
  };
  // Claim the wait AT the playing, now draw-faulted cabinet: the 1.4 door
  // press first, then the DW-67 wait-claim. Nothing kernel-side faults —
  // containment is untouched — so the claim sticks and announces.
  const near = { x: b0Geom.front.x + b0Geom.facing.x * 0.45, z: b0Geom.front.z + b0Geom.facing.z * 0.45 };
  debug.player.teleport({ x: near.x, z: near.z, yaw: Math.atan2(b0Geom.facing.x, b0Geom.facing.z), pitch: 0 });
  pressE(); // the 1.4 coin-door leg first (the frame after it, the armed throw has already flipped the face)
  pressE(); // the DW-67 wait-claim
  // Story 3.17 re-anchor: the queue is a LIST of identities now — a seeded
  // Patron arrival can stand at the same Cabinet (the arrival roll lands at
  // an autoplay launch; the present-break re-queue law keeps it through the
  // seat takeover). The leg pins ITS OWN claim — the visitor member — live
  // on the faulted cabinet, not a raw count; the containment law under
  // witness is unchanged (the draw fault never reaches kernel state,
  // nothing voids: a VOID here would drop the visitor member and redden).
  assert.ok(cabB0().queue.some((m) => m.kind === "visitor"), "the wait-claim STANDS at the draw-faulted cabinet (a VISITOR member lives in the queue) — the scheduler's queue void is containment-only and the draw fault never reaches kernel state (mutation candidate rejected: widening the void would delete healthy sim state; the FACE is what AD-28 protects)");
  // The flip proof: bounded wait for composite ATTEMPTS to stop (three
  // consecutive no-attempt pumps — the draw loop's forever-skip is the only
  // shipped path that stops them while containment stays false).
  let idle = 0;
  let flipGuard = 0;
  while (idle < 3 && flipGuard < 120) {
    const before = drawAttempts;
    pump(1);
    idle = drawAttempts === before ? idle + 1 : 0;
    flipGuard += 1;
  }
  assert.ok(idle >= 3, "the composite attempts stopped — the face lives on the fallback painter FOREVER (the 1.7 forever-flip executed; solo-targeted mutation: delete the drawFaulted.add flip and the arm's throw never sticks, attempts keep coming, red here)");
  assert.ok(cabB0().queue.some((m) => m.kind === "visitor"), "the premise holds at the reading moment: the wait-claim is LIVE on a fallback face (the containment path can never stage this — its void empties the queue first; this is the matrix's draw-fault cell)");
  // Read the NEXT fallback repaint (the DW-76 pattern: pump-until-repaint
  // under the paint-step bound, never a blind tick — here the queued flip
  // has already fired the gate, the paint step re-opens it inside 10
  // tempo-gated cabinet ticks).
  face.clearPaints();
  let repaintGuard = 0;
  while (face.paints.length === 0 && repaintGuard < 60) {
    pump(1);
    repaintGuard += 1;
  }
  assert.ok(repaintGuard < 60, "a fallback repaint lands inside the paint-step bound (the DW-76 bounded-wait posture on the faulted face)");
  assert.ok(!face.paints.some((p) => p.text === "QUEUED"), "the faulted fallback face NEVER slates — the queued flag is fault-gated at the fallback paint site (mutation: drop the !faceFaulted arm and QUEUED letters under the NEXT row on this face — AC5's error cell violated, red here)");
  assert.ok(face.paints.some((p) => p.text === placement.screenZones.next.toUpperCase()), "the announced NEXT row keeps its letters on the fallback face (the 2.6 announce law intact — the gate withholds the slate, not the row)");
  // Cleanup: the out-of-reach dwell releases the claim (the fault itself is
  // forever by law — the draw loop skips the face, the armed throw never
  // fires again; nothing to restore).
  const farX = b0Geom.center.x > 0 ? -8 : 8;
  debug.player.teleport({ x: farX, z: ENTRY_SPAWN.z, yaw: 0, pitch: 0 });
  let releaseGuard = 0;
  while (cabB0().queue.some((m) => m.kind === "visitor") && releaseGuard < WAIT_LEAVE_DWELL_TICKS + 600) {
    pump(1);
    releaseGuard += 1;
  }
  // Story 3.17 re-anchor: the out-of-reach dwell releases the VISITOR claim
  // and KEEPS a seeded Patron arrival (the walk-away filter — the abandoner
  // is the human, never the Patron whose roll was already spent). This
  // boot's scheduler belongs to THIS file; no later file reads this queue.
  assert.ok(!cabB0().queue.some((m) => m.kind === "visitor"), "cleanup: the claim releases through the out-of-reach dwell (Patron members keep their seat — the 3.17 release filter)");
});

test("Story 3.7 boot tier (DW-44, executed): arcadeDebug.renderer reports the SHIPPED renderer posture read off the LIVE renderer — the ACES tone curve bootArcade assigns (named through toneCurveName, not a re-typed enum), the exposure it assigns, the colour space three 0.187 defaults to (main.ts never assigns outputColorSpace — the shim mirrors the real WebGLRenderer default so the row cannot read undefined), and the max-anisotropy cap the texture legs ask for", () => {
  assert.ok(debug.renderer, "the 3.7 posture row is on the boot handle — the audit reads tone curve / exposure / colour space / anisotropy back from the live renderer instead of trusting the boot lines' text; this leg is the headless twin of that read");
  assert.deepEqual(
    debug.renderer,
    {
      toneMapping: "ACESFilmic",
      toneMappingExposure: 1.0,
      outputColorSpace: "srgb",
      maxAnisotropy: 1,
    },
    "every row cell is the RENDERER's own value at assignment time (the shim starts at three's defaults — NoToneMapping 0, exposure 1, and the stub answers capabilities.getMaxAnisotropy() with 1): retype the ACES enum in the row and the name leg reddens; retype the curve WITHOUT touching the renderer (drop the bootArcade assignment) and the row reads \"none\" while every main-glue substring pin stays green — that gap is why this tier exists. The browser tier (l2-audit --browser chrome/edge) re-reads the same row on a real GPU, where maxAnisotropy exceeds the stub's baseline 1",
  );
});

import { gameRegistry } from "../generated/game-registry.ts";
const REC311 = gameRegistry.find((e) => e.id === "moon-patrol")!;

// Story 3.11 boot tier (AD-26, AC1/AC4 integration): the shipped boot wires
// the recorder end to end — a recorded attract run opens per attached
// cabinet at tick 0 on the authored registry seed (the arcadeDebug.recorder
// census), and the console-driven injectFault (arcadeDebug.containment, the
// lead's smoke trigger) rides the supervisor -> recorder law all the way to
// a FAULT-SEALED row in the DEVICE store (arcade.rec.<gameId>), marked with
// the supervisor's own deterministic errorId and finalized at the last
// SAMPLED hash. mutation: drop the recorder.onFault wiring (or the
// boot-attach open loop) in core/main.ts and this leg reddens while the
// unit tier's fakes stay green — this is the tier that proves the SHIPPED
// boot, not the unit contract.

test("Story 3.11 boot tier (AC1 census + AC4 device witness): a fresh boot opens one recorded attract run per attached cabinet at openTick 0 on the registry seed, and the console injectFault fault-seals the open run INTO the device store with the supervisor's errorId, never a live post-fault sample", async () => {
  const b = await bootWith("recorder-311");
  assert.ok(b.debug, "the boot reached arcadeDebug (a recorder wiring throw would land the boot on the site-page failure block and leave the handle untouched)");
  const rec = b.debug.recorder;
  assert.ok(rec && typeof rec.state === "function", "arcadeDebug.recorder carries the run-recorder handle (3.11 additive surface — state() reads the open-run census + fault-closed list; the sealed bytes live in the device store)");
  const st0 = rec.state();
  assert.deepEqual(st0.faultClosed, [], "no game is fault-closed at boot");
  const open0 = st0.open.find((o: { gameId: string }) => o.gameId === REC311.id);
  assert.ok(open0, "the boot-attach opened a recorded run for the shipped cabinet (the census-pinned main.ts site)");
  assert.equal(open0!.mode, "attract", "boot runs record the attract mode");
  assert.equal(open0!.openTick, 0, "the boot-attach opens stamp tick 0 (AD-3: loop.tickCount before the loop starts)");
  assert.equal(open0!.seed, REC311.seed, "an attract open with no seed argument resolves the authored registry seed through seedOf (AD-4)");
  assert.equal(open0!.bundleRef.length, 64, "the recording carries the baked bundle identity (the generated build-identity const, zero runtime computation)");
  // The console smoke trigger — the lead's exact browser gesture:
  b.debug.containment.injectFault(REC311.id, "recorder-311 boot witness");
  const st1 = rec.state();
  assert.ok(st1.faultClosed.includes(REC311.id), "the fault-closed list holds the game: opens are refused until reload (the machine is dark)");
  assert.equal(st1.open.find((o: { gameId: string }) => o.gameId === REC311.id), undefined, "the open run left the census — the fault sealed it");
  const rows = [...storeMap.entries()]
    .filter(([k]) => k.startsWith("arcade.rec."))
    .flatMap(([, v]) => JSON.parse(v) as Array<Record<string, any>>)
    .filter((r) => r.gameId === REC311.id && r.fault);
  assert.ok(rows.length >= 1, "a fault-sealed recording stands in the DEVICE store (arcade.rec.<gameId> — the store, not the debug surface)");
  const marked = rows[rows.length - 1]!;
  assert.match(marked.fault.errorId, /^moon-patrol\.inject#\d+$/, "the fault marker rides the supervisor's deterministic errorId VERBATIM (AD-26 fault-match basis; #1 on this boot's supervisor)");
  assert.ok(marked.fault.lastGoodHash && marked.fault.lastGoodHash.length === 16, "lastGoodHash names a real sampled hash");
  assert.equal(marked.finalStateHash, marked.fault.lastGoodHash, "the run finalized at the LAST SAMPLED hash — no live post-fault sample (the quarantine stub's hash would differ; the recorder.test fault leg pins that anti-live law unit-side)");
  assert.ok(marked.seed === REC311.seed && marked.mode === "attract", "the sealed row carries the run identity pair (gameId, openTick) + the recorded seed");
});

import { PB_KEY_PREFIX, RECORDING_KEY_PREFIX, UUID_V4_SHAPE, VISITOR_KEY } from "./storage.ts";

// Story 3.11 QA (lead probe 2026-12-04, AC6/NFR-5 at the DEVICE tier): the
// unit-tier AC6 leg scans the in-memory sink; this leg scans the SHIPPED
// device bytes with the canaries LIVE on the device store during a recorded
// run. A returning-visitor id is planted at arcade.visitor (valid UUIDv4
// shape — the identity service reads it back without rewrite), a
// scoreSubmitted with planted initials commits the PB row, and the boot
// attract run is fault-sealed into arcade.rec.*. Then EVERY arcade.rec.*
// key AND value is scanned for the canaries. The PB row is asserted to
// carry them (anti-vacuity: the store provably contains canary material
// OUTSIDE the recording namespace, so the scan bites). mutation (W6-device):
// leak the visitorId into the ring's seal row in core/storage.ts and this
// leg reddens while every unit leg stays green.
// Honesty note: the leg calls debug.storage.recordScoreSubmitted — the exact
// method the loop's scoreSubmitted ingest delegates to (storage.ts:478) —
// directly, because reaching a real scoreSubmitted needs a full play
// stretch; the ingest loop itself is pinned by storage.test.ts.

test("Story 3.11 QA boot tier (AC6 at the device): a planted visitor id + planted initials live in the DEVICE store across a recorded run commit a canary-carrying PB row, and the fault-sealed recording bytes under arcade.rec.* name neither — every stored recording key AND value scanned", async () => {
  const CANARY_ID = "d3ad0000-1111-4222-8333-444455556666"; // valid UUIDv4 shape (storage.ts UUID_V4_SHAPE): read-back, no rewrite
  const CANARY_INITIALS = "QZK";
  // Clean device slate — arcade.* bytes from earlier boots leave, so the
  // scan below is COMPLETE over this boot's writes only.
  for (const k of [...storeMap.keys()]) if (k.startsWith("arcade.")) storeMap.delete(k);
  storeMap.set(VISITOR_KEY, CANARY_ID); // the returning-visitor device state
  const b = await bootWith("pii-311");
  assert.ok(b.debug, "the boot reached arcadeDebug with the planted identity on the device");
  assert.equal(b.debug.storage.state().visitorId, CANARY_ID, "the planted id is LIVE through the boot (identity read-back — the canary rides the service, not a fake)");
  // The scoreSubmitted service call with planted initials (see honesty note
  // above) — commits the PB row under the id-bearing key.
  b.debug.storage.recordScoreSubmitted({ gameId: REC311.id, score: 4242, initials: CANARY_INITIALS }, "visitor", null, 5);
  // The recorded run ends into the store: the boot-attach attract run is
  // fault-sealed by the console smoke trigger (the 3.11 law path above).
  b.debug.containment.injectFault(REC311.id, "pii-311 boot witness");
  // Anti-vacuity: the device store DOES hold the canaries — outside the
  // recording namespace (PB key embeds the visitorId, PB value the initials).
  const pbHits = [...storeMap.entries()].filter(([k]) => k.startsWith(PB_KEY_PREFIX));
  assert.equal(pbHits.length, 1, "the PB row committed at the planted identity (anti-vacuity: canaries provably live in the scanned store)");
  assert.ok(pbHits[0]![0].includes(CANARY_ID), "the canary id rides the PB KEY (arcade.pb.<visitorId>.<gameId> — the device namespace DOES name the id)");
  assert.ok(pbHits[0]![1].includes(CANARY_INITIALS), "the canary initials ride the PB VALUE");
  // The scan: every arcade.rec.* KEY and VALUE, whole-store.
  const recKeys = [...storeMap.entries()].filter(([k]) => k.startsWith(RECORDING_KEY_PREFIX));
  assert.ok(recKeys.length >= 1, "the fault seal wrote recording bytes (a scan over an empty store would vacuously pass)");
  assert.ok(recKeys.some(([k, v]) => k.includes(REC311.id) || v.includes(REC311.id)), "the scan crosses the sealed row of the recorded run (the recording under test is IN the scanned set)");
  for (const canary of [CANARY_ID, CANARY_ID.slice(0, 8), CANARY_INITIALS, "visitorId", "initials"]) {
    for (const [k, v] of recKeys) {
      assert.ok(!k.includes(canary) && !v.includes(canary), `arcade.rec ${k}: the recording bytes name "${canary}" — identifier material reached the recording store (mutation: leak the visitorId into the ring's seal row and this reds)`);
    }
  }
  // Cleanup: the planted device state leaves with the leg.
  for (const k of [...storeMap.keys()]) if (k.startsWith("arcade.")) storeMap.delete(k);
});

import { IDLE_PULSE_PERIOD_TICKS } from "./tuning.ts";
// (cabinetPlacements + placementGeometry ride the 3.6 import at :419.)

// Story 3.14 boot tier (ruling 2 + ruling 5, executed): the SHIPPED boot
// runs the wake core in its DEFAULT posture — a far, blind pose sleeps the
// Cabinet (advance false at a non-pulse tick) — and the `?audit=1` boot
// forces every placement awake at the SAME pose (the forcing IS the
// difference; the contrast pair inside one leg kills any vacuity on either
// side). arcadeDebug.wake.state() is the read-back: audit flag, moving
// tick, full id list. mutation: delete the wake wiring in core/main.ts and
// BOTH halves red (the default sleep leg loses its seam; the audit boot
// reports no posture at all).

// Rig clock hygiene for the appended 3.14 legs: fakeMs accumulates across
// EVERY leg in this file, so by boot #8 the fake wall clock sits past
// ENTRY_TIMEOUT_MS and createEntrySequence's slow-load init check
// (entry.ts:121 — a tab older than 90 s never opens the door) lands a fresh
// boot straight in "workbench" at tick 0. The 3.14 legs measure the shipped
// walk-in beat's PLAYER ear, so the clock is rewound to page-load for their
// boots. loop.step clamps a negative delta (loop.ts:146), so every older
// still-live boot just sees one zero-delta frame and resumes ticking — the
// rewind disturbs no other boot's cadence. entry.test.ts owns the slow-init
// row itself; this is rig plumbing, not a second witness of that law.
function rewindBootClock(): void {
  fakeMs = 0;
}

function toControl(b: { debug: Record<string, any> }, budget = 1200): void {
  let guard = 0;
  while (b.debug.entry.phase() !== "control" && guard < budget) {
    pump(1);
    guard += 1;
  }
  assert.ok(guard < budget, "the entry beat handed over (the wake legs measure the PLAYER ear, which earOf only takes at control)");
}

function nonPulseRead(wake: { state(): { tick: number } }): void {
  // The pulse decision is evaluated against the tick that will RUN next
  // (wake.ts systems-tail law), so a reading is a clean non-pulse window
  // unless tick+1 is a pulse — then pump once and re-read.
  let guard = 0;
  while ((wake.state().tick + 1) % IDLE_PULSE_PERIOD_TICKS === 0 && guard < IDLE_PULSE_PERIOD_TICKS + 10) {
    pump(1);
    guard += 1;
  }
  assert.ok(guard < IDLE_PULSE_PERIOD_TICKS + 10, "a non-pulse window is reachable inside one period (the shared phase has no gaps)");
}

test("Story 3.14 boot tier (default posture sleeps, ?audit=1 forces awake): the SAME far+blind control pose sleeps the shipped Cabinet at a non-pulse tick, while the audit boot keeps EVERY placement awake and advancing with a live state() read-back (Decided 5 non-vacuity, ruling 5)", async () => {
  // --- default posture first ---
  setLocationStub("");
  rewindBootClock();
  const b = await bootWith("wake-314");
  assert.ok(b.debug, "the default boot reached arcadeDebug");
  const wake = b.debug.wake;
  assert.ok(wake && typeof wake.state === "function", "arcadeDebug.wake is the 3.14 additive read-back (state() only — zero control surface)");
  toControl(b);
  const b0 = cabinetPlacements.find((p) => p.gameId === REC311.id)!;
  const geom = placementGeometry(b0.slotId);
  // Stand 10 m BEHIND the cabinet, looking 180° away from it: planar
  // distance 10 > 6 AND cosBearing = -1 < 0.5 — asleep by the ONE
  // predicate. (The boot spawn sits inside the near radius, which is why
  // every pre-3.14 leg stayed green untouched: nothing slept at boot.)
  const far = { x: geom.center.x - geom.facing.x * 10, z: geom.center.z - geom.facing.z * 10 };
  b.debug.player.teleport({ x: far.x, z: far.z, yaw: Math.atan2(geom.facing.x, geom.facing.z), pitch: 0 });
  pump(2);
  nonPulseRead(wake);
  const st = wake.state();
  assert.equal(st.audit, false, "the default boot reads no audit flag");
  assert.ok(!st.awakeIds.includes(b0.volumeId), "far + blind + unseated: the shipped posture SLEEPS the Cabinet (the default-posture sleep is real at boot tier — the whole story exists for this row)");
  assert.equal(st.advance[b0.volumeId], false, "advance FALSE at a non-pulse tail — the loop latch gates its tick+events legs next tick");
  const tickAtSleep = wake.state().tick;
  pump(2);
  assert.ok(wake.state().tick > tickAtSleep, "the wake system keeps stepping while the Cabinet sleeps (the sleeper never freezes the room's bookkeeping)");
  // Turn it back around: rotating into the cone wakes it (the same tick
  // the pose says so — the room-tier leg re-witnesses this live).
  b.debug.player.teleport({ x: far.x, z: far.z, yaw: Math.atan2(-geom.facing.x, -geom.facing.z), pitch: 0 });
  pump(1);
  assert.ok(wake.state().awakeIds.includes(b0.volumeId), "rotate 180° and the cone leg fires at 10 m — awake again (AC1's legs, executed on the shipped ear)");
  // --- audit posture: the SAME pose forces awake ---
  setLocationStub("", "?audit=1");
  rewindBootClock();
  const ba = await bootWith("audit-314");
  setLocationStub("", ""); // the stub stays clean for any later boot
  assert.ok(ba.debug, "the audit boot reached arcadeDebug with the flag");
  const wakeA = ba.debug.wake;
  toControl(ba);
  ba.debug.player.teleport({ x: far.x, z: far.z, yaw: Math.atan2(geom.facing.x, geom.facing.z), pitch: 0 });
  pump(2);
  const stA = wakeA.state();
  assert.equal(stA.audit, true, "the audit boot REPORTS its posture through state() (the l2 liveness leg reads the same row)");
  for (const p of cabinetPlacements) {
    assert.ok(stA.awakeIds.includes(p.volumeId), `audit forces ${p.volumeId} awake regardless of pose (ruling 5: constant-true)`);
    assert.equal(stA.advance[p.volumeId], true, `audit advances ${p.volumeId} at a non-pulse tail too — the SAME pose that slept on the default boot`);
  }
  const tickA0 = wakeA.state().tick;
  pump(2);
  assert.ok(wakeA.state().tick > tickA0, "the wake system STILL RUNS under audit — the read-back is live-and-open, never a frozen constant (Decided 5)");
});

test("Story 3.14 boot tier (DW-35, executed): a render throw AFTER the first marked frame records exactly ONE receipt at hook \"render\" (errorId core.render.render#1) and mounts the workbench panel exactly ONCE — room canvas out, panel canvas in, the loop keeps ticking, no second receipt and no second mount over 12 further pumps. The plant is test-side (the DW-76 precedent): the shim stays law-neutral, its render() a no-op", async () => {
  // Identify THIS boot's renderer: bootArcade calls setClearColor exactly
  // once per boot (main.ts:349) — a prototype recording wrapper catches
  // the instance, then restores itself. (The shim file itself is NOT
  // touched: the throw rides the boot's own instance as an own-property.)
  const shimProto = (shim as unknown as { WebGLRenderer: { prototype: Record<string, (...args: unknown[]) => unknown> } }).WebGLRenderer.prototype;
  const built: Array<Record<string, unknown>> = [];
  const origSetClearColor = shimProto.setClearColor;
  shimProto.setClearColor = function (this: Record<string, unknown>, ...args: unknown[]) {
    built.push(this);
    return origSetClearColor?.apply(this, args);
  };
  setLocationStub("");
  rewindBootClock();
  const b = await bootWith("render-314");
  shimProto.setClearColor = origSetClearColor;
  assert.equal(built.length, 1, "the boot built exactly one WebGLRenderer through the recording seam");
  const target = built[0]!;
  assert.ok(b.debug, "the boot reached arcadeDebug");
  toControl(b);
  const frames0 = b.debug.entry.state().framesRendered;
  assert.ok(frames0 >= 1, "frames are marked BEFORE the arm — the pre-first-frame wedge is the entry STALL law's (entry.ts byte-untouched); this leg witnesses the OTHER cell: the wedge after the first marked frame");
  const appended0 = b.appended().length;
  const roomCanvas = target.domElement as object;
  // Arm: THIS renderer's render throws (own property shadows the shim's
  // prototype no-op; every other boot's renderer is untouched).
  target.render = () => {
    throw new Error("boot-qa DW-35 render plant");
  };
  pump(2); // pump 1: frame() -> invoke -> the throw lands ONE receipt +
  // the one-shot mount; pump 2: frame() returns at the workbenchMounted
  // guard — never a second render attempt.
  const faults = (b.debug.loop.supervisor.faults as Array<{ hook: string; errorId: string; message: string }>).filter((f) => f.hook === "render");
  assert.equal(faults.length, 1, "exactly ONE fault receipt at hook render (mutation: strip the supervisor.invoke wrap in frame() and the throw escapes into the rAF pump — the pump batch dies mid-callback and this leg reddens at the NEXT assertion, not silently)");
  assert.equal(faults[0]!.errorId, "core.render.render#1", "the receipt carries the whole-scene gameId (the loop-systems idiom — the fault family lands on the ROOM ledger, no game run matches \"core.render\")");
  assert.match(faults[0]!.message, /boot-qa DW-35 render plant/, "the plant's message rides the receipt verbatim");
  // The one-shot swap, executed: the room canvas OUT, exactly one panel
  // canvas IN, nothing else appended.
  const appended = b.appended();
  assert.equal(appended.length, appended0 + 1, "exactly ONE new body element after the fault — the workbench panel canvas (the <=1-canvas law at the boot tier)");
  const panel = appended[appended.length - 1] as { tag?: string };
  assert.equal(panel.tag, "canvas", "the appended element is the panel's canvas (workbench.ts mounts markup; the glue grows none)");
  const removed = b.removed();
  assert.equal(removed.filter((n: object) => n === roomCanvas).length, 1, "the live 3D canvas was removed EXACTLY once (mountWorkbench's remove-first law, executed against a render fault)");
  // The loop keeps ticking through the frozen room (AD-15 posture: the
  // room never crashes; the panel's Reload is the user's way back).
  const tick0 = b.debug.loop.tickCount;
  const framesA = b.debug.entry.state().framesRendered;
  pump(12);
  assert.ok(b.debug.loop.tickCount > tick0, "the kernel loop advances past the render fault — containment is the whole point (AD-15)");
  assert.equal((b.debug.loop.supervisor.faults as Array<{ hook: string }>).filter((f) => f.hook === "render").length, 1, "no SECOND receipt over 12 further pumps (the one-shot latch: never a per-frame fault flood into the 64-record ring)");
  assert.equal(b.appended().length, appended.length, "no second mount (the workbenchMounted guard owns the once-posture across both arms)");
  assert.equal(b.debug.entry.state().framesRendered, framesA, "framesRendered freezes at the last successful render — the ready-gate stamp rides ONLY a returned render call (1.9's law, executed: a throwing render never marks)");
});

// Story 3.15 (DW-30) boot tier — the mislabel class the spec names, EXECUTED
// at the page tier. crypto.randomUUID is a SECURE-CONTEXT API: on an http
// origin the property is still there but the CALL TypeErrors. The faithful
// plant is the own-property SHADOW (`= undefined`), not `delete` — randomUUID
// rides Crypto.prototype, so delete is a no-op (premise pin below).
// Pre-DW-30 the boot minted at TWO sites: storage's default uuidFn (behind
// the service's own try/catch) AND main.ts's bootEpoch OUTSIDE any guard —
// so an http-origin visitor met a bare TypeError mid-boot, bootArcade's
// catch mislabelled a HEALTHY room as "the arcade didn't open", and
// visitorId/bootEpoch died mid-entry. DW-30 folds both sites into
// core/storage.ts's guarded mint (native ride when present, Math.random
// v4-bits fallback otherwise). mutation: re-add a direct crypto.randomUUID()
// for bootEpoch in main.ts and THIS leg lands on the failure panel — the
// repo-side scan in main-glue pins the one-site law statically; this tier
// witnesses the room actually surviving the http-origin condition.
test("Story 3.15 DW-30 boot tier: shadowing crypto.randomUUID (the http-origin condition) does not stop the room from BOOTING — the canvas mounts and stays, the failure panel never appears, and visitorId + the fault-sealed bootEpoch are legal v4s", async () => {
  const G = globalThis as { crypto: Crypto & { randomUUID?: unknown } };
  assert.ok(
    !Object.prototype.hasOwnProperty.call(G.crypto, "randomUUID"),
    "premise: randomUUID rides Crypto.prototype, NOT an own property — a `delete` plant would be a silent no-op; the own-property shadow below is the faithful http-origin condition",
  );
  // Clean device slate (3.11 QA idiom): the visitor id asserted below is
  // THIS boot's fresh mint, not a leftover from an earlier leg's boot.
  for (const k of [...storeMap.keys()]) if (k.startsWith("arcade.")) storeMap.delete(k);
  const b = await bootWith("dw30-no-random-uuid", {
    arm: () => { G.crypto.randomUUID = undefined; },
    clean: () => { delete G.crypto.randomUUID; },
  });
  assert.ok(
    b.debug && b.debug !== b.debugBefore,
    "the boot COMPLETED with randomUUID shadowed (mutation: mint bootEpoch with a direct crypto.randomUUID() again — the TypeError lands in bootArcade's catch, arcadeDebug stays its pre-boot value, and this reddens naming DW-30's mislabel)",
  );
  const added = b.appended();
  const canvases = added.filter((n) => n.tag === "canvas");
  assert.equal(canvases.length, 1, "exactly one renderer canvas appended on this boot");
  assert.equal(canvases.filter((n) => b.removed().includes(n)).length, 0, "the canvas was NEVER removed — the catch's removeCanvas handoff never ran, the room lives (contrast the 2.5 throw-after-append legs above, where it always does)");
  const page = added.find((n) => n.attrs?.get("data-page") === "site");
  assert.ok(page, "the site page mounted on this boot");
  const texts = [page!, ...collectTree(page!)].map((n) => n.textContent);
  assert.ok(!texts.includes("The arcade didn't open."), "no WORKBENCH_HEADING failure panel — a healthy room is not mislabelled (DW-30's law, executed at the page tier)");
  assert.ok(storeMap.has(VISITOR_KEY), "the identity service minted a visitor id on this boot (clean slate + boot = fresh mint)");
  assert.match(storeMap.get(VISITOR_KEY)!, UUID_V4_SHAPE, "the fallback visitorId is a LEGAL v4 (version nibble 4, variant nibble [89ab]) — pinned against storage.ts's OWN UUID_V4_SHAPE law, the same shape the pre-boot native mint produced");
  b.debug.containment.injectFault(REC311.id, "dw30 boot witness");
  const rows = [...storeMap.entries()]
    .filter(([k]) => k.startsWith("arcade.rec."))
    .flatMap(([, v]) => JSON.parse(v) as Array<Record<string, any>>)
    .filter((r) => r.gameId === REC311.id && r.fault);
  assert.ok(rows.length >= 1, "the boot-attach attract run fault-sealed into the device store (the 3.11 recorder path stays intact under the guard)");
  assert.match(rows[rows.length - 1]!.bootEpoch, UUID_V4_SHAPE, "the bootEpoch SEALED INTO the recording rode the guarded mint too — the second pre-DW-30 site, witnessed end to end through the recorder (mutation: mint bootEpoch directly and catch-fallback to any non-v4 string: the boot still stands, THIS pin reddens)");
});
