// Story 1.6 (AD-23): the figure presenter — the kernel's reaction library
// and the Patron figure's pose state. The path is one-way: a sim event,
// the game's authored impulse mapping (embedded in the registry), THIS
// library, and main.ts re-poses the figure meshes from the state read here
// (the coin-door-pose idiom: the frame READS, the kernel poses). The
// adapter may never pose a figure — this module is the only animation
// carrier besides placement data.
//
// Figure state is kernel tick state (AD-3): react(kind, tick, volumeId)
// starts a reaction at a loop-tick stamp, step(tick) advances/retires it
// inside the tick, and figureOffset(volumeId) is a pure read of the pose
// delta — the curves use only tick arithmetic (no wall clock anywhere).
// The figure stands at playPoseFor(volumeId) (core/seat.ts law, reused
// not copied): the same authored play spot a seated visitor takes.
//
// Story 3.17 (AD-23, DW-68 continuation): every figure's state is keyed
// by volumeId — two figures at one Cabinet (the incumbent at the machine
// plus a waiting Patron at the wait standoff) must not share one pose,
// and a reaction never bleeds across Cabinets. The handoff carriers
// (setHandoff at the break) arm the seat-claim curve for the incoming
// Patron and the lift-off curve for the incumbent, and retire EXACTLY at
// tuning's PATRON_HANDOFF_WINDOW_TICKS. The wait stance's sway is
// stateless: waitSway(tick) is pure arithmetic on the tick — a waiting
// figure is alive (never a frozen statue) without per-figure bookkeeping.

import { playPoseFor } from "../seat.ts";
import { PATRON_HANDOFF_WINDOW_TICKS } from "../tuning.ts";

/** Kernel reaction library — the only names an authored impulse mapping may
 * target (tools/gen-registry.mjs validates mapping values against the same
 * list; the presenter suite source-pins the two lists together). */
export type ReactionKind = "flinch" | "jump" | "slam";

export interface ReactionDef {
  /** Length of the reaction in ticks (AD-3: tick state, never wall time). */
  durationTicks: number;
  /** Upper-body drop amplitude, metres (torso + head ride down; legs stay). */
  crouch: number;
  /** Forward lean along the figure's facing, metres (upper body only). */
  lean: number;
  /** Whole-body parabolic hop amplitude, metres. */
  hop: number;
}

// Authored data (Design Notes 8; the sub-numbers inside the authored
// envelope are inference): flinch = 12 ticks, 0.08m crouch + a small lean
// (startle, no displacement); slam = 18 ticks, a deeper upper-body down
// arc with settle (game over); jump = 30 ticks, a 0.35m parabolic hop —
// the figure echoes the hop it watches the buggy make.
export const REACTIONS: Record<ReactionKind, ReactionDef> = {
  flinch: { durationTicks: 12, crouch: 0.08, lean: 0.05, hop: 0 },
  jump: { durationTicks: 30, crouch: 0, lean: 0, hop: 0.35 },
  slam: { durationTicks: 18, crouch: 0.22, lean: 0.1, hop: 0 },
};

/** Pose delta of the three figure parts from the idle stance, in the
 * figure's own frame: +y up, lean along the facing (main.ts rotates the
 * lean by the placement's facing like every other cabinet pose leg). */
export interface FigureOffset {
  legsY: number;
  torsoY: number;
  torsoLean: number;
  headY: number;
}

/** The handoff carriers' per-role pose curves (Story 3.17): read together
 * while a handoff is live at this Cabinet — the incumbent rides `liftOff`
 * (a small hop off the seat and a settle as it steps back to the wait
 * stance), the incoming Patron rides `seatClaim` (the settle into the
 * chair). null once the window retires. */
export interface HandoffOffsets {
  liftOff: FigureOffset;
  seatClaim: FigureOffset;
}

export interface FigurePresenter {
  /** Start (replace — never stack) a reaction on ONE figure (keyed by
   * volumeId) at a loop-tick stamp (Story 3.17: per-figure, so a mapped
   * event at one Cabinet never re-poses another Cabinet's figure). */
  react(kind: ReactionKind, tick: number, volumeId: string): void;
  /** Advance inside the tick: elapsed grows, reactions retire when their
   * duration is spent and handoff carriers retire EXACTLY at the authored
   * PATRON_HANDOFF_WINDOW_TICKS. Called once per tick by the patrons
   * system. */
  step(tick: number): void;
  /** Pure read of one figure's pose delta (the re-pose carrier for main.ts
   * — reads only, never reads a clock). Unknown volumeId = rest. */
  figureOffset(volumeId: string): FigureOffset;
  /** Where the figure stands: the authored play spot (seat.ts law). */
  figurePose(volumeId: string): { x: number; z: number; yaw: number; pitch: number };
  /** Story 3.17 (AD-23): arm the seat-claim/lift-off carriers for this
   * Cabinet's handoff at the break tick. The scheduler calls it on the
   * break arbitration; nothing else arms a handoff. */
  setHandoff(volumeId: string, tick: number): void;
  /** Pure read: the live handoff's per-role curves, or null when no
   * carrier is live (reached the window's end, or never armed). */
  handoffOffsets(volumeId: string, tick: number): HandoffOffsets | null;
  /** Story 3.17 (DW-68): the STATELESS wait-stance sway — pure arithmetic
   * on the tick (no per-figure state, no clock): the waiting figure
   * breathes/shifts weight while it holds the queue. */
  waitSway(tick: number): FigureOffset;
  /** Plain-data debug view (the arcadeDebug.presenter record): the single
   * most-recent reaction's slot view — the pre-3.17 shape kept. */
  state(): { reaction: ReactionKind | null; startTick: number; elapsedTicks: number };
}

const REST: FigureOffset = { legsY: 0, torsoY: 0, torsoLean: 0, headY: 0 };

/** The authored envelope (AD-3 arithmetic): p walks (0,1) and the curve
 * rises then settles back to rest — a parabola 4p(1-p), peak 1 dead
 * centre, exact 0 at both ends of the span. Transcendentals would need
 * the contract math module; the parabola keeps every curve pure
 * arithmetic (the same law the 1.6 reactions ride). */
function envelope(p: number): number {
  return 4 * p * (1 - p);
}

interface ReactionSlot {
  kind: ReactionKind;
  startTick: number;
  elapsed: number;
}

export function createFigurePresenter(): FigurePresenter {
  // Story 3.17: per-figure keyed state (two figures, one Cabinet — one
  // pose each). The reaction map and the handoff map are the whole state;
  // the wait sway is stateless arithmetic, never a slot.
  const live = new Map<string, ReactionSlot>();
  const handoff = new Map<string, number>(); // volumeId -> handoff tick
  // state() view: the most recent reaction's slot, verbatim shape.
  let viewSlot: ReactionSlot | null = null;

  return {
    react(next, tick, volumeId) {
      if (!(next in REACTIONS)) {
        throw new Error(`presenter: "${next}" is not a kernel reaction (known: flinch, jump, slam)`);
      }
      // One reaction per mapped event: a fresh mapped event replaces THIS
      // figure's live one mid-curve (Design Notes: no stacking, no queue).
      const slot: ReactionSlot = { kind: next, startTick: tick, elapsed: 0 };
      live.set(volumeId, slot);
      viewSlot = slot;
    },
    step(tick) {
      for (const [volumeId, slot] of live) {
        slot.elapsed = tick - slot.startTick;
        if (slot.elapsed >= REACTIONS[slot.kind].durationTicks) {
          live.delete(volumeId);
          if (viewSlot === slot) viewSlot = null;
        }
      }
      // Handoff carriers retire EXACTLY at the window row — the mesh
      // transition has completed by then (3.17 review pass 1 KEEP 2).
      for (const [volumeId, start] of handoff) {
        if (tick - start >= PATRON_HANDOFF_WINDOW_TICKS) handoff.delete(volumeId);
      }
    },
    figureOffset(volumeId) {
      const slot = live.get(volumeId);
      if (slot == null) return { ...REST };
      const def = REACTIONS[slot.kind];
      // Curve shape over the reaction's ticks: the parabola envelope on
      // p = (min(elapsed, duration-1)+0.5)/duration — exact 0 at both
      // ends of the span (the 1.6 law, byte-for-byte on the values).
      const env = envelope((Math.min(slot.elapsed, def.durationTicks - 1) + 0.5) / def.durationTicks);
      const hop = def.hop * env;
      const crouch = def.crouch * env;
      return {
        legsY: hop,
        torsoY: hop - crouch,
        torsoLean: def.lean * env,
        headY: hop - crouch,
      };
    },
    figurePose(volumeId) {
      return playPoseFor(volumeId);
    },
    setHandoff(volumeId, tick) {
      handoff.set(volumeId, tick);
    },
    handoffOffsets(volumeId, tick) {
      const start = handoff.get(volumeId);
      if (start == null) return null;
      const elapsed = tick - start;
      if (elapsed < 0 || elapsed >= PATRON_HANDOFF_WINDOW_TICKS) return null;
      // Authored handoff sub-data (inference, labelled here): the
      // incumbent's lift-off = a 0.12 m hop off the seat with a settle
      // lean back; the incoming Patron's seat-claim = a 0.10 m settle
      // into the chair. Both ride the same parabola, peaking dead centre
      // of the window, exact 0 at both ends.
      const env = envelope((elapsed + 0.5) / PATRON_HANDOFF_WINDOW_TICKS);
      const liftOff: FigureOffset = { legsY: 0.12 * env, torsoY: 0.12 * env, torsoLean: -0.12 * env, headY: 0.12 * env };
      const seatClaim: FigureOffset = { legsY: 0, torsoY: -0.1 * env, torsoLean: 0.05 * env, headY: -0.1 * env };
      return { liftOff, seatClaim };
    },
    waitSway(tick) {
      // Stateless (no slot read): a 120-tick weight-shift cycle. p walks
      // [0,1) on tick mod 120 and a triangle keeps it arithmetic — the
      // lean sways +/- 0.02 m, the torso rides a 0.01 m breathing bob.
      const p = (tick % 120) / 120;
      const tri = p < 0.5 ? p * 4 - 1 : 3 - p * 4; // triangle wave over [-1,1]
      const bob = envelope(p);
      return { legsY: 0, torsoY: 0.01 * bob, torsoLean: 0.02 * tri, headY: 0.01 * bob };
    },
    state() {
      return {
        reaction: viewSlot?.kind ?? null,
        startTick: viewSlot?.startTick ?? -1,
        elapsedTicks: viewSlot?.elapsed ?? 0,
      };
    },
  };
}
