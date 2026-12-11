# Deferred Work Ledger

See _bmad/custom/skill-rules.md Rule 15 (entry grammar) and Rule 17 (the drain).

### DW-1: ci/lint-bans depth evasion: Math["random"], destructured Math, new Date()/Date() pass the sim-path ban gate
- source: _bmad-output/implementation-artifacts/spec-1-1-project-bootstrap-and-the-deterministic-kernel-core.md | severity: med | fix-risk: med | footprint: ci/
- evidence: review G2/edge-6; extension-set half patched; full L0 gate lands Epic 3 (3.1/3.2)
- 2026-11-21T12:01:42Z status=routed owner=burndown by=harvest note=depth forms deferred to the Epic 3 L0 gate
- 2026-11-21T23:06:38Z occurrence=1-1-project-bootstrap-and-the-deterministic-kernel-core by=cr note=Math["random"], Math?.random and new Date() re-sighted in ci/lint-bans self-test probe
- 2026-11-25T10:56:57Z owner=1-10-epic-1-burn-down by=burndown note=chartered_into_Story_1.10_closes_now_in-Epic-1-footprint
- 2026-11-26T00:37:19Z status=resolved-by:1-10-epic-1-burn-down by=adjudication note=bracket/optional-chain/destructure/bare-wallclock forms red in ci/lint-bans.test.ts(12/12);lead Layer-1 bracket-leg-kill mutation red;real repo green incl sanctioned helpers.js:15

### DW-2: core/main.ts boot: a throwing createSim factory is unguarded - one faulty game kills the whole room at page load (AD-15)
- source: _bmad-output/implementation-artifacts/spec-1-1-project-bootstrap-and-the-deterministic-kernel-core.md | severity: med | fix-risk: low | footprint: core/
- evidence: review G12/blind-2,edge-16; needs supervisor-wrapped per-instance boot
- 2026-11-21T12:01:42Z status=routed owner=1-7-fault-containment-a-broken-game-never-kills-the-room by=harvest note=containment seam belongs to 1.7
- 2026-11-23T23:39:01Z occurrence=1-5-moon-patrol-plays-in-place-vendored-wrapped-alive by=cr note=frame() re-armed rAF only after renderer.render, so a throwing game draw (pres.drawFrame/compositeScreen) killed the render chain permanently; instance patched in-story (rAF re-armed first, main-glue order pin, probe M-cr3 red then reverted); fault-containment root cause stays routed to 1-7
- 2026-11-24T14:51:16Z status=resolved-by:1-7-fault-containment-a-broken-game-never-kills-the-room by=lead note=boot guard shipped in 1-7 attachGameEntries (hook boot): broken sim factory registers NOTHING, broken presentation keeps the sim ticking AND marks faultedFor (CR HIGH patch; mutation 1.7p is the discriminator); lead L1 leg D executed on real stack

### DW-3: unbounded growth in long-lived processes: supervisor.faults uncapped (60/s from a broken sim); loop.eventQueue never drained once games register
- source: _bmad-output/implementation-artifacts/spec-1-1-project-bootstrap-and-the-deterministic-kernel-core.md | severity: med | fix-risk: low | footprint: core/
- evidence: review G13/blind-5; drains exist once 1.5 registers a game
- 2026-11-21T12:01:43Z status=routed owner=1-7-fault-containment-a-broken-game-never-kills-the-room by=harvest note=cap/dedup is containment policy
- 2026-11-21T23:06:38Z occurrence=1-1-project-bootstrap-and-the-deterministic-kernel-core by=cr note=supervisor.faults cap and per-tick eventQueue drain re-sighted by CR layers
- 2026-11-24T14:51:17Z status=resolved-by:1-7-fault-containment-a-broken-game-never-kills-the-room by=lead note=ring cap 64 + droppedFaults counted + gap-free deterministic errorIds pinned; quarantine short-circuits the guard tick so a broken sim stops being hammered 60x/s; lead L1 leg E (70 faults -> 64 kept, 6 dropped); AD-26 sealing stays Epic-3

### DW-4: AGENTS.md Running-and-verifying section ("No commands exist yet") is stale once story 1.1 lands; agent instruction files are owner-only unattended
- source: _bmad-output/implementation-artifacts/spec-1-1-project-bootstrap-and-the-deterministic-kernel-core.md | severity: med | fix-risk: low | footprint: docs/
- evidence: review G17/blind-9; refresh via owning skill with package.json scripts
- 2026-11-21T12:01:43Z status=escalated owner=burndown by=harvest note=owner_only category - to decision sheet
- 2026-11-21T23:25:19Z status=resolved-by:1-1-project-bootstrap-and-the-deterministic-kernel-core by=owner note=AGENTS-refreshed-in-session-2026-11-21

### DW-5: tools/gen-registry.mjs does not validate simPath points under games/<id>/sim/ - AD-1 direction unenforced at the build step
- source: _bmad-output/implementation-artifacts/spec-1-1-project-bootstrap-and-the-deterministic-kernel-core.md | severity: med | fix-risk: low | footprint: tools/
- evidence: review G26/edge-20; manifest + L0 land Epic 3
- 2026-11-21T12:01:43Z status=routed owner=burndown by=harvest note=
- 2026-11-25T10:56:58Z owner=1-10-epic-1-burn-down by=burndown note=chartered_into_Story_1.10_low_fix-risk_build-step_validation
- 2026-11-26T00:37:19Z status=resolved-by:1-10-epic-1-burn-down by=adjudication note=simPath law in gen-registry.mjs:64-67;bad-path+traversal+directory expectFailure pins;shipped list byte-identical drift;Layer-1 simHome-always-ok mutation red

### DW-6: matrix Out-of-tick-write row has no composable fault-chain test surface (gate throws to caller; supervisor wraps kernel sites - two disjoint surfaces)
- source: _bmad-output/implementation-artifacts/spec-1-1-project-bootstrap-and-the-deterministic-kernel-core.md | severity: med | fix-risk: med | footprint: core/contract/
- evidence: review G27/edge-21,edge-23,intent-1; composition deferred with 1.7
- 2026-11-21T12:01:43Z status=routed owner=1-7-fault-containment-a-broken-game-never-kills-the-room by=harvest note=
- 2026-11-24T14:51:17Z status=resolved-by:1-7-fault-containment-a-broken-game-never-kills-the-room by=lead note=composable fault-chain surface now exists: QA composed scheduler dwell-launch through boot-seam guard into throwing autoplay (one record, lift next dispatch, no relaunch 480 ticks) + writeInEvents fixture drives the gate TypeError inside the real chain

### DW-7: cross-engine determinism (browser kernel === Node CI stateHashes) never exercised on two engines; construction property only
- source: _bmad-output/implementation-artifacts/spec-1-1-project-bootstrap-and-the-deterministic-kernel-core.md | severity: med | fix-risk: med | footprint: epics-3-replay/
- evidence: review G31/intent-4; tools/replay (Epic 3) provides the surface
- 2026-11-21T12:01:43Z status=routed owner=burndown by=harvest note=
- 2026-11-25T10:56:59Z owner=3-12-replay-headless-and-in-room-on-the-same-harness by=burndown note=cross-engine_proof_needs_replay_surface_that_lands_in_3.12;bullet_written_in_epics.md
- 2026-12-04T20:39:25Z status=resolved-by:3-12-replay by=adjudication note=cure: shipped core/contract replayer driven by BOTH engines - tools/replay-browser-qa.test.ts arithmetic battery bit-identical Node vs headless-Chrome carriers bite both directions (:58 page-perturb, :91 Node-list-tamper) + fixture in-page hash-lists == Node re-drive; CR ruling honest-as-shipped (two live V8 instances); non-V8 scope follow-up routed as a separate row

### DW-8: ci/lint-bans ban set covers only the 9 spine-named transcendentals: ECMA implementation-approximated Math fns (atan, log2, log10, hypot, cbrt, expm1, log1p, sinh/cosh/tanh family) and the ** operator pass the sim gate
- source: _bmad-output/implementation-artifacts/spec-1-1-project-bootstrap-and-the-deterministic-kernel-core.md | severity: med | fix-risk: med | footprint: ci/
- evidence: CR re-spawn 3 blind+edge layers; AD-4 names exactly sin/cos/tan/asin/acos/atan2/pow/exp/log; widening the ban set changes AD-4 scope
- 2026-11-21T23:06:38Z status=escalated owner=burndown by=cr note=AD-4-scope amendment is owner-only (architecture amendment) - to decision sheet; decide before the Epic 3 L0 gate locks the rule surface
- 2026-11-26T02:35:46Z status=decision-pending owner=burndown by=unattended note=inbox=U-3
- 2026-11-30T05:35:41Z status=routed owner=3-2-the-gate-goes-deterministic-l0-l1-scripts-contract-test-skil by=merge_gate note=owner chose widen-in-3.2 at epic-2 decision sheet; U-3 resolved
- 2026-12-05T19:38:59Z status=resolved-by:3-2 by=burndown note=widen LANDED: ci/lint-bans.mjs:105-107 bans atan/log2/log10/hypot/cbrt/expm1/log1p/sinh/cosh/tanh/asinh/acosh/atanh + :484-489 NO_EXPONENT pins **/**= (DW-8 cited in-file); owner epic-2 decision-sheet choice widen-in-3.2 delivered

### DW-9: core/contract/math.ts fixed coefficients have documented exactness boundaries: sin/cos argument reduction exact to |x|~1e15, atan2 signed-zero branch parity not promised - goldens pin this module's own outputs
- source: _bmad-output/implementation-artifacts/spec-1-1-project-bootstrap-and-the-deterministic-kernel-core.md | severity: low | fix-risk: low | footprint: core/contract/
- evidence: CR edge layer; boundaries now stated in the math.ts header comment
- 2026-11-21T23:06:38Z status=wontfix-theoretical owner=1-1-project-bootstrap-and-the-deterministic-kernel-core by=cr note=reachable cabinet math sits far inside the boundary; cross-engine equality is DW-7's surface

### DW-10: ci/depcheck scans literal import/export specifiers only: computed or variable specifiers bypass the AD-1 import-direction gate
- source: _bmad-output/implementation-artifacts/spec-1-1-project-bootstrap-and-the-deterministic-kernel-core.md | severity: low | fix-risk: med | footprint: ci/
- evidence: CR edge layer; depcheck reads static specifier strings, no module graph
- 2026-11-21T23:06:39Z status=wontfix-accepted owner=1-1-project-bootstrap-and-the-deterministic-kernel-core by=cr note=sufficient while core/ is hand-written small; reopen_if=a non-literal import appears in core/ or games/ before the Epic 3 L0 static analyzer exists

### DW-11: in-view half of the no-UI law unpinned: a camera-parented mesh (crosshair/HUD) added in core/main.ts keeps the suite green; DOM half pinned only
- source: story 1.2 implement; spec-1-2 frontmatter deferred (medium) | severity: medium | fix-risk: medium | footprint: test+CI
- evidence: verification-gap demo in spec-1-2 deferred.evidence: crosshair mesh in core/main.ts scene assembly -> npm test stays green; core/no-ui-dom.test.ts pins the DOM half
- 2026-11-22T03:30:17Z status=routed owner=burndown by=harvest note=routed from spec-1-2 deferred 2026-11-22; Epic 3 owns the machine lint (3.1/3.2 L0, 3.7 L2 audit) - route-to-story or own at the Epic 1 burn-down gate; also fixes the AC5 numbering drift (epics AC5 folded into spec AC1 bullet)
- 2026-11-22T06:53:55Z occurrence=1-2-first-person-walk-look-and-move-no-prompts
- 2026-11-25T10:56:58Z owner=1-10-epic-1-burn-down by=burndown note=chartered_into_Story_1.10_in-view_no-UI_law_pin_test_closes_now_no_new_dep
- 2026-11-26T00:37:20Z status=resolved-by:1-10-epic-1-burn-down by=adjudication note=in-view law pinned: segment allowlist+camera.add/attach ban+recursive camera-blind leg;Layer-1 planted camera.add at main.ts:121 red (main.ts byte-identical after);QA forms coverage;DW-41 by-design records the strip-hoist deviation

### DW-12: core/main.ts glue has no executed test host: addSystem takeView wiring, device listeners, silent-denial path pinned only by source-text and dev-serve text asserts
- source: _bmad-output/implementation-artifacts/spec-1-2-first-person-walk-look-and-move-no-prompts.md | severity: med | fix-risk: high | footprint: in-story
- evidence: verification-gap demo: hoisting input.takeView() out of the addSystem callback -> page cannot walk/look; npm test stays 113/113; no test imports or executes core/main.ts
- 2026-11-22T06:53:54Z status=routed owner=burndown by=cr note=browser harness = new dep, Epic 3 scope; lead Chrome+Edge smoke is the Epic 1 gate; distinct from DW-11 in-view half
- 2026-11-23T11:12:59Z occurrence=1-4-the-standard-stand-up-cabinet-shell-marquee-live-screen
- 2026-11-23T23:39:02Z occurrence=1-5-moon-patrol-plays-in-place-vendored-wrapped-alive by=cr note=seat/wrapper and the new draw-chain legs stay pinned by source-text asserts + dev-serve text only (acceptance-auditor A3/A1); executed-host tier still open
- 2026-11-24T06:44:33Z occurrence=1-6-one-busy-machine-a-patron-actually-plays
- 2026-11-24T14:40:31Z occurrence=1-7-fault-containment-a-broken-game-never-kills-the-room
- 2026-11-25T10:56:59Z owner=3-2-the-gate-goes-deterministic-l0-l1-scripts-contract-test-skil by=burndown note=browser-harness_tier_is_planned_Epic_3_scope_executed-host_tests_need_it;bullet_in_epics.md_3.2
- 2026-12-01T05:32:17Z status=routed owner=3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=adjudication note="declined at Story 3.2 CR: browser-executed tier belongs to 3.7 L2 audits (3.15 re-verify); headless-browser runner would be a new third-party CI dep"
- 2026-12-03T12:31:36Z status=resolved-by:3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=lead note=executed browser host live: boot + 23-leg audit drives real main.ts via CDP trusted input; boot/glue tiers re-anchored

### DW-13: requestPointerLock synchronous throw escapes the promise catch, logging to console and breaking AC3 silent denial; no target engine throws synchronously
- source: _bmad-output/implementation-artifacts/spec-1-2-first-person-walk-look-and-move-no-prompts.md | severity: low | fix-risk: low | footprint: in-story
- evidence: main.ts wraps the call in Promise.resolve(...).catch(() => {}); a sync throw would bypass it; AD-17 targets (Chrome/Edge) return promise/undefined
- 2026-11-22T06:53:55Z status=wontfix-theoretical owner=1-2-first-person-walk-look-and-move-no-prompts by=cr note=makes it real: an AD-17 target engine throwing synchronously from requestPointerLock

### DW-14: dev-serve pins hold strict ports 4641 (no-ui-dom) and 4639 (app-serve): a port busy on a shared machine turns the suite red
- source: _bmad-output/implementation-artifacts/spec-1-2-first-person-walk-look-and-move-no-prompts.md | severity: low | fix-risk: med | footprint: in-story
- evidence: two strictPort dev-serve tests; external port use fails them independent of code
- 2026-11-22T06:53:55Z status=wontfix-accepted owner=1-2-first-person-walk-look-and-move-no-prompts by=cr note=reopen_if=EADDRINUSE/port-collision red observed in a suite run; Epic 3 CI needs ephemeral port or lock

### DW-15: main.ts real-THREE adapter executed coverage (browser harness tier)
- source: story 1.3 implement deferred: | severity: low | fix-risk: med | footprint: cross-cutting
- evidence: spec-1-3 frontmatter deferred: + core/main-glue.test.ts source-pin tier added in review pass 1
- 2026-11-22T11:32:43Z status=routed owner=burndown by=harvest note=DW-12 tier; Epic 3 browser harness (3.2/3.15) closes it
- 2026-11-23T23:39:02Z occurrence=1-5-moon-patrol-plays-in-place-vendored-wrapped-alive by=cr note=the 1.5 drawFrame/compositeScreen chain adds real-THREE legs with no executed browser coverage; source-pin tier until the Epic-3 browser harness
- 2026-11-24T06:44:33Z occurrence=1-6-one-busy-machine-a-patron-actually-plays
- 2026-11-25T10:56:59Z owner=3-2-the-gate-goes-deterministic-l0-l1-scripts-contract-test-skil by=burndown note=same_browser-harness_tier_as_DW-12;bullet_in_epics.md_3.2
- 2026-11-27T08:07:29Z occurrence=2-1-core-audio-manager-attract-sound-that-occludes-and-swells by=lead note=audio-glue legs (AudioContext construction, gesture-resume, live param actuation) pinned only at source/fake tier; lead smoke walk is this story's runtime check
- 2026-11-27T18:46:13Z occurrence=2-2-the-proximity-ladder-and-the-seated-focus-mix-tuned-in by=lead note=by-ear read-claims (doorway ladder ordering, approach swell, seated collapse tuned-in) pinned only at param/fake tier; same browser/audio-runtime tier; DW-52 dropped as this occurrence's duplicate
- 2026-12-01T05:32:18Z status=routed owner=3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=adjudication note="declined at Story 3.2 CR: browser-executed tier belongs to 3.7 L2 audits (3.15 re-verify); headless-browser runner would be a new third-party CI dep"
- 2026-12-03T12:31:36Z status=resolved-by:3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=lead note=real-THREE rendered legs (renderer-posture, screenshot-proxy, visual-order) executed in headless-Chrome 23-leg census

### DW-16: Front wall open above the door head: no lintel volume over the door gap (visible see-through band y 2.1-3.0 when looking up at the door; 13cm recess behind the panel)
- source: spec-1-3-the-arcade-room-slots-pillars-zones-and-the-roadmap-wall.md | severity: med | fix-risk: med | footprint: in-story
- evidence: wall-front segments exclude the gap x entirely; door-front covers only y 0..2.1 z 6.25..6.37 - the spec's I/O matrix row authors exactly this volume set; all AC1 pins are 2D XZ so Y gaps cannot go red
- 2026-11-22T13:41:43Z status=by-design owner=1-3-the-arcade-room-slots-pillars-zones-and-the-roadmap-wall by=cr note=spec-bound: matrix row + Design Notes 6 name the shape; reopen if the lead's door-front smoke sees the band -> spec amendment (lintel volume or taller door)

### DW-17: AmbientLight coloured with the Room Black SURFACE token is a near-no-op fill (0x15110E x 0.15 ~ 4% luminance low-intensity): the pin cements an inert light
- source: spec-1-3-the-arcade-room-slots-pillars-zones-and-the-roadmap-wall.md | severity: low | fix-risk: low | footprint: in-story
- evidence: DESIGN.md treats Room Black as ceiling/clear-colour surface token; scene.test + scene-qa pin colour ROOM_BLACK and intensity <= 0.2; the fill the light nominally provides is ~0.6% luminance
- 2026-11-22T13:41:54Z status=by-design owner=1-3-the-arcade-room-slots-pillars-zones-and-the-roadmap-wall by=cr note=spec-bound: Design Notes item 7 authors this exact value, 'tuned by eye at the smoke'; reopen at the lead's 6m smoke if unlit faces read too dark
- 2026-11-23T01:55:41Z status=routed owner=1-3-the-arcade-room-slots-pillars-zones-and-the-roadmap-wall by=smoke note=reopened at lead 6m smoke iter2: unlit faces read near-black at all six vantages; owner present 'it's very dark in there, probably going to need a little more light'
- 2026-11-23T04:28:12Z status=resolved-by:1-3-the-arcade-room-slots-pillars-zones-and-the-roadmap-wall by=lead note=rework pass 2 candela-scale retune (zone/amber 150/reach16, ambient 0.6 token, glow 15/8) + strengthened pins; cr-3 four layers re-verified green at HEAD; lead mutations red->byte-identical (floor-breach, built-desync, emissive); 6m visual proof=story's own re-smoke iter 3 before commit; red re-smoke re-opens DW-17 in-story

### DW-18: tests/test-summary.md flyer-probe descriptions stale after story 1.3 rework pass 1 (paintFlyer wrap+measureText fit law, sheet widened 0.40x0.60)
- source: spec-1-3-the-arcade-room-slots-pillars-zones-and-the-roadmap-wall.md | severity: low | fix-risk: low | footprint: in-story
- evidence: spec frontmatter deferred bullet 2; stale lines 23/31 describe pre-rework paintFlyer pins
- 2026-11-22T16:30:58Z status=routed owner=1-3-the-arcade-room-slots-pillars-zones-and-the-roadmap-wall by=harvest note=QA regenerates the artifact on its next pass; implement stage never hand-edits it
- 2026-11-22T18:45:03Z status=routed owner=1-3-the-arcade-room-slots-pillars-zones-and-the-roadmap-wall by=cr note=23/31 already refreshed by rework commit; residual: header baseline, stale 155 count, room-qa containment misattribution
- 2026-11-23T01:47:21Z status=resolved-by:1-3-the-arcade-room-slots-pillars-zones-and-the-roadmap-wall by=lead note=test-summary.md refreshed at adjudication: header baseline 438b840..HEAD, 157/157 counts, cr-2 patch note, containment pin re-attributed to surfaces.test.ts; spec deferred bullet 2 reconciled

### DW-19: fake 0.92em measureText metric duplicated across room-qa/scene/scene-qa fakes; surfaces.test.ts holds the helper
- source: spec-1-3-the-arcade-room-slots-pillars-zones-and-the-roadmap-wall.md | severity: low | fix-risk: low | footprint: in-story
- evidence: 4 test fakes carry the identical metric body; review pass 3 had to edit all four at once - drift risk on the next metric change
- 2026-11-22T18:45:08Z status=wontfix-accepted owner=1-3-the-arcade-room-slots-pillars-zones-and-the-roadmap-wall by=cr note=reopen_if=next pass that must change the fake metric meets the 4 copies first; extract a shared test-support helper then

### DW-20: stray untracked _bmad-output/planning-artifacts/sprint-status.yaml is a stale duplicate of the tracked canonical implementation-artifacts copy
- source: spec-1-3-the-arcade-room-slots-pillars-zones-and-the-roadmap-wall.md | severity: low | fix-risk: low | footprint: out-of-footprint
- evidence: the stray copy (generated 11-22 20:30) lists epic-1/1-1/1-2 backlog + 1-3 review while the tracked canonical impl copy holds in-progress/done/done + 1-3; nothing in the test path reads the planning copy; it entered the cr-3 diff only via the untracked-files rule
- 2026-11-23T04:22:41Z status=wontfix-accepted owner=1-3-the-arcade-room-slots-pillars-zones-and-the-roadmap-wall by=cr note=reopen_if=the file gets committed, or an argument-less /bmad-code-review Tier-3 scan or sprint view reads the planning-artifacts copy; the fix then is the sprint-planning skill regenerating it (AGENTS.md bars hand-editing _bmad-output artifacts) - the canonical impl-side file is synced by the epic-cycle stage tool (cr-3 set 1-3=done there)

### DW-21: cabinet screen zone strings (attract|score|next) are a text family outside AD-24's four print stocks - the Epic-3 character lint must treat Core-owned game screens as a separate family
- source: spec-1-4-the-standard-stand-up-cabinet-shell-marquee-live-screen.md | severity: low | fix-risk: low | footprint: in-footprint
- evidence: spec 1.4 Design Notes AD-24 boundary note: screen zone kinds declared in core/room/cabinets.ts; DESIGN lists the screen as a surface treatment outside the four paper stocks; no spine amendment claimed by 1.4
- 2026-11-23T05:39:33Z status=routed owner=3-5-instruction-cards-from-the-manifest-and-the-character-lint by=lead note=adjudicate at 3.5's plan: extend the lint family taxonomy or amend AD-24 (U7 bounds); marquee kind already declared in the signage.ts whitelist home
- 2026-12-02T08:43:27Z status=resolved-by:3-5-instruction-cards-from-the-manifest-and-the-character-lint by=lead note=character-lint family taxonomy (ci/character-lint.mjs Leg B): screen-zone family law attract=placement-title words / next=NEXT / score rows marker+banned-free, fixtures planted incl populated score rows (M-scorelegs, M-D); no AD-24 amendment — pre-answered extend-taxonomy branch

### DW-22: drawScreen score-rows branch unreachable until a score zone has rows (1.4 shipped an honestly-empty score zone; the branch paints rows but no authored data reaches it)
- source: spec-1-4-the-standard-stand-up-cabinet-shell-marquee-live-screen | severity: low | fix-risk: low | footprint: in-story
- evidence: surfaces.ts drawScreen score loop never entered: p.screenZones.score === [] pinned by cabinets.test.ts:68; no user-reachable failure today
- 2026-11-23T11:12:59Z status=wontfix-theoretical owner=1-4-the-standard-stand-up-cabinet-shell-marquee-live-screen by=cr note=reopen_if=score zone gets its first row (1.8); pin the row layout + NEXT/score collision then

### DW-23: exposure-law ceiling/floor assume three's NoToneMapping + default decay=2; no pin observes them — a tone-mapping change greens CI while invalidating the bound
- source: spec-1-4-the-standard-stand-up-cabinet-shell-marquee-live-screen.md | severity: low | fix-risk: low | footprint: in-story
- evidence: grep: main.ts builds the WebGLRenderer with no toneMapping anywhere; the 2/0.5 bounds encode inverse-square+linear semantics (three decay=2); a tone-map change re-derives them with the suite green — spec residual risks already label this
- 2026-11-23T14:03:41Z status=wontfix-theoretical owner=1-4-the-standard-stand-up-cabinet-shell-marquee-live-screen by=cr note=reopen_if: tone mapping lands in main.ts or the exposure constants move under a non-linear tone curve
- 2026-11-26T06:12:28Z status=routed owner=2-0-epic-1-deferred-cleanup by=correct-course note=reopen_if FIRED - ACES tone mapping lands in main.ts under Story 2.0; exposure bounds 2/0.5 and CABINET_LIGHT_INTENSITY/REACH re-derived under the tone curve and re-pinned
- 2026-11-26T19:44:21Z status=resolved-by:2-0-epic-1-deferred-cleanup by=adjudication note=ACES tone mapping landed (build 357c1c2); law re-expressed CEILING 1.18->0.80 FLOOR 0.17->0.20 on measured table (three 0.187.0 exposure 1.0); QA curve-anchor pins (fit constants + matrices parsed from shipped ShaderChunk) guard the 2.3 literals

### DW-24: mouse-look: mousing far left/right makes the view become the floor (camera flips/slams to floor at extreme yaw after big horizontal drags)
- source: owner report 2026-11-23 (mid-run, story 1.5 in plan) | severity: minor | fix-risk: small | footprint: core/player.ts look math / camera basis (yaw wrap, pitch clamp)
- evidence: Owner-observed while using the game: after dragging the mouse far left or right the view becomes the floor. Repro not yet confirmed by the lead; smoke drags never exceeded ~2.5 rad so the path is untested.
- 2026-11-23T14:51:13Z status=routed owner=burndown by=owner note=owner said: do not fix now; address in the next pass over the backlog
- 2026-11-25T10:57:00Z status=decision-pending owner=burndown by=burndown note=to_x0:schedule_the_mouse-look_yaw-wrap/pitch-clamp_pass_at_Epic-2_X.0_per_owner_ruling_2026-11-23_do-not-fix-during-stories
- 2026-11-26T03:01:24Z status=routed owner=2-0-epic-1-deferred-cleanup by=x0 note=default-include: minor + small fix-risk; owner ruling 2026-11-23 (do-not-fix-during-stories) now applied - this is the next-pass-over-backlog; repro beyond smoke-tested ~2.5 rad drags
- 2026-11-26T19:43:56Z status=routed owner=burndown by=adjudication note=RESIDUAL: law-level repro FAILED honestly in story (triage test); browser flip never reproduced; owner ruling 2026-11-23 do-not-fix-now address-in-next-backlog-pass - handed to Epic-2 burndown
- 2026-11-30T02:17:38Z status=resolved-by:2-8-epic-2-gap-fill-scanner-blind-spots-the-camera-flip-and-the by=lead note=yaw_wrap_law_in_core/player.ts_step()+pitch_clamp_shipped_7813605;player.test.ts_law_sweep_legs;lead_AD_mutation_clamp×8_observed_RED→revert;CR_tree_560/560;browser_smoke_leg_runs_next

### DW-25: Moon Patrol respawn pad-clear filter never removes minefields (x/w vs x1/x2 NaN predicate) — buggy can respawn onto a mine
- source: story 1.5 implement review B3+E4 (shared root cause); spec-1-5 frontmatter deferred | severity: medium | fix-risk: small | footprint: games/moon-patrol/sim/world.js:106 respawn predicate; data shape sim/course.js:100; vendored law kept world.js unmodified below seam edits (AC1)
- evidence: Spec 1.5 Review Triage Log B3/E4: respawn() filters with (o.x + o.w > padL && o.x < padR); minefields carry x1/x2 -> NaN -> never filtered. Present in vendored source C:/git/moonpatrol@49c3519... Settle: fix predicate for x1/x2 kinds (upstream first, then re-vendor) + sim test that respawns a run with a minefield on the pad.
- 2026-11-23T20:25:26Z status=routed owner=1-6-one-busy-machine-a-patron-actually-plays by=dev note=1.6 drives the sim to a real end state via autoplay (AD-8 L1) — the respawn unfairness lands squarely in that path; fix upstream at C:/git/moonpatrol then re-vendor
- 2026-11-24T07:01:45Z status=routed owner=1-6-one-busy-machine-a-patron-actually-plays by=lead note=bundle_half_resolved_in_1-6_(x1/x2_predicate_re-vendored + pad-clear pin world_gameplay.test.js);upstream C:/git/moonpatrol commit is owner call — routed to epic-1 decision sheet;entry stays open pending upstream commit
- 2026-11-25T10:57:00Z status=escalated owner=burndown by=burndown note=bundle_half_resolved_in_1.6;remainder_is_the_upstream_C:/git/moonpatrol_commit_owner-only_to_epic-1_decision_sheet
- 2026-11-26T02:35:47Z status=decision-pending owner=burndown by=unattended note=inbox=U-5
- 2026-11-30T05:35:42Z status=routed owner=3-10-moon-patrol-reimplemented-to-the-standard by=merge_gate note=owner chose fix-by-3.10-rewrite; no upstream write; U-5 resolved
- 2026-12-04T04:51:10Z status=resolved-by:3-10-moon-patrol-reimplemented-to-the-standard by=lead note=rewrite carries extent() handling both x/w and x1/x2 hazard shapes; vendored NaN predicate gone with the wrap; 4 independent RED witnesses (dev leg, QA pad-straddle+crater-overlap gap legs, CR either-shape neuter) - minefield never survives under the respawn pad; owner law fix-by-rewrite honored, no upstream write

### DW-26: the PROVISIONAL play(seed) seam flips the wrapper to mode play even for a sim that ships no play hook (kernel-side restart owns the start verb)
- source: spec-1-5-moon-patrol-plays-in-place-vendored-wrapped-alive.md | severity: low | fix-risk: low | footprint: in-story
- evidence: wrapper.ts play() calls sim.play?.(seed) then sets mode unconditionally (edge-hunter E1+E2, blind B2); DN 4 declares the seam provisional and the no-ui-dom test pins the PROVISIONAL marker at all three entry points
- 2026-11-23T23:39:50Z status=by-design owner=1-5-moon-patrol-plays-in-place-vendored-wrapped-alive by=cr note=spec-bound: DN 4 + AD-23's provisional occupation of the reserved play mode; AD-8 hook names untouched, no AD amendment; Epic 3 manifest/autoplay replaces the seam

### DW-27: vendored in-play HUD flashes run at ~5/s (fuel) and ~8/s (warning, invuln) while only the attract PRESS ENTER blink (2/s) meets the 3-per-s comfort ceiling
- source: spec-1-5-moon-patrol-plays-in-place-vendored-wrapped-alive.md | severity: low | fix-risk: med | footprint: games/moon-patrol/presentation/adapter.js play-HUD draw block
- evidence: acceptance-auditor A6: fuel floor(t*1000/200), warning /180, invuln /120; the ceiling the spec pins binds the attract blink; M0 wrap is explicitly temporary (CAP-5)
- 2026-11-23T23:40:42Z status=wontfix-accepted owner=1-5-moon-patrol-plays-in-place-vendored-wrapped-alive by=cr note=reopen_if=the lead's Chrome/Edge smoke or an L2 flashes-rate probe reports play-HUD flashes above 3/s as a comfort problem

### DW-28: the moon-patrol control legend lives in four carriers with no shared source: SEAT_KEYS in core/main.ts, the controls block in tools/registry-list.json, the drawn legend in adapter.js, the set-identity pin in adapter.test.js
- source: spec-1-5-moon-patrol-plays-in-place-vendored-wrapped-alive.md | severity: low | fix-risk: med | footprint: core/main.ts + tools/registry-list.json + games/moon-patrol/presentation/
- evidence: blind-hunter B8: the lists agree today (nine-key set-identity source pin keeps them honest); unification needs the Epic-3 Manifest to carry the legend (AD-12: manifest never hand-written)
- 2026-11-23T23:40:42Z status=wontfix-accepted owner=1-5-moon-patrol-plays-in-place-vendored-wrapped-alive by=cr note=reopen_if=Epic 3 registration lands a manifest legend carrier, or a key change lands in one carrier and the set-identity pin or the smoke legend check goes red
- 2026-12-01T16:09:39Z occurrence=3-3-the-ledger-and-registration-a-game-joins-by-manifest-alone by=cr note=reopen_if sighted: manifest now the seed/vocab source pin; registry-list deleted at 3.3
- 2026-12-01T16:15:56Z status=routed owner=3-10-moon-patrol-reimplemented-to-the-standard by=adjudication note="reopen_if SIGHTED at 3.3: Manifest is now the seed/vocab carrier and registry-list is deleted; the remaining carriers (core/main.ts SEAT_KEYS, adapter.js drawn legend, adapter.test.js pins) collapse when Moon Patrol is re-implemented manifest-driven to the standard — unify then, else back to burndown"
- 2026-12-04T04:51:10Z status=resolved-by:3-10-moon-patrol-reimplemented-to-the-standard by=lead note=single-carrier law machine-held: vocab only in Manifest (manifest-semantics pin), bindings only in core/input/seat-keys.ts (untouched), drawn legend equality held by untouched UX-DR24 cross-pin; registry-list carrier died at 3.3, adapter.test set-identity fifth carrier collapsed into re-authored presentation tests (CR-verified absent rather than pinned around)

### DW-29: Cabinet shell reads as a vending machine, not an upright arcade cabinet: wants a real marquee box on top plus cabinet contours (shaped side panels, screen bezel/hood, control-deck silhouette)
- source: owner walkthrough of :5173 build, 2026-11-24 | severity: med | fix-risk: med | footprint: core
- evidence: owner verbatim: 'it looks like a vending machine now... hoping for something more like a real arcade cabinet, with a marquee on top and contours like a real cabinet'; current stand-up shell is a flat slab with a lit marquee band (1.4 geometry)
- 2026-11-24T14:24:52Z status=routed owner=burndown by=lead note=owner-initiated; NOT an AC miss for 1-4 (marquee-lit law met) - enhancement beyond current ACs; priority-rank at the Epic 1 burndown gate, candidate new story (visual polish) on the decision sheet; geometry lives in core/room/cabinets.ts + collision volumes + screen surface mapping
- 2026-11-25T10:56:58Z owner=1-10-epic-1-burn-down by=burndown note=chartered_into_Story_1.10_owner-prioritized_cabinet_realism_pass
- 2026-11-26T00:37:20Z status=resolved-by:1-10-epic-1-burn-down by=adjudication note=contours shipped (marquee box,deck,kick,hood,wings;SHELL_PART_MESHES 11);QA IS-value drift pins + VG-1 continuity pins falsify the byte-identical law (AABB/faces/canvases/lights);realism verdict adjudicates at the smoke immediately following - a failed smoke reopens through the rework loop
- 2026-11-26T06:13:05Z status=routed owner=2-0-epic-1-deferred-cleanup by=correct-course note=REOPENED per its 1-10 adjudication clause (proposal wrote status=reopened - rendered routed per ledger grammar): the owner-review hold (f900038/82270ad) is the smoke-equivalent realism adjudication promised; VERDICT FAIL - shell still reads vending-machine; owner-authored corrective task drives the rebuild; seated in Story 2.0 per owner ruling
- 2026-11-26T19:44:21Z status=resolved-by:2-0-epic-1-deferred-cleanup by=adjudication note=cabinet shell rebuilt to owner brief (marquee box, contours, bezel/hood, deck silhouette) in build 357c1c2; 4 evidence views evidence/story-2-0-cabinet-*; brief-mandated pins + QA/CR witnesses incl exact-AABB and extrusion-guard; realism verdict re-adjudicated at smoke per 9-question owner checklist - FAIL reopens per correct-course

### DW-30: boot identity uses crypto.randomUUID outside any supervisor: a runtime without Web Crypto (insecure-context http origin) throws at boot instead of degrading — settle with the deploy origin's scheme (droplet https vs plain http)
- source: 1-8-the-room-knows-you-without-an-account | severity: medium | fix-risk: low | footprint: core
- evidence: core/main.ts boot storage.visitorId() -> default uuidFn crypto.randomUUID; missing API throws before loop.start; spec DN9 verified-present for Node 26 + evergreen Chrome/Edge only; storage port degrade law does NOT cover this (the throw is at key generation, not storage access)
- 2026-11-24T19:59:30Z status=routed owner=3-15-the-public-posture-one-sealed-bundle-to-one-droplet by=lead note=harvested from spec 1-8 frontmatter deferred; fix-risk low = one-line fallback uuid generator or https-only settle; footprint core (boot wiring)
- 2026-11-26T02:31:31Z by=retro note=1.9 catch changed the failure SHAPE (epic-1 retro cross-seam pass, main.ts:99-108): boot now DEGRADES but mislabeled - whole-boot catch mounts workbench reason=unsupported and Reload deterministically re-throws = terminal loop on plain-http LAN origins (https droplet unaffected); when 3-15 settles the origin scheme also make the catch distinguish boot-dependency-throw from browser-incapability; plausible confidence (static+suite evidence, no insecure-context browser run)
- 2026-12-05T19:05:21Z status=resolved-by:3-15-cr by=lead note=cured at Story 3.15 AC8: ONE guarded mintUuidV4 is the sole core/** crypto.randomUUID site (scan leg 2->1, REDs pre-fix; alias/crypto-bracket escape wontfix reopen_if recorded); native-ride + present-but-throwing try/catch + shape-legal Math.random v4-bits fallback ALL plant-witnessed (dev/QA/CR incl CR-F3 catch-strip RED); boot-qa plant: randomUUID shadowed -> room BOOTS (canvas mounted, showFailure NEVER called, visitorId+bootEpoch legal v4) answering the retro distinguish ask (catch :274-289 + probe gate :315-317 byte-untouched - class EMPTIED not classified); https-only settle (301+HSTS+upgrade-insecure-requests conf pins) secures the public origin

### DW-31: storage service conflates a port read/write failure with absence: a flaky or mid-session-changing port could clobber a higher PB or orphan a PB under a visitor id never persisted
- source: spec-1-8-the-room-knows-you-without-an-account.md | severity: med | fix-risk: med | footprint: in-story
- evidence: read() catch returns null (storage.ts:287-290) so readPb/recordScoreSubmitted treat a failed read as no-PB and write unconditionally (:370-377); write() swallows setItem failure with no visitor-key retry (:293-300)
- 2026-11-24T21:57:44Z status=wontfix-theoretical owner=1-8-the-room-knows-you-without-an-account by=cr note=would be real if a port's getItem/setItem availability diverged mid-session; browser storage gates are session-stable

### DW-32: rowsFor cap-2 branch cannot fire (the view has at most two sources), so the unit cap pin never exercises truncation; the live guard is the painter collision throw
- source: spec-1-8-the-room-knows-you-without-an-account.md | severity: low | fix-risk: med | footprint: in-story
- evidence: rowsFor pushes at most PB then best Patron (storage.ts:385-396); the rows.length guard is always true before the second push, so removing SCORE_ROW_CAP keeps the unit pin green; AD-28 names the collision law as the guard
- 2026-11-24T21:57:54Z status=wontfix-theoretical owner=1-8-the-room-knows-you-without-an-account by=cr note=would be real if a third row source (Epic-3 ledger/leaderboard machinery) landed without the view law being updated

### DW-33: banned-token scan posture is duplicated across three test files: comment-strip can mask tokens inside string literals, and the games-source token bans match prose in literals (false red risk)
- source: spec-1-8-the-room-knows-you-without-an-account.md | severity: low | fix-risk: med | footprint: in-story
- evidence: no-ui-dom.test.ts, main-glue.test.ts and storage.test.ts each inline the same replace-based comment strip; the games scan tokens (storage. / visitorId / rowsFor / arcade.pb) match string contents; masking path acknowledged theoretical in-story triage
- 2026-11-24T21:58:03Z status=wontfix-accepted owner=1-8-the-room-knows-you-without-an-account by=cr note=reopen_if=a core or vendored source trips or masks a ban scan through string content, or a fourth scan site lands (unify the scanner then)

### DW-34: Rule 3: the rendered score rows (user-facing surface) have no browser-tier test in the QA suite; rendering is proven at source-pin tier plus an executed real-painter chain
- source: spec-1-8-the-room-knows-you-without-an-account.md | severity: high | fix-risk: high | footprint: in-story
- evidence: QA suite is node --test headless; the intent fixes the verification tiers itself (main-glue source pins, real-painter chain test) and the Chrome/Edge matrix row assigns browser evidence to the lead's post-review smoke gate; a browser harness would need tooling the Never-list bars
- 2026-11-24T21:58:14Z status=by-design owner=1-8-the-room-knows-you-without-an-account by=cr note=spec-bound (Rule 15): intent-pinned tier + lead smoke gate; closes by-design at emission, smoke gate lands the browser evidence

### DW-35: a renderer.render throw AFTER the first successful frame is uncontained: a post-first-frame wedge (context loss, driver hiccup) throws every rAF with a frozen camera and no workbench — settle with a render-fault flip in the 1.7 drawFaulted idiom or a context-loss handler
- source: 1-9-the-street-door-beat-loading-as-fiction-s-first-shot | severity: medium | fix-risk: low | footprint: core
- evidence: core/main.ts frame(): the renderer.render leg unwrapped since 1.1 (1.7 supervisor hook draw wraps the game draw legs); core/entry.ts stall arms only while framesRendered===0 so any rendered frame cancels the self-heal — pre-existing posture surfaced by the 1.9 review pass
- 2026-11-25T06:52:46Z status=routed owner=3-14-liveness-tiers-the-room-scales-while-the-law-holds by=lead note=harvested from spec 1-9 frontmatter deferred; pre-existing since 1.1 not a 1.9 regression; underpowered-device tiers are 3-14's own ground; adjudicate at that story's smoke tier
- 2026-12-05T11:28:49Z status=resolved-by:3-14-cr by=adjudication note=cured at Story 3.14 AC8: boot-qa behavioral plant (post-first-frame shim render throw -> exactly one receipt hook render + one-shot workbench reason render-fault, no flood) + room-tier EXECUTED webglcontextlost arm (live fired event; receipts/mount censuses: 1 receipt 1 mount single event, 2 receipts 1 mount double event; canvas-out panel-in identity; loop keeps ticking); tripwire listener never cancels the event; three.js own context machinery may request a restore, the terminal posture ignores it

### DW-36: workbench panel paints at 1x device pixels — soft text on HiDPI displays
- source: spec-1-9-the-street-door-beat-loading-as-fiction-s-first-shot.md | severity: low | fix-risk: med | footprint: in-story
- evidence: core/workbench.ts sizes the canvas backing store in CSS px; DPR scaling needs CSS sizing (a style write) that the pinned narrow-DOM law (one createElement/append/remove + one listener) forbids
- 2026-11-25T09:53:02Z status=by-design owner=1-9-the-street-door-beat-loading-as-fiction-s-first-shot by=cr note=spec-bound: the narrow-DOM exception is the story's own pinned law; simplest option consistent with the spine

### DW-37: entry camera + front-door frame legs still run every rAF after the workbench mount (terminal page)
- source: spec-1-9-the-street-door-beat-loading-as-fiction-s-first-shot.md | severity: low | fix-risk: med | footprint: in-story
- evidence: core/main.ts frame(): the camera branch and front-door re-pose block sit before the workbenchMounted guard (main.ts:499) — dead writes to a detached scene each frame, no DOM change, draw legs already guarded (main-glue-qa order pin)
- 2026-11-25T09:53:02Z status=wontfix-accepted owner=1-9-the-street-door-beat-loading-as-fiction-s-first-shot by=cr note=reopen_if=smoke/profiling shows measurable per-frame cost on the workbench page or story 3-14 reworks the frame legs

### DW-38: mount-record reason mislabels 2 of 4 workbench paths: 'unsupported' for every boot throw, 'asset-timeout' also for failNow
- source: spec-1-9-the-street-door-beat-loading-as-fiction-s-first-shot.md | severity: low | fix-risk: med | footprint: in-story
- evidence: no consumer reads mount.reason today (review pass 1 blind 3 kept the option for the caller); deriving true provenance needs an entry-side path source the API does not expose
- 2026-11-25T09:53:03Z status=wontfix-accepted owner=1-9-the-street-door-beat-loading-as-fiction-s-first-shot by=cr note=reopen_if=first consumer of mount.reason attributes a fault from it (console/telemetry) and sees a wrong label

### DW-39: ci/lint-bans wall-clock rules bind the .now member only: Date.parse, Date.UTC, and performance.timeOrigin walk the sim-path gate green (probe-verified)
- source: spec-1-10-epic-1-burn-down | severity: med | fix-risk: med | footprint: in-story
- evidence: ci/lint-bans.mjs BAN_LOOKUP/GLOBAL_CLOCK key exact receiver.member pairs (Date.now, Date.perf now, globalThis.Date family); a planted sim file using Date.parse / Date.UTC / performance.timeOrigin exits 0. Closing this moves the banned SET - owner-only posture per DW-8 precedent; the 1.10 spec binds FORMS of already-banned APIs, never new API families
- 2026-11-26T00:25:25Z status=escalated owner=burndown by=cr note=decision-sheet alongside DW-8; distinct family (wall-clock members, not transcendentals)
- 2026-11-26T02:35:46Z status=decision-pending owner=burndown by=unattended note=inbox=U-4
- 2026-11-30T05:35:41Z status=routed owner=3-2-the-gate-goes-deterministic-l0-l1-scripts-contract-test-skil by=merge_gate note=owner chose widen-in-3.2 at epic-2 decision sheet; U-4 resolved
- 2026-12-05T19:39:00Z status=resolved-by:3-2 by=burndown note=wall-clock bans now receiver-scoped: lint-bans :20/:176-177 bind Date.parse/Date.UTC and performance.timeOrigin alongside .now members — the exact receiver.member-pair model was replaced; probe families closed

### DW-40: cycle-log 1.10 qa_complete row has ts and spawn_at swapped: ts=21:18:28Z is the spawn time, spawn_at=21:59:41Z is the completion (inverted vs the log schema)
- source: spec-1-10-epic-1-burn-down | severity: low | fix-risk: low | footprint: out-of-story
- evidence: _bmad-output/implementation-artifacts/cycle-log-epic-1.md qa_complete row (2026-11-25): the ts column carries the stage-spawn timestamp while spawn_at carries the completion timestamp - reversed reading of the schema's row
- 2026-11-26T00:25:39Z status=decision-pending owner=burndown by=cr note=human=lead - cycle-log rows are the lead's artifact; reported for the lead's bookkeeping fix, nothing closable by a story stage
- 2026-11-26T00:37:19Z status=resolved-by:1-10-epic-1-burn-down by=lead note=row_ts_and_spawn_at_swapped_back_in_place_at_cr_close(lead-owned cycle log)

### DW-41: no-ui-dom.test.ts comment-strip idiom hoisted to module scope - the spec sentence do-not-hoist-a-shared-helper and the sentence do-not-add-another-strip-site cannot both hold literally; module-scope reuse is the only reading that keeps DW-33's strip-site count at 3
- source: spec-1-10-epic-1-burn-down | severity: low | fix-risk: low | footprint: in-story
- evidence: core/no-ui-dom.test.ts module-scope strip()/walk() feed the new DW-11 camera scans; DW-33's reopen_if counts independent strip SITES repo-wide (main-glue:381, no-ui-dom, storage:690 stay 3); the DOM-half pins (:37-47, :60-70) are byte-unchanged
- 2026-11-26T00:26:01Z status=by-design owner=1-10-epic-1-burn-down by=cr note=reading that satisfies both spec clauses; DW-33's fourth-site unify trigger untouched

### DW-42: DW-29 deck slab bottoms at 0.71m and rides proud 0.06 - it covers the top 0.02m band of the coin door (door top 0.73, proud 0.02); decor overlap, realism-tier only
- source: spec-1-10-epic-1-burn-down | severity: low | fix-risk: low | footprint: in-story
- evidence: core/room/cabinets.ts SHELL.deck centerY 0.75 height 0.08 (bottom 0.71, top 0.79) vs coin-door record top 0.73; scene.ts deck mount proud 0.06 exceeds the door's 0.02; no binding law violated (the coin door itself is byte-unchanged); the 0.75 dim is the Decided-in-stage-5 smoke-tuned value recorded in the spec claim-check
- 2026-11-26T00:26:01Z status=by-design owner=1-10-epic-1-burn-down by=cr note=flag for the lead's Chrome+Edge smoke: if the covered band reads wrong at 2m/6m, smoke-tune SHELL.deck centerY/proud there
- 2026-11-26T06:12:28Z status=routed owner=2-0-epic-1-deferred-cleanup by=correct-course note=deck slab deleted outright by the profile rebuild; the coin-door top-band overlap closes with the part
- 2026-11-26T19:44:22Z status=resolved-by:2-0-epic-1-deferred-cleanup by=adjudication note=deck slab re-seated inside exact-AABB law; verification-7/DW-42 pin in cabinets.test.ts; halfAlong+0.01 mutation witness RED then byte-identical revert; coin-door top band clear

### DW-43: Cabinet-shell contour extrusion is single-placement-only: the SHELL formula scales parts by cabinetPlacements.length but authored data holds one placement and there is no injection seam — per-placement contour repetition untestable once 3.4 makes placement a pure function
- source: 1-10-epic-1-burn-down | severity: low | fix-risk: low | footprint: core
- evidence: QA observation at story 1.10 qa_complete, confirmed valid by CR: core/room/cabinets.ts SHELL loop multiplies by cabinetPlacements.length; only one authored placement; no seam to plant two
- 2026-11-26T00:46:06Z status=routed owner=3-4-the-layout-system-placement-is-a-pure-build-time-function by=lead note=adjudicated at story 1-10 ledger gate (not a 1.10 fix: 1.10 shipped the law for the authored single placement); the placement seam is 3.4's own ground — pin contour repetition at that story
- 2026-11-26T06:12:28Z by=correct-course note=law unchanged; part names superseded by the Story 2.0 profile rebuild (3-4 AC bullet reworded to name SIDE_PROFILE/INNER_PROFILE panels + assemblies)
- 2026-12-01T23:24:39Z status=resolved-by:3-4-the-layout-system-placement-is-a-pure-build-time-function by=lead note=core/room/scene.ts opts.placements seam + scene.test.ts DW-43 per-placement contour leg + gen-placements census; QA clone chain re-observed two placements end-to-end (tools/placement-e2e-qa.test.ts leg 2)

### DW-44: main.ts renderer posture (ACES, exposure 1.0, sRGB/anisotropy, cap-arg switch) has only a source-text-pin executed tier; a posture change or three.js version bump keeping the source text intact ships visually wrong with the suite green
- source: story 2.0 implement self-review (verification-gap layer) deferred: | severity: low | fix-risk: med | footprint: cross-cutting
- evidence: spec-2-0 frontmatter deferred: #1; core/main-glue.test.ts:126-140 pins + executed-tier-waits note; same tier as DW-15/DW-12
- 2026-11-26T15:34:55Z status=routed owner=3-2-the-gate-goes-deterministic-l0-l1-scripts-contract-test-skil by=harvest note=same browser-harness tier as DW-15; Epic-3 3.2/3.15 harness closes it; pre-existing posture, not caused by 2.0
- 2026-12-01T05:32:18Z status=routed owner=3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=adjudication note="declined at Story 3.2 CR: browser-executed tier belongs to 3.7 L2 audits (3.15 re-verify); headless-browser runner would be a new third-party CI dep"
- 2026-12-03T12:31:37Z status=resolved-by:3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=lead note=renderer-posture leg shipped; NoToneMapping clone build reddened it (CR-recovered Rule-19 witness)

### DW-45: Owner-authored contradiction: screen-brightest law cannot hold literally against the brief's fixed emissive pair - marquee 1.2 tone-maps to 0.804 above screen 1.0 at 0.763 under the measured ACES curve; literal screen-brightest needs a brief amendment
- source: story 2.0 implement deferred: | severity: low | fix-risk: low | footprint: small
- evidence: spec-2-0 frontmatter deferred: #2; core/room/cabinets.ts emissive pair + scene.test.ts exposure law; measured ACES anchors 1.0 to 0.763, 1.2 to 0.804
- 2026-11-26T15:35:41Z status=decision-pending owner=burndown by=harvest note=inbox=U-9; in-story disposition by-design (law re-expressed, ceiling 1.18 to 0.80); owner decides which source binds
- 2026-11-30T05:35:42Z status=by-design by=merge_gate note=restated law binds (no cabinet light out-shines brightest emissive sheet); measured ACES look accepted; reopen_if=owner asks for literal screen-brightest look; U-9 resolved

### DW-46: ci/depcheck.mjs scanner misses import specifiers after a ${}-bearing template literal in the same file: a core->games (or sim/presentation purity) import placed after such a template passes the AD-1/AD-2 gate green
- source: lead AD-verification mutation witness (story 2.0 adr gate) | severity: med | fix-risk: med | footprint: small
- evidence: probe pair: core/__probe_a.ts (template then games import) not cited vs core/__probe_b.ts (import then template) cited red; same miss for import appended after toCss template in core/room/tokens.ts; scan walk at ci/depcheck.mjs:70-96 does not track template-literal mode
- 2026-11-26T15:46:32Z status=routed owner=burndown by=lead-ad-verification note=AD-1 leg sound for template-free files and before-template positions; found while witnesses required; no current source violates AD-1 - verified by post-revert green + full-suite posture
- 2026-11-30T02:17:38Z status=resolved-by:2-8-epic-2-gap-fill-scanner-blind-spots-the-camera-flip-and-the by=lead note=ci/scan-support.mjs_forEachToken_substitution-frame_stack+moduleSpecifiers;depcheck.mjs_consumes_shared_walk;depcheck.test.ts_DW-46_legs_18→20_at_review;lead_AD_mutation_drop-reScanTemplateToken_RED→revert;QA_witnesses+CR_EC1_red-first

### DW-47: Browser wiring this story adds (real AudioContext construction, gesture-resume glue, live param actuation in core/main.ts) has no executed test host — Node has no WebAudio; pinned by fake-graph + pure-law + source-text tiers only
- source: 2-1 implement harvest | severity: low | fix-risk: med | footprint: core/main.ts glue + Epic-3 browser harness tier
- evidence: spec-2-1 frontmatter deferred:; pinned in core/main-glue.test.ts source pins; same posture as DW-15 (renderer glue) — executed browser tier lands with the Epic-3 harness (3.2/3.15)
- 2026-11-27T03:22:12Z status=routed owner=2-1-core-audio-manager-attract-sound-that-occludes-and-swells by=harvest note=lead smoke walk is this story's runtime check; Epic-3 harness closes
- 2026-11-27T08:07:58Z status=dropped by=lead note=duplicate-of-DW-15 same Epic-3 browser-harness tier; occurrence trailer recorded on DW-15; executed tier closes with 3-2-the-gate... harness

### DW-48: The repo's one-graph law has no repo-wide guard: nothing reddens an AudioContext/node-factory reference in core/ files outside core/audio/ and core/main.ts
- source: spec-2-1-core-audio-manager-attract-sound-that-occludes-and-swells.md | severity: low | fix-risk: med | footprint: in-story
- evidence: Glue pin counts new AudioContext( only in main.ts; the no-webaudio-graph ban scans games/<id>/{sim,presentation}/**; the AD-3 pin scans core/audio/ only - a graph in a later core/ file walks all three green while manager.ts's header asserts the law.
- 2026-11-27T07:45:46Z status=wontfix-accepted owner=2-1-core-audio-manager-attract-sound-that-occludes-and-swells by=cr note=reopen_if=a second new AudioContext( or node factory under core/ outside core/audio+main.ts; Epic-3 L0 data-flow pass subsumes

### DW-49: Attract recipe bounds beyond the build gate: no upper bound on loopSeconds x sampleRate (huge boot AudioBuffer), no Nyquist bound on note freq (silent aliasing)
- source: spec-2-1-core-audio-manager-attract-sound-that-occludes-and-swells.md | severity: low | fix-risk: low | footprint: in-story
- evidence: gen-registry validates sampleRate in [8000,192000] + non-empty render + positive freq only; the authored recipe is 1.6 s at 22050 Hz with max note 659.25 Hz - far inside both bounds.
- 2026-11-27T07:45:46Z status=wontfix-theoretical owner=2-1-core-audio-manager-attract-sound-that-occludes-and-swells by=cr note=makes it real: an authored recipe rendering >~10^6 samples or a note above sampleRate/2; contract + builder doc now warn Nyquist

### DW-50: Occlusion slab clip inverts for an injected volume thinner than 2 x DEADBAND_M: phantom or missed occlusion via the injectable volumes seam
- source: spec-2-1-core-audio-manager-attract-sound-that-occludes-and-swells.md | severity: low | fix-risk: low | footprint: in-epic
- evidence: occlusion.ts segEntryT shrinks each slab without a max-clamp; the authored list is safe (thinnest leg door-front z 0.120); dev review named the general clamp a 3.7 pass but the injectable seam carries no pin.
- 2026-11-27T07:46:05Z status=routed owner=3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=cr note=general thin-occluder clamp lands with 3.7's authored audio pass; the invariant pin keeps the authored list honest until then
- 2026-12-03T12:31:37Z status=resolved-by:3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=lead note=clipAxis thin-volume clamp; witness guards-deleted -> injected-thin occlusion pin red

### DW-51: Story 2.1's 3.7 hand-offs were prose-only, invisible to the drain: final profile/smoothing/dwell/dead-band/panner numbers, overlapping-recipe amp-sum build note, 1.3/2.1 rayclip unification
- source: spec-2-1-core-audio-manager-attract-sound-that-occludes-and-swells.md | severity: low | fix-risk: med | footprint: in-epic
- evidence: The Auto Run Result follow-up recommendation lists them; deferred-work.md received only DW-47 at dev_complete, so the burn-down drain could not see the rest.
- 2026-11-27T07:46:05Z status=routed owner=3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=cr note=3.7's plan spawn receives these via its ledger slice and must address or decline each leg (Rule 17)
- 2026-12-03T12:31:38Z status=resolved-by:3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=lead note=one-config home core/tuning.ts carries the 2.1 hand-off numbers as labelled rows + shared clipAxis export (rayclip unification)

### DW-52: 2.2 by-ear read-claims (doorway ordering mix, approach swell, seated collapse tuned-in) have no executed browser/audio-runtime tier
- source: spec-2-2-the-proximity-ladder-and-the-seated-focus-mix-tuned-in.md frontmatter deferred: | severity: low | fix-risk: med | footprint: cross-cutting
- evidence: pure-law literal pins + fake-AudioContext rig + literal param targets are this story's falsifiable tier (2.1 posture; no browser-E2E harness until Epic 3); lead smoke walk plus Epic-3 harness are the executed tier
- 2026-11-27T14:11:48Z status=open owner=2-2-the-proximity-ladder-and-the-seated-focus-mix-tuned-in by=harvest note=same browser-harness tier as DW-15
- 2026-11-27T18:46:14Z status=dropped by=lead note=duplicate-of-DW-15; occurrence trailer lands on DW-15; browser/audio-runtime tier already carried there (Epic 3 3.2/3.15 closes it)

### DW-53: Recipe-less placed chains still wake, hold a NEAREST_N budget seat, and act as the ladder's nearest other - a never-sounding cabinet can budget-silence or ladder-duck real machines behind it
- source: spec-2-2-the-proximity-ladder-and-the-seated-focus-mix-tuned-in.md frontmatter deferred: | severity: low | fix-risk: low | footprint: in-epic
- evidence: one root cause behind BH-4 + EG-1/EG-2; real behavior, unreachable in shipped data (sole authored placement embeds its attract recipe); documented in core/audio/budget.ts header; law keys on placement until 3.7 rules the authored-data call
- 2026-11-27T14:12:01Z status=open owner=2-2-the-proximity-ladder-and-the-seated-focus-mix-tuned-in by=harvest note=authored-data call for 3.7
- 2026-11-27T18:46:14Z status=routed owner=3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=lead note=authored-data/law call: never-sounding recipe-less cabinet can budget-silence or ladder-duck real machines; address or decline together with DW-50/DW-51/DW-54 at 3.7
- 2026-12-03T12:31:38Z status=resolved-by:3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=lead note=hasRecipe filter; witness drop -> budget-qa 3/4 red, discriminating pair leg stays green by design

### DW-54: Seated (visitor-occupied) cabinets hold no budget priority: in a 4+ awake-chain room the farthest seated machine can fall out of the NEAREST_N selection while every other mix layer treats it as the focus center
- source: spec-2-2-the-proximity-ladder-and-the-seated-focus-mix-tuned-in | severity: med | fix-risk: med | footprint: in-epic
- evidence: uniform nearest-N is spec-prescribed and the seated chain's attract is gate-silent today, so no audible harm in shipped data; room growth plus play-mode audio over the focused chain is the authored-law call; mechanism-adjacent to DW-53
- 2026-11-27T18:33:55Z status=routed owner=3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=cr note=address or decline with DW-50/DW-51/DW-53; a focus-priority leg in computeBudget would be the shape if wanted
- 2026-12-03T12:31:38Z status=resolved-by:3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=lead note=seated-priority sort term; witness drop -> exactly the 2 order legs red

### DW-55: player.teleport debug seam nulls camera pitch -> black render (pitch stays null; keyboard keeps working; fresh reload renders fine)
- source: lead-smoke Story 2.2 (browser on :5173) | severity: low | fix-risk: low | footprint: in-epic
- evidence: chrome-devtools smoke: after player.teleport({x,z,yaw}), player.state.pitch===null persists (keyboard w moves z, bobPhase advances, audio chain records update, graph running) and viewport renders solid black with no console errors; page reload at same URL renders the room correctly - defect only reachable via the debug teleport seam; story diff 12d71cc..9779d19 is audio-only
- 2026-11-27T19:11:20Z status=routed owner=3-2-the-gate-goes-deterministic-l0-l1-scripts-contract-test-skil by=lead note=pre-existing debug-seam defect, not the 2.2 deliverable; 3.2 carries the browser/audio-runtime harness tier (DW-15 owner) - fix the pitch default or pin a teleport seam test there
- 2026-11-28T05:43:19Z occurrence=2-3-light-spill-and-atmospheric-depth-the-graphics-rung-works-al
- 2026-12-05T19:39:00Z status=resolved-by:3-2 by=burndown note=teleport seam hardened at core/player.ts:263-280: pose must carry finite x/z/yaw/pitch; bad seam values are REFUSED and the pose is left whole — no null pitch, no black render; DW-55 cited at the site

### DW-56: no executed visual/browser tier for by-sight claims (haze depth, spill bleed, gradient ordering) — pure-law pins, fake-rig settle pins, real-three anchor tier are the falsifiable tier this epic
- source: harvest Story 2.3 (spec frontmatter deferred) | severity: low | fix-risk: low | footprint: cross-epic
- evidence: no browser-E2E harness until Epic 3 (same posture as 2.1/2.2 deferred items); a law-value edit keeping every literal pin green changes what is seen — only the smoke walk sees it; pinned in core/room/atmosphere.test.ts, scene.test.ts, cabinets.test.ts real-three tier
- 2026-11-28T00:39:10Z status=open owner=2-3-light-spill-and-atmospheric-depth-the-graphics-rung-works-al by=harvest note=
- 2026-11-28T05:52:45Z status=routed owner=3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=adjudication note=residual: by-sight visual read of the 2.3 haze/bleed/gradient stays unexecuted; lead smoke reads arcadeDebug.atmosphere numbers only; 3.7 L2 whole-room audit owns the authored-numbers pass, executed browser harness lands Epic 3
- 2026-12-03T12:31:39Z status=resolved-by:3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=lead note=visual-order + screenshot-proxy legs executed at census-1; multi-cabinet residual tracked by DW-57/DW-100

### DW-57: atmosphere/spill tier authored against the shipped room (one placement B0 + authored pillar pair); multi-cabinet legs pinned only via synthetic injected placements at authored slot ids — behavior under final authored room contents is Story 3.7's call
- source: harvest Story 2.3 (spec frontmatter deferred) | severity: low | fix-risk: low | footprint: cross-epic
- evidence: atmosphere.test.ts fixtures + spillAnchors consumers; room growth is the ledger's job (AD-9/AD-10); mirrors 2.2's review-upheld injected-B0/B1 posture
- 2026-11-28T00:39:10Z status=open owner=2-3-light-spill-and-atmospheric-depth-the-graphics-rung-works-al by=harvest note=
- 2026-11-28T05:52:46Z status=routed owner=3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=adjudication note=residual: tier mounts from placement/volume records; behavior under final authored room contents (multi-cabinet, wider occluder sets) unpinned beyond synthetic legs; 3.7 authored-data pass owns room-growth call and reach retune (DW-58 distinctness rides)
- 2026-12-03T12:31:43Z owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2-and-the-ro by=lead note=census-2 authored-room legs ride the 3.9 placement bump; at census-1 the audit walks exactly what ships (3.7 spec_validated partly-declined limb)
- 2026-12-05T19:39:06Z owner=4-2-batch-registration-and-the-pinball-corner-the-roster-is-a-le by=burndown note=census jump to the full batch room is the first real multi-cabinet authored content; synthetic-injected legs end at that walk (epics.md bullet added)

### DW-58: Boot-tier light attribution needs CABINET_LIGHT_REACH and SPILL_REACH_M to stay distinct
- source: spec-2-3-light-spill-and-atmospheric-depth-the-graphics-rung-works-al.md | severity: low | fix-risk: low | footprint: in-story
- evidence: main-boot-qa.test.ts pairLights filters distance===CABINET_LIGHT_REACH, bleedLights slices the trailing 8 PointLights; a retune equalizing the reaches shifts attribution
- 2026-11-28T05:43:10Z status=routed owner=3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=cr note=QA harvest candidate: 3.7 re-tunes reaches together - keep distinct or rework the attribution idiom
- 2026-12-03T12:31:39Z status=resolved-by:3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=lead note=CABINET_LIGHT_REACH=4 vs SPILL_REACH_M=5 distinct by law + light-reach-attribution leg executed

### DW-59: no executed browser/AT tier for Settings-page rendered claims (panel overlay layout/scroll/stacking, focus ring as rendered, real matchMedia, real pointer-lock release, assistive-tech read) — structure/style-literal + boot tier is the falsifiable tier this story
- source: harvest Story 2.4 (spec frontmatter deferred) | severity: low | fix-risk: low | footprint: cross-epic
- evidence: same posture as 2.1/2.2/2.3 deferred items; browser-E2E harness lands Epic 3, M1 walk 2.6; pinned in core/settings-ui.test.ts style/aria pins + core/main-boot-qa.test.ts matchMedia/localStorage fakes; BH-2 panel-visibility fix rides this gap
- 2026-11-28T14:02:48Z status=open owner=2-4-the-settings-page-comfort-presets-on-at-first-visit by=harvest note=
- 2026-11-28T17:18:20Z status=routed owner=3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=adjudication note=restated: no executed browser/AT tier exists in Epic 2 by design; 3.7 lands the L2 browser-automation audit (screenshot proxy, framerate floor) — panel overlay layout/scroll/stacking + focus-ring-as-rendered + real matchMedia + real pointer-lock release ride that tier; assistive-tech read remains unclaimed anywhere in Epic 3 — recheck at the epic-2 burndown gate for the decision sheet if 3.7's ACs still do not name it
- 2026-12-03T12:31:40Z status=resolved-by:3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=lead note=settings-rendered, settings-mid-lock, site-contrast, issues-intercept, reduced-motion-boot legs executed; assistive-tech read limb stays the DW-67 human row

### DW-60: comfort numbers provisional per UX-DR20 [ASSUMPTION]: preset bob ladder (off 0.04/low half/full 0), sensitivity slider law (value/50 x MOUSE_SENSITIVITY), arrow-look rate, calm tempo cadence (1 tick per 2) — law shapes pinned, finals wait the L3 vestibular test
- source: harvest Story 2.4 (spec frontmatter deferred) | severity: low | fix-risk: low | footprint: cross-epic
- evidence: UX-DR20 'baselines provisional — tune at the L3 vestibular test'; defaults byte-preserve shipped behaviour at default sliders (master 100->gain 1.0, strength 100->exact FOCUS_DUCK, FOV 60); labelled constants in core/settings.ts consumed by player.ts/input/index.ts/main.ts
- 2026-11-28T14:02:49Z status=open owner=2-4-the-settings-page-comfort-presets-on-at-first-visit by=harvest note=
- 2026-11-28T17:18:21Z status=routed owner=3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=adjudication note=restated: law shapes pinned at named-constant tier (pins read the NAME, never a re-typed literal); preset bob ladder / sensitivity value-50 / arrow-look 6px-per-tick / calm tempo every-2 stay provisional until the L3 seat 3.7 documents per law (AD-8 L3) — 3.7's AC is exactly 'every deferred numeric threshold finally SET, in one config'
- 2026-12-03T12:31:43Z owner=burndown by=lead note=law shapes + measured sensitivity rows settled at tuning.ts (labelled measured@environment); vestibular finals sit as L3 seats in docs/l3-room-walk.md (DW-99)
- 2026-12-05T19:39:01Z status=decision-pending owner=burndown by=burndown note=decision_sheet:human_L3_pass — comfort-number finals wait the L3 vestibular seat walk (DW-99 seats); law shapes + measured sensitivity rows already landed at tuning.ts
- 2026-12-06T14:44:37Z status=dropped by=unattended note=action_item:epic-3-ds-item-1-sit-the-l3-human-seats-record-the-verdict

### DW-61: focus-mix strength has no executed boot-tier composition pin through shipped glue: row reaches manager/mix only via live getter in main.ts, pinned by injected-getter unit tier + MAIN.includes text pin
- source: harvest Story 2.4 (spec frontmatter deferred, review pass VG-1) | severity: medium | fix-risk: med | footprint: core
- evidence: VG-1 falsifier: deleting focusStrength option from shipped createAudioManager call leaves every executed test green; a committed non-default strength observed on a seated chain needs a boot-tier seat cycle beyond this story's boot scope; core/main.ts getter wiring + main-boot-qa live-getters test
- 2026-11-28T14:02:49Z status=open owner=2-4-the-settings-page-comfort-presets-on-at-first-visit by=harvest note=
- 2026-11-28T17:03:01Z by=cr note=cr accepts QA verdict: focus-mix hop unfalsifiable until a 2nd cabinet placement ships; reopen probe pins census==1
- 2026-11-28T17:18:21Z status=routed owner=3-6-the-sit-down-shell-two-standard-cabinets-equipped-per-manife by=adjudication note=restated (cr-accepted QA verdict 2026-11-28T17:03:01Z): boot-tier composition hop unfalsifiable while the placement census is 1 (one chain, seated focus self, gate-zeroed); QA reopen probe in core/audio/manager.test.ts asserts census==1 and goes RED the moment 3.6 places the second cabinet — the focusStrength-through-shipped-glue pin becomes falsifiable and MUST land in 3.6's verification (boot tier + committed non-default strength observed on the other side of the mix)
- 2026-12-02T21:18:52Z owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2-and-the-ro by=lead note=3-6_plan_declined_it_only_closable_at_census==2;census-1_probe_stays_armed_at_3-6 (REPO emission pin + cabinets.test census legs + manager.test.ts:800-842 probe green byte-unchanged);3-9 literalizes with Game #2 registration
- 2026-12-05T19:39:06Z owner=4-2-batch-registration-and-the-pinball-corner-the-roster-is-a-le by=burndown note=census==2 probe family armed at 3.6; batch registration reddens manager.test.ts:800-842 + REPO emission pins; focusStrength-through-shipped-glue pin MUST land in 4.2 verification (bullet added)

### DW-62: Story 2.4 boot-tier legs share main-boot-qa.test.ts boot narrative (boot-2 handle, boot2AtPump, absolute panelCount/matchMedia counters) instead of per-test hermetic legs — deterministic in declaration order only
- source: harvest Story 2.4 (spec frontmatter deferred, review pass VG-o1) | severity: low | fix-risk: low | footprint: core
- evidence: established 2.3 single-narrative idiom extended; solo run of a later boot test would read earlier narrative state; relative counters + self-captured handle re-tune the whole file's pins — QA-tier work; core/main-boot-qa.test.ts #settings-at-load + accommodations-never-fork legs
- 2026-11-28T14:02:49Z status=open owner=2-4-the-settings-page-comfort-presets-on-at-first-visit by=harvest note=
- 2026-11-28T17:03:10Z by=cr occurrence=2-4-the-settings-page-comfort-presets-on-at-first-visit
- 2026-11-28T17:18:22Z status=routed owner=burndown by=adjudication note=restated: main-boot-qa.test.ts legs share the boot-2 handle/boot2AtPump/absolute counters — deterministic in declaration order only; fresh-check reverse runs pass (evidence fresh-26..) but per-test hermetic legs are the honest shape; LOW, two occurrences (harvest + round-2 re-hit) — into the epic-2 burn-down charter or wontfix with the reverse-run probe at that gate
- 2026-11-29T01:37:43Z occurrence=2-5-the-site-page-and-honest-disclosures by=cr note=2.5 legs deepen the same coupling (file-global webgl2Mode/__threeShimThrow seams, page1 = bodyAppended[0], boot-2 pins by index); seams now restored in finally; fresh reverse runs green
- 2026-11-30T02:17:39Z status=resolved-by:2-8-epic-2-gap-fill-scanner-blind-spots-the-camera-flip-and-the by=lead note=core/main-boot-qa.test.ts_hermetic_legs_self-capturing_skip/entry_baseline_finally-restored_seams;CR_hash-stub_hygiene_fix;boot-qa_15/15+solo+subset_green_reversed_74/74

### DW-63: 2.5 browser-tier claims (AT announcement of the canvas entry label, the probe against a genuinely WebGL2-less browser, rendered contrast, actual navigation to the issues URL) have no executed browser tier — pinned at structure/style-values plus boot tier; the executed browser tier defers to the Epic-3 harness and the M1 walk (2.6)
- source: harvest Story 2.5 (spec frontmatter deferred) | severity: low | fix-risk: med | footprint: core
- evidence: core/site-page.ts copy/attribute pins in core/site-page.test.ts; setAttribute recorder in core/main-boot-three-shim.mjs + core/main-boot-qa.test.ts; same posture as the 2.1-2.4 frontmatter items — a structure pin stays green while real AT semantics differ
- 2026-11-28T22:38:40Z status=open owner=2-5-the-site-page-and-honest-disclosures by=harvest note=
- 2026-11-29T01:45:22Z status=routed owner=3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=adjudication note=restated: the 2.5 site-page claims (AT announcement of the canvas aria-label entry, probe against a genuinely WebGL2-less browser, rendered contrast, actual ISSUES_URL navigation) need an executed browser tier — covered by 3.7 L2 audits (same carrier as DW-59/60); the 2.6 M1 walk may observe them first
- 2026-12-03T12:31:40Z status=resolved-by:3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=lead note=executed legs ax-canvas-label, webgl-less, site-contrast, issues-intercept in the census; clone-mutation witnesses ride the CR-E7 burndown row

### DW-64: pre-boot underpowered detection is bounded to the WebGL2 support floor — probe3d proves 3D support, not speed; slowness on capable-but-weak hardware stays covered only by the post-canvas entry.ts timeout laws (the coverage split is labelled inference, not a measurement)
- source: harvest Story 2.5 (spec frontmatter deferred) | severity: low | fix-risk: low | footprint: core
- evidence: core/site-page.ts probe3d(); core/entry.ts L119-121 and L135-139 (read-only); no pre-canvas performance signal exists that does not itself construct a GL context and render
- 2026-11-28T22:38:41Z status=open owner=2-5-the-site-page-and-honest-disclosures by=harvest note=
- 2026-11-29T01:45:22Z status=wontfix-accepted by=adjudication note=reopen_if=a WebGL2-capable but weak machine reports an unacceptable pre-canvas wait that entry.ts post-canvas timeout laws do not catch

### DW-65: focus and AT announcement landing after page dismissal is unpinned at every executed tier — the entry button is removed from inside the focused subtree and the revealed canvas carries role=img+aria-label but no tabindex, so real AT focus drops to body; maybe-false at shipped tiers (neither the fake-doc nor the boot stub models focus)
- source: harvest Story 2.5 (spec frontmatter deferred, review pass) | severity: medium | fix-risk: med | footprint: core
- evidence: settles at the Epic-3 browser harness / M1 walk: Tab to the entry control, press Enter, observe where focus and the announcement go; core/site-page.ts close() and the dismissal legs in core/site-page.test.ts + core/main-boot-qa.test.ts
- 2026-11-28T22:38:41Z status=open owner=2-5-the-site-page-and-honest-disclosures by=harvest note=
- 2026-11-29T01:45:23Z status=routed owner=3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=adjudication note=restated: focus landing and AT announcement after page dismissal unpinned at every executed tier (entry button removed inside the focused subtree; revealed canvas role=img+aria-label, no tabindex) — settles at the 3.7 browser tier: Tab to entry control, Enter, observe focus/announcement; M1 walk may surface it earlier
- 2026-12-03T12:31:40Z status=resolved-by:3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=lead note=canvas tabindex -1 + focus-on-reveal + boot-qa recorder/glue pins; witness drop -> 2/38 red

### DW-66: source-scanning legs strip comments naively (cut at any // including inside string literals) so a banned primitive or claim token planted after // inside a literal stays invisible to the vocabulary census and banned-token scans — pre-existing 2.4 convention extended by the 2.5 leg, today truncating only the ISSUES_URL literal harmlessly
- source: harvest Story 2.5 (spec frontmatter deferred, review pass) | severity: low | fix-risk: low | footprint: core
- evidence: core/no-ui-dom.test.ts strip(); core/site-page.test.ts AC4/AC5 replace chain (same idiom as the 2.4 settings-ui leg); settles when the strip becomes string-aware or a planted token is shown slipping past a pin
- 2026-11-28T22:38:41Z status=open owner=2-5-the-site-page-and-honest-disclosures by=harvest note=
- 2026-11-29T01:45:23Z status=routed owner=burndown by=adjudication note=restated: source-scanning legs strip comments naively (cut at any // incl. inside literals) so a token planted after // in a literal evades vocabulary census + banned-token scans; idiom now shared by 2.4 settings-ui and 2.5 site-page legs plus no-ui-dom strip() — make stripping string-aware or pin a planted-token slip
- 2026-11-30T02:17:39Z status=resolved-by:2-8-epic-2-gap-fill-scanner-blind-spots-the-camera-flip-and-the by=lead note=stripComments_blanks_only_scanner-reported_comment_trivia;no-ui-dom.test.ts+site-page.test.ts_consume_shared_strip;planted-token_legs_pin_closes_invisibility;CR_DW-66_scope_reword

### DW-67: busy-cabinet occupancy and the wait queue are invisible to the Visitor — E at a busy cabinet opens the coin door, a further E silently joins the scheduler queue, another E silently un-queues (toggleWait is a toggle), handover only at a canonical break with presence held, and no occupied/queued affordance exists anywhere; the owner could not sit down at Moon Patrol
- source: owner-walk-2026-11-28 | severity: medium | fix-risk: med | footprint: core
- evidence: core/seat.ts handleInteract E-law ladder + coin-door first press; core/patrons/scheduler.ts toggleWait (queue toggle) and break arbitration with the presence law; core/patrons/presenter.ts has no queue concept at all; owner verbatim: E does not allow me to play Moon Patrol because a player is already parked there that never leaves
- 2026-11-28T22:38:41Z status=open owner=burndown by=owner note=candidates for the owners bmad-correct-course pass: sticky claim instead of toggle, diegetic occupancy/queue affordance plus queue confirmation (sound/aria), bounded-Patron give-up law
- 2026-11-29T03:50:05Z status=open owner=2-6-a-busy-machine-shows-it-is-busy-and-so-does-waiting by=correct_course note=replan-a1761af:carrier-story-2-6;browser-tier-leg-routed-to-3-7-bullet
- 2026-11-29T12:10:35Z status=resolved-by:2-6-a-busy-machine-shows-it-is-busy-and-so-does-waiting by=adjudication note=delivered+verified at build 989509b: occupancy-aware E ladder (seat.ts BusyGate.playingFor), sticky claimWait + dwell release + chair promotion (scheduler.ts), NEXT announce gate + waitCue gain envelope (main.ts/manager.ts/surfaces.ts); lead 4 AD mutations + QA walk-out leg + CR 5 mutation cycles all red-then-reverted; CR verdict clean 2026-11-29

### DW-68: the NEXT screen panel reads as an immersion-breaking non-diegetic label — owner: real arcade cabinets have no such panel; today it is an always-painted reserved zone announcing nothing; content-gate the paint (the score row already follows that law) and express announcements diegetically when Epic-3 queue/score content lands
- source: owner-walk-2026-11-28 (round-2 strengthening of the round-1 mystery-label question) | severity: medium | fix-risk: med | footprint: core
- evidence: core/room/cabinets.ts screenZones.next authored data + drawScreen/compositeScreen paint in core/room/surfaces.ts; the always-painted law is pinned at core/room/cabinets.test.ts:91/458-492 core/patrons/scheduler.test.ts:596-601 core/main-glue.test.ts:186/191 — those are the rework face; score zone content-only pin at cabinets.test.ts:92; owner verbatim: it takes away from the immersion experience because there is no such panel on real arcade machines
- 2026-11-28T22:38:41Z status=open owner=burndown by=owner note=owner will run bmad-correct-course to plan; UX-DR6/DESIGN typography laws are the planning-artifact surface
- 2026-11-29T03:50:06Z status=open owner=2-6-a-busy-machine-shows-it-is-busy-and-so-does-waiting by=correct_course note=replan-a1761af:carrier-story-2-6;diegetic-announcement-continuation-routed-to-3-9-bullet
- 2026-11-29T12:10:52Z status=resolved-by:2-6-a-busy-machine-shows-it-is-busy-and-so-does-waiting by=adjudication note=content-gate shipped: announce-gated compose at both main.ts paint paths + glyph skip in surfaces.ts (mutation reds: announce-gate-removed main-glue:679 and both compose gates re-falsified at CR); the announcement-content half rides Story 3.9's planned queue/score content and the AT leg 3.7's DW-67 browser-tier bullet

### DW-69: forever-loop cue confirms at arbitrary loop phase: 0.75s gain window over the 0.9s one-pair buffer can clip or delay the blip pair by up to ~0.7s for late claims; settles with Story 3.7's authored audio cue (numbers already provisional there)
- source: story 2.6 implement deferred-harvest | severity: medium | fix-risk: med | footprint: small
- evidence: core/audio/manager.ts WAIT_CLAIM_CUE / WAIT_CUE_WINDOW_TICKS; spec-2-6 frontmatter deferred entry
- 2026-11-29T08:33:01Z status=open owner=2-6-a-busy-machine-shows-it-is-busy-and-so-does-waiting by=harvest note=cue phase-alignment quality; at most one pair per claim is now comment/test law
- 2026-11-29T12:10:53Z status=routed owner=3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=adjudication note=cue-timing numbers settle in 3.7 one-config pass; DW-69 bullet written into the 3.7 epics.md block
- 2026-12-03T12:31:41Z status=resolved-by:3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=lead note=cue phase reset; witness stop/rebuild drop -> manager pin red

### DW-70: Room-exit release-law over-claim survives in epics.md and its epic-2-context cache after the dev_complete amendment
- source: spec-2-6-a-busy-machine-shows-it-is-busy-and-so-does-waiting | severity: medium | fix-risk: low | footprint: in-epic
- evidence: epics.md:517 and epic-2-context.md:28 say a held wait-claim releases on room-exit/fault voids; no room-exit void has ever existed - shipped release set is handover, 1.7 fault void, stand law, out-of-reach dwell (scheduler.ts comments + QA walk-out leg pin exactly that)
- 2026-11-29T12:03:33Z status=routed owner=burndown by=cr note=lead amends epics.md through the planning flow, then regenerates _bmad-output/implementation-artifacts/epic-2-context.md (compile-epic-context) before 2.7 plans; the 2.6 spec AC line and I/O row are already patched to the true law this review pass (lead-dispatched correction), code and tests verified agreeing - only the planning-artifact residue remains; owner=burndown because planning artifacts are lead-owned (AGENTS.md); by=cr
- 2026-11-29T13:19:54Z status=resolved-by:2-6-a-busy-machine-shows-it-is-busy-and-so-does-waiting by=cr note=epics.md DW-67 bullet amended to the true release set (handover / 1.7 fault void / stand law / out-of-reach dwell) + epic-2-context recompiled (attempt 8) pre-2.7; per cr adjudication note of 2026-11-29

### DW-71: manager.test.ts cueRig stubs instance with 2 of the 9 GameInstance members - invisible to typecheck and divergent from the sibling createGameInstance rigs
- source: spec-2-6-a-busy-machine-shows-it-is-busy-and-so-does-waiting | severity: low | fix-risk: med | footprint: in-story
- evidence: manager.test.ts:1020 instance: { autoplay() {}, attract() {} }; tsconfig.json excludes core/**/*.test.ts so npm run typecheck never sees the shortfall; scheduler.test.ts rigs (:67/:709/:743) use the full createGameInstance
- 2026-11-29T12:03:49Z status=wontfix-accepted owner=2-6-a-busy-machine-shows-it-is-busy-and-so-does-waiting by=cr note=reopen_if=a manager-tier leg exercises a scheduler law that reads a GameInstance member beyond autoplay/attract - the rig TypeErrors at runtime (typecheck cannot catch it; tests are tsconfig-excluded). Rig pre-dates 2.6; the 2.6 cue legs rode it. Closed at emission: not a two-way door at review time (rig rewrite reaches the 9-leg census counters); by=cr

### DW-72: untracked pre-replan sprint-status.yaml sits in planning-artifacts with wrong 2-6 key (the M1 walk story) and epic-1 all backlog
- source: spec-2-6-a-busy-machine-shows-it-is-busy-and-so-does-waiting | severity: low | fix-risk: low | footprint: out-of-footprint
- evidence: _bmad-output/planning-artifacts/sprint-status.yaml generated 11-22-2026 20:30 pre-replan: key 2-6-the-m1-walk-sm-1-in-both-variants-honestly-measured; a Tier-3 scan or key discovery pointed at planning-artifacts resolves 2.6 to the wrong story
- 2026-11-29T12:03:49Z status=decision-pending owner=burndown by=cr note=human=delete or relocate the stray tracker (canonical tracker is _bmad-output/implementation-artifacts/sprint-status.yaml, synced by this pass); the lead ordered the code-review stage never to touch the file; by=cr
- 2026-11-30T05:35:43Z status=dropped by=merge_gate note=stray planning-artifacts/sprint-status.yaml deleted at the gate; no provenance

### DW-73: ci/scan-support.mjs shared token walk tolerates desync: a regex-literal brace inside a ${} substitution (and unbalanced templates generally) silently drops every token after the desync point, and both consumers discard the non-zero final frame depth, so a desynced scan passes green
- source: implement stage review layers (story 2.8) | severity: med | fix-risk: med | footprint: small
- evidence: measured: with ${ /x{2/.test(s) } then an import, moduleSpecifiers returns [] and forEachToken ends at frame depth 1; probe of the baseline depcheck inline walk vs the new shared walk on identical fixtures returned identical blindness (pre-existing, refactor moved it); no repo source triggers it; valid-TS files balance, typecheck guards upstream
- 2026-11-29T22:03:07Z status=routed owner=burndown by=harvest note=blind-hunter 2 med + edge-case 1 low grouped into one entry; ci/scan-support.mjs:39-65 frame-stack law
- 2026-11-30T02:03:06Z occurrence=2-8-epic-2-gap-fill-scanner-blind-spots-the-camera-flip-and-the
- 2026-11-30T02:03:07Z status=routed owner=burndown by=cr note=top-level regex literals also mislex (false-red citations, strip misalignment); lint-bans shows the fix
- 2026-11-30T05:12:56Z owner=3-2-the-gate-goes-deterministic-l0-l1-scripts-contract-test-skil by=burndown note=ci-gate tier owns scan-support hardening; desync must be loud once 3.2 makes the gate deterministic
- 2026-12-05T19:39:00Z status=resolved-by:3-2 by=burndown note=ci/scan-support.mjs walk made loud: ScannerDesyncError exported (:60-63), final frame depth declared LOAD-BEARING (:44) and desync throws citing the open-frame position; consumers ride the throw instead of discarding depth

### DW-74: Test files sit outside the typecheck program (tsconfig excludes core/**/*.test.ts, include omits ci/): type annotations in test code are verified by no gate
- source: spec-2-8-epic-2-gap-fill-scanner-blind-spots-the-camera-flip-and-the.md | severity: low | fix-risk: med | footprint: out-of-footprint
- evidence: tsconfig.json include lists core/generated/vite only, exclude drops all *.test.ts; pre-diff code read ctorFov off a declared Array<{fov:number}> - a type error the gate could never catch
- 2026-11-30T02:03:20Z status=wontfix-accepted owner=2-8-epic-2-gap-fill-scanner-blind-spots-the-camera-flip-and-the by=cr note=reopen_if=a type error in a *.test.ts breaks node type-stripping, or a cited test type is relied on as a pin and mismatches

### DW-75: Mouse-look sensitivity too high for flicks: whipping the mouse spins multiple turns and lands on the ceiling (pitch clamp holds; DW-24 stays fixed; the feel disorients)
- source: owner walk-through 2026-11-29 | severity: med | fix-risk: low | footprint: core/input
- evidence: owner verbatim: 'The mouse still is super sensitive, whip the mouse and you are facing the ceiling in circles.' Investigate lower default, smoothing, and a sensitivity setting on the settings surface.
- 2026-11-30T05:05:04Z status=routed owner=burndown by=lead note=sits alongside DW-73 in the burndown slice
- 2026-11-30T05:12:57Z status=decision-pending owner=burndown by=burndown note=to_x0:lower mouse-look default and/or smoothing and/or a sensitivity setting - owner walk request; no Epic 3 story owns room input feel, X.0 must own-or-close
- 2026-11-30T13:39:04Z status=routed owner=3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=x0 note=decided_at_x0(decide):sensitivity_finals_already_have_a_home_3.7_one_config_threshold_pass(DW-60_names_provisional_sensitivity_there);land_lower_default+smoothing+sensitivity_setting_with_that_config_per_owner_walk_evidence
- 2026-12-03T12:31:41Z status=resolved-by:3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=lead note=measured MOUSE_SENSITIVITY final + flick-budget audit leg + player pin; revert-to-0.0025 witness red

### DW-76: Queue join has no visible confirmation: nothing tells the waiting player they are in the queue (no queued subtext over the cabinet or similar)
- source: owner walk-through 2026-11-29 | severity: med | fix-risk: low | footprint: core/patrons+presentation
- evidence: owner verbatim: 'There needs to be some way of seeing you are in the queue, maybe a queued subtext above the game, or something. Some type of confirmation.' The shipped 2.6 announce law covers busy/NEXT panels, not the personal queued state.
- 2026-11-30T05:05:04Z status=routed owner=burndown by=lead note=affordance gap on the 2.6 queue ritual
- 2026-11-30T05:12:56Z owner=3-6-the-sit-down-shell-two-standard-cabinets-equipped-per-manife by=burndown note=owner walk 2026-11-29 asked for queued confirmation; the shell story owns at-cabinet affordance presentation
- 2026-12-02T21:19:52Z status=resolved-by:3-6-the-sit-down-shell-two-standard-cabinets-equipped-per-manife by=lead note=queued-slate_law_landed: SCREEN_QUEUED_TEXT on live faces with non-empty queue, per-volume queuedByFlags (AD-23), announce/byte-unchanged fallback posture; boot-qa slate legs + CR fix closed the draw-fault leak (E1 faceFaulted gate) with the spec-named never-slate matrix leg

### DW-77: Playing view is wrong: sitting pulls the camera away so the screen is tiny; it should zoom IN until the cabinet screen dominates the view during play, then zoom back out when the game ends
- source: owner walk-through 2026-11-29 | severity: med | fix-risk: med | footprint: core/presentation+games
- evidence: owner verbatim: 'the experience should be that you zoom in to the point where the screen is most of what you see and then when the game ends, you zoom back out.' Current sit/present camera keeps the cabinet small.
- 2026-11-30T05:05:05Z status=routed owner=burndown by=lead note=product direction stated by owner; likely X.0-story material at an epic gate
- 2026-11-30T05:12:57Z owner=3-6-the-sit-down-shell-two-standard-cabinets-equipped-per-manife by=burndown note=owner-stated play camera law: zoom in until screen dominates, zoom out on game end; lands with the sit-down shell
- 2026-12-02T21:19:52Z status=resolved-by:3-6-the-sit-down-shell-two-standard-cabinets-equipped-per-manife by=lead note=zoom-IN law landed: PLAY_ZOOM_RAMP_TICKS=120 tick-state closeStandoff 0.15/eye 1.20 at sit-down shell; dominance floor pinned; ramp-OUT boot leg by scheduler canonical gameEnded flip (bound 14500, hermeticity defect patched); seat tier pins ramp in/out + Enter re-ramp

### DW-78: Game controls unclear once seated: nothing tells the player how to play the game itself (room sign covers WASD/mouse/E only); discoverability of per-game controls is the gap
- source: owner walk-through 2026-11-29 | severity: med | fix-risk: low | footprint: games+presentation
- evidence: owner verbatim: 'Another problem, it's not real clear what the game controls are.'
- 2026-11-30T05:06:30Z status=routed owner=3-5-instruction-cards-from-the-manifest-and-the-character-lint by=lead note=lands on the story already chartered for exactly this (3.5 instruction cards); keep it as a cited requirement on that story's intake
- 2026-12-02T08:43:28Z status=resolved-by:3-5-instruction-cards-from-the-manifest-and-the-character-lint by=lead note=CONTROLS block on every instruction card derived from the single SEAT_KEYS table the kernel routes from (core/input/seat-keys.ts); unbound-slot refusal witnessed in gen-cards.test; per-game controls land end-to-end in the clone chain (tools/card-e2e-qa.test.ts leg 1 plants second winner with distinct CONTROLS)

### DW-79: AGENTS.md Running-and-verifying loop-command row lacks the new ci/manifest-lint.mjs gate
- source: _bmad-output/implementation-artifacts/spec-3-1-the-game-build-contract-finalized-harness-manifest-schema-l0.md (deferred:) | severity: low | fix-risk: low | footprint: agent-instructions
- evidence: Story 3.1 added ci/manifest-lint.mjs (package.json script manifest-lint) to the local suite; AGENTS.md loop-command row predates it. Agent instruction files are an explicit owner_only policy category - the lead must not edit; the one-line addition is an owner action.
- 2026-11-30T18:24:22Z status=routed owner=burndown by=harvest note=human:owner_only(AGENTS.md);add node ci/manifest-lint.mjs to the loop-command row at the decision sheet
- 2026-12-01T05:28:06Z occurrence=3-2-the-gate-goes-deterministic-l0-l1-scripts-contract-test-skil
- 2026-12-01T05:28:37Z note=CR-2 occurrence: this story lands .github/workflows/ci.yml, making the AGENTS.md line 'Still no CI workflow (lands Epic 3, stories 3.2/3.15)' false; loop row also omits l1-gate/sealed-check/touched-games + the registry-drift pair
- 2026-12-01T10:03:43Z occurrence=3-3-the-ledger-and-registration-a-game-joins-by-manifest-alone note=build-chain now also runs ledger-validate; AGENTS.md loop-command row ages again
- 2026-12-01T16:09:39Z occurrence=3-3-the-ledger-and-registration-a-game-joins-by-manifest-alone by=cr note=AGENTS.md still claims no CI workflow (ci.yml landed at 3.2); loop row lacks ledger-validate
- 2026-12-01T20:59:21Z occurrence=loop list now also misses gen-placements drift verb + layout-lint leg (3.4 build chain grew); note=human stands
- 2026-12-02T08:43:26Z occurrence=3-5-instruction-cards-from-the-manifest-and-the-character-lint by=cr note=loop-command row now also misses npm run cards + gen-cards drift verb + character-lint leg (build chain grew again at 3.5)
- 2026-12-05T19:39:01Z status=decision-pending owner=burndown by=burndown note=decision_sheet:human_action — AGENTS.md loop-command row is owner_only (agent-instruction file); owner adds the missing gate legs or re-decides; U-19 carries the ask
- 2026-12-06T14:44:40Z status=decision-pending owner=burndown by=unattended note=inbox=
- 2026-12-06T14:45:02Z status=decision-pending owner=burndown by=unattended note=inbox=U-19
- 2026-12-06T21:50:22Z status=resolved-by:owner-instruction-2026-12-06 by=attended note=owner ordered the edit in the attended session; the loop-command row was rewritten to the full true gate list (manifest-lint, character-lint, layout-lint, ledger-validate, sealed-check, the registry+placements+cards drift trio, l1-gate/touched-games, the real build chain) and the false no-CI-workflow clause replaced by the three workflows that landed at 3.2; every named command verified present and manifest-lint run green

### DW-80: Real-sim conformance leg costs ~34s suite wall time (two full 5.8k-tick autoplay twins + attract runs)
- source: _bmad-output/implementation-artifacts/spec-3-1-the-game-build-contract-finalized-harness-manifest-schema-l0.md (deferred:) | severity: low | fix-risk: med | footprint: ci-gate-design
- evidence: Measured during Story 3.1 verification: loop suite 36.9s dominated by the real-Moon-Patrol conformance leg. Defect-free - it is the mandated headless end-state proof - but at 3.2 scale (every registered game through the runner in the L1 gate and in CI) the cost multiplies; cap tuning and fixture-vs-real tiering belong to 3.2 gate design.
- 2026-11-30T18:24:31Z status=routed owner=3-2-the-gate-goes-deterministic-l0-l1-scripts-contract-test-skil by=harvest note=3.2_gate_design:tier_or_cap_the_real-sim_leg_before_ci_scale-up
- 2026-12-05T19:39:07Z owner=4-2-batch-registration-and-the-pinball-corner-the-roster-is-a-le by=burndown note=L1/CI cost multiplies when ~15 tables run the real-sim conformance leg; tier fixture-vs-real or cap the leg in the batch gate design (ledger-only; routed_story_max bullet excess)

### DW-81: Story 3.1 review notes cr-9/cr-10: epics.md AC-body 3-slot wording delta and E4-rejection misquote in the spec triage log - only fix is editing frozen spec/AC text
- source: _bmad-output/implementation-artifacts/spec-3-1-the-game-build-contract-finalized-harness-manifest-schema-l0.md (### Review Findings) | severity: low | fix-risk: low | footprint: spec-text
- evidence: Code-review pass (cr-1) closed these two lows at emission as rejected: the sole fix is an edit to the spec's own frozen text / AC wording; with milestones empty AC-wording moves are owner_only - route to decision sheet for the owner Rule-5 path.
- 2026-11-30T20:48:31Z status=routed owner=burndown by=cr note=human:owner_only(AC-wording);decision_sheet:reconcile_ac_3-slot_wording_and_E4_misquote
- 2026-12-05T19:39:02Z status=decision-pending owner=burndown by=burndown note=decision_sheet:human_action — sole fix edits frozen spec/AC text (Rule-5 owner path): epics.md 3.1 AC-body 3-slot wording delta + E4-rejection misquote in the spec triage log
- 2026-12-06T14:44:38Z status=decision-pending owner=burndown by=unattended note=inbox=
- 2026-12-06T14:45:00Z status=decision-pending owner=burndown by=unattended note=inbox=U-22
- 2026-12-06T21:36:41Z status=routed owner=burndown by=attended note=owner ruling via U-22: both corrections go through bmad-correct-course in one pass; never a hand edit to epics.md or the triage log

### DW-82: contract-test skill relay has no executed host - AC6 pinned by text assertions only until 3.3 Registration invokes the skill
- source: spec-3-2-the-gate-goes-deterministic-l0-l1-scripts-contract-test-skil | severity: med | fix-risk: med | footprint: in-story
- evidence: tightened Rules-section pins redden on softening the relay law (M5), but no tier in this story EXECUTES the skill; AC6 names 3.3's Registration as the first ledger-checking consumer and CI as this story's consumer
- 2026-12-01T05:28:37Z status=by-design owner=3-2-the-gate-goes-deterministic-l0-l1-scripts-contract-test-skil by=cr note=by-design: spec-sanctioned text-pin tier; the pin-anchoring half of the finding was patched in-review (CR-9); first executed host is 3.3 Registration's red-gate refusal

### DW-83: registration ladder circular for second game: l1-gate needs a generated-registry entry the ledger-only generator emits only after append; bootstrap rode a pre-committed entry under the byte-unchanged law — settle the second-game admission path (bootstrap leg or pre-registration L1 tier) when proof-game admission lands
- source: spec-3-3-the-ledger-and-registration-a-game-joins-by-manifest-alone.md | severity: med | fix-risk: med | footprint: in-epic
- evidence: tools/ledger-append.mjs ladder calls ci/l1-gate.mjs which reads generated/game-registry.ts; no ledger row => no entry => l1 red; moon-patrol bootstrapped pre-committed (3.3 Auto Run Result + triage log)
- 2026-12-01T13:32:30Z status=routed owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2-and-the-ro by=harvest note=second game never passed the real ladder end-to-end; 3.10 second consumer; followup_review_recommended=true on 3.3 points here
- 2026-12-01T16:09:38Z occurrence=3-3-the-ledger-and-registration-a-game-joins-by-manifest-alone by=cr note=CR facets: DW-80 L1-budget pre-flight step unreachable pre-registration; post-append registry regen step unowned
- 2026-12-05T19:39:07Z owner=4-2-batch-registration-and-the-pinball-corner-the-roster-is-a-le by=burndown note=batch admission IS second-game admission — settle the bootstrap leg or pre-registration L1 tier at batch registration (bullet added)
- 2026-12-06T18:14:46Z owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2-and-the-ro by=attended note=re-routed-from-4-2: the U-18 Galaga pick makes Story 3.9 the first second-game registration, so the ladder admission path (l1-gate needs a generated-registry entry that the ledger-only generator emits only after append) settles there; 4-2 inherits the settled path at its batch
- 2026-12-07T00:37:14Z owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2 by=correct-course-2026-12-06 note=tracker key changed: the owner-approved split (sprint-change-proposal-2026-12-06.md) narrowed Story 3.9 title, so the derived key lost the -and-the-ro suffix and the old owner string became an unknown owner (ledger load owner_unknown 0 to 1). Same story, same key stem - re-owned so the 3.9 slice carries it. Disposition unchanged: routed, admission-path work lands inside 3.9.
- 2026-12-07T16:25:34Z status=resolved-by:3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2 by=adjudication note=DELIVERED: the --candidate <gameId> tier is live in all three generators (gen-registry/gen-placements/gen-cards) over the shared tools/candidate-row.mjs, and the ladder runs those generator legs BEFORE the append (tools/ledger-append.mjs) with DW-93 snapshot-and-restore of generated/. Evidence: real galaga row seq 3 rev 1 in arcade-ledger.json, ledger-validate 3-row GREEN, ledger-append.test.ts leg-ordering pin, admission-census-qa AC2 (refurbish posture at real committed history), and the lead's AD witness - dropping the row in candidate-row.mjs reddens all four suites. The bootstrap-pre-committed-entry path is gone.

### DW-84: layout.ts envelope()/aisleClearance() assume axis-aligned SlotFacing (Math.abs(facing.x)===1 else z); a non-axis facing silently evaluates the wrong corridor — guard or literal-union the facing when Epic 4 grows the Pinball Slot config
- source: 3-4 spec frontmatter deferred | severity: low | fix-risk: low | footprint: in-epic-next-epic
- evidence: spec-3-4 deferred item 2; core/room/layout.ts envelope()/aisleClearance()
- 2026-12-01T20:59:20Z status=routed owner=burndown by=harvest note=epic-4 story key not yet chartered; route at Epic 4 planning
- 2026-12-05T19:39:07Z owner=4-2-batch-registration-and-the-pinball-corner-the-roster-is-a-le by=burndown note=Pinball Slot config grows at the corner; guard or literal-union the axis-aligned facing assumption in layout.ts envelope()/aisleClearance() when it does (ledger-only; bullet excess)

### DW-85: Non-pinball non-stand-up cabinetType (sit-down) fill-walls with cyan stand-up treatment — placement reads only the pinball branch; 3.6 must pin sit-down treatment or add an explicit branch
- source: 3-4 spec frontmatter deferred | severity: med | fix-risk: low | footprint: in-epic
- evidence: spec-3-4 deferred item 3; core/room/layout.ts fill branch
- 2026-12-01T20:59:20Z status=routed owner=3-6-the-sit-down-shell-two-standard-cabinets-equipped-per-manife by=harvest note=3.6 shell selection pins per-cabinetType treatment
- 2026-12-02T21:19:53Z status=resolved-by:3-6-the-sit-down-shell-two-standard-cabinets-equipped-per-manife by=lead note=sit-down treatment branch pinned: layout.ts sit-down -> GLOW_SITDOWN (0x6fe0c2) + TOKEN_NAMES entry; layout.test mutation witness (sit-down->cyan reddens); stand-up/pinball branches byte-unchanged

### DW-86: refurbished row for an id not standing falls through to fill scan (claims fresh slot); validateLedger does not tie op history — 3.8 owns refuse-vs-replace semantics and pins it
- source: 3-4 spec frontmatter deferred | severity: med | fix-risk: med | footprint: in-epic
- evidence: spec-3-4 deferred item 4; layoutRoom replay + tools/ledger-validate.mjs op checks
- 2026-12-01T20:59:20Z status=routed owner=3-8-lifecycle-refurbish-and-remove-never-move by=harvest note=3.8 append-flow story lands the op-history tie
- 2026-12-03T22:33:32Z status=resolved-by:3-8-lifecycle-refurbish-and-remove-never-move by=lead note=tie in validateLedger (standing replay, error cites seq+gameId); append refuses not-standing ops BEFORE the ladder (bytes unchanged, no ladder output); layout-lint candidate tie; CR-E1 closed the fail-open half (standalone --op refurbished with no ledger went PLACES-green; bootstrap tie guard + red-first leg 16/17->17/17)

### DW-87: aisle-lint refusal never walked end-to-end through ci/layout-lint.mjs exit surface — tool lacks a slot-config override seam to feed red-aisle history; function tier pins reason/detail, room-full/pinball-full walked at tool
- source: 3-4 spec frontmatter deferred | severity: low | fix-risk: low | footprint: in-epic
- evidence: spec-3-4 deferred item 5; ci/layout-lint.mjs --root has no config-override seam
- 2026-12-01T20:59:20Z status=routed owner=burndown by=harvest note=cheap seam at the tool; closable in-epic at burndown
- 2026-12-05T19:39:04Z owner=3-16-epic-3-burn-down by=burndown note=chartered_Epic-3-burn-down_3.16;slot-config override seam at ci/layout-lint.mjs + red-aisle refusal walked at exit 1 (room-full/pinball-full legs stand; aisle-lint is the missing term)
- 2026-12-06T12:29:27Z status=resolved-by:3-16-epic-3-burn-down by=cr note=CR CODE 085a96b certified at cr-2 pass (cr-1 pass adopted, stall d4821fe); witnesses W1-W10 + ruling-14 ssh-plant cited in spec Verification CR addendum; census 1071/1071

### DW-88: layoutRoom missing-Manifest-view refusal is reason-coded room-full (headline misstates cause)
- source: spec-3-4-the-layout-system-placement-is-a-pure-build-time-function | severity: low | fix-risk: low | footprint: in-story
- evidence: unreachable through every tool: validateLedger + collectManifestViews gate before layoutRoom; a 4th reason token would fork the spec's fixed 3-term refusal vocabulary
- 2026-12-01T23:24:21Z status=wontfix-theoretical owner=3-4-the-layout-system-placement-is-a-pure-build-time-function by=cr note=reopen_if: a caller reaches layoutRoom without gating manifest views first

### DW-89: aisle-lint refusal detail names free-slot count but never the nearest blocking solid
- source: spec-3-4-the-layout-system-placement-is-a-pure-build-time-function | severity: low | fix-risk: low | footprint: in-story
- evidence: refusal is correct; only citation actionability lags; blocker ids exist in aisle machinery
- 2026-12-01T23:24:21Z status=wontfix-theoretical owner=3-4-the-layout-system-placement-is-a-pure-build-time-function by=cr note=reopen_if: DW-87 tool-side aisle-exit seam lands — pin blocker-naming with it

### DW-90: Per-game seat-key table keeps a Core home (SEAT_KEYS moved main.ts -> core/input/seat-keys.ts): adding Game #2 still edits a Core data row — FR-8 zero-Core-registration tension inherited, not introduced; 3.9 must decide the binding home (game data asset or Manifest extension) before SM-2 can claim zero-Core registration honestly
- source: 3-5 spec frontmatter deferred | severity: med | fix-risk: med | footprint: in-epic
- evidence: spec-3-5 deferred item 1; core/input/seat-keys.ts; cross-pin core/seat-controls.test.ts:260-268 survives the move
- 2026-12-02T05:07:42Z status=routed owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2-and-the-ro by=harvest note=binding-home decision gates SM-2 claim; card CONTROLS derivation + kernel routing share this one table until 3.9 moves it
- 2026-12-05T19:39:08Z owner=4-1-vendor-the-table-set-and-wrap-it-the-contract-wraps-foreign by=burndown note=seat-keys binding-home decision (game-data asset vs Manifest extension) at the wrap — 15 tables make the Core-data-row edit a FR-8 problem at scale (bullet added)

### DW-91: character-lint wrap model CARD_EM_WIDTH 0.55 is (inference): no webfont ships and no browser measurement exists in this pipeline; constant chosen above fallback-stack average advance (Archivo Narrow ~0.45-0.50em, Arial ~0.50em) so the fit law dominates what the sealed bundle draws — the real-font witness is the L2 browser tier (3.7)
- source: 3-5 spec frontmatter deferred | severity: low | fix-risk: low | footprint: in-epic
- evidence: spec-3-5 deferred item 2; core/room/cards.ts CARD_EM_WIDTH; label stays in module header
- 2026-12-02T05:07:42Z status=routed owner=3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=harvest note=reopen_if: 3.7 L2 audit exercises real-font text metrics; lead CLI smoke cannot witness glyph advance
- 2026-12-03T12:31:42Z status=resolved-by:3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=lead note=card-font leg = real-font executed witness at census-1; census>=2 leg defect filed as new CR-E2 row

### DW-92: census-shape trust x4: cross-join is Set membership — duplicate records for one gameId green L0; missing gameId collapses both sides to empty-string cross-match; non-array screenZones.score silently skipped by both scans; Design Notes 'exactly one and vice versa' overstates Set.has (CR row 12)
- source: 3-5-instruction-cards-from-the-manifest-and-the-character-lint review pass 2 (iteration 2) | severity: low | fix-risk: low | footprint: in-story
- evidence: spec-3-5 Review Findings row 12 (edge-case-hunter x4); only writers are the three pinned generators; hand-edit of generated/ dies at drift gate
- 2026-12-02T08:43:26Z status=wontfix-theoretical owner=3-5-instruction-cards-from-the-manifest-and-the-character-lint by=cr note=reopen_if: any census producer other than the three pinned generators, or a generator regression emitting duplicate/id-less/non-array records

### DW-93: append ladder has no card-generability leg: an 11-line rules asset / unbound slot / declared aim passes every ladder leg, lands its ledger row, reddens only the CI drift step AFTER append — fix needs a NEW revision (CR row 11)
- source: 3-5-instruction-cards-from-the-manifest-and-the-character-lint review pass 2 (iteration 2) | severity: low | fix-risk: high | footprint: in-epic
- evidence: spec-3-5 Review Findings row 11; spec-pinned posture (build chain never regenerates); QA leg 2 + mutation M-E execute that posture at repo scale
- 2026-12-02T08:43:26Z status=routed owner=burndown by=cr note=correct-course candidate: a scratch --out gen-cards leg in the ladder edits the AC6-pinned ladder shape + the spec's Decided posture — owner/decision-sheet call, paired with the AD-11 wording row
- 2026-12-05T19:39:02Z status=decision-pending owner=burndown by=burndown note=decision_sheet:human_action — a card-generability ladder leg edits the AC6-pinned ladder shape + 3.5 Decided build-never-regenerates posture; paired with DW-94 wording row (one decision)
- 2026-12-06T14:44:39Z status=decision-pending owner=burndown by=unattended note=inbox=
- 2026-12-06T14:45:01Z status=decision-pending owner=burndown by=unattended note=inbox=U-23
- 2026-12-06T21:32:38Z status=routed owner=burndown by=attended note=owner ruling via U-23 at 2026-12-06T21:32:37Z#57: add generator legs to the ledger-append ladder before the append (registry, placements, cards; at minimum cards plus a generated/ diff) so a game cannot register green locally and go red in CI drift. CI drift stays as backstop. This is 3.9 material too - 3.9 AC wants an Instruction Card crediting the model for a fresh game

### DW-94: spine AD-11/AD-24 literal 'build ... generates ... Instruction Cards' vs the build chain that never regenerates cards (registry+placements identical posture since 3.3/3.4) (CR row 16)
- source: 3-5-instruction-cards-from-the-manifest-and-the-character-lint review pass 2 (iteration 2) | severity: low | fix-risk: low | footprint: planning-artifact
- evidence: spec-3-5 Review Findings row 16 (acceptance-auditor); intent satisfied: sealed drift-gated bundle, no runtime loading
- 2026-12-02T08:43:26Z status=routed owner=burndown by=cr note=human: spine text amend is an escalate category — via bmad-architecture or accept wording; decide alongside the ladder-leg row at the decision sheet
- 2026-12-05T19:39:02Z status=decision-pending owner=burndown by=burndown note=decision_sheet:human_action — spine AD-11/AD-24 build-generates-Instruction-Cards wording vs registry+placements+cards build-chain posture: amend via bmad-architecture or accept the wording; paired with DW-93
- 2026-12-06T14:44:39Z status=decision-pending owner=burndown by=unattended note=inbox=
- 2026-12-06T14:45:01Z status=decision-pending owner=burndown by=unattended note=inbox=U-23
- 2026-12-06T21:32:38Z status=routed owner=burndown by=attended note=owner ruling via U-23 at 2026-12-06T21:32:37Z#57: amend AD-11/AD-24 wording through bmad-architecture (never a hand edit) to state that the ladder runs the generators and CI drift is the backstop; also correct this row terse wording - gen-cards.mjs exists and CI regenerates all three at ci.yml:68-73, what npm run build omits is calling them

### DW-95: .gitattributes pins only *.ts text eol=lf — core.autocrlf=true smudges .mjs/.json/.yml on checkout, byte drift invisible to git diff; mutation-witness restores need the cat-file/hash-object idiom
- source: 3-5-instruction-cards-from-the-manifest-and-the-character-lint QA stage + review pass 2 row 18 | severity: low | fix-risk: low | footprint: repo-checkout-config
- evidence: QA M-D line in tests/test-summary.md; CR pass 2 verified all 7 restores sha256sum-identical with the idiom; blob set already LF-normalized
- 2026-12-02T08:43:27Z status=routed owner=burndown by=cr note=one-line hygiene fix (*.mjs,*.json,*.yml text eol=lf) pins checkout shape; repo-wide checkout-behavior change = owner call, not a review-stage patch; next tooling story or owner
- 2026-12-05T19:39:04Z owner=3-16-epic-3-burn-down by=burndown note=chartered_3.16;extend text-eol-lf pins to .mjs/.json/.yml;blob set already LF-normalized;checkout-shape witness leg lands with it
- 2026-12-06T12:29:27Z status=resolved-by:3-16-epic-3-burn-down by=cr note=CR CODE 085a96b certified at cr-2 pass (cr-1 pass adopted, stall d4821fe); witnesses W1-W10 + ruling-14 ssh-plant cited in spec Verification CR addendum; census 1071/1071

### DW-96: Sit-down comfort/play-view numbers (shell dims, seated eye height, play-standoff, zoom ramp ticks, dominance floor) are provisional named constants at named-constant tier (DW-60 precedent); finals belong to 3.7's one-config threshold pass
- source: 3-6-the-sit-down-shell-two-standard-cabinets-equipped-per-manife spec frontmatter deferred | severity: low | fix-risk: low | footprint: in-epic
- evidence: spec-3-6 deferred item 1; core/room/cabinets.ts, core/seat.ts named constants
- 2026-12-02T16:21:08Z status=routed owner=3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=harvest note=3.7 one-config pass finalizes; DW-60 precedent posture
- 2026-12-02T21:18:51Z occurrence=3-6-cr by=cr note=zoom_endpoint_eye_snap_1.2->1.6_at_sit_down_attract_endpoint;bench_slab_x_coin-door_frame_card_interpenetration;shared_shadowGeo_undersized_for_0.7_wide_shell — all census-1-unreachable, ride the 3-7 one-config provisional-dims pass (CR E7/E8)
- 2026-12-03T12:31:42Z status=resolved-by:3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=lead note=shell dims, seated eye height, play-standoff settled via projected-corner fit legs at L2 tier; dominance floor stays analytic (felt half -> DW-97)

### DW-97: Perceptual halves of 3.6 CLI-unfalsifiable: screen-dominance as felt + QUEUED subtext reading as queue confirmation to a first-time visitor — ride 3.7 L2 browser tier, documented L3 seat, DW-67 assistive-tech leg; analytic dominance fit law is the CLI stand-in
- source: 3-6-the-sit-down-shell-two-standard-cabinets-equipped-per-manife spec frontmatter deferred | severity: med | fix-risk: low | footprint: in-epic
- evidence: spec-3-6 deferred item 2; core/seat.ts, core/room/surfaces.ts; DW-91 sibling (real-witness rides 3.7)
- 2026-12-02T16:21:08Z status=routed owner=3-7-the-l2-room-audit-whole-room-proof-and-the-numbers-that-make by=harvest note=3.7 L2 audit + DW-67 leg witness; analytic fit law pinned at seat tier meanwhile
- 2026-12-02T21:18:52Z occurrence=3-6-cr by=cr note=dominance_law_has_floor_no_ceiling;sit_down_rest_pose_dominance_1.37_overflows_viewport — attract-must-fit-at-rest is 3-7's by-eye content call (CR E13 label-check, never re-filed)
- 2026-12-03T12:31:43Z owner=burndown by=lead note=analytic dominance fit law + QUEUED literal shipped and pinned; felt dominance + subtext-read remain L3 by-eye seats (DW-99)
- 2026-12-05T19:39:02Z status=decision-pending owner=burndown by=burndown note=decision_sheet:human_L3_pass — analytic dominance-fit law + QUEUED literal shipped and pinned; felt dominance and first-visitor subtext reading are by-eye L3 seats (rides DW-99)
- 2026-12-06T14:44:37Z status=dropped by=unattended note=action_item:epic-3-ds-item-1-sit-the-l3-human-seats-record-the-verdict

### DW-98: presenter.figurePose rides the shell-keyed playPoseFor: a standing Patron figure at a sit-down cabinet lands at the sitting stance
- source: Story 3.6 code review (E2, blind-hunter+verification-gap) | severity: med | fix-risk: low | footprint: in-epic
- evidence: core/presenter.ts figurePose->playPoseFor is now shell-keyed; unreachable at census-1 - no sit-down placement ships until 3.9 registers Game #2
- 2026-12-02T21:18:39Z status=routed owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2-and-the-ro by=cr note=census-2 makes it reachable; no existing DW row names a presenter/figure concern; fix or fold into 3.9 registration review
- 2026-12-05T19:39:08Z owner=4-2-batch-registration-and-the-pinball-corner-the-roster-is-a-le by=burndown note=the batch makes sit-down cabinets reachable; fix figurePose or fold into the 4.2 registration review (bullet added)

### DW-99: Human L3 legs the harness cannot witness (vestibular comfort finals DW-60, felt dominance + QUEUED-confirmation read DW-97, SM-1/SM-4 named-seat walks) ship only as documented seats in docs/l3-room-walk.md
- source: Story 3.7 deferred frontmatter | severity: med | fix-risk: low | footprint: docs
- evidence: docs/l3-room-walk.md names each seat; automated tier settles only browser-witnessable halves
- 2026-12-03T09:10:33Z status=routed owner=burndown by=implement note=human participants = owner-recruited; same class as U-7/U-11
- 2026-12-05T19:39:03Z status=decision-pending owner=burndown by=burndown note=decision_sheet:human_action — L3 seat walks (vestibular finals, felt dominance/QUEUED read, SM-1/SM-4 named-seat walks) need owner-recruited participants; seats documented in docs/l3-room-walk.md (U-7/U-11 class)
- 2026-12-06T14:44:38Z status=dropped by=unattended note=action_item:epic-3-ds-item-1-sit-the-l3-human-seats-record-the-verdict

### DW-100: Multi-cabinet room behavior (DW-56/57 residuals, census-2 audio budget, manager.test census==2 probe family) re-runs through the placement-driven L2 audit when census reaches 2
- source: Story 3.7 deferred frontmatter | severity: low | fix-risk: low | footprint: in-epic
- evidence: tools/l2-audit.mjs is placement-driven from generated/game-placements.ts - zero harness change needed at census 2
- 2026-12-03T09:10:33Z status=routed owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2-and-the-ro by=implement note=residual recorded at 3.7 by design; DW-57 partial-addressed limb
- 2026-12-05T19:39:08Z owner=4-2-batch-registration-and-the-pinball-corner-the-roster-is-a-le by=burndown note=multi-cabinet behavior re-runs through the placement-driven L2 audit at batch census; zero-harness-change posture EXCEPT the DW-103 false-red legs (bullet added)

### DW-101: Framerate floor + screenshot-proxy posture judged on headless Chromium (SwiftShader) only; real-GPU confirmation unexecuted
- source: Story 3.7 deferred frontmatter | severity: low | fix-risk: low | footprint: in-epic
- evidence: core/tuning.ts rows name the measured environment; headless-time-to-playable 16.8s spine precedent
- 2026-12-03T09:10:33Z status=routed owner=burndown by=implement note=L3 real-GPU seat line in docs/l3-room-walk.md
- 2026-12-05T19:39:03Z status=decision-pending owner=burndown by=burndown note=decision_sheet:human_L3_pass — framerate floor + screenshot-proxy posture judged on headless SwiftShader only; real-GPU confirmation is the L3 seat line named in docs/l3-room-walk.md (rides DW-99)
- 2026-12-06T14:44:38Z status=dropped by=unattended note=action_item:epic-3-ds-item-1-sit-the-l3-human-seats-record-the-verdict

### DW-102: Flash-ceiling probe bounds the animated glow-light family only (glowIntensity frame rows); emissive-face/texture strobing unprobed and no planning artifact defines aggregate flash-rate arithmetic
- source: Story 3.7 deferred frontmatter | severity: med | fix-risk: low | footprint: planning-artifact
- evidence: leg + tuning.ts row comment state the boundary; pre-named witness line reworded at review to what the probe enforces
- 2026-12-03T09:10:34Z status=routed owner=burndown by=implement note=settle = reword NFR-9/matrix (planning artifact - owning skill only) OR seat an L3 by-eye flash line; UNVERIFIED per spec
- 2026-12-05T19:39:04Z owner=3-16-epic-3-burn-down by=burndown note=chartered_3.16;L3 by-eye flash line seated in docs/l3-room-walk.md beside the named seats; NFR-9/matrix reword (planning artifact, owning-skill-only) explicitly OUT of scope this pass
- 2026-12-06T12:29:28Z status=resolved-by:3-16-epic-3-burn-down by=cr note=CR CODE 085a96b certified at cr-2 pass (cr-1 pass adopted, stall d4821fe); witnesses W1-W10 + ruling-14 ssh-plant cited in spec Verification CR addendum; census 1071/1071

### DW-103: card-font leg is census-1-shaped: aggregate rows vs single sheet (l2-audit.mjs:860-863) and per-card model vs aggregate measured (:866-871) false-red at census>=2; contradicts 3.7 frontmatter zero-harness-change-at-3.9
- source: 3-7-cr | severity: low | fix-risk: low | footprint: tools/l2-audit.mjs card-font leg
- evidence: CR triage log CR-E2; :823-841 sums all cards; shipped citation 1 heading + 17 body rows
- 2026-12-03T12:31:44Z status=routed owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2-and-the-ro by=cr note=3.9 is where the census bump gets its witness
- 2026-12-05T19:39:09Z owner=4-2-batch-registration-and-the-pinball-corner-the-roster-is-a-le by=burndown note=census-bump witness for the card-font leg; fix l2-audit aggregate-vs-single-sheet shape before the batch audit goes false-red (bullet added)

### DW-104: framerate floor margin: 28.9-29.3 fps vs floor 24 on local SwiftShader, CI/scheduled citation unmeasured; reroll the tuning row only if the scheduled/CI citation lands under 24
- source: 3-7-cr | severity: low | fix-risk: low | footprint: core/tuning.ts framerate row
- evidence: CR citations x3; QA concurrent-double-audit held the floor (835/835)
- 2026-12-03T12:31:44Z status=routed owner=burndown by=cr note=watch the first scheduled run
- 2026-12-05T19:39:03Z status=decision-pending owner=burndown by=burndown note=decision_sheet:human_or_scheduled — reroll the framerate tuning row only if the scheduled/CI citation lands under 24; the scheduled workflow fires only once the repo lands on main (owner-only path)
- 2026-12-06T14:44:39Z status=decision-pending owner=burndown by=unattended note=inbox=
- 2026-12-06T14:45:01Z status=decision-pending owner=burndown by=unattended note=inbox=U-24
- 2026-12-06T21:36:41Z status=routed owner=burndown by=attended note=owner ruling via U-24: take the citation from the CI/scheduled runner class first (room-regression-scheduled.yml seat), then apply this row own rule - re-roll only if it lands under 24; SwiftShader-only numbers do not certify the floor
- 2026-12-07T16:25:13Z occurrence=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2 by=adjudication note=second full-suite pass at the review head: 6 reds (l2-audit executed-smoke, l2-audit-qa hermetic-posture + stale-env-override, report-loop-qa 3.13-loop, wake-room-qa 3.14-room-tier, browser/cdp-qa killed-browser-mid-run) - each isolated GREEN standalone (7/4/2/3/2/9 legs) with no suite code touched; the census-2 framerate margin (28.9-29.2 vs floor 24) named at dev_complete is the same margin
- 2026-12-07T17:54:30Z occurrence=ci-run-47872792173-attempt-1 by=ci_classification note=first CI appearance of this class: on the Story 3.9 head the suite's browser tier wedged on the runner - the 3.13-loop browser leg reported fail at 46014ms, then npm test emitted nothing for 49 minutes with three live chrome process trees; cancelled by the lead to obtain a log at all. Locally the same legs red under load; on CI they hang.
- 2026-12-08T00:12:49Z occurrence=fresh-check-at-ec0c26c by=fresh_check_discriminator note=wake-room-qa 3.14-room-tier E#2-seat-delivery leg red ONLY under an oversubscribed arrangement: 5 browser suites at this box default 8-way concurrency on 8 cores (red in a clean worktree AND in the main tree, both file orders); GREEN at --test-concurrency=2 in a clean worktree both orders (31/31, 31/31) and GREEN standalone (3/3). Mechanism candidate: CPU starvation delays the attract-window sit-down press past the tapUntil budget, not the boot-wait budgets the 3.9 rework just re-anchored. Open citation still: the same leg on the 2-core CI runner (unmeasured); a runner-class fix (an explicit --test-concurrency for the browser tier in the npm test script) is the burndown seat, not this story.
- 2026-12-08T00:52:24Z occurrence=ci-runner-47951715471-attempts-1-and-2 by=ci_classification note=THE CITATION LANDS, and it lands red, on the runner class this row has always deferred to: 2-core ubuntu/node26, the two Story-3.14 room-tier QA legs (wake-room-qa :178, :421) red on BOTH attempts of one run, census 1117/1111/2, while BOTH were green on the SAME runner class at 2ddc031 (run 47649540965, census 1071/1067/0). Measured rate: the live room advances ~2.5-3 ticks/s there — the :236 runway needs rearmTick 600 + 240 ticks (~840) inside a hardcoded in-page 90_000 ms, and the :460 span bar ~1200 ticks inside 480_000 ms (already widened once from 240_000 after CI run 47509186744). The entry law budgets 60 Hz (5400 ticks/90 s), so the room-tier wall allowances are ~20x under-provisioned for this runner class; the room doubled (3.9's second Cabinet) and 46 tests were added since the green census. Owner ruling U-24 asked for exactly this CI/scheduled number: on the CI runner class the live room does NOT hold the tick budget the entry law assumes; whether that is SwiftShader-on-2-cores environment cost or shipped perf is now the open half, and the framerate tuning row stays unrerolled until the scheduled seat (room-regression-scheduled.yml, owner-only on main) reads it too.
- 2026-12-08T06:54:07Z occurrence=3.9-smoke 2026-12-08 (local Windows box, orchestrator browser tier cap 2 AND cap-1 solo): l2-audit QA framerate legs reddened at measured 19.7 and 23.0 fps against FRAMERATE_FLOOR_FPS=24 across two full-suite runs, different arms per run, no arm red twice; manual concurrent repro of the hermetic arm's exact shape on the idle box (post orphan-kill) went GREEN at 26.4/26.2 fps - margin to the floor is ~2 fps on this desktop class; the tuning row stays unrerolled per this entry until the scheduled seat reads it
- 2026-12-08T07:05:36Z correction=the 06:54 occurrence line predates the third full-suite run completing: the stale-env-override arm (tools/l2-audit-qa.test.ts:80) red a SECOND time on the same head (run5, 21.1 fps vs floor 24; run3 was 19.7) - same test red twice is story-class per the classification law, so Story 3.9 takes the failed-smoke rework path (trigger=smoke, iteration 3 of cap 3); the mechanism evidence (manual 2-audit repro green at 26.2-26.4 idle; margins ~2-5 fps to the floor under desktop co-scheduling/settle noise) stands, and the rework is bounded to the story's own arrangement/leg laws with every core/tuning.ts row byte-untouched (this entry's owner seat)
- 2026-12-08T10:58:20Z occurrence=ci-run-48041876816 by=ci_gate note=CI GREEN at cap-1-everywhere (headless 1088/0-fail; browser-QA cap 1 of 7 suites, 38 tests, both twice-red framerate arms included, 4-core-class runner, tier serialized 14min): the tier-posture citation resolves positive on the runner class; the tuning row itself stays unrerolled - the residual margin question moved to DW-152

### DW-105: pre-named clone witnesses unrun: WebGL2-less probe-removal, reduced-motion seed mutation (dead-machine frozen-sim witnessed at the lead smoke instead)
- source: 3-7-cr | severity: low | fix-risk: low | footprint: clone staging for l2-audit legs
- evidence: spec:173 pre-named list vs Auto Run Result witness list
- 2026-12-03T12:31:44Z status=routed owner=burndown by=cr note=first scheduled-run pass or next story touching those legs
- 2026-12-05T19:39:05Z owner=3-16-epic-3-burn-down by=burndown note=chartered_3.16;run the two pre-named clone witnesses (WebGL2-less probe-removal, reduced-motion seed mutation) against the l2-audit legs and cite them
- 2026-12-06T12:29:28Z status=resolved-by:3-16-epic-3-burn-down by=cr note=CR CODE 085a96b certified at cr-2 pass (cr-1 pass adopted, stall d4821fe); witnesses W1-W10 + ruling-14 ssh-plant cited in spec Verification CR addendum; census 1071/1071

### DW-106: Run identity (gameId, openTick) is per-BOOT: a crash between a flip-seal and the next cadence flush lets boot-2's tick-0 attract row upsert OVER boot-1's sealed tick-0 row - evidence silently replaced, not merged
- source: Story 3.11 CR (triage observation a) | severity: med | fix-risk: high | footprint: in-epic core/storage.ts + recorder identity
- evidence: spec-3-11 Review Triage Log 2026-12-04 observation (a); ring tail upsert matches on openTick (core/storage.ts); gate ruling 2 defines per-boot identity; 3.12 replay consumes the same identity - honest cure is a boot-epoch/nonce
- 2026-12-04T14:16:20Z status=routed owner=3-12-replay-headless-and-in-room-on-the-same-harness by=cr note=adjudicated by lead at Story 3.11 cr_complete; fix-risk high = identity-shape change, 3.12 already touches identity (replay re-drives runs)
- 2026-12-04T20:39:25Z status=resolved-by:3-12-replay by=adjudication note=cure: bootEpoch per-boot nonce minted once in main boot; triple (gameId,openTick,bootEpoch) at recorder shape AND ring upsert together (storage.ts ~:660); two-boot witness storage.test.ts ~:1048 GREEN with openTick-pair revert RED (W8a); fixtures re-derived at BUNDLE_REF f63bc145

### DW-107: core/main-glue.test.ts carries THREE legacy naive comment-strip sites (:448, :615, :748 post-eb93a6a) predating the DW-66 scan-support idiom
- source: Story 3.11 CR (triage observation b, scoped up by cr-2) | severity: low | fix-risk: low | footprint: tests
- evidence: spec-3.11 Review Triage Log 2026-12-04 observation (b) named one site; cr-2 verification found three; house cure = stripComments from ci/scan-support.mjs (DW-66 law, ScannerDesyncError DW-73)
- 2026-12-04T14:16:20Z status=routed owner=burndown by=cr note=adjudicated by lead at Story 3.11 cr_complete; fold into the scan-support burndown list, all three sites
- 2026-12-05T19:39:05Z owner=3-16-epic-3-burn-down by=burndown note=chartered_3.16;fold the three legacy naive comment-strip sites in core/main-glue.test.ts (:470/:643/:782) to ci/scan-support.mjs stripComments per the DW-66 law
- 2026-12-06T12:29:28Z status=resolved-by:3-16-epic-3-burn-down by=cr note=CR CODE 085a96b certified at cr-2 pass (cr-1 pass adopted, stall d4821fe); witnesses W1-W10 + ruling-14 ssh-plant cited in spec Verification CR addendum; census 1071/1071

### DW-108: cross-engine replay parity measured only between two V8 instances (Node + headless Chrome via CDP); non-V8 families (SpiderMonkey/JSC) unmeasured - add a non-V8 engine carrier if browser-family expansion enters deployment scope
- source: 3.12 CR triage item 4 | severity: low | fix-risk: low | footprint: tools/tests
- evidence: spec-3-12 Review Triage Log item 4; tools/replay-browser-qa.test.ts :58/:91 carriers; AD-4 hand-written-math law makes it claim-scope not determinism
- 2026-12-04T20:39:25Z status=routed owner=burndown by=cr note=reopen_if: non-V8 browser family enters deployment scope; 3.13 claim card unaffected
- 2026-12-05T19:39:01Z status=wontfix-accepted by=burndown note=reopen_if=a non-V8 browser family enters deployment scope (SpiderMonkey/JSC carrier added to replay parity); AD-4 hand-written-math law keeps this claim-scope not determinism; probe from 3.12 triage item 4

### DW-109: deploy-time re-read of the ingest rate limiter: per-socket-IP fixed window collapses to one nginx proxy IP once 3.15 puts nginx in front
- source: 3.13 CR triage | severity: medium | fix-risk: low | footprint: services/report-ingest + deploy docs
- evidence: spec-3.13 Review Triage Log; services/report-ingest/server.mjs per-IP limiter; epics.md:798 nginx rate limiting is 3.15's own AC — the ingest-side law needs an explicit X-Forwarded/trusted-proxy re-read at deploy time
- 2026-12-05T05:20:53Z status=routed owner=3-15-the-public-posture-one-sealed-bundle-to-one-droplet by=cr note=reopened posture only beyond loopback: loopback deploy keeps per-socket semantics correct
- 2026-12-05T19:05:22Z status=resolved-by:3-15-cr by=lead note=cured at Story 3.15 AC7: --trusted-proxy <ip-or-cidr> exit-2 law, consulted ONLY when socket peer in trusted set; window key = RIGHTMOST XFF (nginx $proxy_add_x_forwarded_for appends true peer; attacker leftmost never decides - leftmost-plant RED); default OFF = per-socket byte-identical (loopback trailer honored, existing suite byte-green); no-header fall to socket peer; IPv6/malformed CIDR -> null/exit-2 safe-fall legs; shipped pair conf XFF-append + systemd --trusted-proxy 127.0.0.1 cross-file pinned (proxy_pass 8787 == ExecStart --port)

### DW-110: report store retention: the ingest writes one file per accepted report forever — no prune/retention law or leg
- source: 3.13 CR triage | severity: medium | fix-risk: low | footprint: services/report-ingest
- evidence: spec-3.13 Review Triage Log; --store grows unbounded; droplet is disposable per NFR-6 but disk hygiene needs an explicit policy (prune leg or documented retention)
- 2026-12-05T05:20:53Z status=routed owner=burndown by=cr note=reopen_if first production report traffic or a 3.15 deploy decision adopts it
- 2026-12-05T19:39:06Z owner=3-16-epic-3-burn-down by=burndown note=chartered_3.16;report-store retention posture (prune leg or documented bounded store) — how stored data is kept is veto_window class: decided with a report through the 3.16 spec gate
- 2026-12-06T12:29:29Z status=resolved-by:3-16-epic-3-burn-down by=cr note=CR CODE 085a96b certified at cr-2 pass (cr-1 pass adopted, stall d4821fe); witnesses W1-W10 + ruling-14 ssh-plant cited in spec Verification CR addendum; census 1071/1071

### DW-111: stale .gitattributes EOL-pinning comments outside Story 3.16's binding allow-list: ci/ci-config.test.ts header claims .gitattributes pins only *.ts plus _bmad scripts - imprecise after DW-95 added *.mjs/*.json/*.yml rows; games/moon-patrol/presentation/adapter.test.js:282 repeats it. Comment-prose fix only, zero behavior.
- source: Story 3.16 implement (spec deferred[]) | severity: low | fix-risk: low | footprint: ci/ci-config.test.ts; games/moon-patrol/presentation/adapter.test.js
- evidence: spec-3-16 frontmatter deferred[]; both comments pre-date the DW-95 rows landed at 861bbec
- 2026-12-05T23:25:50Z status=routed owner=burndown by=unattended note=harvested from spec deferred[] at the 3.16 dev_complete gate 2026-12-05; drains at the next epic's ledger_load or a future burndown
- 2026-12-11T04:09:56Z status=decision-pending by=burndown note=to_x0:charter_or_close_stale_.gitattributes_EOL_comments_outside_3.16_allow-list

### DW-112: DW-107 class still live in sibling test files: naive comment-strip .replace regexes (line-comment and block-comment forms) at core/audio/manager.test.ts:1234-1235, core/room/atmosphere.test.ts:318-319 and :332, core/storage.test.ts:802-803 — the stripComments fold landed only in core/main-glue.test.ts and its self-scan bans only that file
- source: spec-3-16-epic-3-burn-down.md (CR tier) | severity: med | fix-risk: low | footprint: in-epic
- evidence: CR 3.16 grep confirms all three sibling files still carry the naive .replace strip (no stripComments import); DW-107's DW-66 harm class (a // or /* pair inside a string literal hides a banned pattern from a ban leg) is reachable there the same way; no wrong-strip harm observed today
- 2026-12-06T10:18:43Z status=routed owner=burndown by=cr note=found at CR tier 2026-12-06; fix = fold the sites to ci/scan-support stripComments + extend the self-scan idiom per file; out of Story 3.16 allow-list (gate ruling 5)
- 2026-12-11T04:09:51Z owner=3-18-epic-3-burn-down-round-2 by=burndown note=chartered_in_story_3.18_round2

### DW-113: cabinetType is not frozen per id: a refurbished row that changes it relocates the cabinet across builds, all ladder legs stay green, and boot dies at shellForType
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: high | fix-risk: low | footprint: cross-epic
- evidence: core/room/layout.ts:363 branches wall/pinball pool on the live Manifest view; tools/gen-placements.mjs:56-95 gives ONE view per id applied to every row; ci/layout-lint.mjs:342 compares only within the same replay; docs/game-authoring.md:139 freezes only id; core/room/cabinets.ts:343-347 throws for pinball
- 2026-12-06T13:55:29Z status=routed owner=burndown by=retro note=Epic-3 retro seam-A HIGH. Minimal fix: content-freeze check (cabinetType immutable per id) at ledger-validate or the candidate tie, plus a layout/gen-placements leg planting a refurbish that changes type and asserting the old slot. Verified by the lead against source 2026-12-06.
- 2026-12-11T04:09:49Z owner=3-18-epic-3-burn-down-round-2 by=burndown note=chartered_in_story_3.18_round2

### DW-114: Removal runbook contradicts the Manifest-view law: 'row first, then delete' is documented, but deleting a removed winner's games/<id>/ leaves every later build fatal at collectManifestViews — the delete step is un-witnessed
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: med | fix-risk: low | footprint: in-epic
- evidence: tools/ledger-validate.mjs:25-26 prose vs tools/gen-placements.mjs:67-71 fatal + ci/layout-lint.test.ts:397-414 pinning that exact state exit 1; tools/lifecycle-e2e.test.ts never deletes (rmSync only at fixture teardown :83)
- 2026-12-06T13:55:29Z status=routed owner=burndown by=retro note=Epic-3 retro seam-A MED. Two lawful resolutions, pick one: exempt removed-winner ids from the view law, or drop the 'then delete' sentence and require departed trees to persist. Then a leg that deletes and regenerates green.
- 2026-12-11T04:09:51Z owner=3-18-epic-3-burn-down-round-2 by=burndown note=chartered_in_story_3.18_round2
- 2026-12-11T17:58:30Z by=spec_gate note=owner-only substep (SKILL.md:40-41 sentence) re-owned to DW-172 parked U-31; entry stays taskable on its tool-header law text, pins and persistence witness
- 2026-12-11T17:59:13Z by=spec_gate note=owner-only substep (SKILL.md:40-41 sentence) re-owned to DW-172 parked U-31; entry stays taskable on its tool-header law text, pins and persistence witness
- 2026-12-11T17:59:57Z by=lead note=trailer above duplicated by the same double-run; content unchanged

### DW-115: The 3.16 --slot-config guard validates shape but not room bounds: an out-of-room slot facing outward gets Infinity aisle clearance and PLACES green, falsifying the in-code law comment
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: med | fix-risk: low | footprint: in-epic
- evidence: ci/layout-lint.mjs:176-232 shape-only guard; core/room/layout.ts:181 'Infinity is impossible: the facing wall always bounds it' vs the wholly-behind skip at :192/:197; accept witnesses already place at center {0,0} with no wall (layout-lint.test.ts:327,350-353)
- 2026-12-06T13:55:29Z status=routed owner=burndown by=retro note=Epic-3 retro seam-A MED-LOW. Fix: bound slot centers to AISLE_ROOM and require distinct per-pool indices in the guard; add the out-of-room falsifier.
- 2026-12-11T04:09:52Z owner=3-18-epic-3-burn-down-round-2 by=burndown note=chartered_in_story_3.18_round2

### DW-116: Story 3.16's argv ruling landed in one of four sibling gate tools, splitting the declared ci/gate sibling argv law into two postures
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: low | fix-risk: low | footprint: in-epic
- evidence: ci/layout-lint.mjs:70-117 has the positional classifier + unknown-flag + value-looks-like-flag + give-twice guards; tools/gen-placements.mjs:106 and tools/ledger-validate.mjs:213 still use args.indexOf('--root'), gen-registry/ledger-append alike (a mistyped --root value silently becomes './--out')
- 2026-12-06T13:55:29Z status=routed owner=burndown by=retro note=Epic-3 retro seam-A LOW. Fix: hoist the classifier into a shared helper, adopt in the three siblings, pin one parser in ci/ci-config.test.ts.
- 2026-12-11T04:09:52Z owner=4-1-vendor-the-table-set-and-wrap-it-the-contract-wraps-foreign by=burndown note=epic4_gate_overflow_bullets_written_in_4.1

### DW-117: room-layout.md's marquee-sightline law (every marquee visible from >=2 circulation-loop positions) has no executable leg anywhere
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: low | fix-risk: med | footprint: cross-epic
- evidence: _bmad-output/specs/spec-local-arcade/room-layout.md:30 vs a repo-wide grep: 'sightline' occurs only in core/audio/occlusion.ts, core/room/atmosphere.ts, core/room/collision-volumes.ts — point-pair samples, never a per-cabinet loop sweep
- 2026-12-06T13:55:29Z status=routed owner=burndown by=retro note=Epic-3 retro seam-A LOW (verification gap). The quantifier matters exactly as placements grow (Epic 4 roster). Fix: a l2-audit or room-qa leg enumerating loop waypoints asserting >=2 clear sightlines per marquee.
- 2026-12-11T04:09:54Z owner=4-2-batch-registration-and-the-pinball-corner-the-roster-is-a-le by=burndown note=epic4_gate_overflow_ledger_only_routed_story_max_reached_on_4.2

### DW-118: No shared test-harness helper: 30 test files each roll their own mkdtemp scaffolding, so the hermetic temp-repo/ingest harness is re-derived and separately hardened ~30 times
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: low | fix-risk: med | footprint: in-epic
- evidence: grep census over the epic-3 tree: 30 test files contain mkdtemp; 101 test files total, 22 named *-qa.test.*; Epic-3 churn is dominated by harness mass (tools/l2-audit.mjs 1062 added)
- 2026-12-06T13:59:37Z status=routed owner=burndown by=retro note=Epic-3 retro aggregate view (duplication map). Extract one helper (temp repo + spawn-gate + byte-exact restore) and migrate the qa-tier files to it; each copy currently re-decides teardown, EOL and listener-disarm on its own.
- 2026-12-11T04:09:53Z owner=4-1-vendor-the-table-set-and-wrap-it-the-contract-wraps-foreign by=burndown note=epic4_gate_overflow_bullets_written_in_4.1

### DW-119: DW-73 law was never ported to the ban gate: ci/lint-bans.mjs scanTokens returns its token list without ever inspecting the open-template frame stack, so an unclosed substitution silently blinds the banned-API walk
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: high | fix-risk: low | footprint: in-epic
- evidence: ci/lint-bans.mjs:251-307 (openSubsts never checked at EOF or guard exhaustion; return toks) vs ci/scan-support.mjs:44-50 plus :165-180 throwing ScannerDesyncError for exactly this; ci/lint-bans.test.ts has 0 desync witnesses
- 2026-12-06T14:32:27Z status=routed owner=burndown by=retro note=Epic-3 retro seam-C HIGH. LEAD REPRODUCED 2026-12-07: a fixture sim with an unclosed template substitution followed by Date.now() makes node ci/lint-bans.mjs --root fixture --game evil exit 0 printing NOTHING; the same Date.now() alone reds no-date-now (exit 1). Fix: reuse the scan-support walk or check openSubsts at walk end and fail loud; add the desync witness to lint-bans.test.ts.
- 2026-12-11T04:09:49Z owner=3-18-epic-3-burn-down-round-2 by=burndown note=chartered_in_story_3.18_round2

### DW-120: sealed-check egress net is narrower than the sealed law in two ways: an aliased or receiver-bracketed fetch passes, and script-navigation egress is not in the vocabulary at all
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: high | fix-risk: low | footprint: in-epic
- evidence: ci/sealed-check.mjs:45 fetch rule is the regex for a bare fetch( call, while lint-bans bans the call FORMS at :518-607 (games only); PRIMITIVES at :44-55 carry no window.open, no location assignment, no meta-refresh; the nginx CSP does not govern script-initiated top-level navigation
- 2026-12-06T14:32:27Z status=routed owner=burndown by=retro note=Epic-3 retro seam-C HIGH plus seam-B MED-LOW, merged into one row. LEAD REPRODUCED: a dist fixture with a bracketed window fetch of an outside URL gives sealed-check exit 0 (dist GREEN); the same file with a plain fetch call gives exit 1. Fix: match fetch by name with the call-shape classes lint-bans already knows, and add the navigation primitives to the vocabulary (or a core/games scan leg).
- 2026-12-11T04:09:50Z owner=3-18-epic-3-burn-down-round-2 by=burndown note=chartered_in_story_3.18_round2

### DW-121: The vite-modulepreload-shim exception recognizer is looser than its own comment: any .ep token within 300 chars before a fetch of an href expression classifies that call as the shim
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: med | fix-risk: med | footprint: in-epic
- evidence: ci/sealed-check.mjs:60 plus :80-94 (a .ep complete-token test over a 300-char lookback window, never bound to the call site); the law is ARCHITECTURE-SPINE.md:183 (exactly one named exception)
- 2026-12-06T14:32:27Z status=decision-pending owner=burndown by=retro note=Epic-3 retro seam-C MED. LEAD REPRODUCED: a planted guard-then-fetch pair in an unrelated dist asset gives dist GREEN with exceptions vite-modulepreload-shim x1. OWNER CALL NEEDED: tighten the recognizer to bind the guard to the call, OR amend spine AD-18 through bmad-architecture to name the accepted shape. Unattended does not edit planning artifacts, so this row waits on the decision sheet.
- 2026-12-06T14:44:40Z status=decision-pending owner=burndown by=unattended note=inbox=
- 2026-12-06T14:45:02Z status=decision-pending owner=burndown by=unattended note=inbox=U-25
- 2026-12-06T21:36:41Z status=routed owner=burndown by=attended note=owner ruling via U-25: tighten the recognizer to bind the .ep guard to the call site (ci/sealed-check.mjs:60 and :80-94); AD-18 stays as written; add a witness leg for the retro reproduced bypass

### DW-122: rng-call-site laws (call rng only inside tick; the rng cursor lives inside snapshot) have no executable leg anywhere, and twin determinism is structurally blind to both
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: med | fix-risk: med | footprint: in-epic
- evidence: docs/game-authoring.md:58,59-68,176 and ARCHITECTURE-SPINE.md:257 state them; ci/lint-bans.mjs:110 bans only Math.random; core/contract/wrapper.ts:247-253 reseeds on autoplay so both twins consume an identical rng sequence regardless of snapshot contents; core/contract/replayer.ts:228-231 re-drives from seed plus input changes, never from a mid-run snapshot
- 2026-12-06T14:32:27Z status=routed owner=burndown by=retro note=Epic-3 retro seam-C MED. The reviewer ran an L1-GREEN fixture sim with rng outside tick and a cursorless snapshot; the lead confirmed the absence of any leg by reading the gate sources but did not re-run that fixture. Fix: a lint-bans rule for rng calls outside tick bodies, or a conformance probe that re-instantiates from a mid-run snapshot.
- 2026-12-11T04:09:53Z owner=4-1-vendor-the-table-set-and-wrap-it-the-contract-wraps-foreign by=burndown note=epic4_gate_overflow_bullets_written_in_4.1

### DW-123: No leg enforces the no-timers / no-rAF / no-state-mutating-promises rule, while the builder doc own section 8 header claims every line of it is a lint rule
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: med | fix-risk: low | footprint: in-epic
- evidence: docs/game-authoring.md:169 and :175 plus :116; a grep for setTimeout, setInterval, requestAnimationFrame across ci/*.mjs returns zero hits; core/contract/wrapper.ts:193-200 reddens only writes to gated state
- 2026-12-06T14:32:27Z status=routed owner=burndown by=retro note=Epic-3 retro seam-C MED. Fix: a global-family ban of the timer and rAF names in both halves, matching the doc claim; or correct the doc and record the gap honestly.
- 2026-12-11T04:09:52Z owner=3-18-epic-3-burn-down-round-2 by=burndown note=chartered_in_story_3.18_round2

### DW-124: Three L2 atmosphere legs cannot fail on empty or degenerate rows: no measured-row census, against the audit own anti-vacuous-green posture
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: med | fix-risk: low | footprint: in-epic
- evidence: tools/l2-audit.mjs:742-775 flashes-rate, :778-787 visual-order, :790-800 light-reach-attribution iterate whatever arcadeDebug.atmosphere returns (an empty array means the loops never run, find returns undefined, NaN comparisons are false) vs the door-front and street-floor legs that do demand their data at :216-224
- 2026-12-06T14:32:27Z status=routed owner=burndown by=retro note=Epic-3 retro seam-C MED. Fix: census the rows each leg measured and cite the count, red when zero or when a required field is missing.
- 2026-12-11T04:09:52Z owner=3-18-epic-3-burn-down-round-2 by=burndown note=chartered_in_story_3.18_round2

### DW-125: The registration ladder runs the bundle-tier gates only if a stale local dist directory happens to exist, and bare-globals egress (WebTransport, Worker, importScripts, dynamic import) passes every ladder leg a sim can reach
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: med | fix-risk: med | footprint: in-epic
- evidence: tools/ledger-append.mjs:145-154 (sealed-check plus L2 pushed only under an existsSync on dist); ci/lint-bans.mjs bans fetch and storage only; ci/l1-gate.mjs:67 poisons five globals at runtime only; ci/depcheck.mjs:160-177 gates specifiers, so a bare global needs no import
- 2026-12-06T14:32:28Z status=routed owner=burndown by=retro note=Epic-3 retro seam-C MED. Fix: build-then-register in the ladder (or refuse registration when dist is absent), and extend the sim-path ban family to the ten bundle-tier primitives.
- 2026-12-11T04:09:53Z owner=4-1-vendor-the-table-set-and-wrap-it-the-contract-wraps-foreign by=burndown note=epic4_gate_overflow_bullets_written_in_4.1

### DW-126: Slept-through runs are recorded but cannot be replay-verified, and the runbook makes replay-verify the gate on the store only clear
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: high | fix-risk: med | footprint: cross-epic
- evidence: core/loop.ts:31-38 plus :91-98 (the advance latch skips instance tick and events) with the core/wake.ts:103 pulse law and core/tuning.ts:76 IDLE_PULSE_PERIOD_TICKS=120; core/recorder.ts:296-317 samples at absolute cadence while kernel systems keep running; core/recorder.ts:63-81 RunRecording has no gap or sleep field; core/contract/replayer.ts:276 drives openTick+1 through endBound contiguously; deploy/README.md:73-90 makes per-file replay-verify the precondition of the clear
- 2026-12-06T14:32:28Z status=routed owner=burndown by=retro note=Epic-3 retro seam-B HIGH. Source-verified by the lead. The reviewer executed a divergence repro (continuously-awake ok=true endReason=final; gated ok=false endReason=diverged); the lead did not re-run that repro. Collateral: core/claim-check.ts:203-210 stages a watch that cannot reproduce, and core/replay.ts:209-257 never compares recorded samples. SPEC CAP-18 scopes bit-exact replay to continuously-awake instances, so the fix is either a row tag or exemption in the runbook plus an advanceSpans field, or a leg that records across setAdvance(false) and asserts the outcome. A grep shows setAdvance appearing only in loop.test.ts and wake.test.ts.
- 2026-12-11T04:09:50Z owner=3-18-epic-3-burn-down-round-2 by=burndown note=chartered_in_story_3.18_round2

### DW-127: The runbook verify-then-clear is not wired: the replay loop aggregates no status, a failed or empty pull verifies vacuously, and the clear is a separate ungated command that then deletes unverified reports
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: high | fix-risk: low | footprint: in-epic
- evidence: deploy/README.md:86-101 (a for-loop over evidence rec files with no set -e and no failure aggregation; the find delete clear sits in its own block) vs the append-only-never-deletes law at :74-76 and :110-112, which names vacuity only for the re-pull half; tools/deploy-posture-qa.test.ts:424-428 and :610-612 pin prose phrases, not the wiring
- 2026-12-06T14:32:28Z status=routed owner=burndown by=retro note=Epic-3 retro seam-B HIGH. The reviewer executed the verbatim block in bash; the lead read both blocks and confirmed the shape. Fix: gate the clear on a pull that exited 0 and a replay loop with no nonzero exit, in one block the QA exec leg can run.
- 2026-12-11T04:09:50Z owner=3-18-epic-3-burn-down-round-2 by=burndown note=chartered_in_story_3.18_round2

### DW-128: deploy/README.md is the one file the EOL law did not pin: it carries CR in the builder worktree, and its only consumer pastes its lines into bash
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: med | fix-risk: low | footprint: in-epic
- evidence: git check-attr text eol on deploy/README.md gives text unspecified and eol unspecified; .gitattributes:24-26 pins only mjs, json and yml; tools/deploy-posture-qa.test.ts:45-47 normalizes CRLF so the suite survives on this box
- 2026-12-06T14:32:28Z status=routed owner=burndown by=retro note=Epic-3 retro seam-B MED. LEAD VERIFIED the check-attr output. shopt -s nullglob with a trailing CR is an invalid option, so the runbook first line fails when pasted. Fix: one md text eol=lf row (or pin deploy md files) plus a re-checkout of the stale worktree bytes that .gitattributes:15-19 already acknowledges.
- 2026-12-06T14:41:20Z note=same-class-gap-confirmed-at-retro-time: .gitattributes pins *.yml not *.yaml, so sprint-status.yaml plus every cycle-log and ledger .md float too (git emits LF-to-CRLF warnings on each of these four files at this very commit); the pin fix should cover md and yaml, not md alone
- 2026-12-11T04:09:56Z status=decision-pending by=burndown note=to_x0:charter_deploy_README_EOL_pin_one_line_gitattributes_extension

### DW-129: Ingest report filenames ride a process-local seq plus Date.now, so two reports in the same epoch millisecond around a restart collide and writeFileSync truncates the earlier one - a silent overwrite under a never-overwrite law
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: low | fix-risk: low | footprint: in-epic
- evidence: services/report-ingest/server.mjs:226 (a process-local fileSeq counter), :255-259 (name is gameId, Date.now, fileSeq), :398-400 (writeFileSync truncates); the law at :50-58 and deploy/README.md:74-76; RestartSec=2 in the unit makes it near-unreachable under systemd, reachable in hand runs and tests
- 2026-12-06T14:32:28Z status=routed owner=burndown by=retro note=Epic-3 retro seam-B LOW. Fix: open with the wx flag and retry, or derive the seq persistently.
- 2026-12-11T04:09:57Z status=decision-pending by=burndown note=to_x0:charter_ingest_report_filename_collision_law_seq_plus_Date.now_process-local

### DW-130: provision.sh enables the ingest unit before any deploy creates the ledger its ExecStart requires, so Restart=always crash-loops in that window
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: low | fix-risk: low | footprint: in-epic
- evidence: deploy/provision.sh:60-63 (install, daemon-reload, enable) vs deploy/systemd/arcade-report-ingest.service ExecStart requiring the ledger path, with Restart=always and RestartSec=2 at :23-25; the ledger arrives only with the first deploy rsync (deploy/deploy.sh:59-62)
- 2026-12-06T14:32:28Z status=routed owner=burndown by=retro note=Epic-3 retro seam-B LOW. Fix: gate the unit on a first-deploy marker, or create the ledger at provision.
- 2026-12-11T04:09:57Z status=decision-pending by=burndown note=to_x0:charter_provision.sh_unit-enabled-before-ledger-exists_ordering_fix

### DW-131: The deploy job re-verify writes dist/sealed-report.json into the tree that is then rsynced, so one shipped byte was never in the scanned set
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: low | fix-risk: low | footprint: in-epic
- evidence: ci/sealed-check.mjs:37 REPORT_NAME plus the write at :163 during the deploy re-verify (.github/workflows/deploy.yml:71); deploy/deploy.sh:49 rsyncs dist; ci/sealed-check.mjs:102 notes that an assets copy still gets scanned
- 2026-12-06T14:32:28Z status=routed owner=burndown by=retro note=Epic-3 retro seam-B LOW. Harmless content, but the law is sync these exact verified bytes. Fix: exclude it in rsync, or write the report outside dist.
- 2026-12-11T04:09:57Z status=decision-pending by=burndown note=to_x0:charter_deploy_re-verify_writes_sealed-report.json_into_rsynced_tree_fix

### DW-132: core/recorder.ts states the opposite capture alignment from the shipped loop, and replayer.ts cites it as if agreeing
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-06.md | severity: low | fix-risk: low | footprint: in-epic
- evidence: core/recorder.ts:17-20 (the kernel orders the recorder system FIRST, capture runs before every sim-tick) vs core/loop.ts:129-131 (kernel systems run last, AD-23 fixed order); core/contract/replayer.ts:13-19 describes the production order while citing recorder.ts:16-23
- 2026-12-06T14:32:29Z status=routed owner=burndown by=retro note=Epic-3 retro seam-B LOW, the comment-truth class three Epic-3 CR passes filed against. The consequences coincide today via the one-tick write-consume offset, and loop.test AC7(v) pins systems-last. Fix: correct the recorder header; a leg pinning capture-before-tick would be the wrong fix.
- 2026-12-11T04:09:53Z owner=4-1-vendor-the-table-set-and-wrap-it-the-contract-wraps-foreign by=burndown note=epic4_gate_overflow_bullets_written_in_4.1

### DW-133: SM-5 floor decided by the owner (N=1 fresh unaided visitor within 30 days of public launch) but not landed anywhere: core/tuning.ts carries no visitor-floor row and core/tuning.test.ts pins its absence
- source: _bmad-output/implementation-artifacts/cycle-log-epic-3.md | severity: low | fix-risk: low | footprint: in-epic
- evidence: docs/l3-room-walk.md:116-125 is the seat own landing recipe (the N lands in core/tuning.ts as ONE named row with the counting posture restated); core/tuning.test.ts pins the row absence today; the owner answer is inbox U-16 at 2026-12-06T18:19:04Z#53 by=owner via=attended, logged as owner_decision in this cycle log
- 2026-12-06T18:19:50Z status=routed owner=burndown by=attended note=Owner answered U-16 while walking blockers. Fix: add the named tuning rows (floor value and window in days) to core/tuning.ts with the counting posture in the header comment, flip the absence pin in core/tuning.test.ts to a presence-and-value pin using literal expected values, and cite the answer_ref in the comment. Do NOT hand-edit SPEC.md:147 — the OQ-11 text sync belongs to DW-134 and its owning skill.
- 2026-12-11T04:09:57Z status=decision-pending by=burndown note=to_x0:owner_schedule_SM-5_measurement_floor_decided_no_witness_path

### DW-134: SM-5 has no measurement surface at all, and its OQ-11 wording is not measurable as written: nothing counts aggregate visitors anywhere, and access logs cannot establish heard-about-it and walked-in-unaided
- source: _bmad-output/implementation-artifacts/cycle-log-epic-3.md | severity: med | fix-risk: med | footprint: cross-epic
- evidence: SPEC.md:147 carries the floor wording; greps for access-log, visitor-count and unaided across docs/, tools/, deploy/ and core/ return only docs/l3-room-walk.md re-quoting OQ-11; deploy/ ships the nginx config with no log-analysis leg; the shipped bundle is sealed (no referrer surface, ci/sealed-check.mjs PRIMITIVES) and NFR-5 bans PII, so per-visitor tracking is not an available fix either
- 2026-12-06T18:19:50Z status=routed owner=burndown by=attended note=Filed while walking U-16 at the owner request; the defect is independent of the N value (N is now decided at 1 per 30 days post-launch). Two ordered fixes: (1) an owning-skill pass (bmad-spec or bmad-correct-course) restates the floor in terms a log can answer — e.g. aggregate daily distinct salted-source counts excluding known-owner traffic, with unaided arrival recorded as a post-launch human check rather than a log claim; (2) a leg or scheduled job producing that count with no per-visitor storage. Planning artifacts are never hand-edited, so (1) must go through the skill.
- 2026-12-11T04:09:57Z status=decision-pending by=burndown note=to_x0:charter_SM-5_measurement_surface_or_reword_OQ-11_product_call

### DW-135: pipeline-init was never built: it is one of the five Game Factory skills the spine seeds, and Story 3.9 AC presumes it while epics.md says the five are built by M2 first pipeline run - which IS 3.9 own run (circular given)
- source: _bmad-output/implementation-artifacts/cycle-log-epic-3.md | severity: high | fix-risk: low | footprint: in-epic
- evidence: ls .claude/skills shows four of the five (metadata, contract-test, health-check, registration) and no pipeline* entry; ARCHITECTURE-SPINE.md:306 seeds .claude/skills as the 5 Game Factory skills; epics.md:120 lists all five as built as part of M2 first pipeline run with pipeline-init described as the entry orchestrator; epics.md:699 and :704 make it a Given in Story 3.9 AC1; no ledger row names the gap (grep pipeline returns only prose and owner keys)
- 2026-12-06T18:26:16Z status=routed owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2-and-the-ro by=attended note=Filed at the owner request while walking U-26: the owner chose the sequential-truth route (land 3.9, then merge), and this is that route blocking first step. Two readings, both needing an owner or skill ruling rather than a lead improvisation: (a) 3.9 builds pipeline-init as its first unit and only then invokes it - epics.md:120 supports this, and the four sibling skills prove the run is allowed to author product skills under .claude/skills; (b) 3.9 AC1 is re-worded through the owning skill to compose the existing bmad-spec, bmad-prd and bmad-create-epics-and-stories skills with a thin game-specific stamping leg. epics.md is a planning artifact: never hand-edit. Note the AC circularity is real either way - the story that consumes the skill is the story that must create it.
- 2026-12-06T18:40:03Z owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2-and-the-ro by=attended note=owner ruling via attended session: 3.9 unit 1 authors the pipeline-init skill, then invokes it; plan and spec must name the skill as a deliverable and keep the AC circularity visible for review; not hand-editing epics.md
- 2026-12-07T00:37:14Z owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2 by=correct-course-2026-12-06 note=same key rename as DW-83: the pipeline-init circularity stays owned by the narrowed 3.9 (owner ruling 2026-12-06 - author the fifth thin skill in 3.9 unit 1, then invoke it). No status change.
- 2026-12-07T16:25:34Z status=resolved-by:3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2 by=adjudication note=DELIVERED: .claude/skills/pipeline-init/SKILL.md is the fifth thin Game Factory skill (frontmatter only, zero gate logic), pinned by ci/ci-config.test.ts thinness legs (18/18) which refuse any gate-script name inside it - the lead's witness added a ci/l1-gate.mjs line and the pin reddened. The declared circularity is closed: the story that consumes the skill authored it.

### DW-136: dialogue CONSUMPTION machinery deliberately not built in 3.9: gen-registry embedding/validation of games/galaga/assets/dialogue.json, the kernel dialogue stage, and room-level handoff scripts are Story 3.17's; 3.9 authors the asset only
- source: spec-3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2.md (frontmatter deferred) | severity: low | fix-risk: med | footprint: out-of-footprint
- evidence: games/galaga/assets/dialogue.json exists (authored); no consumer in 3.9; a malformed dialogue tree would first redden at 3.17's AD-24 membership leg
- 2026-12-07T12:04:18Z status=routed owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2 by=harvest note=owner split 2026-12-06 put consumption in 3-17; re-own to the 3-17 key at this story's adjudication - asset done, consumer not
- 2026-12-07T16:25:11Z status=routed owner=3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti by=adjudication note=residual restated: 3.9 AUTHORED games/galaga/assets/dialogue.json (keyed on emitted/canonical event types, incl. gameover) and pinned it unconsumed (admission-census-qa AC5). What 3.17 owes: gen-registry embedding/validation of the asset, the kernel dialogue stage, and Patron handoff scripts. Re-owned to the room-voices story the owner's split created.
- 2026-12-10T17:55:00Z 2026-12-10T17:55:00Z status=resolved-by:3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti by=adjudication note=3.17 DELIVERED the owed consumption machinery, CR-verified cold at source: gen-registry verbatim embedding + validation (sorted keys, reserved handoff keys refused, absent-means-no-block), kernel dialogue stage core/patrons/dialogue.ts (occurrence rotation, feed-time counter advance, drain order), Patron handoff scripts in scheduler/surfaces with HANDOFF_TEXTS membership (boot B occurrence-0 pair order GREEN); witnesses: boot A/B/C green + plant P1 named-red (dialogue.ts fallback) + admission-census-qa AC5; residual empty

### DW-137: per-card card-font L2 leg executes only in the scheduled room-regression workflow, never in the push-CI legs: the per-card lettering law is unguarded by push CI
- source: spec-3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2.md (frontmatter deferred) | severity: med | fix-risk: low | footprint: in-epic
- evidence: tools/l2-audit.mjs card-font leg green in the full 27-leg audit at BUNDLE_REF af71a678; .github/workflows/ci.yml carries no L2 leg; deferred by review finding VG1
- 2026-12-07T12:04:18Z status=routed owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2 by=harvest note=lead call: add one L2 leg to ci.yml or accept the scheduled-only posture; pre-existing coverage posture, not a 3.9 defect
- 2026-12-07T16:25:12Z status=routed owner=burndown by=adjudication note=residual: the per-card card-font L2 leg (tools/l2-audit.mjs, repaired to per-card law this story) runs only in room-regression-scheduled.yml - push CI carries no L2 leg. Disposition needed: add one leg to ci.yml or accept the scheduled-only posture in writing.
- 2026-12-11T04:09:55Z owner=4-4-the-dead-machine-law-holds-in-the-museum by=burndown note=epic4_gate_overflow_bullets_written_in_4.4

### DW-138: candidate tier is never constructed for --op removed (the ladder op set is registered/refurbished), so that generator posture is unexercised and unreachable from the ladder
- source: spec-3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2.md (frontmatter deferred) | severity: low | fix-risk: low | footprint: in-story
- evidence: tools/candidate-row.mjs + tools/gen-registry.mjs op posture; reviewer's own disposition deferred it (finding VG3)
- 2026-12-07T12:04:18Z status=routed owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2 by=harvest note=settle when an op outside registered/refurbished is ever needed, or make it terminal as unreachable-by-design
- 2026-12-07T16:25:12Z status=routed owner=burndown by=adjudication note=residual: tools/candidate-row.mjs CANDIDATE_OPS declares registered/refurbished/removed but the ladder's op set is registered/refurbished, so the removed posture is unexercised. Decide: terminal as unreachable-by-design, or one fixture leg exercising it.
- 2026-12-11T04:09:54Z owner=4-2-batch-registration-and-the-pinball-corner-the-roster-is-a-le by=burndown note=epic4_gate_overflow_ledger_only_routed_story_max_reached_on_4.2

### DW-139: spec-galaga SPEC/research describe extra-ship bonus thresholds the galaga sim does not implement and the spec's Non-goals do not exclude them: planning artifact and sim disagree
- source: spec-3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2.md (frontmatter deferred) | severity: med | fix-risk: low | footprint: out-of-footprint
- evidence: _bmad-output/specs/spec-galaga/ vs games/galaga/sim/world.js; deferred by review finding BH3
- 2026-12-07T12:04:18Z status=routed owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2 by=harvest note=project policy forbids hand-editing _bmad-output/ - fix through the owning BMad skill (bmad-spec on spec-galaga), never by editing the sim to match prose
- 2026-12-07T16:25:12Z status=routed owner=burndown by=adjudication note=residual: _bmad-output/specs/spec-galaga/ prose promises extra-ship bonus thresholds games/galaga/sim/world.js does not implement and its Non-goals do not exclude them. Fix is a planning-artifact change through bmad-spec (project policy forbids hand-editing _bmad-output/); the sim must not be bent to match prose.
- 2026-12-11T04:09:58Z status=decision-pending by=burndown note=to_x0:owner_wording_fix_spec-galaga_extra-ship_thresholds_planning_artifact

### DW-140: manifest buildRef stamps a commit that never contains the manifest itself (galaga stamps 55c35b0; moon-patrol precedent: buildRef 15749fb2 stamped inside d95d9d9) - pre-existing stamp law
- source: spec-3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2.md (frontmatter deferred) | severity: med | fix-risk: high | footprint: out-of-footprint
- evidence: games/galaga/manifest.json buildRef; moon-patrol precedent in the same file's history; deferred by review findings BH4+I5
- 2026-12-07T12:04:18Z status=routed owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2 by=harvest note=changing the convention is history-wide (every manifestRef/BUNDLE_REF chain); needs a spine-level ruling via bmad-architecture, not an in-story patch
- 2026-12-07T16:25:13Z status=routed owner=burndown by=adjudication note=residual: manifest buildRef names a commit that never contains the manifest (galaga 55c35b0, moon-patrol precedent 15749fb2 inside d95d9d9). Convention change is history-wide over the manifestRef/BUNDLE_REF chain -> needs a bmad-architecture ruling, not an in-story patch.
- 2026-12-11T04:09:54Z owner=4-1-vendor-the-table-set-and-wrap-it-the-contract-wraps-foreign by=burndown note=epic4_gate_overflow_bullets_written_in_4.1

### DW-141: DW-90 union seat-keys stay CARD-level only: galaga has no kernel SEAT_KEYS row, so core/main.ts seat-track wiring skips it and galaga cabinets keep the plain 1.4 coin-door law - the seat-keys.ts header promise that 3.9 decides the binding home is unmet at the runtime tier
- source: spec-3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2.md (frontmatter deferred) | severity: med | fix-risk: med | footprint: out-of-footprint
- evidence: core/input/seat-keys.ts header + core/main.ts seat-track wiring; the smallest fix adds a Core row, which this story's zero-Core-edits-during-admission clause forbids; deferred by review finding I3
- 2026-12-07T12:04:19Z status=decision-pending owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2 by=harvest note=needs an owner ruling on the DW-90/DW-28 kernel seat-binding home; surfaced to the owner at dev_complete, not decided by the stage
- 2026-12-07T16:25:13Z status=decision-pending owner=burndown by=adjudication note=Epic-3 decision-sheet item: galaga has no kernel SEAT_KEYS row, so core/main.ts seat-track wiring skips it and galaga cabinets keep the plain 1.4 coin-door law; the core/input/seat-keys.ts header's '3.9 decides the binding home' is unmet at runtime. The smallest fix is a Core row, forbidden by 3.9's zero-Core-edits-during-admission clause. Ruling wanted: the DW-90/DW-28 kernel seat-binding home. Surfaced to the owner at dev_complete.
- 2026-12-07T17:46:34Z by=spec_gate note=Story 3.17's spec gate probed this dependency and cleared it for itself: the figure presenter poses from playPoseFor(volumeId) (core/patrons/presenter.ts:114-116) and never reads a key binding, and 3.17 adds no SEAT_KEYS row, so nothing in that story waits on the ruling. Status left decision-pending on purpose - the DW-90/DW-28 seat-binding HOME is still the owner's call at the decision sheet; tools/gen-cards.mjs:195-207 (each card's one CONTROLS source) is where an added row actually bites, not the seat-controls legend pin (codesOf de-dupes at :241-245).
- 2026-12-11T04:10:00Z status=decision-pending owner=burndown by=unattended note=inbox=U-28

### DW-142: ledger-append's generated/ snapshot-restore has no signal leg: a SIGINT/SIGTERM killed real append leaves generated/ half-regenerated until the next append restores
- source: spec-3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2 | severity: low | fix-risk: low | footprint: in-story
- evidence: tools/ledger-append.mjs snapshots generated/ (:234) and restores in finally (:247-248), proven by ledger-append.test.ts for clean exits and thrown errors, but the parent process registers no process.on SIGINT/SIGTERM handler, so a signal-killed ladder can leave the half-written census on disk between runs
- 2026-12-07T15:51:37Z status=wontfix-accepted owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2 by=cr note=reopen_if=generated/ is found holding candidate-census bytes at a clean checkout with no matching ledger row (drift trio reds outside an in-flight append) or the ladder is ever run unattended where signals arrive - then add parent signal handlers that run restoreGeneratedDir before exit

### DW-143: sprint_plan.py generate --set folds a long story key's value onto the next line, and the command's sanctioned TRACKER_READ awk idiom then reads that story's status as empty
- source: lead spec-gate observation (Story 3.17, key 3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti) | severity: low | fix-risk: low | footprint: out-of-footprint
- evidence: sprint-status.yaml:78-82 reads '3-17-...: ' then an indented 'ready-for-dev' on its own line (the dumper wraps past ~80 columns; keys are otherwise truncated to 60, so only this key trips it). SPRINT_PLAN status/validate parse it correctly (counts ready-for-dev=1, valid=true) but TRACKER_READ prints the status as empty, and any grep-based per-story read does the same.
- 2026-12-07T17:48:01Z status=routed owner=burndown by=lead note=Bites resume (Resume Semantics step 2 uses TRACKER_READ for per-story states) and the code-review skill's sprint-status scan. A workaround inside this repo is a read-side one (prefer SPRINT_PLAN status, or match the continuation line); the writer itself is a kit file, not project code, so a project patch is the wrong home. Until it is fixed, verify every long-keyed story's status with SPRINT_PLAN status rather than the awk idiom.
- 2026-12-11T04:09:58Z status=decision-pending by=burndown note=to_x0:owner_kit-tool_fix_sprint_plan_generate--set_long-key_line_wrap

### DW-144: a wedged headless Chrome can park the CI gate indefinitely: tools/browser/cdp.mjs connect() has no socket-open timeout and send() bounds an in-flight command only by socket close/error, and ci.yml declares no timeout-minutes
- source: lead CI-gate investigation at the Story 3.9 head (cancelled run 47872792173 attempt 1) | severity: med | fix-risk: low | footprint: out-of-footprint
- evidence: tools/browser/cdp.mjs:14-20 (connect resolves/rejects only on open/error - no timer) and :78-89 (pending ids reject on close/error via :28-34, but a browser that is alive-and-wedged never closes the socket, so the id is stranded forever); .github/workflows/ci.yml declares no timeout-minutes, so the only backstop is the runner default. Evidence: run 47872792173 attempt 1 - last test line 17:02:35Z, no output until the lead cancelled at 17:51Z, cleanup killed chrome pids 10019/10245/10829.
- 2026-12-07T17:54:30Z status=routed owner=burndown by=lead note=Two candidate homes, both cheap and neither in 3.17's footprint: a socket-open timeout plus a per-command response deadline in tools/browser/cdp.mjs, and timeout-minutes on the gate job. The hang, not the red, is what costs the runner and the lead an hour. Fix through the burn-down story so the CI-leg posture is decided once, with DW-137 (push CI carries no L2 leg) in the same sitting.
- 2026-12-07T21:51:02Z status=resolved-by:3.9 by=lead note=Half 1 LANDED in the Story 3.9 CI rework (iteration 1): tools/browser/cdp.mjs now exports CONNECT_OPEN_TIMEOUT_MS=15_000 (socket-open deadline, closes the half-dial and names the url) and RESPONSE_TIMEOUT_MS=120_000 (per-command response deadline reddening with the command named), evaluate() forwards a per-call ceiling, every arm clears its timer; pinned both directions in tools/browser/cdp.test.ts and sized from the entry law. Half 2 (ci.yml timeout-minutes) did NOT land: the lead declined to edit .github/ without the owner's ruling — carried as the entry filed alongside this trailer.

### DW-145: the push-CI gate job still declares no timeout-minutes: with the CDP client now bounded the wedge reddens in seconds, but a hung leg that is not CDP-side (a stalled vite server, a wedged npm ci, a Chrome that never exits) can still hold the job to the runner 6 h default
- source: lead CI-gate investigation at the Story 3.9 head (the ci.yml half of DW-144, which the 3.9 rework deliberately did not touch) | severity: med | fix-risk: low | footprint: out-of-footprint
- evidence: .github/workflows/ci.yml declares no timeout-minutes on any job (checked at bc8eaad and at the 3.9 rework head); tools/browser/cdp.mjs CONNECT_OPEN_TIMEOUT_MS/RESPONSE_TIMEOUT_MS bound only the CDP tier; cancelled run 47872792173 attempts 1 and 2 spent 49 min and 30 min inside Run npm test
- 2026-12-07T21:51:23Z status=escalated owner=burndown by=lead note=Needs the owner ruling: adding timeout-minutes changes gate posture (a slow-but-legitimate leg would read timed_out instead of running), so decide it once alongside DW-137 (push-CI has no L2 leg)
- 2026-12-08T06:11:47Z occurrence=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2
- 2026-12-11T04:10:00Z status=decision-pending owner=burndown by=unattended note=inbox=U-29
- 2026-12-11T11:11:51Z occurrence=3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti

### DW-146: 120 s CDP per-command ceiling is not linked to the 90 s real-browser leg budgets: a second wedge mid-leg would still time that leg out anonymously instead of naming the command
- source: spec-3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2 | severity: low | fix-risk: low | footprint: in-story
- evidence: cdp-qa wedged/killed legs ride timeout 90_000 while default-capped send() runs 120 s; only a double-wedge reaches it, today no leg sits exposed
- 2026-12-07T23:14:15Z status=wontfix-accepted owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2 by=cr note=reopen_if=a cdp-qa real-browser leg reds as test timed out while a send() deadline would have named the command

### DW-147: allowance asymmetry: tools/l2-audit.mjs AUDIT_*_WAIT_MS and tools/report-loop-qa.test.ts LOOP_QA_RUNWAY_WAIT_MS still bound the same 240-cycle/occupancy predicates that wake-room-qa re-anchored to 384 s / 96 s
- source: 3-9-implement-4 | severity: med | fix-risk: med | footprint: tools/l2-audit.mjs + tools/report-loop-qa.test.ts
- evidence: at the pinned RUNNER_CLASS_MIN_TICKS_PER_SEC=2.5 floor a 240-tick runway needs >=96 s, so a 60 s in-page bound is under-provisioned in principle; those legs stayed runner-green in run 47951715471 because their rows were already mature when the wait began (only wake-room-qa's gated-launch leg starts a fresh clock)
- 2026-12-08T04:22:50Z status=routed owner=burndown by=harvest note=settles on evidence, not code: the CI rerun under the cap-1 browser tier (run 47951715471's successor) plus ONE scheduled room-regression run. If either reddens, the fix direction is moving those waits node-side with budgets from tools/runner-clock.mjs (the iteration-2 idiom). Re-open the 3.9 spec only on a red, not on the asymmetry itself.
- 2026-12-08T06:11:48Z occurrence=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2
- 2026-12-08T10:58:20Z occurrence=ci-run-48041876816 by=ci_gate note=the CI-rerun half of the settling witness arrived GREEN (cap-1-everywhere posture; l2-audit and report-loop 60s-budget legs stayed green incl. executed real-browser smoke); the scheduled room-regression half still open
- 2026-12-11T04:09:51Z owner=3-18-epic-3-burn-down-round-2 by=burndown note=chartered_in_story_3.18_round2

### DW-148: AGENTS.md 'Running and verifying' still documents the flat node --test glob census; npm test is now the two-phase orchestrator (headless census first, browser-QA tier capped at max(1,floor(cores/4)))
- source: 3-9-implement-4 | severity: low | fix-risk: low | footprint: AGENTS.md 'Running and verifying'
- evidence: tools/run-tests.mjs docstring is the accurate text; the census is now 108 test files = 101 headless + 7 browser-tier, and the agent-facing run contract in AGENTS.md names a command that no longer exists
- 2026-12-08T04:23:05Z status=routed owner=burndown by=harvest note=AGENTS.md is a root file and the owner applies root-file edits on the lead's order (owner ruling earlier in this epic) — the lead will put the one-line replacement on the epic-close decision sheet rather than edit it. Not a defect: a documentation-drift row.
- 2026-12-08T06:11:48Z occurrence=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2
- 2026-12-08T10:02:26Z status=routed owner=burndown by=cr note=iter-3 cap now CONSTANT 1 at every core count (entry formula stale); AGENTS.md text must read current run-tests.mjs docstring
- 2026-12-08T10:02:26Z occurrence=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2 note=cap-1 npm test wall ~10min may exceed the 10-min foreground cap — record the batch guidance in the run contract
- 2026-12-11T04:09:58Z status=decision-pending by=burndown note=to_x0:owner_AGENTS.md_gate-row_update_to_phased_npm_test_AGENTS_owner_only

### DW-149: npm test positional args ride BOTH phases ahead of the phase file lists, so a named browser-tier file also runs once in the uncapped headless phase (double-run for that file, and its live room shares the tier cap's cores from the wrong phase)
- source: spec-3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2 | severity: low | fix-risk: med | footprint: in-story
- evidence: main() passes process.argv.slice(2) verbatim into every phaseSpawnArgs call (tools/run-tests.mjs); npm test -- tools/wake-room-qa.test.ts would run that suite once in the headless phase at the core-count cap and again in the capped browser tier
- 2026-12-08T06:12:12Z status=wontfix-accepted owner=3-9-game-2-end-to-end-the-pipeline-proves-itself-sm-2 by=cr note=not a two-way door: the fix is splitting positionals by tier in main() plus a pin (new machinery, no witnessed harm today); the repo contract runs single files via direct node --test <file>. reopen_if=a CI or dev npm-test spawn log shows a live-room (chrome.mjs-importing) suite running inside the headless phase, or a positional double-run is observed

### DW-150: l2-audit-qa launch-failure-grammar leg orphans CalculatorApp.exe windows on Windows: the calc.exe stub activates the UWP CalculatorApp OUTSIDE the spawned audit process tree, so the audit's own child-kill cannot reach it; every green run of the leg on a Windows dev box leaves a calculator window open
- source: tools/l2-audit-qa.test.ts:70 (lead smoke-forensics 12-08) | severity: low | fix-risk: low | footprint: out-of-story
- evidence: taskkill found 4 orphan CalculatorApp.exe instances at ~37 MB each during the 2026-12-08 memory-pressure forensics; the leg sets ARCADE_CHROME/ARCADE_EDGE=C:\Windows\System32\calc.exe to witness the exits-before-DevToolsActivePort red path; the UWP activation is not a descendant of the spawned audit child, so it survives cleanup
- 2026-12-08T06:28:35Z status=routed owner=burndown by=lead note=fix candidate: swap the fixture exe for one that exits immediately WITHOUT activating a UWP app (e.g. whoami.exe) - same witnessed semantics (path exists, launches, publishes no port, audit reddens exit 1), no orphan window; the leg is Windows-only-visible (on the Linux CI runner the path is absent and the browser-miss arm runs instead, so CI never shows the leak). This leak also fed the memory pressure that reaped the Story 3.9 smoke run. Not re-opened into 3.9's rework: the leg is 3.14-owned and outside the iteration-2 footprint
- 2026-12-08T06:54:09Z occurrence=3.9 smoke3+smoke4 2026-12-08: two further CalculatorApp.exe orphans (each ~35-70 MB) reappeared after each full-suite run and were killed by the lead; leak fires once per l2-audit-qa run on Windows, confirmed
- 2026-12-11T04:09:55Z owner=4-4-the-dead-machine-law-holds-in-the-museum by=burndown note=epic4_gate_overflow_bullets_written_in_4.4

### DW-151: l2-audit-qa hermetic-posture arm's failure message interpolates a.stderr/a.b code but the spawnAudit result exposes .err/.out/.code - on red it prints 'undefined' and hides the audit's stderr, costing a manual repro session to classify (2026-12-08 3.9 smoke forensics)
- source: tools/l2-audit-qa.test.ts:53-54 (lead smoke-forensics 12-08) | severity: low | fix-risk: low | footprint: out-of-story
- evidence: assertion output: 'audit A must go green concurrently / undefined' while gui-arms in the same file correctly use .err; reproduced locally: manual concurrent audit pair went GREEN (26.4/26.2 fps) so the red was a floor-margin framerate leg whose reason the message swallowed
- 2026-12-08T06:54:29Z status=routed owner=burndown by=lead note=fix candidate: use the same result shape the grammar arms already use (.err) in the two hermetic assertions; footprint is tiny, but the file is 3.14-era and outside 3.9's delivered diff - not reopened into this story
- 2026-12-11T04:09:55Z owner=4-4-the-dead-machine-law-holds-in-the-museum by=burndown note=epic4_gate_overflow_bullets_written_in_4.4

### DW-152: Residual framerate margin inside the l2-audit-qa hermetic-posture arm: that arm's own law runs two CONCURRENT full-CLI audits inside one suite, and the smoke discriminator records that exact shape holding only 26.2-26.4 fps against FRAMERATE_FLOOR_FPS=24 on an idle box; iteration 3 closed the census-load half (tier cap 1 at every core count) and the settle half (FRAMERATE_WARMUP_MS discard) and the arm went GREEN in the cap-1 tier runs, but the structural ~2 fps margin stands; settling it is an owner call between the tuning-row seat (DW-104) and the hermetic concurrency law itself (DW-151's file)
- source: spec-3-9 frontmatter deferred (implement-5, rework iteration 3) | severity: medium | fix-risk: medium | footprint: out-of-story
- evidence: manual concurrent repro of the arm shape GREEN at 26.4/26.2 fps idle (DW-104 occurrences record 19.7/23.0/21.1 fps under co-scheduling); arm GREEN in iteration-3 cap-1 in-suite runs; assertions not rerollable inside the story (3.14-era file outside the delivered diff)
- 2026-12-08T08:46:20Z status=routed owner=burndown by=lead note=decision-sheet candidate, not a code task: rerolling the DW-104 row or relaxing the two-audit concurrency law are both owner/DW-151-area seats; the settling witness is the CI rerun under cap-1-everywhere plus one scheduled room-regression run - re-open this entry only if the hermetic arm reddens again with BOTH iteration-3 fixes in; related one-liner for the ceiling-walk seat: the new performance.now-plus-named-constant in-page posture sits outside both Date.now-keyed walk arms, bounded by DW-144 per-command deadline - grammar note at the walk's next touch, not a new mechanism
- 2026-12-11T04:09:55Z owner=4-4-the-dead-machine-law-holds-in-the-museum by=burndown note=epic4_gate_overflow_bullets_written_in_4.4

### DW-153: dev-box flake: headless Chrome on this Windows box intermittently loses WebGL — boot throws at renderer construction and main.ts shows its 3D-support failure block ('Needs a modern desktop browser with 3D support'), reding boot-tier QA legs; environment class: boot A GREEN between two boot B reds on the same head/box, gpu-recent-crash-count=1 in the wedged tree, shared tools/browser/chrome.mjs carries NO GL args, and the same legs run GREEN on the GPU-less CI runner class at a8f2934
- source: 3-17 QA boot B forensics (lead classification 2026-12-09) | severity: low | fix-risk: low | footprint: out-of-story
- evidence: boot B red at 32.5s (strike1 under the bootRoom leak) and 65.5s (strike2 clean-exit, page-text diagnostic); boot A green 389s 25 min later same head; CI browser tier 38/38 green at a8f2934 (no-GPU runner => software GL native)
- 2026-12-09T22:53:02Z status=routed owner=burndown by=lead note=class=flake/environment with open entry per the classification law; mitigation in use: QA suite-side software-GL launch args (--disable-gpu --use-gl=angle --use-angle=swiftshader) matching the CI class; if boot-tier arms on THIS box red with the 3D block again, append occurrence here, do not re-classify from scratch; permanent fix candidate (box-level GPU driver stability or chrome.mjs GL posture) is an owner/env decision, not a story task
- 2026-12-10T16:19:12Z 2026-12-10T16:19:12Z occurrence=4 story=3-17-qa phase=P3a-plant default-GL attempt1 boot-phase 3D block at 65s (page text shows the 3D-support failure block); no re-classification per entry law; mitigation=retry attempt-2 default-GL launched immediately, stage continued; NOTE the prior WRAP_EXIT=124 on the SW-GL@1280x900 P3a attempt is NOT a DW-153 occurrence (wrapper budget event, GL not lost — all earlier arms passed that leg)
- 2026-12-10T16:37:48Z 2026-12-10T16:37:47Z occurrence=5 story=3-17-qa phase=P5-plant bootC-attempt1 boot-phase 3D block (page text 3D-support failure block); occurrence count now 5 (3 boot-arm + 2 plant-leg), all same boot-phase signature; retry attempt-2 gave the named :614 plant red at default GL ~10 s; no re-classification per entry law
- 2026-12-10T17:05:38Z 2026-12-10T17:05:38Z occurrence=6-9 batched story=3-17-qa phase=census-1 arg-free: boot B arm @63s + l2-audit 'stale env override' @20s + l2-audit 'executed smoke' @20s + report-loop-qa '3.13 loop browser tier' @33s — FOUR boot-phase 3D-block reds in ONE census (occurrences now 9 total); same page-text signature each; interleaved-health signature preserved WITHIN the run (boot A GREEN 392s + boot C GREEN 68.6s same census, tier membership proven); stance: fresh full-census re-run at fresh_check after the re-anchor rework; shipping-class evidence fallback = CI browser-tier green (precedent a8f2934)
- 2026-12-10T23:55:54Z 2026-12-10T23:55:54Z occurrence=10-13 batched story=3-17-qa phase=fresh-census-1: boot A 65.5s boot-block signature (occ10) + l2-audit hermetic-pair WebGLRenderer-construct throw (occ11); NEW SYMPTOM branch recorded: wake-room-qa (Story 3.14) DW-35 second-arm webglcontextlost + replay-purity AC4(i) reddened mid-run (occ12-13) — same box GPU instability surfacing as spontaneous CONTEXT-LOST rather than boot block; both arms test GPU-state continuity so real instability reddens them by design; classification law honored: first occurrence this head + interleaved GL-failure evidence in-run = environment presumption, narrowed re-runs buwiscl3f to confirm; census also WEDGED at next leg (6h idle, lead-killed 23:50Z, sweep clean)
- 2026-12-11T02:40:14Z 2026-12-11T02:40:14Z occurrence=14-18 batched story=3-17-qa phase=narrow-rerun+foreground: boot A red-again (occ14) then GREEN on third bounded attempt (392 s) = intermittent boot-block confirmed NOT story; wake arms red again (occ15-16) with CI-runner GREEN precedent; wake runner HUNG post-evidence (wedge #2, lead-killed); l2 executed-smoke (occ17) + l2-audit-qa hermetic (occ18) + stale-env RED all carry the same boot-block signature while planted-failure legs go GREEN; NEW PHYSICAL WITNESS chrome --gpu-recent-crash-count=3/2 on the QA browser trees
- 2026-12-11T04:09:58Z status=decision-pending by=burndown note=to_x0:owner_posture_on_box_GPU_flake_occ1-19_two_symptoms_plus_gpu-recent-crash-count_witness

### DW-154: Banter sign pose leaves 0.51 m of opaque paper unsupported beside the Cabinet and overlaps the Instruction Card's upper-right lettering band by a 0.10 x 0.42 m strip
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-10.md | severity: high | fix-risk: low | footprint: in-epic
- evidence: core/room/banter-signs.ts:70-71,82,95 (sheet 0.66x0.42, rightShift = coinDoor.width/2 + GAP 0.02 + sheetWidth/2 = 0.48 -> span 0.150..0.810 m right of body centre; body ends 0.300 per core/room/cabinets.ts:74); card 0.5 wide centred on door centre (core/room/cards.ts:25) spans -0.25..+0.25 -> overlap 0.15..0.25; opaque MeshStandardMaterial sheet mounted proud (core/main.ts:916-933, standoff banter-signs.ts:78 vs scene.ts:182 CARD_FRONT_STANDOFF); banter-signs.test.ts:74-96 re-derives the SAME arithmetic - no containment gate anywhere; lens geometry repro at both busy placements, lead-verified constants
- 2026-12-10T09:16:49Z status=routed owner=burndown by=retro note=Epic-3 retro re-run seam-E HIGH. Minimal fix: a containment law (sheet span within body extent, or an explicit mount point) plus paper-vs-card disjointness, and a leg planting the check; the spec pass-3 accepted the overhang as an L3-eye question but never gauged the paper-vs-card occlusion (AD-24/FR-9 readable-rules law).
- 2026-12-11T04:09:51Z owner=3-18-epic-3-burn-down-round-2 by=burndown note=chartered_in_story_3.18_round2
- 2026-12-11T16:16:02Z status=routed owner=3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti by=lead note=re-owned from 3-18 for the pick-up: the banter-sign code it fixes (core/room/banter-signs.ts) sits on the 3-17 set-aside patch, absent from the branch head ee0c3aa — fixing it on this head is impossible; fix rides the 3-17 pick-up

### DW-155: isBrowserTierSource is a single-hop chrome.mjs-import regex: a suite driving a live room through a shared wrapper module or dynamic import lands in the uncapped headless phase with every tier pin green
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-10.md | severity: med | fix-risk: low | footprint: in-epic
- evidence: tools/run-tests.mjs:58-60 (one regex, header law names only the launch-seam import); executed shapes: wrapper import false, dynamic import false, re-export true; tools/run-tests.test.ts:56-72 membership pin names exact members + 3 negatives only; census matches at 96525c1 (7 members, room-voices-qa imports the seam directly) - latent not live; failure class = run 47951715471 (~2.5-3 ticks/s, 19.7/21.1 fps under floor) with every cap/argv/membership leg green
- 2026-12-10T09:16:49Z status=routed owner=burndown by=retro note=Epic-3 retro re-run seam-D MED (the recurring law-wider-than-recognizer shape, third time). Cheapest witness per the file's own over-inclusion-is-safe ruling: also match cdp.mjs importers (verified green-today) and/or a transitive-import membership leg; name the single-hop caveat at the recognizer.
- 2026-12-11T04:09:56Z owner=4-4-the-dead-machine-law-holds-in-the-museum by=burndown note=epic4_gate_overflow_bullets_written_in_4.4

### DW-156: gen-registry dialogue embedding never cross-checks tree keys against the sim's emitted event vocabulary; a typo'd branch is permanently silent and green
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-10.md | severity: low | fix-risk: low | footprint: in-epic
- evidence: tools/gen-registry.mjs:204-266 validates schemaVersion/unknown-fields/reserved handoff keys/non-empty branches but no key-vs-vocabulary check; core/patrons/dialogue.ts:128 branches==null -> silent return; AC5 pins MUST-INCLUDE gameEnded/roundBreak/gameover only (spec-3-17 :59,:235); today galaga matches (games/galaga/sim/index.js:43 raw fx names + gameover triple cover every key in games/galaga/assets/dialogue.json) - drift class
- 2026-12-10T09:16:49Z status=routed owner=burndown by=retro note=Epic-3 retro re-run seam-E LOW. Fix: an admission-time leg probing emitted event types (L1 recorder census or a declared vocab field in the manifest) against tree keys; silent-branch dim stays sized by the fit census.
- 2026-12-11T04:09:59Z status=decision-pending by=burndown note=to_x0:charter_gen-registry_dialogue_keys_vs_emitted_vocabulary_cross-check

### DW-157: L2 banter-signs paint wait is one attract dwell while its sibling patron-figures derives an order-of-magnitude larger arrival budget - safe only via the undocumented FIXED_LEGS ordering
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-10.md | severity: low | fix-risk: low | footprint: in-epic
- evidence: tools/l2-audit.mjs:124 BANTER_PAINT_WAIT_MS = runnerAllowanceMs(ATTRACT_DWELL_TICKS, ATTRACT_DWELL_TICKS) vs :121 patron budget PATRON_ARRIVAL_ODDS_DENOM*(ATTRACT_DWELL_TICKS+PATRON_FIRST_RUN_END_TICKS)+run; safety rides FIXED_LEGS order patron-figures@263 before banter-signs@264 (same-page mid-run events feed lines within one dwell); no leg pins the ordering dependency - a reorder, tier split, or figures-leg stance change reds the wait on slow runner classes
- 2026-12-10T09:16:49Z status=routed owner=burndown by=retro note=Epic-3 retro re-run seam-E LOW. Fix: derive the paint wait from the patron-arrival budget, or pin the leg-order dependency with a leg; runner-clock family.
- 2026-12-11T04:09:56Z owner=4-4-the-dead-machine-law-holds-in-the-museum by=burndown note=epic4_gate_overflow_bullets_written_in_4.4

### DW-158: docs/game-authoring.md still states the pre-3.9 seat-keys law (every declared slot needs its own row; unbound slot = generation refusal) - false since 3.9's union fallback, and galaga is the first committed unrowed winner
- source: _bmad-output/implementation-artifacts/epic-3-retro-2026-12-10.md | severity: low | fix-risk: low | footprint: in-epic
- evidence: docs/game-authoring.md:141,183 (the DW-78 wording, card-honesty clause); tools/gen-cards.mjs:106 unionSeatKeys + :272 seatKeys[id] ?? unionSeatKeys - refuses only a slot NO row binds; core/input/seat-keys.ts:21-24 galaga rides moon-patrol's row; core/main.ts:636-638 skips seat.track() when no own row (the DW-141 posture); next author hand-editing seat-keys.ts to comply breaks the zero-Core-edits admission boundary
- 2026-12-10T09:16:49Z status=routed owner=burndown by=retro note=Epic-3 retro re-run seam-D LOW. AGENTS.md law: where the doc and the spine disagree the doc gets fixed. Reconcile :141/:183 to the union-fallback law without touching DW-141 (seat-binding home stays decision-pending).
- 2026-12-11T04:09:59Z status=decision-pending by=burndown note=to_x0:paired_with_inbox_U-28_seat-keys_ruling_then_doc_reconciliation

### DW-159: room-voices-qa coalesce-bound comment mislabels its own derivation (branch-node count 11+8-1=18) while the arm law is per distinct eventId (10 keys for galaga); the 18 superset bites but the claim overstates the number
- source: CR-3-17-cr-1 story-3-17 | severity: low | fix-risk: low | footprint: in-epic
- evidence: tools/room-voices-qa.test.ts:118-123,570 (GA_DEPTH_BOUND comment + assert message); law is per distinct eventId (galaga 8 tree keys + 2 handoff keys, head-key re-fire); P3a plant observed 332 blew through either bound — no bite lost; CR repro: re-express bound as distinct-key count, leg stays GREEN proving the message overstates
- 2026-12-10T17:54:36Z status=routed owner=burndown by=adjudication note=Story 3.17 CR LOW (claim-vs-code comment honesty). Fix: re-express the bound as distinct-key count or rename the claim to superset; keep the leg green.
- 2026-12-11T04:09:59Z status=decision-pending by=burndown note=to_x0:charter_room-voices-qa_coalesce-bound_comment-honesty_fix_CR_LOW

### DW-160: QA_SWIFTSHADER rig gate is honored by convention only: an ambient env var silently rides the arg-free census with SW-GL args + 15 s DOM rider and nothing reddens — the void-evidence ruling is procedural, not code-enforced
- source: CR-3-17-cr-1 story-3-17 | severity: low | fix-risk: low | footprint: out-of-story
- evidence: tools/room-voices-qa.test.ts:216,339 read env at launch + rider; tools/run-tests.mjs strips only NODE_TEST_CONTEXT from spawn env; CR repro: QA_SWIFTSHADER=1 node tools/run-tests.mjs -> browser tier runs SW-GL, no red anywhere, census shape silently altered
- 2026-12-10T17:54:36Z status=routed owner=burndown by=adjudication note=Story 3.17 CR LOW (census-honesty family). Fix candidates: strip QA_* vars in run-tests.mjs spawn env like NODE_TEST_CONTEXT, or pin GL posture in the rig pass line so a rig-ridden census reddens the membership/tier pin.
- 2026-12-11T04:09:59Z status=decision-pending by=burndown note=to_x0:charter_QA_SWIFTSHADER_census-guard_hardening_census-honesty_family

### DW-161: CI straggler identity unlocalized: the suite holding the npm-test CI step open past its verdicts at a green-boot CI head; rework-2 landed the reap law at every statically confirmed leak seat + named budget kill-lines bound the whole class; instrumented full-suite rerun (Temp/qa-3-17/runt-repro-2.sh shape) needs memory headroom the DW-153 box never held
- source: Story 3.17 implement rework-2 (spec deferred) | severity: med | fix-risk: low | footprint: tools
- evidence: two CI stalls at a8aed41 (~150min and 48.5min, both force-cancelled, no step logs); local repro: verdict->exit linger ~641s pre-fix vs ~0.12s post-fix; run-tests kill arm executed green
- 2026-12-11T09:19:21Z status=routed owner=burndown by=implement note=next_stall_prints_named_kill_line; rerun_instrumented_on_headroom_box
- 2026-12-11T11:01:33Z status=routed by=lead note=identity_LOCALIZED_ci-run-48755334669=tools/room-voices-qa.test.ts ran-1408622ms-cancelled (3.17 own browser suite, never-settled await on Linux CI); budget law honored (step ended exit-2 no stall); named-kill-line FAILED on Linux (status===null dead; test runner traps SIGTERM exits 1) - fix is rework-iter3 scope
- 2026-12-11T11:11:51Z status=routed owner=3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti by=cr note=localized room-voices-qa 1408622ms never-settled await (CI 48755334669); HIGH-1 falsifies kill-line; iter-3 bounds it
- 2026-12-11T15:51:17Z by=lead note=identity_narrowed_ci-run-48796790160-at-1fe3360: boot-ceiling law did NOT bind — ceiling never fired, ZERO subtest legs streamed, boot-A test body never completed in 1394235ms ⇒ hang/cost OUTSIDE the guarded bootRoom awaits (post-boot real-time scheduler legs, or designed CI cost > 1500s phase budget: boot-A CI-wall ~392s ×3 boots + two full real-time Patron runs); the named-kill law itself WORKED (KILLED line fired at budget). Story 3-17 set aside at rework cap 3 — entry rides the set-aside patch, re-owned at pick-up; pick-up fix candidates: phase-budget-vs-suite-cost decision (DW-145/U-29 timeout-minutes adjacency), time-scaled sim legs, or boot-A leg restructure

### DW-162: Boot-reap pin (tools/wake-room-qa.test.ts:614-644) samples an ABSOLUTE handle baseline polluted by preceding live legs unsettled ~800ms TCPServerWrap residue; whole-file green never observed and CI killed the file before the leg ran
- source: spec-3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti.md | severity: med | fix-risk: med | footprint: in-story
- evidence: CI 48755334669: wake-room-qa cancelled mid-file, boot-reap leg never ran; only observed green is --test-name-pattern isolation
- 2026-12-11T11:11:49Z status=routed owner=3-18-epic-3-burn-down-round-2 by=cr note=rework re-review; false-red risk on boot-healthy boxes when the file runs whole; fix: settle-aware relative baseline
- 2026-12-11T16:16:02Z status=routed owner=3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti by=lead note=re-owned from 3-18 for the pick-up: the boot-reap pin it critiques (wake-room-qa boot-reap leg) was added by 3-17 iter-2 and is absent from the branch head (grep boot-reap empty at ee0c3aa); fix rides the 3-17 pick-up

### DW-163: tools/report-loop-qa.test.ts:526-527 finally chain: unguarded await vite.close() before await ing.close() strands the ingest child when vite.close rejects (the leak class rework-2 closed elsewhere)
- source: spec-3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti.md | severity: med | fix-risk: low | footprint: in-story
- evidence: finally order runs vite.close() uncaught before ing.close(); a rejecting close skips the ingest kill and leaves the ChildProcess handle
- 2026-12-11T11:11:49Z status=routed owner=3-18-epic-3-burn-down-round-2 by=cr note=guard vite.close with catch, or close ingest first

### DW-164: budgetFromEnv parseInt prefix-leniency: RUN_TESTS_*_BUDGET_MS 1e6 parses to 1 ms and 900k to 900, contradicting the positive-int-only claim in tools/run-tests.mjs
- source: spec-3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti.md | severity: low | fix-risk: low | footprint: in-story
- evidence: Number.parseInt stops at the first non-digit; a 1 ms budget would kill every browser phase instantly
- 2026-12-11T11:11:50Z status=open owner=3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti by=cr note=two-way door: guard ^[0-9]+$ before parsing; fold into iter-3
- 2026-12-11T13:42:13Z status=resolved-by:3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti by=implement note=fixed-in-iter3 both-sites: ^[0-9]+ gate in exported budgetFromEnv (run-tests knobs) reused by bootCeilingMs; pinned, W-K3 mutation red (1e6 parsed as 1 ms) reverted

### DW-165: run-tests.test.ts kill arm is non-hermetic: it inherits RUN_TESTS_HEADLESS_BUDGET_MS from ambient env (sibling arm :94-95 deletes both knobs) and its attribution regexes hard-code 900000/1500000 instead of the exported constants
- source: spec-3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti.md | severity: low | fix-risk: low | footprint: in-story
- evidence: a box-level headless knob override would silently reshape the kill arm expectations; regex constants drift from the exported budgets
- 2026-12-11T11:11:50Z status=open owner=3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti by=cr note=delete both knobs in the kill arm env; interpolate the exported constants
- 2026-12-11T13:55:25Z status=resolved-by:3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti by=lead note=content-closed-in-iter3 hermetic-both-knobs-deleted+constants-interpolated(:108-113,164-167) confirmed-by iter3-review-acceptance

### DW-166: listen() calls sit outside the close chain: report-loop-qa vite.listen (~253-257) runs after the ingest spawn, facade listen (~291-295) has no error listener (an error event never settles and bypasses closeBootShape); wake-room bootRoom:127-133 has the same pre-listen window
- source: spec-3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti.md | severity: low | fix-risk: low | footprint: in-story
- evidence: a listen error event before the chain is wired strands already-open handles; the never-settled listen promise skips every close path
- 2026-12-11T11:11:50Z status=open owner=3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti by=cr note=register error guards/close chain before the first handle-opening await

### DW-167: No seat closes the CDP WebSocket: tools/cdp.mjs:246 exposes close() but wake-room bootRoom catch, replay-browser-qa finally and report-loop-qa finally never call it, while the boot-reap census counts the Socket kind
- source: spec-3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti.md | severity: low | fix-risk: low | footprint: in-story
- evidence: a held CDP socket keeps the Socket count elevated at baseline capture, the pollution axis of the boot-reap pin
- 2026-12-11T11:11:50Z status=open owner=3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti by=cr note=call cdp.close() in each boot close path

### DW-168: replay-browser-qa/report-loop-qa reap closures are unfalsifiable: no pin and no mutation line (disclosed in spec Verification; the Chrome-boot mutation is blocked on the DW-153 box, not decided)
- source: spec-3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti.md | severity: low | fix-risk: low | footprint: in-story
- evidence: Rule 19: a reap-law closure whose red was never observed is not evidence; the gap is environment-blocked, not adjudicated away
- 2026-12-11T11:11:50Z status=open owner=3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti by=cr note=fold mutation lines when a green CI head exists

### DW-169: HEADLESS_PHASE_BUDGET_MS derivation rests on an admitted inference (legsum≈wall at conc-8); measured CI headless walls 116-125 s leave the inference itself unproven
- source: spec-3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti.md | severity: low | fix-risk: low | footprint: in-story
- evidence: the margin is huge vs measured walls, but the 750 s legsum-to-wall step is inference, per the code comment itself
- 2026-12-11T11:11:50Z status=wontfix-accepted owner=3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti by=cr note=reopen_if=a recorded headless phase elapsed nears 700000 ms

### DW-170: The kill line names the WHOLE tier file list, not the hung suite (suiteNames prints all phase files); attribution overclaims at tier granularity
- source: spec-3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti.md | severity: low | fix-risk: low | footprint: in-story
- evidence: CI 48755334669 localized the straggler from TAP timings, not the kill line; the line alone points at the tier, never the suite
- 2026-12-11T11:11:50Z status=wontfix-accepted owner=3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti by=cr note=reopen_if=the next budget kill hides the hung suite inside the printed tier list

### DW-171: Story 3-17 pick-up inputs: CR k=3 review-layer findings on the set-aside code (no HIGH at head; verification gaps + claim drift): 1) post-ceiling late-handle close branches (room-voices-qa :214/:245-251/:314/:321/:329) witnessed by no leg — a guard-free version keeps all suites green, and a slow-but-alive boot re-opens the DW-161 wedge through the ceiling red path (patch: SLOW_CREATE-style seam + getActiveResourcesInfo baseline, wake-room-qa boot-reap idiom); 2) boot-guard source pin blind to call-form bare awaits (bare await launch(...) / await createServer(...) match nothing) and the >=12 floor sits one below the 13 guard sites; 3) budgetFromEnv accepts values above the effective spawnSync timeout range (kill silently disarms, the unbounded-stall class returns via the knob); 4) killed-class status-null wording branch unpinned (a revert keeps 11/11 green); 5) the tree-only CR in-pass edits sat unrecorded at review time - they now ride the set-aside patch and must be pinned at pick-up; 6) BOTH-knobs-deleted claim vs code (drop headless, override browser) across spec/addendum/DW-165 trailer; 7) stale DW-165 open marker in the spec LOW-2 row vs the resolved-by trailer; 8) the W-H3 recorded 60001 ms figure is stale vs the 120 s leg timeout; 9) BOOT_CEILING_DEFAULT_MS 240000 has no local lower-bound pin (the phase budgets have the DW-144 idiom)
- source: code-review k=3 layers edge+vg+aa (blind died on API timeout, zero findings) | severity: med | fix-risk: med | footprint: small
- evidence: cycle-log review_layer_salvage + review_complete k=3 rows; layer reports verbatim in-session 15:12-15:50Z; all targets sit on set-aside/3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti-1.patch, absent from branch head ee0c3aa
- 2026-12-11T16:24:04Z status=routed owner=3-17-the-room-gains-voices-patron-handoff-authored-banter-diegeti by=lead note=born from CR k=3 salvage at the 3-17 set-aside boundary; fix-risk assessed for the pick-up pass; the 240000-vs-392000 CI-boot split stays a DW-161 reopen_if companion

### DW-172: operator sentence at .claude/skills/registration/SKILL.md:40-41 contradicts the settled removal law: it reads 'a removed row still requires the game's files to be on disk - row first, then delete.' where spec-3-18 Decided 2 settles 'row first; the departed tree stays' - one word-level amendment names the law. File sits under .claude/ = owner_only; parked for the owner.
- source: spec-3-18 plan escalation (DW-114 Clarification Needed) at lead spec gate | severity: low | fix-risk: low | footprint: small
- evidence: SKILL.md:41 read verbatim at head 7951afd; spec-3-18 Decided 2; DW-114 code/pin/persistence half delivered by 3-18
- 2026-12-11T17:58:30Z status=decision-pending owner=burndown by=spec_gate note=owner_only match (.claude/) per policy; parked U-31; skips X.0/burndown/decision-sheet until answered per the note=inbox law

### DW-173: operator sentence at .claude/skills/registration/SKILL.md:40-41 contradicts the settled removal law: it reads 'a removed row still requires the game's files to be on disk - row first, then delete.' where spec-3-18 Decided 2 settles 'row first; the departed tree stays' - one word-level amendment names the law. File sits under .claude/ = owner_only; parked for the owner.
- source: spec-3-18 plan escalation (DW-114 Clarification Needed) at lead spec gate | severity: low | fix-risk: low | footprint: small
- evidence: SKILL.md:41 read verbatim at head 7951afd; spec-3-18 Decided 2; DW-114 code/pin/persistence half delivered by 3-18
- 2026-12-11T17:59:13Z status=decision-pending owner=burndown by=spec_gate note=owner_only match (.claude/) per policy; parked U-31; skips X.0/burndown/decision-sheet until answered per the note=inbox law
- 2026-12-11T18:00:22Z status=by-design by=lead note=duplicate-of:DW-172 - born from an accidental double-run of the park script at the 3-18 spec gate seconds after DW-172; no independent content; DW-172 is the real entry (U-31)
