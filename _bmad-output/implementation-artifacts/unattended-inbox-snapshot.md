# Unattended inbox snapshot — run 20261130T1333Z-1-7 (run-end)

Captured by the lead at run-end, 2026-12-06T14:48:20Z, from `_bmad-output/unattended/inbox.md`.

- lock: run=20261130T1333Z-1-7 holder=lead host=Nomad started=2026-11-30T13:33:08Z token=1796045587-86939 heartbeat=2026-12-06T14:45:41Z heartbeat_epoch=1796568341 last_boundary=decision sheet recorded and pushed; next: merge gate (expected held), then run report and run-end
- doctrine file `_bmad/custom/epic-cycle-unattended.md` hash: 1ac9e3987fa47aeddd6db0265385923232cbe42e
- `INBOX verify`: ok
- answers: EMPTY — the owner answered nothing across the whole run, so every stop resolved as
  decide / veto / park / hold by the lead, and each such call is recorded in the cycle log.

## Inbox verbatim

```
# Unattended inbox -- run 20261130T1333Z-1-7

Answer an item with `bash _bmad/scripts/unattended-inbox.sh <this directory> answer U-<n> "<answer>" --by owner`, or run `/epic-cycle --review`. This file is generated: a hand edit is saved aside and never applied.

## Parked

### U-16 | parked | Story 3.7 | 2026-12-02T22:55:04Z
question: SM-5's falsifiable visitor floor (OQ-11, SPEC.md:147): >=N fresh visitors counted from aggregate droplet access logs (no PII) — an owner decision due at M2, and Story 3.7 is that M2 seat, but N is a product target no planning artifact fixes. The spec completes the config AC without it (the AC's number list excludes SM-5), docs/l3-room-walk.md records the seat as owner-pending, and no visitor-counting surface exists in a sealed static bundle today.
options: give N (lands as one named row in core/tuning.ts with the counting posture restated) | defer N past Epic 3 (M2 falsifiable-floor claim stays open at epic acceptance) | redefine the SM-5 metric
recommendation: defer N past Epic 3 — the run must not invent a product target; the L2/L3 evidence scaffolding lands regardless
blocks: none for Story 3.7 implementation; gates the M2 falsifiable-floor claim at Epic-3 acceptance
answer: (none yet -- answer with the script or --review)

### U-17 | parked | Story 3.8 | 2026-12-03T13:14:22Z
question: CAP-11 score-scale representation: a refurbish that changes score SCALE but keeps direction is undetectable - no contract artifact can express a semantics break
options: (a) optional Manifest token declaring a semantics break at refurbish = AD-12 amendment (spine-level, owner-owned); (b) direction-flip-only detection via write-stamped hib - shipped by 3.8; (c) treat every refurbish as a scale break - rejected by the spec (contradicts AC1 refurbish-continuity)
recommendation: keep (b) as shipped; park (a) until you rule on an AD-12 amendment; no Epic-3 story needs scale-break detection
blocks: nothing in Story 3.8 implementation; CAP-11 full closure stays owner-gated (mirrors deferred item + frontmatter)
answer: (none yet -- answer with the script or --review)

### U-18 | parked | Story 3.9 | 2026-12-03T22:50:37Z
question: Game #2 pick (Story 3.9 SM-2): the AC names the source and the decider — 'a Game chosen from the cabinet-inventory.md pool (owner's taste)'. The run cannot pick your wall's second machine; the launch ruling (U-13) pre-declared this park. Which game?
options: wall picks (designed for the unfilled stretch): Galaxian 1979, Pole Position 1982, Elevator Action 1983, Tempest 1981 | other stand-ups: Missile Command 1980, Centipede 1981, Frogger 1981, Defender 1981, Joust 1982, Dig Dug 1982 | hero machine: Donkey Kong 1981. Excluded: Moon Patrol (already built), Dragon's Lair/Star Wars/Gauntlet (heavy anchors, post-v1; Gauntlet not expressible in the current slot model).
recommendation: Answer = one game name. A wall pick is the safest v1-growth choice (the inventory labels them for the wall); Donkey Kong raises the hero-machine bar for every later game. No answer keeps 3.9 parked to the epic-end burn-down.
blocks: Story 3.9 whole (pipeline-init half needs the pick; the Patron/banter/subtitle ACs ride the second busy cabinet). Epic 3 continues: 3.10-3.15 unaffected.
answer: (none yet -- answer with the script or --review)

### U-22 | parked | DW-81 | 2026-12-06T14:44:21Z
question: Two Story 3.1 CR rows found the frozen AC text itself wrong: epics.md AC-body three-slot wording, and a misquoted Epic-4 rejection in the spec triage log. The only fix is editing planning-artifact text, which an unattended run never does by hand. Apply both edits through the owning skill, or let the wording stand?
options: apply-both-through-bmad-correct-course | edit-slot-wording-only | leave-as-is-and-record
recommendation: Route both through bmad-correct-course in one pass so provenance survives: the slot wording is what a future Epic 4 replan reads against, and the misquote is a false premise sitting in a triage log.
blocks: nothing running; a future Epic 4 replan could take the misquote as given
answer: (none yet -- answer with the script or --review)

### U-23 | parked | DW-93+DW-94 | 2026-12-06T14:44:22Z
question: The spine says the build generates Instruction Cards (AD-11/AD-24 literal), but the build chain has never regenerated cards since 3.3/3.4, and the append ladder has no card-generability leg: an eleven-line rules asset, an unbound slot or a declared aim passes every ladder leg, lands its ledger row, and reddens only the CI drift step AFTER the append. Which wins - add the leg so the build generates cards, or amend AD-11/AD-24 to describe the chain that exists?
options: add-the-ladder-leg | amend-AD-11-AD-24-via-bmad-architecture | both-in-one-pass
recommendation: Add the leg and keep the spine literal: a card asset that exists only by hand is the one roster artefact the sealed bundle cannot prove. Amending the spine is the fallback only if card generation is deliberately out of scope.
blocks: nothing this run; it is a hole in the registration ladder that Epic 4 roster growth walks straight through
answer: (none yet -- answer with the script or --review)

### U-24 | parked | DW-104 | 2026-12-06T14:44:22Z
question: The 24 fps floor has been cited only on local SwiftShader (measured 28.9-29.3); the CI/scheduled citation was never measured. Accept a SwiftShader-only citation as the framerate evidence, require the CI/scheduled citation before any tuning re-roll, or move the floor?
options: require-ci-citation-and-reroll-only-if-under-24 | accept-swiftshader-only | move-the-floor
recommendation: Require the CI/scheduled citation - the rows own rule (reroll only if the citation lands under 24) then decides itself, with no judgement call left.
blocks: the framerate evidence row behind M2; nothing else in the run
answer: (none yet -- answer with the script or --review)

### U-25 | parked | DW-121 | 2026-12-06T14:44:23Z
question: sealed-check recognizes the vite-modulepreload-shim exception by proximity: any .ep token within 300 characters before a fetch of an href expression counts as the shim. A planted guard-plus-fetch pair in an unrelated dist asset was accepted as the one named exception (reproduced at the retro). Tighten the recognizer so the guard must belong to the call, or amend spine AD-18 exactly-one-named-exception wording to describe what the gate actually accepts?
options: tighten-the-recognizer | amend-AD-18-via-bmad-architecture | leave-and-note-it
recommendation: Tighten the recognizer: the spine sentence is the law and the gate should match it, not the other way round. Amending AD-18 needs bmad-architecture, which this run will not do to a planning artifact.
blocks: nothing this run; it widens the sealed-bundle exception surface for every future build
answer: (none yet -- answer with the script or --review)

## Veto window

### U-7 | veto | Epic 2 | 2026-11-26T03:02:40Z
question: readiness re-check at Epic 2 start: CONCERNS carried from launch - Story 2.6 (M1 human walk: SM-1 both variants, mandatory Deaf/HoH + low-vision participants, non-sighted spike, vestibular report) cannot be executed by the unattended run - it needs human participants only the owner can recruit; milestones=[] so any AC move is owner-only
options: proceed: 2.0-2.5 build unattended, 2.6 stops as a human-participant need when reached (you get an inbox item then) | recruit testers mid-run while 2.0-2.5 build | move the automatable 2.6 checks (color-blind 6m geometry, random-frame posture) into earlier stories
recommendation: proceed as-is - 2.0-2.5 are unblocked; recruit participants in parallel so 2.6 has the best chance to run in-epic
blocks: Story 2.6 only; nothing before it
answer: (none yet -- answer with the script or --review)

### U-10 | veto | Story 2.5 | 2026-11-28T18:57:50Z
question: Site-page copy is authored in-stage and ISSUES_URL embeds owner GitHub identity (github.com/jbrandtmse/local-arcade/issues) in public-facing text not pre-specified in UX/PRD
options: keep as-is; repoint ISSUES_URL; edit the copy constants; drop the issues row
recommendation: keep — the nav itself is pre-established by AD-26/UX-DR15; every string is one exported constant, reversal is one line each
blocks: none — story proceeds under the veto window, reversible before the next release
answer: (none yet -- answer with the script or --review)

### U-13 | veto | Epic 3 | 2026-11-30T13:37:20Z
question: Readiness CONCERNS at Epic 3 start were ruled 'proceed' — right call?
options: keep the ruling | reverse: pre-pick the 3.9 game now | reverse: define milestones in policy first
recommendation: keep — nothing blocks implementability; 3.9's game pick will park to you when reached anyway
blocks: the 3.9 plan spawn (game choice), every AC-move decision while milestones stay empty
answer: (none yet -- answer with the script or --review)

### U-15 | veto | Story 3.1 | 2026-11-30T14:20:32Z
question: AD-12's cabinetType parenthetical amended to (stand-up|sit-down|pinball) per the approved Epic 3 AC — an extension (no manifest exists; nothing shipped constrains the old pair). Keep or reverse?
options: keep the amendment | reverse: pin story to two values and park it (would block Epic 4 pinball too)
recommendation: keep — epics.md 3.1 AC and Epic 4's Zone pinball path already bind the third value
blocks: nothing in-flight depends on the old pair
answer: (none yet -- answer with the script or --review)

### U-20 | veto | Story 3.16 | 2026-12-05T20:47:05Z
question: DW-110 report-store retention (class: how stored data is kept - retention): lead ruled Decided 1 at the spec gate = DOCUMENTED BOUNDED STORE — the ingest never deletes (header contract line only, zero behavior change), the store bound is the owner pull-verify-clear runbook in deploy/README.md (explicit clear step + law sentence), four defer-comments flip to law text, falsifiable content pins in deploy-posture-qa; the mechanical keep-last-N prune alternative is mapped in spec-3-16 Decided 1, not adopted. Reverse or let stand — reversible before the next release.
options: accept the documented bounded store (as shipped) | reverse to a mechanical keep-last-N prune flag (already mapped in the spec Design Notes)
recommendation: accept — never-deletes is the safe side; the report store is the droplet's only non-reproducible state and auto-prune would silently destroy unpulled reports; reversal cost is a comment flip plus an optional flag, cheap before any deploy
blocks: none
answer: (none yet -- answer with the script or --review)

## Held merges

### U-26 | held-merge | Epic 3 | 2026-12-06T14:46:30Z
question: Epic 3 will NOT be merged into feature/ARC-1_local-arcade by this run. when_green cannot pass: (1) not every story is done - 3-9 sits at backlog, parked at U-18 because the Game-2 pick is your taste; (2) the headless retrospective rendered verdict=rejected (machine verdict forced by that same pending story, and SM-2 fails by measurement: games/ holds moon-patrol only). Passing gates for the record: burndown logged (Story 3.16), CI green at the judged head 2ddc031 (also 861bbec, 1bd2249), decision sheet recorded (10 rows classified), open vetoes 5 of cap 20. The work is pushed and intact on ARC-1-epic3 through 3736695; the kit branch was not deleted and epic-3 stays in-progress in the tracker. What unblocks it: answer U-18 (which Game 2) and U-16 (SM-5 floor), land Story 3.9, re-run the retro, then merge.
options: answer-U-18-then-build-3.9-then-re-merge | merge-anyway-with-a-documented-exception (yours to order, not ours) | close-Epic-3-as-is-and-carry-3.9-into-Epic-4
recommendation: Answer U-18 and U-16 and land 3.9: the epic headline is unmet by measurement, so merging now would put an unproven pipeline claim on the feature branch. The third option is legitimate if you would rather Epic 4 own the second game.
blocks: the feature/ARC-1_local-arcade landing for Epic 3; Epics 4-7 in this run (a sequential run cannot pass a held merge)
answer: (none yet -- answer with the script or --review)

## Holds

### U-1 | hold | Story 1.3 | 2026-11-22T18:55:49Z
question: Run held per your order after Story 1.3 code review (LLM server restart). CR-2 closed the story: 0 HIGH, tracker done; its 4 test-file patches saved as a hold patch; all bookkeeping pushed (origin head df6c218).
options: resume-now: restart the server, then re-invoke /epic-cycle 1-7 --unattended (run applies the hold patch, finishes 1.3: adjudication, re-smoke iteration 2, fresh check, commit) | hold-longer: leave HOLD in place
recommendation: restart the server and re-invoke; nothing else needed
blocks: Story 1.3 close-out and all later stories
answer: (none yet -- answer with the script or --review)

### U-8 | hold | Epic 2 | 2026-11-26T04:28:04Z
question: Owner hold before Story 2.0 plan spawn: you asked to review Epic 1 first. Epic 2 start is fully bookkept and pushed at 82270ad (branch ARC-1-epic2; Epic 1 merged at febad9b + record b56e7f6 on feature). Inbox awaits you: U-1/U-3/U-4/U-5 parked decisions, U-6 retro items, U-7 2.6-human-walk veto. Context pre-warm died artifactless pre-spawn; the sanctioned retry runs on resume.
options: review Epic 1 (retro doc + cycle log + this inbox), answer items via 'INBOX answer' or /epic-cycle --review, then resume with /epic-cycle 1-7 --unattended | resume now without answering | hold longer
recommendation: answer the parked items you can decide inline while reviewing - each answer is applied at resume before any spawn
blocks: the whole run
answer: (none yet -- answer with the script or --review)

## Retrospectives to review

### U-6 | retro | Epic 1 | 2026-11-26T02:57:07Z
question: headless retro verdict accepted-with-open-items (doc epic-1-retro-2026-11-26.md): 10/10 merged, suite 365, 1 cross-seam LOW folded into DW-30 (owner 3-15); 3 new action items open in tracker: (1) falsifiable-pin convention into _bmad/custom/skill-rules.md [owner-only file], (2) raise API_TIMEOUT_MS / inference-server slots for 4-layer CR [owner launch env], (3) tracker no-touch clause in every spawn prompt [lead, in practice since 1.8]
options: keep all three; drop individual items; answer per-item in --review
recommendation: keep all three - 1 and 2 cost real pipeline capacity this epic
blocks: nothing in-run
answer: (none yet -- answer with the script or --review)

### U-21 | retro | Epic 3 | 2026-12-06T14:41:59Z
question: The Epic-3 headless retrospective rendered verdict=rejected: pending_stories=[3-9] forces it, and SM-2 fails by measurement (games/ holds moon-patrol only, 2 ledger rows), so the headline a second Game goes spec->registered end-to-end was never carried. It also filed twenty DW rows, two of them HIGH on the report->deploy path (DW-126 slept-through recordings cannot replay-verify; DW-127 the runbook verify-then-clear is not wired). Do you accept the record and answer the parked Game-2 pick (U-18), or re-run the retro interactively?
options: accept-the-record-then-answer-U-18 | re-run-retro-interactively | override-verdict-to-accepted-with-open-items
recommendation: Accept the record. The verdict hinges on one parked story: answering U-18 (which Game #2) plus the SM-5 floor (U-16) is the shortest path to a mergeable Epic 3, and the two HIGHs are fixable in a normal story.
blocks: Epic-3 merge gate (when_green cannot pass with verdict=rejected and 3-9 parked); Epics 4-7 in this run (a sequential run ends at a held merge)
answer: (none yet -- answer with the script or --review)

## Run reports

### U-12 | report | Epic 2 remainder (run 20261121T0537Z-1-7 end) | 2026-11-30T02:43:57Z
question: Story 2.8 closed and pushed (HEAD==origin==a73ac14); the Epic 2 remainder is owner-gated and the run has no pickable work. 2.7 needs real human participants (U-11 unanswered); Epics 3-7 are blocked until Epic 2 merges (U8). How should Epic 2 finish?
options: (a) answer U-11 and schedule the human participants - loop resumes 2.7, then end-of-epic gates + merge to feature/ARC-1_local-arcade (RECOMMENDED); (b) re-plan/move 2.7 ACs (owner-only); (c) drop 2.7 (owner-only); (d) declare Epic 2 closed over 2.7 and merge without it (owner-only)
recommendation: (a) via /epic-cycle 1-7 --review: answer U-11, then relaunch /epic-cycle 1-7 --unattended
blocks: Epic 2 completion, its merge, and Epics 3-7 entirely; this run ends stopped: remaining work blocked
answer: (none yet -- answer with the script or --review)

### U-14 | report | Epic 3 X.0 | 2026-11-30T13:39:58Z
question: Three Epic-1 action items are still open and none is pipeline work: (1) apply falsifiable-pin convention to _bmad/custom/skill-rules.md, (2) raise API_TIMEOUT_MS/inference-server slots so review layers survive queuing, (3) keep the tracker do-not-touch clause in spawn prompts (lead-owned, being honored). Act on 1-2 yourself or say keep-open.
options: act between runs | keep open
recommendation: act on (2) — the 1.9/1.10 layer timeouts recurred this epic too; (1) is a kit-rules edit only you can make
blocks: nothing in the run
answer: (none yet -- answer with the script or --review)

### U-19 | report | AGENTS.md loop-commands (DW-79) | 2026-12-03T23:16:11Z
question: DW-79 (ledger owner=burndown): AGENTS.md 'Running and verifying' lacks the ci/manifest-lint.mjs gate leg in the loop-command row. AGENTS.md is owner_only — the run cannot edit it. One-line addition; act or re-decide.
options: act (you add the leg) | keep-open (epic-3 burn-down carries the row)
recommendation: act — the gate exists and runs in CI since 3.3; the doc row is stale.
blocks: Nothing in-flight: Story 3.10's spec claims were corrected at gate (DW-79 not a 3-10 row).
answer: (none yet -- answer with the script or --review)

### U-27 | report | run 20261130T1333Z-1-7 | 2026-12-06T14:48:06Z
question: Run end report. Epics 1-2 are done and merged into feature/ARC-1_local-arcade. Epic 3 shipped 15 of 16 stories onto ARC-1-epic3 (head 3736695; CI green at the judged head 2ddc031), parked Story 3.9 on the Game-2 pick (U-18), rendered a headless retro verdict of rejected (U-21), classified a 10-row decision sheet, and HELD its own merge (U-26) rather than forcing it. It filed twenty ledger rows at the retro (DW-113..DW-132), two HIGH on the report->deploy path (DW-126 slept-through recordings cannot replay-verify; DW-127 the runbook verify-then-clear is not wired), and lead-reproduced three gate-blindness findings as fixtures. Ledger now: total=132 terminal=96 routed=30 (27 owner=burndown) decision_pending=6. Inbox: 20 open (parked 7, veto 5, hold 2, report 3, retro 2, held-merge 1) - the answers file stayed empty for the entire run, so every stop resolved as decide/veto/park/hold with nothing answered. Epics 4-7 never started: a sequential run cannot pass a held merge. Provenance: doctrine file _bmad/custom/epic-cycle-unattended.md still hashes 1ac9e3987fa47aeddd6db0265385923232cbe42e, inbox verify ok, lock held by this lead end to end, no outward action taken (no release, tag, trunk landing, DNS or repo settings).
options: answer-U-18-and-U-16-then-rerun-epic-cycle-for-Story-3.9 | order-the-documented-merge-exception-yourself | close-Epic-3-and-carry-3.9-into-Epic-4
recommendation: Answer U-18 and U-16 first: together they unblock the Epic-3 merge and set Epic 4 shape. Then U-23 (card-generability) before any Epic 4 roster growth, and schedule DW-126 plus DW-127 early - they sit on the deploy path Epic 3 just built.
blocks: nothing is left running; Epics 4-7 need a fresh run once you unblock the merge
answer: (none yet -- answer with the script or --review)

## Resolved
- U-2 | veto | Story 1.8: Score rows on the fallback cabinet face were un-paintable (authored 0.52m face fits 0 rows under the attract block; the spec's cap-4 geometry was wrong). Lead ruled option B: AD-28 — when score rows exist, the attract title yields to them (exactly 2 rows: PB + best Patron run), keeping the Epic-1 AC 'the Cabinet's score table renders read-only' satisfied in Epic 1. -> keep B, proceed (by josh, 2026-11-25T01:38:45Z#9; quoting the owner: "keep B, proceed"); resolved by lead, 2026-11-25T02:19:59Z -- 971fc93 veto kept: AD-28 attract-yield law stands; story 1.8 closed done
- U-3 | parked | DW-8: Should the lint-bans banned SET for sim-path code be widened beyond its current contents (the set itself is owner-only per DW-8 posture; 1.10 hardened the FORMS the scanner binds, not the set) -> (no answer); resolved by lead, 2026-11-30T05:35:43Z -- owner decided at epic-2 decision sheet 2026-11-30
- U-4 | parked | DW-39: Wall-clock ban binds .now calls only: Date.parse, Date.UTC and performance.timeOrigin pass the sim-path scan (med finding, story 1.10 CR) - widen the set to close these, or accept the current net? -> (no answer); resolved by lead, 2026-11-30T05:35:44Z -- owner decided at epic-2 decision sheet 2026-11-30
- U-5 | parked | DW-25: Upstream moonpatrol repo (C:/git/moonpatrol) still needs the fix commit the vendored copy waits on - upstream writes are owner-only -> (no answer); resolved by lead, 2026-11-30T05:35:45Z -- owner decided at epic-2 decision sheet 2026-11-30
- U-9 | parked | Story 2.0: Owner-brief contradiction found while implementing 2.0: the intent says the screen face stays the brightest face, but the brief's fixed emissive pair (screen 1.0, marquee 1.2) makes the marquee brighter after tone mapping (measured ACES: 1.0 to 0.763, 1.2 to 0.804). The story kept the brief numbers and re-expressed the law as: no cabinet light contribution may out-shine the brightest emissive sheet (ceiling 0.80). Which binds? -> (no answer); resolved by lead, 2026-11-30T05:35:45Z -- owner decided at epic-2 decision sheet 2026-11-30
- U-11 | stopped | Story 2.7: Story 2.7 (The M1 walk - SM-1 in both variants, honestly measured) cannot be executed by the unattended run: its ACs require real humans - a fresh non-builder visitor (rung-1, by-ear locate+sit within 60s), a mandatory Deaf/HoH tester (rung-2 muted-graphics variant), a non-sighted participant for the eyes-closed spike, a 5-minute vestibular symptom report, and the builder's SM-4 judgment. The loop cannot recruit or substitute participants, so the story stops BEFORE planning - no tokens spent, nothing implemented, nothing set aside. This is the same question as U-7 (the readiness CONCERNS veto from Epic 2 start), now biting at the story itself. -> Owner will personally do a quick walkthrough and accept the walk; no participant recruitment. Owner verbatim: 'that's way more than what we need to do. I'll give it a quick walk through and call it good.' (by owner, 2026-11-30T04:49:21Z#26); resolved by lead, 2026-11-30T04:49:38Z -- owner accepts a quick personal walkthrough in place of the human-participant SM-1 walk; 2.7 pickable with that acceptance recorded

<!-- journal: 48 lines -->
```
