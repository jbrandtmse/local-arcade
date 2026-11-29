---
title: 'Story 2.8: Epic 2 gap-fill — scanner blind spots, the camera flip, and the shared boot narrative'
type: 'bugfix'
created: '2026-11-29'
status: 'in-review'
baseline_revision: '671dff0e5182be0bcc325531cc8b3ae1584644ce'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '_bmad-output/planning-artifacts/architecture/architecture-local-arcade-2026-11-19/ARCHITECTURE-SPINE.md'
  - '_bmad-output/implementation-artifacts/epic-2-context.md'
warnings: ['multiple-goals', 'oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** Four deferred-work entries block Epic 2's close (the U10 gap-fill charter while Story 2.7 is stopped). DW-46: the AD-1/AD-2 import-direction gate `ci/depcheck.mjs` mis-scans any file containing a `${}`-bearing template literal — the closing backtick opens a bogus template token that swallows the rest of the file, so an import placed after such a template is never seen and an AD violation passes green. DW-66: source-scanning test legs strip comments with a naive `replace(/\/\/[^\n]*/g, "")` chain that cuts at any `//`, including inside string literals, so a banned primitive or claim token planted after `//` inside a literal is invisible to the vocabulary census and ban scans. DW-62: `core/main-boot-qa.test.ts` boot-tier legs share one boot narrative (boot-2 handle, boot2AtPump, absolute panelCount/matchMedia counters, index-picked pages) and are deterministic in declaration order only. DW-24: the owner-reported camera flip/slams-to-floor at extreme yaw was never reproduced; the 2.0 law pin was an honest triage, and no executed leg asserts the shipped camera's pitch stays bounded under full horizontal drag sweeps.

**Approach:** Fix the token walk once — template-substitution mode tracking — so depcheck sees every specifier at every position; rebuild the two named comment-strips on that same walk so comments are removed only where the scanner says a comment is; convert the boot-tier file to per-test hermetic legs (self-booted handles, delta counters) while keeping its boot model; and close DW-24 with falsifiable pins at the law tier plus an executed boot-tier leg that drives big drags through the shipped input path and reads the real camera Euler.

## Boundaries & Constraints

**Always:**
- Every fix carries a named falsifying mutation (Rule 19), and every added/changed test passes on a fresh environment, in either order.
- `ci/depcheck.mjs` stays a deterministic zero-LLM gate (AD-18) and its stderr citation format stays byte-stable.
- The look law stays plain-arithmetic wrap + clamp (AD-4); the camera basis law (YXZ order, rotation from state) is not changed.
- DW-24 is closed once, pinned falsifiably (the cross-story dependency ruling); DW-69 (cue loop-phase quality) is NOT folded in.

**Never:**
- No change to `core/player.ts` or `core/main.ts` laws — measurement shows the 2.0 wrap+clamp law ships and holds; no root-cause assumption for the unreproduced browser flip.
- No new browser dependency or browser harness — the executed browser tier belongs to the Epic 3 harness; the browser half of DW-24 rides the lead's smoke.
- No test-framework adoption or new boot model — hermeticity is per-leg baseline capture; no games/ edits; no runtime/CI LLM calls.
- Do not sweep other naive-strip sites beyond DW-66's two named sites — DW-33 stays wontfix-accepted.
- Never touch `_bmad-output/unattended/` or the untracked `sprint-status.yaml` copy under planning-artifacts.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Import after `${}` template (DW-46) | core file: a `${}` template, then `import … from "../games/x"` | depcheck cites that line:column, exits non-zero | Existing citation format |
| Purity import after template (DW-46) | sim or presentation file with a `${}` template, then a banned import | Same citation under the sim/presentation purity rule | Same |
| Nested substitution / object literal (DW-46) | `` `${ {c:1} }`` or a template inside a substitution | Scanner re-enters template mode at the closing backtick; later specifiers still visible; no false red on the braces | Final frame depth 0 |
| Legit template usage (DW-46) | compliant file, templates anywhere, import before or after | depcheck green | — |
| `//` inside a string literal (DW-66) | `const u = "https://…"` plus a planted banned token after `//` inside a literal | String-aware strip keeps the literal intact; the census/ban scan SEES the planted token (fixture red) | Comments removed only at comment tokens |
| `//` inside template text (DW-66) | backtick text containing `//` | Text survives stripping | — |
| Real comment holding a banned token (DW-66) | `// localStorage` in a comment | Comment removed; scan stays green | — |
| Solo-run boot leg (DW-62) | `node --test core/main-boot-qa.test.ts --test-name-pattern "<leg>"` | Leg boots its own boot, reads only its own handles/deltas, green | — |
| Full-yaw sweep with both pitch clamps (DW-24) | cumulative aim dx past four full turns, dy alternating into ±clamps | Every step: abs(pitch) <= PITCH_LIMIT, yaw in [-pi, pi); after pumps, camera Euler abs(x) <= 85 deg, order YXZ | — |
| Browser flip repro attempt (DW-24) | lead smoke drag beyond one full turn | View never slams to floor; if reproduced, a fresh DW entry — the spec does not guess the mechanism | failed-smoke re-open |

## Code Map

- `ci/depcheck.mjs` — `moduleSpecifiers()` :70-96, the bare `scanner.scan()` walk; its `specHits()` feeds all three gates (core→games, sim purity, presentation purity). DW-46 root cause MEASURED, not guessed: token dump shows TemplateHead, then the substitution's `}` treated as an ordinary CloseBraceToken and the closing backtick emitted as a bogus NoSubstitutionTemplateLiteral spanning to EOF — specifiers after it are never tokenized. Probe pair matches the ledger: template-then-import green/uncited, import-then-template cited.
- `ci/depcheck.test.ts` — fixture harness (`fixtureCore`/`fixtureTree`, `run()` via `execFileSync(process.execPath, [SCRIPT, "--root", dir])`); an existing leg covers only no-substitution templates; DW-46 legs land here.
- `core/no-ui-dom.test.ts` — module-scope `strip()` :27 (the two-regex naive chain), consumed by the settings-ui leg :128, createElement census :162, localStorage scan :209, main.ts frame scan :268, camera-law legs :289/:299. The file-head comment :23-26 records the one-strip-site-per-file convention (DW-33's posture).
- `core/site-page.test.ts` — AC4 hex-scan chain :299-312; AC4/AC5 marketing+claim vocabulary census :316-334. DW-66 names these replace chains.
- `core/main-boot-qa.test.ts` — the boot narrative: module-scope fake globals :195-305 (bodyAppended/bodyRemoved, matchMediaQueries, rAF pumps, fakeMs, storeMap), boot-1 via top-level `await import("./main.ts")` :305; boot-2 `?settings-boot` :658 with absolutes (panelCount===3 :662, matchMediaQueries.length===1 :667, camerasBuilt.length===2 :668, page2 index-pick :664); boot-3 :709 reads boot-2's handle + `boot2AtPump` :651/:706; probe-fail boot :787 (`webgl2Mode="null"`); throw-seam boots :826/:852 (armed via `globalThis.__threeShimThrow`, disarmed in finally); 2.3 bleed legs `slice(-N)` :358-367; `page1 = bodyAppended[0]` :746. The baseline-capture idiom (`appended0` slice) already exists from 2.5.
- `core/main-boot-three-shim.mjs` — recording seams: `camerasBuilt` (subclass of the REAL three PerspectiveCamera — so main.ts's `camera.rotation.set(pitch, yaw, 0)` lands on a real Euler; a DW-24 leg reads `.rotation.x/.y/.order` with NO shim change), `pointLightsBuilt`, WebGLRenderer stub, throw seams.
- `core/player.ts` :196-205 — the shipped look law: plain-arithmetic yaw wrap, pitch clamp at `PITCH_LIMIT = 85 deg`, `MOUSE_SENSITIVITY`. Pin-only target; no edit.
- `core/player.test.ts` :91-159 — existing pins: pitch clamps, yaw modulo accumulation, the 2.0 24-pi drive leg (canonical range per step, basis identity). The DW-24 sweep leg lands here.
- `core/main.ts` :279/:882/:886 — camera basis: `rotation.order = "YXZ"`; per-frame `camera.rotation.set(ep.pitch, ep.yaw, 0)` / `(p.pitch, p.yaw, 0)`.
- `core/main-glue.test.ts` :60-71 — existing text pins for the basis; the boot leg backs them at the executed tier (mutation candidate: swap the `rotation.set` arg order).
- `core/room/tokens.ts` — the DW-46 witness: `toCss` :102 uses a `${}` template; the file has no imports today, so post-fix a leg appends one after the template and must see it cited.
- `_bmad-output/implementation-artifacts/deferred-work.md` — DW-24 :152, DW-46 :278, DW-62 :368, DW-66 :394. The ledger is touched only through its owning skill, never hand-edited.

## Tasks & Acceptance

**Execution:**
- `ci/scan-support.mjs` (new) — one template-mode-aware token walk (substitution-frame stack: push depth 0 at TemplateHead, count OpenBrace inside the top frame, at the frame's closing CloseBrace call `reScanTemplateToken()` — capital S — so it returns TemplateMiddle (frame resets to depth 0, stays pushed) or TemplateTail (frame pops)), plus `stripComments()` built on that walk (drop only SingleLine/MultiLine comment trivia token spans).
- `ci/depcheck.mjs` — consume the shared walk in `moduleSpecifiers()` (the bare-scan loop moves into scan-support) -- DW-46: gates see specifiers at every position.
- `ci/depcheck.test.ts` — DW-46 legs: `${}`-template-then-core→games import cited red; the same shape in a sim source and a presentation source cited red under their purity rules; nested substitutions and `{c:1}` object literals inside `${}` cited without false-red; a compliant template-heavy file stays green.
- `core/no-ui-dom.test.ts` — replace `strip()` internals with the shared `stripComments()` (the one-site-per-file posture survives) AND add the DW-66 planted-token leg: a fixture source whose banned token sits after `//` INSIDE a string literal is SEEN by the ban scan (red); the same token inside a real comment stays invisible (green).
- `core/site-page.test.ts` — replace the AC4/AC5 replace-chains with the shared `stripComments()` AND add the matching planted-token leg for the marketing/claim census (token after `//` inside a literal is seen; in a comment it is not).
- `core/main-boot-qa.test.ts` — DW-62: a file-local `bootWith(seam)` helper boots a fresh `./main.ts?gapfill-<n>` and returns boot-scoped handles (that boot's appends slice, cameras, lights, matchMedia calls, pointer-lock delta, own debug); rehome boot-2/boot-3/probe-fail/throw-seam/2.3-bleed/2.4/2.5 legs onto self-booted handles + delta counters; boot-2 self-commits its settings rows instead of riding boot-1's walk-out commit; drop `boot2AtPump`, `page1 = bodyAppended[0]`, and index-picked pages. Keep the module boot-1 as the file's fixture and keep arcs that ARE one document (walk-out/return) on one self-created boot.
- `core/main-boot-qa.test.ts` — DW-24 executed leg: dispatch big aim drags through the shipped input path (the path 2.4's drag leg uses), pump past cumulative yaw > 4*pi with dy alternating both clamps, read the shim-recorded camera's real Euler: |rotation.x| <= PITCH_LIMIT at every observed frame, order stays YXZ.
- `core/player.test.ts` — DW-24 law leg: full-turn yaw sweep driving pitch past both clamps alternately; |pitch| <= PITCH_LIMIT every step; falsified by weakening either clamp.

**Acceptance Criteria:**
- DW-46: Given a core file with a core→games import placed after a `${}`-bearing template, when `node ci/depcheck.mjs` runs, then the import is cited and exit is non-zero; and reverting the substitution-frame tracking turns that leg green (the pin bites). No legit template construct produces a false citation; the repo itself stays green.
- DW-66: Given a banned primitive or claim token planted after `//` inside a string literal in a fixture, when the ban scan / vocabulary census runs, then the token is seen (leg red); the same token inside a real comment stays invisible; reverting a strip to the naive chain reddens the planted leg. Both named sites (`no-ui-dom`, `site-page`) are string-aware.
- DW-62: Given every converted boot-tier leg run SOLO by name-pattern, then it passes against its own boot and its own counters; forward AND reversed `node --test` runs of the changed files stay green.
- DW-24: Given the look law swept through full yaw turns with pitch driven through both clamps, then pitch never leaves ±85° and yaw never leaves [-pi, pi); given the boot-tier drag past four full turns, then the live camera's Euler keeps |x| <= 85° with order YXZ, and swapping the `rotation.set` argument order in `core/main.ts` reddens that leg. The browser flip stays labelled-unreproduced: the lead's smoke drag beyond one full turn is the check; a repro opens a fresh DW entry.
- `npm run typecheck` stays clean; no new npm dependency; depcheck's stderr format unchanged.

## Design Notes

Governing architecture ids: AD-1 (CI depcheck fails core→games imports — the gate DW-46 blinds), AD-2 (sim/presentation import purity — same walk, same blind spot), AD-4 (contract math: keep angles wrapped; the wrap stays plain arithmetic), AD-17 (mouse-look input — the drag path the executed leg drives), AD-18 (deterministic zero-LLM CI gates — depcheck's character unchanged), AD-24 (diegetic integrity — the vocabulary census DW-66 blinds).

Integration ACs (Rule 1): no new Core service. The one new component is `ci/scan-support.mjs` — Consumes: `typescript/unstable/ast` only; Consumed-by: `ci/depcheck.mjs` (`moduleSpecifiers`) and the two source-scanning test files. Observable effect: a scan that sees every import specifier regardless of template position, and comment removal that only removes real comments.

Extend, don't copy: the template-mode law lives once, in scan-support's token walk; depcheck's walk moves into it, and `stripComments()` is built on it. Two independent hand-rolled scanners would be the DW-33 failure mode restated.

Decided in-stage:
- DW-24 closes with NO law change: the 2.0 wrap+clamp law ships at `core/player.ts:196-205` and holds at the law tier (measured); the browser flip was never reproduced (2.0's pre-fix failure was the range violation, not the floor slam — mechanism stays labelled inference). The honest deliverable is the missing falsifiable pin: the executed boot-tier camera leg (the shim camera is a real three camera, so the Euler main.ts writes is readable — no shim change needed), the player-tier sweep leg, and the lead's browser smoke as the only tier that can reproduce the reported symptom.
- DW-46 root cause is measured (probe pair + token dump above); the fix shape (frame stack + `reScanTemplateToken`) was verified in scratch against nested templates and object-literal substitutions with final frame depth 0.
- DW-62 keeps the module boot-1 as the file fixture — the ledger calls this low-risk QA-tier work, not a harness rewrite; hermeticity = extend the 2.5 baseline-slice idiom to handles and counters, assert deltas not absolutes.
- DW-66 settles on string-aware strip over pinning the slip: the entry offers both; pinning the slip would freeze a scan that stays blind. DW-33 stays wontfix-accepted — only the two named sites unify; the other naive chains (storage, main-glue, atmosphere, manager) keep DW-33's reopen_if.
- multiple-goals warning carried deliberately: the four DW dispositions ride one story by the lead's dispatch (the 2.0 spec precedent for the same warning).

## Verification

**Commands (loop — per pass):**
- `node --test ci/depcheck.test.ts` -- DW-46 legs green; then mutation: delete the frame-stack/`reScanTemplateToken` handling → the after-template legs go green (proves the pin) → restore.
- `node --test core/player.test.ts` -- DW-24 sweep leg green; mutation: weaken one clamp branch → leg red → restore.
- `node --test core/main-boot-qa.test.ts` -- converted legs green forward; DW-24 camera leg green; mutation: swap `rotation.set` args in `core/main.ts` → leg red → restore.
- `node --test core/main-boot-qa.test.ts --test-name-pattern "<each converted boot-tier leg name>"` -- each leg green SOLO (DW-62 hermeticity probe).
- `node --test core/no-ui-dom.test.ts core/site-page.test.ts` -- planted-literal legs behave per the matrix; mutation: revert `strip()` to the naive chain → planted leg red → restore.
- `node ci/depcheck.mjs` -- repo green (no current source violates AD-1).

**Commands (once):**
- `npm run typecheck` -- clean.
- `npm test` -- full suite green; then run the story's changed test files listed in reverse order — green.
- `node ci/lint-bans.mjs` -- green; `node tools/gen-registry.mjs && git diff --exit-code -- generated/` -- no drift.
- `npm run build` -- once per story.

**Manual checks (lead, browser):**
- Drag the mouse full turns left/right in Chrome: the view never slams to the floor. If reproduced, record it as a fresh DW occurrence via the ledger's owning skill (the browser tier, not this spec, owns the reported symptom).

Shared surfaces: none — no production count/list added, no pinned output format changed; depcheck's stderr stays byte-stable.

Hermetic criterion: every added or changed test passes on a fresh environment, in either order — forward and reversed file order, and each converted boot-tier leg also passes alone by name-pattern.

## Auto Run Result

Status: ready-for-dev
Blocking condition: none
