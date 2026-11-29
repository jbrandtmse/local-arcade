---
title: 'Story 2.6: A busy machine shows it is busy — and so does waiting'
type: 'feature'
created: '2026-11-28'
status: 'ready-for-dev'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '_bmad-output/planning-artifacts/architecture/architecture-local-arcade-2026-11-19/ARCHITECTURE-SPINE.md'
  - '_bmad-output/implementation-artifacts/epic-2-context.md'
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** The owner's round-2 walk found a busy cabinet unreachable and the queue invisible: `busyFor` is occupancy-independent so E at B0 never opens the sit branch, a second E silently joins and a third silently un-queues (`toggleWait` is a toggle), and the always-painted reserved `NEXT` panel breaks the fiction (ledger DW-67, DW-68; replan a1761af).

**Approach:** Make the E busy branch occupancy-aware — sit whenever nothing is playing, claim only while a Patron is mid-play. Retire the toggle for a sticky `claimWait` whose join/re-affirm emits a plain-data cue the Audio Manager renders as an authored era cue at the coin slot, released only by handover, existing voids, or an out-of-reach dwell. Content-gate the NEXT paint on the score-row empty-zone precedent, with occupancy/queue transitions as paint steps.

## Boundaries & Constraints

**Always:** Busy is a texture, never a lock. A held claim is sticky — a repeat press re-affirms, never silently drops. A claim releases only on handover, the existing room-exit/fault voids, or leaving TARGET_REACH for an authored dwell. Confirmation is diegetic only: coin-slot audio cue + the Cabinet's NEXT row; never a UI beep, floating text, or pose (UX-DR25). Occupancy and queue stay scheduler-owned kernel state, tick-derived and deterministic (AD-3, AD-23). One Core Audio Manager owns the cue graph (AD-7). AD-28 untouched — its 0.18m floor governs when-painted geometry, not whether the row paints. Authored `screenZones.next` placement data and the `scheduler.state()` view shape stay byte-unchanged.

**Never:** No waiting-figure pose or Patron give-up staging (Story 3.9); no richer NEXT announcement content (3.9); no assistive-tech/browser-tier leg (3.7); no WebAudio outside `core/audio/` (lint-bans); no changes to `presenter.ts` figure law; no new painter signatures at the shipped call sites.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| E at busy Cabinet, nothing playing | occupancy `attract`/faulted-released, no figure | Visitor **sits** seat-side; next dispatch promotes occupancy to `visitor-seated` and clears any held claim | — |
| E while Patron mid-play, no claim | occupancy `patron-autoplay` | queue gains one entry; `join` cue queued | — |
| Repeat E with claim held | queue already has the entry | claim STICKS (queue unchanged); `reaffirm` cue queued | — |
| Absent at break, within dwell | claim held, Visitor outside TARGET_REACH | claim persists; autoplay re-offers that break (existing law) | — |
| Out of reach ≥ `WAIT_LEAVE_DWELL_TICKS` | claim held, presence false every dispatch since | queue cleared, counter reset; NEXT gate drops | re-press re-joins with a fresh `join` cue |
| Handover at break with presence | claim held, present | seat take-over; queue cleared (existing) | seat refusal → relaunch autoplay (existing) |
| Fault / room-exit | claim held | queue voided (existing 1.7 laws) | — |
| `claimWait` on untracked volume | not busy-tracked | throw `/untracked/` (message now names claimWait) | throw |
| occupancy/queue transition | e.g. join, release, attract→autoplay | repaint fires as a paint step; NEXT paints only on `patron-autoplay` or queue-nonempty faces | — |
| Boot / Faulted face | tick 0; quarantined Cabinet | fallback face paints no NEXT | — |
| Cue while graph suspended | claim during autoplay-blocked boot | nothing audible; envelope still tick-decays (chain silent law) | — |

</intent-contract>

## Code Map

- `core/patrons/scheduler.ts` — occupancy/queue law; `toggleWait` at :276–281 becomes `claimWait`; dwell release + chair promotion join the dispatch law loops (:240–268)
- `core/seat.ts` — `BusyGate` + `handleInteract` E ladder (busy branch today gates on `busyFor` alone)
- `core/patrons/presenter.ts` — unchanged; the pose-byte-identical-on-join leg proves it
- `core/main.ts` — `busyGate` wiring :431–433; audio system :782; paint gate :846/:977, `repaintScreen` :999, `compositeScreen` :1034
- `core/audio/manager.ts` — per-cabinet chains; `tick()` already reads `scheduler.state()` (:483); cue subgraph joins the chain build
- `core/audio/synth.ts` — `renderAttractLoop`: the deterministic recipe synth, REUSED for the cue
- `core/room/surfaces.ts` — `drawScreen` NEXT paint :422–426 and `compositeScreen` :524–530: skip glyphs on an empty zone
- `core/room/cabinets.ts` — authored `screenZones`, `SCREEN_NEXT_CAP_M`, `coinDoorPose` :325 (coin-slot mount position)
- `core/room/scene.ts` — boot `paintScreen` :582
- Tests (rework face): `scheduler.test.ts` (:285 toggle→sticky, :339 walk-away, :530 throw, :596 composite pins stay green), `scheduler-breaks.test.ts` (:88/:112/:143), rigs in `seat.test.ts:107`, `seat-controls.test.ts:71`, `containment.test.ts:535`, `visit-arc.test.ts:69`, `scheduler.test.ts:70`, `main-glue.test.ts:263`, painter tests `cabinets.test.ts:460/475-484`, node census `manager.test.ts:251-254/313-315`

## Tasks & Acceptance

**Execution:**
- `core/patrons/scheduler.ts` -- rename `toggleWait`→`claimWait` (sticky: held press re-affirms, never drops); accumulate plain-data cues `{volumeId, kind:"join"|"reaffirm"}` with `drainWaitCues()`; per-state internal out-of-reach counter released at `WAIT_LEAVE_DWELL_TICKS`; dispatch law: `seat.seatedAt(volumeId)` && occupancy `attract` → promote to `visitor-seated` + clear queue -- queue stays the only claim list; state() view shape frozen
- `core/seat.ts` -- extend `BusyGate` with `playingFor(volumeId)`; busy branch: `playingFor` false → sit seat-side; true → `claimWait` -- opens the sit branch whenever nothing plays (the owner's blocker)
- `core/main.ts` -- wire `playingFor`/`claimWait` in `busyGate`; per-frame compute announce from `scheduler.state()`; compose `{...screenZones, score, next: announce ? authored : ""}` at BOTH paint paths (:999, :1034); repaint when paintStep OR per-volume announce changes; audio system drains `scheduler.drainWaitCues()` into the manager -- queue state reaches the renderer and the mix
- `core/audio/manager.ts` -- authored `WAIT_CLAIM_CUE` recipe rendered via `renderAttractLoop`; per-cabinet cue subgraph (loop source → gain 0 → panner at `coinDoorPose(volumeId,false).slot` → master), `waitCue()` actuates the gain envelope (forever-loop law: gain carries the state change) -- diegetic coin-slot confirmation, one graph
- `core/room/surfaces.ts` -- skip NEXT glyphs when `zones.next === ""` (score-row precedent); reserved geometry/throw unchanged (AD-28) -- content-gated paint without signature churn
- `core/room/scene.ts` -- boot compose `next: ""` (announce is lawfully false at tick 0) -- boot attract face shows no panel
- all named tests -- narrow per the Code Map: sticky legs replace toggle legs; absence-persist legs gain a dwell-release leg beside the no-re-press honour; `cabinets.test.ts:460` gains gate-false ("MOON","PATROL" only) beside gate-true; steady-text law narrows to announce-constant spans; manager census counts grow per cabinet; new integration leg: real scheduler + fake graph → join/reaffirm move that cabinet's cue gain only, decay to 0 after the window -- I/O matrix rows as executed tests

**Acceptance Criteria:**
- DW-67: E at a busy Cabinet whose occupancy is not `patron-autoplay` sits; while mid-play, repeat E never silently drops a held claim; release only on handover, room-exit/fault voids, or out-of-reach dwell; join and re-affirm emit kernel-footing plain-data cues the Audio Manager renders at the coin slot (AD-6/AD-25/AD-7), never a UI beep; present-beats-queue-head pinned falsifiably; queue state feeds presenter (no pose change — survives byte-identical), Audio Manager, and the Core-painted face
- DW-68: NEXT paints only while announcing (Patron mid-play or claim held); both `drawScreen` and `compositeScreen` paths gate; occupancy/queue transitions are paint steps; a Faulted Machine's and the boot face paint no NEXT; `scheduler.test.ts:596` busy-composite pins and `main-glue.test.ts:186/191` stay green; AD-28 floor and collision law untouched
- Test laws narrowed, never deleted; suite stays hermetic (real scheduler/placements, fake graph injected)

## Spec Change Log

## Review Triage Log

## Design Notes

Governing decisions: AD-3 (fixed 60Hz tick — dwell and cue envelope are tick-derived), AD-6 (plain-data kernel events), AD-7 (one Manager owns the cue graph), AD-23 (phase order: interact routes after scheduler decisions; cues drained in the audio system slot), AD-24/AD-25 (diegetic integrity; fixture→event→Manager confirmation idiom), AD-27 (cue chain rides the per-cabinet awake chain laws, silent-graph law), AD-28 (floor governs when-painted geometry).

Integration: Consumes `scheduler.state()` (existing), `renderAttractLoop`, `coinDoorPose`, `cabinetAABB`/TARGET_REACH presence law, `ScreenZones` authored data, the score-row empty-zone gate precedent (`cabinets.test.ts:92`). Consumed-by: Story 2.7's queue-ritual walk; 3.9's waiting-Patron staging and NEXT announcement content (both ride the announce gate + queue view); 3.7's browser tier.

Extend, don't copy: `claimWait` replaces and extends `toggleWait` (rename, not fork); the cue reuses `renderAttractLoop`; the gate reuses the composed-zones mechanism (Story 1.8 already composes `{...screenZones, score}` per paint); chair promotion reuses the existing `visitor-seated` stand/dwell laws.

Decided in-stage: (1) gate is data-shaped — compose `next: ""`, no painter signature change, so `main-glue.test.ts:186/191` cap pins and `scheduler.test.ts:596` stay untouched; (2) boot face composes `next: ""` (announce is deterministically false at tick 0); (3) `WAIT_LEAVE_DWELL_TICKS = 1800` provisional, M2-config tier like DW-60 (inference — the authored-dwell question belongs to playtesting); (4) cues reach the Manager via `drainWaitCues()` + main.ts glue — the loop has no public Core emit, and AD-6's "same footing" is the data's plain-data determinism, not a bus; (5) join and reaffirm render one identical cue; kind rides the record for 3.9 consumers; (6) `visitor-seated` does NOT announce (AC enumerates autoplay or held claim); (7) NEW chair-observation law: direct-sit at an attract-state busy Cabinet would strand the gameEnded flip (seat suppresses it while busy; scheduler chair law only fires for `visitor-seated`) and skip stand-dwell — promotion fixes both edges; (8) the walk-away leg `scheduler.test.ts:339` is a law-forced rework face beyond the AC's named pins: its absent spans exceed any sane dwell, so re-walk back inside the dwell for persist+honour and assert release in a dedicated new leg.

Declined: none — both ledger entries (DW-67, DW-68) addressed above.

## Verification

**Commands:**
- `npm run typecheck` -- expected: clean (BusyGate shape propagates through all rigs)
- `npm test` -- expected: all green including new sticky/gate/dwell/cue legs
- `node ci/depcheck.mjs` -- expected: import direction unchanged (audio never imported by scheduler)
- `node ci/lint-bans.mjs` -- expected: no WebAudio outside `core/audio/`
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/` -- expected: no drift
- `npm run build` -- once per story

**Shared surfaces:** `BusyGate` object literals in 5 test rigs + `main-glue.test.ts:263` pin substring (moves to claimWait/playingFor — narrowed, not deleted); `manager.test.ts` node census counts (+source/+gain/+panner per cabinet); `cabinets.test.ts` painter texts; `scheduler.state()` whole-view deepEqual pins (view shape frozen — counters stay internal).

**Hermeticity:** new legs run the real scheduler with the fake `AudioGraph`; either-order run clean (no module state). **Mutation candidates:** claimWait reverts to toggle → sticky leg red; announce gate removed → gate-false leg shows NEXT; dwell release removed → release leg's queue stays non-empty; chair promotion removed → occupancy stranded `attract`, stand-dwell leg red; arbitration order swap → presence-beats-queue legs red.

## Auto Run Result

Status: ready-for-dev
Blocking condition: none
