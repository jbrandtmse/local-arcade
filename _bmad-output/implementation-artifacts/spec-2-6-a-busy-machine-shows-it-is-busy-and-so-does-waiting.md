---
title: 'Story 2.6: A busy machine shows it is busy — and so does waiting'
type: 'feature'
created: '2026-11-28'
status: 'done'
baseline_revision: '1b9791c14b939514de45addb2c6b791567b4e4bc'
baseline_commit: '1b9791c14b939514de45addb2c6b791567b4e4bc'
review_loop_iteration: 0
followup_review_recommended: true
context:
  - '_bmad-output/planning-artifacts/architecture/architecture-local-arcade-2026-11-19/ARCHITECTURE-SPINE.md'
  - '_bmad-output/implementation-artifacts/epic-2-context.md'
warnings: ['oversized']
deferred:
  - summary: >-
      The forever-loop cue confirms at an arbitrary loop phase: the 0.75 s gain window over the
      0.9 s one-pair buffer can clip or delay the blip pair by up to ~0.7 s for claims landing
      past the pair.
    evidence: |-
      manager.ts starts the cue source once at build (AD-27 forever-loop law), so the gain opens
      at whatever buffer phase the loop has reached. At most one pair can sound per claim
      (window shorter than loop — now the comment/test law as stated), but its completeness and
      lateness follow loop phase. Settles with Story 3.7's authored audio pass, where the numbers
      are already marked provisional.
    location: >- # core/audio/manager.ts — WAIT_CLAIM_CUE / WAIT_CUE_WINDOW_TICKS
      core/audio/manager.ts
    severity: medium
---

<intent-contract>

## Intent

**Problem:** The owner's round-2 walk found a busy cabinet unreachable and the queue invisible: `busyFor` is occupancy-independent so E at B0 never opens the sit branch, a second E silently joins and a third silently un-queues (`toggleWait` is a toggle), and the always-painted reserved `NEXT` panel breaks the fiction (ledger DW-67, DW-68; replan a1761af).

**Approach:** Make the E busy branch occupancy-aware — sit whenever nothing is playing, claim only while a Patron is mid-play. Retire the toggle for a sticky `claimWait` whose join/re-affirm emits a plain-data cue the Audio Manager renders as an authored era cue at the coin slot, released only by handover, existing voids, or an out-of-reach dwell. Content-gate the NEXT paint on the score-row empty-zone precedent, with occupancy/queue transitions as paint steps.

## Boundaries & Constraints

**Always:** Busy is a texture, never a lock. A held claim is sticky — a repeat press re-affirms, never silently drops. A claim releases only on handover, the existing 1.7 fault void, the stand law, or leaving TARGET_REACH for an authored dwell (walking out of the room is not a void — such a claim releases through the dwell). Confirmation is diegetic only: coin-slot audio cue + the Cabinet's NEXT row; never a UI beep, floating text, or pose (UX-DR25). Occupancy and queue stay scheduler-owned kernel state, tick-derived and deterministic (AD-3, AD-23). One Core Audio Manager owns the cue graph (AD-7). AD-28 untouched — its 0.18m floor governs when-painted geometry, not whether the row paints. Authored `screenZones.next` placement data and the `scheduler.state()` view shape stay byte-unchanged.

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
| Fault / room-exit | claim held | Fault: queue voided (existing 1.7 laws). Room-exit: no void exists — the claim persists, released through the out-of-reach dwell | — |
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
- DW-67: E at a busy Cabinet whose occupancy is not `patron-autoplay` sits; while mid-play, repeat E never silently drops a held claim; release only on handover, the 1.7 fault void, the stand law, or out-of-reach dwell; join and re-affirm emit kernel-footing plain-data cues the Audio Manager renders at the coin slot (AD-6/AD-25/AD-7), never a UI beep; present-beats-queue-head pinned falsifiably; queue state feeds presenter (no pose change — survives byte-identical), Audio Manager, and the Core-painted face
- DW-68: NEXT paints only while announcing (Patron mid-play or claim held); both `drawScreen` and `compositeScreen` paths gate; occupancy/queue transitions are paint steps; a Faulted Machine's and the boot face paint no NEXT; `scheduler.test.ts:596` busy-composite pins and `main-glue.test.ts:186/191` stay green; AD-28 floor and collision law untouched
- Test laws narrowed, never deleted; suite stays hermetic (real scheduler/placements, fake graph injected)

### Review Findings (code-review pass, 2026-11-29)

Layers run: blind-hunter (6 rows), edge-case-hunter (2), verification-gap (5; first launch died on an API timeout mid-run — re-launched fresh, completed), acceptance-auditor (3) — 16 raw rows → 7 root-cause entries: 0 high, 1 medium, 6 low. No functional defect found in the story code: every layer concurs the shipped release set (handover / 1.7 fault void / stand law / out-of-reach dwell), the sticky claim, the cue subgraph, and the content-gated NEXT are implemented exactly as the lead's dev_complete amendment states the law. Rule 6 (AD-3/6/7/23/24/25/27/28): all verified in-rule. Rule 2: clean — `claimWait` extends `toggleWait` (rename), the cue reuses `renderAttractLoop`, `coinDoorPoseFor` is extract-and-delegate. Rule 19 hermeticity: clean — the `Shared surfaces:` old-shape assertions were all narrowed in-diff, new legs run either-order.

- [x] `[medium]` `[patched + routed → DW-70]` The room-exit over-claim survives where the lead's dev_complete amendment could not reach: this spec's DW-67 AC named release "on handover, room-exit/fault voids, or out-of-reach dwell" — a room-exit void that has never existed in the codebase. Patched in-pass (AC line corrected to "the 1.7 fault void, the stand law" — the lead's dispatch ordered exactly this check and correction; the I/O matrix row and the scheduler comments already carried the corrected law). The residue in `epics.md:517` and `epic-2-context.md:28` (the cache generated from it) is planning-artifact ground — ledgered routed/burndown: the lead amends `epics.md` through the planning flow and regenerates `epic-2-context.md` before 2.7 plans. fix-risk low on the words; ownership, not size, is why it is not mine.
- [x] `[low]` `[patched]` Rule 19 falsifiability: five pins had executed tests but no `mutation:` line in `## Verification` — the seat.ts busy branch (DW-67's owner-blocker law), the `|| announceChanged` repaint widening, the drain-before-`audio.tick()` ordering, and the lead's two dev_complete mutations (compose-gate removal, `waitCue` gain mute) whose red runs lived only in the cycle log. All five mutations applied / observed red / reverted byte-identical this pass; lines written under `## Verification` (code-review block). No pin was missing a test — every one already reddened; the record was the gap.
- [x] `[low]` `[patched]` The QA walk-out leg's plain-data pin round-tripped `JSON.parse(JSON.stringify(cue))` through loose `assert.deepEqual` — a class instance of the same shape would pass it. Added the prototype-identity assert (`Object.getPrototypeOf(cue) === Object.prototype`) beside it; scheduler suite re-green. Two-way door (3 lines, in-footprint, the AD-6/AC1 "plain-data" law is explicit), mechanical → patched now.
- [ ] `[low]` `[wontfix-accepted → DW-71]` `manager.test.ts` `cueRig` stubs `instance: { autoplay() {}, attract() {} }` — 2 of the 9 `GameInstance` members, and `tsconfig.json` excludes `core/**/*.test.ts` so `npm run typecheck` never sees the shortfall; sibling rigs (`scheduler.test.ts:67/709/743`) use `createGameInstance`. Pre-existing rig the 2.6 legs rode; not a two-way door at this stage (rewriting the rig touches 9 legs' census counters). Reopen if: a manager-tier leg ever exercises a scheduler law that reads a `GameInstance` member beyond `autoplay`/`attract` — the rig then TypeErrors at runtime.
- [ ] `[low]` `[decision-pending → DW-72, note=human]` `_bmad-output/planning-artifacts/sprint-status.yaml` (untracked, generated 11-22-2026 20:30) is a pre-replan tracker: its `2-6` key is `2-6-the-m1-walk-sm-1-in-both-variants-honestly-measured` and every epic-1 story sits `backlog`. A Tier-3 scan or key-discovery pointed at `planning-artifacts/` would resolve 2.6 to the walk story. Not this story's file and the lead ordered cr never to touch it — a human removes or relocates it.
- [ ] `[low]` `[recorded, fix-rejected-on-ground]` The Auto Run Result section is stale as a reading aid (dated record, left intact per provenance — corrections live here, not by rewriting it): "14 findings (5 medium, 6 low, 3 false)" miscounts its own log (tags total 4 medium / 6 low / 3 false + 1 note); "Eleven mutations" undercounts the thirteen lines now recorded; the named risk "no test pins walk-out behaviour" and "the row wording awaits a lead amendment" were both closed inside this same diff (the QA walk-out leg; the AC-line patch above plus the earlier matrix-row/comment corrections).
- [ ] `[low]` `[recorded, fix-rejected-on-ground]` The Review Triage Log's evidence citations drift: queue writes cited at :263/:295/:306/:322/:332 are two lines below the shipped :265/:297/:308/:324/:334, and its `[false]` rejection asserts "row 10's Faulted-face no-NEXT pins are separate and green" — no such row-level pins exist. The Faulted-face no-NEXT law is real but compositional: the 1.7 fault-void leg (`scheduler-breaks.test.ts`) keeps a faulted cabinet out of the announce set, the gate-false painter legs (`cabinets.test.ts`) render nothing for an empty zone, and the compose text-pins (`main-glue.test.ts:681/682`) hold the gate — re-falsified this pass by the compose-gate mutation. The verdict itself stands; the cited evidence does not.

Rule 3 adjudication (recorded, not a finding): the browser/AT tier for the cue's audibility and the NEXT row's rendered legibility has no executed leg here — by spec design, not a gap: the spec's Never clause names "no assistive-tech/browser-tier leg (3.7)", the epic's proof is the human walk (2.7), the lead's cycle log routes browser-side visual to step-9 smoke, and identical routes already sit at DW-56/59/63. The Node-tier legs run the real scheduler + real Manager against a fake graph — the falsifiable tier this epic declares.

## Spec Change Log

## Review Triage Log

### 2026-11-29 — Review pass
- verdicts: 14 findings — high 0, medium 5, low 6, false 3, maybe-false 0
- findings:
  - `[medium]` `[patch]` Room-exit queue void named by the new scheduler comments does not exist — verified: every queue write lives in scheduler.ts (handover :263, fault :295, dwell release :306, promotion :322, stand :332); no code path voids on walking out. Fix applied in-code: both comments (WAIT_LEAVE_DWELL_TICKS doc, claimWait doc) now state the real release set (handover, 1.7 fault void, stand law, out-of-reach dwell; walk-out releases through the dwell). The I/O matrix row's "room-exit" half stays as written — correcting it is an edit to this build's spec (rejected on that ground); residual risk recorded under Auto Run Result.
  - `[medium]` `[defer]` Forever-loop cue confirms at arbitrary loop phase — window/loop arithmetic allows a clipped or ~0.7 s-late pair. Same root as the edge-layer finding; fix is the authored cue pass (3.7), numbers already provisional. Action taken in-pass: the manager.ts comment and the 19845-literal test text now state the achieved law honestly (at most ONE pair per claim; phase decides completeness).
  - `[false]` `[reject]` Cue subgraph bypasses the proximity-ladder/occlusion/budget/focus mix layers — verified unreachable as a harm: a claim exists only for a Visitor who pressed E inside TARGET_REACH, the dwell release needs 30 s of continuous absence, and the 0.75 s envelope never outlives that proximity; confirmation at full coin-slot gain to the claimant is the diegetic law (UX-DR25), and the mix layers own attract ambience.
  - `[low]` `[patch]` WAIT_CUE_GAIN / WAIT_CUE_WINDOW_TICKS lack constant-IS-the-value literal pins — added (0.5, 45) beside the 19845 sample literal in the shared-buffer test.
  - `[low]` `[patch]` seat.ts module header line 20 is a run-on splice of the 1.6 drainer sentence — re-wrapped.
  - `[low]` `[patch]` waitCue's documented no-op (volume with no chain) has no leg — added an unchained-volume assertion to the 2.6 integration test; guard-drop mutation demonstrated red (see Verification 2026-11-29 block).
  - `[low]` `[reject]` main.ts and manager.ts each build a whole scheduler.state() view per tick — not met in everyday use (one busy cabinet at M0; cost unmeasured) and the fix adds a shared-view mechanism, more than a direct correction.
  - `[low]` `[patch]` scene.test.ts anchors boot screen texts with `split(" ")[0]` while scene-qa.test.ts uses `split(/\s+/)` — aligned to `/\s+/`.
  - `[false]` `[reject]` (edge layer) Re-affirm past the pair's buffer position clips/delays the blip — same finding as the deferred cue-phase entry above; same route.
  - `[medium]` `[patch]` Dwell-release counter-reset leg is unfalsifiable: the release-leg's presence-re-arm assert is green even without the reset (join-branch zero masks it) — added the UNBROKEN-absence leg (near-threshold absence, one present dispatch at the would-be release tick, a full second span); removing the else-reset reddens it (demonstrated, reverted, line written).
  - `[medium]` `[patch]` Same root as the row above: the vacuous-green reading of the re-arm assert — closed by the same leg and its demonstrated mutation.
  - `[low]` `[patch]` Rule 19: cue integration, boot no-NEXT, composite gate, and pose byte-identical pins carried no executed mutation lines — six mutations applied/observed red/reverted byte-identical 2026-11-29 (broadcast cue, guard drop, ungated boot compose, open composite gate, claim-branch pose nudge, reset-leg removal); lines written under ## Verification.
  - `[false]` `[reject]` I/O matrix "faulted-released" contradicts the 1.7 faulted-E law — "faulted-released" reads as the post-release state (fault cleared → occupancy attract → sit branch opens; seat.ts:222 gates *faulted* presses to the coin door before the busy branch, exactly as the byte-preserved 1.7 law requires); row 10's Faulted-face no-NEXT pins are separate and green.
  - (note) intent-alignment layer: descriptive audit, 0 findings — its named divergences are the spec's declared DW-44 glue-tier pins (announce/drain at source-text), the declared 3.7 cue-content deferral, and Design Notes in-stage decisions (identical join/reaffirm cue; provisional dwell number; reaffirm does not re-arm the dwell clock).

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

**Mutations executed 2026-11-28 (each applied, observed red, reverted byte-identical; targeted suite re-green after each):**
- mutation: claimWait's reaffirm branch replaced by a queue drop (toggle) → scheduler.test.ts STICKY leg red (queue 0 on the third press, no reaffirm cue); revert green.
- mutation: drawScreen's `zones.next !== ""` gate forced open → cabinets.test.ts gate-false leg red (an empty-string row lands in the texts list); revert green.
- mutation: the out-of-reach dwell-release block removed → scheduler-breaks.test.ts "2.6 dwell release" leg red (queue stays non-empty past the dwell); revert green.
- mutation: the chair-promotion guard forced false → scheduler.test.ts DW-67 sit/promotion leg red (occupancy stranded `attract`, stand-dwell never re-arms); revert green.
- mutation: break arbitration drops `&& present(st)` (queue head beats presence) → scheduler-breaks.test.ts BOTH presence-gated legs red (absent re-offer consumed by a handover; the 1.7 faulted-void leg flips to a seated takeover); revert green.

**Mutations executed 2026-11-29 (review pass; each applied, observed red, reverted byte-identical; targeted suite re-green after each):**
- mutation: `waitCue()` broadcasts the envelope to every chain (per-Cabinet isolation removed) → manager.test.ts 2.6 integration leg red (the other Cabinet's cue gain actuates on window expiry); revert green.
- mutation: `waitCue()`'s `chain == null` guard removed → manager.test.ts integration leg red (TypeError on the unchained-volume no-op assertion); revert green.
- mutation: scene.ts boot paint restores the raw authored zones (`next: ""` compose removed) → scene.test.ts 2.0 shell-build pin red (the boot canvas letters a NEXT row again); revert green.
- mutation: compositeScreen's `zones.next !== ""` gate forced open → cabinets.test.ts gate-false composite leg red (a NEXT row lands on the gated composite face); revert green.
- mutation: the mid-play claim branch nudges the pose (a +0.1x teleport before `claimWait` in seat.ts) → scheduler.test.ts pose byte-identical assert red ("the wait press leaves the visitor standing"); revert green.
- mutation: the dwell-release counter-reset else-leg removed (presence never re-arms) → scheduler-breaks.test.ts UNBROKEN-absence leg red (the carried count releases on the first absent dispatch after stepping back out); revert green.

**Mutations executed 2026-11-29 (QA pass; each applied, observed red, reverted byte-identical — scheduler.ts blob 6b6237cf before/after; targeted suite re-green after each):**
- mutation: the out-of-reach dwell-RELEASE block removed from scheduler.ts (counter increments, queue never released) → scheduler.test.ts "2.6 QA walk-out end to end" leg red (the walk-out queue never empties — the guard trips, the exact-count and release asserts fail); the scheduler-breaks dwell legs die too (same root the 2026-11-28 line covered — re-observed at the real-rig tier); revert green.
- mutation: `WAIT_LEAVE_DWELL_TICKS` 1800 → 1 → scheduler.test.ts "2.6 QA walk-out" leg red (the mid-walk hold asserts fail — the claim releases on the first absent dispatch, before the street crossing) and the walk-away-within-dwell leg's persist assert red; revert green.

**Files appended by QA (2026-11-29):** `core/patrons/scheduler.test.ts` (QA) — new "2.6 QA walk-out end to end" real-rig leg closing the follow-up-review named risk (walk-out behaviour unpinned): a claimant holds a mid-play claim, walks out for real (back off the machine, east to the door axis, north through the 2.4 non-blocking door plane into the street — stands outside by the shipped exit detector's own pose predicate), the claim survives the crossing (room exit is no void), releases on exactly the WAIT_LEAVE_DWELL_TICKS-th unbroken out-of-reach dispatch counted independently off the same body box, stays released, and the re-entry press re-joins with a fresh join cue. Order-robust (both directions against scheduler-breaks.test.ts green).

**Mutations executed 2026-11-29 (code-review pass; each applied, observed red, reverted with `git checkout -- <file>` and confirmed byte-identical (`git diff --stat HEAD -- <file>` empty), full `npm test` re-green at the pass end):**
- mutation: seat.ts busy branch inverted (`opts.busy.playingFor(volumeId) !== true` → `=== true` — a mid-play press sits, an attract-state press claims) → scheduler.test.ts red (the 1.7 fault-void leg's "the Visitor's claim sits in the queue before the fault" sees queue 0 — the press sat down instead of joining); the busy-branch law the owner was blocked on (AC1's first clause) now has an executed falsifier, not just the DW-67 sit/claim legs. revert green.
- mutation: the repaint gate narrowed back (`if (paintStep !== lastScreenPaintStep || announceChanged)` → drop `|| announceChanged`) → main-glue.test.ts red at "occupancy/queue transitions ARE paint steps: an announce flip repaints inside a steady paint step" (:680). revert green.
- mutation: the wait-cue drain moved AFTER `audio.tick()` in the audio system slot → main-glue.test.ts red at "the drain leg PRECEDES the mix tick — the claim's envelope rides this tick's settled queue" (:530; the :528 presence pin stays green — the ordering pin is what falsifies AD-23's phase law at the shipped entry). revert green.
- mutation: both compose gates forced open (main.ts :1037 and :1079 → raw `next: tableZones.next` / `next: placement.screenZones.next`) → main-glue.test.ts red at the FALLBACK compose pin (:681; the COMPOSITE pin :682 rides the same leg). Re-runs the lead's dev_complete announce-gate mutation (red observed then, recorded here); revert green.
- mutation: `waitCue()`'s envelope target muted (`chain.cueGainNode.gain.setTarget(WAIT_CUE_GAIN)` → `setTarget(0)`) → manager.test.ts red at BOTH 2.6 legs (integration: "the claim lands on ITS Cabinet's cue gain"; the suspended-context leg's envelope never raises). Re-runs the lead's dev_complete cue-gain mutation (red observed then, recorded here); revert green.

**Patched by the code-review pass (2026-11-29):** `core/patrons/scheduler.test.ts` — the walk-out leg's plain-data pin gained the prototype-identity assert (loose `deepEqual` on a JSON round-trip cannot see a class instance); scheduler suite re-green after the patch. Spec AC1's release enumeration corrected to the shipped law ("the 1.7 fault void, the stand law") — the lead's dispatch-ordered completion of the dev_complete amendment (its "row wording awaits a lead amendment" residual is now closed for the AC line too).

## Auto Run Result

Summary: Story 2.6 implemented end to end — the E busy branch is occupancy-aware (sit whenever no Patron plays, chair-promotion law acknowledges the seat), the toggle is retired for a sticky `claimWait` whose join/re-affirm queue plain-data cues the ONE Audio Manager renders at the coin slot (AD-6/AD-7/AD-25/AD-27), a held claim releases only on handover, the 1.7 fault void, the stand law, or 1800-tick out-of-reach dwell, and the NEXT row is content-gated (`next: ""` compose, empty-zone law, both paint paths, announce flips as paint steps; AD-28 geometry untouched). Test laws narrowed per the Code Map, never deleted; 11 executed mutations cover every named law.

Files changed:
- `core/patrons/scheduler.ts` — `claimWait` (sticky) + `playingFor` + `drainWaitCues` + `WAIT_LEAVE_DWELL_TICKS` + `absentTicks` dwell release + chair-promotion law; `state()` view shape frozen
- `core/seat.ts` — `BusyGate` extended (`playingFor`/`claimWait`); busy branch sits when not mid-play, claims stickily when mid-play
- `core/main.ts` — busyGate wiring; audio slot drains cues before the mix tick; per-frame announce map from `scheduler.state()`; `next: ""` compose on both paint paths; repaint widens on announce flips
- `core/audio/manager.ts` — `WAIT_CLAIM_CUE` recipe + per-Cabinet cue subgraph (shared rendered buffer, forever-loop, coin-slot panner) + tick-decaying envelope above the silent gate + `waitCue()`
- `core/room/cabinets.ts` — `coinDoorPoseFor` geometry-only export (byte-preserved pose math)
- `core/room/surfaces.ts` — NEXT glyph gated on `zones.next !== ""` in `drawScreen` and `compositeScreen`; reserved geometry untouched
- `core/room/scene.ts` — boot face composes `next: ""`
- Tests reworked per the Code Map: `scheduler.test.ts`, `scheduler-breaks.test.ts` (dwell release + UNBROKEN-absence legs), `manager.test.ts` (census growth + cue integration + no-chain no-op + drift pins), `cabinets.test.ts` (gate-false legs both paths), `main-glue.test.ts` (moved pins + 2.6 glue pin), `seat.test.ts`/`seat-controls.test.ts`/`containment.test.ts`/`visit-arc.test.ts` (rig literals), `scene.test.ts`/`scene-qa.test.ts` (boot no-NEXT pins)
- This spec: baseline, mutation lines, triage log, deferred item

Review findings breakdown: 14 findings (5 medium, 6 low, 3 false). Patched in-pass (entries): the room-exit comment over-claim (medium — comments now state the real release set), the unfalsifiable dwell-reset half + its vacuous-green (medium — new UNBROKEN-absence leg, mutation demonstrated), the four missing mutation lines (low — six mutations executed), cue-constant drift pins, seat-header re-wrap, no-chain waitCue leg, scene.test tokenization alignment. Deferred to ledger via this frontmatter (1 entry, medium): cue phase-alignment quality, settling with Story 3.7's authored cue. Rejected with reason: cue-bypasses-mix-laws ×2 (unreachable — presence law bounds the claimant; diegetic confirmation law), scheduler double state()-view cost (unmeasured, one cabinet today, fix adds a mechanism), "faulted-released" matrix contradiction (reads as post-release; 1.7 law byte-preserved), and the matrix row's room-exit wording (its fix edits this build's spec). Follow-up review recommendation: TRUE — patched counts: 2 medium, 4 low. Named risk to re-check: no test pins walk-out behaviour (claim survives a room exit within the dwell and releases past it — that law rests on the corrected comments plus the UNBROKEN-absence seam leg); a follow-up pass may want a real-rig walk-out leg.

Verification performed: `npm run typecheck` clean; `npm test` 544/544 (before and after the mutation cycle); `node ci/depcheck.mjs`, `node ci/lint-bans.mjs` silent; `node tools/gen-registry.mjs && git diff --exit-code -- generated/` no drift; `npm run build` succeeded (pre-existing chunk-size warning). Eleven mutations applied/observed-red/reverted byte-identical, all recorded under `## Verification`. Matrix Test Audit: every I/O row covered by an executed leg in the green suite.

Residual risks: the I/O matrix's "Fault / room-exit" row names a room-exit void that does not exist in the codebase (never did) — implemented release set is handover/fault-void/stand/dwell, matching the Approach's release enumeration; the row wording awaits a lead amendment. Cue confirmation can arrive late or half-clipped at the placeholder numbers (deferred, 3.7). `WAIT_LEAVE_DWELL_TICKS = 1800` remains provisional pending playtesting.

Status: done
Blocking condition: none
