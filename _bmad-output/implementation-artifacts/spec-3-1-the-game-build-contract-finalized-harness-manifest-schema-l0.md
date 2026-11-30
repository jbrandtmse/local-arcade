---
title: 'The Game-build contract, finalized — harness, Manifest schema, L0 rules'
type: 'feature'
created: '2026-11-30'
status: 'ready-for-dev'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - 'docs/game-authoring.md'
warnings: ['oversized']
deferred: []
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

## Spec Change Log

## Review Triage Log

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

## Auto Run Result

Status: ready-for-dev
Blocking condition: none
