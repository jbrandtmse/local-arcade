# Epic 2 Context: Find It by Ear — The Room Is Alive Around You (M1)

<!-- Generated from planning artifacts. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Make the room navigable by its own signals: a visitor drifts toward an occluded, swelling attract sound around a pillar, catches the attract glow where sound is blocked, reads a Patron's drama, and sits down — the full pull ladder with zero UI hints. The proximity mix orders the room by distance and collapses around a seated player. The epic closes with the M1 human walk: SM-1 must pass in both variants (normal audio AND master-muted) with Deaf/HoH and low-vision testers as mandatory participants; that walk is the release boundary for M1. Settings and site pages land here because the accessibility walk cannot happen without comfort presets and honest disclosures.

## Stories

- Story 2.0: Epic 1 deferred cleanup (mouse-look flip at extreme yaw; stand-up cabinet shell rebuild)
- Story 2.1: Core Audio Manager — attract sound that occludes and swells
- Story 2.2: Proximity ladder and seated focus mix ("tuned in")
- Story 2.3: Light spill and atmospheric depth — the graphics rung works alone
- Story 2.4: Settings page — comfort presets on at first visit
- Story 2.5: Site page and honest disclosures
- Story 2.6: The M1 walk — SM-1 in both variants, honestly measured

## Requirements & Constraints

- Pull ladder is fixed-order and UI-free: occluded spatial sound → attract graphics → Patron intensity. Locating a machine by ear alone must work; moving behind an occluder changes what is heard, positionally.
- Proximity mix: at the doorway only the nearest machines read clearly; approaching swells one machine; sitting collapses the room to that machine at full level with everything else ducked to an authored near-silent floor. Ambience and zone sound keep their own authored levels.
- Occlusion/proximity transitions use hysteresis (dead-band + dwell) implemented as a pure tick function; boundary standing must never flip audio per tick. Threshold numbers are placeholders here — the M2 threshold story sets them.
- All mix state derives solely from kernel tick state (positions, camera, occupancy), never wall-clock — a replay reproduces the identical mix.
- Scale law: the room must hold at ~50-cabinet density. Audio nodes operate only inside the awake set (distance-cull + nearest-N channel budget); a sleeping machine is silent; wake/sleep stays invisible and never reads as a Dead Machine.
- With master audio muted, rungs 2 and 3 (glow, Patron drama) must carry a visitor to a playable cabinet within 60s; light bleed around occluder edges is the visual twin of the occlusion gradient — by design, light is asymmetric where sound is blocked.
- Flash discipline: no authored element flashes more than 3/sec per lit surface (machine-probed later; hold at authoring now). No zone hue used as UI chrome or wayfinding; all color in the room is light-from-a-machine.
- The no-Dead-Machines law and the fiction-pure law (no HUD, prompts, tooltips) re-measure at the walk; spot-check random frames against the placed Cabinet.
- Browser matrix: behavior identical on evergreen Chrome and Edge. Desktop only.
- The non-sighted spike (sound-only, eyes-closed attempt at the core journey) reports honestly: the site page claims on pass, disclaims on fail — claim is not made before the spike runs.
- Failing either SM-1 variant at the walk is a release blocker. SM-4 ("feels like the memory") is recorded judgment, never a gate, always the tie-breaker.

## Technical Decisions

- Exactly one Core-owned audio manager owns the WebAudio graph; games supply assets and requests only. Spatialization via panner nodes, distance attenuation, and raycast occlusion (gain reduction + lowpass) against the single dedicated occluder collider set already living in room geometry — that same set is the sightline-breaking reference, so the whole signal ladder rides one geometry. Single-ray occlusion first; soft multi-ray explicitly deferred.
- Games never create WebAudio graphs or audio nodes; the adapter-path lint bans cover this.
- Light spill (halos, haze falloff, bleed, floor sheen, ceiling bounce) is authored presentation around occluder edges; distant machines dim toward room black but never read dead; liveness tiers stay invisible.
- Settings and site pages are the only outside-fiction surfaces; they use the outside-fiction token trio exclusively — no design token crosses the fiction boundary. Pages are plain workbench voice, never era-styled.
- Settings choices persist per browser in localStorage and are device-layer only: input remap, look-source fallbacks (mouse-look / drag-look / arrow-key), and presentation accommodations never fork a run and stay replay-safe. Comfort preset defaults ON, seeded from the OS reduced-motion preference.
- Banter volume/mute and subtitle rows must NOT appear yet — no UI for features that don't exist until Epic 3.
- The street-door view doubles as the exit: walking out reaches Settings mid-session; re-entering costs queue position, never a forced reload.
- Numeric thresholds (channel budget, duck levels, hysteresis values) stay single-config placeholders until the M2 audit story; the deferred accessibility browser-tier claims (rendered settings claims, final comfort numbers) are routed to Epic 3.

## UX & Interaction Patterns

- Doorway → approach → seated is a three-rung audible gradient with no interface; the soundscape is the seek system — never ambience padding, never UI beeps.
- Loading beat gains its sound twin: attract sound spills through the closed street door and swells while assets stream; the already-shipped light-bleed/glass/handle visuals stay as the muted/autoplay-blocked twin.
- Settings rows in M1 scope: look sensitivity, master volume, focus-mix strength, comfort preset (off/low/full), FOV, optional vignette, "calm cabinets" attract-tempo tier (tempo only — machines keep moving and glowing, the liveness law survives), input remap + look-source, reset to defaults. WCAG 2.2 AA: 24px targets, visible focus ring ≥3:1, toggle state cued by position and shape, never color alone.
- Site page carries: entry, controls list, plain declarative demand disclosure (mouse+keyboard, first-person, stereo central, bright moving lights, desktop only, English v1), repo issue link as top-level navigation, skip-link to Settings, unsupported-browser detection before the canvas, and an entry label on the canvas.
- Color-blind check at the walk: every zone reads from fixtures and geometry at 6m with hue removed.

## Cross-Story Dependencies

- Story 2.0 must close the mouse-look extreme-yaw fix and the cabinet-shell rebuild before the realism-dependent walk; the rebuild pins collision, screen/marquee, and attract-phase laws byte-identically.
- 2.1 and 2.3 both ride the Epic 1 occluder collider set and the Epic 1 street-door beat; the walk (2.6) fails without 2.1/2.2 (rung 1) and 2.3 (rung 2).
- 2.4 (comfort presets, look-source fallbacks) and 2.5 (entry disclosures) are prerequisites of the 2.6 walk; 2.6's spike outcome writes back into 2.5's site page.
- Hysteresis, channel-budget, and duck values defer to the Epic 3 threshold story; behavior remains verifiable at the walk meanwhile.
- Multi-Patron banter, subtitles, and the L2 machine gates that would prove these laws stay in Epic 3 — this epic's proof is the human walk.
