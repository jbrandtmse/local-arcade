// Story 3.12 in-room replay service (AD-26 Replay-v1, CAP-13): owns the
// kernel-side instance kind "replay" — a Cabinet-local session that re-drives
// one sealed RunRecording on a FRESH re-seeded instance while the incumbent
// is held out of the face. The wrapper's InstanceMode stays 3-member
// (wrapper.ts:152 untouched — `recorder?.open({mode:"replay"})` is a
// typecheck RED, one of AC6's witness tiers); the session never carries a
// recording row of its own (CAP-13 "replays are never captured" — the single
// recorder open site below fires only for the END→attract reopen, and the
// entry seal closes the INCUMBENT's run: the census-declared pair, spec
// Decided 1 choice (b), 8 open / 7 seal).
//
// The laws this file SHARES with core/contract/replayer.ts — one harness,
// never a fork (AD-2): load posture through loadRecording (shape validation
// + BUNDLE_REF freshness — a stale row REFUSES in-room exactly as headless,
// attract untouched, ruling 6); the recorded seed VERBATIM (AD-4); the
// capture-first tick law (every change ≤ s applied before sim-tick s, the
// mode-entry baseline); the clean-end law (the final hash re-presents at or
// after the prefix end — no seal tick is stored, the scan bound is the same
// exported placeholder); fault-marker re-fire through a REPLAY-LOCAL
// supervisor pre-seeded by replayCounterStart (AC2/Decided 5: the room's
// fault consumer, counter, and quarantine NEVER see a replayed fault — the
// containment stall watcher rides this session's local guard, so a poisoned
// feed ends the session and the room stays untouched).
//
// The swap law: loop.addInstance is append-only and core/loop.ts +
// core/containment.ts stay UNCHANGED — the face composites read main's
// instances Map every frame, so this service swaps THAT entry for the fresh
// guarded instance and restores the incumbent at session end. The incumbent
// keeps loop-ticking attract behind the swap, and the mode-handle consumers
// (the seat's and scheduler's tracked entries) never change identity — they
// are gated off for the window instead (the replay-busy terms main injects
// into busyGate, the scheduler dwell gate, and ingest kindOf). Entry is
// visitor-driven only (arcadeDebug.replay seam; the diegetic claim-check
// card is 3.13's AD-25 fixture); the scheduler NEVER initiates (AC7 scan).

import {
  createGameInstance,
  loadRecording,
  replayCounterStart,
  DEFAULT_END_SCAN_TICKS,
  type GameInstance,
  type ReplayRecording,
  type SimFactory,
  type TickInput,
} from "./contract/index.ts";
import { guardInstance, type GameGuard } from "./containment.ts";
import { createSupervisor } from "./supervisor.ts";
import { TICK_DT, type EventRecord } from "./loop.ts";
import type { RunBoundary } from "./recorder.ts";
import type { RecordingRingService } from "./storage.ts";

/** The canonical break vocabulary (CAP-6/AD-23 — the scheduler arbitrates
 * on exactly these; core/patrons/scheduler.ts dispatch is the reference). */
const BREAK_TYPES: readonly string[] = ["gameEnded", "roundBreak"];

export interface ReplayServiceOptions {
  /** The ring read leg (AD-16: the device-store name stays inside
   * core/storage.ts — this service sees a currentRecording(gameId) call). */
  ring: RecordingRingService;
  /** The incumbent seal (entry) + attract reopen (end): structural
   * RunBoundary, the same seam idiom seat/scheduler use. */
  recorder?: RunBoundary;
  /** main's attach-result instances Map — the face's per-frame read side,
   * and therefore the swap seam (see the header's swap law). */
  instances: Map<string, GameInstance>;
  /** The sealed build's registry, injected (AD-1: no sim fabrication). */
  createSimOf: (gameId: string) => SimFactory | undefined;
  /** gameId -> placement volumeId (the takeover routing needs it). */
  volumeOf: (gameId: string) => string | undefined;
  /** Mutual exclusion per Cabinet (AC6): TRUE while a Visitor sits at this
   * Cabinet or a Patron autoplay run is live — entry refuses, the Cabinet
   * is nobody's second driver. */
  occupiedFor: (gameId: string) => boolean;
  /** A held wait-claim at this volume (the scheduler's queue, read back). */
  claimFor: (volumeId: string) => boolean;
  /** seat.takeOver — the EXISTING takeover routing (:441 -> sitDown
   * :382/:385). A takeover at a break releases the replay SESSION
   * (playback position + instance); the play row opens at the seat's own
   * sites, never through this file (Decided 2). */
  takeOver: (volumeId: string) => boolean;
}

export interface ReplaySessionView {
  gameId: string;
  /** The kernel instance kind — a debug/kind-map read, never a wrapper
   * mode (AC6: the InstanceMode union stays 3-member). */
  kind: "replay";
  /** Position on the RECORDING timeline (openTick .. sealed end). */
  tick: number;
  /** The replayed instance's live wrapper hash — advances every step
   * (CAP-7: a replay window reads as LIVE, never a Dead Machine). */
  liveHash: string;
}

export interface ReplayService {
  /** Visitor-driven entry (AC7): ring read leg -> stale/shape refusal ->
   * mutual-exclusion refusal -> incumbent seal -> fresh re-seeded guarded
   * instance -> face swap. TRUE = a session is now driving this Cabinet. */
  enter(gameId: string): boolean;
  /** Replay-busy predicate for the main-side gates (seat busyGate,
   * scheduler dwell gate, ingest kindOf). */
  busyFor(gameId: string): boolean;
  /** Advance every active session by exactly one loop tick (AD-3: sim
   * time only — the session's own position is its clock). */
  step(): void;
  /** Break records the sessions pulled (gameEnded/roundBreak only) —
   * drained ONCE per tick by main and merged into the patrons system's
   * records so break arbitration sees them. Replayed score/game-local
   * events are NEVER surfaced here (CAP-8). */
  drainPending(): EventRecord[];
  state(): { sessions: ReplaySessionView[] };
}

interface Session {
  gameId: string;
  rec: ReplayRecording;
  incumbent: GameInstance;
  input: TickInput;
  guard: GameGuard;
  changes: { tick: number; controls: Record<string, unknown> }[];
  ci: number;
  position: number;
  prefixEnd: number;
  endBound: number;
  faultExpected?: { tick: number; errorId: string };
  fired?: { tick: number; errorId: string };
  pending: EventRecord[];
  liveHash: string;
}

export function createReplayService(opts: ReplayServiceOptions): ReplayService {
  const sessions = new Map<string, Session>();

  function enter(gameId: string): boolean {
    if (sessions.has(gameId)) return false; // one session per Cabinet, always
    const row = opts.ring.currentRecording(gameId);
    if (row == null) return false; // no sealed evidence — nothing to replay
    let rec: ReplayRecording;
    try {
      // The load posture is ONE law at the seam: the ring row rides the same
      // shape validation, and a stale bundleRef REFUSES in-room (ruling 6 —
      // attract untouched; visible messaging is 3.13's fixture).
      rec = loadRecording(JSON.stringify(row));
    } catch {
      return false;
    }
    if (opts.occupiedFor(gameId)) return false; // mutual exclusion (AC6)
    const createSim = opts.createSimOf(gameId);
    if (createSim == null) return false; // the registry is the only sim surface
    const incumbent = opts.instances.get(gameId);
    if (incumbent == null) return false;

    // Entry seals the incumbent's open run FIRST — AD-26 verbatim ("the
    // incumbent instance's recording seals"); this file's census-declared
    // seal site (Decided 1 choice (b): no existing seam can carry it).
    opts.recorder?.seal(gameId);

    // A FRESH instance on the RECORDED seed (AD-4 verbatim — never
    // derivedSeed/kernelSeed re-derivation; a faulted Cabinet stays dark
    // behind quarantine while this fresh face replays its evidence). The
    // seed argument is LIVE for attract rows — the hook trio below re-seeds
    // autoplay/play but attract() re-seeds nothing, so the construction
    // seed IS an attract run's rng (the harness attract-tier legs pin it).
    const instance = createGameInstance(createSim, rec.seed);
    if (rec.mode === "attract") instance.attract();
    else if (rec.mode === "autoplay") instance.autoplay(rec.seed);
    else instance.play(rec.seed);

    const session: Session = {
      gameId,
      rec,
      incumbent,
      input: { controls: {} },
      guard: undefined as unknown as GameGuard, // attached right below (the closures need the session)
      changes: [...rec.inputChanges].sort((a, b) => a.tick - b.tick),
      ci: 0,
      position: rec.openTick,
      prefixEnd: rec.openTick,
      endBound: rec.openTick,
      pending: [],
      liveHash: instance.stateHash(),
    };
    for (const h of rec.stateHashes) if (h.tick > session.prefixEnd) session.prefixEnd = h.tick;
    for (const c of session.changes) if (c.tick > session.prefixEnd) session.prefixEnd = c.tick;
    session.faultExpected = rec.fault ? { tick: rec.fault.tick, errorId: rec.fault.errorId } : undefined;
    // The end bound carries the SAME labelled placeholder law as the headless
    // drive (the recording stores no seal tick); fault rows are bounded at
    // their marker tick.
    session.endBound = session.faultExpected !== undefined
      ? session.faultExpected.tick
      : session.prefixEnd + DEFAULT_END_SCAN_TICKS;

    // Replay-local supervisor (Decided 5): the marker re-fire rides this
    // counter pre-seed so the errorId re-emits BYTE-IDENTICALLY (AC2), and
    // its onFault closes over ONLY this session — the room's fault consumer,
    // counter, and containment quarantine never see a replayed call.
    const supervisor = createSupervisor((fault) => {
      if (session.fired === undefined) session.fired = { tick: fault.tick, errorId: fault.errorId };
    }, replayCounterStart(rec.fault?.errorId));
    // The stall watcher rides the LOCAL guard (tickCount = the recording
    // timeline position, AD-3), so a stalled replayed feed ends the session
    // — never a room fault, never a Dead-Machine read of the Cabinet.
    session.guard = guardInstance(instance, supervisor, gameId, { tickCount: () => session.position });

    sessions.set(gameId, session);
    opts.instances.set(gameId, session.guard.instance); // the face swap
    return true;
  }

  function drive(session: Session): void {
    // Capture-first tick law, one step: changes <= s land before sim-tick s.
    const s = session.position + 1;
    while (session.ci < session.changes.length && session.changes[session.ci]!.tick <= s) {
      session.input.controls = structuredClone(session.changes[session.ci]!.controls);
      session.ci += 1;
    }
    session.guard.instance.tick(TICK_DT, session.input);
    session.position = s;
    session.liveHash = session.guard.instance.stateHash();

    // Break events are pulled HERE — the replay instance is never
    // loop-registered, so the loop's queue never sees a replayed event
    // (CAP-8 by structure). A break plus a held claim ends the session as a
    // takeover (AC7); other break records join the main-side merge for
    // arbitration and the presentation sink.
    for (const event of session.guard.instance.events()) {
      if (!BREAK_TYPES.includes(event.type)) continue;
      const volumeId = opts.volumeOf(session.gameId);
      if (volumeId != null && opts.claimFor(volumeId)) {
        endSession(session, true);
        return;
      }
      session.pending.push({ gameId: session.gameId, tick: s, event });
    }

    if (session.guard.faulted()) {
      // Marker re-fire (the deterministic same-build re-fire AC2) or the
      // local stall fault — either way the session ends; the room's ledger
      // is untouched by construction.
      endSession(session, false);
      return;
    }
    if (session.faultExpected === undefined) {
      // Clean / truncated end law: the sealed end is the first state at or
      // after the recorded prefix end that re-presents finalStateHash.
      if (s >= session.prefixEnd && session.liveHash === session.rec.finalStateHash) {
        endSession(session, false);
      } else if (s >= session.endBound) {
        endSession(session, false); // never re-presented (corrupt row) — degrade home
      }
    } else if (s >= session.endBound) {
      endSession(session, false); // the marker never re-fired — end at its tick
    }
  }

  function endSession(session: Session, takeoverAtBreak: boolean): void {
    opts.instances.set(session.gameId, session.incumbent); // swap back: the face reads the incumbent again
    const volumeId = opts.volumeOf(session.gameId);
    if (takeoverAtBreak && volumeId != null && opts.takeOver(volumeId)) {
      // Takeover at a canonical break (AC7/Decided 2): the replay SESSION
      // seals = playback position + instance released. NO recorder.seal
      // ever touches a replay stretch (there is no row); the play row opens
      // at the seat's existing sitDown sites through takeOver.
      sessions.delete(session.gameId);
      return;
    }
    // CAP-13 lifecycle: the Cabinet returns to attract. The census-declared
    // reopen site passes mode "attract" ONLY — and the recorder's
    // faultClosed guard refuses the reopen for a faulted game, so a dark
    // Cabinet stays dark (Decided 5) while the replay stays watchable
    // evidence on its own fresh instance.
    session.incumbent.attract();
    opts.recorder?.open({ gameId: session.gameId, mode: "attract", instance: session.incumbent });
    sessions.delete(session.gameId);
  }

  return {
    enter,
    busyFor: (gameId) => sessions.has(gameId),
    step: () => {
      for (const session of [...sessions.values()]) drive(session);
    },
    drainPending: () => {
      const out: EventRecord[] = [];
      for (const session of sessions.values()) {
        if (session.pending.length > 0) {
          out.push(...session.pending);
          session.pending.length = 0;
        }
      }
      return out;
    },
    state: () => ({
      sessions: [...sessions.values()].map((session) => ({
        gameId: session.gameId,
        kind: "replay" as const,
        tick: session.position,
        liveHash: session.liveHash,
      })),
    }),
  };
}
