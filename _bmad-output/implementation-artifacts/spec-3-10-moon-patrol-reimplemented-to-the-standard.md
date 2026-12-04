---
title: 'Moon Patrol, reimplemented to the standard'
type: 'feature'
created: '2026-12-03'
status: 'draft'
baseline_revision: '68fb6faac124d948e96730e1dd9af4c3a0efc577'
baseline_commit: '68fb6faac124d948e96730e1dd9af4c3a0efc577'
review_loop_iteration: 0
followup_review_recommended: false
context: []
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** Moon Patrol is the foundation's one non-standard member: the Story 1.5 provisional wrap (10 vendored `.js` files from `C:/git/moonpatrol@49c3519` + 5 authored seam files, both seam files headered `PROVISIONAL`) is not the resting state — brownfield.md and CAP-5 bind "reimplemented to the Game-build contract **within v1**". DW-25's NaN respawn bug lives inside the vendored `sim/world.js:106` (x/w vs x1/x2 against `sim/course.js`'s x1/x2 minefields) and the owner chose fix-by-rewrite, no upstream write. DW-28's remaining control-legend carriers wait for this rewrite ("unify then, else back to burndown"). The wrap's shape is machine-pinned in `core/no-ui-dom.test.ts:333–375` (15-file census, exactly 10 provenance-sha files, PROVISIONAL markers) and its measured L1 numbers in `ci/l1-gate.test.ts:342–348` + `ci/l1-budgets.json` — those pins retire/re-anchor with the subject.

**Approach:** Reimplement `games/moon-patrol/sim|presentation` fresh to the contract (docs/game-authoring.md; AD-2/AD-4/AD-5/AD-6/AD-7/AD-15) inside the same directory, keeping the generator path convention (`sim/index.js` → `createSim`, `presentation/adapter.js` → `createPresentation`; `tools/gen-registry.mjs:88–95`) and the room-side identity assets (attract recipe, impulse mapping, seat row, attract legend). Re-author the Manifest through the metadata skill with the semantics fields pinned byte-equal (score scale AND direction unchanged — scoreHigherIsBetter stays true, seed 1982, busy 0.5, controls vocab 1 unchanged), then register through Story 3.8's law: `node tools/ledger-append.mjs --game moon-patrol --op refurbished` — standing precheck before the ladder, FULL gate ladder, row keeps slot B0 (`kept`), PB continuity free on the stable id (AD-9/AD-16).

## Boundaries & Constraints

**Always:** the stable id `moon-patrol` and slot B0 never change (AD-9 same-id-same-slot, AD-10 never-move); the refurbish rides the FULL ladder (a new build enters — spec-3.8 "Decided — op-aware ladder") and the 3.8 standing precheck refuses before the ladder; manifest re-authored by the metadata skill only (AD-12, never hand-written), `buildRef` re-stamped from `git rev-parse HEAD` at re-authoring (AD-11 "the commit that introduced the game" — the refurbishing commit); `manifestRef` stays the append tool's content hash of that row's Manifest (AD-9; `tools/ledger-append.mjs:21,194`) — neither semantic changes under refurbish, nothing is invented for them; score scale AND direction UNCHANGED (the manifest's semantics fields byte-equal, scoring magnitude family preserved) so U-17 (score-SCALE semantics, AD-12 amendment, owner-only) stays parked and the CAP-11 legacy rule demonstrates on its no-legacy path (3.8 I/O row "Refurbish keeps direction → PB stays live"); the room-side identity assets byte-identical: `assets/attract-sound.json` (core/audio/synth.test.ts + manager.test.ts read it — pinning it byte-identical is how those Core tests stay green with zero Core edits), `assets/impulse-mapping.json` (busy Patron behavior), `core/input/seat-keys.ts:21` row untouched (playability, advertised==working law); the four attract legend lines drawn verbatim (core/seat-controls.test.ts:247–275 cross-pin stays green); respawn clears the pad of ALL live hazards, minefields (x1/x2-shape) included — DW-25's law, machine-pinned; L0 pre-flight checklist (game-authoring §8) green on the rewrite, and the new sim's measured L1 budget recorded in `ci/l1-budgets.json` (2×endTick, ≤30000, names its interpreter).

**Never:** no hand-edit of `arcade-ledger.json` or of any Manifest; no re-vendoring — zero files under `games/moon-patrol/` carry the provenance sha `49c3519…` or a `PROVISIONAL` marker after this story (the honesty-scan re-anchors to that); no `core/**` PRODUCT edit — the registration pipeline touches no Core (FR-16/FR-8/CAP-10 admission law, 3.8's hash-walk posture) and the one named exception is `core/no-ui-dom.test.ts` (below); the Core `wrapper.ts` `play(seed)` PROVISIONAL seam stays (it is the kernel's seat law — DW-26 by-design, not the wrap's); no invented Manifest field for score scale (U-17 stays parked — this story's AC pins scale+direction unchanged, which is exactly the branch the parked decision does not gate); no relocation, no second slot, no id churn (AD-9/AD-10); no wall-clock/engine-variable math/timers in the new sim (AD-3/AD-4); no runtime/CI LLM calls (AD-18); no planning-artifact edits; new play-HUD flashes stay under the 3/s comfort ceiling (DW-27's lesson — the L2 flashes probe binds).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Refurbish append | rewritten build, budget re-recorded, `--op refurbished` | full ladder green; row `{moon-patrol, seq+1, revision+1, manifestRef: hash(new manifest), op:"refurbished"}`; replay `kept` at slotId B0; marquee + PB continuity | any red leg → ledger byte-unchanged (3.8 law) |
| Append before budget re-record | new autoplay endTick > stale cap 11686 | l1-gate leg red with cap-overrun citation; ledger untouched | exit 1 |
| Candidate id renamed | manifest `id` ≠ standing id | refuse BEFORE the ladder (op-history tie — DW-86 law), exit 1, bytes unchanged | exit 1 |
| Respawn with minefield on pad | death adjacent to a minefield overlapping the pad | respawn position outside every live hazard, minefields included (DW-25 not carried) | n/a |
| Attract cycles | 3 × 720 ticks, no input | stateHash advances every cycle (Dead-Machine predicate; l1-gate attract-liveness leg) | red gate blocks registration |
| Pre-reimplementation PB | device record from the wrap era (un-stamped AND hib-stamped variants) planted before the append | after refurbish: still live in `rowsFor`/`state()`, NO legacy marking (direction unchanged) | n/a |
| Direction-flip attempt (defensive) | new manifest `scoreHigherIsBetter: false` | 3.8 mechanism legacy-marks pre-revision bests → the continuity leg's "still live / no legacy" assertion goes RED — must never ship | red at gate |
| Vendored file resurrected | any `games/moon-patrol/**` file carrying the provenance sha | re-anchored honesty scan red (`npm test`) | red |
| Rules card overflow | `assets/rules.txt` 11th non-empty line | `tools/gen-cards.mjs` dies pre-emission citing the budget; CI drift step red | refusal before bytes |
| Boot tier | new sim+presentation in the real room boot | main-boot-qa legs green: instance attached, live composite face, settings-invariant stateHash sequences | n/a |
| L2 whole-room audit | post-regen bundle | zero dead machines, character lint green, flashes ≤3/s, Patron causality with the unchanged impulse mapping | red blocks |

</intent-contract>

## Code Map

- `games/moon-patrol/**` — the wrap as-is: 10 vendored `.js` (`sim/world.js:106` DW-25 predicate; `sim/course.js` minefield x1/x2 shape; `presentation/sprites.js`) + 5 authored seams; ALL replaced by the rewrite (file set is free to change) except the two entry conventions below
- `tools/gen-registry.mjs` — :88–95 path convention: `games/<id>/sim/index.js` exports `createSim`, `games/<id>/presentation/adapter.js` exports `createPresentation` — these two paths/names MUST survive the rewrite (build fails loudly otherwise; the entry-point law is the generator's, not ours to move)
- `tools/ledger-append.mjs` — :56 `--op`, :69–99 standing precheck before the ladder, :111+ full-ladder legs, :194–200 row/manifestRef computation — USED, not edited (3.8 landed it; this story is its first refurbish ride)
- `core/no-ui-dom.test.ts` — :333–375 wrap honesty-scan (census 15, exactly 10 sha files, PROVISIONAL at the two game seams + wrapper) — THE named single `core/**` exception: re-anchored to assert ZERO sha-carrying files and ZERO PROVISIONAL in `games/moon-patrol/**`; the `wrapper.ts` PROVISIONAL leg stays (its subject is the Core seat seam, which this story does not retire — DW-26 by-design)
- `core/input/seat-keys.ts` — :21 moon-patrol row — untouched (playability; vocab unchanged ⇒ no edit needed; its FR-8 "new game needs a Core row" tension is Story 3.9's, not ours)
- `core/seat-controls.test.ts` — :247–275 UX-DR24 legend law (drawn legend lines ↔ kernel key map, both directions) — untouched, stays green only if the rewritten attract legend draws the same four lines
- `ci/l1-budgets.json` + `ci/l1-gate.test.ts` — :262–273 honesty law + :342–348 literals `5843`/`11686` — budget RE-RECORDED (L0 checklist law) and the number literals re-anchored (expect-re-anchored surface, DW-80 law itself forces this)
- `core/audio/synth.test.ts` / `core/audio/manager.test.ts` — read `games/moon-patrol/assets/attract-sound.json` (synth pins buffer length + hash-of-samples) — asset stays byte-identical, tests untouched
- `core/main-boot-qa.test.ts` — :130–167 fake-canvas method surface — new presentation art stays inside it (else the fake re-anchors, same expect class)
- `core/contract/conformance.test.ts` :216, `core/containment*.test.ts` — generic real-registry legs — untouched, must stay green on the rewritten entry (same id, same hook shape)
- `core/contract/wrapper.ts` — untouched; `play(seed)` PROVISIONAL seam stays
- `core/storage.ts` + `tools/gen-registry.mjs` field list — untouched; CAP-11 continuity rides the 3.8 direction-stamp mechanism as-is
- `tools/lifecycle-e2e.test.ts` — the fixture-tree e2e pattern (mkdtemp roots, absolute `--out` regens, planted budgets) the new `tools/refurbish-continuity-qa.test.ts` follows
- `games/moon-patrol/assets/{attract-sound.json, impulse-mapping.json, rules.txt}` + `manifest.json` — recipe/mapping byte-identical; rules.txt re-authored inside the card budgets; manifest re-authored by the metadata skill

## Tasks & Acceptance

**Execution:**
- `games/moon-patrol/sim/` — fresh-authored contract sim (entry `index.js`/`createSim` verbatim convention; hooks tick/attract/autoplay/events/snapshot per game-authoring §1; injected `ctx.rng`/`ctx.math`, rng cursor in `snapshot()`; canonical events incl. the AD-23 pair order; champion/clear continuation law reimplemented; autoplay reaches `gameEnded`/`roundBreak` in bounded ticks) — DW-25: respawn pad-clear filters ALL hazard shapes, minefields never survive under the pad
- `games/moon-patrol/sim` tests — contract conformance legs + the DW-25 planted-minefield respawn leg + scoring magnitude-family pins (classic point values; no rescale)
- `games/moon-patrol/presentation/adapter.js` — fresh-authored adapter (entry convention; attract identity drawn the same — same attract screen, same four legend lines verbatim; play HUD under the 3/s flash ceiling; score table read via the Core storage service from the adapter, never the sim)
- `games/moon-patrol/presentation` tests — replace `adapter.test.js`'s set-identity pins: the legend equality law already lives in `core/seat-controls.test.ts`; re-anchor only what that does not cover
- `games/moon-patrol/manifest.json` — metadata-skill re-author: semantics fields byte-equal (title, originalYear, cabinetType, seed 1982, busy 0.5, controls vocab 1, scoreHigherIsBetter true, rulesText path); attribution updated to the rewrite's provenance; buildRef re-stamped (AD-11 + metadata skill law)
- `games/moon-patrol/manifest-semantics.test.js` (new, co-located) — pins the semantics fields against expected constants (the "scale AND direction unchanged" pin — U-17 untouched)
- delete the 10 vendored files + their vendored tests; `core/no-ui-dom.test.ts` honesty-scan re-anchored per Code Map (the ONLY `core/**` diff)
- `ci/l1-budgets.json` — re-record moon-patrol from `node ci/l1-gate.mjs --game moon-patrol` (L0 checklist DW-80 row); re-anchor `ci/l1-gate.test.ts:342–348` number literals + title
- `tools/refurbish-continuity-qa.test.ts` (new) — fixture tree mirroring the real history: registered moon-patrol row + planted PBs (un-stamped + hib-stamped) → `--op refurbished` over the rewritten fixture → row appended, replay `kept` at the same slotId, planted PBs live with NO legacy flag, regen trio clean, fixture `core/**`+`ci/**` hash-walk byte-identical (3.8 witness-7 pattern); plus the id-renamed refusal leg
- registration run (implement stage, after code + budget land): `node tools/ledger-append.mjs --game moon-patrol --op refurbished`, then `npm run registry && npm run placements && npm run cards` + `git diff --exit-code -- generated/`, then `npm run build`

**Acceptance Criteria:**
- **AC1** Given the contract-complete reimplementation in `games/moon-patrol/sim|presentation`, when it registers as a refurbish (`tools/ledger-append.mjs --game moon-patrol --op refurbished`, same id), then the row appends through the FULL ladder (standing precheck passed — the id has stood since 1.5), the replay outcome is `kept` at slotId B0, and marquee/PB continuity holds keyed on the stable id (FR-16, FR-6, AD-9/AD-16; 3.8's ops are law). **Witness:** a fixture candidate whose manifest `id` is renamed → append refuses before the ladder, exit 1, ledger bytes unchanged (the same-id law is the refusal).
- **AC2** The reimplementation passes full L0–L2 like any Game (FR-17/AD-8/CAP-12): L0 pre-flight checklist green, every banned-API leg green in the new sim path (`ci/lint-bans.mjs --game moon-patrol`, AD-3/AD-4/AD-7), l1-gate green inside a FRESH recorded budget, `tools/l2-audit.mjs` whole-room leg green, card/character legs green via the regen drift gate. **Witness:** plant `performance.now()` in the new `sim/index.js` → `ci/lint-bans.mjs --game moon-patrol` exits 1 (and the append ladder refuses, ledger untouched).
- **AC3** DW-25 is not carried: the rewrite's respawn filter removes minefields (the vendored x/w-vs-x1/x2 NaN predicate never lands). **Witness:** planted minefield overlapping the respawn pad + forced death → respawn never inside a live hazard; mutate the new filter to skip the x1/x2-shape entries → that leg RED.
- **AC4** Score continuity demonstrated (CAP-11/CAP-8/AD-16): a pre-reimplementation Personal Best still shows after the refurbish; score scale AND direction pinned unchanged (`scoreHigherIsBetter: true` byte-equal, magnitude family pinned), so the 3.8 mechanism yields NO legacy marking — U-17 is not reopened and no scale token is invented. **Witness:** planted pre-refurbish PB (both un-stamped and hib-stamped shapes) asserts live-in-`rowsFor`/no-legacy; flip the manifest direction to false → PB legacy-marks → the same assertion goes RED (the pin detects what it claims).
- **AC5** Room-side experience unchanged (FR-6 "no visible change"): same attract identity — `assets/attract-sound.json` byte-identical and attract liveness green (stateHash advances each attract cycle); same busy Patron behavior — `busy: 0.5` + `impulse-mapping.json` unchanged, scheduler/containment legs untouched-green; same playability — `core/input/seat-keys.ts` row untouched, attract legend draws the same four lines (UX-DR24 cross-pin green). **Witness:** freeze the new sim's attract clock (attract snapshot stops advancing) → the l1-gate attract-liveness leg ("…attract cycles each changed the stateHash") goes RED; second witness: edit one `gain` in the recipe → the byte-pin + core/audio synth pins go RED.
- **AC6** The provisional wrap is RETIRED, not resting state (CAP-5/brownfield.md/AD-14): the 10 vendored files are deleted, nothing in `games/moon-patrol/**` carries the provenance sha or a PROVISIONAL marker, and the built bundle routes only through the fresh sim/adapter (the generated registry re-exports the rewritten entry files; `generated/` regen + drift gate prove it). The `wrapper.ts` seat-seam PROVISIONAL marker stays (Core's own law, DW-26). **Witness:** resurrect any vendored file (with its provenance header) under `games/moon-patrol/` → the re-anchored honesty scan goes RED.
- **AC7** Zero Arcade Core file edits at the pipeline level (FR-16/FR-8/CAP-10): the refurbish op itself touches no Core file (the continuity-QA hash-walk: fixture `core/**`+`ci/**` byte-identical through the append); the story's diff footprint is the closed allow-list `games/moon-patrol/**`, `generated/**` (tool-regenerated), `ci/l1-budgets.json` + `ci/l1-gate.test.ts` (L0/DW-80 recorded-budget law re-anchors), `tools/refurbish-continuity-qa.test.ts` (new test), and exactly one Core file — `core/no-ui-dom.test.ts`, whose 1.5 honesty-scan retires with its subject (see Design Notes "Decided"). **Witness:** touch any other Core file (e.g. one comment line in `core/storage.ts`) → the gate footprint check (`git diff --name-only <baseline>..HEAD` vs the allow-list) goes RED.

**Ledger rows this story claims:** DW-25 (AC3 — fixed by the rewrite, no upstream write, per the merge_gate routing 2026-11-30), DW-28 (its routed "unify then" moment: the manifest's declared vocab is the single carrier, the kernel key row stays, the drawn legend's equality is held by the existing UX-DR24 cross-pin, and `adapter.test.js`'s duplicated set-identity pin collapses into the re-authored presentation tests — see Design Notes; the registry-list carrier already died at 3.3), ~~DW-79~~ — **gate correction:** the ledger's DW-79 row is owned by `burndown`, not this story (surfaced as inbox U-19; its fix is an owner_only AGENTS.md row, outside this story's reach).

## Spec Change Log

- 2026-12-03 — **lead gate rulings** (plan stage returned clean; one untracked file, no forbidden touches):
  1. AC7's single `core/**` exception **accepted** — and widened INSIDE the same file: `core/no-ui-dom.test.ts` carries TWO wrap pins, the honesty-scan at :333–375 AND the presentation-source census at :198–209 (`deepEqual(sources, ["adapter.js","sprites.js"])`) — the rewrite's file set is free to change, so both legs re-anchor under the same named exception; the `wrapper.ts` PROVISIONAL leg stays untouched (DW-26).
  2. Footprint check is scoped to the story's CODE commits — QA's `tests/test-summary.md` and lead bookkeeping rows sit outside the code allow-list by nature; the AC7 witness (touch `core/storage.ts` → red) still binds the code tier.
  3. **DW-79 corrected: NOT a 3-10 claim.** The ledger's DW-79 row is owned by `burndown` (its fix: AGENTS.md loop-command row lacks `ci/manifest-lint.mjs` — an owner_only file). Surfaced as inbox U-19 (report); this story's claims are DW-25 + DW-28 only.
  4. The registration append rides the implement stage's story commit (`arcade-ledger.json` + `generated/` regen land together, precedented since 3.3), with the L1 budget re-record strictly BEFORE the append (else the stale-cap leg goes red per the I/O row).
  5. `warnings: ['oversized']` kept; keep-one-unit accepted (3.8 precedent). If the implement stage stalls, the sanctioned split point is AFTER the sim lands green through l1-gate, never before.

- 2026-12-04 — **implement-stage gate rulings** (dev_complete @ d95d9d9, lead-verified):
  1. **buildRef ruling — deviation ACCEPTED, overriding the "Decided" note above:** re-stamping is mechanically self-contradictory for a single-commit refurbish (a commit cannot stamp its own unborn hash; the metadata skill bars a pre-commit HEAD stamp). AD-11's "the commit that introduced the game" = `15749fb` (the game's introduction — unchanged); the refurbish's new-build identity rides the row's `manifestRef` (`bf66b547…`), which the validator live-winner re-hash pins to the on-disk Manifest.
  2. **AC7 allow-list widened by three history-state test re-anchors** — `tools/ledger-validate.test.ts`, `tools/gen-registry.test.ts`, `tools/gen-cards.test.ts` — forced by the exact 2-row history the spec demands (winner constants were pinned to rev-1/registered). Diffs reviewed: constants/shape only, and strengthened (`find` → winner-filter semantics).
  3. **Storage-seam leg split in `core/no-ui-dom.test.ts`** (presentation may name the Core storage-service seam; the sim keeps the full ban) — forced by the spec's own Tasks law ("score table read via the Core storage service from the adapter, never the sim"). **CR scrutiny item:** the adapter must only use the injected port — no `StorageService` construction, no raw key strings inside the game.
  4. **Disclosed ledger incident accepted:** the first append hashed superseded manifest bytes (the buildRef conflict was discovered after); it was discarded by `git checkout HEAD -- arcade-ledger.json` — a tool-state restore with the committed 1-row history byte-intact, not a hand-edit — and the append re-ran exactly once (seq 2 / rev 2; manifestRef re-verified by lead as the canonical hash of the on-disk Manifest).
  5. **Identical L1 numbers proven honest:** the live l1-gate run reproduces `5843` inside cap `11686` (the rewrite preserved the pacing law), and lowering the cap to 3000 reddens with the cap-overrun citation — the number is load-bearing (lead witness V4).
  6. **Lead AD verifications 5/5:** V1 neuter minefield extent → DW-25 leg RED; V2 flip manifest `scoreHigherIsBetter` → semantics byte-equality test RED + `ledger-validate` violation; V3 plant provenance marker in `world.js` → honesty scan RED naming the file; V4 budget cap → RED; V5 rename `sim/index.js` → gen-registry "sim source not found" RED. All restored byte-exact (hash==HEAD blob).

## Review Triage Log

## Design Notes

Governing ADs (each verified against the spine as `^### AD-n`): **AD-2** (two-part plugin), **AD-3** (Core clock, wall-clock ban both halves), **AD-4** (injected rng + deterministic math), **AD-5** (Core-computed stateHash), **AD-6** (canonical events), **AD-7** (no listeners; declared slots), **AD-8** (contract + L0–L2 layers; "Per story: L0–L1 for the touched game… Pre-Registration: L0–L2 vs the current room"), **AD-9** (refurbish = same id, same slot; manifestRef = manifest content hash), **AD-10** (never-move; `kept`), **AD-11** (`buildRef` = the introducing commit), **AD-12** (Manifest field set; metadata skill writes it, never hand-written), **AD-14** (the provisional wrap — FR-6's plan; this story lands it), **AD-15** (mutation only inside tick), **AD-16** (PB keyed on stable gameId — "refurbish continuity is free"), **AD-18** (sealed build), **AD-24** (attribution on cards only; character lint), **AD-26** (kernel-owned recording; the rewrite never self-logs).

**Ledger inbox:** DW-25 → addressed (AC3, machine-pinned). DW-28 → addressed (single-carrier resolution below; pinned by the untouched seat-controls cross-pin). DW-79 → NOT claimed (gate correction: ledger owner=burndown; owner_only AGENTS.md action surfaced as inbox U-19).

**Decided — buildRef/manifestRef under refurbish (no invention):** AD-11 defines `buildRef` = "the commit that introduced the game"; the metadata skill stamps it from `git rev-parse HEAD` at authoring (its SKILL.md rule 2), so the re-authored Manifest's buildRef names the refurbish-introducing commit — the new row introduces the new build. `manifestRef` is per-row and always the append tool's sha256 over that row's canonical Manifest JSON (`ledger-append.mjs:21,194`); the retired row keeps its old manifestRef (append-only, highest wins — AD-9), and 3.8's validator live-winner re-hash law then pins the on-disk manifest to the new row's hash. Neither semantic needs a change or a new token.

**Decided — the honesty-scan Core exception:** the epic AC's zero-Core law is scoped to the operation ("Removal/refurbish require a Manifest-level operation only — zero Core edits"), as 3.8 read it ("no `core/` edit *for* a game's lifecycle operation — the Core changes here serve [other] laws, not the ops") and as CAP-10/SM-2 scope it (the admission pipeline needs no Core change). `core/no-ui-dom.test.ts:333–375` is not admission machinery — it is the wrap's own honesty scaffolding (its 1.5 AC pins), and CAP-5 says the wrap is temporary, not the resting state: a pin that requires the PROVISIONAL markers and the provenance-sha census to EXCLUDE retirement by construction. Retiring the wrap without retiring its honesty scan would make FR-6's binding machine-unachievable, so exactly one Core test body re-anchors (census and sha-count legs replaced by zero-tolerance legs; wrapper leg kept). The AC7 footprint allow-list keeps the exception named and single — the zero-Core law stays falsifiable, not vacuous.

**Decided — scale+direction pinned, not U-17 reopened:** CAP-11's legacy rule fires on scale-or-direction change; the machine-detectable half is direction (3.8 parked the scale half under owner-only U-17). This story pins BOTH halves by holding them unchanged, so continuity demonstrates on 3.8's "Refurbish keeps direction → PB stays live" path and the parked decision is untouched. The scale-unchanged half is pinned at its detectable layer (manifest-semantics byte-equal test + magnitude-family scoring pins + L3 walk); deeper scale semantics stay exactly where 3.8 parked them.

**Decided — DW-28 single-source resolution within the two binding laws:** zero-Core-edits (the runtime legend injection would need a wrapper-context change = contract churn) and FR-6 no-visible-change (the attract legend's four lines are part of the attract identity) leave one lawful shape: declared vocab lives ONLY in the Manifest (AD-12; the vocab source-pin already sighted at 3.3), the key bindings live ONLY in `core/input/seat-keys.ts`, and the drawn legend's equality to the kernel map stays enforced by the existing UX-DR24 both-directions cross-pin (`core/seat-controls.test.ts:247–275`) — the fourth carrier (`tools/registry-list.json`) died at 3.3 and the fifth (`adapter.test.js` set-identity) collapses into the re-authored presentation tests. Anything richer (legend from context) is an AD-7/AD-8 contract change for its own story.

**Extend-don't-copy:** registration reuses 3.8's append/validate/layout posture verbatim (this story edits none of it — its first production ride); continuity reuses `core/storage.ts`'s direction-stamp mechanism unmodified.

**Shared surfaces (expect re-anchors):** `core/no-ui-dom.test.ts` (named, AC7), `ci/l1-budgets.json` + `ci/l1-gate.test.ts:342–348` (DW-80 law forces both when the sim's endTick changes), `core/main-boot-qa.test.ts` fake-canvas surface (only if new art needs an unallowed canvas call), `generated/` drift trio (attribution + recipe-embedded entry). Stay-green by design (do NOT touch): `core/audio/*`, `core/seat-controls.test.ts`, `core/input/seat-keys.ts`, `core/contract/conformance.test.ts`, `core/containment*.test.ts`, `core/storage.ts`.

**Integration AC:** consumes Story 3.8's ops law (standing tie, full ladder, PB direction stamp), 3.5's card law (rules.txt re-authored inside budgets), 3.6's seat wiring, 3.7's L2 audit. Consumed-by: Story 3.9 (the pipeline's first NEW game rides the same registration rails this refurbish proves), 3.11 (Run Recordings replay the rewritten sim's determinism), 3.12+ (the retired wrap removes the last vendored carve-out from the sim-path lint story).

**Oversized — kept one unit:** the whole-game rewrite (fresh sim + presentation ≈ the 2,701-LOC wrap's footprint) plus registration plus three ledger claims. Natural seams exist (sim rewrite / presentation rewrite / registration+continuity) but the story is atomically one refurbish: AD-11's one build introduces both halves together, and the continuity/identity/DW-25 laws span the seam — a half-registered state would leave the ladder gating a mismatched pair. 3.8 precedent carried the same warning and shipped one unit. If the lead splits, split AFTER the sim lands green through l1-gate (the cheapest falsifiable mid-point), never before.

## Clarification Needed

- None open. U-17 (score-scale semantics) stays parked by AC4's design; DW-79's fix is an owner-only AGENTS.md action the gate claims, not a story task.

## Verification

**Commands:**
- `npm test` — (loop) all suites incl. the re-anchored honesty scan, new DW-25/semantics/continuity legs (baseline 2026-12-03 tree: current `npm test` count)
- `npm run typecheck` — (loop) contract unchanged; games stay plain JS
- `node ci/depcheck.mjs && node ci/lint-bans.mjs && node ci/character-lint.mjs && node ci/layout-lint.mjs && node ci/manifest-lint.mjs --game moon-patrol && node ci/l1-gate.mjs --game moon-patrol` — (loop) ladder legs green on the rewritten tree, new budget
- `node tools/ledger-append.mjs --game moon-patrol --op refurbished` — (once) THE registration; full ladder, row lands, ledger was byte-unchanged before
- `node tools/gen-registry.mjs && node tools/gen-placements.mjs && node tools/gen-cards.mjs && git diff --exit-code -- generated/` — (once) no drift: registry carries new attribution/recipe, placement still B0, card carries new attribution
- `node tools/ledger-validate.mjs` — (once) real history (now two rows) validates, live-winner re-hash matches the on-disk new manifest
- `node tools/l2-audit.mjs` — (once) whole-room audit on the post-regen state
- `npm run build` — (once) sealed-check green
- footprint: `git diff --name-only <baseline>..HEAD` ⊆ the AC7 allow-list — (once, at the lead gate) zero-unexpected-Core witness

**Mutation witnesses (pre-named):**
1. AC1: fixture candidate with renamed manifest `id` → `tools/refurbish-continuity-qa.test.ts` refusal leg: exit 1, ledger bytes unchanged (removing the standing precheck reddens it — 3.8's law, this story's first ride).
2. AC2: plant `performance.now()` in the new `sim/index.js` → `node ci/lint-bans.mjs --game moon-patrol` exit 1; the append refuses mid-ladder, ledger untouched.
3. AC3 (DW-25): make the rewrite's respawn filter skip x1/x2-shaped hazards → the planted minefield-on-pad respawn leg RED.
4. AC4: flip the new manifest `scoreHigherIsBetter` → false → the continuity leg's "planted PB still live, no legacy" assertion RED.
5. AC5: freeze the new sim's attract clock → l1-gate attract-liveness citation RED; edit `attract-sound.json` gain → the byte-pin AND `core/audio/synth.test.ts` RED.
6. AC6: copy a vendored wrap file back under `games/moon-patrol/sim/` → re-anchored `core/no-ui-dom.test.ts` scan RED (zero sha-bearing files).
7. AC7: one added comment line in `core/storage.ts` → the footprint allow-list check RED (and the fixture hash-walk leg in the continuity e2e proves the op tier itself never touched Core).
8. Budget honesty: lower the recorded cap below the measured endTick → `ci/l1-gate.test.ts` real-repo leg RED (existing DW-80 witness — proves the re-recorded number is load-bearing).
9. Entry convention: rename `sim/index.js` → `tools/gen-registry.mjs` fails "sim source not found" (build + drift gate RED) — the two entry paths are law.

## Auto Run Result

Status: ready-for-dev
Blocking condition: none — planning stage complete; the spec file is left UNCOMMITTED for the lead to gate, pin the baseline fields, and commit. The lead must verify at the gate: (1) the AC7 footprint allow-list incl. the single named Core-test exception; (2) DW-79's claim lands through the owner-only AGENTS.md action, not the story diff; (3) the `warnings: ['oversized']` flag and the keep-one-unit call; (4) the registration append is run by the implement stage (a real ledger write — the lead's call whether the story commit or the lead carries it), and the L1 budget re-record precedes it.
