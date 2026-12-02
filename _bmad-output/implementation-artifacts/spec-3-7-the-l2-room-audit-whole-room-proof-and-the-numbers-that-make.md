---
title: 'The L2 room audit — whole-room proof, and the numbers that make the law enforceable'
type: 'feature'
created: '2026-12-02'
status: 'ready-for-dev'
review_loop_iteration: 0
followup_review_recommended: false
context: []
warnings: ['oversized']
deferred:
  - 'The human L3 legs the harness cannot witness — vestibular comfort finals (DW-60), felt screen-dominance and the QUEUED subtext read as confirmation (DW-97), SM-1/SM-4 named-seat walks — ship as documented seats in docs/l3-room-walk.md, not automated; the automated tier settles only what a browser can witness. location: docs/l3-room-walk.md; severity: med.'
  - 'Multi-cabinet room behavior (DW-56/57 residuals, census-2 audio budget, the manager.test.ts census==2 probe family) re-runs through the same placement-driven audit when census reaches 2 at Story 3.9; at 3.7 the shipped room is census-1 and the audit walks exactly what ships. location: tools/l2-audit.mjs; severity: low.'
  - 'The framerate floor and screenshot-proxy posture are set and judged on headless Chromium (SwiftShader) — the CI posture; a real-GPU confirmation rides the documented L3 seat. Every recorded number names the environment it was measured on (l1-budgets precedent). location: core/tuning.ts; severity: low.'
---

<intent-contract>

## Intent

**Problem:** Every rendered, whole-room, or device-level claim in the room — boot glue running, real-THREE rendering, renderer posture, Settings/Site rendered behavior, haze/spill ordering, card wrap — is pinned only by source-text, fake-rig, or boot-tier witnesses; and every threshold that would turn the no-dead-machines, reaction-window, and audio-budget laws from prose into CI-enforceable rules is still a labelled placeholder. The pre-Registration gate stops at L1, so a game can register against a room the pipeline has never actually seen render.

**Approach:** Build the executed L2 tier with zero new third-party dependencies — a small hand-written Chrome DevTools Protocol client over Node's global WebSocket driving a headless Chrome against the built `dist/` — as a gate script (`tools/l2-audit.mjs`) wrapped by a thin health-check skill, with probe legs over the real room (every placement in `generated/game-placements.ts`, never a mocked one). In the same story, settle every deferred number in one config module (`core/tuning.ts`): measurement settles what the harness can witness; law-shape plus named-defect fixes settle the rest; anything irreducibly human becomes a documented L3 seat.

## Boundaries & Constraints

**Always:** zero new npm/runtime dependencies (CDP over `globalThis.WebSocket`, Chrome/Edge located by standard-path probing with an env override); gate logic lives only in scripts — the health-check skill is a thin one-command orchestrator (AD-8, ci/ci-config.test.ts skills pin); the audit targets every placement in `generated/game-placements.ts` read from disk; hermetic runtime — the harness starts its own static server on an ephemeral loopback port and its own browser with a scratch `user-data-dir`, and tears down exactly what it started; every leg must actually execute (anti-vacuous-green leg census, l1-gate posture); settled numbers are labelled with how they were settled (measured / law-shape / human-seat pending); CRLF-tolerant readers for checked-out files.

**Never:** no puppeteer/playwright/chrome-launcher or any new package (a new dependency is an escalation, not a shortcut); no gate logic in workflow YAML (AD-20); the audit tool never becomes shipped bundle code and never opens a network path the sealed check would miss — external navigations are observed via interception and aborted, never fetched; no census growth (the shipped ledger, three generated artifacts, and the `core/audio/manager.test.ts` census probe stay byte-unchanged — 3.9 owns census 2); no faking the L3 seat — human legs are documented, not simulated; sim determinism is untouched except the named defect fixes this story's ledger inbox carries (DW-50, DW-53, DW-54, DW-69) plus the focus-landing change (DW-65); no `npm run dev`, never port 5174 (and the audit server never binds 4639/4641).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| audit, green room | built dist + placed room | every leg executes; per-leg citation lines; exit 0 | — |
| browser binary missing | neither standard Chrome nor Edge path, no override | exit 2 naming every probed path — never a silent skip | usage error (exit 2), same grammar as the other gates |
| dist missing/stale | no `dist/index.html` | exit 2 naming the build step | usage error (exit 2) |
| dead machine | a cabinet whose attract stateHash stops advancing | exit 1 naming the cabinet id and both hashes (a cabinet under a live fault marker is judged by the frame-diff proxy per AD-26, not the hash) | red verdict |
| frame frozen / under floor | two captures byte-identical, or measured fps below the configured floor | exit 1 naming the fps measured and the floor | red verdict |
| walker blocked | scripted walker cannot reach an aisle midpoint or slot approach | exit 1 naming the waypoint and position | red verdict |
| flash over ceiling | a lit surface flipping >3/sec, or aggregate over ceiling | exit 1 naming the surface and measured rate | red verdict |
| WebGL2-less browser | second Chrome leg launched with WebGL disabled | the failure block renders (page-level, no console error); probe leg green | red if the room boots anyway |
| settings opens mid-lock | trusted click locks pointer, exit-crossing opens panel | pointer lock released (pointerlockchange observed); panel overlay computed as authored | red if lock persists |
| entry dismissal focus | Tab to entry, Enter | focus lands on the canvas; accessibility tree carries the canvas label | red on focus-to-body |

</intent-contract>

## Code Map

- `core/main.ts` (1164 lines) -- the page under audit. Boot gate `:203-218` (silent-denial catch), `bootSite :229-240` (probe3d at `:235`), `bootArcade :242-263` (WebGLRenderer `:243`, canvas role/aria `:251-252`, ACES/exposure/clear/pixel-ratio `:257-261`), addSystem order `:567/:568/:659/:686/:705/:742/:784`, `takeView` compose `:576`, pointer-lock wrapper + silent denial `:396-400`, device listeners `:815-841`, `#settings` hash `:810`, `window.arcadeDebug` `:124-170`/`:1163` (the ONLY page QA surface — the audit drives through it plus CDP trusted input), frame() `:869-1133` (zoom branch `:894-901`, glow ramp `:981-996`, queued flags `:1013-1024`).
- `tools/app-serve.test.ts` -- dev-serve text tier (ports 4639 strictPort, 4641) and the hashed-chunk build asserts; the DW-12/DW-15/DW-44 family says the executed tier lands here ("the executed tier lands with the Epic-3 browser harness"); reuse its temp-outDir idiom.
- `core/main-glue.test.ts` / `core/main-glue-qa.test.ts` / `core/main-boot-qa.test.ts` + `core/main-boot-three-shim.mjs` -- the source-text + in-process shim tiers the L2 tier falsifies (posture pins `main-glue.test.ts:137-140`; boot shim stubs posture so it can never prove it).
- `tools/ledger-append.mjs:62-84` -- pre-Registration ladder (manifest-lint → lint-bans → depcheck → character-lint → layout-lint → l1-gate → sealed-check-if-dist); header `:11` already promises "L2 joins at 3.7".
- `ci/` gates: `depcheck.mjs`, `lint-bans.mjs`, `manifest-lint.mjs`, `layout-lint.mjs`, `character-lint.mjs` (importable + CLI), `sealed-check.mjs`, `l1-gate.mjs` (network poisons `globalThis.WebSocket` at `:67` inside the sandbox — the CDP client must never share that process; per-file isolation makes this moot), `touched-games.mjs`; usage exit 2 / red 1 / green 0 grammar everywhere.
- `ci/ci-config.test.ts:230-264` -- source-pins the thin skills ("skills contain no gate logic"); the new health-check skill must ride this pin.
- `.github/workflows/ci.yml` -- only workflow today (SHA-pinned actions, Node 26, zero gate logic); the scheduled regression joins beside it.
- `core/audio/manager.ts` -- WAIT_CLAIM_CUE `:134-143` (0.9s one-pair), WAIT_CUE_GAIN `:147`, WAIT_CUE_WINDOW_TICKS 45 `:153`, waitCue `:665-673`, decay `:610-613`, budget call `:591-599` (candidates keyed on placement, `hasRecipe` decided `:469-481`), focus getter `:575/:620-624`, PANNER_SETUP `:106-112`, SMOOTHING_S `:116`, SPEAKER_HEIGHT_M `:101`.
- `core/audio/budget.ts` -- NEAR_RADIUS_M 6 `:36`, AWAKE_FRUSTUM_COS_MIN 0.5 `:42`, CULL_RADIUS_M 25 `:48` (room diagonal ≈22.7 → culls nothing today), NEAREST_N 4 `:52`, `computeBudget :84-108`; header `:22-25` names this story's authored-data call.
- `core/audio/mix.ts` -- OCCLUSION_PROFILES `:39-43`, ATTRACT_BASE_GAIN 0.5 `:50`, DWELL_TICKS 30 `:56`, PROXIMITY_BAND_M 0.25 `:75`, LADDER_DWELL_TICKS 15 `:82`, LADDER_FAR_DUCK 0.25 `:89`, FOCUS_DUCK 0.0625 `:97`, occupancy gate `:253-255`.
- `core/audio/occlusion.ts` -- DEADBAND_M 0.05 `:31`, `clipAxis :40-53` (DW-50 inversion when a volume is thinner than 2×DEADBAND_M), `segEntryT :58-64`; thin-volume floor today: door-front `DOOR_T 0.12` (`core/room/collision-volumes.ts:63`).
- `core/room/occlusion.test.ts` -- the 2D sibling that re-derives the same slab clip (DW-51's "1.3/2.1 rayclip unification").
- Comfort/look: `core/settings.ts` (`AIM_MULTIPLIER_REFERENCE 50 :73`, `SENSITIVITY_DEFAULT 50` + rows `:65-113`, `TEMPO_CALM_EVERY_N 2 :113`, preset bob ladder `:131-140`); `core/player.ts` (`BOB_AMPLITUDE 0.04 :21`, `MOUSE_SENSITIVITY 0.0025 :24`, `PITCH_LIMIT :26`, yaw/pitch `:200-205`); `core/input/index.ts` (`ARROW_LOOK_PX_PER_TICK 6 :118`, aim application `:229-242`); `core/settings-ui.ts` (row census `:106-117` — the sensitivity row already exists since 2.4, built at `:428-433`).
- Sit-down/play-view: `core/seat.ts` (`PLAY_ZOOM_RAMP_TICKS 120 :156`, `PLAY_VIEW_DOMINANCE_FLOOR 0.6 :167`, fit law `:175-180`, `playViewPose :345-362`); `core/room/cabinets.ts` (`SHELL.play :97` 0.8/0.5/1.6, `SITDOWN_SHELL :112-142` 0.25/0.15/1.2 provisional, `CABINET_LIGHT_REACH 4 :595`, `CABINET_PHASE_CYCLE_TICKS 240 :535`).
- Visual/attribution: `core/room/atmosphere.ts` (`SPILL_REACH_M 5 :135` — must stay distinct from CABINET_LIGHT_REACH 4, DW-58; HAZE_* `:50-64`, glow pulse `:80-110`, `FLASH_RATE_CEILING_PER_SEC 3 :88`); boot attribution witnesses `core/main-boot-qa.test.ts:441-454/:479/:486`.
- Cards: `core/room/cards.ts` (`CARD_EM_WIDTH 0.55 :78`, `modelWrapRows :94-114` — the (inference) wrap model), runtime re-wrap `core/room/surfaces.ts paintCard :215-276` (`measureText` with the never-loaded "Archivo Narrow"→fallback chain `:204/:207`); `ci/character-lint.mjs` legs (no wrap logic — the model is in cards.ts).
- Settings/Site rendered: `core/settings-ui.ts` (fixed panel `:380-396` no-zIndex stacking law, focus ring `:721-726`, hit target 24px); `core/main.ts:275` real `matchMedia`; `core/site-page.ts` (`ISSUES_URL :91`, entry button `:213-225`, skip link `:286-297`, `probe3d :165-171`, `close()` `:345-349` — the DW-65 subtree removal); revealed canvas `main.ts:251-252` (role/aria, no tabindex anywhere in the repo).
- Room for the walker: `generated/game-placements.ts` (census 1: cabinet-B0 stand-up), `core/room/slot-config.ts` (B0–B6 x −4.2…4.2 z −5.85; L0–L6 x −9.1; R0–R5 x 9.1; pitch 1.4), `core/room/collision-volumes.ts` (INTERIOR 19×12.5, ENTRY_SPAWN `:52`, pillar pair `:120-126`+), `core/room/layout.ts` (`AISLE_MIN_CLEARANCE 1.2 :80`).
- `tools/spawn-retry.ts` -- Windows spawn-retry law for any spawned leg; `vite.config.ts` (`build.outDir: "dist"`); `index.html:22` (body = one script).
- Environment: Chrome present at `C:\Program Files\Google\Chrome\Application\chrome.exe`, Edge at `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` — neither on PATH; Node installed 24.16.0 vs `engines.node >=26` (global WebSocket exists on both); three 0.187.0, vite 8.3.8, TS 7.0.2; no CDP code exists anywhere in the repo.

## Tasks & Acceptance

**Execution:**

- `core/tuning.ts` -- NEW single config module (the one config AC): every number the epic defers to M2 — framerate floor, Patron reaction window, audio channel budget (NEAREST_N + cull radius + near radius + frustum margin + idle-pulse cadence placeholder), seated focus-mix duck levels, occlusion dead-band + dwell, fault-stall N, recording byte budget + periodic-hash cadence — plus this story's settled finals (MOUSE_SENSITIVITY + aim reference, arrow-look rate, bob ladder, calm cadence, WAIT_CUE_* numbers, PANNER_SETUP, occlusion profiles, sit-down shell play dims + zoom ramp ticks + dominance floor). Named exports; each row carries how it was settled (measured@environment / law-shape / pending-human). Domain modules import from it and keep their current local names re-exported where tests bind them. Extend, don't copy: no per-domain duplicate tables — the values move.
- `core/audio/occlusion.ts` -- clamp the inverted-slab case in `clipAxis`/`segEntryT` (a volume thinner than 2×DEADBAND_M never occludes) and export the clip primitive [DW-50].
- `core/room/occlusion.test.ts` -- replace the re-derived 2D clip with the shared export (rayclip unification leg [DW-51]).
- `core/audio/budget.ts` + `core/audio/manager.ts` -- budget candidates exclude no-recipe chains from NEAREST_N selection and from the ladder's nearest-other while they stay awake for liveness [DW-53]; a visitor-seated cabinet takes selection priority [DW-54]; manager passes `hasRecipe`/seated facts into `computeBudget`; cue phase reset at claim so the wait-cue pair lands immediately at any loop phase, window/dwell/gain numbers read from config [DW-69]; PANNER_SETUP finals [DW-51]. Keep the `core/audio/manager.test.ts` census probe byte-unchanged.
- `core/player.ts`, `core/input/index.ts`, `core/settings.ts` -- settled comfort finals (bob ladder, sensitivity value/50 law retained, final MOUSE_SENSITIVITY per the measured flick budget, arrow rate, calm cadence) [DW-60 law shapes + DW-75]; the settings sensitivity row already exists — pin it as the witness, add nothing to the census.
- `core/room/cabinets.ts` + `core/seat.ts` -- settle sit-down play dims (standoff/closeStandoff/eyeHeight, zoom ramp ticks, dominance floor) via the fit law; fix the DW-96 trio (zoom-endpoint eye snap 1.2→1.6, bench-slab vs coin-door/card interpenetration, undersized shared shadowGeo for the 0.70 shell); make the rest-pose fit call: the attract face fully in view at the rest pose, witnessed by projected face-corner bounds [DW-96, DW-97 analytic half].
- `core/main.ts` + `core/site-page.ts`/entry glue -- DW-65: on entry dismissal move focus to the canvas (add `tabindex="-1"`, `.focus()` during `close()`/reveal) so AT announces `CANVAS_LABEL` instead of dropping to body; boot/glue/no-ui-dom pins re-anchor in the same pass.
- `tools/browser/cdp.mjs` + `tools/browser/chrome.mjs` -- NEW zero-dep harness: binary discovery (standard paths + env override, loud exit 2), lifecycle (`--headless=new`, `--remote-debugging-port=0`, scratch `--user-data-dir`, DevToolsActivePort discovery, guaranteed kill), CDP client over `globalThis.WebSocket` (command ids, event subscriptions, `Runtime.evaluate`, `Page.captureScreenshot`, `Input.dispatch*`, `Accessibility.getFullAXTree`, `Fetch` interception, `Emulation.setEmulatedMedia`).
- `tools/l2-audit.mjs` -- NEW gate CLI (usage 2 / red 1 / green 0, `<tool>: <cite>` lines). Serve `<root>/dist` on an ephemeral loopback port; drive the page through `window.arcadeDebug` + CDP trusted input; legs over EVERY placement in `generated/game-placements.ts`: dead-machine (stateHash-delta per attract cycle; fault-marked cabinets judged by the proxy per AD-26), screenshot proxy (sampled frames differ) + framerate floor (in-page rAF count, floor from config, measured-on naming), Patron causality (sim event → presenter reaction within the reaction window, 1:1), character lint (spawn `ci/character-lint.mjs`), aisle-nav walker (trusted CDP keys walk every aisle midpoint and slot approach), flashes-rate (≤3/sec per lit surface AND aggregate; flash = discrete lit on/off flip, continuous swells excluded), renderer posture eval (toneMapping/exposure/outputColorSpace/anisotropy seam — DW-44), rendered Settings legs (panel computed layout/stacking above vignette by DOM order, rendered focus ring, real matchMedia via emulated prefers-reduced-motion at boot, real pointer-lock request + silent release — DW-59), Site/a11y legs (AX announcement of the canvas label, WebGL2-less second-browser failure block, computed contrast ratio, ISSUES_URL navigation observed via Fetch interception then aborted — DW-63), focus-landing leg (DW-65), wait-cue AT semantics beside DW-63/65 (DW-67 leg), card real-font wrap witness (measure the shipped fallback chain and reconcile `CARD_EM_WIDTH` — DW-91), visual ordering legs (haze depth, spill bleed, gradient ordering read from scene state — DW-56). Anti-vacuous-green: expected-leg census must match executed-leg count.
- `tools/l2-audit.test.ts` -- executed node --test tier: pure helpers (port-file discovery, leg census, flash counting) plus one executed smoke leg (boot page, posture eval, two frames differ) so the DW-12/DW-15 family has a discoverable executed tier; skips loudly (never silently) when no browser binary is present.
- `.claude/skills/health-check/SKILL.md` -- NEW thin skill (registration-SKILL shape): exactly one command, `node tools/l2-audit.mjs --root .`, relay exit code and output verbatim; update `ci/ci-config.test.ts` skills pin.
- `tools/ledger-append.mjs` -- append the L2 leg (l2-audit) to the ladder, conditional on `dist/` mirroring the sealed-check leg [AC: pre-Registration now L0–L2]; update `tools/ledger-append.test.ts` (stub the L2 leg in tests).
- `.github/workflows/room-regression-scheduled.yml` -- NEW scheduled full-room regression (AD-20 cadence): build chain → L1 every game → L2 audit (chrome; `--browser edge` leg using the same launcher, AD-17 enforced targets); SHA-pinned actions, Node 26, zero gate logic in YAML.
- `docs/l3-room-walk.md` -- NEW: named L3 seats per law (SM-1 both variants, SM-4, vestibular comfort finals, felt dominance + queue-confirmation read, real-GPU framerate confirmation); SM-5/OQ-11 recorded as owner-pending (see Clarification).
- Test passes: `core/audio/{budget,manager,occlusion}.test.ts` (thin-volume pin, recipe-less seat pin, seated-priority pin, cue-phase pin), `core/room/occlusion.test.ts` (shared-clip), `core/{seat,cabinets}.test.ts` (settled dims + projected-corner fit legs), `core/{settings,player,input}*.test.ts` (settled literals), boot/glue/no-ui-dom re-anchors (focus attribute, glue substrings), `core/room/cards.test.ts` + font-witness reconciliation leg, `core/settings-ui.test.ts` / `core/site-page.test.ts` untouched-census witnesses, `tools/ledger-append.test.ts`, `ci/ci-config.test.ts`.

**Acceptance Criteria:**

- Given the health-check skill, when run, then it executes exactly one command and relays it verbatim, and the L2 audit reds or greens with exit 1/0 over ALL placed cabinets in the current room — dead-machine, screenshot-proxy+framerate, Patron causality, character lint, aisle-nav walker, flashes-rate legs all present in the executed-leg census (FR-17, CAP-12, AD-8 L2).
- Given the shipped room at census 1, when the audit runs, then every leg reports measured numbers with the environment named, the shipped ledger and three generated artifacts stay byte-unchanged, and the census==1 probe stays armed (M2 law without census growth).
- Given every deferred threshold, then `core/tuning.ts` is the single source: the eight epic-listed numbers plus this story's comfort/audio/sit-down finals exist there as named exports, consumed by their domains, each labelled measured / law-shape / pending-human; a value edit turns its pin red (AD-27, CAP-3/7/18).
- Given a game at the Registration gate, when `tools/ledger-append.mjs` runs against a room with a built bundle, then the ladder now includes the L2 leg and a red L2 refuses the append (FR-17).
- Given CI, then a scheduled full-room L1–L2 regression workflow exists, pinned like ci.yml, containing no gate logic (AD-20).
- Given the DW-50/53/54/69 defects, then each has an executed sim-tier pin that reddens on the pre-fix behavior (thin-volume never occludes; a recipe-less chain holds no budget seat nor ladder priority; a seated cabinet wins selection; a late claim sounds the cue pair within one loop period).
- Given the rendered claims DW-44/56/57/58/59/63/65, then each has an executed browser-tier leg (posture eval, visual ordering, real room content + authored slot ids, distinct light-reach attribution, panel/focus/lock/matchMedia rendered, site a11y + WebGL2-less + intercepted navigation, focus-to-canvas) — source-text pins remain but are no longer the only tier.
- Given the L3 law, then `docs/l3-room-walk.md` names the seat for SM-1 (both variants), SM-4, and every pending-human number, and no automated leg claims what only a seated human can witness (AD-8 L3).

### Review Findings

(none yet)

## Spec Change Log

## Review Triage Log

## Design Notes

Governing ADs: AD-8 (the four-layer gate; L2 legs verbatim; Registration refuses a red L0–L2; L3 named seats), AD-20 (scheduled full-room regression; SHA-pinned actions; zero gate logic in YAML), AD-17 (enforced desktop Chrome + Edge targets; the audit's `--browser` flag), AD-18 (the audit is a tool, never bundle code; zero new outbound calls — site navigation is intercepted and aborted), AD-11/AD-10 (generated artifacts byte-unchanged; audit reads them), AD-1/AD-13 (harness in `tools/`, monorepo; depcheck direction clean), AD-14 (tooling is plain `.mjs`), AD-7 (one Audio Manager, budget inside the awake set, mix from tick state only — DW-53/54 changes stay pure tick functions), AD-27 (all wake-set numbers land in config; the sim sleep tiers themselves are 3.14 — today's CULL_RADIUS already culls nothing), AD-26 (recording byte budget + hash cadence land now as consumed-by-3.11/3.12 numbers; the fault-marker proxy rule binds the dead-machine leg), AD-23 (reaction path data; causality probe judges the presenter, not a new event channel), AD-24 (character-lint leg), AD-3 (room law stays tick-law; harness-side timing measurement is observation, never in-room code), AD-16 (audit logs carry no PII), AD-5 (stateHash read through the wrapper's exposed surface).

Ledger inbox (Rule 17) dispositions:
- DW-12, DW-15 — ADDRESSED: executed page-walk tier (`tools/l2-audit.mjs` + `tools/l2-audit.test.ts`) boots the real built page (real THREE, real WebGL2/SwiftShader, glue order observable through `arcadeDebug`).
- DW-44 — ADDRESSED: posture eval leg (toneMapping, exposure 1.0, outputColorSpace, anisotropy seam value) at runtime.
- DW-50 — ADDRESSED: `clipAxis` clamp + injected thin-volume pin.
- DW-51 — ADDRESSED: audio finals in config; the overlapping-recipe amp-sum law stays documented where the synth already enforces it (synth.ts:40,48-50); rayclip unification via the shared `clipAxis` export (also kills the 1.3/2.1 duplicate).
- DW-53 — ADDRESSED: no-recipe chains excluded from NEAREST_N selection and ladder nearest-other, still awake (no-dead-machines law holds via attract hash, not via audio).
- DW-54 — ADDRESSED: seated-priority leg in `computeBudget` (visitor-seated first, then distance).
- DW-56 — ADDRESSED: the L2 tier is the named falsifiable tier — haze/spill/gradient ordering legs.
- DW-57 — PARTLY ADDRESSED / residual deferred: the audit is placement-driven from the real generated file, so at 3.7 it witnesses exactly the shipped census-1 content (B0 + authored pillars — the entry's authored-room half); multi-cabinet behavior under final contents cannot exist until 3.9 registers Game #2 — residual recorded as a frontmatter `deferred:` item for re-run at 3.9 (the same legs, zero harness change).
- DW-58 — ADDRESSED: attribution legs filter by the two distinct constants; config keeps CABINET_LIGHT_REACH and SPILL_REACH_M distinct named rows.
- DW-59 — ADDRESSED: rendered panel/focus-ring/matchMedia/pointer-lock legs.
- DW-60 — PARTLY ADDRESSED / declined limb: law shapes + numbers settled at config tier (bob ladder, sensitivity law, arrow rate, cadence); Declined (belongs to the human seat): the vestibular FINAL comfort feel — closable only by a seated human (Rule 15 tier), documented in docs/l3-room-walk.md.
- DW-63 — ADDRESSED: AX announcement, WebGL2-less browser leg (second browser instance, WebGL disabled), computed contrast ratio, ISSUES_URL navigation witnessed via CDP Fetch interception then aborted — hermetic, no external fetch.
- DW-65 — ADDRESSED: focus-landing leg + the small fix (canvas `tabindex="-1"` + `.focus()` on reveal) — decided in-stage (below).
- DW-69 — ADDRESSED: cue-phase reset at claim + settled WAIT_CUE numbers in config.
- DW-75 — ADDRESSED: final MOUSE_SENSITIVITY from the measured flick-budget leg (a scripted fast flick must stay under the configured per-flick yaw budget); the settings sensitivity row already ships (settings-ui census since 2.4) — AC's "sensitivity setting on the Settings surface" is satisfied and pinned, nothing added.
- DW-91 — ADDRESSED: real-font witness measures the shipped fallback chain's text advances and reconciles `CARD_EM_WIDTH 0.55` (retune once, or keep with the measured band recorded); Liberation Sans on CI is metric-compatible with Arial, so the model holds across targets.
- DW-96 — ADDRESSED: sit-down dims + zoom/dominance finals settled at the fit-law tier incl. the three DW-96 occurrence defects.
- DW-97 — PARTLY ADDRESSED / declined limb: the analytic dominance fit and the rendered QUEUED-subtext witnesses settle the measurable half; Declined (belongs to the human seat): "dominates as felt" and "QUEUED reads as queue confirmation" — human L3 seats, recorded in docs/l3-room-walk.md (Rule 15 closable-only-by-human tier).
- (DW-67 — not in this story's effective inbox; its AT leg ships beside DW-63/65 in the audit anyway, per the epics.md bullet.)

Integration ACs (Rule 1/2): Consumer `tools/ledger-append.mjs` reads the L2 audit and produces observable effect "a red room refuses the ledger append" (ladder test); consumer `health-check` skill runs one command and relays the verdict verbatim (ci-config pin + SKILL text); consumer `ci/room-regression-scheduled.yml` runs L1–L2 full-room and its red is the cadence signal; consumers `core/audio/budget.ts`, `mix.ts`, `occlusion.ts`, `player.ts`, `seat.ts`, `cabinets.ts`, `containment.ts`, `scheduler.ts` read `core/tuning.ts` and produce observable law changes (their existing literal pins reddened by a value edit). `Consumes:` boot surface (`window.arcadeDebug`, 3.6), generated placements/cards (3.4/3.5), built dist (3.2 chain), boot-qa/glue tier idioms (2.8/3.6), scheduler queues + presenter data (2.3/2.6). `Consumed-by:` 3.8 (registration gate L0–L2 through this audit), 3.9 (census-2 re-run; DW-57/61 residuals; health-check must-list rides the shell law), 3.11/3.12 (recording byte budget + hash cadence from config), 3.14 (wake-set numbers + audit-mode posture), 3.15 (re-verify DW-12/15/44 against the final bundle).

Extend, don't copy: the audit CLI follows the ci/ gate grammar (exit codes, citation lines, anti-vacuous-green) rather than inventing a runner; `clipAxis` is shared, deleting the 2D duplicate (this task unifies the copy Rule 2 has tracked since 1.3/2.1); the budget filter/priority extend `computeBudget`; the wait-cue fix extends `waitCue()`; the sensitivity row extends the existing settings census; `chrome.mjs` discovery extends the spawn-retry posture; the scheduled workflow copies only ci.yml's pinning style (recorded reason: same-actions pins, zero logic — a shared composite action would be premature).

Decided in-stage (plan):
- Browser-tier mechanism (decision_dependency): hand-written CDP client over Node global WebSocket driving headless Chrome/Edge found at standard paths — zero new dependencies, scripted and CI-repeatable; the session's chrome-devtools MCP is the lead's interactive smoke seat, NOT the tier (a tier that only an agent session can run is not CI-enforceable).
- DW-65 landing: focus must land on the canvas (tabindex −1 + focus on reveal) — the simplest reading of "the revealed canvas announces its label"; alternatives (leave focus at body, a visually-hidden live region) rejected: body focus makes AT announce nothing of the room, and a live region adds non-diegetic markup the no-UI law discourages.
- Rest-pose fit call (DW-97's open content question): YES — the attract face must fully fit at the sit-down rest pose; witnessed by projected face-corner bounds inside the frame at the rest camera, and it is what retunes sit-down standoff/FOV interactions in the dims pass.
- DW-53 filter posture: exclude from audio selection only, never from wake-set membership — the no-dead-machines law rides the attract hash (AD-8 L1), not a NEAREST_N seat.
- Framerate floor and screenshot proxy run on headless Chromium (the only browser CI can hermetically run) — floor value is the measured number at audit time with the environment named; a real-GPU confirmation is an L3 seat line. Headless time-to-playable history (16.8s SwiftShader, spine Deferred row) is the calibration precedent.
- Recording byte budget + periodic-hash cadence are arithmetic from the AD-26 recording shape (tick-indexed input changes + hash cadence × a session budget), not yet measurable without 3.11 code — labelled "derived sizing; 3.11 re-verifies" (measure-what-you-can, label-the-rest law).
- Patron reaction window: the presenter reacts on the event tick; the window is set at the measured event→reaction tick delta plus one tick of headroom, recorded from the audit.
- Node mismatch recorded: installed Node 24.16.0 vs `engines >=26` (CI pins 26); global WebSocket exists on both, so the harness works locally and in CI; not a story problem, a lead-worth note.
- The L2 leg is conditional on `dist/` exactly as sealed-check is today — registration without a built bundle still passes L0–L1 (unchanged semantics), with a build first being the recommended registration posture.

## Clarification Needed

- **SM-5's falsifiable visitor floor (OQ-11) is an owner number, not an implementable value.** SPEC.md:147 records OQ-11 as "owner decision, at M2: ≥N fresh visitors … counted from aggregate droplet access logs (no PII)"; epic-3-context says the floor "is decided here", and Story 3.7 is that M2 seat — but the value N is a product target the owner owns (always-escalate category), and no planning artifact fixes it. Evidence gathered: no code today counts visitors beyond the anonymous UUID; no log-aggregation surface exists in a sealed static bundle. What this spec does: treats the config AC as complete without it (the AC's own number list excludes SM-5), records the seat in docs/l3-room-walk.md as owner-pending, and does not invent N. If the lead returns an N, it lands in `core/tuning.ts` as one named row (with the counting posture restated); nothing else in this story waits on it.

## Verification

**Commands:**

- `npm run typecheck` -- (loop) exit 0
- `node ci/depcheck.mjs` / `node ci/lint-bans.mjs` / `node ci/manifest-lint.mjs` / `node tools/ledger-validate.mjs` -- (loop) exit 0
- `node ci/layout-lint.mjs` / `node ci/character-lint.mjs` -- (loop) exit 0 (census unchanged)
- `node tools/gen-registry.mjs && node tools/gen-placements.mjs && node tools/gen-cards.mjs && git diff --exit-code -- generated/` -- (loop) all three byte-unchanged (census-1 guard)
- `node --test "core/audio/budget.test.ts" "core/audio/manager.test.ts" "core/audio/occlusion.test.ts" "core/room/occlusion.test.ts"` -- (loop) DW-50/51/53/54/69 sim-tier legs (census probe green byte-unchanged)
- `node --test "core/tuning.test.ts" "core/seat.test.ts" "core/room/cabinets.test.ts" "core/settings.test.ts" "core/player.test.ts" "core/player-qa.test.ts" "core/input/input.test.ts"` -- (loop) config + settled-number legs (re-anchor any literal pins that ride the moved constants)
- `node --test "core/main-glue.test.ts" "core/main-glue-qa.test.ts" "core/main-boot-qa.test.ts" "core/no-ui-dom.test.ts" "core/settings-ui.test.ts" "core/site-page.test.ts" "core/room/cards.test.ts"` -- (loop) re-anchored boot/glue/rendered-census witnesses
- `node --test "tools/l2-audit.test.ts" "tools/browser/cdp.test.ts"` -- (loop) harness mechanics + executed smoke leg (loud skip if no browser binary — never silent)
- `node --test "tools/ledger-append.test.ts" "ci/ci-config.test.ts"` -- (loop) L2-in-ladder + thin-skill pins
- `npm test` -- (once) full suite green (~6-7 min at the 792-test baseline plus this story's)
- `npm run build` -- (once) unchanged chain green
- `node tools/l2-audit.mjs --root .` -- (once) exit 0 with the full executed-leg census printed (run after `npm run build`)

**Pre-named mutation witnesses (Rule 19; every AC pin gets its line recorded in the implement pass with byte-identical restore):** thin-volume occlusion [DW-50] — remove the clamp → injected-thin pin red. recipe-less seat [DW-53] — drop the filter → budget-seat pin red. seated priority [DW-54] — drop the priority leg → selection-order pin red. cue phase [DW-69] — remove the phase reset → late-claim immediacy pin red. sensitivity final [DW-75] — MOUSE_SENSITIVITY reverted to 0.0025 → flick-budget pin red (audit) and player pin red. dominance floor / rest-fit [DW-96/97] — rest standoff widened → projected-corner fit pin red. dead-machine leg [AC1] — in a scratch clone, a cabinet sim frozen mid-attract (cloned law overlay) → audit red naming it (and it must STAY green for a fault-marked cabinet judged by proxy). flash ceiling [AC1] — a marquee flipped at 4Hz in the clone → audit red. posture eval [DW-44] — clone build with `toneMapping = NoToneMapping` → posture leg red (source-text pins stay green — that divergence is the point). focus landing [DW-65] — drop the `.focus()` call → focus-to-canvas leg red. WebGL2-less [DW-63] — clone with probe3d removed → failure-block leg red. leg census [anti-vacuous] — delete one leg's invocation → census-count assert red. ladder L2 leg [AC3] — audit forced exit 1 → ledger-append refuses the row. config single-source [AC2] — a domain module re-hardcoding its own literal → its consumer pin red.

**Shared surfaces:** every named constant this story retunes is a shared surface for existing literal pins (settings/player/input literals; seat/cabinets play dims; audio profiles/budget/occlusion/cue numbers; containment MAX_STALL if settled; atmosphere FLASH reach rows) — search test trees for each moved name before finalizing; the settings row census, glow-token set, ledger, three generated artifacts, and the census==1 probe stay byte-unchanged; main.ts gains one setAttribute + one focus call (boot attribute recorder + no-ui-dom allowlists re-anchor); ci-config's skills list grows by health-check. Every test added or changed passes on a fresh environment, in either order.

## Auto Run Result

Status: ready-for-dev
Blocking condition: none

Planning pass only (Halt after planning): spec written, all 19 inbox ledger entries dispositioned (addressed / partly-addressed with declined limbs and reasons / one residual recorded as deferred for 3.9), three frontmatter `deferred:` items, one `## Clarification Needed` (SM-5/OQ-11 owner floor), `oversized` warning per template. No code, tests, harness, or ledger writes; spec left uncommitted for the lead's validation gate.
