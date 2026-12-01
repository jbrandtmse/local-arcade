---
title: 'The ledger and Registration — a Game joins by Manifest alone'
type: 'feature'
created: '2026-12-01'
status: 'done'
baseline_revision: '47e5d1bf845ec533d4c30141a9ab65ef57f9d31d'
baseline_commit: '47e5d1bf845ec533d4c30141a9ab65ef57f9d31d'
review_loop_iteration: 0
followup_review_recommended: true
context:
  - 'docs/game-authoring.md'
warnings: ['oversized']
deferred:
  - summary: >-
      The registration ladder is circular for a second game: l1-gate reds unless the game
      already has an entry in generated/game-registry.ts, and that entry is now emitted ONLY
      from ledger winners — append needs l1 green, the row needs append.
    evidence: |-
      Verified by code reading: ci/l1-gate.mjs:103-107 and :173-176 require a generated-registry
      entry for the game; tools/gen-registry.mjs derives entries only from arcade-ledger.json
      winners; tools/ledger-append.mjs runs l1-gate inside the ladder BEFORE appending. The
      moon-patrol bootstrap passed only because the committed registry already carried it under
      the byte-unchanged law, and every append fixture hides the seam by pre-planting a stub
      registry that already contains the game. This story's ledger inbox was empty and the
      intent's Approach scopes this story's registration act to the bootstrap; the fix (a
      candidate-registry staging stage in the append tool, or a convention-path fallback in
      l1-gate for unregistered candidates) is design work owned by 3.9/3.10, which the spec's
      Consumed-by line already names as proof-game registrants through this pipeline.
    location: >-
      ci/l1-gate.mjs:173-176 + tools/ledger-append.mjs:60-65
    severity: medium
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

### Review Findings (cr 2026-12-01 — 4 layers, 17 raw rows → 12 entries after grouping; high 0 med 2 low 10; unresolved_high_med 0)

- `[medium]` `[patch]` **the validator's CLI self-guard fails open on a linked invocation path** — `tools/ledger-validate.mjs:181` compared `pathToFileURL(path.resolve(process.argv[1]))` against `import.meta.url` (realpath-resolved by Node); invoked through a junction/symlink path the comparison misses, `main()` is skipped, and the script **exits 0 with no output — the build's tamper gate validates NOTHING**. Reproduced on this machine (`mklink /J` → `node <junction>\tools\ledger-validate.mjs --root <repo>` → exit 0, no report) before the fix, green after. PATCHED: guard compares through `realpathSync`; pinning leg added to `tools/ledger-validate.test.ts` ("invoked through a linked (junction/symlink) path…"), mutation demonstrated in the Verification ledger below. fix-risk low; in-story. (source: edge-case-hunter)
- `[medium]` `[routed→DW-83 occurrence, owner 3-9]` **two unrecorded facets of the second-game admission path** (same root cause as DW-83 — occurrence appended by=cr, not re-filed): (a) the DW-80 L1-budget pre-flight step in `docs/game-authoring.md` §8 is mechanically unreachable before registration — `ci/l1-gate.mjs:173-176` reds for a game with no generated-registry entry and entries derive only from post-append ledger winners, so game #2 cannot complete the authoring checklist, not merely the append; (b) post-append, nothing regenerates `generated/game-registry.ts` — the build chain runs the validator, not `gen-registry`, and the append tool (FR-8-pinned to touch only the ledger) and the registration skill (one command) deliberately do not; the doc's "the room places your cabinet. That's the install." overclaims until the loop-command regen+commit lands in 3.9's admission design. fix-risk high (design work); footprint in-epic. (source: blind-hunter + edge-case-hunter + acceptance-auditor + verification-gap)
- `[low]` `[patch]` **`docs/game-authoring.md` §1 tree comment still reads "written by the Registration skill"** — contradicts §7/§8 and the delivered skill split; the same root cause the implement pass patched at §7 and the schema note, this site was missed. PATCHED to "written by the metadata skill". fix-risk low; in-story. (source: acceptance-auditor)
- `[low]` `[by-design owner=3-3]` the metadata skill's `buildRef = git rev-parse HEAD` mis-stamps when the game's code landed in an EARLIER commit (the review-pass caveat covers only the not-yet-committed case; moon-patrol was stamped via `git log --reverse`). The fix fights the spec's own task line (which orders `git rev-parse HEAD`) and the `ci/ci-config.test.ts` `/git rev-parse HEAD/` byte pin; stamping correctness is 3.13's audit surface, already in Residual Risks. spec-bound. (source: blind-hunter)
- `[low]` `[reject]` the thinness pin's field loop (`ci/ci-config.test.ts:240`) omits `id`/`seed`/`busy`/`controls` (dropping them from the skill's list keeps the pin green — the frontmatter strings satisfy `includes`). Refuted as a defect: the schema gate holds the observable completeness law and its executed acceptance leg is pinned; verification-gap independently rejected the same shape. (source: blind-hunter)
- `[low]` `[reject]` the append tool pays the full gate ladder before validating the existing ledger (tamper refuses after seconds, not instantly). A naive reorder BREAKS the bootstrap — `validateLedger` reddens on a missing ledger while append legally CREATES it (`tools/ledger-append.mjs:80-83`); harm is seconds on a tampered history, no pin binds the order. (source: blind-hunter)
- `[low]` `[reject]` the new tools silently ignore unknown flags / stray positionals (`--rot` typo → validates cwd). Every pre-existing gate script shares this `indexOf` posture (`ci/manifest-lint.mjs:21`, lint-bans, gen-registry's `--cwd/--out`) and the spec orders the new tools to follow those exact conventions — the claim is true but indicting the 3.1/3.2-era convention, not this story's code. (source: blind-hunter)
- `[low]` `[wontfix-theoretical owner=3-3]` the append tool relays a failed child START as `killed by null` (`res.error` unhandled, `tools/ledger-append.mjs:72-75`). Real only if a `ci/` script is deleted/corrupted; the exit stays non-zero and the ledger stays untouched either way — wording only. (source: edge-case-hunter)
- `[low]` `[reject]` the implement triage-log arithmetic is off by one against its own summary ("rejected 15" vs 14 rows) — the fix is an edit to the spec under review (skill rule rejects); the lead's `cr_complete` entry should carry this CR's counts. (source: blind-hunter)
- `[low]` `[lead-owned, not ledgered]` `cycle-log-epic-3.md` provenance fields for 3.3: `qa_complete spawn_at=` empty; `dev_complete spawn_at=10:13:58Z` ≠ implement `stage_spawned 10:04:08Z`. Verified true; the reviewer is forbidden cycle-log writes (the kit's own run-state) — reported to the lead. (source: blind-hunter)
- `[low]` `[routed→DW-79 occurrence, owner burndown]` `AGENTS.md` staleness beyond the known loop-command row: it still claims "Still no CI workflow (lands Epic 3…)" although `.github/workflows/ci.yml` landed at 3.2. DW-79 occurrence appended (by=cr). (source: blind-hunter + verification-gap)
- `[low]` `[DW-28 occurrence appended]` the DW-28 reopen condition ("Epic 3 registration lands a manifest legend carrier") is sighted at this story: `tools/registry-list.json` deleted, `core/seat.test.ts` re-anchored to the manifest. Trailer appended for the lead's adjudication; entry stays terminal until the gate acts. (source: acceptance-auditor)

Layers run: blind-hunter, edge-case-hunter, verification-gap, acceptance-auditor (4/4; protocol check clean — HEAD unchanged, tree byte-identical after all layers).

## Spec Change Log

## Review Triage Log

### 2026-12-01 — Review pass
- verdicts: 25 findings — high 0, medium 6, low 10, false 9, maybe-false 0
- findings:
  - `[medium]` `[patch]` the metadata skill stamps `buildRef` via `git rev-parse HEAD`, which is the introducing commit only when HEAD is the first commit touching `games/<id>/` — for a game whose files are not yet committed it stamps the pre-game commit — PATCHED: skill step 2 gained the ordering caveat (run after the game's code lands; if uncommitted, the orchestrator commits first, then stamp); the `ci/ci-config.test.ts` pin byte (`/git rev-parse HEAD/`) preserved and the suite re-ran green.
  - `[medium]` `[patch]` `docs/game-authoring.md` §7 and the `ci/manifest-schema.json` buildRef note still attribute Manifest authoring/stamping to the Registration skill, contradicting the delivered skill split — PATCHED: both now name the metadata skill (grouped with the intent-alignment attribution row below — same root cause); the spine's AD-12 wording lag is recorded as a residual risk for the lead (DW-79 family).
  - `[low]` `[patch]` the metadata skill's collection list omits the optional `presentationOnly` — a museum game authored strictly from the list passes the schema gate yet reddens at L1 for the missing `autoplay()` hook — PATCHED: step 1 now names the optional field with its reason; thinness pins unaffected.
  - `[low]` `[reject]` a malformed kebab `--game` exits 1 (red-gate code) where the skill's verdict law reads every non-zero as a gate refusal — not worth fixing: the outcome is identical (game not placed), exit-2 semantics are reserved for flag/value usage errors by the convention law, and the suite leg at `tools/ledger-append.test.ts` blesses exit 1 for the kebab CLI law.
  - `[low]` `[reject]` the build tier never re-checks `manifest.id === row.gameId` or seed presence, only the winner hash — not worth fixing: the intent enumerates the build validator's laws (monotonic rows, winner-hash match, one winner per id) and id-matching is manifest-lint's law inside the registration ladder; post-registration id drift redds the winner hash; the check would add a law the intent did not enumerate.
  - `[low]` `[reject]` re-registering an unchanged game appends a content-duplicate rev row — not worth fixing: the second-registration leg blesses it by design, and it is the ONLY green multi-append path — any manifest edit reddens the pre-append winner-hash law — changed-manifest rows are 3.8's `refurbished` flow (Never-list).
  - `[low]` `[reject]` the manifest-read catch and `res.status === null` branches in the append tool have no pinned legs — not worth fixing: both are unreachable in every demonstrated flow (a green manifest-lint leg has already read that exact file; no flow signal-kills a child), and legs for unreachable defensive branches are complexity beyond a direct fix.
  - `[low]` `[reject]` `tools/gen-registry.mjs` keeps its pre-existing `--cwd`/`--out` pair whose values silently fall back — not worth fixing: the `--root`/usage-exit-2 convention law binds the NEW `tools/` scripts; gen-registry's interface predates this story and its legs pin it; re-posturing is churn outside the story.
  - `[low]` `[patch]` the new suites leak their `mkdtemp` fixture trees on every run — PATCHED: `runAt` deletes fixture roots in `tools/ledger-validate.test.ts`; exit-time sweeps remove every `fixtureTree`/`fixtureRoot` tree in the append and gen-registry suites (registry-e2e's cleanup law).
  - `[low]` `[patch]` a non-string `gameId` reaches the validator's winner-manifest loop and `path.join` turns the clean row-indexed red into a TypeError stack — PATCHED: `typeof` guard in `tools/ledger-validate.mjs` plus a pinning claim; mutation (guard deleted) reddened the leg 12/13, guard re-applied, suite 13/13.
  - `[false]` `[reject]` the winner Manifest can be swapped mid-run in gen-registry — refuted: the validator's read and the winner re-read are consecutive SYNCHRONOUS operations in one script run; no concurrent writer exists anywhere in the repo's flows.
  - `[false]` `[reject]` the Manifest can be edited during the append tool's tens-of-seconds l1 leg — refuted: the registration skill runs exactly one append command in the foreground; no flow invokes a second writer during it.
  - `[false]` `[reject]` two concurrent append runs clobber the ledger — refuted: single-actor CLI; the proposed guards guard state never demonstrated reachable.
  - `[medium]` `[patch]` two of the four always-on ladder steps (manifest-lint, depcheck) had no distinguishing red witness — PATCHED: two new refusal legs (`schema-invalid Manifest`, `AD-2 node:util import escape`), each with its step as the sole red; mutation (both steps dropped from the ladder) reddened exactly those two legs 10/2, all other legs green; suite 12/12.
  - `[false]` `[reject]` the appended row's `manifestRef` is never proven re-hashed once a history exists (a copied-prev-ref mutation stays green) — refuted: `tools/ledger-append.mjs:83-91` validates the existing ledger BEFORE hashing/appending, so any manifest edit between appends reddens the winner-hash law and refuses the append — no reachable append can write a row for an edited manifest at this story's surface; copied-vs-recomputed refs are behaviorally identical, and the fresh-hash-at-refurbish pin is 3.8's (`refurbished` op is Never-listed here).
  - `[medium]` `[patch]` AC6's skill-thinness pin in `ci/ci-config.test.ts` had no demonstrated red recorded, and the loop sweep does not run that file — PATCHED: demonstration recorded below (skill law deleted → thinness pin red 9/10, restored, 10/10); the file runs under the once-per-story `npm test` (689/689).
  - `[medium]` `[defer]` the second game can never mechanically reach the L1 leg (l1-gate needs a generated-registry entry; the registry derives only from ledger rows; append needs l1 green) — deferred to 3.9/3.10 (spec's Consumed-by): the bootstrap used a pre-committed entry under the byte-unchanged law and this story's inbox was empty; recorded in frontmatter `deferred:` with the settling evidence.
  - `[low]` `[patch]` the REAL-repo validator leg hard-codes exactly-one-row repo state (`!stdout.includes("rev 2")`) and would false-red at the first legitimate second registration — PATCHED: the leg now pins moon-patrol as a live rev-1 winner within the live list, honest for future growth.
  - `[false]` `[reject]` bootstrap provenance ("never hand-written") rests on consistency witnesses only — refuted as a defect: the process requirement was met at run time (the append tool executed on the real repo, recorded in `## Verification`), and no tree-level witness of a process is mechanically constructible; a hand-inserted row with a correct hash is indistinguishable BY DESIGN, with 3.13's report-ingest the audit surface.
  - `[medium]` `[patch]` the authorship attribution contradicts at the very surface the diff edits — the docs line and schema note vs the delivered skills, and the spine's AD-12 title ("written by the Registration skill") vs the lead-ruled split (grouped with the docs/schema row above; same root cause) — patched there; the spine wording is lead-owned and flagged as residual.
  - `[false]` `[reject]` the sim-path home law moved from an input check to a convention — refuted: the intent's own row-shape pin (rows carry no paths) forces this; the reviewer concedes the pin compels it; existence stays enforced at build.
  - `[false]` `[reject]` asset presence flipped from declared-path death to convention-path silence — refuted: no authored asset path exists any more to mistype (paths derive from the ledger id); the skip posture is pinned with the 3.9 proof-games rationale.
  - `[false]` `[reject]` "the room's game presence is a function of the ledger" has no room-tier witness — refuted: the intent's Never list defers Layout/placement to 3.4; the registry seam is the only presence surface this story may witness.
  - `[low]` `[patch]` the re-anchored source pins in `core/seat.test.ts` carry no `mutation:` lines (AC8 wording) — PATCHED: mutation clauses added to all three manifest-source assertions.
  - `[false]` `[reject]` the drift gate named as the witness is an operator command no test runs — refuted: the intent names that very command; AC5's mutation line demonstrates it exits 1 on a one-byte template change, and the in-suite byte-identity round-trip leg agrees.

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

**Implement-pass mutation ledger (2026-12-01 — one demonstrated red per AC pinning test; every mutation reverted via `git restore` and confirmed `git diff --exit-code` clean against the staged implementation):**
- AC1: mutation: drop the `ci/l1-gate.mjs` step from the ladder in `tools/ledger-append.mjs` → the "L1 cap overrun refuses" leg green-passes (row lands, ledger created) — leg red (10/1). Reverted.
- AC2: mutation: neuter the winner `manifestRef` re-hash (`if (false && …)`) in `tools/ledger-validate.mjs` → the "manifest tamper" leg green-passes — leg red (13/1). Reverted.
- AC3: mutation: replace the dense-seq law (`row.seq !== i + 1`) with bare strictly-increasing in `tools/ledger-validate.mjs` → the "hand-inserted rows redden" leg green-passes (seq gap accepted) — leg red (13/1). Reverted.
- AC4: mutation: neuter the `removed`-winner skip in `tools/gen-registry.mjs` → the "a removed winner emits nothing" leg green-passes (id rides the registry) — leg red (15/1). Reverted.
- AC5: mutation: one byte of the emission template (`- do not edit` → `-  do not edit`) in `tools/gen-registry.mjs` → the drift-gate command `node tools/gen-registry.mjs && git diff --exit-code -- generated/` exits 1 (regenerated module diverges from the committed module) — command red; `generated/` restored via `git checkout`. Reverted.
- AC6: mutation: make the append also write `core/append-stamp.ts` after the row lands in `tools/ledger-append.mjs` → the scratch-git "registration changes only arcade-ledger.json" leg finds the Core offender — leg red (10/1). Reverted.
- AC7: mutation: hash the raw manifest BYTES instead of canonical JSON in `manifestRef()` in `tools/ledger-validate.mjs` → the CRLF-immunity leg reds, plus every canonical-planted leg (5/13) — the raw-hash posture breaks all planted refs at once, which is the witness. Reverted.
- AC6 (second pinning test — review pass): mutation: delete the `arcade-ledger.json` mention from the never-edit law in `.claude/skills/registration/SKILL.md` → the "metadata + registration skills stay thin orchestrators" leg in `ci/ci-config.test.ts` reds (9/10 pass) — thinness law restored, suite re-ran 10/10. (The loop sweep never executes this file; the once-per-story `npm test` does.)
- Review-pass ladder witnesses: mutation: drop BOTH the `ci/manifest-lint.mjs` and the `ci/depcheck.mjs` steps from the ladder in `tools/ledger-append.mjs` → exactly the two new per-step refusal legs green-fail (10 pass / 2 red: with the steps gone the ladders GREEN and both fixtures' rows land) — `git restore`d, suite 12/12.
- Review-pass validator guard: mutation: delete the `typeof row.gameId !== "string"` guard in `tools/ledger-validate.mjs`'s winner-obligation loop → the row-shape leg's non-string claim reds (12/13 pass) with the TypeError stack replacing the citation — guard re-applied byte-identically, suite 13/13.
- Tree discipline (post-review, final): loop sweep 71/71 pass, 0 skipped; `ci/ci-config.test.ts` 10/10; `node tools/ledger-validate.mjs` GREEN (1 winner, moon-patrol rev 1); drift gate byte-identical; `ci/l1-gate.mjs` GREEN (endTick 5843 / budget 11686); `npm run typecheck` exit 0; `npm test` 689/689 pass 0 fail; `npm run build` chain GREEN (ledger-validate → vite → sealed-check dist GREEN).

**QA-pass additions (2026-12-01 — (QA); gap hunt on the implement ledger's unverified risks — no re-implementation):**

Files extended (legs added to existing siblings, no new suites):
- `tools/ledger-append.test.ts` (QA): +2 legs — (a) the DW-83 boundary witness: a green-shaped fixture whose committed `generated/game-registry.ts` does NOT carry the game is refused at the l1-gate step (`generated/game-registry.ts has no entry for this game`), ledger never created — the honest evidence of the circularity today, for 3.9/3.10's admission design to start from (does NOT fix the deferral); (b) the registration skill's quoted command extracted verbatim from `.claude/skills/registration/SKILL.md` and EXECUTED with cwd = a scratch fixture root (the skill's own no-`--root` posture): exit 0, row lands, the success verdict the skill promises to relay is the tool's actual stdout — the headless limit of the skill probe (host judgment — ordering, verbatim quoting — stays unproven until an executed host, 3.9's).
- `ci/manifest-lint.test.ts` (QA): +1 leg — the metadata skill's acceptance command extracted verbatim from `.claude/skills/metadata/SKILL.md` and EXECUTED from the authored root (same posture): a valid Manifest greens the exact invocation the skill shows. Same headless-limit note.
- Mutation-comment honest updates (no behavior change): `tools/gen-registry.test.ts` and `tools/ledger-validate.test.ts` highest-wins and missing-ledger pins gained QA mutation clauses (see ledger) — their lines were present but the red had never been observed.

QA-pass mutation ledger (each applied → observed red → `git restore` → `git diff --exit-code` byte-identical to the QA baseline; none repeats an implement-pass mutation):
- QA-DW-83 leg: mutation: delete the `red.push` in `ci/l1-gate.mjs`'s no-registry-entry branch (the walk vacuous-greens the unregistered game) → the ladder completes, the row lands, the leg greens-open → leg red (13/1 pass). Reverted.
- Registration-skill-command leg: mutation: drift the quoted flag in `.claude/skills/registration/SKILL.md` `--game` → `--id` → the flag-equality pin reddens (the tool would answer its own skill's command with a usage exit 2) → leg red (13/1). Reverted.
- Metadata-skill-acceptance leg: mutation: rename the quoted script in `.claude/skills/metadata/SKILL.md` `ci/manifest-lint.mjs` → `ci/manifest-check.mjs` → the path-verbatim pin reddens → leg red (18/19). Reverted.
- Highest-wins at validation (line existed, red never observed): mutation: drop `winners.set` in `validateLedger`'s higher-revision branch (first row wins) → the validator highest-wins leg + the removed-winner collateral + the gen-registry emission highest-wins leg reddened (11/13 validator, 13/15 gen-registry). Reverted.
- Missing-ledger tamper posture (line existed, red never observed): mutation: delete the `existsSync` guard in `validateLedger` (missing ledger falls into the JSON reader, citation loses its tamper wording) → validator missing-ledger leg 12/13 + gen-registry missing-ledger leg 14/15 red. Reverted.
- Build-chain shape (line existed, red never observed): mutation: drop the `node tools/ledger-validate.mjs` lead from `package.json` `build` → `ci/ci-config.test.ts` build-shape leg red (9/10). Reverted.

CR-pass mutation (2026-12-01 — review patch, (cr); each applied → observed red → restored → `git diff` unchanged against the patched tree):
- Validator CLI self-guard (new pinning leg, review patch): mutation: revert `tools/ledger-validate.mjs:187` to the raw-path comparison (`pathToFileURL(path.resolve(process.argv[1]))`, no `realpathSync`) → the "invoked through a linked (junction/symlink) path" leg greens-open (exit 0, empty report — the tamper gate validating nothing on a junction path is the observed pre-fix behavior, reproduced with `mklink /J` before the fix) → leg red (13/14). Restored; suite 14/14, real-repo junction run now reports GREEN, gen-registry suite 15/15 against the patched import.

Tree discipline (QA final): forward + reverse sweep of the seven touched suites 82/82 both orders, 0 skipped; `npm test` 692/692 (689 implement + 3 QA legs — all discovered by the default `node --test` glob, Rule 8); `node tools/ledger-validate.mjs` GREEN (1 winner, moon-patrol rev 1); depcheck / lint-bans / manifest-lint exit 0; drift gate `gen-registry && git diff --exit-code -- generated/` byte-identical; `npm run typecheck` exit 0; every mutation reverted, `git diff --exit-code` confirmed byte-identical against the QA baseline; real-repo `node ci/l1-gate.mjs` GREEN (moon-patrol endTick 5843 / budget 11686, seed 1982 from the Manifest). Not re-run (owned by the lead's once-per-story per the dispatch): `npm run build`.

## Auto Run Result

Status: done
Blocking condition: none

**Summary:** AD-9's registration record exists: `arcade-ledger.json` at the repo root carries the moon-patrol rev-1 row produced by RUNNING `tools/ledger-append.mjs` on the real repo (full gate ladder, bootstrap never hand-written). `tools/ledger-validate.mjs` is the single validator (row law, dense seq, per-id strictly-increasing revision, canonical-JSON `manifestRef` match for live winners, `--root`/usage-2/citation conventions) — imported by the rewired `tools/gen-registry.mjs`, which now derives the game list from ledger winners with seed/controls from the winner's Manifest and all paths by convention; `tools/registry-list.json` is deleted and its three test readers re-anchored. `tools/ledger-append.mjs` is the first machine consumer of the 3.2 verdict: child-process gate ladder, ledger untouched on any non-zero, `registered`-only. The `metadata` and `registration` skills landed as thin orchestrators with machine-checked thinness pins; the build chain now leads with the validator. The review pass (four layers, 25 findings) patched 9 entries, deferred 1, rejected 15.

**Files changed:**
- `arcade-ledger.json` — NEW: moon-patrol rev-1 row, produced by the append tool.
- `tools/ledger-validate.mjs` — NEW: the one ledger validator (+ review-pass non-string-gameId guard).
- `tools/ledger-append.mjs` — NEW: gate-ladder orchestration; append only on a fully green ladder.
- `tools/gen-registry.mjs` — rewired: ledger winners → entries; seed/controls from the winner Manifest; convention paths; `removed` winners emit nothing; emission bytes unchanged.
- `tools/registry-list.json` — DELETED.
- `tools/ledger-validate.test.ts` — NEW, 13 legs incl. real-repo bootstrap witness (loosened to per-id law) and the non-string-id claim; fixture-tree cleanup.
- `tools/ledger-append.test.ts` — NEW, 12 legs incl. per-step ladder witnesses and the scratch-git FR-8 leg; fixture-tree cleanup.
- `tools/gen-registry.test.ts` — re-anchored to ledger input; removed/highest-wins/tamper legs; fixture-tree cleanup.
- `ci/ci-config.test.ts` — skill-thinness pins for metadata/registration + build-chain shape pin.
- `ci/manifest-lint.test.ts`, `core/seat.test.ts` — reader re-anchors (manifest ↔ generated entry); seat source pins gained mutation clauses.
- `ci/manifest-schema.json` — buildRef note now credits the metadata skill.
- `package.json` — `build` = `node tools/ledger-validate.mjs && vite build && node ci/sealed-check.mjs`.
- `.claude/skills/metadata/SKILL.md`, `.claude/skills/registration/SKILL.md` — NEW thin orchestrators (metadata gained the buildRef ordering caveat + `presentationOnly` in review).
- `docs/game-authoring.md` — ledger flow; §7 attribution follows the skill split.
- `generated/game-registry.ts` — regenerated byte-identically (unchanged in the diff; drift gate green).

**Review findings breakdown:** 25 findings — high 0, medium 6, low 10, false 9, maybe-false 0. Patched (9 entries: 4 medium, 5 low): buildRef ordering caveat; docs/schema attribution; `presentationOnly` in the skill's list; fixture-tree cleanup; validator non-string-id guard; two per-step ladder refusal witnesses; AC6 thin-pin mutation demonstration recorded; REAL-repo leg de-snapped to the per-id law; seat mutation clauses. Deferred (1, medium): the second-game ladder circularity (l1-gate needs a committed registry entry the ledger-only generator can only emit after append) — frontmatter `deferred:`, owned by 3.9/3.10. Rejected: 9 `false` rows (three TOCTOU/concurrency shapes — synchronous single-actor scripts, no concurrent writer exists; the manifestRef-rehash witness — unreachable because the pre-append validator reddens any drift; bootstrap-provenance, convention-forced sim-home, convention-path assets, 3.4-deferred room surface, operator-command drift gate) and 5 `low` rows (kebab exit-code conflation — identical outcome, blesses exit 1 in-suite; build-tier id/seed check — beyond the intent's enumerated validator laws; unchanged re-register — spec-blessed and the only green multi-append path; unreachable defensive branches; pre-existing gen-registry CLI posture).

**Follow-up review recommendation: TRUE** — first pass patched 4 medium entries (threshold: ≥2). Named unverified risks: both skills' thinness pins are text-tier only — no executed host runs the skills until 3.9/3.10 drive them; and the deferred l1-gate bootstrap circularity means NO second game has ever passed the real ladder end-to-end — a follow-up review should re-audit the registration pipeline once 3.9's proof-game admission design lands. Patched by verdict: medium 4, low 5.

**Verification performed:** every loop command green — `npm run typecheck` exit 0; depcheck / lint-bans / manifest-lint / ledger-validate exit 0; drift gate (`gen-registry && git diff --exit-code -- generated/`) byte-identical; l1-gate GREEN (seed 1982 from the Manifest, gameEnded tick 5843 / budget 11686); loop sweep 71/71; `ci/ci-config.test.ts` 10/10; once-per-story: `npm test` 689/689, `npm run build` chain GREEN. Mutation ledger: ten demonstrated reds (AC1–AC7 plus AC6's second pin, the two ladder-step witnesses, and the validator guard), each reverted with the tree confirmed clean against the index.

**Residual risks:** the spine's AD-12 still titles the Manifest "written by the Registration skill" — the docs and schema now follow the lead-ruled metadata/registration split while the spine wording lags (lead-owned, DW-79 family); AGENTS.md's loop-command row ages again (this story adds `node tools/ledger-validate.mjs` — lead-owned); sealed-check rides every real-repo registration because `dist/` exists (intentional contract-test posture); `buildRef` stamping correctness is nowhere mechanically enforced (format-checked only) — 3.13's report-ingest is the audit surface.
