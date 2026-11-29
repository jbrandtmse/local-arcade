# Epic 2 Context: Find It by Ear — The Room Is Alive Around You

<!-- Generated from planning artifacts. Regenerate with compile-epic-context if planning docs change. -->

## Goal

The full pull ladder works with zero UI hints: occluded spatial sound leads a visitor around a pillar, attract glow carries the search when sound fails, Patron intensity confirms the target, and the visitor sits down. Both SM-1 variants — normal audio AND master-muted — must pass the M1 human walk, with Deaf/HoH and low-vision testers as mandatory participants; the non-sighted spike runs here too. The M1 human walk is this epic's release boundary.

## Stories

- Story 2.0: Epic 1 deferred cleanup (mouse-look flip at extreme yaw; stand-up cabinet shell rebuild)
- Story 2.1: Core Audio Manager — occluded, swelling attract sound
- Story 2.2: Proximity ladder and seated focus mix
- Story 2.3: Light spill and atmospheric depth — the graphics rung works alone
- Story 2.4: Settings page — comfort presets on at first visit
- Story 2.5: Site page and honest disclosures
- Story 2.6: Busy-machine legibility, sticky wait-claim, content-gated NEXT row
- Story 2.7: The M1 walk — SM-1 in both variants, honestly measured

## Requirements & Constraints

- A visitor must be able to locate a machine by sound alone; moving behind an occluder must change what is heard, positionally. The mix follows the proximity ladder: at the doorway only the nearest machines read clearly; approaching swells one machine; seated, the mix collapses around that machine with everything else ducked to an authored near-silent floor.
- Occlusion/proximity transitions use hysteresis (dead-band + dwell) as a pure tick function — boundary standing never flips audio per tick.
- The entire mix derives only from kernel tick state (positions, camera, occupancy), never wall-clock; a replay reproduces the identical mix.
- All deferred numeric thresholds (hysteresis values, channel budget, duck levels) stay provisional here and are finally set in one config pass in Epic 3; behavior is verifiable at the human walk with placeholders until then.
- Accessibility floor binds release: SM-1 must pass both audio variants at the walk (failing either is a release blocker); color-blind check (zones read from geometry at 6m with hue removed); vestibular 5-minute walk tunes comfort baselines; the no-Dead-Machine law is spot-checked in sampled frames.
- Fiction-pure stays absolute: no HUD, prompts, floating text, or UI beeps; the soundscape IS the seek system — never ambience padding. Flash ceiling: nothing flashes >3/sec per lit surface. Settings and site pages meet WCAG 2.2 AA.
- All behavior is authored deterministic data; no generation at runtime.

## Technical Decisions

- Exactly one Core Audio Manager owns the WebAudio graph: PannerNode spatialization, distance attenuation, raycast occlusion as gain reduction + lowpass (single-ray first; multi-ray explicitly deferred). Games supply assets and requests only; games creating their own audio nodes is lint-banned.
- The dedicated occluder collider set in core/room is the single geometry serving both sound occlusion and sightlines.
- Channel budget = distance-cull + nearest-N, operating inside the liveness awake set (audible ⇒ awake); wake/sleep stays a pure tick-state function so replays reproduce the wake schedule and mix.
- Wait-claim is sticky: a repeat press re-affirms, never silently drops; a claim releases only on handover, the fault void, the stand law, or when the visitor leaves the cabinet's target reach and stays out an authored dwell (tick-derived constant). Confirmation is a kernel event the Audio Manager renders as an authored era cue at the coin slot (same footing as the tip-jar clink) plus the screen — never pose, never UI.
- Screen-zone painting is content-gated: the NEXT row renders only while the cabinet announces (Patron mid-play or a held wait-claim); an empty zone renders nothing, following the score-zone precedent. The 0.18m NEXT floor and fallback-face collision law (AD-28) govern when-painted geometry, not whether the row paints; a Faulted Machine's fallback face paints no NEXT.
- Queue state reaches the renderer through the scheduler's cabinet view (already carries the queue) feeding presenter, Audio Manager, and the core-painted face; the waiting visitor stays first-person — no waiting-figure pose at M1.
- Settings choices persist per browser in localStorage and are device-layer only — input mappings and presentation accommodations never fork a run; comfort preset starts ON, seeded by OS prefers-reduced-motion.
- Light spill around occluder edges (bleed, floor sheen, ceiling bounce) is authored and deliberately asymmetric with sound — the proximity gradient must stay visible where sound is occluded. All room color is light-from-a-machine, never painted chrome.
- The cabinet shell rebuild (2.0) keeps collision volumes, footprint, placement, screen-paint laws, and attract phase law byte-identical; shell geometry from authored profile polygons, within per-cabinet triangle/mesh budgets and shared materials; tone-mapping exposure values are re-derived under the new curve and re-pinned.

## UX & Interaction Patterns

- Pull ladder order is fixed: occluded sound → attract graphics → Patron intensity. Rungs 2 and 3 must survive with master audio muted (precondition for the muted SM-1 variant).
- Street-door loading keeps its sound twin: attract audio spills through the closed door and swells as assets stream, on top of the already-shipped visual readiness twin.
- A busy cabinet reads busy from across the room with no zoom and no UI; waiting is perceivable; no key press ever silently undoes intent.
- Settings page is outside-fiction workbench voice (deliberately not era-styled), reachable from the site page and by walking out the front door (re-entry costs queue position, never a forced reload). Rows for banter volume and subtitles are withheld until the feature exists (Epic 3).
- Site page carries controls list, honest hardware/sensory disclosures, repo issue link, skip-link to Settings, and browser-support detection before the canvas — entry never half-loads. The non-sighted-completion claim is made here only after the walk spike, verbatim per outcome.

## Cross-Story Dependencies

- Story 2.0 lands first (look-math fix and shell rebuild before audio/light work builds on the fixed room).
- 2.2 builds on 2.1's Manager; 2.3 supplies the muted-variant precondition 2.7 rung-2 needs; 2.4 and 2.5 must exist before the accessibility walk can run.
- Story 2.6 must land before 2.7 — the walk script includes the queue ritual (see busy, press E to claim, perceive confirmation, take over at a break without a re-press) in both variants.
- Carried forward, not solved here: final numeric thresholds, the assistive-tech announcement leg of the wait-claim, and wait-cue timing settle in Epic 3's audit/threshold story; richer give-up staging, waiting Patrons, and banter ride Epic 3.
- Depends on Epic 1 deliveries: occluder collider set, street-door visual twin, scheduler/queue machinery, busy autoplay, and the score-zone paint precedent.
