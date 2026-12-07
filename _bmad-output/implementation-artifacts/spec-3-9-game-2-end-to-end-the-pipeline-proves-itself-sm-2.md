---
title: 'Game #2 end-to-end — the pipeline proves itself (SM-2)'
type: 'feature'
created: '2026-12-06'
status: 'ready-for-dev'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - 'docs/game-authoring.md'
warnings: ['oversized']
deferred:
  - summary: >-
      Dialogue CONSUMPTION machinery is Story 3.17's, deliberately not built here:
      gen-registry embedding/validation of games/galaga/assets/dialogue.json, the
      kernel dialogue stage, and room-level handoff scripts all belong to the
      room-voices half (owner split 2026-12-06 — 3.9 authors the asset only, since
      3.17 needs it to exist). In 3.9 the file is gate-unseen repo data; a malformed
      tree would first redden at 3.17's membership leg.
    location: tools/gen-registry.mjs + core/patrons/ (future); severity: low.
---

<intent-contract>

## Intent

**Problem:** The pipeline has never admitted a SECOND Game. The append ladder's `ci/l1-gate.mjs` leg reads `generated/game-registry.ts`, which the ledger-only generators emit only after the row lands — moon-patrol rode a pre-committed entry and nothing settles the second-game path (DW-83); the ladder has no generator leg, so a fresh game's crediting Instruction Card reddens only post-append in CI drift (DW-93, owner ruled U-23 #57); and the fifth Game Factory skill `pipeline-init` was never built — the story that consumes it is the story that creates it (DW-135, owner ruled). SM-2 — spec→registered with zero Core edits during admission and zero hand-placement — has never been witnessed.

**Approach:** Unit 1 authors `.claude/skills/pipeline-init/` as the fifth thin orchestrator skill and invokes it for Galaga (owner pick U-18; stand-up, inside `SHELL_BY_TYPE`). Galaga is then authored per `docs/game-authoring.md` and admitted through a new `--candidate <gameId>` tier in the three generators (mirroring layout-lint's virtual-appended-row pattern) plus generator legs inserted in `tools/ledger-append.mjs` before the append with snapshot-and-restore of `generated/` — one move settling DW-83 (pre-registration L1 sees the entry) and DW-93 (cards generable pre-append). SM-2 is witnessed by an admission e2e: zero Core edits during admission, zero manual placement, identical-layout reproducibility.

## Boundaries & Constraints

**Always:** `tools/ledger-append.mjs` stays the ledger's only writer; generators derive from ledger winners plus an explicitly-passed candidate row — never an implicit one; any red ladder leg restores BOTH ledger bytes and `generated/` bytes (ladder snapshot/restore); Manifest written only by the metadata skill with `buildRef` stamped, attribution crediting the authoring model (UJ-3); the five Game Factory skills stay thin — zero gate logic, individually pinned in `ci/ci-config.test.ts`; galaga declares ONLY control slots already bound in `core/input/seat-keys.ts` (`axes: move`, `buttons: start, fire` — :22–23), so admission touches zero Core source; canonical end events `gameEnded`/`roundBreak` from `autoplay(seed)` (AD-6/AD-8); galaga's `assets/dialogue.json` is authored tree data (AD-25/AD-23 — never generated text) even though nothing consumes it yet; CRLF-tolerant pins; zero new dependencies; zero LLM tokens in any gate or runtime (AD-18).

**Never:** hand-edit `arcade-ledger.json`, `epics.md`, the spine, or the superseded 3.9 spec; hand-author the Manifest; hand-place anything; move a placed Cabinet; change moon-patrol's committed bytes (its ledger rows, its `generated/` entries) — the candidate tier is additive only; add dialogue/queue keys to the Manifest schema (unknown keys stay rejected); build ANY room-voices machinery — Patron→Patron handoff state, per-figure pose state, the kernel dialogue stage, the cabinet-side subtitle surface, Settings banter rows, new L2 legs, the DW-68 queue-slate work (all Story 3.17); edit the spine for DW-94 (amendment routed to `bmad-architecture`); give galaga a new seat-key row in Core (declare only bound slots); merge anything (Route A holds); let `pipeline-init` inline gate layers, hooks, or thresholds (it cites them by path).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Second-game admission happy | galaga authored; ladder with `--candidate` generator legs | all legs green pre-append (registry/placements/cards include galaga); row appended; PLACES at B1 (ascending fill — adjacent to newest filled B0); card credits model; marquee census lit | red leg → next row |
| Candidate leg red | e.g. galaga autoplay emits no canonical end event within cap | ledger bytes unchanged AND `generated/` restored byte-identical (ladder snapshot/restore); exit 1 | fail-closed |
| No candidate passed | normal committed-history regen | three generators' output byte-unchanged vs today (additivity witness; moon-patrol flows unchanged) | n/a |
| Refurbish posture kept (3.10 continuity) | refurbish candidate for a standing id | live winner entry seen; candidate mode never double-adds the id; 3.8 op-aware ladder tests stay green | existing tie refusals |
| Card generability pre-append | galaga rules.txt over budget, or a declared-but-unbound slot in a fixture | gen-cards candidate leg dies pre-emission citing id + tripped budget/unbound slot — ladder red BEFORE append (DW-93 law) | exit 1, nothing lands |
| L1 budget pre-registration | galaga entry in `ci/l1-budgets.json` (autoplayCap = measuredEndTick*2, `measuredOn` node) | budget reachable pre-registration (DW-80 half); cap overrun without `gameEnded`/`roundBreak` → red | exit 1 |
| pipeline-init invoked | skill invoked for galaga from the `cabinet-inventory.md` pool (entry: Galaga 1981 stand-up) | research, spec, per-game PRD material, epics produced under `_bmad-output/specs/spec-galaga/` with contract+gate acceptance stamped from day one; thinness pins green | n/a |
| Reproducibility | regen twice from (ledger + slot-config); fresh-clone regen | identical placements each time; clone's `generated/` matches committed | drift trio red on any deviation |

</intent-contract>

## Code Map

- `tools/ledger-append.mjs` (205 ln) -- only writer; `fullLadder` :111–130 = legs `{name,args}`: manifest-lint :112, lint-bans :113, depcheck :114, character-lint :124, layout-lint :128, l1-gate :129; spawn loop :157–165; op-aware selection :131–155 (removed sheds candidate legs :132–136; refurbished adds `--op` :143; dist-conditional sealed :145–146 + l2 :152–153); pre-append validate :174–184; seq/rev :186–190; single `writeFileSync` :203 — never touches `generated/` today = THE DW-93 insertion point (after depcheck :114); comment :115–123 explains the card-lettering gap — update it when legs land
- `ci/l1-gate.mjs` (226 ln) -- sim factory only from `<root>/generated/game-registry.ts` :103–118; DW-83 choke :173–177 (`entry === undefined` → red naming "has no entry"); `--root` :45; budgets :124–144 (file optional, default cap 40000 :125), per-game :188–202 (missing row → default, legal per comment :186–187); `measuredOn` never machine-consumed — honesty lives in `ci/l1-gate.test.ts:262–273`
- `tools/gen-registry.mjs` (381 ln) -- winners `validateLedger(cwd)` :37–42; per-winner fields :50–228 (seed int law :70–75, simPath convention `sim/index.js` :91–95, presPath optional :96–97, controls :102–121, impulses :127–148, attract recipe :152–228); BUNDLE_REF leg :307–380 (IDENTITY_ROOTS core/games/generated, after registry write); flags `--cwd/--out` :27–28 — gen-placements uses `--root` :106–109, gen-cards `--root` :95–98 (add `--root` alias to gen-registry for ladder symmetry); NO candidate machinery in any of the three (zero grep hits)
- `tools/ledger-validate.mjs` -- `validateLedger(root, candidate)` :69; candidate tie-check :191–202; winners built ONLY from committed rows :116–129 — the generator candidate leg must splice the virtual row itself
- `ci/layout-lint.mjs` -- the pattern to mirror: `candidateRow` :248, views over `[...rows, candidateRow]` :294 (ONE Manifest-view law), bootstrap posture :254–285, verdict :323–356 (`layoutRoom([...rows, candidateRow], …)` :325)
- `arcade-ledger.json` -- 2 rows (moon-patrol registered seq1 rev1, refurbished seq2 rev2); `generated/` -- 4 files: `build-identity.ts` (BUNDLE_REF 988d9840b6…), `game-registry.ts` (one entry, moon-patrol seed 1982), `game-placements.ts` (cabinet-B0), `game-card-content.ts`
- `games/moon-patrol/` -- the sibling shape galaga extends: `sim/index.js` exports `createSim`, `presentation/adapter.js` exports `createPresentation` (gen-registry :91/:96 conventions); `autoplay.test.js` :55–67 pins end-drain order `gameover` → `scoreSubmitted` → `gameEnded` (gameEnded last); assets/ = attract-sound.json + impulse-mapping.json + rules.txt — NO dialogue anywhere in repo yet (galaga's dialogue.json is the first)
- `core/input/seat-keys.ts` :22–23 -- axes `move` bound (arrows/AD), buttons `start`(Enter) `jump`(X/K) `fire`(Z/J) bound — galaga's slots ALL exist → zero Core edit; a declared slot this table doesn't bind is a gen-cards generation refusal (DW-78 law)
- `.claude/skills/{metadata,contract-test,health-check,registration}/SKILL.md` -- thin siblings (39/32/30/46 ln, frontmatter name+description ONLY); thinness pins `ci/ci-config.test.ts` :202–291: ladder-name loop :215–217, no-ladder negatives :263–266 (six gate names, manifest-lint deliberately absent), one-command :278, no-thresholds :290; skills are individually path-pinned, NEVER counted — adding the fifth breaks no pin; also `ci/manifest-lint.test.ts:327`, `tools/ledger-append.test.ts:628–652` (runs registration's one command over a fixture), `core/bootstrap.test.ts:44`
- `tools/ledger-append.test.ts` -- per-leg witnesses :216–285 incl. ordering pin :285 ("placement leg runs BEFORE l1-gate"); **QA DW-83 boundary test :605–616 pins TODAY's choke and says the leg "greens open the seam 3.9 must close honestly" — re-anchor/invert it**; negative "no gate leg ran" regexes :374, :407; `fixtureTree()` :126–172 pre-plants hand-written generated trio + budgets — not byte-identical to real generator output, so new legs must regen-and-restore without a drift assert (or fixtures go generator-shaped)
- `tools/placement-e2e-qa.test.ts` -- `preplantRegistryEntry` :140–152: the DW-83 bootstrap workaround (splices a fake entry into a scratch registry because l1-gate can't see one pre-append) — FOLD it onto `--candidate` once the tier lands (Rule 2: the workaround dies)
- `tools/lifecycle-e2e.test.ts` -- zero-Core hash-walk idiom: `walkHashes` :200–211, `diffHashes` :212–217, `assertAppendFootprint` :224–230 (`changed == ["arcade-ledger.json"]`); anti-vacuity :349–363 — clone for the admission witness
- `tools/l2-audit.mjs` :176–204 -- census is N-driven: 23 FIXED_LEGS + 2 per-placement per placement; a second game makes the full census 27 AUTOMATICALLY — no pin edits (quick subset pinned "5 legs", placement-independent)
- `ci/character-lint.mjs` :197–304 -- fully data-driven inventory + card↔placement bijection joins; a new card changes no pinned count (only EMPTY anti-vacuity pins at zero)
- `ci/l1-budgets.json` -- `defaultAutoplayCap: 40000` + moon-patrol `{autoplayCap: 11686, measuredEndTick: 5843, measuredOn: "node v24.16.0"}`
- `_bmad-output/specs/spec-local-arcade/cabinet-inventory.md` :15 -- Galaga | 1981 | stand-up | ex-shrine anchor; :34 — golden-age PA theme is a FUTURE epic, not this story; `_bmad-output/specs/spec-local-arcade/game-factory.md` :19 — pipeline-init verbatim: "starts a Game's BMad cycle: research, spec, per-game PRD material, epics; stamps the Game-build contract + gate criteria into the epic's acceptance from day one"

## Tasks & Acceptance

**Execution (ordered):**
- `.claude/skills/pipeline-init/SKILL.md` -- AUTHOR the fifth Game Factory skill (DW-135 unit 1, owner ruling 2026-12-06T18:40:03Z): thin orchestrator chaining the BMad cycle (research → bmad-spec → per-game PRD material → epics), stamping the Game-build contract + gate criteria into the epic's acceptance BY CITATION (`ARCHITECTURE-SPINE` AD-8, `ci/manifest-schema.json`, `docs/game-authoring.md`, `game-factory.md`) — zero gate logic, frontmatter name+description only
- `ci/ci-config.test.ts` -- fifth-sibling thinness test following the individual-path-pinned pattern: slug + frontmatter pin; must cite the contract by path; must NOT name the six no-ladder gate scripts (:263–266 list); must NOT name the verbatim hooks; no threshold numbers (health-check idiom :290); must name the cycle skills it chains
- invoke pipeline-init for Galaga -- produce the game-cycle artifacts under `_bmad-output/specs/spec-galaga/` (new dir; sibling of spec-local-arcade): research, SPEC.md, per-game PRD material, epics document with contract+gate acceptance stamped; produced via the BMad skills, never hand-authored prose files — AC1 evidence
- `games/galaga/sim/` -- authored sim half per docs/game-authoring.md (hooks verbatim, rng + `ctx.math` only, no banned APIs, rng cursor in `snapshot()`): waves + ship + lives; seeded `autoplay(seed)` reaches canonical `gameEnded` (lives out) and `roundBreak` (wave clear) inside the planted budget -- the SM-2 game body
- `games/galaga/presentation/adapter.js` -- three.js adapter bound to sim state at kernel tick time (no self-drive; engine Math legal here; score tables presentation-side via storage service)
- `games/galaga/assets/` -- `attract-sound.json` (recipe bounds §7 of the authoring doc), `impulse-mapping.json` (events→reaction), `rules.txt` (≤10 lines ≤80 chars, crediting source), `dialogue.json` (authored banter tree — nodes keyed on event/canonical type → authored lines, impulse-mapping-shaped discipline; a 3.17 deliverable asset: NO embedding or consumption machinery this story — see deferred)
- `games/galaga/manifest.json` -- via the metadata skill ONLY: `cabinetType: stand-up`, seed, busy>0, `controls` {axis `move`; buttons `start`,`fire`} — all already seat-key-bound (:22–23, zero Core edit), `scoreHigherIsBetter`, attribution naming the authoring model, `buildRef` stamped
- `tools/gen-registry.mjs` + `tools/gen-placements.mjs` + `tools/gen-cards.mjs` -- add `--candidate <gameId>`: splice a virtual `{gameId, seq: last+1, revision: max+1, manifestRef: hash(current manifest), op:"registered"}` row into the replay before the winner scan (layout-lint :248/:325 pattern — validator :191–202 already tie-checks it); committed-path output byte-unchanged (additivity); add `--root` alias to gen-registry (:27–28 flag asymmetry) -- DW-83's pre-registration tier
- `tools/ledger-append.mjs` -- insert the three generators (with `--candidate`) as ladder legs after depcheck :114, before character-lint/layout-lint/l1-gate (DW-93 owner ruling 2026-12-06T21:32:37Z#57); snapshot-and-restore `generated/` around the ladder so ANY exit leaves both ledger AND `generated/` byte-unchanged; rewrite the :115–123 comment (candidate lettering now IS gated pre-append)
- `tools/ledger-append.test.ts` -- INVERT/re-anchor the QA DW-83 boundary test :605–616 (l1 leg now greens with the candidate entry; move the missing-entry citation to a no-generator posture); add legs: candidate legs green; red leg → byte-restore of BOTH ledger and `generated/`; refurbish posture intact; keep negative regexes :374/:407 green for refused ops; make `fixtureTree()`'s generated pre-plant (:126–172) generator-shaped or regen-and-restore
- `ci/l1-budgets.json` + `ci/l1-gate.test.ts` -- plant the galaga row pre-registration (`autoplayCap` = 2×`measuredEndTick`, `measuredOn` node version — DW-80 half); mirror the moon-patrol honesty pin :262–273 for galaga
- `tools/game-admission-e2e.test.ts` (new) -- SM-2 witness on a fixture tree: author a second game fixture, run the REAL ladder (candidate legs), assert PLACES per fill law, zero Arcade Core-file edits during admission (walkHashes/diffHashes idiom :200–230, with anti-vacuity planted-Core probe), zero manual placement (placements come only from `layoutRoom`), two regens + fresh-clone regen byte-identical from (ledger + slot-config revision); FOLD `placement-e2e-qa.test.ts`'s `preplantRegistryEntry` :140–152 onto `--candidate` (the bootstrap workaround retires here — Rule 2 extend point)
- `games/galaga/sim/*.test.js` + generator suites (`gen-registry.test.ts`/`gen-placements.test.ts`/`gen-cards.test.ts`) -- co-located pins: galaga end-drain order (mirror moon-patrol autoplay.test.js :55–67), twin determinism, planted budget; candidate additivity per matrix (committed path byte-unchanged; refurbish candidate never double-adds)

**Acceptance Criteria:**
- Given the pipeline-init skill now exists as a thinness-pinned fifth sibling, when invoked for Galaga from the cabinet-inventory pool, then research, spec, per-game PRD material, and an epics document exist under `_bmad-output/specs/spec-galaga/` with the Game-build contract + gate criteria stamped into acceptance from the first line (DW-135 — the story-that-consumes-creates circularity is declared, not skipped)
- When galaga runs the full pre-Registration ladder, then every leg is green INCLUDING L1 — the candidate tier makes the registry entry exist pre-append (**DW-83 cited**) — and the crediting Instruction Card is generable pre-append via the ladder's generator legs, a red leg restoring ledger + `generated/` byte-unchanged (**DW-93 cited**), and `node tools/ledger-append.mjs --game galaga` lands the row
- Then galaga appears as a placed, busy, marquee-lit Cabinet at the next Wall Slot per the fill law (B1, adjacent to newest filled B0), with an Instruction Card crediting the authoring model (UJ-3) — observed at the gen-placements/gen-cards/character-lint censuses, never hand-placed
- And SM-2 evidence is recorded by the admission e2e witness: zero Arcade Core file edits during admission, zero manual placement, identical-layout reproducibility from (ledger + slot-config revision) (CAP-10)
- And `games/galaga/assets/dialogue.json` exists as authored fixed tree data (the 3.17 precondition), consumed by nothing yet and validated by no gate yet (its absence-from-machinery is the declared deferred, not a gap)

## Spec Change Log

## Review Triage Log

## Design Notes

**Provenance:** this is the narrowed re-plan of `_bmad-output/implementation-artifacts/spec-3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2-and-the-ro.md` (superseded, kept on disk as evidence + Code Map) per the owner-approved `sprint-change-proposal-2026-12-06.md`; the room-voices units 10–18 moved to Story 3.17 and are NOT re-grown here. The superseded spec's admission-path findings and witnesses are carried; its room-voice matrix rows, tasks 11–16, and mutations 3–6/9 are 3.17's.

**Governing ADs:** AD-1 (Core imports no game code; registry is the only game surface — the candidate tier extends generation, never the import direction), AD-2 (two-part plugin; `core/contract/` is the sanctioned harness), AD-3/AD-4/AD-5/AD-15 (sim laws via docs/game-authoring.md), AD-6 (canonical `gameEnded`/`roundBreak`), AD-7 (attract recipe + impulse mapping are data, inlined by the generator), AD-8 (four-layer gate; L1 end-state law; Pre-Registration = L0–L2 vs the current room — Registration refuses a red gate), AD-9 (append-only ledger; only `tools/` writes; candidate rows are ladder-internal, never committed early), AD-10 (placement pure function; fill law → B1), AD-11 (one build generates registry/placements/cards — the ladder running generators pre-append is the shape DW-94's PENDING amendment will state; plan to current wording), AD-12 (Manifest only via metadata skill; no new fields), AD-14 (games plain JS), AD-18 (zero LLM at runtime AND CI — pipeline-init is a prompt-orchestrator run by the builder, tokens land at build time, none in gates), AD-20 (CI drift trio is the standing backstop), AD-24 (attribution only on the Instruction Card), AD-25 (dialogue is authored fixture/game data).

**Ledger inbox:** DW-83 — **addressed** (candidate tier in the three generators + ladder legs; Tasks 8–9, matrix rows 1–4; 4.2 inherits the settled path). DW-135 — **addressed** (pipeline-init authored as unit 1, then invoked; Tasks 1–3, AC1). DW-93 (burndown-owned, lands here by owner ruling) — **addressed** (generator legs + byte-restore; Task 9, matrix row 5). DW-94 — **recorded as a fact, not addressed**: the AD-11/AD-24 wording amendment is routed to `bmad-architecture` and has NOT landed; reviewers should expect the current "build … generates" wording alongside the ladder's new generator legs — that gap is the pending amendment, not a violation. DW-81 — pending owner corrections have not landed; plan against AC wording exactly as it stands.

**Decided — DW-135 circularity stays VISIBLE:** owner ruling 2026-12-06T18:40:03Z — "3.9 unit 1 authors the pipeline-init skill, then invokes it; plan and spec must name the skill as a deliverable and keep the AC circularity visible." `epics.md:120` says the five skills are built by M2's first pipeline run — which IS this story's run. Review audits the skill's quality, not its right to exist. The AC's "story work then follows the normal BMad cycle in a separate epic run" describes the pipeline's general law; per the SC proposal this story itself authors galaga's body as the proof case (units 4–7) — the stamped epics documents are the artifact, not a nested pipeline run.

**Decided — DW-83 admission path = pre-registration candidate tier, not a bootstrap leg:** mirrors the lawed pattern (layout-lint candidate rows :248/:325); `validateLedger` already accepts a candidate (:69, :191–202) but never winners (:116–129) — the generators splice the virtual row themselves. Ladder order puts generator legs after depcheck so character-lint (card lettering), layout-lint, and l1-gate all see the candidate before the row exists. The 3.3-CR facet (L1 budget pre-flight unreachable; post-append regen unowned) closes as a side effect: budgets land pre-ladder; regen pre-append IS the ladder. Moon-patrol's bootstrap entry stays — history is append-only; only the admission MECHANISM changes. `placement-e2e-qa`'s preplant workaround retires onto the tier.

**Decided — ladder never leaves `generated/` dirty:** the candidate legs generate into `generated/` in-place (so downstream legs read them), and the ladder restores the snapshot on EVERY exit — red or green. Post-append, the committed-path regen trio (`npm run registry && npm run placements && npm run cards`) produces byte-identical output from the now-committed row; the AGENTS.md drift trio + `ci.yml` remain the backstop. Fixture trees pre-plant hand-written artifacts — legs regen-and-restore, no drift assert inside fixtures.

**Decided — SM-2 zero-Core scope binds ADMISSION:** the e2e hash-walk asserts a fixture admission changes only `games/<id>/`, `arcade-ledger.json`, and `generated/`. Galaga declares only already-bound slots (`seat-keys.ts` :22–23) precisely so no Core data row is touched; the permanent seat-key home is DW-90's, settled at Story 4.1 — if galaga's design ever demands a new slot, STOP (Clarification Needed), don't edit Core. "Adjacent to the newest filled slot" = B1 per ascending fill law; wording and law agree.

**Decided — dialogue home:** `games/galaga/assets/dialogue.json` is authored here as the 3.17 precondition (SC proposal: "3.17 needs it to exist"). Embedding (gen-registry, like impulses :127–148), the kernel dialogue stage, and room-level handoff scripts are 3.17's — frontmatter `deferred` carries the reason. Unknown Manifest keys stay rejected; no schema change.

**Extend-don't-copy:** candidate tier extends layout-lint's row-splice onto the shared winner scan (no second path); galaga plugin extends the moon-patrol sibling shape (same entry-point conventions, same test discipline); the admission witness extends lifecycle-e2e's hash-walk idiom; the budgets row extends the existing l1-budgets idiom + its honesty pin; pipeline-init's thinness pin reuses the ci-config.test.ts pin shapes, not a new mechanism.

**Integration ACs / Consumes / Consumed-by:** the REAL ladder (consumer) reads the candidate tier and produces observable effect: l1-gate greens on the candidate entry and the appended row places the Cabinet at B1 — exercised on a real fixture tree, not a mock. `Consumes:` 3.1 contract seam, 3.2 gate scripts + budgets, 3.3 ledger/registration/metadata skills, 3.4 layout, 3.5 Instruction Cards + character-lint, 3.6 stand-up shell, 3.7 threshold config. `Consumed-by:` Story 3.17 (galaga's placed Cabinet + `dialogue.json`), Story 4.2 (batch registration inherits the settled candidate ladder — DW-83 note), Workshop/AD-21 (galaga ledger entry generates its card + plan-drawer pair).

**Shared surfaces (expect re-anchors):** `arcade-ledger.json` (galaga row appended; moon-patrol bytes immutable), all four `generated/` files (galaga registry entry, placement B1, card content, updated BUNDLE_REF), `ci/l1-budgets.json` (galaga row), `ci/ci-config.test.ts` (fifth skill pin — skills are path-pinned, never counted), `tools/ledger-append.test.ts` (QA DW-83 boundary inversion, negative regexes, fixtureTree posture), `tools/placement-e2e-qa.test.ts` (preplant retirement), l2-audit full census grows 25→27 automatically (no pin edit; quick-subset "5 legs" pins unchanged), character-lint data-driven censuses (no pin edit). Standing criterion: every test added or changed passes on a fresh environment, in either order.

## Verification

**Commands:**
- `npm test` -- (loop) all co-located suites green incl. new admission/candidate-tier/generator/budgets tests
- `npm run typecheck` -- (loop) generator + tools compile
- `node ci/depcheck.mjs && node ci/lint-bans.mjs` -- (loop) import direction + sim-path bans incl. galaga
- `node ci/manifest-lint.mjs --game galaga && node ci/character-lint.mjs && node ci/layout-lint.mjs --root . --game galaga --op registered` -- (loop) L0 + candidate posture
- `node ci/l1-gate.mjs --game galaga` -- (loop) galaga end-state + twin determinism green against the candidate/committed registry tier
- `node tools/gen-registry.mjs && node tools/gen-placements.mjs && node tools/gen-cards.mjs && git diff --exit-code -- generated/` -- (once, BEFORE the real append) committed-path regen byte-unchanged = additivity + ladder-restore witness; AFTER the append the same trio shows exactly the galaga additions (registry/placements/cards/BUNDLE_REF) — those ARE story deliverables, committed at finalize, and the AGENTS.md drift trio stays green thereafter
- `npm run build` -- (once, before the append) puts `dist/` in place so the ladder's dist-conditional sealed-check + L2 legs run; per story
- `node tools/ledger-append.mjs --game galaga` -- (once) the real registration: every leg green incl. L2 over the two-placement room, row lands, ledger + `generated/` byte-unchanged except the append's own ledger write
- `node tools/ledger-validate.mjs` -- (once) 3-row history validates
- `node tools/l2-audit.mjs --root .` -- (once) full 27-leg census green over 2 placements; `--quick` subset stays 5 legs

**Mutation witnesses (pre-named):**
1. Drop the candidate splice in gen-registry → l1-gate leg reds with the "no entry" citation (DW-83 law).
2. Remove the pre-append generator legs (or the generated/ restore) → `ledger-append.test.ts` red-leg byte-restore leg reddens (DW-93).
3. Declare an unbound slot (e.g. `"spin"`) in the fixture game → gen-cards candidate leg dies pre-emission naming the unbound slot, ladder red pre-append (seat-keys/DW-78 law; proves the zero-Core admission path is checked, not assumed).
4. Break galaga's `roundBreak` drain → l1 end-state red (AD-8 law).
5. Plant a `core/` edit inside the admission-e2e fixture run → zero-Core hash-walk leg reds naming the file (anti-vacuity).
6. `pipeline-init/SKILL.md` names a gate script → the new thinness pin reds (the skill stays logic-free).
7. Make the winner scan treat the candidate as always-present → generator additivity pin reds (committed path must stay byte-unchanged).

**Shared surfaces:** arcade-ledger.json, generated/ (all four), ci/l1-budgets.json, ci/ci-config.test.ts skill pins, ledger-append.test.ts boundary inversion, placement-e2e-qa retirement, l2-audit full census (automatic) — every test added or changed passes on a fresh environment, in either order.

## Auto Run Result

Status: ready-for-dev
Blocking condition: none — halted after planning per the invocation ("Halt after planning."); the lead commits the gate.
