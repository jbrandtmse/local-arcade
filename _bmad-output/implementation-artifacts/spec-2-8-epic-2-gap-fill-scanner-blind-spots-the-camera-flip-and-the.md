---
title: 'Story 2.8: Epic 2 gap-fill — scanner blind spots, the camera flip, and the shared boot narrative'
type: 'bugfix'
created: '2026-11-29'
status: 'done'
baseline_revision: '671dff0e5182be0bcc325531cc8b3ae1584644ce'
baseline_commit: '671dff0e5182be0bcc325531cc8b3ae1584644ce'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '_bmad-output/planning-artifacts/architecture/architecture-local-arcade-2026-11-19/ARCHITECTURE-SPINE.md'
  - '_bmad-output/implementation-artifacts/epic-2-context.md'
warnings: ['multiple-goals', 'oversized']
deferred:
  - summary: >-
      The shared token walk tolerates desync: a regex-literal brace inside a `${}`
      substitution (and unbalanced templates generally) silently drops every token
      after the desync point, and both consumers discard forEachToken's non-zero
      final frame depth, so a desynced scan passes green.
    evidence: |-
      Measured real at the cited location: with `${ /x{2/.test(s) }` followed by an
      import, moduleSpecifiers returns [] and forEachToken ends at frame depth 1;
      `/from "games\/x"/` yields a bogus specifier citation. Pre-existing, not
      caused by this story: a probe of the baseline depcheck inline walk versus the
      new shared walk on identical regex/template fixtures returned identical
      outcomes (both blind, same false citation), so the refactor moved the
      blindness rather than introduced it; no repo source triggers it and valid-TS
      files balance (typecheck guards upstream).
    location: >-
      ci/scan-support.mjs:39-65 (forEachToken frame-stack law), consumed by
      ci/depcheck.mjs and stripComments
    severity: medium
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

### Review Findings

Epic-cycle code review 2026-11-29 — layers: blind-hunter (re-launched once after an API timeout; the first attempt wrote nothing — HEAD/tree re-verified unchanged), edge-case-hunter, verification-gap, acceptance-auditor (zero findings). 13 raw rows (12 layer + 1 reviewer-discovered during verification) -> 9 entries: 0 high, 6 med, 3 low; 1 dismissed. Patches applied in-pass (working tree, uncommitted — the lead commits). Pinned new tests: test-first (the substituted-dynamic leg was RED against the unpatched scan-support before the clause fix) plus three mutation witnesses, each restored md5-identical (`ci/scan-support.mjs` patched md5 `fa6b13bf62def0840616e062e6848df4` at every restore).

- [x] [Review][Patch] [med] [blind-hunter] The skip/entry leg's DW-62 self-cleanup uses a panel COUNT as a slice INDEX — `bodyAppended.slice(panels0)` lands on an earlier leg's already-closed panel in every run that precedes a panel; the delta assert reads +1 while THIS leg's panel stays open (the leg's "closed by its own Back / slot free" claims lie in subset runs). — FIXED: captured-length baseline (`appended0 = bodyAppended.length`) per the other legs' idiom + comment naming the trap; leg green solo and in the deep-link-before-skip subset.
- [x] [Review][Patch] [med] [edge-case-hunter] A `${}`-bearing dynamic specifier (`import(\`games/t/${x}/sim\`)`) passes the AD-1 gate GREEN uncited — `moduleSpecifiers`' dynamic clause read only string/no-substitution-template tokens, so a real Core->game import shape is invisible to the gate (AD-1's "fails any Core→game import"). — FIXED in `ci/scan-support.mjs`: the clause takes TemplateHead and cites the head segment (an unverifiable dynamic specifier is flagged, never missed); pinned by the new leg (red-first witness).
- [x] [Review][Patch] [low] [edge-case-hunter] The dynamic clause lacks the DotToken guard its `from` sibling has: `holder.import("…")`/`holder.require("…")` method calls get captured as specifiers (false-red risk on legit code). — FIXED: `prevPrevPrev !== DotToken` guard + green half of the new leg (mutation witness: dropping the guard reddens it).
- [x] [Review][Patch] [med] [blind-hunter+verification-gap] The bare side-effect clause (`import "games/x"`) had NO red leg anywhere — setting `sideEffect=false` left the suite 18/18 green — while the QA block comment claims "every specifier SHAPE" pinned. — FIXED: new leg cites the bare import after a `${}` template at its own line:column; mutation witness: dropping the clause reddens the leg.
- [x] [Review][Patch] [med] [edge-case-hunter] The 2.5 DOM-stacking pin `panelIdx > vignIdx` (panels mount ABOVE the vignette overlay) was dropped in the DW-62 conversion with no executed replacement (only panel-after-PAGE survived). — FIXED: re-pinned inside boot-1's stack in the skip leg (`indexOf(b1vign) < indexOf(panel1)`), AC1/AC2 comment updated to cite it.
- [x] [Review][Patch] [med] [reviewer-discovered during verification] The `#settings`-at-load boot leg leaves the global `location.hash` stub at `"#settings"`; the skip leg's hash pin passes in a full run only because the NEXT leg resets the stub — an intra-file leftovers dependency (proved: the AC4/AC7+skip two-leg subset ran RED at the hash assert before the fix). — FIXED: stub restored immediately after `bootWith` (the hash is consumed by the boot hook at import); subset green, file 15/15.
- [x] [Review][Patch] [low] [blind-hunter] The two new DW-66 comments in `core/no-ui-dom.test.ts` overstate reach ("every scan below") — several ban legs read RAW source (main.ts DOM-write, input, room, entry/workbench, presentation); for them the DW-66 blind spot never existed. — FIXED: comments reworded to the strip-consuming sites + the raw legs' DW-33 posture (inverse edge: a banned word in a comment shows to a raw leg).
- [x] [Review][Patch] [low] [blind-hunter] The boot-qa header "No leg reads live indices … or absolute counters" is false as written (`alignCadence` reads `pumpsRun` for cadence alignment; the skip leg's ordering pins compare live indices within one boot). — FIXED: header reworded to what holds (no global-index PICKS, no absolute counter VALUES; windows are captured-length slices; ordering pins are within-boot) + the regex-safe solo-probe caveat recorded in the header.
- [x] [Review][Patch] [low] [verification-gap] The solo-probe command false-greens on every Node: a verbatim leg name contains `(`, `--test-name-pattern` treats it as a regex group, ZERO legs run, exit green. — FIXED (tracking-doc edit only): the Verification solo-probe line now names a regex-safe fragment and the name-in-output check.
- [x] [Review][Defer] [med] [blind-hunter] The shared walk's regex-literal blindness is BROADER than DW-73 states: not only a brace inside `${}` — ANY top-level regex literal body is lexed as code, so a regex containing quote or `from "`/`import(` adjacency fabricates a specifier citation (FALSE RED, the opposite direction from DW-73's desync framing) and `\/\/`-bearing regexes (URL matching) make `stripComments` eat the rest of the line. `ci/lint-bans.mjs` already demonstrates the positional re-anchor fix. — LEDGER: DW-73 (pre-existing; the baseline inline walk behaved identically); occurrence appended + scope-calibration note (routed owner=burndown). Not re-filed.
- [ ] [Review][Decision-none] — (none; no decision-needed findings)
- Rejected: `[false]` [blind-hunter] "the template-mode law lives here once" is false — `ci/lint-bans.mjs` keeps a second template walker: REFUTED — the header claim is scoped to its named consumers ("shared by the AD-1/AD-2 import gate … and the source-scanning test legs"); lint-bans' walk pre-dates this story, was untouched, and is pinned by its own after-template/nested-substitution legs; the spec's Consumed-by list deliberately scopes lint-bans out. Same refutation adjudicated at the implement-stage triage (rows BH1/VG4).
- Ledger (via `ledger.sh`, by=cr): DW-73 occurrence + calibration note; DW-74 NEW wontfix-accepted — test files sit outside the typecheck program (tsconfig excludes `core/**/*.test.ts`, include omits `ci/`) so story-added test types are verified by no gate (reopen_if=a type error in a `*.test.ts` breaks node type-stripping, or a cited test type is relied on as a pin and mismatches).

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
- `node --test --test-name-pattern "<regex-safe fragment of the leg name>" core/main-boot-qa.test.ts` -- each leg green SOLO (DW-62 hermeticity probe). Review-pass correction (VG2): the flag goes BEFORE the file on the v24 toolchain AND the pattern is a REGEX — a verbatim leg name's parentheses match zero legs and the run passes vacuously; use a regex-safe fragment (e.g. "skip link reaches") and check the leg's own name appears in the run output.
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

**QA pass (2026-11-29): files touched, marked `(QA)`** — `ci/depcheck.test.ts` (QA): 3 new legs (15 → 18); `core/no-ui-dom.test.ts` (QA): 1 new leg (13 → 14). No production file changed; the mutations below were applied to `ci/scan-support.mjs` / `ci/depcheck.mjs` temporarily and every revert md5-verified identical to the implement-stage baseline (`3d4bffbbd333d99292a6c8ac962598e2` / `acaf7f19c41911cd82183e88e3baa6cd`).

QA mutation witnesses (each applied → observed red → reverted; none repeats the lead's four):
- mutation: `moduleSpecifiers`' dynamic clause → `const dynamic = false;` (ci/scan-support.mjs) → "QA DW-46: dynamic import() and require() specifiers AFTER a ${} template are cited at their own lines" red (fixture passes green); the two pre-DW-46 dynamic legs red with it (15 pass / 3 fail).
- mutation: `staticFrom` loosened to match FromKeyword at `prev` OR `prevPrev` → "QA: a .from(...) method call and a { from: \"...\" } object key draw no citation (no false red)" red — the object key gets a false citation (17 pass / 1 fail).
- mutation: AD-1 message reworded "Core imports games/**:" → "Core imports from games/**:" (ci/depcheck.mjs) → only "QA: depcheck's stderr citation format is byte-stable (exact bytes for a known violation)" red — every regex leg stays green (17 pass / 1 fail).
- mutation: delete the CloseBrace-at-depth-0 `reScanTemplateToken` branch from `forEachToken` (ci/scan-support.mjs) → "QA (DW-66 x DW-46): the strip stays correct AFTER ${}-bearing templates — brace-depth substitutions keep comment detection aligned" red at the comment-still-REMOVED assert (no-ui-dom.test.ts:459); collateral: the DW-11 camera-blind leg red too (same shared walk).
- mutation: revert `stripComments` to the pre-DW-66 naive regex chain (ci/scan-support.mjs) → "DW-66 (Story 2.8): the marketing/claim census is string-aware — a token planted after // INSIDE a string literal or template text is SEEN..." (core/site-page.test.ts — the SECOND named strip site) red (8 pass / 1 fail); this is that leg's first observed red, at a different site than the lead's no-ui-dom `strip()` witness.

QA verification runs: each of the 4 new legs green SOLO by name-pattern (flag BEFORE the file — v24 quirk); the story's five test files in reversed order 72/72; `ci/depcheck.test.ts` 18/18, `core/no-ui-dom.test.ts` 14/14, `core/site-page.test.ts` 9/9 post-revert; `npm test` 558/558 (554 + 4); `npm run typecheck` clean; `node ci/depcheck.mjs` and `node ci/lint-bans.mjs` green.

**Review pass (2026-11-29): files touched, marked `(review)`** — `ci/scan-support.mjs` (review): `moduleSpecifiers` dynamic clause now takes TemplateHead (a `${}`-bearing `import(...)`/`require(...)` specifier is cited at its head segment — an unverifiable dynamic specifier is flagged, never missed) and gained the DotToken member guard (`x.import(...)`/`x.require(...)` draw no citation); `ci/depcheck.test.ts` (review): 2 new legs (18 -> 20); `core/main-boot-qa.test.ts` (review): skip-leg captured-length baseline, vignette-below-panel order re-pin, hash-stub hygiene in the `#settings`-at-load leg, header + comment rewords; `core/no-ui-dom.test.ts` (review): comment scope rewords only. No law file (`core/player.ts`, `core/main.ts`) or shim changed. Patched `ci/scan-support.mjs` md5 `fa6b13bf62def0840616e062e6848df4`.

Review mutation witnesses (each applied to `ci/scan-support.mjs` -> observed red -> reverted, restore md5-identical to `fa6b13bf...` at every step; none repeats QA's five or the lead's four):
- test-first witness: the "DW-46 (review): a ${}-bearing dynamic import specifier..." leg was written against the UNPATCHED clause and ran RED (fixture passed green uncited — the EC1 blind spot proven); green after the clause fix.
- mutation: `sideEffect` clause -> `const sideEffect = false;` -> "DW-46 (review): a bare side-effect games import after a ${} template is cited at its own line" red (the bare import passes green uncited; 1 pass / 1 fail of the review legs); the other 18 legs unaffected.
- mutation: `token === SyntaxKind.TemplateHead` -> `false` in the token clause -> "DW-46 (review): a ${}-bearing dynamic import specifier..." red (specifier vanishes, fixture green).
- mutation: drop `prevPrevPrev !== SyntaxKind.DotToken` from the dynamic clause -> member-call half of the same leg red (`holder.import("games/a")`/`require(...)` get false citations).
- (boot-tier) the skip-leg baseline fix, the vignette order re-pin and the hash-stub hygiene are verified by runs, not mutations: skip leg green SOLO; the previously-RED two-leg subset `--test-name-pattern "AC4/AC7|skip link reaches"` green after the fixes; full file 15/15.

Review verification runs (all foreground, one suite per call, on the patched tree): `ci/depcheck.test.ts` 20/20; `node ci/depcheck.mjs` repo-green (the TemplateHead clause cites nothing in the real tree — no new false red); `core/main-boot-qa.test.ts` 15/15 + solo + subset as above; `core/no-ui-dom.test.ts` 14/14; `core/site-page.test.ts` 9/9; `core/player.test.ts` 16/16; `npm test` 560/560 (558 + 2); `npm run typecheck` clean; `node ci/lint-bans.mjs` green; `node tools/gen-registry.mjs && git diff --exit-code -- generated/` no drift; the five changed test files REVERSED order 74/74. `npm run build` not re-run by review: the review delta touches `ci/` and test files only — no bundle input changed.

## Review Triage Log

### 2026-11-29 — Review pass
- verdicts: 16 findings — high 0, medium 2, low 8, false 6, maybe-false 0
- findings:
  - `[false]` `[reject]` [intent-alignment] DW-66 lives at the strip-helper surface, not the scan-run surface — no real ban/census scan runs over a planted fixture. Refuted: the fix is the shared primitive itself; every real scan leg consumes the fixed `strip`/`stripComments`, so a token planted after `//` inside a literal is no longer invisible to any scan — the legs pin the scan expression plus the named mutation pin, and the Tasks bullets never asked for scan-leg parameterization.
  - `[false]` `[reject]` [intent-alignment] DW-62 "self-booted handles" bullet vs the implemented hybrid (2.3-bleed/2.5/2.4-arc legs stay on the frozen boot-1 snapshot). Refuted: the Design Notes' "keep module boot-1 as the fixture" reading is the implemented one and the AC's testable bar is met — every leg green solo by name-pattern and the changed files green in reversed file order (node --test gives each file its own process).
  - `[false]` `[reject]` [intent-alignment] "Assert deltas not absolutes" incomplete — snapshot absolutes remain (`boot1.cameras[0].fov === 60`, `vignIdx > 1`). Refuted: cross-boot absolutes are all gone (no panelCount/camerasBuilt.length/bodyAppended[0] picks); within-boot absolutes against the frozen snapshot are the 2.5 baseline-slice idiom the Design Notes say to extend; delta form is fully realized on every `bootWith` leg.
  - `[false]` `[reject]` [intent-alignment] "boot-2 self-commits its settings rows" implemented as a device-store pre-write, not a commit through the shipped settings path. Refuted: the pre-write goes through the shipped `encodeRows`/SETTINGS_KEY and boot reads it through the shipped path; the committed-write half stays pinned at the boot-1 walk-out tier, un-dropped.
  - `[low]` `[patch]` [verification-gap] boot-qa header comment certifies "the file runs green forward AND reversed" — in-file reordering would red the boot-1-aliased pins (`:495` fov 60 vs `:611` fov 90 on the same camera object). Fix applied: comment reworded to what actually holds — solo-by-name-pattern green plus per-file process isolation (the project convention reverses FILE order); the flagged first-visit leg was proven solo-green.
  - `[low]` `[patch]` [verification-gap] The DW-24 boot leg's `cumulativeRad > 4 * Math.PI` assert is test-side arithmetic that can never fail (same defect as BH6 — same group). Fix applied: variable and assert removed; extremeness carried by the per-frame bands plus the final "ends pinned ON a clamp" assert on the executed real camera.
  - `[low]` `[reject]` [verification-gap] The spec's solo-probe command puts `--test-name-pattern` after the file — silently ignored on the review environment's Node v24 (all 15 legs ran; false green). Rejected: the fix would edit this build's own `## Verification` line; handled operationally — every solo probe this pass ran the flag BEFORE the file, and the v24 quirk is recorded in Auto Run Result residual risks.
  - `[false]` `[reject]` [verification-gap] Comment-vs-code drift: the "walk lives once" posture overstates unification while `ci/lint-bans.mjs` keeps its own substitution walk. Refuted (same refutation as BH1): the comments name their scope, lint-bans' separate walk pre-existed untouched and its template visibility is pinned at its own boundary (`ci/lint-bans.test.ts` nested-substitution and after-template legs), and the spec's Consumed-by list deliberately scopes lint-bans out.
  - `[false]` `[reject]` [blind-hunter] "The template law lives once claim is false repo-wide" — two divergent template-mode walks after this change. Refuted: the cited comment is scoped — scan-support.mjs:1-4 says the ONE walk is shared "by the AD-1/AD-2 import gate … and the source-scanning test legs", not repo-wide; lint-bans' independent walk predates this story, was untouched by it, and is pinned by its own tests; two walks existed before and after.
  - `[medium]` `[defer]` [blind-hunter] The shared walk has no regex-literal handling: a brace inside a `${}` regex reopens a swallowed literal so an import planted after it passes depcheck green again, and regex bodies yield false specifier citations. Deferred as pre-existing: measured real (`${ /x{2/.test(s) }` → specifiers `[]`, frame depth 1) but the baseline inline walk behaved IDENTICALLY on the same fixtures (probe OLD vs NEW), the refactor moved rather than introduced the blindness, and no repo site triggers it — recorded in frontmatter `deferred`.
  - `[medium]` `[defer]` [blind-hunter] `forEachToken`'s non-zero final frame depth is a canary no gate reads — depcheck and stripComments discard it, so the blinded regex case returns partial specifiers and exits green. Deferred, grouped with the row above (same root cause: walk desync tolerance; entry severity medium); the only depth pin is `ci/depcheck.test.ts:188`, never the gate itself — same frontmatter `deferred` entry.
  - `[low]` `[patch]` [blind-hunter] The self-boot "reached the debug handle" guards are vacuous on a fault-contained boot: `window.arcadeDebug` keeps the PREVIOUS boot's handle, so `assert.ok(d2)` / `assert.ok(bx.debug.settings)` pass trivially and their comments assert a false mechanism. Fix applied: deep-link and AC5 X/Y guards strengthened to `assert.notEqual(debug, debugBefore)` (reachability pin), comments now state the previous-handle mechanism and name the content pins that carry the rest.
  - `[low]` `[patch]` [blind-hunter] The `settingsX` provenance comment claims the values "mirror what the walk-out sequence used to leave behind" — the removed leg left KeyQ / sens 100, not KeyV / sens 50. Fix applied: reworded — a fixed self-consistent non-default payload every pin reads independently of any other leg having run first.
  - `[low]` `[patch]` [blind-hunter] Both DW-24 legs' `cumulativeRad > 4 * Math.PI` asserts are arithmetic the test itself accumulates — they can never fail against the system (same group as VG2). Fix applied in both files: dead variable and assert removed; per-step bands plus the ends-pinned-on-clamp asserts kept (player.test.ts: 16 half-turn law steps; boot leg: the last drag drives a real clamp on the executed camera).
  - `[low]` `[patch]` [blind-hunter] `core/site-page.test.ts` planted-literal leg hand-copied the AC4 hex/CSS-colour regexes — the drift class the file's own DW-33 comment warns about. Fix applied: patterns lifted to a module-scope `COLOR_LITERAL_PATTERNS` array; the real AC4 leg and the DW-66 planted leg now read the same regex objects.
  - `[low]` `[defer]` [edge-case-hunter] One unhandled boundary in the new walk: a malformed/unbalanced template leaves the frame stack open at EOF and both consumers discard the returned depth (guard snippet offered). Deferred, grouped with BH2/BH3 (same root cause); the hunter's own note concedes valid-TS files always balance (typecheck guards upstream) — no observed failure; same frontmatter `deferred` entry.

## Auto Run Result

Status: done
Blocking condition: none

Summary: Epic 2 gap-fill on the story's four owned items, on top of baseline 671dff0. DW-46: the AD-1/AD-2 import gate's token walk is rewritten once in a new shared `ci/scan-support.mjs` (substitution-frame stack + `reScanTemplateToken`), so specifiers after a `${}`-bearing template are finally seen; five DW-46 legs drive the real gate binary over fixture trees. DW-66: both scan tests' comment-strip swaps to the shared scanner-precise `stripComments` (only reported comment trivia is blanked), with planted-token legs pinning the after-`//`-inside-a-literal shape. DW-62: boot-qa hermeticity — `bootWith(seam)` self-booted handles with boot-scoped windows for boot-2/AC5/probe-fail/throw legs, frozen `boot1` snapshot for the boot-1-fixture legs, and solo-by-name-pattern green per leg. DW-24: law-tier yaw-wrap/pitch-clamp sweep in player.test plus an executed boot-tier drag leg reading the shim's real-three PerspectiveCamera Euler (`|rotation.x| <= PITCH_LIMIT`, order YXZ); `core/player.ts` and `core/main.ts` production code untouched.

Files changed (7, all uncommitted in the working tree per the lead's ownership of commits):
- `ci/scan-support.mjs` (new) — the substitution-frame-stack token walk, `moduleSpecifiers`, and scanner-precise `stripComments`; the single law for the import gate and the strip legs.
- `ci/depcheck.mjs` — inline token walk replaced by `import { moduleSpecifiers } from "./scan-support.mjs"`; citation formatting and output stay byte-stable.
- `ci/depcheck.test.ts` — five DW-46 legs run the real gate via `execFileSync --root` over fixture trees; the nested-frame leg pins `forEachToken` final depth 0.
- `core/main-boot-qa.test.ts` — `bootWith(seam)` mechanism + boot1 snapshot fixture; converted legs self-boot with delta counters; DW-24 boot-tier camera leg; vacuous-handle guards strengthened to `notEqual(debug, debugBefore)`; header/settingsX comments corrected (review patches).
- `core/player.test.ts` — DW-24 law-tier sweep leg (16 half-turn steps, per-step canonical bands, ends pinned ON the clamp); tautological accumulator removed (review patch).
- `core/site-page.test.ts` — DW-66 planted-literal leg for the marketing/claim census; AC4 colour regexes lifted to shared `COLOR_LITERAL_PATTERNS` (review patch).
- `core/no-ui-dom.test.ts` — `strip` swapped to shared `stripComments`; DW-66 planted-token leg at the includes-ban shape.

Review findings breakdown: one review pass (re-dispatch: the prior agent's four layers died with the harness and were re-run fresh — blind-hunter, edge-case-hunter after one timeout retry, verification-gap, intent-alignment), 16 findings — high 0, medium 2, low 8, false 6, maybe-false 0.
- Patches applied: 5 entries / 6 rows, all verdict `low` — boot-qa header comment scope fix (VG1); boot-leg accumulator removal (VG2); vacuous debug-handle guards + mechanism comments (BH4); settingsX provenance comment (BH5); DW-24 accumulator removal in player.test, grouped with VG2 (BH6); site-page shared `COLOR_LITERAL_PATTERNS` (BH7). All fixes recorded in the triage rows.
- Deferred: 1 frontmatter `deferred` entry (severity `medium`, shared root cause: shared-walk desync tolerance — regex brace inside `${}` + discarded non-zero final frame depth), covering 3 rows (BH2, BH3, EC1); probe evidence OLD==NEW on identical fixtures proves it pre-existing, not introduced by this story.
- Rejected (7 rows, reasons logged in the triage rows): BH1 and VG4 `false` — the "walk lives once" comments are scoped, lint-bans' separate walk pre-existed untouched and is pinned at its own boundary; IA1–IA4 `false` — the intent-layer's reading divergences (DW-66 helper-vs-scan surface, DW-62 self-boot-vs-snapshot hybrid, in-snapshot absolutes, boot-2 store pre-write) are all met by the implemented Design-Notes reading and the AC's testable bar (solo-by-pattern + reversed file order); VG3 `low` — its fix would edit this build's own spec Verification line (rejected on that rule; handled operationally by running every solo probe with the flag before the file).
- Follow-up review recommendation: `false` (first pass; no patched entry was `high`, no `medium` patched — patched counts by verdict: low 6, medium 0, high 0).

Verification performed (all foreground, one suite per call, on the patched tree):
- Rule 19 falsification of every verification claim — mutation applied → observed RED → restored, each restore byte-identical by md5:
  1. DW-46: deleted the frame-stack/`reScanTemplateToken` handling in `ci/scan-support.mjs` → the four after-template DW-46 legs RED (planted specifiers lost) → restored; md5 `09501944ab31375f50306dfb2f4feb6f` unchanged; `ci/depcheck.test.ts` 15/15 green.
  2. DW-24 law tier: weakened the upper clamp in `core/player.ts` (`PITCH_LIMIT * 8`) → the Story 2.8 sweep leg and the 2.0 clamp pins RED (13 pass / 3 fail) → restored; md5 `f9cc7d2fa5f9661742c9cf2eedf03613` unchanged; `core/player.test.ts` 16/16 green.
  3. DW-24 boot tier: swapped both `camera.rotation.set` argument orders in `core/main.ts` → the DW-24 boot leg RED at drag 1: `the live camera's pitch Euler -3.140685307179586 exceeded ±85°` → restored via git checkout (file had no working-tree changes); md5 `b7c612da23f84e2c17e8e8a3b85822cc` unchanged; solo probe 1/1 green.
  4. DW-66: reverted `core/no-ui-dom.test.ts` `strip` to the naive regex chain → the planted DW-66 leg RED ("the string literal survives stripping VERBATIM — a naive chain would cut at https:// …", 12/13) → restored; md5 `5424044e95049abec4da3656231859ff` unchanged; 13/13 green.
- Loop commands: `node --test ci/depcheck.test.ts` 15/15; `node --test core/player.test.ts` 16/16; `node --test core/main-boot-qa.test.ts` 15/15; `node --test core/no-ui-dom.test.ts` 13/13 and `core/site-page.test.ts` 9/9; solo `--test-name-pattern` probes green for the converted boot-tier legs (flag before the file); `node ci/depcheck.mjs` silent-green (no AD-1 violation).
- Once commands: `npm run typecheck` clean; `npm test` 554/554 green; the changed test files re-run whole in REVERSE file order (site-page 9/9, player 16/16, no-ui-dom 13/13, main-boot-qa 15/15, depcheck.test 15/15); `node ci/lint-bans.mjs` silent-green; `node tools/gen-registry.mjs && git diff --exit-code -- generated/` no drift; `npm run build` succeeded (the 500 kB chunk warning is pre-existing).
- Hermeticity per the criterion: every added/changed leg passes SOLO by name-pattern (flag before the file) and the changed files pass in reversed file order (node --test isolates each file in its own process); within `main-boot-qa.test.ts` the boot-1 snapshot legs keep declaration order by project convention — the header comment now states exactly this.

Residual risks:
- Node version: `engines` pins Node 26; this review ran on v24.16.0. Every suite, gate and build passed under v24. On v24 a `--test-name-pattern` flag placed AFTER the positional file is silently ignored (VG3) — all solo evidence above used the flag before the file; a lead re-run on the pinned version is unaffected.
- Browser tier: the DW-24 owner symptom stays labelled-unreproduced per the intent; the lead's manual Chrome drag check (Manual checks above) is the remaining evidence for the reported symptom.
- Spec-text wording slip: `## Verification` :106 says the after-template legs "go green" under the DW-46 mutation; the observed and intended result is RED (each leg's own mutation line) — recorded here; the spec body was not edited this pass.
- Delivery: intentionally NOT committed — the lead makes every commit; the reviewed 7-file diff plus this spec sit in the working tree on top of `671dff0`.
