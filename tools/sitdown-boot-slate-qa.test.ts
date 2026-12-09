// Story 3.6 QA clone-tier boot witness — the spec's I/O matrix row
// "slate personal-vs-room" (two cabinets, queue only at B1 -> slate at
// B1's face only) at ROOM SCALE, which the shipped one-cabinet census can
// never carry (the review's own reject: "a functional room-scale pin needs
// census 2, which this story's own intent forbids until 3.9"). The census
// stays exactly 1 in the REPO — this tier grows the census only inside a
// scratch clone (the 3.5 card-e2e-qa / 3.6 sitdown-e2e-qa idiom), then BOOTS
// the CLONE's shipped core/main.ts in-process on the main-boot-qa fake-
// browser rig: B0 moon-patrol (shipped) + B1 planted sit-down "Sitty Nights"
// (with its own minimal sim + presentation halves so gen-registry stands a
// real second entry), both busy, both Patron-launched. The Visitor presses
// E twice AT B1 — the wait-claim lands at B1 (queue 1) while B0 stays
// announce-TRUE with an empty queue — and the LIVE composite faces are read
// from the fillText recorder: B1's face letters exactly one QUEUED slate,
// B0's face letters NEXT on every repaint and NEVER a QUEUED. Routing that
// keys the slate off announce, off a global flag, or off the wrong volume
// reddens the B0 never-face assert while every repo-tier pin stays green —
// the falsifier the per-volume Map's construction could only glue-pin.
// Law-overlay discipline (the card-e2e-qa posture): the working tree's
// law files for THIS row's whole causal chain (main.ts's routing, the
// scheduler's queue, the seat's claim, the slate painter, the room/gen
// chain) are copied into the clone so uncommitted law edits reach the boot;
// at a clean HEAD the copy is a byte-identical no-op. Deeper Core files
// ride at clone HEAD — any future law edit further down main.ts's import
// graph must join this list. The clone's generated/ files are NEVER
// overlaid — the regenerated two-cabinet census IS the subject, and the
// repo's generated/ is asserted byte-untouched at the end.
// Hermeticity: the clone lives in a fresh temp dir removed on process exit;
// the fake globals are this process's own state (per-file isolation under
// node --test); the repo's generated/, :5173, and every other suite see
// nothing. Raw file reads are .ts/.mjs `text eol=lf` pins; the planted
// rules asset is CRLF on purpose (the 3.5 asset law).
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { registerHooks } from "node:module";
import { manifestRef } from "./ledger-validate.mjs";
import { cloneStanding } from "./clone-standing.ts";
import { spawnGate } from "./spawn-retry.ts";

// --- the three shim hook (the boot-qa rig family: the clone's main.ts
// imports "three"; the shim answers with real three + a no-op renderer, so
// the boot completes headless and cameras/lights stay readable) -----------
const SHIM_URL = new URL("../core/main-boot-three-shim.mjs", import.meta.url).href;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "three" && context.parentURL !== SHIM_URL) {
      return { url: SHIM_URL, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

// --- the fake browser edge this process stands in for (boot-qa rig) -------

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
    // The support probe's answer: truthy keeps the boot passing the gate
    // (this tier has no probe-fail leg).
    return kind === "webgl2" ? { drawingBufferWidth: 0 } : null;
  }
  fire(t: string, ev?: unknown): void {
    for (const h of this.listeners.get(t) ?? []) h(ev);
  }
}

const bodyAppended: FakeUiElement[] = [];
const bodyRemoved: FakeUiElement[] = [];
(globalThis as Record<string, unknown>).requestAnimationFrame = (cb: () => void) => {
  rafQueue.push(cb);
  return rafQueue.length;
};
(globalThis as Record<string, unknown>).OffscreenCanvas = FakeCanvas;
(globalThis as Record<string, unknown>).matchMedia = (q: string) => {
  return { matches: false, media: q, addEventListener() {} };
};
const storeMap = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => storeMap.get(k) ?? null,
  setItem: (k: string, v: string) => {
    storeMap.set(k, v);
  },
};
(globalThis as Record<string, unknown>).location = {
  hash: "",
  reload: () => {},
};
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
  exitPointerLock: () => {},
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
// No AudioContext global (the silent-graph path degrades by construction).

// Deterministic pump clock (+17 ms/pump, the boot-qa idiom).
let rafQueue: Array<() => void> = [];
let fakeMs = 0;
Object.defineProperty(globalThis, "performance", {
  value: { now: () => fakeMs },
  configurable: true,
});
function pump(count: number): void {
  for (let i = 0; i < count; i++) {
    fakeMs += 17;
    const batch = rafQueue;
    rafQueue = [];
    for (const cb of batch) cb();
  }
}

// --- the clone chain (the sitdown-e2e-qa idiom, widened with the game
// halves so the CLONE's gen-registry stands a real entry for the plant) ----

const REPO = path.resolve(import.meta.dirname, "..");
const GEN_REGISTRY = path.join(REPO, "tools", "gen-registry.mjs");
const GEN_PLACEMENTS = path.join(REPO, "tools", "gen-placements.mjs");
const GEN_CARDS = path.join(REPO, "tools", "gen-cards.mjs");

interface NodeRun {
  status: number | null;
  stdout: string;
  stderr: string;
}
function runNode(script: string, args: string[]): NodeRun {
  const res = spawnGate(script, args);
  if (res.status !== null && res.status >= 0xc0000000) {
    throw new Error(`${path.basename(script)} spawn crashed (NTSTATUS) three times in a row -- environment, not a verdict`);
  }
  return res;
}

const scratchRoots: string[] = [];
process.on("exit", () => {
  for (const d of scratchRoots) rmSync(d, { recursive: true, force: true, maxRetries: 3 });
});

function cloneRepo(label: string): string {
  const scratch = mkdtempSync(path.join(tmpdir(), `sitdown-boot-${label}-`));
  rmSync(scratch, { recursive: true, force: true }); // git clone wants the dir absent
  scratchRoots.push(scratch);
  let cloned = false;
  for (let attempt = 0; attempt < 2 && !cloned; attempt++) {
    const res = spawnSync("git", ["clone", "--quiet", REPO, scratch], { encoding: "utf8" });
    if (res.status !== 0) {
      rmSync(scratch, { recursive: true, force: true, maxRetries: 3 });
      if (attempt === 1) assert.fail(`git clone failed: ${res.stderr}`);
      continue;
    }
    cloned = true;
  }
  return scratch;
}

// This row's causal chain, overlaid from the working tree (see the header
// law): the boot's routing (main.ts), the claim's owner (scheduler.ts), the
// claim door (seat.ts), the slate painter (surfaces.ts), the room/gen chain
// (the sitdown-e2e-qa list), and the seat-key table the boot reads for the
// E-route (input/seat-keys.ts is clone-native with the planted row — the
// file below PLANTS into it, so it must NOT be overlaid from the repo).
const LAW_OVERLAYS = [
  "tools/gen-placements.mjs",
  "tools/gen-cards.mjs",
  // Story 3.7 (AD-27): seat/cabinets (and everything they pull) import the
  // single config module — the git-HEAD clone predates core/tuning.ts.
  "core/tuning.ts",
  "core/main.ts",
  // Story 3.14 (ruling 12): main.ts boots the wake core (createWakeSystem +
  // the kernel wake system) — the boot chain follows main.ts's import graph,
  // so wake.ts joins the overlay per the list's own header law (:23-25).
  "core/wake.ts",
  // Story 3.15 (DW-30): main.ts's bootEpoch mints through storage.ts's
  // guarded mint (mintUuidV4) — the boot chain follows main.ts's import
  // graph, so the DW-30 storage.ts delta overlays too (the HEAD clone's
  // storage.ts carries no mintUuidV4 export, and the overlaid main.ts
  // would miss it at boot — the 3.12 replay.ts class, per the list's own
  // header law at :23-25).
  "core/storage.ts",
  // Story 3.12: main.ts boots the replay service — the clone follows the
  // boot chain (replay.ts pulls the contract seam's replayer re-export), so
  // the three boot-chain deltas overlay alongside main.ts (HEAD bytes would
  // miss the ./replay.ts import and the replayer exports it needs).
  "core/replay.ts",
  "core/contract/index.ts",
  // Story 3.17: the contract seam's GameRegistryEntry gained the `dialogue?`
  // field — a TYPE-only delta (the strip-types clone carries no runtime
  // drift), but the list's own header law at :23-25 binds every edit on
  // main.ts's import graph, so wrapper.ts joins alongside index.ts.
  "core/contract/wrapper.ts",
  "core/contract/replayer.ts",
  // Story 3.13: main.ts boots the claim-check fixture (its AD-25 service +
  // room law) and the report client — three NEW files join the overlay per
  // the list's own law (:23–25).
  "core/report.ts",
  "core/claim-check.ts",
  "core/room/claim-check.ts",
  // Story 3.17 (DW-68/DW-136): the room-voices boot chain — main.ts boots
  // the ONE dialogue stage and the banter sheet census (three NEW files the
  // HEAD clone cannot carry), the per-figure presenter surface the overlaid
  // main.ts + scheduler call (setHandoff, the pair's offset snapshots), and
  // settings.ts's banterGain import (HEAD settings.ts carries no such
  // export — the storage.ts/replay.ts class, per the list's own header law
  // at :23–25).
  "core/patrons/dialogue.ts",
  "core/patrons/presenter.ts",
  "core/room/banter-signs.ts",
  "core/room/handoff-scripts.ts",
  "core/settings.ts",
  // main.ts's audio system slot calls audio.banterCue on the sheet's paint
  // edge — the HEAD clone's manager carries no such method, and letting the
  // clone book a supervisor fault at core.system.audio on the row's own
  // tick is exactly the chain drift this list exists to forbid.
  "core/audio/manager.ts",
  "core/seat.ts",
  "core/patrons/scheduler.ts",
  "core/room/cabinets.ts",
  "core/room/slot-config.ts",
  "core/room/collision-volumes.ts",
  "core/room/layout.ts",
  "core/room/scene.ts",
  "core/room/surfaces.ts",
  "core/room/cards.ts",
  "core/room/tokens.ts",
];
function overlayLawFiles(scratch: string): void {
  for (const rel of LAW_OVERLAYS) {
    writeFileSync(path.join(scratch, ...rel.split("/")), readFileSync(path.join(REPO, ...rel.split("/"))));
  }
}

// Plant the sit-down winner — Manifest + CRLF rules + ledger row + seat-key
// row (the sitdown-e2e-qa plant verbatim) PLUS the two game halves (sim +
// presentation) the boot's registry half needs. The sim is contract-shaped:
// gated tick clock, empty events (the Patron run at the planted cabinet
// NEVER breaks — the wait-claim therefore stands, which is exactly the
// row's premise),
// snapshot; the presentation half is a no-op canvas so the face takes the
// live-composite path (the fallback path would skip the per-frame queued
// read the row is about). Its canvas size (320x240) is deliberately NOT the
// face size (440x520) so the face canvases stay uniquely identifiable.
const FAKE_ATTRIBUTION = "vendored fixture (single-author original work, QA plant); not model-authored";
function plantSitDownWinner(scratch: string): void {
  const manifest = {
    id: "sitty",
    title: "Sitty Nights",
    originalYear: 1982,
    attribution: FAKE_ATTRIBUTION,
    cabinetType: "sit-down",
    seed: 1982,
    busy: 0.5,
    controls: { vocab: 1, axes: ["move"], buttons: ["fire"], aim: [] },
    scoreHigherIsBetter: true,
    rulesText: "assets/rules.txt",
    buildRef: "0123456789abcdef0123456789abcdef01234567",
  };
  const manifestText = JSON.stringify(manifest, null, 2) + "\n";
  mkdirSync(path.join(scratch, "games", "sitty", "assets"), { recursive: true });
  mkdirSync(path.join(scratch, "games", "sitty", "sim"), { recursive: true });
  writeFileSync(path.join(scratch, "games", "sitty", "manifest.json"), manifestText);
  writeFileSync(path.join(scratch, "games", "sitty", "assets", "rules.txt"), "Sit down.\r\nReach the top.\r\n");
  writeFileSync(
    path.join(scratch, "games", "sitty", "sim", "index.js"),
    "// QA plant (Story 3.6 slate-isolation boot): the contract half the CLONE's\n" +
      "// gen-registry embeds as the second entry. A gated tick clock, NO events\n" +
      "// (the Patron run at B1 never breaks — the matrix row's premise), plain\n" +
      "// snapshot. Mode lives outside the gated state (the wrapper tracks it).\n" +
      "export function createSim(ctx) {\n" +
      "  const state = ctx.gated({ t: 0 });\n" +
      "  return {\n" +
      "    tick(dt, input) {\n" +
      "      state.t += dt;\n" +
      "    },\n" +
      "    events() {\n" +
      "      return [];\n" +
      "    },\n" +
      "    snapshot() {\n" +
      "      return { t: state.t };\n" +
      "    },\n" +
      "    attract() {},\n" +
      "    autoplay(seed) {},\n" +
      "    play(seed) {},\n" +
      "  };\n" +
      "}\n",
  );
  mkdirSync(path.join(scratch, "games", "sitty", "presentation"), { recursive: true });
  writeFileSync(
    path.join(scratch, "games", "sitty", "presentation", "adapter.js"),
    "// QA plant (Story 3.6): a no-op presentation half so the sitty face takes\n" +
      "// the live-composite path (per-frame queued read), not the fallback.\n" +
      "// Its canvas size is NOT the face size — the face canvases stay unique.\n" +
      "export function createPresentation({ makeCanvas }) {\n" +
      "  return { canvas: makeCanvas(320, 240), drawFrame() {} };\n" +
      "}\n",
  );
  const ledgerPath = path.join(scratch, "arcade-ledger.json");
  const rows = JSON.parse(readFileSync(ledgerPath, "utf8")) as Array<Record<string, unknown>>;
  rows.push({ gameId: "sitty", seq: rows.length + 1, revision: 1, manifestRef: manifestRef(manifestText), op: "registered" });
  writeFileSync(ledgerPath, JSON.stringify(rows, null, 2) + "\n");
  const skPath = path.join(scratch, "core", "input", "seat-keys.ts");
  const sk = readFileSync(skPath, "utf8");
  const close = sk.lastIndexOf("};");
  assert.ok(close > 0, "the clone's seat-keys.ts carries its closing brace to plant the sitty row above");
  const row =
    '  "sitty": {\n' +
    '    axes: { move: { minus: ["ArrowLeft", "KeyA"], plus: ["ArrowRight", "KeyD"] } },\n' +
    '    buttons: { fire: ["KeyZ"] },\n' +
    "  },\n";
  writeFileSync(skPath, sk.slice(0, close) + row + sk.slice(close));
}

// Census-driven baseline: cloneStanding() (./clone-standing.ts) folds the
// clone's OWN ledger — the planted sit-down winner seats at B<standing> and
// the room's volumeIds and counts ride it, never a frozen absolute.

interface CabViewLite {
  volumeId: string;
  occupancy: string;
  queue: number[];
}

test("QA clone-boot: the slate personal-vs-room matrix row at the clone's room scale (anchors census-driven off the clone's own ledger — it grows as Games land) — every busy cabinet boots from the CLONE's shipped main.ts, the E wait-claim lands at the sit-down cabinet's queue only, and the LIVE composite faces show QUEUED at the sit-down face while every OTHER face letters NEXT every repaint and NEVER a QUEUED (per-volume routing falsifier: key the trailing queued argument off announce or a global and the never-face asserts redden while every repo-tier pin stays green; the repo's generated/ is byte-untouched throughout)", async () => {
  // Story 3.9: the repo's generated/ is legitimately DIRTY mid-story (the
  // galaga candidate's deliverables ride there until the ledger append and
  // the orchestrator's commit land). The law this leg guards is narrower
  // than "clean tree": nothing THIS test spawns may touch the repo. So the
  // porcelain is captured BEFORE the chain and compared AFTER — identical
  // before/after means zero drift caused by this chain, whatever the
  // baseline state (mutation: point one spawned regen at the repo instead
  // of the scratch root and the delta reddens even on a dirty tree).
  const baseline = spawnSync("git", ["-C", REPO, "status", "--porcelain", "--", "generated/"], { encoding: "utf8" });
  assert.equal(baseline.status, 0, `git status over generated/ must run: ${baseline.stderr}`);
  const scratch = cloneRepo("slate");
  overlayLawFiles(scratch);
  const standing = cloneStanding(scratch);
  const winners = standing + 1; // the clone's standing winners + the planted sit-down one
  const sitSlot = `B${String(standing)}`; // the fill law seats the planted winner next
  const sitVolume = `cabinet-${sitSlot}`;
  plantSitDownWinner(scratch);

  // 1. Regenerate the clone's registry (the boot reads it) + placements +
  //    cards — the enlarged census is BUILT by the chain, never typed.
  const regenR = runNode(GEN_REGISTRY, ["--cwd", scratch]);
  assert.equal(regenR.status, 0, `gen-registry over the planted sim must green:\n${regenR.stderr}`);
  assert.match(regenR.stdout, new RegExp(`${winners} entr`), `the registry carries an entry for sitty beside the clone's ${standing} committed games:\n` + regenR.stdout);
  const regenP = runNode(GEN_PLACEMENTS, ["--root", scratch]);
  assert.equal(regenP.status, 0, `gen-placements must green:\n${regenP.stderr}`);
  assert.match(regenP.stdout, new RegExp(`emitted ${winners} placement\\(s\\)`), `the clone's machines plus the planted sit-down one stand (${winners}):\n` + regenP.stdout);
  const regenC = runNode(GEN_CARDS, ["--root", scratch]);
  assert.equal(regenC.status, 0, `gen-cards must green:\n${regenC.stderr}`);

  // 2. BOOT THE CLONE's shipped main.ts on this process's fake browser.
  const mainUrl = pathToFileURL(path.join(scratch, "core", "main.ts")).href;
  await import(mainUrl);
  const debug = (globalThis as Record<string, any>).window.arcadeDebug;
  assert.ok(debug, "the CLONE's boot reached window.arcadeDebug (a boot throw hands the page the failure block and leaves this undefined — loudly red here)");
  const bootCanvases = fakeCanvases.slice(); // the clone room's canvases, snapshotted before any pump
  pump(1);
  let entryGuard = 0;
  while (debug.entry.phase() !== "control" && entryGuard < 3000) {
    pump(1);
    entryGuard += 1;
  }
  assert.equal(debug.entry.phase(), "control", "the clone room reached entry phase control on the pump clock");

  // 3. Every tracked cabinet busy in the clone's scheduler view — the set
  //    is the scheduler's own, never a typed volumeId list (the census
  //    grows; moon-patrol's volumeId law keeps it at B0 and the planted
  //    sit-down cabinet stands at its census slot).
  const cabs = (): CabViewLite[] => debug.scheduler.state().cabinets;
  const cab = (volumeId: string): CabViewLite => {
    const c = cabs().find((e) => e.volumeId === volumeId);
    assert.ok(c, `the clone scheduler tracks ${volumeId} (every placement is busy)`);
    return c;
  };
  const tracked = cabs().map((c) => c.volumeId);
  assert.ok(tracked.includes("cabinet-B0") && tracked.includes(sitVolume), `the scheduler tracks the shipped cabinet at B0 and the planted sit-down cabinet at ${sitVolume}: ${tracked.join(", ")}`);
  for (const id of tracked) {
    let guard = 0;
    while (cab(id).occupancy !== "patron-autoplay" && guard < 3000) {
      pump(1);
      guard += 1;
    }
    assert.equal(cab(id).occupancy, "patron-autoplay", `${id} launched a Patron run through the shipped scheduler`);
  }
  for (const c of cabs()) {
    assert.equal(c.queue.length, 0, `no claim anywhere yet (${c.volumeId}'s baseline)`);
  }

  // 4. The E wait-claim AT THE SIT-DOWN CABINET ONLY. It is the clone's
  //    sit-down placement at its census slot — its geometry reads off the
  //    clone's OWN cabinets module (the same instance its main.ts imported).
  const cloneCabs = (await import(pathToFileURL(path.join(scratch, "core", "room", "cabinets.ts")).href)) as unknown as typeof import("../core/room/cabinets.ts");
  const cloneSurf = (await import(pathToFileURL(path.join(scratch, "core", "room", "surfaces.ts")).href)) as unknown as typeof import("../core/room/surfaces.ts");
  const faceW = Math.round(cloneCabs.SHELL.screen.width * cloneSurf.SURFACE_PX_PER_M);
  const faceH = Math.round(cloneCabs.SHELL.screen.height * cloneSurf.SURFACE_PX_PER_M);
  const sitGeom = cloneCabs.placementGeometry(sitSlot, "sit-down");
  const near = { x: sitGeom.front.x + sitGeom.facing.x * 0.45, z: sitGeom.front.z + sitGeom.facing.z * 0.45 };
  // The stance rides the sit-down shell's own scale: the cabinet top (1.45 m)
  // is UNDER the 1.6 m eye, so the center-of-view ray must dip toward the
  // screen the shell was sized for (pitch -0.45 clears the top slab and lands
  // inside the front face well within TARGET_REACH — the play-pose law's own
  // atan2 re-aim is steeper still; this is the aim the sit-down room hands a
  // standing Visitor).
  debug.player.teleport({ x: near.x, z: near.z, yaw: Math.atan2(sitGeom.facing.x, sitGeom.facing.z), pitch: -0.45 });
  const pressE = (): void => {
    fireWindow("keydown", { code: "KeyE", repeat: false });
    pump(1);
    fireWindow("keyup", { code: "KeyE" });
  };
  pressE(); // first press at an occupied game Cabinet: the 1.4 coin-door law
  assert.equal(debug.player.state.targetId, sitVolume, `the center-of-view ray targets ${sitVolume} — the sit-down cabinet's own volume, not a neighbour and not nothing`);
  pressE(); // second press mid-play: the DW-67 wait-claim — AT the sit-down cabinet
  assert.equal(cab(sitVolume).queue.length, 1, `the wait-claim landed at ${sitVolume} (queue 1)`);
  for (const c of cabs()) {
    if (c.volumeId === sitVolume) continue;
    assert.equal(c.queue.length, 0, `${c.volumeId}'s queue stayed EMPTY — the claim is a per-cabinet fact, not a room fact`);
  }
  assert.equal(debug.seat.state().seated, false, "the wait-claim does not seat the Visitor");
  // The sit-down cabinet's Patron run never breaks (the planted sim emits
  // no events) — the claim stands; no handover can flip this witness
  // mid-leg.
  assert.equal(debug.instances.get("sitty") !== undefined, true, "the clone boot attached a live sitty instance (the registry half is real, not stubbed)");

  // 5. Read the LIVE faces. All shells carry the same face panel (the two
  //    shells' shared 0.44 x 0.52 m law); the titles separate them
  //    ("SITTY"/"NIGHTS" letter ONLY on the sit-down cabinet's face; the
  //    sitty presentation canvas is 320x240 and never letters either).
  const faces = bootCanvases.filter((cv) => cv.width === faceW && cv.height === faceH);
  assert.equal(faces.length, winners, `exactly ${winners} 0.44 x 0.52 m face canvases at the clone census (every shell carries the shared face panel)`);
  const sitFace = faces.find((cv) => cv.paints.some((p) => p.text === "SITTY"));
  const b0Face = faces.find((cv) => cv.paints.some((p) => p.text === "MOON"));
  assert.ok(sitFace, "the sit-down face letters its own two-word attract title (the clone scene stood the sit-down shell)");
  assert.ok(b0Face, "B0's face letters MOON PATROL (the shipped face)");
  assert.ok(sitFace !== b0Face, "the faces are distinct canvases — per-volume composite, not one shared texture");
  // The claim flipped the queued flag BEFORE this point; repaints run every
  // frame for presented faces, so one bounded pump window covers the flip.
  for (const cv of faces) cv.clearPaints();
  let repaintGuard = 0;
  while (faces.some((cv) => cv.paints.length === 0) && repaintGuard < 60) {
    pump(1);
    repaintGuard += 1;
  }
  assert.ok(repaintGuard < 60, "every face repainted within the paint bound (the claim's flip rode the live composite, not a build-time paint)");
  const onSit = sitFace.paints.filter((p) => p.text === "QUEUED");
  const nextRowsSit = sitFace.paints.filter((p) => p.text === "NEXT").length;
  assert.ok(nextRowsSit >= 1, "the sit-down face keeps its announced NEXT row (the claim announces, DW-68 law intact)");
  assert.equal(onSit.length, nextRowsSit, "one QUEUED slate per repaint on the sit-down cabinet's live face (the trailing queued argument rides EVERY composite, not once)");
  assert.equal(onSit[0]!.x, sitFace.width / 2, "the slate is centered on the sit-down face axis (the shared lettering law at clone scale)");
  // THE row: EVERY other cabinet's face repaints on every pump (they carry
  // NEXT — they are alive) but NONE letters the slate.
  assert.ok(b0Face.paints.filter((p) => p.text === "NEXT").length >= 1, "B0's face is ALIVE — announced NEXT letters on every repaint (announce TRUE is NOT enough to letter the slate)");
  for (const other of faces) {
    if (other === sitFace) continue;
    assert.equal(other.paints.filter((p) => p.text === "QUEUED").length, 0, "THE MATRIX ROW: queue only at the sit-down cabinet -> slate at ITS face ONLY — every other live face never letters QUEUED (mutation: feed the trailing queued argument from announceByVolume instead of queue-length>0 and a neighbour letters QUEUED while its queue stays empty — red here; a global flag reddens them all too)");
  }
  for (const c of cabs()) {
    if (c.volumeId === sitVolume) continue;
    assert.equal(c.queue.length, 0, `and ${c.volumeId}'s queue was empty for every one of those repaints (the scheduler view, not a snapshot)`);
  }
  // Pump a little longer: the isolation holds over multiple repaints, not
  // one lucky frame.
  pump(15);
  for (const other of faces) {
    if (other === sitFace) continue;
    assert.equal(other.paints.filter((p) => p.text === "QUEUED").length, 0, "the never-face holds across 15 more repaints");
  }
  assert.ok(sitFace.paints.filter((p) => p.text === "QUEUED").length > onSit.length, "and the sit-down face keeps lettering it while its queue stands");

  // 6. The REPO's generated/ carries zero drift CAUSED BY THIS CHAIN: the
  //    porcelain is identical before and after the clone-boot. (Story 3.9
  //    re-anchor: the pre-3.9 assert compared to "" — a clean tree; the
  //    mid-story candidate deliverables legitimately dirty generated/, so
  //    the law now rides as a delta, same falsifier strength.)
  const drift = spawnSync("git", ["-C", REPO, "status", "--porcelain", "--", "generated/"], { encoding: "utf8" });
  assert.equal(drift.status, 0, `git status over generated/ must run: ${drift.stderr}`);
  assert.equal(drift.stdout.trim(), baseline.stdout.trim(), "the repo's generated/ porcelain is IDENTICAL before and after the whole clone boot (the shipped-census law as a DELTA — every regen ran only against the scratch root)");
});
