// Story 1.5 (AC2/AC4/AC5) extended by Story 1.6: the seat service — the
// kernel half of "walk up, sit down, play in place". It owns the E-law
// cycle for game-wired cabinets (standing + closed coin door -> open;
// standing + open -> sit down, which teleports the visitor to the
// cabinet's authored play pose and hands the instance a kernel seed
// through instance.play(seed); seated -> stand up, restoring the saved
// standing pose, closing the door, and returning the machine to attract
// with the visitor still seated). Raw device codes reach the game ONLY
// through this module's per-tick mapping onto the registry entry's
// declared control slots (AD-7/AD-16); the game never sees codes.
//
// Story 1.6 made the seat arbitration-aware (busy is the placement's flag,
// read through the injected busy gate — never a hand-typed id); Story 2.6
// (DW-67) made that gate occupancy-aware: at a BUSY cabinet the sit branch
// opens whenever no Patron is mid-play (busy is a texture, never a lock —
// the scheduler's chair-promotion law acknowledges occupancy next
// dispatch), while mid-play the E claims the wait (pose untouched, the
// Patron keeps playing) STICKILY — a repeat press re-affirms, never
// silently drops — and the scheduler honours the claim at a canonical
// break through takeOver() (the sit law below, reused). The seat also
// stops being the loop's event drainer: the patrons system drains once
// per tick (AD-23 phase order) and forwards the records
// into step(codes, records); the sink and the rolling debug window still
// live here, and the gameEnded->attract flip stays seat-side for tracked
// NOT-busy cabinets only — busy cabinets' flip belongs to the scheduler
// (chair law). The Enter edge still restarts a seated visitor at attract
// with a fresh seed (no auto-eject; the chair is yours until you press E).
//
// Seated law (Design Notes): the visitor's own view is zeroed — look and
// walk are dead while seated, E still routes (targeting keeps resolving
// the cabinet from the play pose, which is what makes the stand press work).
// The play pose stands PLAY_STANDOFF_M in front of the body front plane,
// facing the room normal, pitched down at the screen centre — a room-data
// computation, coord-free like the rest of the cabinet layer.

import { math, type GameControls, type GameInstance, type TickInput } from "./contract/index.ts";
import { PLAY_VIEW_DOMINANCE_FLOOR as DOMINANCE_FLOOR_TUNING, PLAY_ZOOM_RAMP_TICKS as ZOOM_RAMP_TUNING } from "./tuning.ts";
import type { CodeView, DeviceView } from "./input/index.ts";
import type { PlayerController } from "./player.ts";
import {
  SHELL,
  coinDoorOpen,
  placementByVolumeId,
  placementGeometry,
  shellForType,
  toggleCoinDoor,
  type CabinetPlacement,
  type CabinetRuntime,
} from "./room/cabinets.ts";
import type { EventRecord } from "./loop.ts";
import type { RunBoundary } from "./recorder.ts";

/** How far in front of the body front plane the seated visitor stands,
 * metres (inference — Design Notes item 2: 0.80m puts the eyes on the
 * screen centre at the authored 0.52m face; smoke-tuned). Story 3.6: the
 * value now LIVES in the shell (SHELL.play.standoff) — this re-export keeps
 * every stand-up consumer and pin byte-identical while the sit-down shell
 * carries its own standoff. */
export const PLAY_STANDOFF_M = SHELL.play.standoff;

/** Rolling event window the debug handle exposes (plain records; the seat
 * drains every tick, so this stays bounded — arcadeDebug.seat reads it). */
export const SEAT_EVENT_WINDOW = 32;

/** Authored legend mapping: physical KeyboardEvent.code -> declared slot.
 * Lives kernel-side (device routing is Core's, AD-7); the game declares
 * only its slot vocabulary. */
export interface SeatKeyMap {
  axes: Record<string, { minus?: readonly string[]; plus?: readonly string[] }>;
  buttons: Record<string, readonly string[]>;
}

export interface SeatTrackEntry {
  /** Cabinet the E-law binds to (collision-volume id + interact key). */
  volumeId: string;
  /** Registry game id wired to the placement (room-data link, Story 1.5). */
  gameId: string;
  instance: GameInstance;
  /** The very TickInput object the loop hands to instance.tick — the seat
   * writes the per-tick mapped controls into it (kernel-owned input). */
  input: TickInput;
  /** Declared slots from the registry entry; mapping writes exactly these. */
  controls: GameControls;
  keys: SeatKeyMap;
  /** Story 3.6 QA seam (the scene/audio injected-placement idiom): a
   * placement record to pose from, when the volume is NOT in the shipped
   * census (clone-chain and unit rigs stand sit-down cabinets this way).
   * Absent = the census lookup — every shipped path byte-unchanged. */
  placement?: CabinetPlacement;
}

/** The scheduler legs the seat is allowed to see (Story 1.6; extended by
 * Story 2.6, DW-67): whether a volume is a tracked busy cabinet, whether
 * a Patron is actually playing there right now (busy is a texture, never
 * a lock — the sit branch opens whenever it isn't), and the sticky wait
 * claim. main.ts wires them as deferred closures over the scheduler. */
export interface BusyGate {
  busyFor(volumeId: string): boolean;
  playingFor(volumeId: string): boolean;
  claimWait(volumeId: string): void;
}

/** Plain-data debug view (the arcadeDebug.seat record). */
export interface SeatState {
  seated: boolean;
  volumeId: string | null;
  gameId: string | null;
  /** The drained events the seat has forwarded recently (AD-6 record:
   * gameId, tick, plain event — the M0 channel made visible). */
  events: EventRecord[];
}

export interface SeatService {
  /** One tracked game cabinet (this epic: B0/moon-patrol only). */
  track(entry: SeatTrackEntry): void;
  /** The E press routed by the player controller for a tracked volume. */
  handleInteract(volumeId: string): void;
  /** What the player system sees: seated -> zeroed axes/aim, interact kept
   * (E must still route, and targeting still resolves from the play pose). */
  playerView(view: DeviceView): DeviceView;
  /** The seat kernel system: consume the records the patrons system drained
   * this tick (window + sink + the not-busy gameEnded flip), then map this
   * tick's raw codes onto the seated game's declared slots. */
  step(codes: CodeView, records: readonly EventRecord[]): void;
  /** Scheduler handover (Story 1.6): sit the standing Visitor down at this
   * cabinet at a canonical break — the sit law (save pose, play-pose
   * teleport, kernel-fresh play). False when a chair is already taken. */
  takeOver(volumeId: string): boolean;
  /** Scheduler observation: is the chair at this volume occupied? */
  seatedAt(volumeId: string): boolean;
  /** Story 3.6 (DW-77): the play-view camera pose while a seated visit has
   * the zoom engaged — sit pose -> shell closeStandoff ramped by tick
   * (PLAY_ZOOM_RAMP_TICKS), pitch re-aimed at the shell's screen centre,
   * eye at the shell's seated eye height. NULL when nobody is seated or
   * the zoom is fully out — the caller keeps its normal first-person branch
   * (byte-identical stand-up frames while no zoom is running). Pure READ of
   * tick state: step() advances, frame() renders (AD-3/AD-15; the entry-
   * dolly precedent). Never FOV — applyRows owns the FOV (Story 3.3 law). */
  playViewPose(): { x: number; y: number; z: number; yaw: number; pitch: number } | null;
  state(): SeatState;
  /** Presentation sink the browser glue installs (Story 1.5 main.ts). */
  setEventSink(sink: (rec: EventRecord) => void): void;
}

/** Kernel-fresh play seed (Design Notes: the KERNEL picks the seed, the
 * sim never does; Math.random here is legal — lint-bans binds sim paths,
 * and this is device-side freshness, not sim determinism). Tests inject. */
export function kernelSeed(): number {
  return (Math.random() * 0x100000000) >>> 0;
}

/** The DW-77 play-view zoom ramp, ticks: seated play dollies the camera
 * from the sit pose to the shell's closeStandoff linearly over this many
 * ticks, and back out when the machine leaves play. Tick-state, never wall
 * clock (AD-3/AD-15) — the same determinism law as the cabinet phase cycle
 * and the entry dolly. The row lives in core/tuning.ts (3.7 settled; the
 * by-eye pace stays an L3 seat). */
export const PLAY_ZOOM_RAMP_TICKS = ZOOM_RAMP_TUNING;

/** The analytic screen-dominance floor (Story 3.6, DW-77): the pinned close
 * pose must let the cabinet screen fill at least this fraction of the
 * vertical FOV. Computed, never rendered — a fit law like the paint fit
 * laws, falsifiable by unit (the widened-floor mutation rides the pin).
 * tuning.ts row (3.7 settled); stand-up sits at 0.56 in the sit pose (under
 * the floor — the DW-77 problem) and 0.79 at the close pose; sit-down 0.77
 * at rest and 0.81 at the close pose — DW-96's 1.6 m play eye FITS the
 * 0.52 m face panel into the frame (the projected-corner law below, 46 deg
 * at rest) instead of overflowing it, so the floor is cleared at BOTH poses
 * and the zoom buys closeness, not visibility. "Dominates as FELT" is the
 * L3 seat (DW-97's declined limb, docs/l3-room-walk.md). */
export const PLAY_VIEW_DOMINANCE_FLOOR = DOMINANCE_FLOOR_TUNING;

/** The dominance fraction of one placement's shell screen at a standoff,
 * given the vertical FOV in degrees: slant eye->screen-centre distance
 * d = sqrt(standoff^2 + (centerY - eyeHeight)^2), face angular height
 * 2*atan2(height/2, d), over the FOV. Pure per-call math (sqrt is
 * IEEE-exact; math.atan2/PI are the contract's — no wall clock, no
 * transcendental ban: these are the exported contract functions). */
export function playViewDominanceFraction(placement: CabinetPlacement, standoffM: number, fovVerticalDeg: number): number {
  const shell = shellForType(placement.cabinetType);
  const dy = shell.screen.centerY - shell.play.eyeHeight;
  const d = Math.sqrt(standoffM * standoffM + dy * dy);
  return (2 * math.atan2(shell.screen.height / 2, d) * 180) / (math.PI * fovVerticalDeg);
}

/** DW-97's analytic half (Story 3.7): the rest-pose FIT law — the whole
 * attract face (the screen face: the shell's screen sheet, the surface the
 * attract render paints) must project fully inside the frame at the shell's
 * REST play pose, the pose the zoom ramps FROM (shell.play.standoff, eye at
 * shell.play.eyeHeight, pitch re-aimed at the screen-face centre exactly as
 * playViewPose aims it). Projected corner bounds, not a subtended-angle
 * proxy: each of the four face corners is projected onto the camera basis
 * and must clear depth and both tangent half-planes (horizontal from the
 * rectilinear identity tan(fovH/2) = tan(fovV/2) * aspect). This is what
 * DW-96's eye-height fix buys: the pre-fix sit-down eye (1.2 m) puts the
 * face's vertical span at ~82 deg at the 0.25 m rest standoff — outside a
 * 60 deg frame, red here — where the 1.6 m row fits at ~46 deg. Computed
 * headless (no render); the L3 audit re-witnesses the same frame rendered,
 * and "dominates as FELT" stays the human leg (docs/l3-room-walk.md).
 * Pure per-call math through core/contract/math (AD-4). */
export function playFaceCornersInsideView(
  placement: CabinetPlacement,
  fovVerticalDeg: number,
  aspect: number,
): boolean {
  const shell = shellForType(placement.cabinetType);
  const g = placementGeometry(placement.slotId, placement.cabinetType);
  // The rest-pose eye: standoff out from the front plane along the facing,
  // at the shell's seated eye height.
  const ex = g.front.x + g.facing.x * shell.play.standoff;
  const ez = g.front.z + g.facing.z * shell.play.standoff;
  const ey = shell.play.eyeHeight;
  // The camera forward: the pitch law aims it at the screen-face centre on
  // the front plane (same aim playViewPose computes — yaw along -facing,
  // pitch to centerY).
  const dx = g.front.x - ex;
  const dy = shell.screen.centerY - ey;
  const dz = g.front.z - ez;
  const dl = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const fx = dx / dl;
  const fy = dy / dl;
  const fz = dz / dl;
  // Camera right = normalize(forward x up) — up-cross keeps it horizontal;
  // up = right x forward. standoff > 0 keeps forward non-vertical, so the
  // basis is always defined.
  const rx = fz;
  const rz = -fx;
  const rl = Math.sqrt(rx * rx + rz * rz);
  const rnx = rx / rl;
  const rnz = rz / rl;
  // up = right x forward (r.y = 0, so the x/z terms drop).
  const ux = -rnz * fy;
  const uy = rnz * fx - rnx * fz;
  const uz = rnx * fy;
  // Half-frame tangents (rectilinear identity for the horizontal).
  const tanV = math.tan((fovVerticalDeg / 2) * (math.PI / 180));
  const tanH = tanV * aspect;
  // The four screen-face corners on the front plane: half-width across the
  // plane's horizontal in-plane axis (facing x up = (fz, 0, -fx)), half-
  // height vertically about centerY.
  const hw = shell.screen.width / 2;
  const hh = shell.screen.height / 2;
  const ax = g.facing.z;
  const az = -g.facing.x;
  for (const sw of [-1, 1]) {
    for (const sh of [-1, 1]) {
      const cx = g.front.x + ax * hw * sw - ex;
      const cy = shell.screen.centerY + hh * sh - ey;
      const cz = g.front.z + az * hw * sw - ez;
      const depth = cx * fx + cy * fy + cz * fz;
      if (depth <= 0) return false;
      const u = cx * rnx + cz * rnz;
      const v = cx * ux + cy * uy + cz * uz;
      if (Math.abs(u) > depth * tanH || Math.abs(v) > depth * tanV) return false;
    }
  }
  return true;
}

/** The authored play pose for one placement, from room data alone and the
 * placement's SHELL (Story 3.6 — keyed, not copied): the shell's standoff
 * in front of the shell's front plane along the facing, yaw to look back at
 * the cabinet (player basis fx=-sin(yaw), fz=-cos(yaw) with the desired
 * direction -facing -> yaw = atan2(facing.x, facing.z)), and pitch down
 * from the shell's eye height to its screen-face centre. The stand-up
 * shell's constants (frontOffset 0.30, standoff 0.8, eye 1.6 = the room's
 * EYE_HEIGHT mirror) keep this byte-identical to the 1.5 law. */
export function playPoseForPlacement(placement: CabinetPlacement): { x: number; z: number; yaw: number; pitch: number } {
  const shell = shellForType(placement.cabinetType);
  const g = placementGeometry(placement.slotId, placement.cabinetType);
  return {
    x: g.front.x + g.facing.x * shell.play.standoff,
    z: g.front.z + g.facing.z * shell.play.standoff,
    yaw: math.atan2(g.facing.x, g.facing.z),
    pitch: math.atan2(shell.screen.centerY - shell.play.eyeHeight, shell.play.standoff),
  };
}

/** The authored play pose for one tracked volume — the census lookup, then
 * the keyed law above. */
export function playPoseFor(volumeId: string): { x: number; z: number; yaw: number; pitch: number } {
  return playPoseForPlacement(placementByVolumeId(volumeId));
}

export function createSeatService(opts: {
  player: PlayerController;
  cabinets: CabinetRuntime;
  /** Story 1.6: the scheduler's busy gate (absent = a 1.5 rig: every
   * tracked cabinet is seat-side, every law unchanged). */
  busy?: BusyGate;
  /** Story 1.7 (AC5): the containment predicate — the gameId's sim is
   * quarantined. Absent keeps every 1.5/1.6 law byte-unchanged (the
   * BusyGate deferred-closure injection idiom). Laws it changes: E at a
   * faulted cabinet falls back to the plain coin-door toggle (never sits,
   * never waits), and a seated Visitor is released by the stand law the
   * same tick the fault lands — the fault is that machine's last break. */
  faultedFor?: (gameId: string) => boolean;
  seedFn?: () => number;
  /** Story 3.11 (AD-26): the run recorder's open/seal handles (RunBoundary,
   * structural — the seat never imports the recorder implementation). The
   * seat owns the visitor-side run boundaries: every mode switch here seals
   * the outgoing run (final hash sampled in the OUTGOING mode, before the
   * instance call) and opens the incoming one. Absent = every pre-3.11 law
   * byte-unchanged (the busy/faultedFor injection idiom). */
  recorder?: RunBoundary;
}): SeatService {
  const seedFn = opts.seedFn ?? kernelSeed;
  const tracked: SeatTrackEntry[] = [];
  let seatedVolumeId: string | null = null;
  let savedPose: { x: number; z: number; yaw: number; pitch: number } | null = null;
  let sink: ((rec: EventRecord) => void) | null = null;
  const recent: EventRecord[] = [];
  // Story 3.6 (DW-77): the play-view zoom counter — TICK state, one chair
  // at a time like the seat itself. 0 = no zoom (frame() keeps the plain
  // camera); ramps up while the seated machine is in play, back out when it
  // leaves play; sit/stand reset it.
  let zoomTicks = 0;

  function placementFor(entry: SeatTrackEntry): CabinetPlacement {
    return entry.placement ?? placementByVolumeId(entry.volumeId);
  }

  function entryFor(volumeId: string): SeatTrackEntry {
    const e = tracked.find((t) => t.volumeId === volumeId);
    if (e == null) throw new Error(`seat: cabinet "${volumeId}" is not tracked (register game cabinets through track)`);
    return e;
  }

  function standUp(entry: SeatTrackEntry): void {
    // Design Notes settle wait: a scripted sit follows the walk with idle
    // ticks, so bobAmp has eased to 0 before the sit; the restore is exact
    // on the four pose fields the teleport owns.
    if (savedPose != null) opts.player.teleport(savedPose);
    savedPose = null;
    seatedVolumeId = null;
    zoomTicks = 0; // the zoom is chair state — it leaves with the chair
    if (coinDoorOpen(opts.cabinets, entry.volumeId)) toggleCoinDoor(opts.cabinets, entry.volumeId);
    // Story 3.11 (AD-26): the seated run ends at the stand — seal BEFORE the
    // mode flip so the final hash is the true play-mode state (a fault-
    // released stand reaches here too: its run was already fault-sealed, the
    // seal is a no-op, and the reopen below is refused while the machine is
    // fault-closed).
    opts.recorder?.seal(entry.gameId);
    entry.instance.attract();
    // The kernel-owned TickInput object the loop hands the sim EVERY tick
    // must not keep the last seated mapping once the chair is empty: the
    // contract delivers input to every tick, and an authored attract branch
    // that reads controls would inherit phantom input from the stand frame.
    // Neutralize the declared slots — the E-law restores state, not just
    // the pose (AC4).
    const axes: Record<string, number> = {};
    for (const slot of entry.controls.axes) axes[slot] = 0;
    const buttons: Record<string, { down: boolean; pressed: boolean }> = {};
    for (const slot of entry.controls.buttons) buttons[slot] = { down: false, pressed: false };
    entry.input.controls = { axes, buttons };
    // Story 3.11: the empty chair's attract run opens AFTER the input
    // neutralization — the recording's openTick-stamped entry seeds the
    // replay with exactly the neutral controls the sim reads next. No seed:
    // the recorder falls back to the registry seed (seedOf, AD-4).
    opts.recorder?.open({ gameId: entry.gameId, mode: "attract", instance: entry.instance, input: entry.input });
  }

  // The sit law (Story 1.5), shared by the direct E-sit of a not-busy
  // cabinet and the scheduler's break-time handover (Story 1.6): save the
  // standing pose, move to the play pose, hand the seed over through the
  // wrapper (AD-23: the kernel resolves the seed).
  function sitDown(entry: SeatTrackEntry): void {
    const p = opts.player.state;
    savedPose = { x: p.x, z: p.z, yaw: p.yaw, pitch: p.pitch };
    // Story 3.6: pose from the placement the entry carries when it has one
    // (QA/clone sit-down rigs), else the census lookup — the shipped path
    // reads the same record through the same keyed law.
    opts.player.teleport(playPoseForPlacement(placementFor(entry)));
    seatedVolumeId = entry.volumeId;
    zoomTicks = 0; // a fresh chair starts un-zoomed
    // Story 3.11 (AD-26): the sit ends whatever run stands open on this
    // game — the boot/stand/flip attract run, or a Patron's autoplay run at
    // a handover break (takeOver routes here) — seal samples it in the
    // OUTGOING mode, then the visitor-seated run opens stamped with the
    // resolved seed about to be handed over (AD-4: the recorded seed is the
    // kernelSeed as executed, never a base).
    opts.recorder?.seal(entry.gameId);
    const seed = seedFn();
    entry.instance.play(seed);
    opts.recorder?.open({ gameId: entry.gameId, mode: "play", seed, instance: entry.instance, input: entry.input });
  }

  return {
    track(entry) {
      if (tracked.some((t) => t.volumeId === entry.volumeId || t.gameId === entry.gameId)) {
        throw new Error(`seat: cabinet "${entry.volumeId}" / game "${entry.gameId}" already tracked`);
      }
      tracked.push(entry);
    },
    handleInteract(volumeId) {
      const entry = entryFor(volumeId);
      if (seatedVolumeId === volumeId) {
        standUp(entry);
        return;
      }
      if (seatedVolumeId !== null) return; // one visitor: a second cabinet's E is silent while seated
      if (opts.faultedFor?.(entry.gameId) === true) {
        // Story 1.7 (AC5): a faulted Cabinet performs by its fallback face,
        // and E falls back to the plain 1.4 coin-door law — never a sit,
        // never a wait (the scheduler's queue law below would be moot: the
        // faulted game emits no breaks to hand over on).
        toggleCoinDoor(opts.cabinets, volumeId);
        return;
      }
      if (!coinDoorOpen(opts.cabinets, volumeId)) {
        toggleCoinDoor(opts.cabinets, volumeId); // 1.4 law intact: the first press opens
        return;
      }
      if (opts.busy?.busyFor(volumeId) === true) {
        // Story 2.6 (DW-67, the owner's blocker): busy is a texture,
        // never a lock. Only a Patron MID-PLAY gates the sit — at a busy
        // Cabinet in attract (or faulted-released) the E sits seat-side,
        // and the scheduler's chair-promotion law acknowledges occupancy
        // at the next dispatch (scheduler.ts).
        if (opts.busy.playingFor(volumeId) !== true) {
          sitDown(entry);
          return;
        }
        // Mid-play: the press claims the wait — STICKY (a repeat press
        // re-affirms, never silently drops; the old toggle's third-E
        // un-wait is gone). Pose untouched, the Patron keeps playing;
        // honour comes at the break via the scheduler's handover.
        opts.busy.claimWait(volumeId);
        return;
      }
      sitDown(entry);
    },
    playerView(view) {
      if (seatedVolumeId === null) return view;
      return {
        axes: { forward: 0, strafe: 0 },
        aim: { dx: 0, dy: 0 },
        interact: view.interact, // E still routes from the chair (AC4)
      };
    },
    takeOver(volumeId) {
      const entry = entryFor(volumeId);
      if (seatedVolumeId !== null) return false; // one visitor; the chair is taken
      sitDown(entry);
      return true;
    },
    seatedAt(volumeId) {
      return seatedVolumeId === volumeId;
    },
    playViewPose() {
      if (seatedVolumeId === null || zoomTicks === 0) return null;
      const entry = entryFor(seatedVolumeId);
      const placement = placementFor(entry);
      const shell = shellForType(placement.cabinetType);
      const g = placementGeometry(placement.slotId, placement.cabinetType);
      // Linear tick ramp (named ticks, linear fraction — deterministic
      // arithmetic, no easing magic numbers).
      const frac = zoomTicks / PLAY_ZOOM_RAMP_TICKS;
      const standoff = shell.play.standoff + (shell.play.closeStandoff - shell.play.standoff) * frac;
      return {
        x: g.front.x + g.facing.x * standoff,
        y: shell.play.eyeHeight,
        z: g.front.z + g.facing.z * standoff,
        yaw: math.atan2(g.facing.x, g.facing.z),
        pitch: math.atan2(shell.screen.centerY - shell.play.eyeHeight, standoff),
      };
    },
    step(codes, records) {
      for (const rec of records) {
        recent.push(rec);
        if (recent.length > SEAT_EVENT_WINDOW) recent.shift();
        if (sink != null) sink(rec);
        const entry = tracked.find((t) => t.gameId === rec.gameId);
        // Canonical game over on a tracked NOT-busy cabinet (1.5 law): the
        // machine returns to attract in place — the visitor stays seated,
        // and Enter (below) restarts. A busy cabinet's flip is owned by
        // the scheduler (Story 1.6); this leg must not double-flip.
        if (entry != null && rec.event.type === "gameEnded" && opts.busy?.busyFor(entry.volumeId) !== true) {
          // Story 3.11 (AD-26): the canonical break ends the seated run
          // (seal first — final hash while still in play), and the in-place
          // attract run opens (registry seed through seedOf: the flip hands
          // the instance no seed).
          opts.recorder?.seal(entry.gameId);
          entry.instance.attract();
          opts.recorder?.open({ gameId: entry.gameId, mode: "attract", instance: entry.instance, input: entry.input });
        }
      }
      // Story 1.7 (AC5, Design Notes 3): a faulted sim emits no canonical
      // break, so the fault IS that machine's last break — the release
      // lands in this same tick's routing phase (systems run after the
      // instance phase, fixed order). The stand law already skips nothing:
      // saved pose, door close, input neutralization; the guarded faulted
      // instance's attract() is a safe no-op.
      if (seatedVolumeId !== null) {
        const entry = entryFor(seatedVolumeId);
        if (opts.faultedFor?.(entry.gameId) === true) {
          standUp(entry);
          return;
        }
      }
      if (seatedVolumeId === null) return;
      const entry = entryFor(seatedVolumeId);
      // Enter at attract restarts a seated visitor on a fresh kernel seed.
      const startCodes = entry.keys.buttons["start"] ?? [];
      if (entry.instance.mode() === "attract" && startCodes.some((c) => codes.edges[c] === true)) {
        // Story 3.11 (AD-26): Enter restarts on a fresh kernel seed — the
        // open attract run ends at the restart (seal samples the attract
        // state), and a NEW play run opens on the new resolved seed (a new
        // run identity per ruling 2, not a continuation).
        opts.recorder?.seal(entry.gameId);
        const seed = seedFn();
        entry.instance.play(seed);
        opts.recorder?.open({ gameId: entry.gameId, mode: "play", seed, instance: entry.instance, input: entry.input });
      }
      // Story 3.6 (DW-77): the zoom follows the machine's mode, not a
      // button — in play it ramps IN one tick at a time to the ramp cap
      // (the pinned close pose), out of play (gameEnded flip, Enter-less
      // attract) it ramps back OUT. Enter-at-attract restarts play: the
      // ramp re-enters with it (mode read after the restart above).
      if (entry.instance.mode() === "play") {
        if (zoomTicks < PLAY_ZOOM_RAMP_TICKS) zoomTicks += 1;
      } else if (zoomTicks > 0) {
        zoomTicks -= 1;
      }
      const axes: Record<string, number> = {};
      for (const slot of entry.controls.axes) {
        const spec = entry.keys.axes[slot] ?? {};
        const plus = (spec.plus ?? []).some((c) => codes.levels[c] === true);
        const minus = (spec.minus ?? []).some((c) => codes.levels[c] === true);
        axes[slot] = (plus ? 1 : 0) - (minus ? 1 : 0);
      }
      const buttons: Record<string, { down: boolean; pressed: boolean }> = {};
      for (const slot of entry.controls.buttons) {
        const list = entry.keys.buttons[slot] ?? [];
        buttons[slot] = {
          down: list.some((c) => codes.levels[c] === true),
          pressed: list.some((c) => codes.edges[c] === true),
        };
      }
      entry.input.controls = { axes, buttons };
    },
    state() {
      const entry = seatedVolumeId != null ? tracked.find((t) => t.volumeId === seatedVolumeId) : undefined;
      return {
        seated: seatedVolumeId !== null,
        volumeId: seatedVolumeId,
        gameId: entry != null ? entry.gameId : null,
        events: recent.slice(),
      };
    },
    setEventSink(fn) {
      sink = fn;
    },
  };
}
