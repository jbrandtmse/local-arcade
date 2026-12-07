# Sprint Change Proposal — 2026-12-06 — Split Story 3.9 into the pipeline half and the room half

- **Requested by:** owner (attended session, lock `attended-20261206T1814Z`), ruling recorded in-session before this proposal was drafted
- **Triggering story:** Story 3.9 — *Game #2 end-to-end — the pipeline proves itself (SM-2) — and the room gains voices*
- **Change scope:** Moderate — story decomposition inside a running epic; no epic change, no PRD change, no spine change
- **Mode:** Batch (the owner ruled the split and its shape; the epics.md text below is what is being approved)

## 1. Issue summary

Story 3.9's plan stage produced a complete spec — `_bmad-output/implementation-artifacts/spec-3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2-and-the-ro.md` (`status: ready-for-dev`) — and that spec reported two standard warnings: **`oversized`** and **`multiple-goals`**.

The evidence is the plan's own task list: **18 ordered execution units spanning two unrelated deliverable families.**

- Units 1–9 are the **Game Factory and admission** half: author `.claude/skills/pipeline-init/` (the fifth thin skill, DW-135), invoke it for Galaga, author `games/galaga/` (sim + presentation + assets + manifest), add a `--candidate` tier to the three generators, insert generator legs into `tools/ledger-append.mjs` before the append (DW-93, owner ruling U-23 answer_ref `2026-12-06T21:32:37Z#57`), plant the `ci/l1-budgets.json` row, and land the SM-2 admission witness.
- Units 10–18 are a **new room subsystem**: queue identities and Patron→Patron handoff in `core/patrons/scheduler.ts`, per-figure pose state replacing the presenter singleton, a genuinely new kernel dialogue stage `core/patrons/dialogue.ts`, a cabinet-side subtitle surface with a new `ci/character-lint.mjs` membership leg, two new Settings rows with two negative pins inverted, and two new L2 audit legs.

Epic 3's own history shows the size problem: Story 3.10 (reimplementing one existing Game to the standard) was a story on its own, and Story 3.16 (twelve paths) needed a fresh continuation after its first review stage died mid-census. One implement pass over a whole new Game **and** a new kernel subsystem is the stage-death class this epic has already paid for twice.

Issue type: **technical limitation discovered during planning** — not a defect, not a requirement change. The ACs are all still wanted; the question is only how many stories carry them.

## 2. Impact analysis

**Epic impact.** Epic 3 remains the epic; its goal statement (`epics.md:561`) is untouched. Story count goes 16 → 17. Epic 3 stays `in-progress` and its merge stays **held** (Route A, U-26 answer_ref `2026-12-06T18:24:50Z#55`).

Consequence worth stating plainly: the `when_green` merge precondition "every story of the epic is done" now reads **Story 3.9 AND Story 3.17**. The merge unblocks one story later than the Route A answer described.

**Story impact.**
- 3.9 keeps its number, key and title stem, and carries ACs 1–4 of the current block.
- New Story 3.17 (M = 3.16 is the highest existing Epic-3 number) carries ACs 5–7, the FR-4 completion clause, and the `DW-68 (continuation)` bullet.
- Stories 3.1–3.8, 3.10–3.16 are untouched. Story 3.10 rides the same ladder, so the candidate tier must exist before 3.10 re-registers — already true in the current order.
- Dependency direction is one-way and preserved: 3.17's banter needs a Game with a `dialogue.json`, which 3.9 delivers. 3.9 never needs 3.17.

**Artifact conflicts.**
- **PRD — no change.** FR-4 (busy-machine drama, banter), FR-17 (L0 pre-flight), FR-9 (Instruction Cards), SM-2 and UX-DR9/UX-DR14 all still land inside Epic 3, just split across two stories. MVP scope is unchanged.
- **Architecture — no change from this proposal.** The two ADs the room half leans on already declare their homes: AD-23 (queue kernel-owned, deterministic, Patron→Patron handoff scheduler-driven — the code gap 3.17 finally closes) and AD-25 (fixture/room dialogue consumed by the same dialogue stage). The separately pending `DW-94` amendment to AD-11/AD-24 (routed to `bmad-architecture`, not yet landed) is unaffected by the split and stays a separate pass.
- **UX — no change.** The subtitle surface and the two Settings rows are already UX-DR9/UX-DR14 law; only the delivering story changes.
- **`sprint-status.yaml` — lead regenerates** it with `sprint_plan.py generate` (the sanctioned writer). The new key appears at `backlog`; nothing is downgraded.
- **Ledger — no re-own needed.** `DW-68` is terminal (`resolved-by:2-6-…`, `2026-11-29T12:10:52Z`); its continuation half exists only as the epics.md bullet, which moves to 3.17. `DW-83` and `DW-135` stay owned by the 3-9 key — both belong to the admission half. `DW-93`/`DW-94` stay burndown-owned, with `DW-93`'s legs landing inside 3.9 as ruled.
- **Spec — the whole-story spec is superseded for planning purposes.** It stays on disk as the evidence source and Code Map for both re-plans; the 3.9 re-plan produces `spec-3-9-…-2.md`, and 3.17 gets its own spec at its own plan spawn.

**Technical impact.** Nothing shipped changes. CI, the L2 audit leg census and the generated-artifact BUNDLE_REF all move exactly as the whole-story plan described; they just arrive across two stories, so the CI drift and BUNDLE_REF gates get two smaller witnesses instead of one large one.

## 3. Recommended approach

**Option 1 — Direct adjustment** (modify one story, add one story inside the existing epic).

- Effort: Moderate — one `bmad-correct-course` pass, one tracker regeneration, one epic-context re-warm (a planning artifact becomes newer), two plan spawns instead of one.
- Risk: **Low**, and lower than the status quo. Each half is inside the size Epic 3's stages have demonstrably survived.
- Rejected alternatives: **Option 2 (rollback)** — nothing shipped is at fault; there is nothing to revert. **Option 3 (MVP review)** — no requirement is being dropped; deferring the room half out of Epic 3 would leave FR-4 incomplete at the M2 gate, which is exactly what the owner declined when choosing Route A.

Keep-as-one-story was offered and rejected by the owner: it is one plan cycle cheaper but concentrates a whole Game plus a new kernel subsystem in a single implement stage.

## 4. Detailed change proposals

### 4.1 `epics.md` — Story 3.9, narrowed (currently `epics.md:696-710`)

```
Story: 3.9 — Game #2 end-to-end — the pipeline proves itself (SM-2)
Section: title, story statement, Acceptance Criteria

OLD:
### Story 3.9: Game #2 end-to-end — the pipeline proves itself (SM-2) — and the room gains voices
As an owner, I want the pipeline-init skill to start Game #2's BMad cycle (research → spec →
epics stamped with contract + gate criteria), the Game to build with local LLMs, and the
Registration skill to place it live, credited, with a Patron and banter at it,
So that SM-2 is proven — spec→registered with zero Core edits and zero hand-placement — and
the growing wall becomes visible growth.
[AC1] pipeline-init invoked … (unchanged)
[AC2] completed Game passes full pre-Registration L0–L2 and registers; Cabinet Live, marquee
      lit, Instruction Card crediting the model (unchanged)
[AC3] SM-2 evidence: zero Arcade Core edits, zero manual placement, identical-layout
      reproducibility (unchanged)
[AC4] with ≥2 busy Cabinets, the Patron scheduler runs multiple Patrons … banter … (FR-4)  -> moves to 3.17
[AC5] banter gets its diegetic subtitle surface … Settings rows …                        -> moves to 3.17
[AC6] busy-machine drama legible from across the room (FR-4)                              -> moves to 3.17
[DW-68 (continuation) bullet]                                                             -> moves to 3.17

NEW:
### Story 3.9: Game #2 end-to-end — the pipeline proves itself (SM-2)
As an owner,
I want the pipeline-init skill to start Game #2's BMad cycle (research → spec → epics stamped
with contract + gate criteria), the Game to build with local LLMs, and the Registration skill
to place it live and credited,
So that SM-2 is proven — spec→registered with zero Core edits during admission and zero
hand-placement.

**Given** the pipeline-init skill, **when** invoked for a Game chosen from the
`cabinet-inventory.md` pool (owner's taste), **Then** it produces the Game's research, spec,
per-game PRD material, and epics document — stamping the Game-build contract and gate criteria
into the epic's acceptance from day one; story work then follows the normal BMad cycle in a
separate epic run
**And** pipeline-init is itself a delivered artifact of this story — the fifth thin Game Factory
skill, pinned thin like its four siblings: the story that consumes the skill is the story that
creates it (DW-135; owner ruling 2026-12-06 — the circularity is declared, not skipped)
**And** the completed Game passes full pre-Registration L0–L2 and registers; the Cabinet appears
Live on the unfilled stretch adjacent to the newest filled slot, marquee lit, Instruction Card
crediting the model (UJ-3)
**And** the second-Game admission path is settled as law, not bootstrap: pre-registration
generators see a candidate row and the append ladder runs the generators before the append, a
red leg leaving ledger and `generated/` byte-unchanged (DW-83; DW-93 owner ruling U-23 #57)
**And** SM-2 evidence is recorded: zero Arcade Core file edits during admission, zero manual
placement, identical-layout reproducibility from (ledger + slot-config revision) (CAP-10)
- DW-68 (continuation) … [MOVED to Story 3.17]
```

### 4.2 `epics.md` — new Story 3.17, appended as the last Epic-3 story

```
Rationale: the room-voices half of the split — FR-4 completion is requirements-level work, not
leftover polish, and it needs Story 3.9's Galaga dialogue asset to exist first.

NEW:
### Story 3.17: The room gains voices — Patron handoff, authored banter, diegetic subtitles
As a visitor standing across the room,
I want busy Cabinets to show real queue drama — Patrons handing off, talking in authored lines,
and saying it where I can read it —
So that FR-4 is complete: the growing wall is legible with no zoom and no UI.

**Given** ≥2 busy Cabinets, **when** a canonical break arrives with a waiting Patron, **Then**
Patron→Patron handoff is visible end-to-end (the waiting Patron sits, the departing one lifts
off) and the queue holds real Patron identities, not Visitor ticks alone (AD-23)
**And** Patrons trade authored banter — fixed dialogue trees triggered by events, never
generated: per-game `dialogue.json` plus room-level handoff scripts, consumed by one kernel
dialogue stage (FR-4, AD-25)
**And** banter gets its diegetic subtitle surface: cabinet-side room-sign signs when enabled
(dwell ≥ read-time, re-approach re-displays, cap ≥60 mm), and every painted line is a member of
its authored tree at gate time
**And** the Settings page carries working "banter volume/mute" and subtitle rows that live-apply
(UX-DR9, UX-DR14)
**And** busy-machine drama remains legible from across the room with no zoom and no UI, witnessed
by new L2 legs (figure per busy Cabinet, waiting figure during queue announce, banter signs)
- DW-68 (continuation): with ≥2 busy Cabinets and visible Patron→Patron handoff, the queue
  announcement is expressed diegetically — the NEXT row and Patron figures show real queue state
  (the Story 2.6 content gate is already law) (ledger; routed by correct-course 2026-11-28)
```

## 5. Implementation handoff

| Who | Does |
| --- | --- |
| **This skill pass (lead-run)** | Applies §4 to `epics.md` — the only planning-artifact edit; records this proposal alongside the earlier `sprint-change-proposal-2026-11-28.md` precedent |
| **Lead** | Regenerates `sprint-status.yaml` via `sprint_plan.py generate` (new key at `backlog`, nothing downgraded); re-runs the Epic-3 context pre-warm (a planning artifact is now newer); logs `correct_course_applied`, `epic_context_compiled reason=split_3_9`; marks the whole-story spec superseded in its own Spec Change Log |
| **Plan stage** | Re-plans 3.9 at the narrowed scope (`Halt after planning.`), then plans 3.17 after 3.9 lands |
| **No one** | No PRD, UX or spine edit; no ledger re-own; no merge (Route A holds until 3.9 **and** 3.17 are done and the retro is re-run) |

**Success criteria:** 3.9's spec carries ACs 1–4 only and cites DW-83/DW-135/DW-93; 3.17's spec carries ACs 5–7 plus the DW-68 bullet; both stories run the full pipeline; Epic 3's merge gate sees 17 of 17 stories done.
