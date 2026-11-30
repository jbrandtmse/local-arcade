# Sprint Change Proposal — Busy-cabinet legibility and the wait law (DW-67 + DW-68)

- **Date:** 2026-11-28 (run 20261121T0537Z-1-7; branch `ARC-1-epic2`; ground head `a7ac518`)
- **Trigger:** Owner round-2 walk 2026-11-28 — two owner-filed ledger rows, `DW-67` (busy-cabinet occupancy and the wait queue invisible; silent un-wait trap) and `DW-68` (always-painted NEXT panel is non-diegetic). Handoff brief: `implementation-artifacts/correct-course-brief-2026-11-28.md`.
- **Change scope:** **Moderate** — Direct Adjustment: one new Epic-2 story seated before the M1 walk, the walk renumbered 2.6 → 2.7, two continuation bullets into Epic 3 (3.7, 3.9), two artifact work orders (bmad-ux, bmad-architecture). No PRD edit, no MVP change, no epic boundary moved.
- **Review mode:** Batch (owner-selected).
- **Status:** **APPROVED by the owner 2026-11-28** — P1–P6 applied to `epics.md` and committed on `ARC-1-epic2` by this run; P7–P10 remain lead/script/other-skill actions (P7's ledger trailers append only after P10 rekeys the tracker — the new `owner=` key must exist in `development_status:` first).

---

## 1. Issue Summary

**DW-67 — the busy cabinet is a trap, not a texture.** Owner verbatim: *"E does not allow me to play Moon Patrol because a player is already parked there that never leaves."* At the single placement (B0, `busy: true`), the shipped E-law ladder is: E#1 coin door, E#2 queue join, E#3 **silent un-queue** (`toggleWait` is a toggle) — and no occupied/queued affordance exists anywhere (`core/seat.ts:209-237`, `core/patrons/scheduler.ts:276-281`, `core/patrons/presenter.ts` has no queue concept; the only queue visibility is `window.arcadeDebug`).

Forensics (shipped source, head a7ac518) add two facts the ledger row only implied:

1. **`busyFor` is occupancy-independent** (`scheduler.ts:272-274`): at B0 the sit branch (`seat.ts:236`) is *never* reachable — even while the machine sits in its attract dwell with **no Patron at it**, E joins the queue instead of sitting. Sitting at B0 happens only via scheduler break-time handover. The owner's "never leaves" verbatim has a mechanical second half: sometimes nobody is there and E still won't seat.
2. Break arbitration already honors the present claimant with **no re-press** (`scheduler.ts:217-233`; pinned at `scheduler.test.ts:339`) — the arbitration law is right; the *claim's visibility and stickiness* are what broke. Join/un-join feedback is absent by construction and is itself pinned (pose byte-identical legs, `scheduler.test.ts:299-313`).

**DW-68 — the NEXT panel announces nothing, always.** Owner verbatim: *"it takes away from the immersion experience because there is no such panel on real arcade machines."* The NEXT row is painted **unconditionally** on both screen paths — attract `drawScreen` (`surfaces.ts:422-426`) and busy `compositeScreen` (`surfaces.ts:524-530`) — while the score zone right beside it is content-gated (`surfaces.ts:410`, precedent pinned at `cabinets.test.ts:92`). The always-paint also exceeds its own story law: Story 1.6's AC says "**When busy**, NEXT renders on the screen at the authored minimum" — the gate the AC states was never built.

**Discovery context:** both rows were filed `by=owner` at the 2.5-boundary harvest (cycle-log 2026-11-28T22:40Z), deliberately parked `owner=burndown` until this replan gives them story keys. The epic cycle is PAUSED at the 2.5 → next-story boundary; the M1 walk (tracker `2-6-the-m1-walk-…`) has **no spec and owns zero ledger entries** (`ledger.sh slice` empty — verified), which is what makes resequencing cheap right now.

## 2. Impact Analysis

### Checklist results (checklist.md, batch)

| Item | Status | Finding |
|---|---|---|
| 1.1 Trigger | [x] | Owner round-2 walk after Story 2.5; harvested at 2.5's `dev_complete` as DW-67/DW-68 (`by=owner`, parked burndown). |
| 1.2 Issue type | [x] | Two kinds: **stakeholder requirement** (occupancy affordance, era-true NEXT law) and **misunderstood original requirement** (FR-4's "busy is a texture, never a lock" was implemented as an invisible toggle; 1.6's "when busy" became always-paint). |
| 1.3 Evidence | [x] | Owner verbatims; source anchors above; zero positive-feedback tests exist anywhere (grep-verified). |
| 2.1 Current epic | [x] | Epic 2 can still complete as planned — the M1 walk gate is the release boundary, and the walk should test the *fixed* room. |
| 2.2 Epic-level change | [!] | One story inserted into Epic 2 (numbered 2.6); the walk renumbered to 2.7. No epic added/removed. → P1, P2, P10 |
| 2.3 Future epics | [!] | Epic 3 gains two continuation bullets (3.7 browser-tier aria leg; 3.9 queue-announcement content). → P5, P6 |
| 2.4 Invalidated epics | [x] | None. |
| 2.5 Order/priority | [!] | The fix must land **before** the M1 walk — that is the point of the pause. Renumbering is the honest signal (tracker order drives the cycle). |
| 3.1 PRD | [x] no edit | FR-4 already says the attract screen shows NEXT *at a busy machine* and promises wait/takeover/walk-away; the sticky-claim law is a mechanism choice, not a new promise. MVP unchanged. |
| 3.2 Architecture | [!] | AD-23 is exactly this subject ("Occupancy + queue state live in the kernel scheduler… the visitor may wait…") — the sticky-claim + release law has spine weight (3.9's multi-Patron queue will build on it) → work order P9. AD-28's 0.18 m NEXT floor is untouched (it governs *when painted*). AD-6/AD-7 carry the confirmation cue (kernel event → Audio Manager) — no new machinery. |
| 3.3 UX | [!] | UX-DR6 wording (epics.md — this skill) → P3; DESIGN.md Cabinet-screen row + EXPERIENCE.md Busy/queue/NEXT row + a State-patterns row → work order P8. UX-DR25 binds the confirmation cue: diegetic authored sound, never a UI beep. |
| 3.4 Other artifacts | [!] | Test rework face enumerated (below); epic-2-context pre-warm must re-run after the amendment (lead's resume already scripts planning-freshness). |
| 4.1 Direct adjustment | [x] viable | Effort **medium**, risk **medium** — see §3. |
| 4.2 Rollback | [ ] not viable | Nothing to revert: always-paint is an over-paint of 1.6's own AC; the forward gate is smaller than a rollback of the screen family. |
| 4.3 MVP review | [ ] not needed | No scope reduction considered — the walk gate is what protects M1, and walking a room with these traps would honestly fail it. |
| 4.4 Selection | [x] | **Option 1 — Direct Adjustment**, one story + two routed continuations. |
| 5.x / 6.x | [!] | Proposal below; owner approval gates everything (6.3); tracker keys move only via the lead's scripts (6.4 → P10). |

### Rework face (test laws narrowed, never deleted)

- `core/patrons/scheduler.test.ts:299-313` — join/un-join toggle legs → sticky-claim legs (a repeat claim-press never clears; release comes from handover / walk-dwell / void).
- `core/patrons/scheduler-breaks.test.ts:106-122` — "the wait persists across the break" survives (presence law unchanged); an added dwell leg pins release beyond TARGET_REACH absence.
- `core/room/cabinets.test.ts:460` — attract-face texts `["MOON","PATROL","NEXT"]` splits into gate-false (`["MOON","PATROL"]`) and gate-true legs; :483-484 steady-text narrows to "constant across paint steps *while state is constant*".
- `core/patrons/scheduler.test.ts:596-603` (busy composite NEXT pins) — stay green: the gate is TRUE while a Patron plays.
- `core/main-glue.test.ts:186/191` (source-text NEXT-cap pins at both shipped call sites) — stay green if the cap argument keeps flowing; the gate lives in the painter/composition, not the call sites.
- `core/room/cabinets.test.ts:91` (authored `screenZones` record) — untouched: the authored string `next: "NEXT"` stays; the gate is a paint law, not a data deletion (score precedent: data honestly empty, painter honestly silent).
- `core/main-boot-qa.test.ts:548-552` (walk-out releases the lock silently) — survives; the new in-room dwell release joins the same "queue-position cost" law.
- New falsifiable pins: occupancy-aware sit-open during attract dwell; diegetic confirmation event emitted on join/affirm; NEXT absent on an idle attract face; NEXT present on busy face and while a claim is held.

## 3. Recommended Approach

**Option 1 — Direct Adjustment.** Insert **Story 2.6 "A busy machine shows it is busy — and so does waiting"** between 2.5 and the walk; renumber the walk to **Story 2.7** (title unchanged). Seat DW-67 wholly in 2.6 (its AT/browser-tier leg routed to 3.7), and seat DW-68's content-gate + rework face in 2.6, with the announcement-content half continued on 3.9.

- **Why one story, not two:** DW-67's affordance and DW-68's gate are the same design surface — the queue/occupancy state feeding the screen face and the Audio Manager. Splitting would churn `surfaces.ts`/`scheduler.ts` twice.
- **Why before the walk:** the walk's SM-1 script ends at "locate and sit down at a playing machine"; with today's traps the walk would fail on mechanics the owner already rejected at the walk. The pause exists for this ordering.
- **Why renumber (2.6→2.7) instead of appending 2.7:** the tracker's key order drives the unattended cycle; a number that sorts first is a machine-visible statement that the fix precedes the gate. The old key is free (no spec, no ledger entries — verified).
- **Effort:** medium — `seat.ts` ladder gate, `scheduler.ts` claim-release dwell + queue exposure to presenter/audio/painter, `surfaces.ts`/`main.ts` composition gate, ~7 test-law narrowings, ~5 new pins. **Risk:** medium — the repaint-on-change law must treat occupancy/queue transitions as paint steps; the steady-text and AD-28 collision laws must survive the gate (floor constants untouched). **Timeline:** the M1 walk shifts by one story cycle — deliberate; zero MVP scope change.

## 4. Detailed Change Proposals

### epics.md (applied by this run on approval — correct-course is epics.md's owning skill)

**P1 — new Story 2.6**, inserted after Story 2.5's block, before the walk story:

```markdown
### Story 2.6: A busy machine shows it is busy — and so does waiting

As a Visitor,
I want a busy cabinet to read busy, my wait-claim to be sticky and perceptible, and no E press to ever silently undo what I meant,
So that "busy" stays a texture and never a trap — the owner's round-2 walk found the machine unreachable and the queue invisible.

**Acceptance Criteria:**

- DW-67: occupancy, the wait-claim, and their confirmation become perceivable room facts; the silent toggle is gone (ledger; owner walk 2026-11-28)
  - Occupancy-aware E law: at a busy-tracked Cabinet the queue branch runs only while a Patron is actually mid-play (scheduler occupancy `patron-autoplay`); while the Cabinet sits in its attract dwell with no figure at it, E#2 **sits** — the sit branch opens whenever nothing is playing (today `busyFor` is occupancy-independent and B0 never opens it)
  - Sticky claim: E at the targeted Cabinet never silently drops a held claim — a repeat press re-affirms it; a claim releases only on handover, on the existing room-exit/fault voids, or when the Visitor leaves the Cabinet's TARGET_REACH and stays out an authored dwell (tick-derived constant; provisional value, M2-config tier like DW-60)
  - Diegetic confirmation: join and re-affirm emit a kernel event the Audio Manager renders as an authored era cue at the coin slot — same footing as the tip-jar clink (AD-6, AD-25, AD-7); never a UI beep (UX-DR25); the Cabinet's NEXT row reflects the held claim (see DW-68 gate below); no floating text, no prompts
  - Bounded give-up: at the next break after a held claim, a present Visitor takes over — autoplay never re-launches past a present claimant; the present-beats-queue-head law is pinned falsifiably; richer Patron give-up staging rides 3.9
  - Queue state reaches the renderer: the scheduler's Cabinet view (`queue` already in it) feeds presenter, Audio Manager, and the Core-painted face; the waiting Visitor stays the first-person player — no waiting-figure pose at M1 (3.9 adds waiting Patrons)
  - Test laws narrowed, never deleted: scheduler.test.ts toggle legs become sticky-claim legs; scheduler-breaks.test.ts absence-persist legs gain the dwell release alongside the no-re-press honour; the pose-byte-identical-on-join leg survives — confirmation is sound and screen, never pose
- DW-68: the NEXT row becomes content-gated — it paints only while the Cabinet is announcing: Patron mid-play or a wait-claim held (ledger; owner walk 2026-11-28; the announcement-content half continues at 3.9)
  - Authored `screenZones.next` data stays; the paint gate follows the score-zone precedent — an empty zone renders nothing, not a reserved silent panel (cabinets.test.ts:92 precedent; Story 1.6's own "when busy" law finally holds)
  - Both paths gate: attract `drawScreen` and busy `compositeScreen`; occupancy/queue transitions count as paint steps under the repaint-on-change law
  - Rework face: cabinets.test.ts:460 gains gate-false ("MOON","PATROL" only) and gate-true legs; steady-text narrows to state-constant spans; scheduler.test.ts:596-603 busy-composite pins stay green (gate true while busy); main-glue.test.ts:186/191 stay green — the NEXT cap keeps flowing at both shipped call sites
  - AD-28 untouched: the 0.18 m NEXT floor and the fallback-face collision law are about where/when-painted geometry, not whether the row paints; a Faulted Machine's fallback face paints no NEXT (nothing is announced; the claim-check fixture owns that staging)
```

**P2 — renumber the walk and fix cross-references** (three edits):

1. `### Story 2.6: The M1 walk — SM-1 in both variants, honestly measured` → `### Story 2.7: …` (title unchanged). Append to its AC list:
   ```markdown
   **And** the queue ritual is walked: at a busy Cabinet the Visitor sees it is busy, presses E to claim, perceives the confirmation, and takes over at a break without a re-press — the Story 2.6 affordances are part of the SM-1 walk script in both variants (DW-67 walk seat)
   ```
2. Story 2.5's AC (reference update only, not a rewrite): "earned by Story 2.6's spike" → "earned by the Story 2.7 M1-walk spike".
3. Story 3.7's DW-63 bullet: "(2.6's M1 walk may observe them first)" → "(2.7's M1 walk may observe them first)".

**P3 — UX-DR6 reword** (the content-gate law):

OLD clause: `NEXT signal at its own authored minimum (0.18m cap, independent of the marquee cap), legible from across the room (rung-2 of the pull ladder works without audio)`

NEW clause: `score table and NEXT signal are content-gated — each paints only when it has something to say (the NEXT row only while the Cabinet announces: Patron mid-play or a held wait-claim; an always-painted reserved panel breaks the fiction — owner walk 2026-11-28); NEXT at its own authored minimum (0.18m cap, independent of the marquee cap) when painted, legible from across the room (rung-2 of the pull ladder works without audio)`

**P4 — Epic 2 Implementation-notes sentence** (Epic List → Epic 2): append — `Story 2.6 (DW-67/DW-68) is the owner-walk fix pass: busy-cabinet legibility, the sticky wait-claim, and the content-gated NEXT row land before the walk so SM-1 walks the fixed room.`

**P5 — Story 3.9 bullet:**

```markdown
- DW-68 (continuation): with ≥2 busy Cabinets and visible Patron→Patron handoff, the queue announcement is expressed diegetically — the NEXT row and Patron figures show real queue state (the 2.6 content gate is already law) (ledger; routed by correct-course 2026-11-28)
```

**P6 — Story 3.7 bullet:**

```markdown
- DW-67 (browser tier): the wait-claim's AT-visible semantics (announcement of claim held/released through the canvas) is settled at the L2 browser tier beside DW-63/DW-65 — the in-room diegetic cue ships at 2.6; the assistive-tech announcement leg is what awaits the harness (ledger; routed by correct-course 2026-11-28)
```

### deferred-work.md — trailer lines (lead appends via `ledger.sh append` AFTER P10 rekeys the tracker — `owner=` validates against `development_status:` keys, and the new key does not exist yet)

```
DW-67: - <UTC> status=routed owner=2-6-a-busy-machine-shows-it-is-busy-and-so-does-waiting by=correct-course note=occupancy-aware E + sticky claim + diegetic confirmation seated new Story 2.6; aria/browser-tier leg bullet on 3-7
DW-68: - <UTC> status=routed owner=2-6-a-busy-machine-shows-it-is-busy-and-so-does-waiting by=correct-course note=content gate + pin rework face seated new Story 2.6; announcement-content continuation bullet on 3-9
```

At 2.6's `ledger_adjudicated`, any residual (aria leg / announcement content) re-owns to 3-7 / 3-9 with the restatement in the note — that is the standing adjudication path, not a new rule.

### sprint-status.yaml — no direct edit (P10, lead's scripts only)

The lead's resume already re-derives the next tracker key. The replan's demand:

1. `SPRINT_PLAN generate` path: the walk key moves from `2-6-the-m1-walk-…` to `2-7-the-m1-walk-…` (status `backlog` carried); the new key `2-6-a-busy-machine-shows-it-is-busy-and-so-does-waiting` lands at `backlog` ahead of it. (Old key owns zero ledger entries — verified `slice` empty — so the Rule 5/17(1) retitle re-own is a no-op; still worth a `LEDGER slice` confirmation before and after.)
2. P7 trailer lines append after that.
3. Epic-context pre-warm re-runs (planning artifacts are now newer than `epic-2-context.md`).

### P8 — bmad-ux work order (AGENTS.md bars hand-editing UX artifacts)

1. **EXPERIENCE.md · Component Patterns, "Busy/queue/NEXT" row:** behavioral rules gain — occupancy reads from Patron figure + busy screen content; the wait-claim is sticky (interact never silently drops it; releases at walk-dwell/handover/exit); NEXT paints only while the Cabinet announces.
2. **EXPERIENCE.md · State Patterns, new row:** `Wait-claim held | A busy Cabinet | Authored coin-slot cue on join/re-affirm + NEXT row reflecting the claim; sticky until honored, walked-away, or voided — never silently dropped.`
3. **DESIGN.md · Components, Cabinet screen row:** "the NEXT row paints only while the Cabinet is announcing (busy or a held claim) — never an empty reserved panel"; the 0.18 m floor note (UX-DR6/AD-28) is untouched.
4. Confirm the Voice & Tone row ("NEXT" on a busy cabinet's attract screen) needs no change — it already scopes NEXT to busy.

### P9 — bmad-architecture work order (spine at decision time, Rule 20 light path)

Amend **AD-23's Rule** (id unchanged — this is exactly its subject) with: the wait-claim is **sticky** — an interact verb never silently removes a held claim; repeat interact re-affirms; a claim releases at handover, the existing fault/room-exit voids, or presence loss beyond an authored dwell; the scheduler's Cabinet view exposes queue state to presenter, Audio Manager, and Core-painted screen faces. Plus one line making explicit that AD-28's NEXT floor governs when-painted lettering, not whether the row exists. Then memlog append + `lint_spine.py` green + `updated:` bump, per the light path. If bmad-architecture judges a separate AD-29 cleaner than an AD-23 amendment, that is its call — the law, not the numbering, is what this proposal binds.

## 5. Implementation Handoff

**Scope: Moderate → Product Owner / Developer coordination; the epic-cycle lead then runs Story 2.6 through the normal pipeline.**

| Recipient | Responsibility |
|---|---|
| This run (correct-course) | On approval: apply P1–P6 to `epics.md`, commit to `ARC-1-epic2` (`chore(epic-2): correct_course — …`, per the 0a166fa precedent on this branch), report the new carrier keys to the owner. No ledger writes (owner-key validation requires P10 first), no source writes, no tracker writes. |
| Epic-cycle lead (resume) | P10 tracker rekey via the sprint-planning script → P7 ledger trailers via `ledger.sh append` → planning-freshness + pre-warm re-run → plan-spawn Story 2.6 (its spec must carry the source forensics anchors above and the 2.5-boundary brief's verbatims) → story runs before 2.7's walk. |
| Developer (Story 2.6 spawn) | Implement P1's ACs: `seat.ts` occupancy-aware ladder, `scheduler.ts` sticky claim + dwell release + view exposure, `surfaces.ts`/`main.ts` paint gate, diegetic confirmation event through the Audio Manager; the enumerated narrowings + new falsifiable pins; full local loop green (typecheck, test, depcheck, lint-bans, registry drift, build). |
| bmad-ux | P8 amendments via its Update mode. |
| bmad-architecture | P9 AD-23 amendment via its Update light path. |

**Success criteria:** the owner walks up to B0 and *gets in* — sits during the dwell, or claims visibly during play and takes over at the next break without a re-press; no E press ever silently un-queues; an idle attract face carries no NEXT panel while a busy face keeps it; the enumerated pins are green or narrowed-with-record; and Story 2.7's walk exercises the ritual in both SM-1 variants.

**MVP impact:** none. **Sequencing impact:** the M1 walk shifts by exactly one story — deliberate, so the gate tests the fixed room.
