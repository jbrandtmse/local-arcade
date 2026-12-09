// Browser entry: the render side only (AD-3 — render is decoupled from the
// fixed-tick kernel). Story 1.2 makes it a first-person visit: the Core
// input service (AD-7) captures devices, the player controller runs as a
// kernel system inside the global tick (AD-15), and the camera merely READS
// player tick state at render — no motion is computed in render. Nothing
// here creates any DOM besides the canvas the renderer owns: no lock prompt,
// no HUD, no overlay of any kind (UX-DR18, AD-24, NFR-8). Pointer-lock
// denial falls back silently to drag-look inside the input service.
//
// Story 1.9 extends that posture two ways, both at the device edge:
//   - the whole boot body moved into ONE bootArcade() function behind a
//     try/catch: the catch IS the boot gate — renderer construction is
//     the usual thrower (no WebGL2), but any boot-phase throw lands on
//     the workbench panel (core/workbench.ts, AD-24's sanctioned outside-
//     fiction state), and the append receipt (bootCanvas) keeps the
//     remove-first law true even for faults AFTER the canvas is in.
//     Every boot law substring (boot-eager
//     identity, the single DOM append, the two rAF sites, system order)
//     survives the wrap byte-unchanged.
//   - the entry sequence (core/entry.ts) owns the camera and the input
//     gate until its phase is "control": the street-door beat is tick-
//     driven inside the loop (a supervisor-wrapped system before "player"),
//     and the canvas mount/remove still happens nowhere in this file.
//
// Story 2.4 extends the entry with the exit view, all at the device edge:
// the settings service boots EAGERLY and its rows ride the consumers as
// live getters (camera FOV, player bob, input tuning, audio master gain +
// focus strength, cabinet tempo); walking out the now-open front door
// crosses a tick-detected plane that mounts the same-document Settings
// panel and releases pointer lock (a deep link with the settings hash
// boots the same view). The panel and the vignette overlay are BUILT in
// core/settings-ui.ts — this file still grows no markup (the no-ui-dom
// leg counts their DOM over there), and the room never stops ticking
// while the panel is up (AD-23: the absence laws pay the queue cost).
//
// Story 2.5 extends the boot edge with the site page (core/site-page.ts):
// the page mounts FIRST — before the renderer exists — and a synchronous
// WebGL2 support probe answers before any canvas is created. Fail: the
// page's own failure block carries the copy, bootArcade never runs, and
// the entry never half-loads. Pass: the shipped boot continues and the
// entry beat keeps ticking behind the opaque page until the entry control
// dismisses it. The renderer's canvas carries its assistive-tech entry
// label (role + aria-label from one constant), and the page's skip link
// drives the same idempotent exit view the settings hash uses. All page
// DOM lives in core/site-page.ts — this file still grows no markup (the
// no-ui-dom leg counts the page's DOM over there).

import * as THREE from "three";
import { createKernelLoop, type EventRecord, type KernelLoop } from "./loop.ts";
import { math, type GameInstance } from "./contract/index.ts";
import { attachGameEntries, type Containment } from "./containment.ts";
import { createInputService } from "./input/index.ts";
import { SEAT_KEYS } from "./input/seat-keys.ts";
import { createEntrySequence, type EntrySequence } from "./entry.ts";
import { mountWorkbench } from "./workbench.ts";
import {
  aimMultiplier,
  banterGain,
  bindingTable,
  bobAmplitude,
  createSettingsService,
  fov,
  focusStrength,
  masterGain,
  tempoEveryN,
  type SettingsRows,
  type SettingsService,
} from "./settings.ts";
import {
  mountSettingsPanel,
  mountVignetteOverlay,
  setVignetteVisible,
  type SettingsEl,
  type SettingsPanel,
} from "./settings-ui.ts";
import {
  CANVAS_LABEL,
  mountSitePage,
  probe3d,
  type SitePage,
} from "./site-page.ts";
import { createClaimCheckService, type ClaimCheckService } from "./claim-check.ts";
import { createPlayerController, EYE_HEIGHT, TARGET_REACH, type PlayerController } from "./player.ts";
import { createSeatService, type BusyGate, type SeatService } from "./seat.ts";
import { createPatronScheduler, type PatronScheduler } from "./patrons/scheduler.ts";
import { createFigurePresenter, type FigureOffset, type FigurePresenter } from "./patrons/presenter.ts";
// Story 3.17 (AD-25/DW-136): the ONE kernel dialogue stage is constructed
// HERE and handed to the scheduler — main.ts is the only wiring site, and
// the exactly-one `drainDialogueLines()` consumer is pinned at the audio
// system below (main-glue census).
import { createDialogueStage } from "./patrons/dialogue.ts";
// Story 3.17: the wait-stance standoff moved out of this file into the
// single-config home (3.17 review pass 1 carried patch).
import { FIGURE_WAIT_STANDOFF_M } from "./tuning.ts";
import { browserStoragePort, createStorageService, type StorageService } from "./storage.ts";
// Story 3.11 (AD-26): the run recorder + its ring service. The ring lives in
// storage.ts (AD-16's sole device-store owner — the second service in that
// one module); a SEPARATE import line keeps the 1.8 import string the
// main-glue tier pins byte-identical.
import { createRecordingRing } from "./storage.ts";
// DW-30 (Story 3.15): the bootEpoch nonce mints through storage's guarded
// mint (the http-origin condition must not kill the boot) — a SEPARATE
// import line again, the same idiom that keeps the 1.8 pin byte-exact.
import { mintUuidV4 } from "./storage.ts";
import { createRunRecorder, type RunRecorder } from "./recorder.ts";
import { createReplayService, type ReplayService } from "./replay.ts";
// Story 3.14 (AD-27): the wake core — one awake predicate (imported from
// the budget's), the shared ear, the advance schedule, and the kernel
// system that writes the loop's per-instance advance flags.
import { createWakeSystem, type WakeSystem } from "./wake.ts";
import { ENTRY_SPAWN, collisionVolumes } from "./room/collision-volumes.ts";
import { buildRoomScene, type CabinetLightHandle, type Three } from "./room/scene.ts";
import { frontDoorHandleYaw, frontDoorOpenPose, frontDoorRamp } from "./room/door.ts";
// Story 3.17 (AD-24/FR-4): the banter-sign census — one subtitle sheet per
// busy placement, posed by the claim-check coin-door law (the leaf module
// holds the geometry law; this file only mounts the meshes and paints).
import { banterSignSurfaces, type BanterSignSurface } from "./room/banter-signs.ts";
import {
  SPILL_INTENSITY,
  buildSpillNodes,
  glowPulse,
  hazeFactor,
  type AtmosphereDebug,
  type SpillNodeHandle,
} from "./room/atmosphere.ts";
import { CARD_INK, ROOM_BLACK, WALL_WARM, toCss } from "./room/tokens.ts";
import {
  compositeScreen,
  createBanterSignHold,
  paintBanterSign,
  repaintScreen,
  type CanvasFactory,
} from "./room/surfaces.ts";
import {
  CABINET_LIGHT_INTENSITY,
  SCREEN_ATTRACT_CAP_M,
  SCREEN_NEXT_CAP_M,
  cabinets,
  cabinetAABB,
  coinDoorOpen,
  coinDoorPose,
  cabinetPlacements,
  placementByVolumeId,
  placementGeometry,
  screenPaintStep,
  shellForType,
  stepCabinetPhase,
  toggleCoinDoor,
  type CabinetRuntime,
} from "./room/cabinets.ts";
import { gameRegistry } from "../generated/game-registry.ts";
import {
  createAudioManager,
  createSilentGraph,
  createWebAudioGraph,
  type AudioManager,
  type AudioGraph,
} from "./audio/manager.ts";

declare global {
  interface Window {
    /** Non-visual state handle for headless QA and the lead's console
     * smoke (Design Notes item 6) — nothing is rendered or announced.
     * 1.4 adds the cabinet runtime (phase + coin doors) for the console
     * liveness/targeting smoke; 1.6 adds the Patron scheduler (occupancy
     * per busy cabinet + queue) and the figure presenter (reaction); 1.7
     * adds the containment handle — faultedFor reads + injectFault, the
     * console-only smoke trigger that drives the real fault chain
     * (UX-DR18: zero UI announces a fault; the fallback IS the fiction);
     * 1.8 adds the storage/identity service (AD-16: visitorId + Personal
     * Bests + Patron-run table — the console smoke reads the table, zero
     * UI announces it); 1.9 adds the entry sequence (phase + the
     * timeToPlayableMs measurement + failNow(), the console-only trigger
     * that drives the workbench swap through the real law); 2.1 adds the
     * Core Audio Manager (graph state + per-chain occupancy/occlusion/mix
     * debug view — the console smoke reads the law's numbers; whether it
     * SOUNDS right is a by-ear check, never claimed from this surface);
     * 2.3 adds the atmosphere leg — per-cabinet distanceM / hazeFactor /
     * pulseApplied / glowIntensity rows the frame writes from tick state
     * every frame (the smoke walk reads the gradient's NUMBERS; the
     * by-sight visual read stays the deferred browser tier); 2.4 adds the
     * settings service (effective device rows + stored/degraded flags —
     * device-layer only, never sim state) and the guarded game-instance
     * map (the boot tier's stateHash-identity pin reads the LIVE instances
     * to prove a settings change leaves seeded runs byte-identical); 2.5
     * adds the site-page controller (state() — the console smoke and the
     * boot tier read whether the page is open/closed/failed; the page is
     * outside-fiction pre-entry DOM, zero room-surface claims). */
    arcadeDebug: {
      player: PlayerController;
      loop: KernelLoop;
      cabinets: CabinetRuntime;
      seat: SeatService;
      scheduler: PatronScheduler;
      presenter: FigurePresenter;
      containment: Containment;
      storage: StorageService;
      /** Story 3.11 (AD-26): the run recorder's debug view — open runs +
       * fault-closed ids (state() only; the sealed recording bytes live in
       * the device store, and the L2 audit reaches them through localStorage
       * like any other store consumer). */
      recorder: RunRecorder;
      /** Story 3.12 (AD-26/CAP-13): the in-room replay service — enter
       * (visitor-driven), busyFor, step, drainPending, state() (the debug
       * view of active replay sessions). */
      replay: ReplayService;
      /** Story 3.13 (FR-18/AD-25): the claim-check fixture — view/state
       * read-backs for the loop QA, the offer set the card stages, and the
       * download/submit/watch-here actions (state() only; the POST itself
       * fires only from the room's own submit path, core/report.ts). */
      claimCheck: ClaimCheckService;
      entry: EntrySequence;
      audio: AudioManager;
      atmosphere: AtmosphereDebug[];
      settings: SettingsService;
      instances: Map<string, GameInstance>;
      sitePage: SitePage;
      /** Story 3.7 (DW-44): the LIVE renderer's posture row the L2 room
       * audit reads back — tone curve by NAME (the raw constant is a
       * number; a name is what the audit cites), exposure, output colour
       * space, and the anisotropy cap the canvas-texture seam clamps
       * every painted texture against. State only — zero control surface. */
      renderer: ArcadeRendererPosture;
      /** Story 3.14 (AD-27): the wake system's read-back — state() =
       * {audit, tick, awakeIds, advance}. The room-tier legs and the l2
       * liveness leg poll it; the advance decisions stay inside the wake
       * core (state only, zero control surface). */
      wake: WakeSystem;
      /** Story 3.17 (FR-4/AC3, witness 10): the banter sheets' ACTUAL
       * painted state — per-volumeId the line the sheet last painted
       * (null = blank paper) and the subtitle hold's queued depth behind
       * it. The frame writes both from the hold every frame; the L2
       * banter-signs leg polls the PAINTED half, so the sheet's real
       * paint is witnessed in the built room, not only at the drain
       * seam. State only — zero control surface. */
      banter: { painted: Map<string, string | null>; depth: Map<string, number> };
    };
  }
}

/** Story 3.7 (DW-44): the arcadeDebug renderer posture row's shape — plain
 * scalars, nothing the page itself is supposed to read (QA surface only). */
interface ArcadeRendererPosture {
  toneMapping: string;
  toneMappingExposure: number;
  outputColorSpace: string;
  maxAnisotropy: number;
}

/** Tone-curve constant -> readable name (DW-44's posture witness). The
 * shipped law sets ACESFilmic (bootArcade); any other curve answers with
 * its name, and an unrecognised number answers as custom(N) — the row
 * never renders a bare number the audit would have to re-derive. */
function toneCurveName(toneMapping: THREE.ToneMapping): string {
  switch (toneMapping) {
    case THREE.NoToneMapping:
      return "none";
    case THREE.LinearToneMapping:
      return "linear";
    case THREE.ReinhardToneMapping:
      return "reinhard";
    case THREE.CineonToneMapping:
      return "cineon";
    case THREE.ACESFilmicToneMapping:
      return "ACESFilmic";
    case THREE.AgXToneMapping:
      return "AgX";
    case THREE.NeutralToneMapping:
      return "Neutral";
    default:
      return `custom(${toneMapping})`;
  }
}

// Story 1.9 (AC4) boot gate, extended by Story 2.5 (AC1/AC3): the whole
// boot body still sits behind ONE try/catch, now wrapping bootSite() —
// which mounts the site page (core/site-page.ts) FIRST, runs the
// synchronous WebGL2 support probe, and only a supported environment ever
// reaches bootArcade(). Renderer construction stays the usual thrower (a
// browser without WebGL2 — three 0.187's floor), and the catch still spans
// every boot-phase throw — but the handoff target moved: the failure goes
// to the PAGE (removeCanvas(bootCanvas) drops any already-appended 3D
// canvas through the page's own single body removal FIRST, then
// showFailure() replaces the page's content), because the pre-boot failure
// panel now lives ON the site page (AC3). mountWorkbench keeps exactly ONE call
// site in this file — the one-shot mid-run stall swap further below, whose
// entry.ts stall law stays byte-identical. bootCanvas is still the
// append's receipt, so the body never holds two canvases on any path
// (1.9's every-path law survives the move). Every pre-existing boot law
// substring is byte-unchanged inside bootArcade(); a throwing handoff is
// one logged line — the catch itself must never die uncaught.
let bootCanvas: HTMLCanvasElement | null = null;
// (sitePage carries NO `= null` initializer on purpose: bootSite() assigns
// it from inside its own function body, and control-flow analysis can only
// see the initializer at the catch — an explicit `undefined`/null would
// collapse the `sitePage != null` guard below to never. bootCanvas above
// does have its initializer; this line governs sitePage only.)
let sitePage: SitePage | undefined;
// 2.5 skip-link seam: openExitView is a closure inside bootArcade (it
// needs settings/input/player), and bootArcade hands the hook its
// reference before any click can land — a probe-fail page never reaches
// the handler (its failure block carries no skip link). The hook reuses
// the SAME idempotent path the #settings hash hook below uses: never a
// reload, never a hash clear (2.4's BH-9 posture).
let openSettingsHook: () => void = () => {};
try {
  bootSite();
} catch (err) {
  console.error("[boot] the arcade could not open:", err);
  try {
    if (sitePage != null) {
      // The canvas leaves FIRST — 1.9's every-path law ("never holds two
      // canvases on any path") must not wait on the failure block's own
      // build (a throwing showFailure would otherwise strand the canvas).
      if (bootCanvas != null) sitePage.removeCanvas(bootCanvas); // the append receipt leaves via the page's own single body removal
      sitePage.showFailure();
    }
  } catch (mountErr) {
    console.error("[site-page] the failure block could not mount:", mountErr);
  }
}

// Story 2.5 (AC1/AC3): the page mounts before the renderer exists —
// first in DOM order, so every later surface (canvas, vignette, settings
// panel) paints above it — and the probe answers before renderer
// construction: on fail the failure block replaces the page's content,
// bootArcade() never runs, and the entry never half-loads (zero canvases
// ever appended; Decided-in-stage 1: the page overlays the auto-running
// beat rather than gating it — 2.4's #settings-at-load posture, and every
// entry.ts exact-tick pin stays byte-preserved). On pass the shipped boot
// continues untouched until the entry control dismisses the page.
function bootSite(): void {
  sitePage = mountSitePage(document, {
    onEnter: () => {
      sitePage?.close();
      // DW-65 (Story 3.7): closing the page is only half the exit law —
      // focus LANDS on the canvas (programmatically focusable via the
      // tabindex="-1" bootArcade sets), so the visitor's first keystroke
      // reaches the room without a click. bootCanvas is set whenever an
      // Enter control exists (bootArcade ran — the failure block carries
      // no Enter), and the optional chain keeps every path safe.
      bootCanvas?.focus();
    },
    onSettings: () => openSettingsHook(),
    onReload: () => location.reload(),
  });
  if (!probe3d(document)) {
    sitePage.showFailure();
    return;
  }
  bootArcade();
}

function bootArcade(): void {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  // Story 2.5 (AC2, UX-DR22): the canvas's assistive-tech entry name —
  // role="img" + aria-label from the single exported constant, set on the
  // renderer's own element at construction (Decided-in-stage 7: a canvas
  // whose rendered content is otherwise unexposed). The boot shim's
  // domElement attribute recorder asserts the pair at the boot tier;
  // setAttribute stays unbanned in the no-ui-dom main.ts leg on purpose —
  // this labels a node, it grows no markup.
  renderer.domElement.setAttribute("role", "img");
  renderer.domElement.setAttribute("aria-label", CANVAS_LABEL);
  // DW-65 (Story 3.7, focus law): the canvas is a PROGRAMMATIC focus
  // target only. The site page's Enter control lands focus here (bootSite
  // below) so the first keystroke reaches the room without an intervening
  // click, and the L2 audit's focus leg reads document.activeElement right
  // after the click. tabindex="-1" keeps it OUT of the tab ring: role="img"
  // promises no operable content a Tab stop should serve, and the panel's
  // focus ring is the room's only visible focus story. setAttribute stays
  // unbanned in the no-ui-dom main.ts leg on purpose — it labels/focuses
  // a node, it grows no markup.
  renderer.domElement.setAttribute("tabindex", "-1");
  // Story 2.0 (brief section 5): the tone-curve substrate the DW-23
  // exposure law is re-pinned against — ACES filmic at exposure 1.0. The
  // scene.test.ts exposure pins derive their literals from measurements
  // against exactly this curve (three 0.187.0).
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(ROOM_BLACK, 1);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  document.body.appendChild(renderer.domElement);
  bootCanvas = renderer.domElement; // AC4 receipt: the boot catch hands THIS canvas to the mount, never a stale second one

  // Story 2.4 (AC4/UX-DR20): settings boot EAGERLY — before any consumer
  // exists (the storage.visitorId pattern below): FOV feeds the camera
  // construction on the next line, and the player/input/audio/cabinets
  // wiring closes over the live rows. The device store is reached ONLY
  // through storage.ts's browser-port factory (the single-owner scan binds
  // that — this file never names it), and the reduced-motion seed port is
  // a local matchMedia read (AD-18: zero outbound calls). First visit
  // seeds the comfort preset ON; a stored payload rides verbatim.
  const settings = createSettingsService({
    storage: browserStoragePort(),
    prefersReducedMotion: () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  });

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov(settings.rows()), window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.rotation.order = "YXZ"; // yaw then pitch, matching the player controller's convention

  // Story 1.3: the authored room — volumes/zones/slots/signage/tokens extruded
  // to meshes and lights ONCE here (static authored scene, AD-3/AD-15). The
  // painters take injected OffscreenCanvas factories, so the page still grows
  // exactly one DOM node: the renderer canvas below (no-ui-dom pin).
  const makeCanvas: CanvasFactory = (width, height) => new OffscreenCanvas(width, height);
  const three: Three = {
    boxGeometry: (w, h, d) => new THREE.BoxGeometry(w, h, d),
    extrudeGeometry: (points, depth) => {
      // Brief step 1: the authored profile as a Shape, extruded along +Z
      // with no bevel (hard plywood edges).
      const shape = new THREE.Shape();
      shape.moveTo(points[0]!.x, points[0]!.y);
      for (const pt of points.slice(1)) shape.lineTo(pt.x, pt.y);
      shape.closePath();
      return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    },
    cylinderGeometry: (radiusTop, radiusBottom, height, radialSegments) =>
      new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments),
    sphereGeometry: (radius, widthSegments, heightSegments) =>
      new THREE.SphereGeometry(radius, widthSegments, heightSegments),
    standardMaterial: (params) => new THREE.MeshStandardMaterial(params as THREE.MeshStandardMaterialParameters),
    mesh: (geometry, material) =>
      new THREE.Mesh(geometry as THREE.BufferGeometry, material as THREE.Material | THREE.Material[]),
    group: () => new THREE.Group(),
    pointLight: (color, intensity, distance) => new THREE.PointLight(color, intensity, distance),
    ambientLight: (color, intensity) => new THREE.AmbientLight(color, intensity),
    canvasTexture: (source) => {
      const texture = new THREE.CanvasTexture(source as CanvasImageSource);
      // Brief section 5: painted sheets are sRGB and stay sharp at grazing
      // angles — every CanvasTexture the seam ever makes gets both.
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return texture;
    },
    markTextureUpdated: (texture) => {
      (texture as THREE.Texture).needsUpdate = true; // repaint of a live screen
    },
  };
  const handles = buildRoomScene(three, scene, makeCanvas);

  // Story 2.3 (AC2): the pillar-bleed tier — authored spill point lights
  // around the occluder volumes' FAR edges, built ONCE from the SAME
  // collision-volume records the audio raycasts ride (AD-7) but read as
  // plain data, never through core/audio/: the visual law is authored
  // around the same blockers, asymmetrically by design (the
  // atmosphere.test.ts source scan pins the asymmetry). The tier names no
  // shell part or mesh — placements + volumes + authored constants only —
  // so any cabinet rebuild re-mounts it untouched (DW-29 separation).
  // BUILT DARK; the frame ramps them (the frontDoor street-pair posture).
  const spillNodes = buildSpillNodes(three, scene, collisionVolumes, cabinetPlacements);

  // Story 2.3 (AC1/AC3): per-cabinet glow rigs — each built halo/spill
  // pair, the authored body centre the haze measures camera distance from,
  // this cabinet's bleed nodes, and one console-smoke row. All precomputed
  // at boot; frame() only WRITES these rows from tick state (no new
  // per-frame allocation).
  interface CabinetGlowRig {
    pair: CabinetLightHandle;
    center: { x: number; z: number };
    bleed: SpillNodeHandle[];
    leg: AtmosphereDebug;
  }
  const glowRigs: CabinetGlowRig[] = [];
  const rigsByVolumeId = new Map<string, CabinetGlowRig>();
  for (const pair of handles.cabinetLights) {
    const rig: CabinetGlowRig = {
      pair,
      center: placementGeometry(placementByVolumeId(pair.volumeId).slotId).center,
      bleed: [],
      leg: { volumeId: pair.volumeId, distanceM: 0, hazeFactor: hazeFactor(0), pulseApplied: glowPulse(0), glowIntensity: CABINET_LIGHT_INTENSITY * glowPulse(0) * hazeFactor(0) },
    };
    glowRigs.push(rig);
    rigsByVolumeId.set(pair.volumeId, rig);
  }
  for (const node of spillNodes) {
    const rig = rigsByVolumeId.get(node.volumeId);
    if (rig == null) {
      throw new Error(`buildSpillNodes: node for volume "${node.volumeId}" has no cabinet light handle (placements and scene handles out of sync)`);
    }
    rig.bleed.push(node);
  }
  const atmosphereLegs = glowRigs.map((r) => r.leg);

  // Story 3.11 (AD-26/AD-16): the run recorder and its ring service. The
  // ring is the second device-store service in core/storage.ts (the single-
  // owner scan keeps its grip on the whole device); the recorder itself is
  // store-blind and rides the injected sink. Built BEFORE the loop so the
  // supervisor's onFault fan-out below closes over an initialized const
  // (boot-hook faults would otherwise hit the TDZ and the supervisor would
  // swallow it — the console line still lands, but the fan-out law reads
  // straight). Construction touches no device bytes (I/O matrix: zero writes
  // at boot attach; the first write is a cadence flush or a seal).
  // Story 3.12 (AC8/DW-106): the per-boot epoch nonce — minted ONCE at
  // kernel boot (UUIDv4, the AD-16 visitor-id idiom), injected into the
  // recorder AND the ring TOGETHER: the run identity is now the TRIPLE
  // (gameId, openTick, bootEpoch), so a boot-2 tick-0 attract row can no
  // longer overwrite boot-1's sealed tick-0 row. Stamped verbatim on every
  // recording; it never crosses the sim/seed seam (the wrapper never sees
  // it — determinism untouched) and re-drive ignores it.
  const bootEpoch = mintUuidV4();
  const recordingRing = createRecordingRing(browserStoragePort(), { bootEpoch });
  const recorder = createRunRecorder({
    ring: recordingRing,
    bootEpoch,
    // AD-4 fallback: an attract mode-call carries no seed argument, so the
    // recorded seed for those runs is the registry entry's authored seed.
    seedOf: (gameId) => gameRegistry.find((e) => e.id === gameId)?.seed,
  });

  // The kernel loop drives instances from the build-generated registry plus
  // the player system; wall-clock only feeds the accumulator (AD-3).
  const loop = createKernelLoop({
    now: () => performance.now(),
    schedule: (cb) => requestAnimationFrame(cb),
    onFault: (entry) => {
      console.error(`[supervisor fault] tick=${entry.tick} id=${entry.errorId}: ${entry.message}`);
      // Story 3.11 (AD-15/AD-26): the fault fan-out — the boot smoke's ONE
      // console line above stays byte-unchanged; the recorder's consumer
      // seals the faulted game's open run with the fault marker (sim-state
      // hooks only; recorder.ts law, device-blind by construction). The
      // supervisor still wraps the whole consumer in its own try/catch — an
      // added consumer cannot take the room down any more than the console
      // line could.
      recorder.onFault(entry);
    },
  });

  // Story 1.5's boot body (kernel-owned TickInput per entry, presentation
  // canvases handed out through the injected makeCanvas) MOVED to the 1.7
  // containment seam: attachGameEntries runs every factory through the
  // supervisor under hook "boot" (DW-2 — a throwing factory logs one fault
  // and the entry stays unattached; the page still opens), registers each
  // surviving instance GUARDED (first sim fault quarantines it — AC1), and
  // hands back the same maps plus the containment handle. The loop's
  // supervisor is the one room record sink; its onFault prints the single
  // "[supervisor fault]" line the smoke watches.
  const supervisor = loop.supervisor;
  const { containment, instances, instanceInputs, presentations } = attachGameEntries(
    gameRegistry,
    loop,
    supervisor,
    makeCanvas,
  );
  // Story 3.11 (AD-26): the boot-attach open site — every ATTACHED game's
  // attract run starts recording at tick 0 (attach law leaves the instance in
  // attract; a factory that faulted under hook "boot" never reached this map,
  // and a boot fault precedes any open — the census in core/recorder.test.ts
  // pins these three kernel open sites and no others). The TickInput handle
  // is stashed here for the scheduler's later opens (it never touches input
  // itself); the seed resolves through seedOf (authored entry seed, AD-4).
  for (const [gameId, instance] of instances) {
    const tickInput = instanceInputs.get(gameId);
    if (tickInput == null) continue;
    recorder.open({ gameId, mode: "attract", instance, input: tickInput });
  }

  // First-person shell: the authored Arcade Room AABB list (1.3) drives
  // blocking through the untouched 1.2 resolver, and the visitor spawns just
  // inside the street-side door facing the room (ENTRY_SPAWN, room data).
  const player = createPlayerController(collisionVolumes, ENTRY_SPAWN);
  const input = createInputService(
    {
      requestPointerLock: () => {
        // Denial (Esc cooldown, gesture policy) must stay silent at every layer,
        // console included (AC3): newer engines return a promise that rejects.
        void Promise.resolve(renderer.domElement.requestPointerLock()).catch(() => {});
      },
    },
    // Story 2.4 (AD-7): the settings rows ride the input service as LIVE
    // getters — a sensitivity/remap/look-source commit lands on the next
    // takeView with no rebuild, and the replay currency stays the shaped
    // DeviceView (AD-26: settings never fork a seeded run).
    {
      bindingTable: () => bindingTable(settings.rows()),
      lookSource: () => settings.rows().lookSource,
    // Review law: the page owns the keyboard/pointer while it is up —
    // radiogroup arrows and stray drags must not steer the room camera;
    // movement stays live so crossing back still closes the panel (AC7).
    lookEnabled: () => !exitViewOpen && !claimCheckMounted(),
      aimMultiplier: () => aimMultiplier(settings.rows()),
    },
  );
  // Story 3.5: the seat-key legend table moved to its single home
  // core/input/seat-keys.ts (the same table tools/gen-cards.mjs derives the
  // cabinet CONTROLS blocks from — one source, DW-78). The wiring below at
  // SEAT_KEYS[p.gameId] is unchanged from Story 1.5.
  // Story 1.6: the figure presenter holds the reaction library + figure
  // state; the Patron scheduler owns occupancy per busy placement. The seat
  // and the scheduler see ONLY their injected slices of each other (BusyGate
  // below, SeatHandover inside the scheduler) — the mutual reference is
  // resolved by call-time deferral, never by mutating a finished object.
  const presenter = createFigurePresenter();
  // volumeId -> gameId (Story 3.12): the replay-busy gate speaks gameId
  // (the replay session is per-Cabinet-per-game); the seat/busyGate speak
  // volumeId. One placement-derived map bridges the two (never hand-typed).
  const volumeToGame = new Map<string, string>();
  for (const p of cabinetPlacements) {
    if (p.gameId != null) volumeToGame.set(p.volumeId, p.gameId);
  }
  const busyGate: BusyGate = {
    busyFor: (volumeId) => scheduler.busyFor(volumeId),
    // Story 2.6 (DW-67): the sit-vs-wait branch and the sticky claim both
    // defer to the scheduler's live occupancy (busy is a texture).
    // Story 3.12 (AC7): an ACTIVE replay session on the Cabinet's game
    // counts as "playing" — mid-replay E claims the wait (sit blocked; the
    // scheduler/seat claim machinery honours it at a break).
    playingFor: (volumeId) =>
      scheduler.playingFor(volumeId)
      || (volumeToGame.has(volumeId) && replay.busyFor(volumeToGame.get(volumeId)!)),
    claimWait: (volumeId) => scheduler.claimWait(volumeId),
  };
  // 1.7: the containment predicate is injected deferred (BusyGate idiom) —
  // a faulted Cabinet falls back to the plain coin-door E law, and a seated
  // Visitor is released by the stand law the same tick the fault lands.
  const seat = createSeatService({
    player,
    cabinets,
    busy: busyGate,
    faultedFor: (gameId) => containment.faultedFor(gameId),
    recorder,
  });
  // One gate decides tracked-ness: a gameId-wired placement routes E through
  // the seat ONLY when it actually tracks (entry + declared controls + legend
  // keys present). An authoring gap (entry without controls, placement without
  // a legend map) keeps the plain 1.4 coin-door law for that cabinet instead
  // of throwing an untracked-seat fault on every E press.
  const seatTrackVolumeIds = new Set<string>();
  for (const p of cabinetPlacements) {
    if (p.gameId == null) continue;
    const entry = gameRegistry.find((e) => e.id === p.gameId);
    const instance = instances.get(p.gameId);
    const tickInput = instanceInputs.get(p.gameId);
    const keys = SEAT_KEYS[p.gameId];
    if (entry == null || entry.controls == null || instance == null || tickInput == null || keys == null) continue;
    seat.track({
      volumeId: p.volumeId,
      gameId: p.gameId,
      instance,
      input: tickInput,
      controls: entry.controls,
      keys,
    });
    seatTrackVolumeIds.add(p.volumeId);
  }
  // Records reach the presentation sink through the seat's forwarded drain
  // (AD-6 -> AD-11 seam); Story 1.6 moved the DRAIN itself to the patrons
  // system below, the sink stays here.
  seat.setEventSink((rec) => presentations.get(rec.gameId)?.onEvent?.(rec.event));

  // Story 1.6 (AD-23): one run state per busy, gameId-wired placement — busy
  // is room data read off the placement record, never a hand-typed id list.
  // Each is fed the registry entry's AUTHORED seed (derived autoplay runs
  // come off it, never a fresh roll) and its embedded impulse mapping. An
  // authoring gap keeps the cabinet attract-idle instead of faulting every
  // tick (1.5 precedent: authoring gaps degrade, they do not crash).
  // 1.7: the same containment predicate reaches the scheduler — faulted +
  // patron-autoplay lifts the figure (occupancy -> attract, queue voided),
  // and no autoplay launch fires while faulted.
  // Story 3.17 (AD-25/DW-136): the ONE kernel dialogue stage — fed by the
  // scheduler (every dispatched record, every run-open `start` cue, every
  // Patron->Patron handoff exchange), drained ONCE by the audio system
  // below. No other consumer exists and no other may be built (AD-25).
  const dialogueStage = createDialogueStage();
  const scheduler = createPatronScheduler({
    seat,
    player,
    presenter,
    stage: dialogueStage,
    faultedFor: (gameId) => containment.faultedFor(gameId),
    recorder,
    // Story 3.12 (AC7/AC6): the dwell-launch hold term — while a replay
    // session drives the Cabinet's game the scheduler launches NOTHING
    // (one driver per Cabinet; the scheduler has no replay reference of
    // its own, AC7's scan leg).
    heldFor: (gameId) => replay.busyFor(gameId),
  });
  for (const p of cabinetPlacements) {
    if (p.busy !== true || p.gameId == null) continue;
    const entry = gameRegistry.find((e) => e.id === p.gameId);
    const instance = instances.get(p.gameId);
    if (entry == null || instance == null || entry.seed == null) continue;
    scheduler.track({
      volumeId: p.volumeId,
      gameId: p.gameId,
      instance,
      seed: entry.seed,
      impulses: entry.impulses ?? {},
      // Story 3.17 (DW-136 embedding half): the authored dialogue tree
      // rides the registry entry verbatim (gen-embedded; absent = this
      // Cabinet voices nothing from a game tree — moon-patrol stays
      // byte-identical, handoff banter still voices).
      dialogue: entry.dialogue,
    });
  }

  // Story 3.12 (AD-26/CAP-13): the in-room replay service — the kernel
  // instance kind `replay`, entered ONLY by the Visitor seam below
  // (arcadeDebug.replay — the diegetic claim-check card is 3.13's AD-25
  // fixture). Entry: ring read leg (AD-16) -> stale refusal (ruling 6,
  // attract untouched) -> incumbent recorder seal at the replay site
  // (census Decided 1b) -> fresh instance on the RECORDED seed (AD-4) ->
  // swap in the instances Map the frame loop reads (core/loop.ts and
  // core/containment.ts stay byte-unchanged — the loop has no replace seam).
  // Exit: end->attract reopen (the faultClosed guard keeps a faulted
  // Cabinet dark); takeover at a canonical break releases the SESSION and
  // the play row opens at the seat's EXISTING sites (Decided 2). The
  // injected predicates carry mutual exclusion (entry refuses while a
  // Visitor sits or a Patron autoplay run lives) and the AC7 claims read —
  // all plain-data views, zero interface widening (the 1.8 idiom).
  const replay = createReplayService({
    ring: recordingRing,
    recorder,
    instances,
    createSimOf: (gameId) => gameRegistry.find((e) => e.id === gameId)?.createSim,
    volumeOf: (gameId) => cabinetPlacements.find((p) => p.gameId === gameId)?.volumeId,
    occupiedFor: (gameId) => {
      const chair = seat.state();
      if (chair.seated && chair.gameId === gameId) return true;
      return scheduler.state().cabinets.find((c) => c.gameId === gameId)?.occupancy === "patron-autoplay";
    },
    claimFor: (volumeId) =>
      (scheduler.state().cabinets.find((c) => c.volumeId === volumeId)?.queue.length ?? 0) > 0,
    takeOver: (volumeId) => seat.takeOver(volumeId),
  });

  // Story 3.13 (FR-18/CAP-13/AD-25@221/AD-26:235): the claim-check fixture —
  // the AD-25 tip-jar law in room action: a Core-owned, placement-ridden
  // fixture standing at every Cabinet, owning its staging state with no
  // manifest and no game cooperation. Built AFTER the replay service because
  // watch-here rides that service's enter seam (3.12 ruling 7's deferred
  // diegetic affordance lands here; replay.enter is the ONLY entry — ruling
  // 2) and the ring's currentRecording read feeds the offer set (AD-16: the
  // fixture sees an injected predicate, never the device store). faultedFor
  // / doorOpenFor are the containment and coin-door reads behind the E-law
  // composite below (the story's Given: the misbehaving Cabinet offers the
  // report at its open coin door, epics.md:759-761). The doc slice + blob
  // seams are the browser edge (mountSettingsPanel's `doc: document` idiom —
  // this file still grows no markup, the no-ui-dom four-module census binds
  // the DOM to core/claim-check.ts; the cast is the SettingsDoc-family shape
  // widening this module's own slice needs — settings-ui.ts and its style
  // family stay byte-untouched). The POST lives in core/report.ts ONLY;
  // this wiring names no fetch.
  const claimCheck = createClaimCheckService({
    doc: document,
    offerOf: (gameId) => recordingRing.currentRecording(gameId),
    enterReplay: (gameId) => replay.enter(gameId),
    replayBusyFor: (gameId) => replay.busyFor(gameId),
    faultedFor: (gameId) => containment.faultedFor(gameId),
    doorOpenFor: (volumeId) => coinDoorOpen(cabinets, volumeId),
    makeBlob: (text) => new Blob([text], { type: "application/json" }),
    objectUrlFor: (blob) => URL.createObjectURL(blob as Blob),
    revokeObjectUrl: (url) => URL.revokeObjectURL(url),
  });
  // The sheet-mount read for the look gate below (the settings-page review
  // law: the page owns the keyboard while it is up — the note input needs
  // real keys, so look is gated while ANY claim-check sheet is mounted;
  // movement stays live, the visitor can walk away and E/Leave dismiss).
  function claimCheckMounted(): boolean {
    for (const p of cabinetPlacements) {
      if (claimCheck.isOpenFor(p.volumeId)) return true;
    }
    return false;
  }

  // Story 1.8 (AD-16): the storage/identity service — the spine's SVC box,
  // created beside seat/scheduler with the same options-injection posture
  // (browser-edge defaults: the device-store port behind the service's own
  // try/catch, crypto.randomUUID for the id — the glue itself never names the
  // store, the no-ui-dom single-owner scan binds that). The identity is generated
  // EAGERLY at boot — "first visit generates" — the id exists before the
  // door opens (1.9's boot beat rides this wiring). The score table below
  // reaches ONLY the presentation half (AD-16/AD-28): the sim never sees it.
  // Story 3.8 (CAP-11 half, AD-12/AD-16): the per-game score direction
  // resolves from the registry entry's authored `scoreHigherIsBetter` —
  // the PB service stamps it at write, and a refurbish that flips the
  // direction marks the old bests legacy at read time (PBs keyed on the
  // stable gameId survive the flip untouched).
  const storage = createStorageService({
    higherIsBetterFor: (gameId) => gameRegistry.find((e) => e.id === gameId)?.scoreHigherIsBetter,
  });
  storage.visitorId();

  // Story 1.6 (AC2), extended by 3.17 (AC1/DW-68 continuation): the Patron
  // figures — three hard-cornered boxes (legs, torso, head) in the Wall Warm
  // token, built ONCE like every other scene part. 3.17 builds a PAIR per
  // busy Cabinet: the incumbent at the cabinet's authored play pose (the
  // seat law, reused through presenter.figurePose) plus a waiting Patron at
  // the wait stance (tuning's FIGURE_WAIT_STANDOFF_M behind the play spot,
  // along the slot's facing — the queue made visible). The frame only
  // RE-POSES from kernel state (the coin-door-pose idiom); no Patron shows
  // while the chair is attract-idle and Visitor-seated, and the wait figure
  // stands whenever scheduler.figureWaiting() holds (or a handoff carrier
  // is live — the incumbent stepping back).
  const FIGURE_PARTS = {
    legs: { w: 0.3, h: 0.6, d: 0.26, centerY: 0.3 },
    torso: { w: 0.44, h: 0.56, d: 0.3, centerY: 0.88 },
    head: { w: 0.24, h: 0.24, d: 0.24, centerY: 1.28 },
  } as const;
  interface PatronFigure {
    volumeId: string;
    base: { x: number; z: number };
    toward: { x: number; z: number };
    legs: THREE.Mesh;
    torso: THREE.Mesh;
    head: THREE.Mesh;
  }
  // The pair's ROLES are glue-side state: a drained HandoffRecord alone
  // swaps which mesh stands at the seat and which at the wait stance
  // (AD-23's declared handoff state — the kernel announces, the glue
  // swaps, the frame never decides). The per-tick carrier snapshots ride
  // the pair so render() never reads loop.tickCount (the 1.4 frame ban).
  interface FigurePair {
    volumeId: string;
    seat: PatronFigure;
    wait: PatronFigure;
    seatOffset: FigureOffset;
    waitOffset: FigureOffset;
    carrierLive: boolean;
  }
  const figurePairs: FigurePair[] = [];
  for (const p of cabinetPlacements) {
    if (p.busy !== true) continue;
    const pose = presenter.figurePose(p.volumeId);
    const geom = placementGeometry(p.slotId);
    const material = three.standardMaterial({ color: WALL_WARM });
    // The figure faces the cabinet like the seated visitor: from the play
    // pose back toward the body front plane = -slot facing.
    const toward = { x: -geom.facing.x, z: -geom.facing.z };
    const buildFigure = (base: { x: number; z: number }): PatronFigure => {
      const build = (spec: { w: number; h: number; d: number; centerY: number }): THREE.Mesh => {
        const partMesh = three.mesh(three.boxGeometry(spec.w, spec.h, spec.d), material) as THREE.Mesh;
        partMesh.position.set(base.x, spec.centerY, base.z);
        partMesh.visible = false; // attract at boot: no Patron stands yet
        scene.add(partMesh);
        return partMesh;
      };
      return {
        volumeId: p.volumeId,
        base,
        toward,
        legs: build(FIGURE_PARTS.legs),
        torso: build(FIGURE_PARTS.torso),
        head: build(FIGURE_PARTS.head),
      };
    };
    figurePairs.push({
      volumeId: p.volumeId,
      seat: buildFigure({ x: pose.x, z: pose.z }),
      // The waiting Patron stands BEHIND the play spot, further from the
      // cabinet along the slot's facing (the +facing direction points out
      // into the room — the same vector the figure's `toward` inverts).
      wait: buildFigure({
        x: pose.x + geom.facing.x * FIGURE_WAIT_STANDOFF_M,
        z: pose.z + geom.facing.z * FIGURE_WAIT_STANDOFF_M,
      }),
      seatOffset: { legsY: 0, torsoY: 0, torsoLean: 0, headY: 0 },
      waitOffset: { legsY: 0, torsoY: 0, torsoLean: 0, headY: 0 },
      carrierLive: false,
    });
  }
  // One figure's re-pose (the coin-door idiom, factored for the pair):
  // render READS visibility + the tick-tier offset; lean rides `toward`.
  function poseFigure(f: PatronFigure, visible: boolean, off: FigureOffset): void {
    f.legs.visible = visible;
    f.torso.visible = visible;
    f.head.visible = visible;
    if (!visible) return;
    const leanX = f.toward.x * off.torsoLean;
    const leanZ = f.toward.z * off.torsoLean;
    f.legs.position.set(f.base.x, FIGURE_PARTS.legs.centerY + off.legsY, f.base.z);
    f.torso.position.set(f.base.x + leanX, FIGURE_PARTS.torso.centerY + off.torsoY, f.base.z + leanZ);
    f.head.position.set(f.base.x + leanX, FIGURE_PARTS.head.centerY + off.headY, f.base.z + leanZ);
  }

  // Story 3.17 (AC3/AD-24/FR-4): the banter sign meshes + the per-Cabinet
  // subtitle hold. The sheet census is banterSignSurfaces (core/room/
  // banter-signs.ts — one per busy placement, room-sign kind, cap >= 0.06 m
  // at the claim-check coin-door pose); the paper mount follows the
  // Welcome-Flyer idiom in scene.ts — thin box sheet, painted canvas map,
  // PAPER-card stock colour, matte. Boot seed paints BLANK paper
  // (paintBanterSign's blank law), the mesh never moves afterwards, and
  // only `map` swaps as lines paint. surfaces.ts never imports
  // core/patrons/ (AD-1): the line records arrive duck-typed.
  const banterHold = createBanterSignHold();
  interface BanterSheet {
    volumeId: string;
    surface: BanterSignSurface;
    mesh: THREE.Mesh;
    material: THREE.MeshStandardMaterial;
    texture: THREE.Texture;
    /** The line this sheet PAINTED last (null = blank paper). Seeded null
     * per sheet (3.17 review pass 1 patch: no `undefined` sentinel — the
     * boot blank never repaints). */
    painted: string | null;
    /** Body-box footprint for the NEAR law (the scheduler.present AABB +
     * TARGET_REACH idiom, precomputed once — one geometry source). */
    reach: { minX: number; maxX: number; minZ: number; maxZ: number };
  }
  const BANTER_SHEET_T = 0.005; // thin as paper (the FLYER_T posture)
  const banterSheets: BanterSheet[] = [];
  for (const surface of banterSignSurfaces) {
    const texture = three.canvasTexture(
      paintBanterSign(
        makeCanvas,
        null,
        toCss(surface.stockHex),
        toCss(CARD_INK),
        surface.capHeight,
        surface.width,
        surface.height,
      ),
    ) as THREE.Texture; // the Three seam answers the untyped seam's object
    const material = three.standardMaterial({
      color: surface.stockHex,
      map: texture,
      roughness: 0.95,
    }) as THREE.MeshStandardMaterial;
    const facesX = surface.facing.x !== 0;
    const facesZ = surface.facing.z !== 0;
    if (facesX === facesZ) {
      throw new Error("a banter sign faces exactly one axis (the sign census and the room axes disagree)");
    }
    const mesh = three.mesh(
      three.boxGeometry(facesX ? BANTER_SHEET_T : surface.width, surface.height, facesX ? surface.width : BANTER_SHEET_T),
      material,
    ) as THREE.Mesh;
    mesh.position.set(surface.position.x, surface.position.y, surface.position.z);
    scene.add(mesh);
    const box = cabinetAABB(placementByVolumeId(surface.volumeId));
    banterSheets.push({
      volumeId: surface.volumeId,
      surface,
      mesh,
      material,
      texture,
      painted: null,
      reach: { minX: box.min.x, maxX: box.max.x, minZ: box.min.z, maxZ: box.max.z },
    });
  }
  // The painted-state mirror (witness 10's surface): the frame writes both
  // maps every frame from the hold + the sheets' actual paint; the L2
  // banter-signs leg polls the painted half, and the boot-glue tier pins
  // the composition gate AT this surface.
  const banterDebug: { painted: Map<string, string | null>; depth: Map<string, number> } = {
    painted: new Map(banterSheets.map((s) => [s.volumeId, null as string | null])),
    depth: new Map(banterSheets.map((s) => [s.volumeId, 0])),
  };
  // The NEAR law (diegetic reach): a sheet's dwell advances only while the
  // visitor stands within TARGET_REACH of that Cabinet's body box — the
  // scheduler.present AABB idiom, one geometry source; away, the hold
  // FREEZES the text (re-approach restarts a fresh full dwell inside the
  // hold — surfaces.ts, pinned at banter-signs.test.ts).
  function banterNear(sheet: BanterSheet): boolean {
    const p = player.state;
    const nx = Math.min(Math.max(p.x, sheet.reach.minX), sheet.reach.maxX);
    const nz = Math.min(Math.max(p.z, sheet.reach.minZ), sheet.reach.maxZ);
    const dx = p.x - nx;
    const dz = p.z - nz;
    return Math.sqrt(dx * dx + dz * dz) <= TARGET_REACH;
  }

  // Story 1.9 (AC1-AC3): the entry sequence — the street-door beat. A
  // supervisor-wrapped kernel system (AD-15: a throwing entry is a fault
  // record, the room keeps ticking, and the stall law still lands the
  // workbench), registered BEFORE "player" so its input gate composes the
  // view the player consumes on the SAME tick — playerView wraps the
  // seat's view from outside, so both existing laws stay byte-unchanged.
  // Wall-clock reaches the sequence only through the injected source, at
  // its two labelled points (init check, control stamp — AD-3).
  const entry = createEntrySequence({
    now: () => performance.now(),
    spawn: ENTRY_SPAWN,
    eyeHeight: EYE_HEIGHT,
  });
  // Story 3.11 (AD-3/AD-26): the recorder system, registered FIRST among the
  // kernel systems — before "entry" — the tick law in core/recorder.ts is
  // that capture(t) diffs the live controls BEFORE every game's sim-tick t
  // on that tick, so an input change is stamped with the tick that consumes
  // it (the Story 3.12 replay reads the same law). Stamps ride loop.tickCount
  // only — the recorder keeps no clock of its own (AD-3).
  loop.addSystem("recorder", () => recorder.capture(loop.tickCount));
  // Story 3.12 (AD-26): the replay system — registered immediately AFTER
  // "recorder" (the FIRST-among-systems pin at main-glue stays: the
  // recorder keeps systemNames[0]; replay is systemNames[1]). It advances
  // every active replay session by exactly one loop tick (AD-3 — the
  // session's own position is its clock) and takes its takeover/break
  // decisions BEFORE the patrons system arbitrates, so a Visitor's held
  // claim is honoured at the replay's break on the same tick. The replayed
  // instances are NOT loop-registered (core/loop.ts is append-only and
  // stays byte-unchanged) — the swap law lives in core/replay.ts.
  let replayRecords: EventRecord[] = [];
  loop.addSystem("replay", () => {
    replay.step();
    replayRecords = replayRecords.concat(replay.drainPending());
  });
  loop.addSystem("entry", () => entry.step());
  loop.addSystem("player", () => {
    // Seated -> zeroed axes/aim, E kept (the seat's view IS the DeviceView
    // contract; the player controller never learns why). 1.9: the entry
    // gate wraps OUTSIDE the seat law — until "control" the visitor owns
    // nothing, axes/aim/interact all quiet. 2.4 (UX-DR20): the third
    // argument is the EFFECTIVE bob amplitude from the comfort preset
    // (off = the authored token, low = half, full = zero); at the shipped
    // default rows the walk/bob law is byte-identical to 1.2.
    player.step(1, entry.playerView(seat.playerView(input.takeView())), bobAmplitude(settings.rows()));
  });

  // Story 2.4 (AC2): the walk-out exit detector. door-front's
  // blocksMovement flipped to false in the authored list (the volume stays
  // the kind:"door" occluder — the sound law is untouched), so the visitor
  // can cross the door plane; this system reads ONLY player tick state:
  // OPEN when the pose reaches the street edge inside the door gap, CLOSE
  // at the door's inner face (the gap between the two z values IS the
  // dead-band — no flapping on the boundary). Crossing outward mounts the
  // exit-view panel (core/settings-ui.ts — this file grows no markup) and
  // drops the pointer lock silently; crossing back closes it. The room
  // keeps ticking the whole time: the scheduler's presence predicate and
  // the off-chair void/re-arm laws ARE the queue-position cost (AD-23 —
  // no pause, no claim held, no navigation, no reload).
  const doorFront = collisionVolumes.find((v) => v.id === "door-front")!;
  const streetEdgeZ = collisionVolumes.find((v) => v.id === "street-floor")!.min.z;
  let exitViewOpen = false;
  // Review law (AC7): CLOSING is a CROSSING law, not a pose law — the
  // panel only tick-closes once the visitor has actually crossed outward
  // since this open. A #settings deep-link opens at ENTRY_SPAWN (inside
  // the close side); without this flag the entry→control handover would
  // silently tick-close the page ~210 ticks after load while the visitor
  // never crossed anything (mutation: drop the flag from the close branch
  // -> the boot tier's handover-survival leg reddens).
  let openedByCrossing = false;
  // One pending rebind capture at a time (review): a stale once-listener
  // surviving the panel would rebind a verb mid-run from the room.
  let pendingCapture: (() => void) | null = null;
  let panel: SettingsPanel | null = null;
  let vignetteOverlay: SettingsEl | null = null;
  function openExitView(): void {
    if (exitViewOpen) return;
    exitViewOpen = true;
    if (panel == null) {
      panel = mountSettingsPanel({
        doc: document,
        settings,
        onBack: () => {
          // Same-document re-entry: back at the authored spawn, facing in.
          // No claim is restored — the absence laws already ran while the
          // visitor was out (the cost stands, matrix "Re-enter" row).
          player.teleport({ ...ENTRY_SPAWN, pitch: 0 });
          closeExitView();
        },
        onRows: (rows) => applyRows(rows),
        captureKey: (reply) => {
          // The glue owns the ONE host keydown for rebind capture (the
          // module stays host-blind); Escape cancels. Review law: ONE
          // capture pending at a time — a second Rebind click cancels the
          // previous one, and closeExitView cancels whatever is pending
          // (an old once-listener surviving the panel would rebind a verb
          // mid-run from the room; the boot tier pins the cancel).
          if (pendingCapture != null) pendingCapture();
          const onKey = (e: KeyboardEvent): void => {
            window.removeEventListener("keydown", onKey);
            pendingCapture = null;
            reply(e.code === "Escape" ? null : e.code);
          };
          pendingCapture = (): void => {
            window.removeEventListener("keydown", onKey);
            pendingCapture = null;
            reply(null);
          };
          window.addEventListener("keydown", onKey);
        },
      });
    }
    // The outside view needs the cursor: release the lock SILENTLY (no
    // prompt, no message) and drop the device buffer like a tab hide, so
    // no held key walks through the panel (the visibilityChanged idiom).
    document.exitPointerLock();
    input.visibilityChanged();
  }
  function closeExitView(): void {
    if (!exitViewOpen) return;
    exitViewOpen = false;
    openedByCrossing = false;
    if (pendingCapture != null) pendingCapture(); // a pending capture dies with the panel
    panel?.unmount();
    panel = null;
    input.visibilityChanged();
  }
  loop.addSystem("exit", () => {
    // The exit law is CONTROL-phase law: during the entry beat the visitor
    // owns no movement, and the #settings deep-link opens the panel while
    // the (still entry-owned) pose sits inside the door — without this
    // gate the detector would close the panel on the first tick and the
    // matrix "#settings at load" row (panel over the street/entry context,
    // entry beat ticking behind it) could never hold.
    if (entry.phase() !== "control") return;
    const p = player.state;
    const outside = p.z >= streetEdgeZ && Math.abs(p.x) <= doorFront.max.x;
    if (outside) openedByCrossing = true;
    if (!exitViewOpen) {
      if (outside) openExitView();
    } else if (openedByCrossing && p.z <= doorFront.min.z) closeExitView();
  });

  // Story 1.4: the cabinet runtime mutates ONLY inside the tick — the phase
  // system advances it, and the coin door flips from the E handler the player
  // routes inside its own step (AD-15). Handlers register per placement
  // record, never per hand-typed id. 1.5: a gameId-wired placement routes
  // through the seat service; the rest keep the plain 1.4 toggle law.
  // Story 2.4 (AC5/AD-27): the calm-cabinets tempo wraps THIS call site —
  // the phase law, CABINET_PHASE_CYCLE_TICKS, and the containment sampling
  // stay byte-identical, and the wrap is tick-counted, never wall-clock
  // (AD-3). Calm advances one phase tick per two loop ticks: cabinets keep
  // moving and glowing, only the tempo changes (liveness invisible).
  let cabinetsTick = 0;
  loop.addSystem("cabinets", () => {
    cabinetsTick += 1;
    if (cabinetsTick % tempoEveryN(settings.rows()) === 0) stepCabinetPhase(cabinets, 1);
  });
  for (const p of cabinetPlacements) {
    if (seatTrackVolumeIds.has(p.volumeId)) {
      player.registerInteractable(p.volumeId, (id) => seat.handleInteract(id));
    } else {
      player.registerInteractable(p.volumeId, (id) => toggleCoinDoor(cabinets, id));
    }
  }
  // Story 3.13 (FR-18/UX-DR18: the single E verb gains "offer the report"):
  // the composite re-registration. player.ts:260-262 registerInteractable is
  // the interactables Map's LAST-WINS law, so this loop MUST come after the
  // 1.4/1.5 registrations above — those two lines stay byte-green as the
  // FALL-THROUGH bodies (the main-glue pins ride them untouched). The card
  // CONSUMES a press only (a) to dismiss an open sheet, and (b) at a
  // FAULTED Cabinet whose coin door is already OPEN — the misbehaving
  // Cabinet's fiction (Story 3.13's own Given, epics.md:759-761; the first
  // press at a faulted Cabinet is still the untouched 1.4 coin-door law via
  // seat.ts:402-408). Every other press falls through to the seat/toggle
  // law verbatim (l2's wait-claim presses and the slate-qa boot presses
  // keep their behavior). Mounting or dismissing the staging releases the
  // pointer lock SILENTLY and drops the device buffer (the exit-view
  // idiom — the note input needs the cursor; no held key walks through the
  // sheet).
  for (const p of cabinetPlacements) {
    player.registerInteractable(p.volumeId, (id) => {
      if (claimCheck.interact(id)) {
        document.exitPointerLock();
        input.visibilityChanged();
        return;
      }
      if (seatTrackVolumeIds.has(id)) {
        seat.handleInteract(id);
      } else {
        toggleCoinDoor(cabinets, id);
      }
    });
  }
  // Story 1.6 (AD-23 phase order realized as registration order): the
  // patrons system sits BETWEEN "cabinets" and "seat". It drains this tick's
  // events ONCE (the seat's exclusive drain from 1.5 moves — the one
  // sanctioned wiring change), advances the figure state, and runs the
  // scheduler's impulse stage + break arbitration. The seat system below
  // receives the same records forwarded — no second drain.
  let drawTick = 0; // tick-stamped sim time for draw-fault records (set by the patrons system)
  let patronsRecords: EventRecord[] = [];
  loop.addSystem("patrons", () => {
    patronsRecords = loop.drainEvents();
    // Story 3.12 (AC7): the replay session's break records (gameEnded /
    // roundBreak ONLY — a replayed scoreSubmitted never rides here, CAP-8)
    // join this tick's records for arbitration, the presentation sink, and
    // the seat's forwarded drain — additive lines BEHIND the pinned single
    // drain (the one-drainer law's pin at main-glue watches the FIRST
    // statement byte-for-byte; there is still exactly one drainEvents).
    if (replayRecords.length > 0) {
      patronsRecords = patronsRecords.concat(replayRecords);
      replayRecords = [];
    }
    // 1.7 (AC6/DW-3 drain half + draw records): the drain is the FIRST
    // statement of the body, before anything that can throw — every tick's
    // queue reaches the consumers (pinned as a regression). The draw-stamp
    // rides right behind it, ahead of the legs a fault can cost, so the
    // stamp never goes stale past a dispatch throw: fault records stamp
    // this tick's loop.tickCount (AD-3), and frame() reads this tick-state
    // variable instead of touching the loop's clock (the 1.4 frame ban on
    // tickCount reads stays byte-unchanged).
    drawTick = loop.tickCount;
    // 1.8 (AC2/AD-6/AD-23): the storage ingest leg rides these SAME drained
    // records — the one new per-tick consumer, riding the existing drain (no
    // second drainEvents anywhere). It sits inside this supervisor-wrapped
    // system (AD-15: a throwing storage op degrades inside the service, the
    // room keeps ticking) and BEFORE scheduler.dispatch: during a Patron run
    // the scheduler's occupancy is the live run and lastSeed is the run's
    // RESOLVED seed (AD-4 currency) — a post-dispatch ingest would credit
    // the score to the NEXT run's seed. Classification reads the plain-data
    // state() views (zero scheduler/seat interface widening): occupancy
    // first, then the seat's chair, else idle.
    storage.ingest(patronsRecords, {
      kindOf: (gameId) => {
        // Story 3.12 (AC7/CAP-8): the run-kind gate on replay — while a
        // replay session drives this Cabinet the run kind is "idle": a
        // replayed event can NEVER credit the PB/Patron rows (the Cabinet's
        // latest score stays the REAL run's). The replayed records mostly
        // never reach ingest at all (break records only — see the merge
        // above); this term is the kind gate the Code Map names, and the
        // mutation witness (ungated ingest -> a PB row appears -> RED).
        if (replay.busyFor(gameId)) return "idle";
        const occ = scheduler.state().cabinets.find((c) => c.gameId === gameId)?.occupancy;
        if (occ === "patron-autoplay") return "patron";
        const chair = seat.state();
        return chair.seated && chair.gameId === gameId ? "visitor" : "idle";
      },
      seedOf: (gameId) => scheduler.state().cabinets.find((c) => c.gameId === gameId)?.lastSeed ?? 0,
      tick: drawTick,
    });
    presenter.step(loop.tickCount);
    scheduler.dispatch(patronsRecords, loop.tickCount);
    // Story 3.17 (AD-23/AC1): the handoff role swap — the drained
    // HandoffRecords are the ONLY thing that swaps a pair's roles (the
    // kernel declared the handoff at the break; the glue flips which mesh
    // stands at the seat, the frame never decides, no adapter touches the
    // meshes). Read-and-clear: the one drain site, every record once.
    for (const handoff of scheduler.drainHandoffs()) {
      const pair = figurePairs.find((f) => f.volumeId === handoff.volumeId);
      if (pair == null) continue; // belt: a handoff cannot name an untracked pair
      const seated = pair.seat;
      pair.seat = pair.wait;
      pair.wait = seated;
    }
    // Story 3.17: the per-tick figure carrier snapshots (tick tier —
    // frame() READS these, never loop.tickCount: the 1.4 frame ban stays
    // intact). The seated figure rides the reaction — or the incoming
    // Patron's seat-claim while a handoff is live; the wait figure rides
    // the stateless sway — or the incumbent's lift-off.
    for (const pair of figurePairs) {
      const carriers = presenter.handoffOffsets(pair.volumeId, loop.tickCount);
      pair.carrierLive = carriers != null;
      pair.seatOffset = carriers != null ? carriers.seatClaim : presenter.figureOffset(pair.volumeId);
      pair.waitOffset = carriers != null ? carriers.liftOff : presenter.waitSway(loop.tickCount);
    }
  });
  // The seat system runs after the sim ticks and event dispatch (AD-23): it
  // maps the raw codes for the NEXT tick (Story 1.6: records arrive
  // forwarded; the seat no longer drains the queue itself).
  loop.addSystem("seat", () => seat.step(input.takeCodeView(), patronsRecords));

  // Story 2.1 (AD-7/AD-15): the Core Audio Manager — ONE supervisor-
  // wrapped system owning the one WebAudio graph, registered AFTER
  // patrons/seat so each tick mixes against this tick's settled occupancy
  // (AD-23 order). The single `new AudioContext` inside buildAudioGraph
  // below is the repo's ONLY construction site (the L0 lint keeps every
  // game half off the graph, AD-7); browsers hand it out autoplay-blocked,
  // and until a wired gesture lands requestResume() the room runs silent —
  // the law path actuates nothing on a suspended context. An insecure
  // origin (plain http) has NO AudioContext global and construction can
  // throw outright: both take the silent-graph path, so the room survives
  // with sound simply absent instead of falling to the workbench (AD-15
  // posture). The audio clock reaches the graph only inside the labelled
  // adapter (core/audio/manager.ts); wall time never enters audio at all
  // (AD-3).
  function buildAudioGraph(): AudioGraph {
    if (typeof AudioContext === "undefined") return createSilentGraph();
    try {
      return createWebAudioGraph(new AudioContext());
    } catch {
      return createSilentGraph();
    }
  }
  const audio = createAudioManager({
    graph: buildAudioGraph(),
    registry: gameRegistry,
    scheduler,
    player,
    entry,
    // Story 2.4 (AC5): the focus-mix strength rides the mix law as a live
    // getter (device row 100 = the exact 2.2 FOCUS_DUCK floor).
    focusStrength: () => focusStrength(settings.rows()),
    // Story 3.17 (UX-DR9/UX-DR14): the banter cue's gain rides the same
    // live-getter posture — the settings resolver product (banterVolume
    // row 0..1 x tuning's BANTER_CUE_GAIN ceiling) read FRESH at every
    // cue, so a panel commit lands on the next cue with no rebuild and
    // row 0 is silence exactly (the sign keeps painting either way).
    banterGain: () => banterGain(settings.rows()),
  });
  // Story 2.4: the master gain boots at the stored/seeded row (100 -> 1.0,
  // byte-identical to the 2.1 graph), and every panel commit lands on the
  // SAME node through the setter — live apply, no rebuild, no reload.
  audio.setMasterGain(masterGain(settings.rows()));
  // Story 2.6 (DW-67): the wait-claim cues cross the kernel->mix seam in
  // the audio system slot — the scheduler owns the queue (AD-23), the ONE
  // Manager renders it (AD-7), and the drain PRECEDES the mix tick so the
  // cue rides this tick (AD-6 plain-data records, no Core event bus).
  loop.addSystem("audio", () => {
    for (const cue of scheduler.drainWaitCues()) audio.waitCue(cue.volumeId);
    // Story 3.17 (AD-25, THE one drainDialogueLines() site — the
    // main-glue census counts it): every dialogue line record feeds the
    // per-Cabinet subtitle hold IN DRAIN ORDER (one handoff break queues
    // up to four records — parting line, settling line, break line, the
    // `start` cue — and a single-slot or per-drain collapse silently
    // drops lines). The hold queues, coalesces per not-yet-started
    // eventId, and paints the head for its FULL dwell; each line re-arms
    // the sign-side cue on the takePaintStart EDGE (per PAINTED line,
    // never per drain record — 3.17 review pass 1), and the dwell
    // advances only while the visitor is NEAR (the hold's freeze law).
    for (const line of scheduler.drainDialogueLines()) {
      banterHold.feed(line.volumeId, { eventId: line.eventId, line: line.line, dwellTicks: line.window });
    }
    for (const sheet of banterSheets) {
      banterHold.step(sheet.volumeId, loop.tickCount, banterNear(sheet));
      if (banterHold.takePaintStart(sheet.volumeId)) audio.banterCue(sheet.volumeId);
    }
    audio.tick();
  });
  // Story 3.14 (AD-27): the wake core runs as a kernel SYSTEM (systems
  // run last and are never gated — recorder capture, the replay step, and
  // the scheduler stay at system tier while Cabinets sleep, AC7(v)). It
  // measures the SAME shared ear the Audio Manager uses (core/wake.ts
  // earOf, ruling 2), over the placement table (authored speaker points,
  // Decided 6), with the CHAIR law (seat.seatedAt — Decided 1: never a
  // scheduler row) as the occupancy truth, and writes the loop's
  // per-instance advance flags (the loop latch is policy-free; this is
  // the policy). Flags land after the tick's instances, governing the
  // NEXT tick — the unit suite pins the cadence exactly. The `?audit=1`
  // posture (ruling 5) forces every placement awake for the l2 legs while
  // the system still runs — state() stays a live, open read-back.
  const wakeAudit = new URLSearchParams(location.search).get("audit") === "1";
  const wake = createWakeSystem({
    placements: cabinetPlacements.map((p) => {
      const geom = placementGeometry(p.slotId);
      return { volumeId: p.volumeId, gameId: p.gameId ?? null, x: geom.center.x, z: geom.center.z };
    }),
    entry,
    player,
    eyeHeight: EYE_HEIGHT,
    occupiedAt: (volumeId) => seat.seatedAt(volumeId),
    audit: wakeAudit,
    onAdvance: (gameId, advance) => loop.setAdvance(gameId, advance),
  });
  loop.addSystem("wake", () => wake.step(loop.tickCount));

  // Story 2.4 (AC1/AC3): the vignette overlay + live-apply seam. The node
  // is created ONCE by core/settings-ui.ts (this file grows no markup —
  // the no-ui-dom counts bind over there), carries zero text and zero
  // interactive elements, and rides the ROOM_BLACK channels as light
  // management (Design Note 7). applyRows is what the panel's onRows seam
  // calls on every commit: FOV + projection, master gain, vignette — the
  // sensitivity/look-source/binding/preset/calm rows ride the getters the
  // systems already read (no push needed for those).
  vignetteOverlay = mountVignetteOverlay(document);
  // Story 3.17 (UX-DR14): the banterSubtitles latch — applyRows pushes the
  // row into this live flag; the frame's banter composition ternary reads
  // it at every paint step (the composition gate lives THERE, pinned at
  // the painted-state surface — a commit lands with no rebuild, and the
  // cue/hold law keeps running untouched while OFF).
  let banterSubtitlesOn = settings.rows().banterSubtitles;
  function applyRows(rows: SettingsRows): void {
    camera.fov = fov(rows);
    camera.updateProjectionMatrix();
    audio.setMasterGain(masterGain(rows));
    if (vignetteOverlay != null) setVignetteVisible(vignetteOverlay, rows.vignette);
    banterSubtitlesOn = rows.banterSubtitles;
  }
  applyRows(settings.rows());
  openSettingsHook = openExitView; // 2.5 skip-link seam: the site page's skip link drives the SAME idempotent openExitView path as the hash hook below (never a reload, never a hash clear)
  // Story 2.4 deep link (and 2.5's skip-link hook): a fresh load carrying
  // the settings hash boots straight into the exit view over the street
  // context — the entry beat keeps ticking behind the panel (matrix
  // "#settings at load" row).
  if (location.hash === "#settings") openExitView();

  // Thin browser glue -> device service (AD-7: Core owns capture; the glue
  // only forwards events and (re)arms pointer lock). Silent by construction:
  // no prompt, no style change, no message anywhere on lock denial/loss.
  const canvas = renderer.domElement;
  canvas.addEventListener("click", () => input.canvasClick());
  // DW-35 (Story 3.14): the ONE mountWorkbench call site (the 2.5 law the
  // main-glue tier pins) stays exactly one — the entry stall swap below
  // and the DW-35 render-fault latch (render throw / webglcontextlost)
  // all ride it through this helper, each behind the one-shot
  // workbenchMounted guard. The workbench phase stays TERMINAL on every
  // path (the painted Reload line is the user's only way back).
  function mountTerminalWorkbench(reason: string): void {
    try {
      mountWorkbench({
        reason,
        removeCanvas: canvas,
        width: window.innerWidth,
        height: window.innerHeight,
      });
    } catch (err) {
      console.error("[workbench] the panel could not mount:", err);
    }
  }
  // DW-35 (Story 3.14): the context-loss tripwire. A lost GL context
  // wedges renderer.render WITHOUT any throw reaching frame() — the
  // renderer just stops painting and the room silently freezes. Arm the
  // SAME one-shot latch with one synthesized receipt through
  // supervisor.invoke (the containment stall/inject synthesis idiom,
  // containment.ts:137-146 — invoke a throwing call; the supervisor
  // records the fault, nothing rethrows). No preventDefault: context
  // restore is not a supported recovery (terminal Reload posture). A loss
  // BEFORE the first marked frame stays the entry stall law's (entry.ts
  // untouched) — the latch fires only once frames are marked, and the
  // :1236-era guard keeps it once.
  canvas.addEventListener("webglcontextlost", () => {
    supervisor.invoke({
      tick: drawTick,
      gameId: "core.render",
      hook: "render",
      call: () => {
        throw new Error("webglcontextlost: the GL context is gone (DW-35 tripwire)");
      },
    });
    if (entry.state().framesRendered > 0 && !workbenchMounted) {
      workbenchMounted = true;
      mountTerminalWorkbench("render-fault");
    }
  });
  document.addEventListener("pointerlockchange", () =>
    input.pointerLockChanged(document.pointerLockElement === canvas),
  );
  window.addEventListener("mousemove", (e) => input.mouseMove(e.movementX, e.movementY));
  window.addEventListener("mousedown", (e) => input.mouseDown(e.button));
  window.addEventListener("mouseup", (e) => input.mouseUp(e.button));
  // mouseup fired outside the window never reaches us: leaving the document
  // ends the drag, so re-entering never injects a stale-drag look jump.
  document.documentElement.addEventListener("mouseleave", () => input.mouseUp(0));
  window.addEventListener("keydown", (e) => {
    if (!e.repeat) input.key(e.code, true);
  });
  window.addEventListener("keyup", (e) => input.key(e.code, false));
  // Story 2.1 (autoplay law): every wired gesture also asks the blocked
  // audio context to resume — one attempt per gesture, rejections
  // swallowed inside the manager and retried by the next gesture (no
  // timer, no retry storm, no prompt). The three existing input pin
  // substrings above stay byte-unchanged.
  canvas.addEventListener("click", () => audio.requestResume());
  window.addEventListener("mousedown", () => audio.requestResume());
  window.addEventListener("keydown", () => audio.requestResume());
  document.addEventListener("visibilitychange", () => input.visibilityChanged());
  // Window blur (focus to another window, tab still visible) drops pending
  // keyup/mouseup: clear the buffer like a hidden tab, so no walk/drag sticks.
  window.addEventListener("blur", () => input.visibilityChanged());

  loop.start();

  // Render reads tick state; all motion already happened inside step().
  // 1.4: the coin doors are re-POSED from coinDoorOpen state every frame
  // (render never decides open/closed, it only reads it), and each screen
  // repaints into its existing canvas + texture only when the cabinet
  // runtime's paint STEP changed — equal ticks paint equal pixels, and a
  // still step costs no repaint at all.
  let lastScreenPaintStep = -1;
  // Story 2.6 (DW-68): the per-volume NEXT announce (Patron mid-play or a
  // held wait-claim) — occupancy/queue transitions are paint steps, so an
  // announce flip repaints even inside a steady paint step.
  let lastAnnounce = new Map<string, boolean>();
  // Story 3.6 (DW-76): the diegetic QUEUED subtext — its own per-volume
  // flag (queue.length > 0 only; announce can stay true at a
  // patron-autoplay cabinet while its queue drains to empty, so the
  // change-detection must compare BOTH flags or the slate would never
  // clear). Same paint-step gate, no new animation, no new gate leg.
  let lastQueued = new Map<string, boolean>();
  // 1.7: faces whose draw leg faulted — persistent, logged ONCE (the Never
  // against silent per-frame try/catch: a draw fault flips that face to the
  // fallback painter forever, the sim half keeps ticking untouched).
  const drawFaulted = new Set<string>();
  // 1.9 (AC4): the workbench swap is one-shot — the guard is the "never a
  // per-frame try" posture again (1.7's drawFaulted precedent).
  let workbenchMounted = false;
  function frame(): void {
    // Re-arm FIRST, before any draw: drawFrame runs game adapter code and the
    // composites read it — a throwing draw frame must strand the chain never.
    // One bad frame costs at most itself; 1.7's containment tier now wraps
    // the draw legs below (supervisor + the persistent drawFaulted flip),
    // but this re-arm-first posture stands byte-unchanged (1.5's in-story
    // patch, now backed by its tier).
    requestAnimationFrame(frame);
    // 1.9 (AC1): until the beat hands over, the camera belongs to the entry
    // sequence — street view, then the tick-derived dolly that ENDS exactly
    // on the spawn pose, so the takeover below costs no pop.
    if (entry.phase() !== "control") {
      const ep = entry.pose();
      camera.position.set(ep.x, ep.y, ep.z);
      camera.rotation.set(ep.pitch, ep.yaw, 0);
    } else {
      const p = player.state;
      // Story 3.6 (DW-77): the play-view zoom — tick-derived POSE state the
      // seat service owns (step advances it, this frame only READS: the
      // entry-dolly posture, AD-3/AD-15). Zoom means a closer stand + the
      // shell's seated eye + a re-aimed pitch — never FOV (applyRows owns
      // the rows' FOV, and the FOV law stays untouched). Null (nobody
      // seated, or the zoom fully out) = the pre-3.6 branch, byte-identical
      // for every standing and un-zoomed frame. Euler shape rides the
      // DW-24 pin: (pitch, yaw, 0) on the YXZ order either way.
      const view = seat.playViewPose();
      if (view == null) {
        camera.position.set(p.x, EYE_HEIGHT + math.sin(p.bobPhase) * p.bobAmp, p.z);
        camera.rotation.set(p.pitch, p.yaw, 0);
      } else {
        camera.position.set(view.x, view.y + math.sin(p.bobPhase) * p.bobAmp, view.z);
        camera.rotation.set(view.pitch, view.yaw, 0);
      }
    }
    // 1.9: the front-door assembly re-poses from entry state every frame —
    // the coin-door idiom once more (render READS the beat, never paces
    // it): the hinge swing carries the glass sheet and handle with the
    // panel, the handle adds its own ready-handle twist, and the two
    // street lights ramp off the entry's bleedFraction (built dark,
    // widening as the page settles).
    const fd = handles.frontDoor;
    const front = entry.state();
    const fdPose = frontDoorOpenPose(front.openFraction);
    fd.panel.position.set(fdPose.panel.x, fdPose.panel.y, fdPose.panel.z);
    fd.panel.rotation.set(0, fdPose.panel.yaw, 0);
    fd.glass.position.set(fdPose.glass.x, fdPose.glass.y, fdPose.glass.z);
    fd.glass.rotation.set(0, fdPose.glass.yaw, 0);
    fd.handle.position.set(fdPose.handle.x, fdPose.handle.y, fdPose.handle.z);
    fd.handle.rotation.set(0, fdPose.handle.yaw + frontDoorHandleYaw(front.handleFraction), 0);
    const ramp = frontDoorRamp(front.bleedFraction);
    fd.bleedLight.intensity = ramp.bleed.intensity;
    fd.bleedLight.distance = ramp.bleed.distance;
    fd.glassLight.intensity = ramp.glass.intensity;
    fd.glassLight.distance = ramp.glass.distance;
    // 1.9 (AC4): the workbench swap, exactly ONCE — the 3D canvas comes
    // OUT first (the body never holds two canvases, on any path), and a
    // throwing mount is one logged line, never a per-frame retry. The
    // workbench phase is TERMINAL: nothing self-heals back to the fiction,
    // the painted Reload line is the user's only way back. The loop's
    // tick posture (AD-15) keeps running separately — but this frame()
    // stops below, so the room's draw legs never run into the detached
    // canvas (review pass 1: they used to, every frame, for nothing).
    if (front.phase === "workbench" && !workbenchMounted) {
      workbenchMounted = true;
      mountTerminalWorkbench("asset-timeout");
    }
    if (workbenchMounted) return;
    for (const d of handles.doors) {
      const pose = coinDoorPose(d.id, coinDoorOpen(cabinets, d.id));
      d.mesh.position.set(pose.panel.x, pose.panel.y, pose.panel.z);
      d.mesh.rotation.set(0, pose.panel.yaw, 0);
      d.slot.position.set(pose.slot.x, pose.slot.y, pose.slot.z);
      d.slot.rotation.set(0, pose.slot.yaw, 0);
    }
    // 1.6: Patron figures re-pose from kernel state every frame — the exact
    // coin-door idiom (render READS; the pose law lives in the tick, and
    // the adapter never touches these meshes). 3.17: the PAIR — the seated
    // figure shows while scheduler.figureActive() holds (the Patron at the
    // machine, 1.6 meaning kept), the wait figure while
    // scheduler.figureWaiting() holds (DW-68: the queued Patron stands
    // where the drama is) or a handoff carrier is live (the incumbent
    // lifting off and stepping back). The offsets are the tick-tier
    // snapshots the patrons system wrote — render reads them, it never
    // touches the loop's tick counter itself (the 1.4 frame ban).
    for (const pair of figurePairs) {
      poseFigure(pair.seat, scheduler.figureActive(pair.volumeId), pair.seatOffset);
      poseFigure(pair.wait, scheduler.figureWaiting(pair.volumeId) || pair.carrierLive, pair.waitOffset);
    }
    // Story 3.17 (AC3/UX-DR9): the banter sheet repaint — the hold's
    // CURRENT line rides the sheet whenever it changed (FIFO drain order,
    // per-line FULL dwell, blank when the hold runs dry). The
    // composition gate is the ternary below: while `banterSubtitles` is
    // OFF the sheet repaints to BLANK PAPER (the print hides; the cue
    // and the hold keep running — the two rows stay independently
    // faithful), and this painted-state surface is what
    // arcadeDebug.banter mirrors and the L2 banter-signs leg polls.
    for (const sheet of banterSheets) {
      const next = banterSubtitlesOn === true ? banterHold.currentLine(sheet.volumeId) : null; // OFF hides the print (UX-DR9): the sheet repaints blank paper
      if (next !== sheet.painted) {
        const fresh = three.canvasTexture(
          paintBanterSign(
            makeCanvas,
            next,
            toCss(sheet.surface.stockHex),
            toCss(CARD_INK),
            sheet.surface.capHeight,
            sheet.surface.width,
            sheet.surface.height,
          ),
        ) as THREE.Texture;
        const stale = sheet.texture;
        sheet.material.map = fresh;
        sheet.texture = fresh;
        stale.dispose();
        three.markTextureUpdated(fresh);
        sheet.painted = next;
      }
      banterDebug.painted.set(sheet.volumeId, sheet.painted);
      banterDebug.depth.set(sheet.volumeId, banterHold.depth(sheet.volumeId));
    }
    // Story 2.3 (AC1/AC3): the glow ramp — the frontDoorRamp idiom on the
    // cabinet light tier. Every lit Cabinet's halo/spill pair and its
    // pillar-bleed nodes ride nominal x pulse x haze from tick state only
    // (AD-3/AD-15): the pulse is the attract phase's one gentle swell
    // (the law and the NFR-9 flash ceiling live in atmosphere.ts), and the
    // haze dims distant machines toward Room Black by the camera pose this
    // frame just wrote from player state — a never-zero floor, so far
    // machines dim but never read dead (UX-DR17), and every bleed node
    // rides its SOURCE cabinet's numbers, carrying the proximity gradient
    // into the pillar shadows where sound dies (AC2/AC3). The emissive
    // faces are never touched here: 2.0's exactly-two-emissive census and
    // the DW-23 exposure budget (screen stays the brightest face) stay
    // byte-preserved.
    const pulseApplied = glowPulse(cabinets.phase);
    for (const rig of glowRigs) {
      const dx = camera.position.x - rig.center.x;
      const dz = camera.position.z - rig.center.z;
      const distanceM = Math.sqrt(dx * dx + dz * dz);
      const haze = hazeFactor(distanceM);
      const glow = CABINET_LIGHT_INTENSITY * pulseApplied * haze;
      rig.pair.halo.intensity = glow;
      rig.pair.spill.intensity = glow;
      const spillGlow = SPILL_INTENSITY * pulseApplied * haze;
      for (const node of rig.bleed) node.light.intensity = spillGlow;
      rig.leg.distanceM = distanceM;
      rig.leg.hazeFactor = haze;
      rig.leg.pulseApplied = pulseApplied;
      rig.leg.glowIntensity = glow;
    }
    // 1.5 paint-step gate: the fallback painters cover every face NOT
    // actively compositing (a game-driven face repaints every frame below).
    // 1.7: "actively compositing" is now the full face gate — a face takes
    // the fallback (phase-driven repaint keeps the screen moving, the marquee
    // stays lit — AD-15's fallback performance, no new animator) when its
    // sim half is quarantined or its boot half failed (no live presentation
    // anyway) or its draw leg faulted once. No fault UI: the fallback IS the
    // fiction (AD-24).
    const paintStep = screenPaintStep(cabinets);
    // Story 2.6 (DW-68): announce = Patron mid-play OR a held claim —
    // read from the scheduler's settled view every frame (render READS
    // kernel state, never decides it; visitor-seated does NOT announce,
    // the AC enumerates autoplay-or-claim). The gate is DATA-shaped:
    // compose `next: ""` into the same composed-zones mechanism 1.8
    // started — no painter signature change, AD-28 geometry untouched
    // (an empty zone renders nothing, the score-row empty-zone law).
    const announceByVolume = new Map<string, boolean>();
    const queuedByVolume = new Map<string, boolean>();
    for (const c of scheduler.state().cabinets) {
      announceByVolume.set(c.volumeId, c.occupancy === "patron-autoplay" || c.queue.length > 0);
      queuedByVolume.set(c.volumeId, c.queue.length > 0);
    }
    let flagsChanged = false;
    for (const [volumeId, announce] of announceByVolume) {
      // DW-76: a queued flip alone is a paint step too (the announce flag
      // alone would miss the queue 1->0 clear at a still-autoplay cabinet)
      // — the name counts BOTH flips it actually compares.
      if (lastAnnounce.get(volumeId) !== announce || lastQueued.get(volumeId) !== queuedByVolume.get(volumeId)) {
        flagsChanged = true;
        break;
      }
    }
    if (paintStep !== lastScreenPaintStep || flagsChanged) {
      lastScreenPaintStep = paintStep;
      lastAnnounce = announceByVolume;
      lastQueued = queuedByVolume;
      for (const s of handles.screens) {
        const placement = placementByVolumeId(s.id);
        // 3.6 (AC5's error cell, review): ONE fault reading for the face —
        // containment or draw — and the fallback's queued flag is gated on
        // it: a DRAW fault voids nothing kernel-side (the scheduler's void
        // is containment-only), so the queue can be live while the face is
        // not — and AD-28's byte posture says the fallback face carries no
        // slate (the 2.6 queue-slate matrix row's third clause).
        const faceFaulted =
          placement.gameId != null &&
          (containment.faultedFor(placement.gameId) || drawFaulted.has(placement.gameId));
        const faceComposites =
          placement.gameId != null && presentations.has(placement.gameId) && !faceFaulted;
        if (faceComposites) continue;
        // 1.8 (AC3/AD-28): the table feeds the EXISTING score-zone painter
        // path through a re-composed ScreenZones at paint time — the authored
        // placement data (cabinets.ts) stays readonly, the rows come from the
        // service. Empty table -> rows [] -> the zone renders nothing (the
        // 1.4 CAP-8 law intact); rows present -> the face yields the attract
        // block and paints under the live scan band (AD-28). Composite faces
        // keep the 1.5 pixel law: the raw authored zones stay there (the
        // vendored adapter's session HI-SCORE is NOT the table).
        const tableZones =
          placement.gameId != null
            ? { ...placement.screenZones, score: storage.rowsFor(placement.gameId) }
            : placement.screenZones;
        // Story 2.6 (DW-68): the NEXT leg rides the same announce gate —
        // announce-false faces (boot, faulted fallback, quiet attract)
        // compose an empty zone and render no panel.
        const zones = {
          ...tableZones,
          next: announceByVolume.get(placement.volumeId) === true ? tableZones.next : "",
        };
        repaintScreen(
          s.canvas,
          zones,
          paintStep,
          toCss(ROOM_BLACK),
          toCss(placement.hue),
          toCss(placement.marqueeHue),
          SCREEN_ATTRACT_CAP_M,
          SCREEN_NEXT_CAP_M,
          // Story 3.6: the face height comes from the placement's shell
          // (the stand-up shell keeps 0.52 — byte-identical face bytes);
          // DW-76's queued flag rides as the trailing paint argument.
          shellForType(placement.cabinetType).screen.height,
          !faceFaulted && queuedByVolume.get(placement.volumeId) === true,
        );
        three.markTextureUpdated(s.texture);
      }
    }
    // Story 1.5: the game half drives its own pixels per frame — drawFrame
    // gets the instance snapshot, and the Core composites the canvas into the
    // face under the still-Core-painted NEXT row (letterboxed, centered).
    // 1.7: each face's draw+composite legs go through supervisor.invoke under
    // hook "draw" — a fault is one record attributed to the gameId, flips
    // that face into the fallback painter permanently (bounded logging: the
    // face gate above skips it afterwards), and leaves the other faces and
    // the sim half untouched (halves fault independently).
    for (const s of handles.screens) {
      const placement = placementByVolumeId(s.id);
      if (placement.gameId == null) continue;
      if (containment.faultedFor(placement.gameId) || drawFaulted.has(placement.gameId)) continue;
      const pres = presentations.get(placement.gameId);
      const instance = instances.get(placement.gameId);
      if (pres == null || instance == null) continue;
      const draw = supervisor.invoke({
        tick: drawTick,
        gameId: placement.gameId,
        hook: "draw",
        call: () => {
          pres.drawFrame(instance.snapshot());
          // Story 2.6 (DW-68): the composite face gates the NEXT row on
          // the same announce data (the game half still feeds its own
          // pixels; the Core-painted row obeys the queue/occupancy view).
          const faceZones = {
            ...placement.screenZones,
            next: announceByVolume.get(placement.volumeId) === true ? placement.screenZones.next : "",
          };
          compositeScreen(
            s.canvas,
            faceZones,
            pres.canvas,
            toCss(ROOM_BLACK),
            toCss(placement.marqueeHue),
            SCREEN_NEXT_CAP_M,
            shellForType(placement.cabinetType).screen.height,
            queuedByVolume.get(placement.volumeId) === true,
          );
          three.markTextureUpdated(s.texture);
        },
      });
      if (!draw.ok) drawFaulted.add(placement.gameId);
    }
    // DW-35 (Story 3.14): the ONE whole-scene render call, now
    // supervisor-wrapped (gameId "core.render", hook "render" — the loop-
    // systems idiom: a Core call site, never a game's). A throwing render
    // records exactly ONE receipt; the ready-gate stamp below still rides
    // only a render that RETURNED (1.9's law, byte-kept — the literal call
    // stays inside the invoke argument). Once frames are already marked,
    // the throw arms the same one-shot workbench latch the entry stall
    // uses: the next frame returns at the guard above, so the ring never
    // sees a per-frame fault flood. A throw BEFORE the first marked frame
    // stays the entry stall law's (entry.ts untouched).
    const render = supervisor.invoke({
      tick: drawTick,
      gameId: "core.render",
      hook: "render",
      call: () => {
        renderer.render(scene, camera);
      },
    });
    if (render.ok) {
      // 1.9 (AC2): a frame only counts as rendered once the render call
      // actually returned — the ready gate's evidence, stamped from the
      // frame side (the entry itself never renders). A throwing render
      // never marks; the stall law then drives the workbench.
      entry.markFrameRendered();
    } else if (entry.state().framesRendered > 0 && !workbenchMounted) {
      workbenchMounted = true;
      mountTerminalWorkbench("render-fault");
    }
  }
  requestAnimationFrame(frame);

  window.addEventListener("resize", () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  });

  // Non-visual debug handle for QA/browser smoke — state only, zero UI.
  // 1.5 adds the seat service (E-law cycle + the forwarded-event record);
  // 1.6 adds the scheduler (occupancy/queue/derived seeds) and the figure
  // presenter (reaction state) for the busy-machine console smoke; 1.7 adds
  // the containment handle (faultedFor + injectFault) so the lead's smoke
  // drives the real fault chain from the console — the fault law path, not
  // a scripted one, and still zero UI (UX-DR18/AD-24); 1.8 adds the storage
  // service (visitorId + Personal Bests + Patron-run table — the lead's
  // smoke reads the table's initials + score keyed by gameId, never any PII
  // beyond the UUID, and the score zone renders these rows read-only);
  // 1.9 adds the entry sequence (phase + timeToPlayableMs + failNow, the
  // console trigger for the workbench swap — the real law path again);
  // 2.1 adds the audio manager (graph state + per-chain mix law numbers);
  // 2.3 adds the atmosphere leg (the per-cabinet haze/pulse/glow rows the
  // frame writes — the smoke walk reads the gradient's numbers); 2.4 adds
  // the settings service (the effective device rows + stored/degraded —
  // never sim state) and the guarded instances map (the boot tier reads
  // live stateHash sequences to prove settings never fork a seeded run);
  // 2.5 adds the site-page controller (state() — open/closed/failed; the
  // boot tier reads it, and sitePage! is honest here: bootArcade only runs
  // after bootSite mounted the page).
  // 3.7 adds the renderer posture row (DW-44): the audit reads the tone
  // curve, exposure, colour space and anisotropy cap back from the LIVE
  // renderer instead of trusting the boot lines' text.
  window.arcadeDebug = {
    player,
    loop,
    cabinets,
    seat,
    scheduler,
    presenter,
    containment,
    storage,
    recorder,
    replay,
    claimCheck,
    entry,
    audio,
    atmosphere: atmosphereLegs,
    settings,
    instances,
    sitePage: sitePage!,
    renderer: {
      toneMapping: toneCurveName(renderer.toneMapping),
      toneMappingExposure: renderer.toneMappingExposure,
      outputColorSpace: renderer.outputColorSpace,
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
    },
    wake,
    banter: banterDebug,
  };
}
