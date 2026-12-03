---
title: 'Lifecycle: refurbish and remove rows, never move a Cabinet'
type: 'feature'
created: '2026-12-03'
status: 'done'
baseline_revision: '8a63d51ea3d21b54cebb71b04ddc0f90baabe99c'
baseline_commit: '8a63d51ea3d21b54cebb71b04ddc0f90baabe99c'
review_loop_iteration: 0
followup_review_recommended: true
context: []
warnings: ['oversized']
deferred:
  - 'The "score scale" half of the CAP-11 legacy rule has no machine-representable form in any contract artifact (AD-12 Manifest schema, ledger row shape, PB record): this story pins the scoreHigherIsBetter half only; a scale change that keeps direction is undetectable. Resolution candidates (optional Manifest semantics token = AD-12 amendment, spine-level; or author discipline) parked under ## Clarification Needed. location: ci/manifest-schema.json + core/storage.ts; severity: med.'
---

<intent-contract>

## Intent

**Problem:** The ledger vocabulary has always carried `refurbished`/`removed` (AD-9), but every tool emits only `registered` rows — the lifecycle half of FR-16 has no writer, no gate posture, and no pin. DW-86 records the live hole: `validateLedger` does not tie op history, so a `refurbished` row for an id that is not standing falls through the fill scan and claims a FRESH slot — a relocation smuggled through op history. The CAP-11 legacy-Personal-Best rule also has no mechanism: `core/storage.ts` stores bare `{initials, score}` with one unwired global direction flag.

**Approach:** Extend the one append tool with `--op <registered|refurbished|removed>` (default `registered`, existing flows byte-unchanged); tie op history in the one validator (a `refurbished`/`removed` row requires the id standing at its moment — refuse, not replace); make the layout-lint candidate row op-aware; give the registration skill thin refurbish/remove verbs; stamp the Personal Best's earned direction into the PB record so a direction-flipping refurbish marks old bests legacy at runtime. Removal then flows through the existing live-winner filter in all three generators — no new placement law is written; never-move stays structural in `layoutRoom`.

## Boundaries & Constraints

**Always:** `tools/ledger-append.mjs` is the ledger's only writer; row shape stays the five keys `{gameId, seq, revision, manifestRef, op}` (the tool header:16 promise — "land at 3.8 without a schema change"); op vocabulary stays the fixed three; any red leg = ledger byte-unchanged (refuse, never partial); a refurbish of a standing id keeps its slot via `layoutRoom`'s standing "kept" branch (core/room/layout.ts:346) — never-move is structural, not checked; removal must succeed even for a lint-red/Faulted game (candidate-scoped ladder legs skipped for `removed`); the existing validator precheck keeps re-hashing live-winner manifestRefs, so the departing build's files stay on disk until the `removed` row lands; PB continuity keys on `(visitorId, stable gameId)` (AD-16); deterministic tools, CRLF-tolerant, zero new dependencies.

**Never:** no code path moves a placed Cabinet (no relocation API exists or gets built); never hand-edit `arcade-ledger.json`; no new ledger keys, no fourth `RefusalReason`; no `core/` edit *for* a game's lifecycle operation (the AC's zero-Core law — the Core changes here serve the PB-continuity law, not the ops); no invented Manifest field for "score scale" (parked); no recording finalization (full sealing is Story 3.11, per the epic AC's own parenthetical); no planning-artifact edits; zero LLM.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Refurbish happy | standing id, edited `games/<id>/manifest.json`, `--op refurbished` | full gate ladder; row `{…op:"refurbished"}`; replay shows SAME slot (`kept` — claims nothing); PBs keep working | red leg → nothing appended (existing law) |
| Refurbish not standing (DW-86) | id never registered, or previously removed | append REFUSES before the ladder, citation names the op-history tie; ledger bytes unchanged | exit 1 |
| Planted refurbish-first history | tampered `arcade-ledger.json` | `validateLedger` error cites seq/gameId → layout-lint + append all red | build tier reddens |
| Removal happy | standing id, files present | history-tier ladder (depcheck + layout-lint with `removed` candidate → slot `released`); next regen: no registry entry, no placement, no card for the id | red leg → ledger untouched |
| Removal of a Faulted game | its Manifest is lint-red | still appendable — candidate-scoped legs (manifest-lint, lint-bans, character-lint, l1, sealed/L2) are skipped for `removed` | n/a (by design) |
| Removal not standing | id absent from history | refuse, symmetric with refurbish | exit 1, ledger bytes unchanged |
| Removal after dir deleted | `games/<id>/` gone, winner still `registered` | validator precheck reddens (live winner's manifestRef cannot re-hash) — row first, then delete | exit 1 with citation |
| Re-register after removed | `registered` row for a departed id | legal: fill law may reclaim the freed slot (ascending index) — reclaim is fill, not relocation | n/a |
| Refurbish flips `scoreHigherIsBetter` | stored PB stamped with old direction | rebuild: PB marked legacy in debug state, excluded from `rowsFor` ranking; PB bytes survive | n/a |
| Refurbish keeps direction | stamped PB direction == current | PB stays live; rows unchanged | n/a |
| Removal mid-session | served bundle running | in-flight sessions run the old bundle untouched; effect lands at next build (sealed static bundle); scheduler sees post-regen placements → no Cabinet view/queue for departed id | n/a |

</intent-contract>

## Code Map

- `tools/ledger-append.mjs` -- only writer; :131 hardcodes `op:"registered"`; :62–91 ladder; :117–121 seq/revision law (unchanged across ops); :103–115 pre-append validate gate
- `tools/ledger-validate.mjs` -- `OPS` already lists all three; seq-dense + per-id strictly-increasing revision + live-winner manifestRef re-hash + removed-winner manifest exemption; THE place for the op-history standing tie
- `core/room/layout.ts` -- :118 fixed `RefusalReason` vocabulary; :322–339 `removed` → released/noop; :346–347 standing → `kept` (the DW-86 fall-through's other half and the never-move structure — leave the function pure, do NOT add refusals here)
- `ci/layout-lint.mjs` -- :66 candidate row hardcodes `op:"registered"` (make op-aware via `--op`); :100–113 committed-history-first replay; :130 already-standing note
- `tools/gen-cards.mjs` -- :103 live-winner filter (`op === "registered" || "refurbished"`) already drops removed winners; gen-registry/gen-placements carry the same filter (3.3/3.4) — verify, do not rewrite
- `core/storage.ts` -- :67 `PB_KEY_PREFIX`; :104 `PersonalBest`; :178/:280 global `higherIsBetter` option (unwired); :338 `parsePb` (tolerant reader); :365 `better()`; :369–381 `recordScoreSubmitted`; :393–402 `rowsFor`; :431 `state()` debug view
- `core/main.ts` -- :566 `createStorageService()` — the wiring point for a per-game direction resolver fed from `generated/game-registry.ts`
- `core/contract/wrapper.ts` -- :122 `GameRegistryEntry` (additive `scoreHigherIsBetter` from the winner Manifest; emitted by `tools/gen-registry.mjs` field list ~:268)
- `core/patrons/scheduler.ts` -- :97–103 `SchedulerCabinetView.queue`; scheduler input is placements — a departed id simply isn't there post-regen
- `.claude/skills/registration/SKILL.md` + `ci/ci-config.test.ts` (thinness pin ~:235–266) -- add verbs, never gate logic; the no-ladder loop must keep passing

## Tasks & Acceptance

**Execution:**
- `tools/ledger-append.mjs` -- add `--op` (default `registered`); parse rows first, compute standing-per-id, refuse `refurbished`/`removed` for a non-standing id BEFORE the ladder; make the ladder op-aware (full for registered/refurbished; history-tier for removed); row op from flag -- DW-86's machine writer
- `tools/ledger-validate.mjs` -- add the op-history tie: replay per-id standing; a `refurbished`/`removed` row for an id not standing at that seq is an error citing seq+gameId -- DW-86's build-tier pin
- `ci/layout-lint.mjs` -- `--op` on the candidate row; `refurbished` candidate for a standing id must show "keeps its slot" at the SAME slotId; `refurbished`/`removed` candidate for a non-standing id REFUSES with the op-history citation (the tool may be invoked standalone — the tie applies to the virtual-appended candidate too)
- `core/storage.ts` -- stamp `hib` (direction at write) into PB records; parse tolerant (un-stamped = default `true`); `rowsFor` ranks only direction-matching PBs, legacy marked; `state()` surfaces the legacy flag -- CAP-11 half
- `tools/gen-registry.mjs` + `core/contract/wrapper.ts` -- additive `scoreHigherIsBetter` on entries, sourced from the winner Manifest -- runtime direction without a fetch
- `core/main.ts` -- wire a per-game direction resolver from `gameRegistry` into `createStorageService` -- makes the stored direction comparable
- `.claude/skills/registration/SKILL.md` + `ci/ci-config.test.ts` -- refurbish/remove verbs (one command each, `--op`); re-anchor thinness pin: skill may name `--op`, must still never enumerate the ladder
- Co-located tests: `tools/ledger-append.test.ts` (fixture ops: refuse-not-standing bytes-unchanged, faulted-removable, hash-walk of fixture `core/`+`ci/`), `tools/ledger-validate.test.ts` (planted refurbish-first red), `ci/layout-lint` suite (op-aware candidate), `core/storage.test.ts` (legacy direction law; stored-shape pins re-anchor), lifecycle e2e (register→refurbish→remove→regen: absent everywhere, freed slot reclaimed, PB survives) -- the I/O Matrix rows are the unit tier

**Acceptance Criteria:**
- Given a registered Game, when the skill commits a refurbish (`--op refurbished`, same id, edited Manifest), then the row appends through the FULL ladder and the replay keeps the same slotId — slot and marquee stay — and Personal Bests keep working keyed on the stable id (FR-16, AD-9; **DW-86 cited**: the refuse-vs-replace choice is pinned by the validator tie + append precheck, semantics Decided below)
- And when the refurbishment flips `scoreHigherIsBetter`, pre-revision bests are marked legacy (debug state) and `rowsFor` compares only direction-comparable scores (CAP-11); the score-scale half is deferred/parked, not invented
- When the skill commits a removal (`--op removed`), then the row appends, regenerated artifacts hold no trace of the id, the freed slot is indistinguishable from unfilled to the fill function (`released`, re-claimable only through `registered`), Personal Bests survive, and a mid-session Visitor finishes on the old bundle (recording finalization = Story 3.11)
- And the three ops are Manifest/directory-level only: the e2e hash-walk witness shows every fixture file outside `games/<id>/` and `arcade-ledger.json` byte-identical (FR-16, FR-8, zero Core edits for the ops)
- And relocation stays absent: a `refurbished` row of a standing id yields RowOutcome `kept` with the identical slotId; no API moves a placed Cabinet (FR-16 out-of-scope)

## Spec Change Log

## Review Triage Log

Self-review, implement stage (build-auto step-03, 2026-12-03), review discipline over the implement diff (16 files + tools/lifecycle-e2e.test.ts):

- **H findings: none. M findings: none.**
- **L-1 REJECTED (leave as-is, cited):** `tools/ledger-validate.mjs` — the `refurbished`-candidate exemption (`if (refurbishEditInFlight && row.gameId === candidate.gameId) continue;`) skips the whole live-winner obligation block for that id (file exists, parses, re-hash), while the comment says "exempt from the re-hash". Both call sites are still law-covered: layout-lint's `collectManifestViews` reds a claim candidate with no on-disk Manifest (pre-existing leg "a row whose Manifest is gone is fatal at the VIEW law THROUGH THIS TOOL" enforces exactly the candidate view), and ledger-append's manifest-lint leg + its own Manifest read die on a missing/deleted Manifest before any row lands. No reachable path lets the wider exemption hide a tamper — tightening it would trade a tested posture for an untested one.
- **L-2 ACCEPTED (posture preserved):** `core/storage.ts` `state()` marks `legacy` only for PBs already in this boot's `pbCache` — the pre-3.8 `Object.fromEntries(pbCache)` scoping is unchanged (debug view is a read-back, not a device scan); every 3.8 leg reads through `rowsFor` before `state()`.
- **L-3 ACCEPTED (design):** `tools/lifecycle-e2e.test.ts` regens target absolute `probe/` outputs, never the fixture's committed `generated/` census — deliberate DW-83-boundary hygiene (the boundary stays pinned where it is pinned, in `ledger-append.test.ts`'s QA leg); the e2e never works around it.
- **Sanctioned re-anchors recorded** (spec "Shared surfaces (expect re-anchors)"): `core/storage.test.ts` stored-PB shape pins widened for the additive `hib`; `ci/ci-config.test.ts` registration-skill pin re-anchored for the two `--op` verb lines; **NEW** shared surface not listed in the spec — `core/main-glue.test.ts` 1.8's zero-argument `createStorageService()` pin (main.ts wiring is a spec Code Map target), re-anchored to "the ONLY argument is the direction resolver; no `storage:`/`uuidFn:` reaches the constructor" — the browser-edge law it enforced still binds.
- **Matrix Test Audit:** all 11 I/O rows map to green legs — default append unchanged (green-append leg, byte-identical rows); refurbish-of-standing (layout-lint keeps-slot leg, e2e, validator green-halves leg); refurbish-not-standing (validator tie leg, layout-lint tie leg, append witness-3-named leg); refurbish-after-removed (validator leg + append leg); removed happy (layout-lint REMOVES leg, append removable leg, e2e); removed-not-standing (validator ghost leg, layout-lint ghost-tie leg, append leg); broken-Manifest removable (append witness-4-named leg); re-register-after-removed reclaim (e2e fill-at-B0 asserts + validator green-halves); PB stamp + legacy flip (storage named legs); lower-wins resolver + fallback (storage leg); entry-field emission (gen-registry leg + repo-regen pin). Skill verbs: ci-config thinness pins. No orphan rows.
- The 8 pre-named mutation witnesses execute against the committed implement tree in this stage's verification (restore byte-identical via `git -c core.autocrlf=input checkout HEAD -- <path>`, `git hash-object` == HEAD blob); each line (mutation → observed red → restore-verified) is reported in the implement report.

## Design Notes

Governing ADs (verified against the spine): **AD-9** (capability row "Registration + lifecycle (FR-8, FR-16, FR-17) → AD-8, AD-9, AD-11, AD-12"; refurbish = same id SAME SLOT, de-registration = slot to pool), **AD-10** (never-move structure), **AD-8** (gate layers — removal sheds candidate-bound layers, keeps whole-tree legs), **AD-11** (one build; regen is when removal lands), **AD-12** (the Manifest is the operation's unit), **AD-16** (PB keyed on stable gameId — "refurbish continuity is free"), **AD-18** (deterministic tools), **AD-13/AD-14** (monorepo + contract types: where the additive entry field lives).

**Ledger inbox:** DW-86 — **addressed, pinned in Tasks** (validator tie, append precheck, layout-lint candidate tie).

**Decided — refuse, not replace (DW-86):** AD-9's own definition of refurbish is "same Game id, same slot"; a not-standing id has no slot, so honoring such a row would let op history do what AD-10 forbids outright. The tie lives once in `validateLedger` (one validator) and mirrors at the candidate tiers so the refusal lands BEFORE the expensive ladder, not as a post-append surprise. `layoutRoom` stays pure and its noop/released accounting is untouched; the `RefusalReason` union is not widened.

**Decided — op-aware ladder:** `removed` skips candidate-scoped legs (manifest-lint, lint-bans, character-lint, l1, sealed-check, L2) — a gate protects what ENTERS the room, never blocks what leaves; a Faulted Machine must stay removable. Whole-tree legs (depcheck, layout-lint replay, existing-history validation) stay for every op. Refurbish runs the FULL ladder: its new build enters.

**Decided — "pre-revision → legacy" maps to direction-stamped comparability, not revision-stamping:** stamping `rev` and marking every pre-revision best legacy on each refurbish would contradict AC1's continuity law; AC2 conditions legacy on a SEMANTICS change, and the only machine-detectable semantics are `scoreHigherIsBetter` (stamp at write: an old-PB record self-describes the direction it was earned under). Scale changes keep direction undetectable → parked (see Clarification Needed + frontmatter `deferred`).

**Decided — run-boundary honesty in a sealed bundle:** the served bundle never observes a removal; the epic AC's "takes effect at a run boundary" pins to: in-flight sessions finish on the old bundle, and the NEXT build's placements/registry/cards drop the id (generators already filter: gen-cards.mjs:103 `op ∈ {registered, refurbished}` live winners). Queued Patrons release follows placement-keyed scheduler input at next boot. Full recording finalization is Story 3.11's — do not seal early.

**Extend-don't-copy:** reuse `validateLedger`, `collectManifestViews`, `layoutRoom`; the skill gains verbs, never logic.

**Shared surfaces (expect re-anchors):** `core/storage.test.ts` stored-PB shape pins (additive `hib`), `ci/ci-config.test.ts` registration-skill pin, `generated/` drift gate.

**Integration AC:** consumers — Patron scheduler + Cabinet views read the post-removal regenerated placements (no view/queue for a departed id); score-table `rowsFor` + `state()` debug consume the per-game direction. Consumed-by: Story 3.9/3.10 (census-2 admissions ride the same ops), Story 3.11 (recording finalization at the removal boundary).

## Clarification Needed

- **"Score scale" (CAP-11 half) has no representation in any contract artifact.** Options: (a) optional Manifest token declaring a semantics break at refurbish — an AD-12 amendment, spine-level/lead-owned; (b) direction-flip-only detection — shipped by this spec; (c) treat every refurbish as a scale break — rejected, contradicts AC1 continuity. Lead parks; not invented here.

## Verification

**Commands:**
- `npm test` -- (loop) all co-located suites green incl. the new lifecycle/validator/storage tests (baseline 825 before this story)
- `npm run typecheck` -- (loop) additive contract field compiles
- `node ci/depcheck.mjs && node ci/lint-bans.mjs && node ci/character-lint.mjs && node ci/layout-lint.mjs` -- (loop) whole-tree legs green on the real repo
- `node tools/gen-registry.mjs && node tools/gen-placements.mjs && node tools/gen-cards.mjs && git diff --exit-code -- generated/` -- (once) no registry/placement/card drift incl. the new entry field
- `npm run build` -- (once) per story
- `node tools/ledger-validate.mjs` -- (once) real repo history (one `registered` row) still validates with the new tie

**Mutation witnesses (pre-named):**
1. Delete the validator's standing tie → `ledger-validate.test.ts` planted refurbish-first fixture reddens (DW-86 law).
2. Hardcode `layout-lint.mjs:66` candidate to `registered` → layout-lint suite's "refurbished candidate for a not-standing id REFUSED" and "keeps its slot at the same slotId" tests redden.
3. Drop the append standing precheck → `ledger-append.test.ts` "refurbish of unregistered id exits non-zero, ledger bytes unchanged" reddens.
4. Run manifest-lint on a `removed` candidate → "game with a broken Manifest is still removable" fixture reddens.
5. Remove the `hib` stamp → `core/storage.test.ts` "direction-flip refurbish marks PB legacy and excludes it from `rowsFor`" reddens.
6. Break the `kept` branch (layout.ts:346) → the 3.4 never-move RowOutcome witness reddens (guard, not new).
7. Write any file in fixture `core/` during the lifecycle e2e → hash-walk witness reddens (zero-Core law).
8. Skip the additive `scoreHigherIsBetter` emission in gen-registry → the drift gate reddens.

## Auto Run Result

Status: ready-for-dev
Blocking condition: none — halted after planning per the invocation ("Halt after planning."); the lead commits the gate.

Implement stage (2026-12-03, build-auto step-03): Status: done. All Tasks landed per the Code Map; sanctioned re-anchors recorded in ## Review Triage Log; the eight pre-named witnesses executed against the implement commit (lines in the implement report). Loop tier + once tier green (typecheck, depcheck, lint-bans, character-lint, layout-lint, gen-trio drift byte-clean, build + sealed-check, real-repo ledger-validate); full `npm test` once at stage end. followup_review_recommended: true (storage direction law + the validator's candidate parameter). No spec prose changed outside frontmatter, ## Review Triage Log, and this run block; no new deferred items (CAP-11 score-scale half stays parked as pre-existing).
