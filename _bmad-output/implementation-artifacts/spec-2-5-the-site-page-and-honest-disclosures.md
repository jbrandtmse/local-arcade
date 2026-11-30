---
title: 'Story 2.5: The site page and honest disclosures'
type: 'feature'
created: '2026-11-28'
status: 'done'
baseline_revision: '7b211e5fedaf494baf2ce9753318d8caf646f5e7'
baseline_commit: '7b211e5fedaf494baf2ce9753318d8caf646f5e7'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - _bmad-output/planning-artifacts/architecture/architecture-local-arcade-2026-11-19/ARCHITECTURE-SPINE.md
  - _bmad-output/implementation-artifacts/epic-2-context.md
warnings: ['oversized']
deferred:
  - summary: >-
      Browser-tier claims for this story — a real screen-reader announcement of the
      canvas entry label, the probe's behaviour against a genuinely WebGL2-less
      browser, real contrast of the page as rendered, and the actual top-level
      navigation to the issues URL — have no executed browser tier. They are pinned
      at the structure/style-values tier (fake-doc census, attribute recorder in
      the boot shim, ui-* token literals) plus the executable boot tier; the
      executed browser tier defers to the Epic-3 harness plus the M1 walk (2.6).
    evidence: |-
      Same posture as 2.1-2.4 frontmatter items: no browser-E2E harness exists
      until Epic 3. A structure pin can keep every literal green while real AT
      semantics render differently — only the walk sees that.
    location: >-
      core/site-page.ts copy/attribute pins in core/site-page.test.ts; setAttribute
      recorder in core/main-boot-three-shim.mjs + core/main-boot-qa.test.ts
    severity: low
  - summary: >-
      Pre-boot "underpowered" detection is bounded to the WebGL2 support floor
      (the three 0.187 renderer floor, main.ts:149-158 comment): the synchronous
      probe proves 3D support, not speed. Slowness on capable-but-weak hardware
      stays covered by the shipped Epic-1 slow-init and stall laws (entry.ts
      ENTRY_TIMEOUT_MS / ENTRY_TIMEOUT_TICKS), which run after canvas creation
      and keep their exact-tick pins untouched. That coverage split is inference,
      labelled here, not a measurement.
    evidence: |-
      No pre-canvas performance signal exists that does not itself construct a
      GL context and render (which is the canvas the story must not half-load).
      UX-DR15's pre-canvas sentence names only "Needs a modern desktop browser
      with 3D support".
    location: >-
      core/site-page.ts probe3d(); core/entry.ts L119-121, L135-139 (read-only)
    severity: low
  - summary: >-
      Where focus and the assistive-tech announcement land after the page is
      dismissed is unpinned at every executed tier: the entry button is removed
      from inside the focused subtree and the revealed canvas carries
      role="img" + aria-label but no tabindex, so real AT focus drops to
      <body>; whether that strands a screen-reader visitor is observable only
      in a browser (maybe-false at the shipped tiers — neither the fake-doc nor
      the boot stub models focus at all).
    evidence: |-
      Settles at the Epic-3 browser harness / M1 walk: Tab to the entry
      control, press Enter, observe where focus and the announcement go. If
      the canvas needs a tabindex or the dismissal needs an explicit focus
      move, that lands with the browser tier.
    location: >-
      core/site-page.ts close(); core/site-page.test.ts dismissal legs;
      core/main-boot-qa.test.ts skip/dismissal legs
    severity: medium (unverified)
  - summary: >-
      The source-scanning legs strip comments naively (cut at any //, including
      inside string literals), so a banned primitive token or claim vocabulary
      planted inside a string literal after // stays invisible to the
      vocabulary census and banned-token scans — a pre-existing 2.4 convention
      limit (the settings-ui leg shares it) that this story's leg extends
      rather than introduces; today it only truncates the ISSUES_URL literal,
      harmlessly.
    evidence: |-
      Settles when the strip becomes string-aware, or when a planted token
      after // inside a literal is shown slipping past a pin.
    location: >-
      core/no-ui-dom.test.ts strip(); core/site-page.test.ts AC4/AC5 replace
      chain (same idiom as the 2.4 settings-ui leg)
    severity: low
---

<intent-contract>

## Intent

**Problem:** There is no site page. A first-time Visitor arriving by link is dropped straight into the street-door beat with no entry, no controls list, no honest disclosure of what the room needs (mouse+keyboard, first-person, stereo, bright moving lights, desktop only, English v1), no path to the repo issue page, and no skip-link to Settings; the canvas carries no name for assistive tech; and the Epic-1 unsupported/underpowered story only surfaces after renderer construction rather than as a pre-canvas state on a page. Story 2.6's walk lands on this page, and its spike verdict (claim or disclaimer for non-sighted completion) must later be written here — the claim is NOT made in this story.

**Approach:** `core/site-page.ts` — the third outside-fiction DOM module after workbench.ts and settings-ui.ts (same injected-doc idiom, same token fence) — mounts first in the boot try block, before the renderer is ever constructed. Its mount runs a synchronous WebGL2 support probe (throwaway `createElement("canvas")` + `getContext("webgl2")`, never appended); on failure `bootArcade()` never runs (zero body canvases, entry never half-loads) and the page renders the Epic-1 workbench panel content on itself (imported WORKBENCH_HEADING/WORKBENCH_ACTION + the UX-DR15 sentence + Reload). On pass, boot proceeds exactly as shipped — the entry beat keeps ticking behind the opaque page (the 2.4 `#settings`-at-load posture) — and the page's entry control dismisses it. The canvas gets its assistive-tech entry label via setAttribute at construction. The page exports an empty CLAIM_ROWS array rendered verbatim: Story 2.6's spike outcome writes its claim or disclaimer through that one data seam; this story ships the negative law.

## Boundaries & Constraints

**Always:**
- Single-document, single-entry: `index.html` body stays exactly `["script"]`; the page is code-grown DOM, mounted before anything else touches the body.
- Detection-before-canvas: `probe3d()` runs at page mount, before `new THREE.WebGLRenderer` (main.ts:172). Probe fail => `bootArcade()` is never called; body canvas count stays 0; the page shows the failure block (WORKBENCH_HEADING + "Needs a modern desktop browser with 3D support" + WORKBENCH_ACTION, reload via the workbench injected-reload idiom — module never names `location`).
- Post-probe boot throws keep their containment: the boot catch no longer calls `mountWorkbench` — it hands the failure to the page controller (`showFailure()`, removing any already-appended 3D canvas through the page's own single `removeChild`) so the failure panel lives on the page (the AC). `mountWorkbench({` call sites drop 2 -> 1 (the frame-stall swap keeps the painted panel; the mid-run stall law entry.ts:135-139 stays byte-identical — AC's "before the canvas" is the pre-boot tier).
- The entry button dismisses the page; the beat was never gated: entry.ts, entry.test.ts, entry-qa.test.ts stay byte-preserved. Dismissal is idempotent; after it the visitor is already in (or reaching) control — SM-1's clock-from-first-control-tick is 2.6's concern, not a reason to hold the beat.
- Skip-link opens Settings through the SAME idempotent `openExitView` path the `#settings` hash hook uses (main.ts:725, already commented "2.5's skip-link hook"); never a reload, never a hash clear (2.4 BH-9 posture).
- Canvas entry label: `role="img"` + `aria-label` from one exported constant, set via `setAttribute` on `renderer.domElement` right after construction; the boot shim's `domElement` grows an attribute recorder so the boot tier can assert it.
- Page copy is plain declarative workbench voice: the six disclosure sentences VERBATIM from the AC as one exported constant list; everything else authored constants (heading "The arcade" — the arcade's name itself stays unrevealed, OQ-9 deferred), colours only via `toCss(UI_*)`, zero hex literals in the module, WCAG posture inherited from settings-ui (24px-style literals, real `<a>`/`<button>` elements, focus-visible default).
- No non-sighted-completion claim: `CLAIM_ROWS: readonly string[] = []` exported; the page renders each row; this story pins length 0 and a negative text census for claim vocabulary. The rows are 2.6's verbatim write-back seam.
- Identity/settings/storage boot stays inside `bootArcade()` untouched; the site page reads NO storage and adds no `matchMedia` read (the exactly-once pin at main-boot-qa:409 survives).
- Fixed-overlay root idiom from settings-ui.ts:380-396; opaque full-viewport `UI_SURFACE` root so the canvas is never glimpsed half-contexted; page mounts FIRST in DOM order so every later surface (canvas, vignette, settings panel) paints above it.

**Never:**
- No second HTML entry, no `rollupOptions.input`, no new npm dependency, no `location`/`window`/`localStorage`/`navigator` tokens in site-page.ts stripped code (probe canvas is created and discarded — never appended to body).
- No edits to `core/entry.ts`, `core/workbench.ts` (module), the collision-volume list, `games/`, `generated/`, or the ledger.
- No era-styled chrome, no marketing copy, no invented arcade name, no claim of accessibility or non-sighted completion (AC5 is a negative law pinned in tests).
- No browser-E2E tier, no dev-server or :5173 leg, no HUD/in-room prompt UI. The page exists only pre-entry and outside the fiction (UX-DR14/15 posture; AD-24 governs room surfaces, not the pre-entry page).
- No change to the mid-run workbench swap (main.ts:822-834), its two mount-law counts, or the workbench-phase terminal law.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Supported boot | probe: fake canvas `getContext("webgl2")` returns truthy | page open first in body order; bootArcade runs normally; body appends [page, canvas]; `arcadeDebug.sitePage.state() === "open"` | n/a |
| Probe fail | `getContext("webgl2")` returns null | bootArcade never runs: ZERO canvas appends, `window.arcadeDebug` undefined; page shows failure block (WORKBENCH_HEADING + 3D-support sentence + Reload); one reload listener | pre-boot skip, not a supervisor fault |
| Entry click | supported boot, beat at control behind page | page removed (one `body.removeChild`); second click no-ops; entry phase stays control; canvas + settings surfaces untouched | n/a |
| Skip-link click | page open | `openExitView()` runs: settings panel mounts above the page (later DOM order); hash stays; page stays open behind; closing settings returns to the page | n/a |
| `#settings` at load | fresh load with hash | site page AND settings panel both open (settings above); existing survival law (openedByCrossing) unchanged | n/a |
| Canvas label | any supported boot | `renderer.domElement` attributes recorded: role="img", aria-label === CANVAS_LABEL constant | n/a |
| Boot throw after append | renderer built + appended, later boot step throws | catch calls page `showFailure()`; the appended 3D canvas is removed via the page controller (one removeChild); body canvas count never exceeds 1 | page-owned failure replaces painted workbench at this site |
| Walk-out while page open | control, pose crosses door outward behind the page | exit detector opens the settings panel over the page (no new gate); walk-back law unchanged | n/a |
| Claim rows | any boot | zero claim rows rendered; stripped site-page.ts text census finds no claim vocabulary | 2.6 writes rows later |
| Reload | any page state | fresh boot re-mounts the page (no page-state persistence; disclosures always re-shown) | n/a |

</intent-contract>

## Code Map

- `core/site-page.ts` -- NEW: third outside-fiction element module. Exports: `DISCLOSURE_ROWS` (the six AC sentences verbatim, ASCII only), `CONTROLS_ROWS` (Move W/A/S D, Look mouse, Interact E, Exit = walk out the front door — shipped behaviour only), `CLAIM_ROWS: readonly string[] = []`, copy constants `SITE_HEADING` "The arcade", `ENTRY_LABEL` "Enter", `SKIP_LABEL` "Skip to Settings", `ISSUES_LABEL`, `ISSUES_URL` (the repo's issues page, one labelled constant), `CANVAS_LABEL`, `THREE_D_SUPPORT_LINE` ("Needs a modern desktop browser with 3D support" — UX-DR15). `probe3d(doc): boolean` -- createElement("canvas") + `getContext("webgl2")`, never appended. `mountSitePage(doc, { onEnter, onSettings, onReload? })` returns `{ state(): "open"|"closed"|"failed", showFailure(), close(), removeCanvas(el) }`; imports `SettingsDoc`/`SettingsEl` types from settings-ui.ts (Rule-2 extend, not copy); failure block imports `WORKBENCH_HEADING`/`WORKBENCH_ACTION` from workbench.ts:25-26 (single vocabulary home). Fixed opaque full-viewport root per settings-ui.ts:380-396 idiom; colours via `toCss(UI_*)` (tokens.ts:58-77); no `document.`/`window.`/`location`/`localStorage`/`navigator`/`innerHTML`/`querySelector` tokens in stripped code; no wall-clock.
- `core/site-page.test.ts` -- NEW fake-doc tier: element census (entry control, `<a>` controls list, disclosure `<li>`s, issues `<a>` with href === ISSUES_URL, skip `<a href="#settings">`), verbatim copy pins (six disclosure sentences, UX-DR15 line, imported workbench constants in the failure block), CLAIM_ROWS length 0 + negative vocabulary census, probe3d legs (truthy/falsy/throwing getContext all boolean-safe), handler wiring (click -> onEnter/onSettings/onReload exactly-once semantics), style literals (opaque UI_SURFACE, fixed root).
- `core/main.ts` -- boot try block re-ordered: `mountSitePage` FIRST; `if (!probe3d(doc)) { page.showFailure(); return; }` before `bootArcade()`; catch body swaps `mountWorkbench({...})` for `page.showFailure()` + `page.removeCanvas(bootCanvas)` (guard mount itself, as today); after renderer construction (L172) `domElement.setAttribute("role","img")` + `setAttribute("aria-label", CANVAS_LABEL)`; wire `onEnter -> page.close()` and `onSettings -> openExitView` via the existing closure vars (openExitView defined in bootArcade:534 — assign before first possible click, probe-fail page never reaches the handler); `#settings` hook L721-725 unchanged.
- `core/main-glue.test.ts` -- moved pins: boot-catch structure pin (L444 area) follows the new catch body; `mountWorkbench({` count 2 -> 1 (L449, reason: pre-boot failure rides the page; frame-stall swap unchanged); NEW text pins for the site-page boot block (mount-before-renderer order by indexOf, probe gate, setAttribute label line) — model: the 2.4 settings/exit boot-block test at :593-626.
- `core/main-boot-qa.test.ts` + `core/main-boot-three-shim.mjs` -- shim: `WebGLRenderer.domElement` gains an `setAttribute` recorder (item 5's gap: without it boot throws, arcadeDebug undefined, L253-255 fires); FakeUiElement gains `getContext` (configurable webgl2 truthy/null/throw) and fired events gain a `preventDefault()` no-op recorder; boot-qa NEW legs on a FOURTH boot (separate query-suffix import like `?settings-boot`): default boot asserts page-first body order + `arcadeDebug.sitePage.state()==="open"` + canvas attribute records + entry-click dismissal (bodyRemoved record, control phase preserved, idempotence); skip-click -> settings panel opens over the page; probe-fail boot (fake getContext null) -> zero canvas appends, no arcadeDebug, failure block copy present in the fake DOM, one reload listener. Existing three boots keep their pins; matchMedia exactly-once pin (L409) must stay green (no new matchMedia read).
- `core/no-ui-dom.test.ts` -- NEW site-page allowlist leg modelled on the settings-ui leg (:127-146): per-tag createElement census pinned, appendChild/removeChild/listener/style./textContent counts, ban list incl. `location`; workbench-leg wording at :104 updated ("second allowed" -> the sentence naming all three allowed element modules); dev-serve module URL list (:334-357) gains site-page.ts. main.ts leg (:52-62): one `appendChild` still exactly main's canvas append — the page's DOM lives only in site-page.ts; `setAttribute` stays unbanned there.
- `core/settings-ui.ts` -- untouched beyond what already exists: its exported `SettingsDoc`/`SettingsEl`/`SettingsStyle` family (:146-209) is the type source; the `#settings` deep-link and `openExitView` idempotence (main.ts:530-572) are the skip-link's path. Do NOT fork a second doc-type family.
- `core/entry.ts` / `core/entry.test.ts` / `core/entry-qa.test.ts` / `core/workbench.ts` (module) / `core/workbench.test.ts` -- read-only, byte-preserved. workbench.ts copy constants are already exported (workbench.ts:25-26); its mount law and phase terminality stay.
- `index.html` / `vite.config.ts` -- untouched; body `["script"]` pins (no-ui-dom :44-50, tools/app-serve.test.ts:42) must stay green.

## Tasks & Acceptance

**Execution:**
- `core/site-page.ts` + `core/site-page.test.ts` -- NEW pure/fake-doc tier per Code Map; every matrix row except boot-order rows unit-tested here; copy constants verbatim (Rule 14: ASCII only).
- `core/main.ts` + `core/main-glue.test.ts` -- boot reorder, probe gate, catch-to-page failure handoff, canvas label, handler wiring; moved pins recorded (mountWorkbench count 2->1; catch-body substring), never deleted.
- `core/main-boot-qa.test.ts` + `core/main-boot-three-shim.mjs` -- shim growth + the fourth-boot site-page legs; existing three-boot narrative untouched.
- `core/no-ui-dom.test.ts` -- third allowlist leg + wording edit + dev-serve list.

**Ledger inbox (Rule 17):** `LEDGER slice 2-5-the-site-page-and-honest-disclosures` reads empty — nothing to address or decline (verified at dispatch).

**Acceptance Criteria:**
- Given the mounted page tree (fake-doc tier), then it carries the entry control, the controls list, the disclosure block with the six AC sentences byte-verbatim, the issues link (href === the exported ISSUES_URL constant), and the skip link (`href="#settings"` + handler) — AC1 (UX-DR15).
- Given a supported boot, then `renderer.domElement` records role="img" + aria-label equal to CANVAS_LABEL — AC2 (UX-DR22; boot tier via shim recorder).
- Given a WebGL2-less environment, then the probe runs before renderer construction, `bootArcade()` never executes, ZERO canvases are ever appended, and the page carries WORKBENCH_HEADING, "Needs a modern desktop browser with 3D support", and the Reload action with one reload listener — AC3 (UX-DR15; entry never half-loads).
- Given the module's stripped source, then colours come only from `toCss(UI_*)` (zero hex literals) and the copy-constant census contains no era-styled or marketing vocabulary; the heading is "The arcade" (no OQ-9 name) — AC4 (UX-DR15 voice law).
- Given any boot, then zero CLAIM_ROWS render and a negative text census finds no non-sighted-completion claim vocabulary in the page module; `CLAIM_ROWS.length === 0` — AC5 (UX-DR22, negative law; 2.6 writes it later).
- Given the loop (`npm run typecheck`, `npm test`, `node ci/depcheck.mjs`, `node ci/lint-bans.mjs`, `node tools/gen-registry.mjs && git diff --exit-code -- generated/`), then all green with every 1.x/2.0-2.4 pin byte-preserved except the moved pins named in the Code Map; entry.ts and workbench.ts module pins unchanged; `npm run build` once at story end.
- Given the boot tier, then entry-click dismissal is idempotent and never disturbs the entry phase; the skip link reaches the real `openExitView` (panel observable in the body record), not a mock — Rule 1 Integration ACs.
- Given a fresh environment, every added or changed test passes in either order.

### Review Findings

(epic-cycle code-review stage, 2026-11-28; layers: blind-hunter, edge-case-hunter, verification-gap, acceptance-auditor; 19 raw rows → 15 entries; patches applied in-pass per the unattended menu — suite re-green 538/538, typecheck/depcheck/lint-bans clean)

- [x] [Review][Patch] Entry/Reload hit-target law used but unpinned — `entry.style.minHeight`/`reload.style.minHeight` = exported `SETTINGS_HIT_TARGET` now pinned in `core/site-page.test.ts` (AC1 + AC3 legs); the spec's earlier Intent-#4 rejection claimed the constant was pinned at the shipped tier — it was not, so the law is now true of the tests too. Witness applied and reverted (see Verification block).
- [x] [Review][Patch] Failure page lost the document h1 — `showFailure()` removes `content` (with the page's h1) and the failure block built an h2-only tree, collapsing the heading hierarchy on the AT-critical error path. `buildFailure()` heading is now `h1`; `core/no-ui-dom.test.ts` census re-pinned ({h1: 2, h2: 2} — only one h1 ever in the live tree) and the AC3 leg pins exactly one h1 on the failure page. Witness applied and reverted (see Verification block).
- [x] [Review][Patch] Diff prose undercounted its own boot tier — `core/main-boot-qa.test.ts` header enumerated five of the six 2.5 legs (the QA construction-throw boot was missing); `tests/test-summary.md` said "five-boot" while its own Generated Tests section adds the sixth. Both now name six.
- [x] [Review][Patch] Boot-tier seams armed without try/finally — the three async 2.5 boot legs (`webgl2Mode`, `__threeShimThrow`) restored their seams in `finally`; a red assertion mid-leg no longer leaves a later boot inheriting probe-fail/fault symptoms. Test-only; no shipped-code change.
- [x] [Review][Patch] `SitePage.root` was unrequested public surface — the Code Map's controller is `{ state, showFailure, close, removeCanvas }`; no consumer reads `page.root` (tests locate the root via the body-append record). Member and return field removed.
- [x] [Review][Patch] The no-`= null` comment in `core/main.ts` sat under `bootCanvas` (which HAS its initializer) while governing `sitePage` — comment reworded to name `sitePage` explicitly.
- [x] [Review][Defer] The new 2.5 boot legs extend the boot-qa declaration-order coupling (file globals `webgl2Mode`/`preventDefaultCalls`/`reloadCalls`, `page1 = bodyAppended[0]!`, boot-2 page-by-index; in-file either-order is verified only at file granularity) — pre-existing, adjudicated: occurrence appended to DW-62 (routed owner=burndown); the entry's fresh-check/reverse-run evidence base now covers four legs' worth of coupling — priority signal for the burndown charter.

Rejected / closed at emission:
- `false` Boot catch: a throwing `removeCanvas` skipping `showFailure` (blind #6 + edge #1) — refuted: `bootCanvas` is receipted only AFTER `document.body.appendChild(renderer.domElement)` succeeds (core/main.ts:259-260), so on the catch path it is always a live body child and `removeChild` cannot NotFoundError; the only throw premise is a broken document where no surface is buildable — the same premise this spec's triage Blind #1 already rejected.
- `wontfix-theoretical` The catch's removeCanvas-before-showFailure ordering has no discriminating witness (verification-gap #1) — closing an ordering law no tier can violate; what would make it real: a seam that faults inside the failure block's own build (injected-doc `createElement` throwing while armed for the fifth boot), which triage Blind #1 ruled straight-line. The executed half (removal runs on this path) is pinned.
- `wontfix-theoretical` `showFailure` state-guard already witnessed; G1's ordering fix keeps its own law-citation comment (no action).
- `wontfix-accepted` Boot-tier probe seam lacks the Code Map's "throw" answer (acceptance-auditor #1) — a throwing boot-tier `getContext` is behaviorally identical to the null answer at the glue (probe3d's catch is unit-tier-pinned by its own throwing leg); reopen_if: probe3d's try/catch is refactored away while the boot tier stays green.
- `by-design` ISSUES_URL points at the issues list while AD-26 phrases "the repo's new-issue page" (acceptance-auditor #4) — Decided-in-stage 3 + ruling U-10 chose the repo origin's issues page, owner-veto window open at the lead's gate; AC1 pins href === the exported constant, not a path. One-line owner repoint.
- `low` (not worth fixing) `#settings`-at-load 2.5 pins placed inside the 2.4 boot-2 leg vs the Code Map's "NEW legs on a FOURTH boot" (acceptance-auditor #3) — purely additive placement on the boot that IS the matrix row's home; a separate same-query import would boot the whole room twice more for no law.
- `low` (not worth fixing) width cap reserves ~96px total vs the triage prose's "inside the 24px padding" (acceptance-auditor #5) — behavior correct either way (reflow, no scrollbar); the fix is prose precision in this spec under review.
- dismissed Naive `//`-in-string strip blind spot re-reported (verification-gap, Other findings) — already this story's own DW-66 (frontmatter item 4); the layer confirmed the deferral stands.
- `false` "Rule 19 coverage otherwise holds" corroboration bullet (verification-gap) — claims no defect; kept as evidence (census numbers independently re-derived; `location.hash === ""` genuinely falsifiable; QA's guard witness red-only-on-its-leg confirmed).

## Spec Change Log

(empty until first loopback)

## Review Triage Log

### 2026-11-28 — Review pass
- verdicts: 29 findings — high 0, medium 4, low 18, false 6, maybe-false 1
- findings:
  - `[medium]` `[patch]` Intent #1: matrix "Boot throw after append" row is substring-only — no executed leg drove a post-append boot fault through the new catch — — grouped G1; fix: fifth boot-qa leg `./main.ts?boot-throw-after-append` (shim `__threeShimThrow` PointLight seam fires only after the canvas append), asserting page-first, exactly one canvas ever in the body record and the same node in the removal record, failure block on the page, `window.arcadeDebug` unchanged. Mutation M7 observed red.
  - `[false]` `[reject]` Intent #2: "arcadeDebug unchanged" weaker than the row's "undefined" wording — refuted: `arcadeDebug` is assigned only inside `bootArcade()`, so an unchanged reference is the strongest in-process observation that bootArcade never ran; the leg's message documents the tier. Fresh-load undefined stays in the browser-tier envelope (frontmatter item 1).
  - `[low]` `[reject]` Intent #3: paint/stacking ("never glimpsed half-contexted", later surfaces above) exercised only as DOM order + style literals — composited consequence of pinned append order; the intent itself excludes a browser-E2E tier and deferred item 1 already carries this exact envelope; fix is browser-tier verification, not code.
  - `[low]` `[reject]` Intent #4: a11y posture (Tab reachability, focus-visible, label utility) structural proxies only — same deferred browser-tier envelope (frontmatter item 1); the shipped tier pins exactly the attributes and hit-target constants it claims.
  - `[low]` `[reject]` Intent #5: verbatim sentences double-entered (module + test literals) and could drift from the epic AC together — met only if someone rewords the epic AC and forgets the pins; byte-verbatim pins plus the owner-veto gate are the check; a test reading the planning artifact adds a new coupling, more than a direct fix.
  - `[low]` `[reject]` Intent #6: "closing settings returns to the page" visible return unexercised — stacking consequence of the pinned body-append order (page appended first); real overlay is browser tier (deferred item 1's envelope); page-stays-open IS pinned at boot tier.
  - `[false]` `[reject]` Intent #7: walk-out row "satisfied by re-running the pre-existing 2.4 legs" — refuted: the row's promise is non-disturbance under the new DOM order, and re-running those exact legs with boot-1's page open IS that re-execution; the boot-2/#settings legs pin page/panel order directly. No new leg was owed.
  - `[false]` `[reject]` Intent reverse-direction note (tests beyond contract text: failure page's missing skip/entry assertions, ASCII law, CONTROLS_ROWS, exact ISSUES_URL, probe undefined/throw legs) — no bad outcome claimed or found; the extra legs are coverage, and the ISSUES_URL pin exists because ruling U-10 owns that string.
  - `[low]` `[patch]` Intent nit: three main-boot-qa assertion messages still say a boot throw "lands on the workbench" — shared entry with blind #3 (same stale prose); reworded to the site-page failure block.
  - `[false]` `[reject]` Intent nit: main.ts control-flow comment ("an explicit null would collapse the guard to never") enforced only by tsc, "passes either way" — refuted by tsc probe: `let sitePage: SitePage | null = null` reddens TS2322, and the never-collapse produces TS2339 at main.ts:206-207; the comment is accurate and the guard law is compiler-enforced.
  - `[low]` `[patch]` Edge #1: `showFailure()` from a closed page swaps a failure block onto the detached root and flips state — an invisible failure screen, unpinned in either direction — grouped G2 with blind #5 (shared root cause: the unguarded transition); fix: guard `if (state !== "open") return` + unit pin. Mutation M8 observed red.
  - `[low]` `[reject]` Edge #2: probe's throwaway webgl2 context lingers until GC on context-capped browsers — one discarded, unreachable throwaway context per page load is the standard support-floor idiom (browsers GC/reclaim per the WebGL context limit); no bad outcome shown at any reachable count; the loseContext plumbing guard adds surface for a theoretical cap.
  - `[low]` `[patch]` Edge #3: fixed 680px measure + default overflowX → narrow desktop window broken (edge says "clipped and unreachable"; the layer's own overflow analysis refutes that — the root does scroll horizontally — but the spurious scrollbar is real) — grouped G3 with blind #8; fix: `content.style.width = "min(680px, calc(100% - 48px))"` riding the existing SettingsStyle members (the edge's maxWidth fix would widen settings-ui's family, forbidden). Mutation M9 observed red.
  - `[low]` `[reject]` Blind #1: boot catch has no last-resort surface if `mountSitePage` itself throws (R-E(i)) — the mount is deterministic straight-line DOM building; if `createElement` fails no surface is buildable; restoring the painted workbench fallback adds a branch and re-breaks the Code Map's moved pin + the intent's "catch hands the page" law; the intent's own Decided-in-stage settles the boot-catch handoff. Both readings considered; (i) stands.
  - `[medium]` `[patch]` Blind #2: the catch's new handoff is never exercised, only text-pinned (`main-glue.test.ts:449-450`), and the spec's mutation list recorded nothing for it — grouped G1 with intent #1 and the verification-gap main finding; same executed-leg fix; M7 reddens it.
  - `[low]` `[patch]` Blind #3: three stale "lands on the workbench" comments/messages at main-boot-qa (pre-existing prose this change kills) — patched: now name the site page's failure block (with the mid-run stall case keeping the workbench wording).
  - `[low]` `[patch]` Blind #4: moved-pin comment at main-glue bootCanvas still justifies itself with the deleted `removeCanvas:` parameter recipe — patched: recipe now names `sitePage.removeCanvas(bootCanvas)` in the catch plus the executed leg.
  - `[low]` `[patch]` Blind #5: unguarded `closed -> failed` in `showFailure()` (site-page.ts) — grouped G2 (shared root cause with edge #1); guard + pin as above.
  - `[maybe-false]` `[defer]` Blind #6: no pin where focus/announcement lands after dismissal — entry button removed from the focused subtree, revealed canvas role=img without tabindex; whether AT strands the visitor is unobservable at every shipped tier (fake doc and boot stubs model no focus). If-true grade medium (unverified). Would settle at the Epic-3 browser walk / M1: Tab to Enter, press it, watch focus and announcement. Added as frontmatter deferred item 3.
  - `[low]` `[reject]` Blind #7: the spec's Shared-surfaces paragraph omits the `location.reload()` recorder the same diff grew — the fix is to edit this build's spec prose, which triage rejects on its own terms; the recorder is in fact pinned and exercised (boot-qa reload-leg assertion).
  - `[low]` `[patch]` Blind #8: 680px content with no cap forces a horizontal scrollbar under ~728px viewport — grouped G3 with edge #3; same fix; M9 reddens it.
  - `[low]` `[patch]` Blind #9: the Rule 19 list skips falsifiability for its own new executed laws (skip-link preventDefault, injected-reload recorder) — grouped G4 with vgap #5; now demonstrated + recorded (M10, M11).
  - `[low]` `[reject]` Blind #10: `FakeUiElement.fire` stamps recorders onto caller events and the 2.5 counters are file-global — pre-existing 2.3/2.4 shim posture this story extended, not introduced; every 2.5 leg snapshots before acting (the verification-gap layer independently re-confirmed order-insensitivity), and the fresh-environment/either-order AC pins hermeticity; rewriting the shared shim posture is far more than a direct fix.
  - `[medium]` `[patch]` Vgap main: deleting the catch's `sitePage.showFailure();` keeps the whole suite green — the glue substring pin matches the identical occurrence in `bootSite()`, and no boot leg ever reaches the catch — grouped G1; the executed fifth leg + M7 close it.
  - `[false]` `[reject]` Vgap: `location.hash === ""` assertion "cannot fail" — refuted: it reddens under the plausible seam mutation routing the skip via `location.hash = "#settings"` (everything else stays green); falsifiable at the stub level, kept alongside the preventDefault counter pin.
  - `[medium]` `[patch]` Vgap: catch ordering — `showFailure()` before `removeCanvas(bootCanvas)` makes the every-path "body never holds two canvases" law conditional on the failure block's own build surviving — grouped G1; fix: removeCanvas first with the 1.9 law cited in the new comment; the executed leg pins canvas-count 1 on this path.
  - `[low]` `[defer]` Vgap: the censuses' naive comment-strip cuts at any `//` including inside string literals (the ISSUES_URL line is truncated today, harmlessly), so planted tokens after `//` in a literal slip past the vocabulary/banned-token scans — pre-existing 2.4 convention (the settings-ui leg shares it), extended not introduced here; settles with a string-aware strip or a demonstrated planted-token slip. Added as frontmatter deferred item 4.
  - `[low]` `[patch]` Vgap: the AC7 demonstrated-mutation record covers only the dismissal conjunct, not "skip reaches the REAL openExitView" — grouped G4 with blind #9; now demonstrated + recorded (M12).
  - `[false]` `[reject]` Vgap: "Rule 19 coverage otherwise holds, hermeticity checks out, census numbers re-derived" — filed under Other findings but claims no bad outcome; corroboration of the pinning block (census counts, order-insensitive counters, AC-to-mutation coverage) — nothing to act on, kept as evidence.

## Design Notes

**Governing AD ids (Rule 6):** AD-11/AD-18 (sealed static bundle: probe is local GL-context only, zero network; the issues link is visitor top-level navigation, not a bundle outbound call — AD-18's single-exception rule untouched), AD-20 (zero external SCRIPTS — an `<a href>` is a navigation, the AD-22/AD-26 top-level-nav posture), AD-26 (the repo's new-issue page "remains available as a top-level navigation" — this AC is that posture landing on the site page; issues URL = the repo origin's issues page, one exported constant), AD-16 (page reads no storage; identity boot stays inside bootArcade; the page carries no PII), AD-17 (the desktop-only disclosure matches the enforced target matrix), AD-24 (diegetic integrity: the site page is outside-fiction, pre-entry — not a room surface; same posture note as 2.4's vignette for the Epic-3 L2 character-lint author), AD-3 (no wall-clock anywhere new; the probe is synchronous; the 60Hz entry beat stays untouched), AD-15 (probe-fail is a pre-boot skip, not a supervisor fault path; the boot-catch containment keeps its law with a new handoff target), AD-14/AD-13/AD-1/AD-2 (TypeScript Core, core-internal, no game involvement, depcheck clean), AD-7 (no device capture change; no new matchMedia read — exactly-once pin preserved).

**No AD contradicts an AC.** The boot-catch `mountWorkbench` site moves because AC3 relocates the pre-boot failure panel onto the page; the mid-run stall law (the other mountWorkbench site) is untouched — narrow, never delete.

**Extend, don't copy (Rule 2).** `site-page.ts` extends the `settings-ui.ts` injected-doc type family (imports `SettingsDoc`/`SettingsEl`/`SettingsStyle`; do NOT define a third doc slice). The failure block imports `workbench.ts` copy constants instead of restating them. `probe3d` extends the Epic-1 detection family (boot catch + entry stall checks, workbench.ts/main.ts:149-158) as its pre-canvas front end. The skip link reuses the `#settings`/openExitView seam rather than a second panel path. CLAIM_ROWS is a data seam, not a second page module 2.6 must edit.

**Integration ACs (Rule 1).** Consumers are in the matrix and tasks: the settings exit view (skip link drives the real openExitView at boot tier), the boot flow itself (probe gate observable via body-append records), 2.6 (lands on the page, later writes CLAIM_ROWS verbatim). Claim-row seam: no consumer in this story; the first consumer is Story 2.6. **Consumed-by:** Story 2.6 (the walk begins at this page; spike outcome writes the claim/disclaimer row through CLAIM_ROWS verbatim per UX-DR22), Story 3.x (deferred accessibility browser-tier claims and rendered settings claims are routed to Epic 3 per epic context — they surface here). **Consumes:** `settings-ui.ts` doc types + `openExitView` path; `workbench.ts` copy constants; `core/room/tokens.ts` UI_* + `toCss`; main.ts boot seam (renderer.domElement, entry phase read-only).

**Decided in-stage (unattended-run policy):**
1. The page overlays the auto-running entry beat (2.4's `#settings`-at-load posture); the entry control dismisses rather than starting the beat. Chosen because AC2 (labeled canvas alongside the page) and every entry.ts exact-tick pin read cleanly this way; boot-qa's pump-until-control stays alive. Reversible: a beat gate would be a phase-machine amendment.
2. Failure copy on the page REUSES the shipped workbench constants — "the panel from Epic 1 lives on this page" read literally; the painted-canvas workbench stays for the mid-run stall case only.
3. Issues URL = the repository origin's issues page (github.com/jbrandtmse/local-arcade/issues, from `git remote -v`) as one exported constant. The nav itself is pre-established (AD-26; UX-DR15); the constant is one-line owner-repointable. Flagged for the lead's gate as the most owner-visible string in the story.
4. Authored copy beyond the verbatim blocks: heading "The arcade", "Enter", "Skip to Settings", issues label, controls rows, CANVAS_LABEL — plain declarative sentences pinned to shipped behaviour (WASD/E/mouse/walk-out are all shipped), no claims, no arcade name (OQ-9). Each is an exported constant; owner veto at the gate is a one-line change.
5. Issues link is a plain same-tab `<a href>` (AD-22 top-level-navigation posture; no target attribute).
6. Exit detector NOT gated while the page is open: walking out behind the page opens the settings panel above it (later DOM order paints above — the 2.4 BH-8 idiom); movement-live-under-a-page stays the established posture.
7. `role="img"` + aria-label on the canvas is the standard accessible-name pattern for a canvas whose content is not otherwise exposed; the label names the room and the Enter control.

**Falsifiability (for implement/QA to demonstrate).** One mutation per AC, per Rule 19: drop the probe gate -> probe-fail boot leg goes red (canvas appends appear / arcadeDebug defined); rename a disclosure sentence -> verbatim pin red; plant a claim sentence or seed CLAIM_ROWS -> negative census + length pins red; drop the setAttribute label line -> boot-tier attribute record red; move mountSitePage after bootArcade -> glue order indexOf + body-order boot pins red; make the entry handler non-idempotent or remove the page without removeChild -> dismissal/boot legs red; swap the catch handoff back to mountWorkbench at the boot site -> moved count pin + catch-structure pin red.

**Continuity (Story 2.4 done).** This story is 2.4's named consumer (2.4 Consumed-by: "site page skip-link `#settings`; sibling disclosure panel reuses this page's voice/tokens") — the hook comment at main.ts:721 and the glue pin message at main-glue:620 already name 2.5. The boot-qa fake-global set and shim are the shared 2.4 shape, extended; the fixed-overlay, token-fence, copy-constants, and ban-list idioms carry forward verbatim. DW-61's reopen probe and DW-62's shared-narrative occurrence stay untouched (no audio/boot-narrative edits beyond added legs).

## Verification

**Commands:**
- `npm run typecheck` (loop) -- expected: clean.
- `node --test core/site-page.test.ts core/workbench.test.ts core/entry.test.ts core/entry-qa.test.ts` (loop) -- expected: all green (new tier + byte-preserved entry/workbench laws).
- `node --test core/main-glue.test.ts core/main-boot-qa.test.ts core/no-ui-dom.test.ts` (loop) -- expected: green incl. moved pins and the fourth-boot site-page legs.
- `npm test` (once) -- expected: full suite green (~523 + new tests); the split batches above cover the 10-min cap.
- `node ci/depcheck.mjs` (loop) -- expected: AD-1 import direction clean (site-page is core-internal).
- `node ci/lint-bans.mjs` (loop) -- expected: clean, rules unchanged (no sim-path ban surface touched).
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/` (loop) -- expected: no drift (no registry field).
- `npm run build` (once, at story end) -- expected: clean bundle.

**Shared surfaces:** `core/no-ui-dom.test.ts` per-module allowlist set (new site-page leg; workbench-leg wording at :104; dev-serve module URL list), `main-glue.test.ts:449` mountWorkbench count 2 -> 1 (moved pin) and the boot-catch substring pin; boot-qa fake-global set (shim `domElement.setAttribute` recorder, FakeUiElement `getContext` + event `preventDefault`) — shared by every future boot test; boot body-append order (page, canvas, vignette, panels) — order-reading assertions re-pin with it; `window.arcadeDebug` additive `sitePage` leg (field-access readers only, no whole-object deepEqual); index.html body `["script"]` pins unchanged. Hermeticity: every test added or changed passes on a fresh environment, in either order; no test touches :5173 or another test's state.

**Pinning tests & demonstrated mutations (Rule 19, implement pass + post-review patch round — each applied, observed red, reverted; tree byte-identical after):**
- AC1 page tree/verbatim: `mutation: reworded DISCLOSURE_ROWS[0] in core/site-page.ts -> site-page.test.ts "AC1/UX-DR15: the mounted page carries..." deepEqual went red.`
- AC2 canvas label: `mutation: commented out the aria-label setAttribute line in core/main.ts -> main-boot-qa.test.ts "2.5 boot tier (AC1/AC2, default-boot legs)" aria-label-record assertion went red.`
- AC3 probe gate: `mutation: neutered the gate to if (false) in core/main.ts -> main-boot-qa.test.ts "2.5 boot tier (AC3 falsifier leg)" one-append/zero-canvas assertions went red.`
- AC4 colour law: `mutation: replaced toCss(UI_TEXT) with "#ffffff" in core/site-page.ts -> site-page.test.ts "AC4: the fixed opaque full-viewport UI_SURFACE root..." zero-CSS-literals pin went red.`
- AC5 claim absence: `mutation: seeded CLAIM_ROWS with one claim sentence in core/site-page.ts -> site-page.test.ts "AC1/UX-DR15" (zero data-claim rows) AND "AC4/AC5, negative laws" (length pin + vocabulary census) went red.`
- AC7/matrix Entry-click dismissal idempotence: `mutation: loosened the close() guard to if (state === "failed") return in core/site-page.ts -> site-page.test.ts "dismissal is one body removal, idempotent..." went red (second close re-removed).`
- Matrix "Boot throw after append" (catch handoff, post-patch executed leg): `mutation: commented out the catch body's sitePage.showFailure() call in core/main.ts -> main-boot-qa.test.ts "Story 2.5 boot tier (matrix 'Boot throw after append' row, executed)" failure-block assertion went red (pre-patch this path was substring-pinned only — the identical substring in bootSite() hid the deletion from the glue pin; triage G1).`
- showFailure closed-state guard (G2): `mutation: loosened the showFailure() guard to if (state === "failed") return in core/site-page.ts -> site-page.test.ts "dismissal is one body removal..." (the detached root's tree never gains a data-block=failure node; state stays closed) went red.`
- AC4 width cap (G3): `mutation: set the content width back to plain "680px" in core/site-page.ts -> site-page.test.ts "AC4..." width pin (min(680px, calc(100% - 48px))) went red.`
- Skip-link never-a-hash-clear mechanism: `mutation: deleted the skip handler's preventDefault call in core/site-page.ts -> site-page.test.ts "handler wiring" prevented-counter leg went red.`
- Failure-block injected reload seam: `mutation: stubbed the glue's onReload to () => {} in core/main.ts -> main-boot-qa.test.ts "AC3 falsifier leg" location stub reload-recorder assertion went red.`
- Skip-link REAL openExitView conjunct (AC7/Rule 1): `mutation: stubbed the glue's onSettings to () => {} in core/main.ts -> main-boot-qa.test.ts "the skip link reaches the REAL openExitView" body-record panel-count leg went red.`

**QA pass (Rule 19 gap-hunt, QA stage 2026-11-28):** the 12 witnesses above re-verified by suite (538/538; both file orders green) — none re-run. One residual found and closed: the boot gate's ORIGINAL before-append fault shape (renderer construction — main.ts:175's "usual thrower") moved onto the page handoff in this story but had never been EXECUTED headless — the probe-fail fourth boot bypasses the catch and the fifth boot has the receipt live — so the catch's `bootCanvas != null` guard was substring-pinned only: deleting it kept the whole 537-test suite green. Closed by a sixth boot-qa leg driving the shim's `__threeShimThrow` at the WebGLRenderer constructor (construction throws with bootCanvas never receipted): exactly one body append (the page carrying the failure block), zero canvas nodes ever in the record, zero removals (the guard executed — the page is never handed a phantom receipt), `window.arcadeDebug` unchanged. Files (QA): `core/main-boot-qa.test.ts` (QA — the before-append fault leg), `core/main-boot-three-shim.mjs` (QA — `at-construction` answer on the existing fail seam). `mutation: deleted the boot catch's if (bootCanvas != null) guard in core/main.ts -> core/main-boot-qa.test.ts "Story 2.5 boot tier (QA: the BEFORE-append fault shape, executed)" zero-removals assertion went red (fail 1 / pass 13 in the file — every other tier stayed green under the mutation, the gap the leg closes); reverted, sha256 byte-identical (main.ts 9b62d7ac…), boot tier re-green 14/14.` Gap-hunt verdict otherwise clean: every AC and every matrix row carries an executed leg with a recorded mutation; the deferred browser-tier items (frontmatter 1, 3) stand untouched per dispatch.

**Review-pass patch witnesses (Rule 19, code-review stage 2026-11-28 — each applied, observed red, reverted; `grep -rn MUTATION-TEST core/` clean after reverts, changed files re-green):**
- Failure-heading h1 (patch B2): `mutation: reverted the failure heading in buildFailure() to h1 -> h2 in core/site-page.ts -> site-page.test.ts "AC3..." exactly-one-h1 pin AND no-ui-dom.test.ts site-page census ({h1: 2, h2: 2}) went red.`
- Entry/Reload hit-target law (patch B1): `mutation: commented out the entry.style.minHeight = SETTINGS_HIT_TARGET write in core/site-page.ts -> site-page.test.ts "AC1..." entry minHeight pin AND no-ui-dom.test.ts site-page style-write count (33 -> 32) went red.`
- All other patches (B3/A7 header+summary prose, B5 try/finally restore, A2 unused `root` surface, A6 comment reword) are prose/test-hygiene edits with no law to violate — no witnesses; the suite (538/538, typecheck, depcheck, lint-bans) stands green with them applied.

**Manual checks (deferred tier, report never claim):** on a self-started dev-server port (never the lead's :5173): load with JS DevTools WebGL2 unavailable (or a console override) — the page shows the failure block and no canvas exists; press Enter — page removes, room already live behind; Tab through the page — focus reaches entry, controls list, issues, skip link; skip link opens Settings above the page, Back returns to the page. By-eye/browser claims stand in frontmatter deferred item 1 — the M1 walk and Epic-3 harness own them.

## Auto Run Result

Status: done
Blocking condition: none

**Summary.** Story 2.5 ships the site page: `core/site-page.ts` — the third outside-fiction DOM module (injected-doc idiom, token fence, zero hex) — mounts FIRST in the boot try, before any renderer exists. A synchronous `probe3d()` WebGL2 floor gates `bootArcade()`: on fail the body holds zero canvases and the page itself renders the Epic-1 panel content (imported WORKBENCH constants + the UX-DR15 sentence + Reload through the injected seam). Post-append boot throws keep containment: the catch hands the page (removeCanvas receipt first, then showFailure — the 1.9 every-path canvas law now executed on this path). The canvas carries its assistive-tech entry name (`role="img"` + `aria-label`). The skip link drives the real `openExitView` (hash untouched); the entry control dismisses idempotently; CLAIM_ROWS ships empty as Story 2.6's verbatim seam. Copy constants stand exactly as ruling U-10 states (owner veto window respected).

**Files changed.**
- `core/site-page.ts` (new) — page module: copy constants (six byte-verbatim demand sentences + authored rows), fixed opaque full-viewport root mounted first, entry/skip controls, `probe3d()`, lazy failure-block builder, lifecycle controller (`state`/`showFailure`/`close`/`removeCanvas`).
- `core/site-page.test.ts` (new) — 8 unit legs: page tree + verbatim rows, handler wiring (preventDefault + injected seams), probe boolean-safety, dismissal law + closed-guard pin, failure block idempotence, AC4 fixed-overlay style + zero-hex + width cap, negative vocabulary/claim census, reload re-mount independence.
- `core/main.ts` — boot try wraps `bootSite()`; page mount first; probe gate before renderer construction; canvas `aria-label` setAttribute at construction; catch handoff to the page (removeCanvas before showFailure, law cited inline).
- `core/main-boot-three-shim.mjs` — attribute recorder for the label pin; probe context-answer knob; `__threeShimThrow` PointLight seam so a fifth boot faults AFTER the canvas append.
- `core/main-boot-qa.test.ts` — three new 2.5 boot legs (default-boot order + recorded label; skip → REAL openExitView + idempotent dismissal; AC3 falsifier) plus the executed "Boot throw after append" leg; three stale workbench-handoff messages reworded; header updated.
- `core/main-glue.test.ts` — moved pins: mountWorkbench call-count 2 -> 1, boot-catch substring pin, corrected mutation-recipe comment.
- `core/no-ui-dom.test.ts` — third allowlist leg: per-tag census ({canvas:1, div:3, h1:1, button:2, section:2, h2:3, ul:2, li:2, p:2, a:2}), 20 createElement / 19 appendChild / 1 body mount / 2 removals / 3 listeners / 33 style / 12 textContent, banned-token scan; dev-serve module-URL list extended.
- spec (this file) — frontmatter, pinning/mutation records, triage log, this result.

**Review findings breakdown** — 29 findings (0 high, 4 medium, 18 low, 6 false, 1 maybe-false); 13 rows patched into 6 entries, 2 deferred, 14 rejected (full evidence in the triage log).
- Patched: G1 (medium — catch handoff substring-only AND ordered showFailure-before-removeCanvas: executed fifth boot leg + removeCanvas-first + M7, M3 legs) — intent #1, blind #2, vgap main, vgap ordering; G2 (low — closed->showFailure invisible failure: guard + pin + M8); G3 (low — 680px no cap: `min(680px, calc(100% - 48px))` inside existing SettingsStyle members + pin + M9); G4 (low — unrecorded falsifiability for preventDefault/reload/openExitView seams: M10-M12); stale boot-qa prose (low); stale moved-pin mutation recipe (low).
- Deferred to frontmatter (items 3, 4): focus/announcement landing after dismissal (maybe-false, medium-if-true — Epic-3 walk settles it); naive `//`-in-string strip blind spot in the source-scanning legs (low — pre-existing 2.4 convention).
- Rejected with reasons: mount-throw has no last-resort surface (deterministic straight-line mount; fix re-adds the branch the Code Map moved pin forbids; intent settled both readings); "arcadeDebug unchanged weaker than undefined" (false — assigned only inside bootArcade, strongest in-process observation); paint/stacking, a11y-proxy, and settings-return-visible (three lows — composited/AT consequences of pinned DOM order, the intent excludes the browser tier and deferred item 1 carries it); verbatim double-entry drift (epic copy reword + forgotten pins is the only meeting, owner-veto gate checks it; a test reading the planning artifact adds coupling); walk-out row "just re-runs 2.4 legs" (false — the re-run under an open boot-1 page IS the new-order execution); reverse-direction note (false — no bad outcome; extra legs are coverage); `location.hash === ""` "cannot fail" (false — a hash-writing seam mutation reddens it); shared-surfaces prose omission (fix edits this build's spec); `= null` comment claim (false — tsc probe reddens TS2322/never-collapse; comment accurate); probe context lingers to GC (one throwaway discarded context per load, browsers reclaim; loseContext plumbing for an unshown cap); `fire()` stamps + global counters (pre-existing shared shim posture, snapshot-before-act discipline, hermeticity pinned either-order); vgap corroboration bullet (false — claims no defect, kept as evidence).

**Follow-up review recommendation: `followup_review_recommended: false`.** First pass; patched entries by verdict: 1 medium (G1), 5 low; a first pass needs a patched high or two patched mediums — neither occurred.

**Verification performed.** `npm run typecheck` clean; batch 1 `node --test core/site-page.test.ts core/workbench.test.ts core/entry.test.ts core/entry-qa.test.ts` -> 27 pass / 0 fail; batch 2 `node --test core/main-glue.test.ts core/main-boot-qa.test.ts core/no-ui-dom.test.ts` -> 40 pass / 0 fail (incl. the fifth boot leg); `npm test` -> 537 pass / 0 fail; `node ci/depcheck.mjs`, `node ci/lint-bans.mjs`, `node tools/gen-registry.mjs && git diff --exit-code -- generated/` all clean; `npm run build` clean (406 ms, the pre-existing three.js 500 kB chunk warning only). Rule 19: 12 mutations applied, observed red, reverted (6 implement-pass AC1-AC5/dismissal + 6 post-patch: catch-leg M7, closed-guard M8, width-cap M9, preventDefault M10, onReload-stub M11, onSettings-stub M12); `grep -rn MUTATION-TEST core/` clean after reverts; both batches re-green after the final revert. Manual browser-tier checks NOT run (lead owns :5173; the spec's manual block stays with the M1 walk) — the deferred items above label exactly what stands unclaimed.

**Residual risks.** The four frontmatter deferred items are the whole list: browser-tier claims (1), probe bound to support-not-speed (2), focus landing after dismissal (3), naive strip blind spot (4). The issues-link/copy constants ride ruling U-10 verbatim under the owner veto window; the mid-run stall law and every 1.x/2.0-2.4 pin outside the named moved pins are byte-preserved.
