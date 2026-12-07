---
title: 'Game #2 end-to-end — the pipeline proves itself (SM-2) — and the room gains voices'
type: 'feature'
created: '2026-12-06'
status: 'ready-for-dev'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - 'docs/game-authoring.md'
warnings: ['oversized', 'multiple-goals']
deferred: []
---

<intent-contract>

## Intent

**Problem:** The pipeline has never admitted a SECOND Game: the append ladder's `ci/l1-gate.mjs` leg reads `generated/game-registry.ts`, which the ledger-only generators emit only after the row lands — moon-patrol rode a pre-committed entry, and nothing settles the second-game path (DW-83); the ladder has no generator leg, so a fresh game's crediting Instruction Card reddens only post-append (DW-93, owner ruled); and the fifth Game Factory skill `pipeline-init` was never built — the story that consumes it is the story that must create it (DW-135, owner ruled: author first, then invoke). On the room side FR-4 is incomplete: only one busy Cabinet exists, the queue holds only Visitor ticks, there is no Patron→Patron handoff state, no banter, no dialogue stage, no subtitle surface, no Settings rows — the AC's "Patrons trade authored banter" has no machinery at all.

**Approach:** Unit 1 authors `.claude/skills/pipeline-init/` as a thin orchestrator (thinness-pinned like its four siblings) and invokes it for Galaga (owner pick, U-18; stand-up — inside `SHELL_BY_TYPE`). Galaga is then authored per `docs/game-authoring.md` and admitted through a new candidate-row tier in the three generators (mirroring layout-lint's virtual-appended-row pattern) plus generator legs inserted in `tools/ledger-append.mjs` before the append — one move that settles DW-83 (pre-registration L1 sees the entry) and DW-93 (cards generable pre-append). Registration then flows the normal skill path. SM-2 is witnessed by a fixture admission e2e: zero Core edits during admission, zero manual placement, identical-layout reproducibility from (ledger + slot-config). The room half extends the existing scheduler/presenter/surfaces/settings: queue entities that can hold waiting Patrons, per-figure pose state, one kernel dialogue stage fed by authored trees (per-game assets + room-level handoff scripts), a cabinet-side room-sign subtitle surface, two Settings rows, and queue-state-expressing NEXT paint plus Patron figures (DW-68).

## Boundaries & Constraints

**Always:** `tools/ledger-append.mjs` stays the ledger's only writer; generators derive from ledger winners plus an explicitly-passed candidate row — never an implicit one; any red ladder leg restores BOTH ledger bytes and `generated/` bytes (ladder snapshots and restores); Manifest written only by the metadata skill with `buildRef` stamped (attribution credits the authoring model — UJ-3); the five Game Factory skills stay thin — zero gate logic, pinned in `ci/ci-config.test.ts`; every painted banter line is authored data and must be a member of its dialogue tree (character-lint membership leg, CLAIM_CHECK_TEXTS idiom); every new text surface declares a kind on the AD-24 whitelist; queue/scheduler state stays tick-deterministic (seeded), and the present-beats-queue-head law (3.13) survives untouched; new Settings rows follow the existing row+default+codec+resolver+UI-row+live-consumer idiom; new painted signage caps ≥0.06 m; CRLF-tolerant pins; zero new dependencies; zero LLM tokens in any gate or runtime.

**Never:** hand-edit `arcade-ledger.json`, `epics.md`, the spine, or spec-3-1; generate banter text at runtime (trees are fixed authored data — AD-23); add dialogue/queue keys to the Manifest schema (unknown keys stay rejected); move a placed Cabinet; change moon-patrol's committed bytes (its ledger rows, its generated/ entries) — the candidate tier is additive only; keep the `placement-e2e-qa` pre-planted-scratch-registry workaround once the candidate tier lands (fold it); build any pinball shell, SM-5 visitor surface, or golden-age PA identity (pool note — future epic); merge anything (Route A, U-26 — nothing in this story merges); let `pipeline-init` inline gate layers, hooks, or thresholds (it cites them by path).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Second-game admission happy | galaga authored; ladder with `--candidate` generator legs | all legs green pre-append (registry/placements/cards include galaga); row appended; PLACES at B1 (ascending fill — adjacent to newest filled B0); card credits model; marquee census lit | red leg → see next row |
| Candidate leg red | e.g. galaga autoplay emits no canonical end event within cap | ledger bytes unchanged AND `generated/` restored byte-identical (ladder snapshot/restore); exit 1 | fail-closed |
| No candidate passed | normal committed-history regen | three generators' output byte-unchanged vs today (additivity witness; moon-patrol flows unchanged) | n/a |
| Refurbish posture kept (3.10 continuity) | refurbish candidate for a standing id | live winner entry seen; candidate mode never double-adds the id; 3.8 op-aware ladder tests stay green | existing tie refusals |
| L1 budget pre-registration | galaga entry in `ci/l1-budgets.json` (planted tick-based cap, `measuredEndTick*2 <= cap`, `measuredOn` node) | budget reachable pre-registration (DW-80 half); cap overrun without `gameEnded`/`roundBreak` → red | exit 1 |
| Patron→Patron handoff | ≥2 busy Cabinets; waiting Patron holds queue head at a canonical break | departing Patron lifts off, waiting Patron sits (figure poses end-to-end); present Visitor still beats queue head | n/a |
| Banter trigger + subtitles | authored tree line fires on event; subtitles ON | line paints on cabinet-side room-sign, dwell ≥ read-time; re-approach re-displays; banter volume row scales the cue gain, mute → silence; subtitles OFF → nothing paints | n/a |
| Planted non-authored line | banter text not in the authored tree | character-lint membership leg red | red gate |
| Queue announcement (DW-68) | queue.length > 0 at a Cabinet | NEXT slate shows real queue state AND a waiting-Patron figure stands at the Cabinet; announce false → nothing paints (2.6 gate intact) | n/a |
| Reproducibility | regen twice from (ledger + slot-config); fresh-clone regen | identical placements each time; clone's generated/ matches committed | drift gate red on any deviation |
| pipeline-init invoked | skill invoked for galaga from the `cabinet-inventory.md` pool | research, spec, per-game PRD material, epics produced with contract+gate acceptance stamped from day one; thinness pins green | n/a |

</intent-contract>

## Code Map

- `tools/ledger-append.mjs` -- only writer; ladder :111–130 (manifest-lint, lint-bans, depcheck, character-lint, layout-lint, l1-gate, dist-conditional sealed+L2); pre-append validate :174–184; seq/rev :186–190; never touches generated/ (today) — the DW-93 insertion point
- `ci/l1-gate.mjs` -- sim factory ONLY from `<root>/generated/game-registry.ts` :103–118, :173–181 ("has no entry" red = THE DW-83 choke); `--root` fixture support :45; budgets :124–144
- `tools/gen-registry.mjs` -- winners from `validateLedger(cwd)` :37–42, per-winner fields :50–230 (impulses :127–148, attract recipe :152–228), BUNDLE_REF leg :307–380; flags `--cwd/--out` (flag asymmetry vs gen-placements/gen-cards `--root/--out`); NO candidate machinery today
- `tools/ledger-validate.mjs` -- `validateLedger(root, candidate)` :69 tie-checks a candidate but never adds it to winners (:203–208) — the generator candidate leg must splice the virtual row itself
- `ci/layout-lint.mjs` -- the candidate pattern to mirror: `candidateRow` :248, views over `[...rows, candidateRow]` :294, verdict :323–352, bootstrap posture :254–321
- `arcade-ledger.json` -- 2 rows (moon-patrol registered seq1 rev1, refurbished seq2 rev2); `generated/` -- 4 files, one registry entry (moon-patrol seed 1982)
- `games/moon-patrol/` -- the sibling shape galaga extends: sim/index.js event drain (`gameEnded`/`roundBreak` order pinned autoplay.test.js:55–61), assets/ {attract-sound.json, impulse-mapping.json, rules.txt}, manifest fields incl. buildRef; NO dialogue asset
- `.claude/skills/{metadata,contract-test,health-check,registration}/SKILL.md` -- thin siblings (39/32/30/46 lines, frontmatter name+description only); thinness pins `ci/ci-config.test.ts` :202–291 (ladder-name loop :215–217, no-ladder negatives :263–266, one-command :278, no-thresholds :290); no pin counts the skills dir — adding pipeline-init breaks none
- `core/patrons/scheduler.ts` -- per-Cabinet `states`/`byGame` :197–198, track() one-per-gameId :250–252, queue = Visitor claim ticks only :147–151, arbitration at breaks :282–314, `WaitCue.kind` comment reserves 3.9 consumers :58–61; NO Patron→Patron handoff state (AD-23 declares it scheduler-driven — code gap)
- `core/patrons/presenter.ts` -- REACTIONS :39–43, SINGLETON live reaction :76–85 + shared `figureOffset()` :95–113 (every figure gets the same pose), `playPoseFor` only :114–116; figures built/re-posed in `core/main.ts:747–790`, :1317–1331 (visible only during patron-autoplay)
- `core/room/signage.ts` -- SignKind quartet :28, `signSurfaces` + WELCOME_FLYER 0.06 m cap precedent :56–73; `core/room/claim-check.ts` -- room-sign fixture idiom: authored-text membership :110–122, cap :130–132, pose :143–159, records into generated/game-card-content.ts
- `core/main.ts` -- NEXT announce compose :1226–1235, :1371–1397, both-face gates :1427–1431 / :1470–1486; settings applyRows :1129–1135; `core/room/surfaces.ts` NEXT gate :565–589, queue slate :469–478
- `core/settings.ts` :49–64 rows + codec :206–234 + resolvers; `core/settings-ui.ts` data-row ids :430–623; NEGATIVE pins to invert: `core/settings-ui.test.ts:204–221`, `core/settings.test.ts:150,173`
- `core/tuning.ts` -- 3.7 config home (PATRON_REACTION_WINDOW_TICKS :48, wait-cue numbers); scheduler dwells still local (scheduler.ts:41,50) — do not migrate here gratuitously
- `ci/character-lint.mjs` -- PRINT_KINDS :58, screen-zone family :62, banned tokens :70; leg A census :197–295 joins signSurfaces/generated censuses (claimCheckSheets :161)
- `tools/l2-audit.mjs` -- leg census :177–204 + per-placement legs :203–204 (new legs MUST be added there or `tools/l2-audit.test.ts` census reddens); real-browser CDP client, `dist/` required, `--quick` subset
- `docs/game-authoring.md` -- binding builder rules (hooks verbatim, rng :41–75, controls :77–108, snapshot :118, Manifest :135, L0 pre-flight :167)

## Tasks & Acceptance

**Execution (ordered):**
- `.claude/skills/pipeline-init/SKILL.md` -- AUTHOR the fifth Game Factory skill (DW-135 unit 1): thin orchestrator chaining the BMad cycle (research → bmad-spec → per-game PRD material → epics), stamping the Game-build contract + gate criteria into the epic's acceptance BY CITATION (`ARCHITECTURE-SPINE AD-8`, `ci/manifest-schema.json`, `docs/game-authoring.md`, `game-factory.md`) — zero gate logic -- the AC circularity is resolved only by making the skill a named deliverable (owner ruling 2026-12-06T18:40:03Z)
- `ci/ci-config.test.ts` -- fifth sibling thinness test: slug pins; must cite the contract by path; negative loop reusing the six gate-script names (:263–266 list); no threshold numbers (health-check idiom :290); must NOT name the verbatim hooks; must name the cycle skills it chains
- invoke pipeline-init for Galaga -- produce the game-cycle artifacts under `_bmad-output/specs/spec-galaga/` (mirror of spec-local-arcade's home): research, SPEC.md, per-game PRD material, epics document with contract+gate acceptance stamped; artifacts land via the BMad skills, never hand-authored prose files -- AC1 evidence
- `games/galaga/sim/` -- authored sim half per docs/game-authoring.md: `tick/snapshot/events`, seeded `autoplay(seed)` to canonical `gameEnded` (lives out) and `roundBreak` (wave clear), injected rng + Core math only, no banned APIs -- the SM-2 game body
- `games/galaga/presentation/adapter.js` -- three.js adapter bound to sim state at tick time (no self-drive; engine Math allowed here)
- `games/galaga/assets/` -- `attract-sound.json` (recipe idiom), `impulse-mapping.json` (events→flinch/jump/slam), `dialogue.json` (authored banter tree — schema like impulses: nodes keyed on event/canonical type → authored lines), `rules.txt` (Instruction Card source crediting the model)
- `games/galaga/manifest.json` -- via the metadata skill ONLY: stand-up, seed, busy>0, controls {axis move; buttons start/fire}, `scoreHigherIsBetter`, attribution naming the authoring model, `buildRef` stamped
- `tools/gen-registry.mjs` + `tools/gen-placements.mjs` + `tools/gen-cards.mjs` -- add `--candidate <gameId>`: splice a virtual `{gameId, seq: last+1, revision: max+1, manifestRef: hash(current manifest), op:"registered"}` row into the replay before the winner scan (layout-lint :248/:325 pattern); committed-path output byte-unchanged; add `--root` alias to gen-registry for ladder symmetry -- DW-83's pre-registration tier
- `tools/ledger-append.mjs` -- insert the three generators (with `--candidate`) as ladder legs after depcheck, before character-lint/layout-lint/l1-gate (DW-93 owner ruling 2026-12-06T21:32:37Z#57); snapshot-and-restore `generated/` around the ladder so any red leg leaves both ledger AND generated/ byte-unchanged; update the :115–123 character-lint comment (candidate lettering now IS gated pre-append)
- `ci/l1-budgets.json` -- galaga entry planted pre-registration (measuredEndTick*2 ≤ cap discipline, `measuredOn` node version) -- reachable now; DW-80 half for the second game
- `core/patrons/scheduler.ts` -- queue members gain identity `{kind:"visitor"|"patron", tick}`; seeded deterministic Patron-arrival/claim decisions at busy Cabinets (cadence authored in tuning.ts); Patron→Patron handoff at canonical breaks (waiting Patron seats, incumbent lifts off; autoplay instance relaunches under the new Patron); present-beats-queue-head law untouched -- AD-23's declared handoff state, at last
- `core/patrons/presenter.ts` + `core/main.ts` figure loop -- per-figure state keyed by volumeId (replace the singleton offset/pose :76–116 and main.ts:1326 shared delta); poses add `wait` (queued Patron standing at the Cabinet while announce holds — DW-68 figure half), seat-claim and lift-off transitions; `figureActive` covers waiting figures
- `core/patrons/dialogue.ts` (new kernel dialogue stage, AD-25-named) -- consumes authored trees: per-game `dialogue.json` embedded by gen-registry like impulses + room-level handoff scripts authored in `core/room` (cross-cabinet exchange has no Manifest home — unknown keys stay rejected); event-triggered line records `{volumeId, line, window}` consumed by the subtitle surface and the cue; membership law enforced downstream -- never generated at runtime
- `core/room/signage.ts` + `core/room/surfaces.ts` + generated census -- cabinet-side room-sign subtitle surface: per-busy-Cabinet sign record (room-sign kind already whitelisted; cap ≥0.06 m), painted via the surfaces family (claim-check pose idiom); dwell ≥ read-time (tuning.ts numbers), re-approach re-displays the last line; `ci/character-lint.mjs` gains a membership leg: every painted banter line ∈ its authored tree (CLAIM_CHECK_TEXTS idiom :259–261)
- `core/settings.ts` + `core/settings-ui.ts` + `core/main.ts` applyRows + `core/audio/manager.ts` -- rows `banterVolume` (0..1 + mute → cue gain) and `banterSubtitles` (on/off gates the sign paint); INVERT the negative pins `settings-ui.test.ts:204–221` and `settings.test.ts:150,173` (sanctioned re-anchors — "Epic 3 rows are absent, not hidden" becomes census); AudioManager banter-cue channel (synth tone, gain from row; audible ⇒ awake rides AD-27)
- `tools/l2-audit.mjs` -- new legs added to the census: `patron-figures` (figure visible per busy Cabinet + waiting figure during queue announce, sampled from the across-the-room named seat, no zoom no UI), `banter-signs` (sign present, cap ≥0.06 m, dwell window), queue-announce content leg extension; `tools/l2-audit.test.ts`/`-qa` census re-anchored
- `tools/game-admission-e2e.test.ts` (new) -- SM-2 witness on a fixture tree: author a second game, run the REAL ladder (candidate legs), assert PLACES per fill law, zero Core-file edits during admission (hash walk like lifecycle-e2e), zero manual placement (placements come only from layoutRoom), two regens + fresh-clone regen byte-identical from (ledger + slot-config revision); fold `tools/placement-e2e-qa.test.ts`'s pre-plant workaround onto `--candidate` (Rule 2)
- co-located tests per matrix: `tools/ledger-append.test.ts` (candidate legs green; red-leg byte-restore of BOTH ledger and generated/; refurbish posture intact), generator suites (candidate additivity), `core/patrons/scheduler.test.ts` (handoff, Patron queue members, present-beats-queue), `core/patrons/presenter.test.ts` (per-figure state), dialogue/surfaces membership legs, settings census inversions, `games/galaga/sim/*.test.js` (end-drain order, twin determinism, planted budget)

**Acceptance Criteria:**
- Given the pipeline-init skill now exists (thinness-pinned sibling), when invoked for Galaga from the cabinet-inventory pool, then research, spec, per-game PRD material, and an epics document exist with the Game-build contract + gate criteria stamped into acceptance from the first line (DW-135 — the skill is a delivered artifact, its absence-from-epics circularity stated, not silently skipped)
- When galaga runs the full pre-Registration ladder, then every leg is green INCLUDING L1 (the candidate tier makes the registry entry exist pre-append — **DW-83 cited**) and the crediting Instruction Card is generable pre-append (**DW-93 cited**: generator legs before append, red leg restores ledger + generated/), and `tools/ledger-append.mjs --game galaga` lands the row
- Then galaga appears as a placed, busy, marquee-lit Cabinet at the next Wall Slot per the fill law (B1), with an Instruction Card crediting the authoring model (UJ-3) — observed at the layout-lint/gen-placements/gen-cards censuses, never hand-placed
- And SM-2 evidence is recorded by the admission e2e witness: zero Arcade Core edits during admission, zero manual placement, identical-layout reproducibility from (ledger + slot-config revision) (CAP-10) — scoped in Design Notes to the admission path, since the story's room half legitimately edits Core
- Given two busy Cabinets, when a canonical break arrives with a waiting Patron, then Patron→Patron handoff runs end-to-end visibly (departing lifts off, waiting sits — figure poses carry it) and Patrons trade banter that comes only from authored dialogue trees triggered by events (FR-4, AD-23)
- Then banter subtitles paint on cabinet-side room-signs (dwell ≥ read-time, re-approach re-displays, cap ≥60mm) and the Settings page carries working "banter volume/mute" + subtitle rows that live-apply (UX-DR9, UX-DR14)
- And busy-machine drama stays legible from across the room with no zoom and no UI (new L2 legs; character-lint's banned-token law intact), and with queue state live the NEXT row + Patron figures express the real queue — the DW-68 continuation lands (2.6's content gate preserved)

## Spec Change Log

- 2026-12-06 — **SUPERSEDED for planning purposes, kept as evidence.** The owner approved a Sprint Change Proposal (`_bmad-output/planning-artifacts/sprint-change-proposal-2026-12-06.md`) splitting this story: the `oversized` + `multiple-goals` warnings this spec self-reported (18 units across two deliverable families) were the trigger. Story 3.9 now carries only the Game-Factory/admission ACs and is re-planned as `spec-3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2.md`; the room-voices half is new Story 3.17 (`3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti`) with its own spec at its own plan spawn. This file stays on disk unmodified below this line as the evidence source and Code Map for both re-plans; the tracker key derived from the old title was dropped by `sprint_plan.py generate` (it was `backlog`, so nothing was downgraded). Do not implement from this spec.

## Review Triage Log

## Design Notes

**Governing ADs:** AD-1/AD-13 (no Core→game imports; monorepo), AD-2 (two-part plugin), AD-6 (events as the only Game channel — banter triggers ride them), AD-7 (Audio Manager owns the banter cue; no per-game graph), AD-8 (four-layer gate; L1 end-state law), AD-9 (append-only ledger; row shape fixed), AD-10 (placement pure function; fill law), AD-11 (one build; generator legs run in the ladder — see DW-94 note), AD-12 (Manifest written only by metadata skill; no new fields), AD-14 (Core TS, game plain JS), AD-16 (no PII in queue entities beyond kind+tick), AD-18 (sealed; zero LLM at runtime/CI), AD-23 (queue kernel-owned, tick-deterministic; Patron→Patron handoff scheduler-driven; banter fixed authored trees), AD-24 (room-sign whitelist; no UI markers), AD-25 (fixture/room dialogue authored in core/room, consumed by the same dialogue stage), AD-27 (banter cue operates inside the awake set).

**Ledger inbox:** DW-83 — **addressed** (candidate-row tier in the three generators + ladder legs; Tasks 8–9, matrix rows 1–3). DW-135 — **addressed** (pipeline-init authored as execution unit 1, then invoked; Tasks 1–3, AC1). DW-68 (AC bullet, continuation half) — **addressed** (queue slate + waiting-figure tasks; matrix row 9).

**Decided — DW-135 circularity stays VISIBLE:** owner ruling 2026-12-06T18:40:03Z: "3.9 unit 1 authors the pipeline-init skill under .claude/skills/ and only then invokes it." The spec names the skill as a deliverable so review sees it as one; `epics.md:120` says the five skills are built by M2's first pipeline run — which IS this story's run. Never hand-edit epics.md. The story-that-consumes-creates tension is stated here so review audits the skill's quality, not its right to exist.

**Decided — DW-83 admission path = pre-registration candidate tier, not a bootstrap leg:** mirrors the one already-lawed pattern (layout-lint candidate rows; the validator already accepts a candidate but never winners — validate.mjs:203–208). Generators splice an explicit `--candidate` virtual row; ladder order puts generator legs after depcheck so character-lint (card lettering), layout-lint, and l1-gate all see the candidate before the row exists. The 3.3-CR facet (L1 budget pre-flight unreachable; post-append regen unowned) closes as a side effect: budgets land pre-ladder, regen pre-append is the ladder itself. 4.2 inherits this settled path (DW-83 re-route note). Moon-patrol's bootstrap entry stays — history is append-only; only the admission MECHANISM changes.

**Decided — DW-93 ladder legs (owner ruling U-23 #57):** registry+placements+cards run pre-append with the candidate; red leg restores generated/ as well as the ledger; CI drift stays the backstop. DW-94's AD-11/AD-24 wording amendment was routed to bmad-architecture (never a hand edit) and has NOT landed in the spine — reviewers should expect the old "build ... generates" wording and the ladder's new legs side by side; that gap is the pending amendment, not a violation.

**Pending — DW-81 (do not "fix" here):** owner ruling 2026-12-06T21:36:39Z: two frozen AC-text corrections (Story 3.1's epics.md AC-body 3-slot wording delta + the spec-3-1 triage-log E4 misquote) go through bmad-correct-course in one pass and have NOT landed. Plan against the AC wording exactly as it stands; nobody touches epics.md or spec-3-1 from this story.

**Decided — dialogue homes:** per-game trees at `games/<id>/assets/dialogue.json` (spine Conventions row "dialogue trees are game data assets consumed by the kernel"; gen-registry embeds + validates them like impulses), PLUS room-level handoff scripts authored in `core/room` (AD-25: fixture dialogue is core/room data "consumed by the same dialogue stage that serves Patron banter") because a Patron↔Patron exchange spans two games' Cabinets and the Manifest schema rejects unknown keys. One stage (`core/patrons/dialogue.ts`) serves both.

**Decided — "banter volume/mute" semantics:** banter is text; the volume/mute row drives the banter cue — a short synthesized room-tone per line (same no-asset-fetch posture as the attract recipe idiom, AD-7) whose gain the row sets (mute = 0); the subtitles row gates the sign paint. Both live-apply via the existing applyRows seam (main.ts:1129–1135).

**Decided — SM-2 zero-Core scope:** "zero Arcade Core file edits" binds the ADMISSION path (the e2e hash-walk: a fixture admission touches only games/<id>/, the ledger, and generated/). This story's room half edits Core deliberately — the witness pins admission purity, and the diff review separates the two by unit. "Adjacent to the newest filled slot" lands per the fill law as B1 (ascending authored index, B0→B1) — wording and law agree here; no forcing.

**Extend-don't-copy:** candidate tier extends layout-lint's row-splice (validator plumbing already exists); generator `--candidate` shares the one winner-scan (no second path); dialogue stage is genuinely new (AD-25 names it; no sibling exists — reason recorded); subtitle sign extends claim-check's authored-membership + pose idiom; per-figure presenter state extends the current presenter (REACTIONS library reused); settings rows reuse the full 2.4 idiom.

**Integration ACs / Consumes / Consumed-by:** consumers — the live scheduler consumes galaga's impulses + dialogue via the generated registry; the subtitle surface + AudioManager consume the dialogue stage; l2 legs consume figure state; Settings consumers read the two rows. `Consumes:` 3.1 contract seam, 3.2 gate scripts, 3.3 ledger+registration skill, 3.4 layout, 3.5 cards, 2.4 settings rows, 2.6 announce gate, 3.7 config pass, 3.13 room-sign idiom. `Consumed-by:` 3.10 (refurbish rides the same ladder — posture witness), 4.2 (batch registration inherits the candidate admission — DW-83 note), M4/M5 fixture dialogue (snack-bar lines ride the dialogue stage per AD-25).

**Shared surfaces (expect re-anchors):** `arcade-ledger.json` (galaga row appended; moon-patrol bytes immutable), all four `generated/` files (galaga additions), `ci/l1-budgets.json`, `tools/l2-audit.mjs` leg census + `l2-audit.test.ts`, `ci/ci-config.test.ts` skill census (fifth pin), `core/settings-ui.test.ts:204–221` + `core/settings.test.ts:150,173` (negative→positive inversion), `core/patrons/presenter.test.ts` gen-registry cross-pin, `core/main-glue.test.ts` figure re-pose pins (:385–394, :1326 area), `tools/placement-e2e-qa.test.ts` pre-plant idiom, `ci/character-lint` census counts (cards/signs join). Standing criterion: every test added or changed passes on a fresh environment, in either order.

## Verification

**Commands:**
- `npm test` -- (loop) all co-located suites green incl. new admission/dialogue/handoff/settings tests
- `npm run typecheck` -- (loop) scheduler/presenter/dialogue compile
- `node ci/depcheck.mjs && node ci/lint-bans.mjs` -- (loop) import direction + sim-path bans incl. galaga
- `node ci/manifest-lint.mjs --game galaga && node ci/character-lint.mjs && node ci/layout-lint.mjs --root . --game galaga --op registered` -- (loop) L0 + candidate posture
- `node ci/l1-gate.mjs --game galaga` -- (loop) galaga end-state + twin determinism green against the candidate/committed registry tier
- `node tools/ledger-append.mjs --game galaga` -- (once) the real registration: all legs green, row lands, generated/ current
- `node tools/gen-registry.mjs && node tools/gen-placements.mjs && node tools/gen-cards.mjs && git diff --exit-code -- generated/` -- (once) ladder pre-append output == committed (drift backstop)
- `node tools/ledger-validate.mjs` -- (once) 3-row history validates
- `npm run build` -- (once) per story
- `node tools/l2-audit.mjs --root . --quick` -- (loop after build) browser-tier subset incl. new legs' quick members; `node tools/l2-audit.mjs --root .` -- (once) full leg census green on two busy Cabinets

**Mutation witnesses (pre-named):**
1. Drop the candidate splice in gen-registry → l1-gate leg reds with the "no entry" citation (DW-83 law).
2. Remove the pre-append generator legs (or the generated/ restore) → `ledger-append.test.ts` red-leg byte-restore leg reddens (DW-93).
3. Plant a non-authored banter line → character-lint membership leg reds.
4. Delete the handoff branch (waiting Patron never seats) → scheduler handoff test reds.
5. Remove per-figure keying (back to shared offset) → presenter/main-glue per-figure legs red (two figures same pose).
6. `banterSubtitles` OFF but sign still composes → settings-glue leg reds.
7. Break galaga's `roundBreak` drain → l1 end-state red (AD-8 law).
8. pipeline-init SKILL.md names a gate script → new thinness pin reds (the skill stays logic-free).
9. Remove the waiting-figure visibility → `patron-figures` L2 leg (or its unit mirror) reds (DW-68).

**Shared surfaces:** arcade-ledger.json, generated/ (all four), ci/l1-budgets.json, l2-audit leg census, ci/ci-config.test.ts skill pins, settings negative pins, presenter/main-glue figure pins, placement-e2e-qa idiom, character-lint counts — every test added or changed passes on a fresh environment, in either order.

## Auto Run Result

Status: ready-for-dev
Blocking condition: none — halted after planning per the invocation ("Halt after planning."); the lead commits the gate.
