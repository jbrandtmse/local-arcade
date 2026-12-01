---
title: 'The ledger and Registration — a Game joins by Manifest alone'
type: 'feature'
created: '2026-12-01'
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

**Problem:** The registration record AD-9 mandates does not exist: `tools/registry-list.json` is still the provisional carrier the registry generator reads, the Manifest has never been committed end-to-end, and nothing mechanical refuses a red gate — the pipeline still rides hand-carried facts and git order, which AD-9 forbids as the arcade's order record.

**Approach:** Create `arcade-ledger.json` at the repo root as the strictly append-only registration history with `tools/` validate + append mechanics; rewire `tools/gen-registry.mjs` to consume the winning revision per id plus the winning Manifest; land the `metadata` and `registration` skills as thin orchestrators over the existing gate scripts and the append tool; register moon-patrol through the tool as the bootstrap row — never hand-written.

## Boundaries & Constraints

**Always:** Ledger rows carry exactly `{gameId, seq, revision, manifestRef, op ∈ registered|refurbished|removed}` — strictly append-only, highest revision per id wins, `seed` lives only in the Manifest (AD-9). `tools/` validates the ledger at every build: monotonic rows, winner-hash match, one winner per id (AD-9/AD-11). `manifestRef` is a content hash of the Manifest (AD-9) computed over its canonical JSON form, so a CRLF/LF checkout difference never false-reds (the epic-context hermeticity law). Registration refuses a red gate mechanically: the append tool runs the gate ladder present today (manifest-lint, lint-bans, depcheck, l1-gate; sealed-check only when `dist/` exists — same posture as the contract-test skill) and touches nothing on any non-zero exit (FR-17; L2 joins at 3.7). Skills contain no gate logic (spine Structural Seed); new `tools/` scripts follow the `--root`/usage-exit-2/anti-vacuous-green/citation conventions. The generated registry stays byte-identical for moon-patrol across the rewiring — the drift gate is the witness. Every pinning test gets a `mutation:` line in the same pass (Rule 19).

**Never:** no Layout/placement function, aisle lint, or slot-fill (3.4); no Instruction Card generation (3.5); no refurbish/remove flows (3.8 — the validator accepts the op vocabulary, the append tool emits `registered` only); zero edits to `core/` production files (this story's own FR-8 claim); no hand-edit of `generated/` or of ledger rows — the ledger changes only through `tools/ledger-append.mjs`; no CI workflow edits (ledger-validate rides the existing `build` chain that CI already runs); no LLM calls (AD-18); no AGENTS.md edit (lead-owned, DW-79 family).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| append green fixture | scratch tree: fixture game + valid manifest + green gate legs (fixture root carries its own generated registry + budgets, shaped like `ci/l1-gate.test.ts`'s fixtures — executed scripts, never mocks) | `node tools/ledger-append.mjs --game <id> --root <fixt>` exit 0; ledger created with `{gameId, seq:1, revision:1, manifestRef:64-hex, op:"registered"}`; manifest bytes unchanged | — |
| red gate refuses | fixture with one red leg (lint-red sim, or cap overrun with no canonical end event) | non-zero exit, the script's citations relayed; ledger byte-identical (absent stays absent) — red gate = cannot be placed | exit non-zero |
| manifest tamper | registered game, manifest content changed with no new row | `node tools/ledger-validate.mjs` red citing the gameId and hash mismatch | exit non-zero |
| hand-inserted ledger | rows with non-monotonic seq, duplicate (gameId,revision), or two winner rows for one id at equal revision | validator red with row-indexed citations | exit non-zero |
| removed winner | registered rev1 + planted `removed` rev2 (fixture) | validator green; generated registry omits the id (no import, no entry) — the room's game presence is ledger-driven through the registry seam | — |
| highest revision wins | registered rev1 + planted refurbished rev2 whose manifest content matches rev2's manifestRef | registry entry reflects rev2's Manifest (seed/controls from rev2's manifest bytes) | — |
| CRLF checkout | manifest materialized CRLF (fixture writes `\r\n`) | validator green — the canonical-JSON hash matches regardless of checkout line endings | — |
| missing / empty ledger | validator over a root with no `arcade-ledger.json` | red with citation (build tamper posture) — never vacuous green; a root with an empty ledger validates green with zero winners (the 1.1 empty-registry posture) | exit non-zero |
| end-to-end zero-Core | scratch git repo, registration run for a fresh fixture game | row appended; `git status` shows changes ONLY in `arcade-ledger.json` + `games/<id>/`; depcheck green — adding a Game changes zero Core files (FR-8) | — |
| real-repo bootstrap | moon-patrol registered via the append tool on the real repo (full gate ladder, l1-gate ~35 s in its own call) | ledger carries the moon-patrol rev1 row; `gen-registry` regenerates byte-identical; validator green | — |

</intent-contract>

## Code Map

- `tools/gen-registry.mjs` (323) — the rewire target: reads `tools/registry-list.json` (:18-34) — the header's "stands in for the ledger until Epic 3" (:2-3) retires here. Keep the whole validation/emission discipline: strict unknown-field law (:227-239), kebab id (:36), simPath-under-`games/<id>/sim/` law (:64-67), sorted byte-stable emission (:246, :274-318), `localName` collision guard (:255-265), `relSpec` (:268-272), impulse/attractSound embed blocks (:105-224).
- `tools/registry-list.json` — DELETE (3.2's Code Map named this story as its replacement). Its readers are shared surfaces every one must be re-anchored, not dropped: `ci/manifest-lint.test.ts:291-309` (parity legs + shipped-manifest content pins), `core/seat.test.ts:183-197` (the authored-source seed/vocab pin), `tools/gen-registry.test.ts:325-345` (asset→list→embed chain pin).
- `generated/game-registry.ts` — current emitted shape for the byte-unchanged witness (one entry, seed 1982, embedded attractSound). Consumers prove the registry is the room's game-presence seam: `core/main.ts:114,383` (`attachGameEntries`), `core/room/cabinets.test.ts:707`, patron scheduler suites.
- `ci/manifest-lint.mjs` + `ci/manifest-schema.json` — reused verbatim by the append tool's gate ladder (`--game` scoping exists since 3.2); conventions to copy for the new tools: usage exit 2, anti-vacuous-green guards, field-path citations.
- `ci/l1-gate.mjs` — gate-leg callee; reads seed from the manifest, sim factory from the root's generated registry — fixture roots for the append tests mirror `ci/l1-gate.test.ts`'s fixture shape.
- `.claude/skills/contract-test/SKILL.md` — the thin-orchestrator shape the two new skills follow (5-step ladder, exit-code relay, body-law posture pinned by `ci/ci-config.test.ts`'s skill-thinness legs); Registration is the first machine consumer of its verdict (3.2 Design Notes).
- `core/room/slot-config.ts` — authored Wall Slot config with revision id: the ledger's OTHER consumer is Story 3.4 (layout pure function), not this story.
- `games/moon-patrol/manifest.json` — bootstrap subject; `buildRef` `15749fb2…` stays.
- `tools/gen-registry.test.ts` — `fixtureRoot()`/`expectFailure()` fixture convention to reuse for the two new tool suites; its shipped-embed chain leg re-anchors.
- `package.json` — `build` becomes `node tools/ledger-validate.mjs && vite build && node ci/sealed-check.mjs` (AC "validates the ledger at every build"; CI already runs `npm run build`, so no workflow edit); `ci/ci-config.test.ts` reads the script list — audit its legs for build-shape assumptions.
- `docs/game-authoring.md` — the registry-list carrier description (:147 area) updates to the ledger flow; §8 gate vocabulary stays.

## Tasks & Acceptance

**Execution:**
- `tools/ledger-validate.mjs` — NEW: validates the repo-root ledger at build — exact row key set, kebab `gameId`, `seq` strictly increasing from 1, `revision` strictly increasing per id with no duplicate (gameId,revision), op ∈ the three-value vocabulary, `manifestRef` 64-hex sha256; one winner per id (highest revision); winner row's `manifestRef` equals sha256 of the canonical (recursively key-sorted) JSON of `games/<id>/manifest.json`; a `removed` winner is legal (its id simply has no live manifest obligation). Export `validateLedger(root)` so `gen-registry` imports it — one validator, never two. Usage exit 2, anti-vacuous-green guards, row-indexed citations.
- `tools/ledger-append.mjs` — NEW `--game <id> [--root]`: child-process gate ladder mirroring contract-test's five steps (sealed-check only if `dist/` exists); ANY non-zero → exit citing the failing step, ledger untouched (never created, never rewritten). On green: append `{gameId, seq: last+1, revision: per-id max+1, manifestRef, op:"registered"}` — emits only `registered` in this story; byte-stable serialization (2-space JSON, LF), existing rows never rewritten.
- `arcade-ledger.json` — NEW at repo root with the moon-patrol row, produced by RUNNING the append tool on the real repo (bootstrap included — never hand-written).
- `tools/gen-registry.mjs` — rewire input: ledger → `validateLedger` → winning row per id; `removed` winners emit nothing; per live winner read `games/<id>/manifest.json` for `seed`/`controls` (AD-9 sole seed source) and derive paths by convention: `games/<id>/sim/index.js`, `games/<id>/presentation/adapter.js`, `games/<id>/assets/impulse-mapping.json`, `games/<id>/assets/attract-sound.json` (optional assets skipped when absent) — all existing home/existence laws stay enforced; moon-patrol's emitted bytes must not move.
- `tools/registry-list.json` — delete.
- `tools/ledger-validate.test.ts` + `tools/ledger-append.test.ts` — NEW: one leg per I/O row; fixture trees + scratch git repo for the end-to-end leg (hermetic config like `ci-config.test.ts`'s glue legs: identities, `GIT_CONFIG_GLOBAL`/`GIT_CONFIG_SYSTEM` pointed away, cleaned in `finally`); real-repo witness legs (moon-patrol registered, validator green); every pinning leg gets its `mutation:` line in the same pass.
- `tools/gen-registry.test.ts` — fixtures re-anchored to ledger input; new legs: removed winner emits nothing, planted rev2 wins over rev1, planted manifest-hash tamper dies pre-emission; the existing law legs survive the rewiring unchanged.
- `ci/manifest-lint.test.ts` — the parity legs re-anchor: registry-list is gone, so parity becomes manifest ↔ generated-entry (mutation lines rewritten honestly — pins re-anchored, not deleted).
- `core/seat.test.ts` — seed/vocab authored-source pin re-anchors to `manifest.json` (the manifest IS the authored source now; the entry↔manifest equality law stays pinning).
- `.claude/skills/metadata/SKILL.md` — NEW thin skill: collect the Manifest's metadata (title, originalYear, attribution, cabinetType, seed, busy, controls, scoreHigherIsBetter, rulesText), write `games/<id>/manifest.json`, stamp `buildRef` from `git rev-parse HEAD` (AD-12), then `node ci/manifest-lint.mjs --game <id>` as acceptance; no gate logic of its own.
- `.claude/skills/registration/SKILL.md` — NEW thin skill: given a game id, run `node tools/ledger-append.mjs --game <id>` and relay its verdict verbatim ("red gate = game cannot be placed → nothing was appended"); never edit a game, a gate script, `generated/`, or the ledger to make it pass.
- `package.json` — `build` chain gains `node tools/ledger-validate.mjs` at the front.
- `docs/game-authoring.md` — registration flow described (manifest → gate → ledger append); registry-list references updated.
- Unit-test every matrix edge case (covered by the named suites; add legs to siblings, not new suites).

**Acceptance Criteria:**
- Given a fixture green game tree, when `node tools/ledger-append.mjs` runs, then exit 0 and the ledger row carries `{gameId, seq 1, revision 1, manifestRef == sha256(canonical manifest JSON), op:"registered"}`; given one red gate leg, then non-zero and the ledger is byte-identical or still absent — Registration refuses a red gate mechanically, the first machine consumer of the 3.2 verdict (FR-8, FR-17).
- Given the real repo, when `node tools/ledger-validate.mjs` runs, then exit 0 with moon-patrol as its single winner and a matching hash; when the manifest's content changes without a new row, then red citing the drift (tamper-detectable, AD-9).
- Given planted ledgers (non-monotonic seq, duplicate revision pair, split winner), then validator red with citations; missing ledger file → red; empty ledger → green with zero winners (no vacuous green either way).
- Given a planted `removed` winner, then the generated registry omits that id while the validator stays green — the room's presence is a function of the ledger, not git order (AD-9, AD-11).
- Given the rewired repo, when `node tools/gen-registry.mjs && git diff --exit-code -- generated/` runs, then exit 0 — moon-patrol's entry byte-identical with seed/controls sourced from the Manifest; `tools/registry-list.json` gone and its three test readers re-anchored (pins survive, honestly retargeted).
- Given the metadata + registration skills, then neither body contains gate logic (body-law pins per the contract-test precedent), and the executed scratch-repo end-to-end leg changes only `arcade-ledger.json` + `games/<id>/` — zero Core files (FR-8), depcheck green.
- Given a CRLF-materialized manifest, then the winner hash still matches — the hash law is content-addressed, checkout-line-ending immune (the 3.2 fresh-check lesson).
- Every pinning test gets a `mutation:` line in the same pass (Rule 19).

## Spec Change Log

## Review Triage Log

## Design Notes

Governing ADs: AD-9 (the ledger law — row shape, append-only, highest-wins, manifestRef, seed-only-in-manifest), AD-11 (build consumes winners), AD-12 (Manifest skill-written, buildRef stamped, schema unchanged), AD-8 (gate layers present; refusal; L2 joins 3.7), AD-1 (the zero-Core claim; CI depcheck proves direction), AD-18 (deterministic tooling, zero tokens), AD-13 (skills live in the monorepo), AD-20 (rides the existing per-push cadence — no workflow edit needed), AD-10 (placements' ledger input named here; consumer 3.4).

Ledger inbox (Rule 17): `LEDGER slice 3-3-…` returned no entries — nothing to address or decline. Lead note: this story adds a loop command (ledger-validate), so AGENTS.md's loop-command row ages again — same root cause as DW-79 (owner=burndown); the plan files nothing, an occurrence line is the lead's.

Integration ACs (Rule 1/2): introduces `arcade-ledger.json`, `tools/ledger-validate.mjs`, `tools/ledger-append.mjs`, metadata + registration skills. In-story consumers: `tools/gen-registry.mjs` reads winners and emits the room's game list (observable effect: a `removed` winner vanishes from `gameRegistry`, so `attachGameEntries` instantiates no game for it); the build chain executes the validator. Placements: no consumers in this story — the first consumer is Story 3.4 (layout as pure function of ledger + slot config; today's single authored cabinet placement in `core/room` stays authored data until then). Consumed-by: 3.4 (placement), 3.5 (Instruction Cards from winner Manifest attribution), 3.8 (refurbish/remove flows through the same append mechanics), 3.9/3.10 (proof games register through this pipeline), 3.13 (report-ingest validates revisions against known ledger revisions). Consumes: `ci/manifest-lint.mjs` + schema (3.1), `ci/lint-bans.mjs` + `ci/depcheck.mjs` (3.1/3.2), `ci/l1-gate.mjs` + `ci/l1-budgets.json` (3.2) — exercised verbatim as child processes, never re-implemented.

Extend, don't copy: `gen-registry` imports `validateLedger` from `ledger-validate.mjs` (one validator); the append tool orchestrates the ci/ scripts rather than duplicating any check; the new skills mirror `contract-test`'s SKILL.md shape and its thinness-pin posture; the new tools copy only the `--root`/usage/exit-2/citation conventions.

Decided in-stage:
- `manifestRef` = sha256 over the canonical JSON form (parse → recursive key sort → stable stringify) — a raw-bytes hash would false-red across CRLF/LF checkouts (the 3.2 fresh-check law); content drift and tamper are what the hash must catch, formatting churn is not content.
- Source paths are derived by convention (sim `games/<id>/sim/index.js`, adapter `presentation/adapter.js`, assets `assets/*.json`): ledger rows and Manifests carry none (AD-9/AD-12); the convention is already spine-pinned for audio assets and enforced by gen-registry's home laws.
- The append tool enforces the gate ladder itself so refusal is a tool-tier tested property (Rule 3 CLI evidence), not skill prose; the skills stay thin.
- `seq` is global strictly-increasing from 1; `revision` per-id from 1; validator pins both. Missing ledger at validate = red (tamper posture); append creates it (bootstrap); empty ledger = green, empty registry.
- op vocabulary: validator accepts all three values now; append emits `registered` only — refurbish/remove flows land at 3.8 without a schema change.
- The 3.1 manifest↔registry-list parity legs retire their reason (the manifest becomes the generator's direct source); the equality law survives re-anchored manifest↔generated-entry.
- AC-mandated instruction files: `metadata`/`registration` SKILL.md under `.claude/skills/` are ordered by this story's plan line and the spine's Structural Seed (five Game Factory skills) — deliverables, not unrequested instruction edits; FLAG for the lead to record the ruling (3.2's contract-test precedent).

## Verification

**Commands:**
- `npm run typecheck` -- (loop) exit 0
- `node ci/depcheck.mjs` -- (loop) exit 0, the new `tools/*.mjs` import nothing banned
- `node ci/lint-bans.mjs` -- (loop) exit 0
- `node ci/manifest-lint.mjs` -- (loop) exit 0
- `node tools/ledger-validate.mjs` -- (loop) exit 0, real repo green
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/` -- (loop) registry byte-unchanged across the rewiring
- `node ci/l1-gate.mjs` -- (loop) exit 0, moon-patrol inside budget (~35 s — own call)
- `node --test "tools/**/*.test.ts" "ci/manifest-lint.test.ts" "core/seat.test.ts"` -- (loop) new + re-anchored suites pass
- `npm test` -- (once) full suite green (fits one call, ~2–3 min measured at 3.2)
- `npm run build` -- (once) ledger-validate + vite + sealed-check green in the chain

Shared surfaces: `tools/registry-list.json` DELETED — readers `ci/manifest-lint.test.ts`, `core/seat.test.ts`, `tools/gen-registry.test.ts` all re-anchored (Rule 19: update every test asserting the old shape); `generated/game-registry.ts` byte-unchanged law (drift gate + embed pins); `arcade-ledger.json` new at repo root (validator, append, bootstrap witness read it); `package.json` `build` chain shape (`ci/ci-config.test.ts` reads the script list — audit its legs). Every test added or changed passes on a fresh environment, in either order.

## Auto Run Result

Status: ready-for-dev
Blocking condition: none
