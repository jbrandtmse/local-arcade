---
title: 'The Game-build contract, finalized — harness, Manifest schema, L0 rules'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_revision: '8d9ccdd9fd5fff3c31aa5452f12fb8e706bb13df'
baseline_commit: '8d9ccdd9fd5fff3c31aa5452f12fb8e706bb13df'
review_loop_iteration: 0
followup_review_recommended: true
context:
  - 'docs/game-authoring.md'
warnings: ['oversized']
deferred:
  - finding: 'AGENTS.md "Running and verifying" loop-command list does not include the new node ci/manifest-lint.mjs gate'
    location: 'AGENTS.md (section "Running and verifying")'
    severity: 'low'
    evidence: >-
      Story 3.1 added ci/manifest-lint.mjs (plus the package.json script
      "manifest-lint") to the local suite; AGENTS.md's loop-command row predates it.
      Agent-instruction files are owner-only edits in an unattended implement stage —
      the lead applies the one-line addition.
  - finding: 'The real-sim conformance leg costs ~34s suite wall time (two full 5.8k-tick autoplay twins + attract runs)'
    location: 'core/contract/conformance.test.ts real-Moon-Patrol leg'
    severity: 'low'
    evidence: >-
      Measured during this stage's verification (loop suite 36.9s dominated by the
      real-sim leg). Defect-free — it is the mandated headless end-state proof — but
      at Epic 3.2 scale (every registered game through the runner in the L1 gate and
      in CI) the cost multiplies; cap tuning / fixture-vs-real tiering belongs to
      3.2's gate design, not to this story.
---

<intent-contract>

## Intent

**Problem:** The contract seam is half real: the wrapper protocol (dt=1/60, events() pull, mode switches, supervisor wrapping) is live, but there is no Manifest schema, no validator, the L0 ban set misses localStorage/window-listeners/fetch/game-defined `stateHash`/undeclared control slots, and the control vocabulary's value grammar is pinned only informally. Story 3.2's gate, 3.3's Registration, and every future Game hang off this seam.

**Approach:** Land a declarative Manifest schema in `ci/` with a local validator following the `lint-bans` fixture conventions; complete the L0 ban set in `ci/lint-bans.mjs`; expose a reusable contract-conformance runner from `core/contract/` that 3.2's L1 can orchestrate over; prove AD-2 wrappability with a spike wrapping a foreign-style module without editing it; seed Moon Patrol's `manifest.json` as the first real one, drift-guarded against the provisional registry list.

## Boundaries & Constraints

**Always:** Hooks verbatim (AD-8, AD-14). Schema required fields exactly: `id` (kebab = dir name), `title`, `originalYear`, `attribution`, `cabinetType` (stand-up|sit-down|pinball), `seed` (integer), `busy` (number ∈ [0,1]), `controls` (`vocab: 1` + named axes/buttons/aim slot lists), `scoreHigherIsBetter` (boolean), `rulesText` (asset path), `buildRef` (introducing commit, AD-11); optional `presentationOnly` (boolean). Unknown manifest keys rejected with field-path citations (gen-registry's entry-indexed error law). Control grammar additive — never retypes existing slots (AD-7). Per-half import bans stay in `ci/depcheck.mjs` (AD-1/AD-2). All rules run locally and stay green against the real repo.

**Never:** No `core/` production edits outside `core/contract/`; no `arcade-ledger.json` and no rewiring of `tools/gen-registry.mjs` onto manifests (that is 3.3); no L1 gate runner or CI workflow (3.2); no edits to vendored game sources for the spike; no JSON-Schema library or any new third-party dependency; no `Math.random`/wall-clock in new harness code.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Valid seeded manifest | `games/moon-patrol/manifest.json` | manifest-lint green, exit 0 | no error expected |
| `id` ≠ directory name | fixture | red, citation names field path `id` | exit non-zero |
| Unknown manifest key | fixture | red `unknown key <path>` | exit non-zero |
| `controls.vocab` ≠ 1 | fixture `vocab: 2` | red (v1 pinned; additive future bump gets a new schema row then) | exit non-zero |
| Sim reads undeclared slot | fixture `controls.buttons.nuke`, manifest lacks it | lint red, `file:line:col` | exit non-zero |
| Game defines stateHash | fixture `function stateHash(` / `stateHash:` key | lint red, both halves | exit non-zero |
| `localStorage` / `addEventListener` / `fetch` planted | one per half, incl. bracket/receiver forms | lint red per half | exit non-zero |
| Foreign-style module wrapped | `getState/setState` + device-keyed input + own rng, adapted in-test only | passes conformance through the wrapper: dt pinned, attract hash advances, same seed → same hashes twice | — |
| Wrapper input with extra key | `{controls, extra}` | TypeError — conformance asserts the existing pin holds | throws |

</intent-contract>

## Code Map

- `core/contract/wrapper.ts` -- live harness: `createGameInstance(createSim, seed)`, `SimHooks` (tick/events/snapshot required; attract/autoplay/play optional), single-`controls` enforcement (215–223), dt=1/60 pin (212), wrapper-computed `stateHash` (231–235), `GameControls {vocab,axes,buttons,aim}` (77–82), `GameRegistryEntry` (122–142). Extends, not replaces.
- `core/contract/{index,rng,math,freeze,hash}.ts` -- rng, deterministic math, gate/freeze, canonical serialize + FNV hash; unchanged substrate.
- `core/loop.ts`, `core/containment.ts` -- calling protocol already live: tick→events per tick via `supervisor.invoke`; `guardInstance` wraps every hook; `{controls:{...}}` per instance. Continuity check, no edits expected.
- `ci/lint-bans.mjs` -- L0 bans today (wall-clock + transcendentals sim-only; WebAudio both halves); `halfFiles("sim"|"presentation")` walk; own `scanTokens`. Extend here.
- `ci/lint-bans.test.ts`, `ci/depcheck.test.ts` -- fixture convention: `execFileSync(node, [SCRIPT,"--root",fixtureDir])`, assert exit + citations, plus real-repo-green leg. Copy this shape for manifest-lint tests.
- `ci/depcheck.mjs`, `ci/scan-support.mjs` -- import directions already enforced (Core↛games, sim↛foreign, presentation whitelist); untouched.
- `tools/registry-list.json` + `tools/gen-registry.mjs` -- provisional identity list (header: stands in until ledger, AD-9); reads no manifests. Untouched; parity leg only.
- `games/moon-patrol/` -- no `manifest.json`; hooks already match SimHooks (`sim/index.js:14`); reads `controls.axes.move`, `controls.buttons.{jump,fire}.down`; vendored foreign shapes in `sim/world.js` (`createWorld(opts)`, `getState/setState`) with provenance headers = spike inspiration.
- No manifest schema, validator, or `arcade-ledger.json` exists anywhere yet.

## Tasks & Acceptance

**Execution:**
- `ci/manifest-schema.json` -- NEW declarative field spec: per-field type/bound/enum/requiredness incl. controls vocab rules — machine-readable, consumed by the validator (no JSON-Schema lib).
- `ci/manifest-lint.mjs` -- NEW: walk `games/*/manifest.json`, every game dir must carry one; validate against schema; `--root <dir>` fixture flag; field-path citations; exit 0/non-zero.
- `ci/manifest-lint.test.ts` -- NEW: one leg per matrix row; real-repo-green leg; parity leg: moon-patrol manifest `id`/`seed`/`controls` deep-equal its `tools/registry-list.json` entry.
- `games/moon-patrol/manifest.json` -- NEW seed: values from `tools/registry-list.json` (seed, controls) + authored fields (title "Moon Patrol", `originalYear` 1982, `attribution` from `sim/world.js` provenance header — vendored upstream moonpatrol @49c3519, seam-adapted, not model-authored; `cabinetType` stand-up; `busy` 0.5; `scoreHigherIsBetter` true; `rulesText` "assets/rules.txt"; `buildRef` = earliest commit touching `games/moon-patrol/` via `git log --reverse`).
- `games/moon-patrol/assets/rules.txt` -- NEW: ≤10 short diegetic rule lines (destroy fuel depots, jump/fire, finish the section).
- `ci/lint-bans.mjs` -- extend, sibling to existing no-* rules: no-storage (`localStorage`/`sessionStorage`, both halves), no-window-listeners (`addEventListener`/`removeEventListener` call form, both halves), no-fetch (both halves), no-game-statehash (declaration/property-key form only — wrapper-call `x.stateHash()` stays legal), controls-declared (sim half: every `controls.<cat>.<slot>` read resolves in that game's manifest slot lists).
- `ci/lint-bans.test.ts` -- planted-token red + clean green per new rule, per half where both-halves; real repo stays green (fix any moon-patrol test that trips the listener ban by re-driving it through the contract, not by exempting).
- `core/contract/conformance.ts` + `core/contract/index.ts` re-export -- NEW thin composition over the wrapper: `runConformance(createSim, controls, seed, opts)` — scripted attract→ticks (events-after-tick; observed controls grammar-checked: axis finite ∈[-1,1], button booleans, aim finite {dx,dy}), autoplay twice (same stateHash sequence; first `gameEnded`/`roundBreak` tick recorded; skipped only for `presentationOnly`), attract liveness (hash advances per cycle).
- `core/contract/conformance.test.ts` -- fixture sim pins all checks; a leg runs the real Moon Patrol sim headless to an end state within a generous tick cap.
- `core/contract/foreign-wrap-spike.test.ts` -- spike (AD-2): foreign-style module embedded in the test (`createWorld(opts)`, `getState/setState`, self-driven update, device-key input), thin in-test adapter maps it to SimHooks without touching it; run through `createGameInstance` + guard pins the protocol. Throwaway code stays in test scope.
- `package.json` -- add `"manifest-lint": "node ci/manifest-lint.mjs"`.
- Unit-test every matrix edge case above (covered by the two test files; add rows to them, not new suites).

**Acceptance Criteria:**
- Given a fixture tree with each schema violation class, when `node ci/manifest-lint.mjs --root <fixt>` runs, then each exits non-zero naming the field path; given the seeded Moon Patrol manifest, exit 0.
- Given planted banned tokens and an undeclared `controls` read in fixtures, when `node ci/lint-bans.mjs --root <fixt>` runs, then each is red with `file:line:col`; given the real repo, all of `lint-bans`, `depcheck`, `manifest-lint` exit 0.
- Given the same seed, when `runConformance` runs an autoplay twice, then the stateHash sequences are identical, attract hashes advance per cycle, and a canonical end event fires; the real Moon Patrol sim passes this leg.
- Given an untouched foreign-style module, when wrapped by a thin adapter and driven by the harness, then the full protocol pins (dt, one-field input, events order, wrapper stateHash) hold.
- Integration: consumer Story 3.2's L0/L1 scripts read `ci/manifest-lint.mjs` + `ci/lint-bans.mjs` + `conformance.ts` verbatim and produce the observable effect "red gate = game cannot be placed" (3.2 enforces; this story pins exit codes, citations, and runner results). Consumer kernel seat wiring reads the declared scheme (manifest↔registry-list parity) and produces observable effect: Moon Patrol's tick input contains exactly `axes.move`, `buttons.jump`, `buttons.fire` — pinned in conformance/parity tests.
- Every pinning test gets a `mutation:` line in the same pass (Rule 19).

### Review Findings

Code-review pass (2026-11-30, four layers: blind-hunter, edge-case-hunter, verification-gap, acceptance-auditor; the auditor was re-launched once after a mid-run return). 24 raw rows grouped into 11 root-cause entries: high 0 / medium 3 / low 5 / false 3. All three mediums patched in-pass (Rule 15, in-story, fix-risk low); the lows close at emission; the falses are refuted below. Rule 3 note: story is internal tooling/build pipeline — exempt; its gates are CLI surfaces with real-invocation legs anyway. AD verification: AD-5/AD-7/AD-12 match (the lead's AD-7/AD-12 mutation gate plus the auditor's spine AD-12 field-set diff — the `pinball` enum is already in the spine, the Design-Notes flag is discharged).

Patched (each mutation below observed red, ONLY its leg, reverted byte-identical):
- cr-1 [med, blind-hunter+edge-case-hunter+verification-gap+acceptance-auditor] — the anti-vacuous-green law E8 landed only in manifest-lint: `ci/lint-bans.mjs` exited 0 over a `--root` without `games/` (its `halfFiles` precheck returned `[]`; also the `--root --flag` typo path), and an existing-but-empty `games/` vacuous-greened BOTH gates. Fixed: missing-games and empty-games guards in lint-bans (halfFiles precheck removed), empty-games citation in manifest-lint; three new legs. 3.2's L0 runs both gates over one root — the pair witness leans on this.
- cr-2 [med, blind-hunter+edge-case-hunter] — `listenerHits` bracket-leg exemptions missed two one-character-away forms the header law claims covered: `x["addEventListener"]?.(` (optional CALL after subscript) and `this["addEventListener"](` (keyword receiver; the dot form was already covered by the identifier leg). Undisclosed in the evasion posture. Fixed: bracket leg accepts the `?.(` suffix and a ThisKeyword receiver; fixture lines 8-9, count 8→10.
- cr-3 [med, edge-case-hunter] — controls-declared anchored only identifier-headed chains: `this.controls.buttons.nuke` and `const c = this.controls; c.buttons.nuke` walked green (neither "multi-hop chain" nor "computed member" — outside the disclosed posture). Fixed: ThisKeyword accepted as chain head and as binding RHS head (OO-wrapped vendored games stash controls on `this`); fixture lines 11-13, count 5→7. Real-repo witness green (no `this.controls` in shipped sims).

Closed at emission:
- cr-4 [low, dismissed] — the statehash colon leg's prev-form misses two legal-READ shapes: a destructuring pattern (`const { stateHash: sh } = g` false-REDs a member read; the shorthand destructure staying green is correct-by-design — reads are green) and a bare-identifier ternary (`x ? stateHash : y` — reachable only after binding a bare `stateHash`, itself a banned declaration, so self-limiting). Practically unreachable in game halves; the pattern-vs-literal tell adds matcher complexity. Reopen if: a real game-half fixture or shipped sim carries a `stateHash` destructure or bare-identifier read.
- cr-5 [low, by-design] — the controls matcher anchors on the identifier `controls`, so a game's own object of that name with cat fields false-REDs. The spec's law names the textual pattern (`controls.<cat>.<slot>` reads); the one-hop anchoring posture is Decided-at-implement. By-design.
- cr-9 [low, rejected — spec-edit fix only] — AC 5's integration text enumerates three slots while the shipped pin carries the four-slot declared scheme: already adjudicated (Decided-at-implement; E11/I6 rejected as re-statements); the remaining delta is the frozen AC body's wording — an owner/lead amendment path, not a review patch.
- cr-10 [low, by-design/rejected — spec-edit] — the listener/fetch bans red method-definition shorthand, wider than the spec's "call form" wording, and the E4 rejection paraphrases the spec. The extension is deliberate, safe-side, and disclosed in the header comment; the misquote is spec prose.
- cr-11 [low, dismissed] — `checkScalar`'s one-bound range citation would print `[undefined, …]` — latent; no schema field declares a single bound.

Refuted:
- cr-6 [false] — "two ceilings" (runner cap 40000 vs the test's 30000 pin): provenance checked — 30000 is Story 1.6's measured BOUND_TICKS (spec-1-6 mutation line), 40000 is the runner's own safety stop; neither claims to be the other's law. Cap tuning stays DW-80's.
- cr-7 [false] — the mangled `l0-gates-qa.test.ts` diff header is an artifact of the review staging command (`--no-index` with an absolute path), not the change; the file exists on disk and its pair legs run 2/2.
- cr-8 [false] — the "every matrix row already pinned" overstatement claim: every AC's pinning test carries a demonstrated mutation line in `## Verification` (5+4+9); the cited extras are additional assertions carrying inline mutation notes recorded by the pass that added them.

Followup posture: the spec's named unverified risk (controls-matcher alias-chain escapes, 3.9/3.10 exposure) stands; this pass closed two adjacent undisclosed forms (cr-2/cr-3) and the cap/parity ambiguities stay deferred (DW-80).

## Spec Change Log

## Review Triage Log

Implement-stage review (four parallel layers: blind hunter, edge-case hunter, verification-gap, intent-alignment), triaged in stage on 2026-11-30. 37 findings total: verdicts high 0 / medium 16 / low 14 / false 7; routed patch 26 / defer 2 / reject 9. No intent_gap, no bad_spec, no HALT.

**Patched (all mutations re-observed against the patched code, reverted byte-identical):**
- B4, E3, V5, V6, I2 — the no-game-statehash matcher missed declaration forms and false-RED'd legal READs: `const/let/var stateHash =` and generator `function* stateHash(` escaped (the scanner lexes `*` as AsteriskToken), and the colon-key leg fired on ternaries — `cond ? instance.stateHash : null` (a wrapper-hash read) was red (probe fixture confirmed). Fixed: `statehashDeclarationHits` now binds FunctionKeyword, AsteriskToken-after-FunctionKeyword, and Const/Let/Var prev-forms, and the `stateHash:` key test requires a non-member link (`!isMemberLink(prev)`); member reads stay green. Fixtures: new `games/shbind` red file (const + generator, count 3→5), ternary added to the green fixture. The class-method-shorthand residual stays the recorded posture (Design Notes).
- B2, B3, E5 — the controls-declared matcher was UNANCHORED (any chain access named axes/buttons/aim became a candidate): `w.state.aim.target` and `save.buttons.reset` on plain game-state/save objects false-RED'd (probe fixture confirmed exit 1), while `const { buttons } = input.controls; buttons.nuke` escaped entirely. Fixed: new `controlsChainHeads` pass binds one-hop controls bindings — an identifier bound to a `controls`-ended chain (`const c = input.controls`) and cat maps destructured out of one (shorthand and renamed `{ buttons: b }`, the BINDING name recorded) — and the walk checks cat accesses only after the chain reaches the controls object; moon-patrol's aliased reads (`games/moon-patrol/sim/index.js:69-78`) stay the real-repo witness. Fixtures: renamed-destructure red leg (count 4→5), destructure + unanchored cat fields added to the green fixture. Multi-hop alias chains and computed member names stay the disclosed Epic 3 data-flow posture (comment records it).
- E1, E2 — listener CALL-form escapes: `el.addEventListener?.(` and `window?.["addEventListener"](` walked green (the ban covered direct and plain bracket-call forms only). Fixed: `listenerHits` tolerates the optional-chain call in both legs; fixture lines 6-7 cited, count 6→8.
- B6, E7 — assetPath traversal: the pattern's comment law claimed "no `..` escape" but the character class admitted `rulesText: "assets/../outside.txt"`. Fixed: a segment check (`value.split("/").includes("..")`) with a field-path citation, plus a new red leg.
- B8, E6 — the twin autoplay check compared `endTick` and `endEvent.type` only: a run pair ending at the same tick/type with a different canonical payload (the score-payload class) walked green. Fixed: the end comparison now includes `canonicalSerialize(payload)` (undefined payloads strict-equal, no throw); new payload-only-drift fixture leg.
- E8, E9, E10 — manifest-lint robustness: a root without `games/` exited 0 (a WRONG `--root` = vacuous green); an unknown pattern name in the schema crashed on `PATTERNS[spec.pattern].test`; `--root` with no value crashed on `path.resolve(undefined)`. Fixed: missing-`games/` red-cites the walk root; unknown pattern names field-cite; `--root` without a value exits 2 with a usage line (same guard mirrored into `ci/lint-bans.mjs` for sibling posture). Two new legs.
- B7, E12 — the seed-parity comment claimed "the manifest is the single source of the seed, and gen-registry consumed it" — gen-registry reads `tools/registry-list.json` today (3.3 rewires it); the comment now states the drift-pin posture until then.
- B1 — the lint-bans header claimed presentation/** "is scanned for ONE rule only" — stale since this story bound the family rules to both halves; header and the clean-fixture test comment corrected.
- B11 — the containment spike comment claimed "crossing its self-heal twice" — 40 guarded ticks cross the 24-tick foreign run's heal ONCE (heal at guarded tick 25); comment corrected with the arithmetic.
- V2 — `ConformanceReport.protocolPins` was a hard-coded literal `true` (type-pinned: `{ dtFixed: true; controlsOnlyInput: true }`) and its 4 asserts were structurally unfalsifiable (Rule 19). Removed the field and all 4 asserts (conformance.ts, conformance.test.ts, foreign-wrap-spike.test.ts); the runner's protocol PROBES (throw-on-pin-failure) and the direct wrapper-pin legs carry the pin. Mutation: stub `wrapper.ts:212` dt check (`if (false)`) → 8/9 conformance legs red; revert.
- V3 — dead filter: `calls.filter((c) => c === "tick:BAD")` could never be non-empty (the wrapper throws before a BAD tag is ever recorded); removed along with the fixture's unreachable ternary tag.
- V4 — missing mutation notes: added to the wrapper-pin legs (dt, single-field input) and the spike quarantine leg (containment `live()` rethrow posture).
- V1 — label overclaim: `observedSlotPaths` was documented as "the seat-wiring witness: the sim sees exactly its declared scheme" — it witnesses what the runner DELIVERED, not what the sim dereferences. Interface, comments, and test messages now say "delivered-scheme witness"; the read side is named as the lint-bans `no-undeclared-controls-read` witness.
- B5 — docs/game-authoring.md called `attractSoundPath` "the optional manifest field" — spine AD-12's manifest field set has no such field and the shipped gate rejects it as an unknown key (it lives on the provisional registry entry today). Doc sentence corrected per AGENTS.md's spine-wins rule (spine vs doc disagreement → the doc gets fixed).

Combined lint-bans mutation run (the three matcher fixes lifted together in one pass): each of the three fixture legs reddens on its own citation/count, reverted byte-identical — recorded in Verification below.

**Deferred (2 — frontmatter `deferred:`):** AGENTS.md loop-command row for the new gate (agent-instruction files are owner-only in an unattended stage); the ~34s real-sim conformance-leg cost (3.2 gate-design scale question, not a 3.1 defect).

**Rejected, with grounds:**
- E4 (fetch method-shorthand red as false-positive) — the `{ fetch() {} }` shorthand is banned by design, symmetric with the listener shorthand the spec names; a game half defining a method named `fetch` is the safe-side red, no fixture contradicts a real use.
- E11 and I6 (4-slot scheme vs the AC's three-name enumeration) — Decided-at-implement records the ruling (the AC's own parity leg and the vendored sim force `start` in; the enumeration is shorthand for "exactly the declared scheme"). Rejected as re-statements of a recorded decision.
- I1 (schema notes pin the value grammar "informally") — at L0 the manifest carries only NAMES; the value grammar has no values to validate there, and it is enforced where values exist (`conformance.ts`, AD-7's designated L1 site). Not a gap.
- I3, I4, I5, I7, I8 — matrix-row, guard-placement, spike-scope, over-exercise, and message-shape observations: each verified already satisfied by the shipped pins (rows covered; guards run under both loop and `npm test`; the spike module is embedded in-test per the spec's Code Map; extra pins and message wording cost nothing).

**Followup recommendation (set):** 16 patched mediums ≥ 2 → `followup_review_recommended: true`. Named unverified risk: the rewritten controls matcher's one-hop aliasing still has disclosed escapes (multi-hop alias chains, computed member names, cat maps moved through more indirection) — no Epic 3 pinball/aim-heavy game (3.9/3.10) exercises them yet; L1 grammar checks are the runtime backstop.

## Design Notes

Governing ADs: AD-1, AD-2, AD-3, AD-4, AD-5, AD-6, AD-7, AD-8, AD-11, AD-12, AD-14, AD-15, AD-16, AD-18.

Extend, don't copy: new lint rules extend `ci/lint-bans.mjs`'s existing no-* rule shape and scanner; `ci/manifest-lint.test.ts` reuses the lint-bans `--root` fixture + real-repo-green convention; `conformance.ts` composes the existing wrapper rather than re-implementing protocol checks.

Consumes: `core/contract/wrapper.ts` (live harness), `ci/depcheck.mjs` (import bans stay there), `tools/registry-list.json` (parity only).
Consumed-by: 3.2 (L0 = these two scripts + schema; L1 orchestrates `conformance.ts`), 3.3 (Registration validates written manifests against `ci/manifest-schema.json`; ledger replaces the parity leg), 3.5 (`rulesText`/`attribution` feed Instruction Cards), 3.9/3.10 (pipeline proof games), 3.15 (sealed-build reuses the ban vocabulary).

Decided in-stage:
- Seed Moon Patrol's manifest here, before the Registration skill (3.3): 3.2's per-game L0 needs a real manifest, and the skill doesn't exist yet. AD-12's "written by the skill" governs steady-state edits; the seed is one-shot, pinned green, and drift-guarded by the registry-parity leg — no hand-editing after.
- `cabinetType` enum includes `pinball` per this story's AC (epics.md), one value wider than AD-12's parenthetical; the spine's Pinball rows already anticipate manifest-registering tables. Flag for the lead: Rule-20 spine row amendment to AD-12 in the same bookkeeping commit.
- Hand-rolled validator over a declarative `ci/manifest-schema.json` — no JSON-Schema library (a new third-party dependency would need escalation anyway; gen-registry's hand shape-validation is the sibling precedent).
- `busy` is a number ∈ [0,1]; seed value 0.5 (no measured basis; scheduler use is 3.9's; trivially reversible).
- `conformance.ts` lands now so 3.2's gate stays a thin orchestrator (gate mechanics live in scripts, not skills).

Decided at implement (2026-11-30):
- The integration AC's enumeration "exactly `axes.move`, `buttons.jump`, `buttons.fire`" is shorthand for "exactly the declared scheme"; the AC's own parity leg (manifest controls deep-equal `tools/registry-list.json`, which declares `start`) and the vendored sim force the declared set to be `{axes.move, buttons.start, buttons.jump, buttons.fire}`. Observed-scheme pins land on the four-slot scheme; dropping `start` would break parity with the pre-existing provisional registry and the sim's coin-start semantics.
- Button value grammar is `{down, pressed}` per spine AD-7 (spine wins over this spec's "button booleans" shorthand per AGENTS.md); `ci/manifest-schema.json` notes and `conformance.ts` grammar checks carry it.
- `no-game-statehash` binds the matrix's two planted forms (declaration, property key); a class-method shorthand is lexically identical to a legal wrapper call at scan depth — same disclosed evasion posture as the existing WebAudio/wall-clock rules, chased by the Epic 3 data-flow pass.

## Verification

**Commands:**
- `npm run typecheck` -- (loop) exit 0
- `node ci/lint-bans.mjs` -- (loop) exit 0, real repo green
- `node ci/depcheck.mjs` -- (loop) exit 0
- `node ci/manifest-lint.mjs` -- (loop) exit 0, seeded manifest green
- `node --test "core/contract/**/*.test.ts" "ci/**/*.test.ts" "tools/gen-registry.test.ts" "tools/registry-e2e.test.ts"` -- (loop) all pass
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/` -- (loop) registry byte-unchanged (generator untouched)
- `npm test` -- (once) full suite green
- `npm run build` -- (once) build clean

Shared surfaces: `ci/lint-bans.mjs` rule set (its real-repo-green assertion now covers the extended set); `tools/registry-list.json` (unchanged; new parity leg reads it alongside the manifest); `generated/game-registry.ts` (must stay byte-identical). Every test added or changed passes on a fresh environment, in either order.

**Matrix Test Audit (implement pass):** every I/O matrix row is covered by a test that ran and passed in the verification output — rows 1-4 by `ci/manifest-lint.test.ts` legs (valid-seeded green, id≠dir, unknown-key top+nested, `vocab: 2`); row 5 by the controls-declared red leg in `ci/lint-bans.test.ts`; row 6 by the stateHash red leg; row 7 by the storage/listener/fetch red legs (both halves, incl. bracket/receiver/alias/destructure forms); rows 8-9 by `core/contract/foreign-wrap-spike.test.ts` leg 1 and `core/contract/conformance.test.ts` wrapper-pin leg.

**Review-pass hardening (2026-11-30, all green in the final verification run):** row 5 gains a renamed-cat-map-destructure red leg plus unanchored-cat-field green legs; row 6 gains const-binding and generator red legs plus a ternary-read green leg; row 7 gains optional-chain listener red legs; rows 1/4-class gate hardening gains assetPath-traversal, missing-`games/` (anti-vacuous-green), and `--root`-usage legs; the row-8 twin determinism pin now also compares the canonical end-event payload (new payload-drift leg). Final run: 116/116 loop tests, 589/589 full suite, all L0 scripts exit 0, registry byte-unchanged, build clean.

**Mutations demonstrated (Rule 19; each applied → red → reverted byte-identical):**
- mutation: remove `"matchesDir": true` from the `id` field in `ci/manifest-schema.json` → `id not equal to the directory name is red, citing the id field path` (`ci/manifest-lint.test.ts`) red (AC 1)
- mutation: empty `FETCH_NAMES` in `ci/lint-bans.mjs` → `fetch forms go red in BOTH halves...` (`ci/lint-bans.test.ts`) red (AC 2)
- mutation: disable the twin `stateHashes[t]` comparison in `core/contract/conformance.ts` → `twin nondeterminism reddens...` (`core/contract/conformance.test.ts`) red (AC 3)
- mutation: make the embedded foreign module's `update()` a no-op in `core/contract/foreign-wrap-spike.test.ts` → `AD-2 spike: the foreign-wrapped game passes full contract conformance` red (Dead Machine throw) (AC 4)
- mutation: rename `fire` to `zap` in `games/moon-patrol/manifest.json` controls → `parity: the moon-patrol manifest agrees with its tools/registry-list.json entry` (`ci/manifest-lint.test.ts`) red AND `node ci/lint-bans.mjs` exits 1 citing `controls.buttons.fire` undeclared (`games/moon-patrol/sim/index.js:75:19`) (AC 5, the parity + delivered-scheme witness)

Review-pass mutations (against the patched code; each reverted byte-identical — verified by file compare against the pre-mutation copy):
- mutation: drop the `!isMemberLink(prev)` guard from the statehash colon leg, disable the cat-map destructure binding in `controlsChainHeads` (`&& false`), and strip the optional-chain tolerance from `listenerHits` — one pass, three legs red at once, each attributable to its own fixture → `game-declared stateHash forms...` (green ternary leg), `sim-half controls reads...` (count 5→4), `addEventListener/removeEventListener...` (count 8→6) in `ci/lint-bans.test.ts` (AC 2)
- mutation: remove the `..`-segment check and the missing-`games/` else-leg from `ci/manifest-lint.mjs` → `asset paths that traverse upward...` and `a root without a games/ directory...` (`ci/manifest-lint.test.ts`) red — the second shows the vacuous-green exit 0 the guard prevents (AC 1)
- mutation: drop the `canonicalSerialize(payload)` term from the twin end comparison in `core/contract/conformance.ts` → `twin END-EVENT payload divergence reddens even when the hash sequences match` (`core/contract/conformance.test.ts`) green-passes and its `assert.throws` reddens (AC 3)
- mutation: stub the wrapper's dt pin (`wrapper.ts:212` → `if (false)`) → `the wrapper pins the runner probes...` and every `runConformance` leg red (8/9 in `core/contract/conformance.test.ts`) — the runner probes the pin rather than reporting it (AC 3, AC 4)

**QA pass (2026-11-30).** Gap hunt: AC3/AC4 and every I/O-matrix row already had executed, mutation-witnessed pins (implement + review passes) — none re-demonstrated. Nine unpinned halves found and closed: the schema's ONE optional field (`presentationOnly` — no fixture anywhere carried it, so an AD-8 museum-class manifest could false-red at L0 unnoticed), the nonEmpty law, the duplicate-slot law, the file-level JSON-shape law (half-written JSON; a JSON array), the `rulesText` asset's EXISTENCE + the <=10-line law (the gates validate the path SHAPE only — no tier resolved the bytes), the lint-bans mirror of the `--root` usage guard (the E10 sibling posture had no leg on this side), `runConformance` reached through the `core/contract/index.ts` public surface (3.2's gate imports it that way; nothing did), and the L0 gate PAIR over one game tree (schema-gated manifest IS the controls whitelist — pair-green; and a manifest-only slot rename reddens exactly one gate, once, cited at the read — the pair-level "red gate = game cannot be placed" witness). QA test files: `ci/l0-gates-qa.test.ts` (NEW, QA — 2 legs), `ci/manifest-lint.test.ts` (QA, 5 legs), `ci/lint-bans.test.ts` (QA, 1 leg), `core/contract/conformance.test.ts` (QA, 1 leg). Verification: loop command 125/125 (+9 QA, +0.4 s — no added real-sim legs, per the deferred cost note); `npm test` 598/598; typecheck 0; all three L0 gates 0; registry byte-unchanged; the five story test files green REVERSED 55/55 and the new pair file green standalone.

**Mutations demonstrated (QA pass; each applied -> red observed -> reverted, `git diff --exit-code` clean):**
- mutation: delete `presentationOnly` from `ci/manifest-schema.json` fields -> `QA: presentationOnly is the one optional field...` (`ci/manifest-lint.test.ts`) red, ONLY it (AC 1)
- mutation: delete the `nonEmpty` branch from `checkScalar` in `ci/manifest-lint.mjs` -> `QA: empty title/attribution trip the nonEmpty law...` red, ONLY it (AC 1)
- mutation: disable the seen-set duplicate check in `checkStringArray` in `ci/manifest-lint.mjs` -> `QA: a duplicate slot in a declared list is red...` red, ONLY it (AC 1)
- mutation: delete the `isPlainObject(doc)` guard in `ci/manifest-lint.mjs` -> `QA: a manifest that is not valid JSON...` red, ONLY it (the array cascades eleven missing-required citations instead of the file-level citation) (AC 1)
- mutation: rename `games/moon-patrol/assets/rules.txt` -> `QA: the manifest's rulesText asset exists...` red, ONLY it — every shipped gate stays green over the move, so this read is the existence witness (AC 1)
- mutation: delete the `--root` value guard from `ci/lint-bans.mjs` -> `QA: --root without a value exits 2...` red, ONLY it (the script dies on `path.resolve(undefined)` — crash exit 1 != usage exit 2) (AC 2)
- mutation: delete the `runConformance` value export from `core/contract/index.ts` -> `core/contract/conformance.test.ts` fails at module load (missing named export) — every other file imports `./conformance.ts` directly and stays green: why the re-export was unpinned (AC 5)
- mutation: repoint `manifestControls`' manifest path in `ci/lint-bans.mjs` -> `QA: one game tree passes BOTH L0 gates...` red (manifest-lint green, lint-bans reddens every declared read) and `QA: a manifest-only slot rename...` red (count 3 != 1); collateral reds: the pre-existing controls-fixture leg and the real-repo witness — the shared manifest-read path, a law change (AC 5)
- mutation: drop the `controlsDeclaredHits` wiring from the lint-bans legs -> `QA: a manifest-only slot rename...` red (the drift walks through BOTH gates green); the pair-green leg stays green — its discriminator is the other mutation; collateral reds: the pre-existing controls-fixture leg (AC 2/AC 5)

**Code-review pass patches (2026-11-30).** Three in-story mediums patched (cr-1/cr-2/cr-3, see Review Findings). Final run after the patches: typecheck 0; `node ci/lint-bans.mjs`, `node ci/depcheck.mjs`, `node ci/manifest-lint.mjs` exit 0 (real repo green under the widened matchers — no shipped sim uses `this.controls`); loop test command 128/128 (+3 legs); registry byte-unchanged; `ci/l0-gates-qa.test.ts` pair legs stay 2/2 over the new guards.

**Mutations demonstrated (code-review pass; each applied -> red observed on its own leg -> reverted, both scripts verified byte-identical against the pre-mutation backup):**
- mutation: remove the missing-games guard from `ci/lint-bans.mjs` (halfFiles keeps its `[]` precheck) -> `a root without a games/ directory is red...` (`ci/lint-bans.test.ts`) red, ONLY it — the run exits 0 over nothing (cr-1)
- mutation: disable the empty-games guard in `ci/lint-bans.mjs` (`if (false && ...)`) -> `a root whose games/ holds no game directories is red...` red, ONLY it (cr-1)
- mutation: disable the empty-games push in `ci/manifest-lint.mjs` -> `a root whose games/ exists but holds no game directories is red...` (`ci/manifest-lint.test.ts`) red, ONLY it (cr-1)
- mutation: drop the bracket-leg ThisKeyword receiver, and separately the optional-call-after-subscript tolerance (two passes) -> `addEventListener/removeEventListener call forms...` red, ONLY it, each pass (fixture lines 8-9 walk green, count 10→9) (cr-2)
- mutation: reject ThisKeyword heads in `controlsDeclaredHits` and `controlsChainHeads` -> `sim-half controls reads outside the manifest's declared slots go red...` red, ONLY it (fixture lines 12-13 walk green, count 7→5) (cr-3)

## Auto Run Result

Status: done
Blocking condition: none

Implemented on branch ARC-1-epic3 from baseline 8d9ccdd; one local finalize commit (no push — push is the lead's). All ACs landed: `ci/manifest-schema.json` + `ci/manifest-lint.mjs` + tests, the completed L0 ban set in `ci/lint-bans.mjs` (storage, listeners incl. optional-chain calls, fetch, game-declared stateHash incl. const/generator forms, manifest-anchored controls-declared), `core/contract/conformance.ts` (+ index re-export, tests incl. the real-Moon-Patrol end-state leg), the AD-2 foreign-wrap spike (4 legs), Moon Patrol's seeded `manifest.json` + `assets/rules.txt`, the package.json `manifest-lint` script, and the docs/game-authoring.md attractSoundPath correction (spine-wins).

Findings breakdown: 37 review findings — high 0 / medium 16 / low 14 / false 7; routed patch 26 / defer 2 / reject 9. No intent_gap, no bad_spec, no HALT, no clarification escalation. `followup_review_recommended: true` (16 patched mediums ≥ 2): unverified risk named in the Review Triage Log — the controls matcher's disclosed one-hop aliasing escapes (multi-hop chains, computed member names) have no exercising game yet until 3.9/3.10; L1 grammar is the backstop.

Verification outcomes (final pass, post-review): `npm run typecheck` exit 0; `node ci/lint-bans.mjs`, `node ci/depcheck.mjs`, `node ci/manifest-lint.mjs` exit 0 (real repo green); loop test command 116/116 pass; `node tools/gen-registry.mjs && git diff --exit-code -- generated/` byte-unchanged; `npm test` 589/589 pass; `npm run build` clean. Nine mutation demonstrations applied/reverted byte-identical (five implement-pass, four review-pass, listed under Verification).

Residual risks: the recorded disclosed evasion posture (alias chains, computed members, class-method stateHash shorthand) rides the Epic 3 data-flow pass; the ~34s real-sim leg cost and the AGENTS.md command row are deferred (frontmatter `deferred:`) for the lead.
