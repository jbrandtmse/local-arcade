# Epic 2 Context: Find It by Ear — The Room Is Alive Around You

<!-- Generated from planning artifacts. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Make the room legible with no interface at all: the full pull ladder works with zero UI hints — occluded spatial sound pulls a visitor around a pillar, attract glow carries the search where sound is blocked, Patron intensity confirms the machine is live, and the visitor sits down. The epic is proven, not assumed: both SM-1 variants (normal audio AND master-muted) pass a human walk with Deaf/HoH and low-vision testers as mandatory participants, and the non-sighted sound-only spike runs alongside. That human walk is this epic's release boundary.

## Stories

- Story 2.0: Epic 1 deferred cleanup — mouse-look fix at extreme yaw, stand-up cabinet shell rebuild
- Story 2.1: Core Audio Manager — occluding, swelling attract sound
- Story 2.2: Proximity ladder and seated focus mix
- Story 2.3: Light spill and atmospheric depth — the graphics rung works alone
- Story 2.4: Settings page — comfort presets on at first visit
- Story 2.5: Site page and honest disclosures
- Story 2.6: Busy-machine legibility — sticky wait-claim, content-gated NEXT
- Story 2.7: The M1 walk — SM-1 in both variants, honestly measured
- Story 2.8: Epic 2 gap-fill — CI scanner blind spots, the camera flip, test hermeticity

## Requirements & Constraints

- Locating a machine by sound alone is the core capability: moving behind an occluder changes what is heard, positionally. The mix follows the proximity ladder — only the nearest machines read clearly at the doorway, an approach swells one machine, and sitting down collapses the room around it while everything else ducks to an authored near-silent floor.
- Occlusion and proximity transitions carry hysteresis (dead-band + dwell) as a pure tick function, so standing at a boundary never flips the mix per tick.
- The entire mix derives only from kernel tick state (positions, camera, occupancy), never wall-clock; a replay reproduces the identical mix.
- Liveness survives scale: machines far from the player idle-pulse and wake on approach, never visibly; sleeping machines never read dead; culling is invisible to the visitor.
- The no-dead-machines law is re-measured in this epic (sampled frames during the walk) even though its machine-enforced audit arrives in Epic 3.
- The accessibility floor binds release: SM-1's two variants both pass the walk (failing either is a release blocker); Deaf/HoH and low-vision testers are mandatory; zones read from fixtures and geometry at 6m with hue removed; comfort baselines are tuned by a 5-minute vestibular walk; nothing flashes more than 3 times/sec per lit surface; settings and site pages meet WCAG 2.2 AA.
- Fiction-pure stays absolute: no HUD, prompts, floating text, or UI beeps; the soundscape IS the seek system — never ambience padding. All in-world behavior is authored deterministic data, never generated at runtime.
- Desktop only; evergreen Chrome and Edge are the CI-enforced matrix, Firefox compat, Safari best-effort.
- Every numeric threshold this epic touches (hysteresis dead-band and dwell, audio channel budget, seated duck levels, claim-release dwell) stays a provisional placeholder; one Epic 3 config pass sets the finals. Behavior is verified at the human walk in the meantime.

## Technical Decisions

- Exactly one Core Audio Manager owns the whole WebAudio graph: PannerNode spatialization, distance attenuation, and raycast occlusion applied as gain reduction + lowpass against the occluder collider set. Single-ray occlusion first; multi-ray is explicitly deferred. Games supply assets and requests only — creating their own audio nodes is lint-banned.
- The occluder collider set is one geometry serving both sound and sightlines. Sound occlusion is symmetric; light deliberately is not — glow gets authored spill (bleed around occluder edges, floor sheens, ceiling bounce) so the visual proximity gradient survives exactly where sound is blocked. All room color remains light-from-a-machine.
- Audio channel budget = distance-cull + nearest-N, operating inside the liveness awake set (audible ⇒ awake); wake/sleep stays a pure tick-state function so replays reproduce the wake schedule and the mix together.
- The wait-claim is sticky: a repeat press re-affirms and never silently drops; a claim releases only on handover, the fault void, the stand law, or leaving the cabinet's target reach for an authored dwell. Confirmation is a kernel event the Audio Manager renders as an authored era cue at the coin slot, plus screen state — never a pose, never floating UI. The scheduler's cabinet view already carries queue state and feeds the presenter, the Audio Manager, and the cabinet's painted face.
- Screen zones paint only when they have content: the NEXT row renders while the cabinet is announcing (Patron mid-play or a held claim); an empty zone renders nothing, following the score-table precedent. The authored NEXT size floor governs painted geometry, not whether the row paints; a Faulted Machine's fallback face paints none.
- Settings persist per browser in localStorage and are device-layer only — they never fork a run or a replay. The comfort preset starts ON, seeded from the OS reduced-motion preference; pointer-lock denial falls back silently to drag- or arrow-key look.
- The cabinet shell rebuild keeps collision volumes, footprint, placement, screen-paint laws, and the attract phase law byte-identical; the shell is extruded from authored profile polygons (the room envelope stays box-built) under per-cabinet triangle and mesh budgets, with geometries and materials shared across cabinets and emissive confined to the screen and marquee faces.
- CI scanner and test hygiene are load-bearing (the gap-fill story's focus): import-direction scanners must see specifiers appearing after template literals; comment-stripping must not hide banned or claim tokens inside string literals; boot-tier test legs must be hermetic per test and order-independent; first-person pitch stays bounded through full-yaw sweeps.

## UX & Interaction Patterns

- Pull-ladder order is fixed: occluded sound → attract graphics → Patron intensity. Rungs 2 and 3 must work entirely with master audio muted.
- The street-door loading beat keeps a sound twin to the already-shipped visual readiness twin: attract sound spills through the closed door and swells as assets stream; no progress bar.
- A busy cabinet reads busy from across the room with no zoom and no UI; waiting is perceivable; no interaction ever silently undoes intent.
- The Settings page is a deliberately plain workbench, not era-styled: single column, outside-fiction UI tokens only, and rows only for features that exist (no banter or subtitle rows yet). It is reachable from the site page and by walking out the front door — re-entry costs queue position, never a forced reload.
- The site page speaks honest workbench voice: entry, controls list, hardware-and-sensory demand disclosures, repo issue link, skip-link to Settings, and browser-support detection before the canvas — entry never half-loads. The canvas carries an assistive-tech entry label. The non-sighted completion claim is made here only after the walk spike, verbatim per outcome — claim or disclaimer, whichever is true.
- Zone hues are lighting/material identity, never UI chrome or wayfinding, and every zone must read with hue removed; each findable-by-ear sound identity carries an authored visual signature.

## Cross-Story Dependencies

- Epic 1 supplies the foundations this epic builds on: the occluder collider set, the liveness/awake-set machinery, busy autoplay plus the scheduler's queue-bearing cabinet view, the street-door visual readiness twin, and the score-zone content-gated paint precedent.
- Story 2.2 builds on 2.1's Manager; 2.3 supplies the muted-rung precondition that the walk's muted SM-1 variant needs; the Settings and site pages must exist before the accessibility walk can run.
- The busy-legibility story must land before the walk: its queue ritual (read busy, claim, perceive confirmation, take over at a break) is part of the walk script in both variants.
- The walk itself is currently stopped pending human participants, and the gap-fill story runs in its place to close Epic 2's remaining closable work. The mouse-look camera fix is chartered in both the cleanup story and the gap-fill story — it must be closed once, pinned falsifiably, so both stories' acceptance can go green.
- The walk's non-sighted spike outcome flows back into the site page's copy.
- Carried forward to Epic 3, not solved here: the final numeric thresholds (including wait-cue audio timing), the assistive-tech announcement leg of the claim, waiting-Patron staging and give-up richness, banter and subtitle rows, and the machine-run whole-room audit.
