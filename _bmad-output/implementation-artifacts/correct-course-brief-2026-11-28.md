# Correct-Course handoff brief — Epic 2 (run 20261121T0537Z-1-7)

Written at the Story 2.5 → next-story boundary, 2026-11-29T01:5xZ, at the owner's direction
("Yes hold the 2.6 plan spawn." + "Should I do the correct course in this session or in a fresh
context? If fresh context, make sure there is a handoff document somewhere and/or give me the
prompt"). This brief is for a FRESH session running `/bmad-correct-course`. The unattended epic
cycle is PAUSED at this story boundary: the lead has committed everything through Story 2.5 and
will perform zero git writes while the correct-course session works.

## What correct-course is asked to plan

The owner's round-2 walk feedback (2026-11-28) produced two ledger entries, both `open`,
`owner=burndown`, `by=owner` — planning them is deliberately the owner's call, which is why this
session exists:

### DW-67 — busy-cabinet occupancy and the wait queue are invisible to the Visitor
- E at a busy cabinet opens the coin door; a further E **silently joins** the scheduler queue;
  another E **silently un-queues** (`toggleWait` is a toggle); handover only happens at a
  canonical break with presence held; no occupied/queued affordance exists anywhere.
- Owner verbatim: *"E does not allow me to play Moon Patrol because a player is already parked
  there that never leaves."*
- Source forensics: `core/seat.ts` `handleInteract` E-law ladder (E#1 coin door, E#2 toggleWait
  join, E#3 silent un-wait); `core/patrons/scheduler.ts` `toggleWait` toggle ≈:276–281,
  presence/break arbitration law ≈:217–233, `ATTRACT_DWELL_TICKS=600`;
  `core/patrons/presenter.ts` has no queue concept at all.
- Candidate laws already noted by the owner's filing (options, not decisions): sticky claim
  instead of toggle; diegetic occupancy/queue affordance plus queue confirmation (sound/aria);
  bounded-Patron give-up law.

### DW-68 — the NEXT screen panel is an immersion-breaking non-diegetic label
- Owner verbatim: *"it takes away from the immersion experience because there is no such panel
  on real arcade machines."* Round-2 strengthening of the round-1 mystery-label question.
- Today it is an always-painted reserved zone announcing nothing. Direction suggested in the
  filing: content-gate the paint (the score row already follows that law) and express
  announcements diegetically when Epic-3 queue/score content lands.
- Source forensics: `core/room/cabinets.ts` `screenZones.next` authored data + `drawScreen`/
  `compositeScreen` paint in `core/room/surfaces.ts`; the always-painted law is pinned at
  `core/room/cabinets.test.ts:91` and `:458–492`, `core/patrons/scheduler.test.ts:596–601`,
  `core/main-glue.test.ts:186/191` — **those pins are the rework face**. The score zone's
  content-only precedent is `core/room/cabinets.test.ts:92`.
- Planning-artifact surface: UX-DR6 / DESIGN typography laws.

## Ground state when you start (all pushed, branch `ARC-1-epic2`, origin == local == `a7ac518`)

- Tracker (`_bmad-output/implementation-artifacts/sprint-status.yaml`): 2-0…2-5 `done`;
  `epic-2: in-progress`; next backlog key
  `2-6-the-m1-walk-sm-1-in-both-variants-honestly-measured`; `epic-2-retrospective: optional`.
- Story 2.5 closed end-to-end: CR 19 rows → 15 entries, 0 unresolved high/med; suite 538/538;
  fresh-28 forward+reverse 49/49; browser smoke pass (`smoke_complete`/`fresh_check`/
  `committed`/`story_cycle` on `cycle-log-epic-2.md`).
- 2.5 shipped the site page + honest disclosures: `core/site-page.ts` (probe3d WebGL2 gate →
  zero canvases on failure; `CLAIM_ROWS` seam at `site-page.ts:79` — 2.6 writes the
  claim/disclaimer rows; `ISSUES_URL` at `:91` per ruling U-10; support line `:105`).
- Adjudication at 2.5 routed browser-tier honesty claims to Epic 3 with sanctioned `DW-n:`
  bullets under Story 3.7 in `epics.md` (DW-63, DW-65; DW-64 wontfix-accepted, DW-66 to the
  epic-2 burndown charter alongside DW-24/46/62 — DW-62 now has 3 `occurrence=` lines, so the
  burndown charter trigger at epic close is already armed).
- 2.6 is an M1 human walk (SM-1 both variants, honestly measured): if no human participants are
  available when its turn comes, that is a stop/park for the lead, not a silent substitute.

## What this session may and may not change

- Planning changes go THROUGH `/bmad-correct-course`'s own skill flow (epics.md, any related
  planning artifacts) — that is the point of running it. Do not hand-edit the ledger
  (`_bmad/scripts/ledger.sh` only; DW-67/DW-68 stay `owner=burndown` until the replan gives
  them a story key), and do not touch `_bmad-output/implementation-artifacts/sprint-status.yaml`
  except through the sprint-planning script if your skill drives it.
- Do not commit source code (`core/`, `games/`) — implementation belongs to the stories the
  replan creates; the epic-cycle lead runs those after you finish.
- Tolerated stray: untracked `_bmad-output/planning-artifacts/sprint-status.yaml` — never
  commit, never delete.
- Never push to `main`; PRs/epic-branch pushes only. You work in the same checkout — the lead
  stays write-free while you run, so git conflicts cannot arise, but finish your bookkeeping
  commits before ending.

## How to hand back to the lead

End by leaving the replan committed on `ARC-1-epic2` and telling the owner it's done. The
unattended lead's next steps (already scripted in its resume) are: planning-freshness check →
epic-context pre-warm re-run → re-derive the next tracker key (NOT necessarily 2-6 — use
whatever the replan produced) → route DW-67/DW-68 as `DW-n:` acceptance bullets into their new
carrier stories if the skill didn't → `LEDGER` re-own accordingly → resume the plan spawn.

## Paste-ready prompt for this session

```
/bmad-correct-course — Epic 2 of local-arcade (branch ARC-1-epic2 — see brief). Read
_bmad-output/implementation-artifacts/correct-course-brief-2026-11-28.md IN FULL first — it is
the rest of this request: the two owner-walk issues to plan (DW-67 busy-cabinet
occupancy/queue opacity and the silent un-wait trap; DW-68 the non-diegetic NEXT screen panel),
their source forensics with line anchors, the ground state, and the change boundaries. Plan
story change(s) for Epic 2 (or Epic 3 where the content-gated NEXT announcements must wait for
queue/score content) through the skill's own flow, commit the replan to ARC-1-epic2, change
no source code and no ledger except through sanctioned writers, and report what story keys now
carry DW-67 and DW-68.
```

(Fix the typo before pasting if you edit it: branch is `ARC-1-epic2`.)
