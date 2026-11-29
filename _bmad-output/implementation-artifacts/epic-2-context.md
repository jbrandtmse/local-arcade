# Epic 2 Context: Find It by Ear — The Room Is Alive Around You (M1)

<!-- Generated from planning artifacts. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Make the room navigable by its own signals: a visitor drifts toward an occluded, swelling attract sound around a pillar, catches the attract glow where sound is blocked, reads busy-machine drama and a legible queue, and sits down — the full pull ladder with zero UI hints. The proximity mix orders the room by distance and collapses around a seated player. The epic closes with the M1 human walk: SM-1 must pass in both variants (normal audio AND master-muted) with Deaf/HoH and low-vision testers as mandatory participants, walking the queue ritual too; that walk is the release boundary for M1. Settings and site pages land here because the accessibility walk cannot happen without comfort presets and honest disclosures.

## Stories

- Story 2.0: Epic 1 deferred cleanup (mouse-look flip at extreme yaw; stand-up cabinet shell rebuild)
- Story 2.1: Core Audio Manager — attract sound that occludes and swells
- Story 2.2: The proximity ladder and the seated focus mix ("tuned in")
- Story 2.3: Light spill and atmospheric depth — the graphics rung works alone
- Story 2.4: The Settings page — comfort presets on at first visit
- Story 2.5: The site page and honest disclosures
- Story 2.6: A busy machine shows it is busy — and so does waiting
- Story 2.7: The M1 walk — SM-1 in both variants, honestly measured

## Requirements & Constraints

- Pull ladder is fixed-order and UI-free: occluded spatial sound → attract graphics → Patron intensity. Locating a machine by ear alone must work; moving behind an occluder changes what is heard, positionally.
- Proximity mix: at the doorway only the nearest machines read clearly; approaching swells one machine; sitting collapses the room to that machine at full level with everything else ducked to an authored near-silent floor. Ambience and zone sound keep their own authored levels.
- Occlusion/proximity transitions use hysteresis (dead-band + dwell) as a pure tick function; boundary standing must never flip audio per tick. Threshold numbers are placeholders here — the Epic 3 threshold story sets them.
- All mix state derives solely from kernel tick state (positions, camera, occupancy), never wall-clock — a replay reproduces the identical mix.
- Scale law: the room must hold at ~50-cabinet density. Audio nodes operate only inside the awake set (distance-cull + nearest-N channel budget); a sleeping machine is silent; wake/sleep stays invisible and never reads as a Dead Machine.
- With master audio muted, the graphics rungs must carry a visitor to a playable cabinet within 60s; light bleed around occluder edges is the visual twin of the occlusion gradient — light is asymmetrically generous where sound is blocked, by design.
- Busy is a texture, never a lock, and it must be perceivable room fact: E at a Cabinet whose occupancy is not autoplay sits (nothing playing = free to play); a held wait-claim is sticky — a repeat press re-affirms, never silently drops; a claim releases only on handover, room-exit/fault voids, or leaving reach for an authored dwell; at the next break a present visitor takes over (autoplay never re-launches past a present claimant).
- Queue/wait confirmation is diegetic only: an authored era audio cue at the coin slot plus the Cabinet's NEXT row; never floating text, prompts, or a waiting-figure pose. Screen zones (NEXT, score) are content-gated — an empty zone renders nothing, not a reserved silent panel; occupancy/queue transitions are paint steps.
- Flash discipline: no authored element flashes more than 3/sec. No zone hue as UI chrome or wayfinding; all color in the room is light-from-a-machine.
- The no-Dead-Machines and fiction-pure laws re-measure at the walk; random frames spot-checked against placed Cabinets.
- SM-1 runs from the first tick of first-person control (not page load); failing either variant is a release blocker. A color-blind check (zones read from fixtures/geometry at 6m, hue removed) and a 5-minute vestibular walk (tunes comfort baselines) are part of the walk. SM-4 is recorded judgment, never a gate, always the tie-breaker.
- The non-sighted spike (sound-only, eyes-closed attempt at the core journey) reports honestly: the site page claims on pass, disclaims on fail — never claimed before the spike runs.
- Browser matrix: identical behavior on evergreen Chrome and Edge. Desktop only.

## Technical Decisions

- Exactly one Core-owned audio manager owns the WebAudio graph; games supply assets and requests only. Spatialization via panner nodes, distance attenuation, and raycast occlusion (gain reduction + lowpass) against the single dedicated occluder collider set already living in room geometry — that same set is the sightline-breaking reference, so the whole signal ladder rides one geometry. Single-ray occlusion first; soft multi-ray explicitly deferred.
- Games never create WebAudio graphs or audio nodes; the lint bans cover these paths.
- Channel budget = distance-cull + nearest-N, always operating inside the liveness-tier awake set (audible ⇒ awake); values stay single-config placeholders until the Epic 3 audit story.
- Occupancy and the queue are kernel scheduler state, tick-deterministic and seeded, with fixed in-tick phase order (sim ticks → event dispatch → scheduler decisions → input routing). Confirmation cues ride the same kernel-event footing as fixture clinks.
- The 0.18m NEXT minimum and fallback-face collision law govern when-painted geometry, not whether the row paints; a Faulted Machine's fallback face paints no NEXT.
- Light spill (halos, haze falloff, bleed, floor sheen, ceiling bounce) is authored presentation around occluder edges; distant machines dim toward room black but never read dead; liveness tiers stay invisible.
- Settings and site pages are the only outside-fiction surfaces; they use the outside-fiction tokens exclusively — no design token crosses the fiction boundary. Pages are plain workbench voice, never era-styled.
- Settings choices persist per browser in localStorage and are device-layer only: input remap, look-source fallbacks (mouse-look / drag-look / arrow-key), and presentation accommodations never fork a run and stay replay-safe. Comfort preset defaults ON, seeded from the OS reduced-motion preference.
- Banter volume/mute and subtitle rows must NOT appear yet — no UI for features that don't exist until Epic 3.

## UX & Interaction Patterns

- Doorway → approach → seated is a three-rung audible gradient with no interface; the soundscape is the seek system — never ambience padding, never UI beeps.
- Loading beat gains its sound twin: attract sound spills through the closed street door and swells while assets stream; the already-shipped light-bleed/glass/handle visuals stay as the muted/autoplay-blocked twin. The street-door view doubles as the exit: walking out reaches Settings mid-session; re-entering costs queue position, never a forced reload.
- Settings rows in M1 scope: look sensitivity, master volume, focus-mix strength, comfort preset (off/low/full), FOV, optional vignette, "calm cabinets" attract-tempo tier (tempo only — machines keep moving and glowing, the liveness law survives), input remap + look-source, reset to defaults. WCAG 2.2 AA: 24px targets, visible focus ring ≥3:1, toggle state cued by position and shape, never color alone.
- Site page carries: entry, controls list, plain declarative demand disclosure (mouse+keyboard, first-person, stereo central, bright moving lights, desktop only, English v1), repo issue link as top-level navigation, skip-link to Settings, unsupported-browser detection before the canvas, and an entry label on the canvas.
- The queue ritual must be walkable end-to-end: a busy Cabinet reads busy from across the room, E claims the wait, the confirmation is perceptible, and takeover happens at a break without a re-press.

## Cross-Story Dependencies

- Story 2.0 must close the mouse-look extreme-yaw fix and the cabinet-shell rebuild first; the rebuild pins collision, screen/marquee, and attract-phase laws byte-identically.
- 2.1 and 2.3 both ride the Epic 1 occluder collider set and the street-door beat; the walk (2.7) fails without 2.1/2.2 (rung 1), 2.3 (rung 2), and 2.6 (rung 3 legibility).
- 2.6 (busy legibility, sticky wait-claim, content-gated NEXT) must land before 2.7 so the SM-1 walk script includes the queue ritual in both variants.
- 2.4 (comfort presets, look-source fallbacks) and 2.5 (entry disclosures) are prerequisites of the 2.7 walk; 2.7's non-sighted spike outcome writes back into 2.5's site page.
- Hysteresis, channel-budget, and duck values defer to the Epic 3 threshold story; the wait-claim's assistive-tech-visible leg rides that story's browser tier; waiting-Patron staging and richer NEXT announcement content continue in Epic 3. Multi-Patron banter, subtitles, and the L2 machine gates proving these laws stay in Epic 3 — this epic's proof is the human walk.
