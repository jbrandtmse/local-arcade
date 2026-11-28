---
title: 'Story 2.5: The site page and honest disclosures'
type: 'feature'
created: '2026-11-28'
status: 'ready-for-dev'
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

## Spec Change Log

(empty until first loopback)

## Review Triage Log

(empty until first review pass)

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

**Manual checks (deferred tier, report never claim):** on a self-started dev-server port (never the lead's :5173): load with JS DevTools WebGL2 unavailable (or a console override) — the page shows the failure block and no canvas exists; press Enter — page removes, room already live behind; Tab through the page — focus reaches entry, controls list, issues, skip link; skip link opens Settings above the page, Back returns to the page. By-eye/browser claims stand in frontmatter deferred item 1 — the M1 walk and Epic-3 harness own them.

## Auto Run Result

Status: ready-for-dev
Blocking condition: none
