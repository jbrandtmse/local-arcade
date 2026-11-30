# Epic 3 Context: The Arcade Grows Itself — Pipeline, Proof, and Repair

<!-- Generated from planning artifacts. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Prove the arcade grows itself: a second Game goes spec→registered end-to-end through the Game Factory with zero hand-placement and zero Arcade Core edits (SM-2), gated by a deterministic four-layer verification gate. Every game run becomes reproducible evidence — the kernel records it, it replays bit-identically both headlessly and on the cabinet's own screen, and a fault is provable through a diegetic claim-check card plus a same-origin report endpoint. This epic also finally sets the deferred numeric thresholds that turn the acceptance laws (no dead machines, fiction-pure, reaction windows, performance floors) from prose into CI-enforceable rules — M2 acceptance is incomplete without them — and ships the public deployment posture: one hashed sealed static bundle to one hardened droplet.

## Stories

- Story 3.1: Game-build contract finalized — harness, Manifest schema, control vocabulary, L0 rules
- Story 3.2: Deterministic gate — L0/L1 scripts, contract-test skill, CI cadence
- Story 3.3: Ledger + Registration — a Game joins by Manifest alone
- Story 3.4: Layout System — placement is a pure build-time function
- Story 3.5: Instruction Cards from the Manifest + the character lint
- Story 3.6: The sit-down shell — two standard Cabinets equipped per Manifest
- Story 3.7: L2 room audit + the numeric thresholds that make the law enforceable
- Story 3.8: Lifecycle — refurbish and remove, never move
- Story 3.9: Game #2 end-to-end (SM-2 proven) — the room gains Patrons and banter
- Story 3.10: Moon Patrol reimplemented to the standard (refurbish)
- Story 3.11: Run Recording — the kernel captures every run
- Story 3.12: Replay — headless and in-room on one harness
- Story 3.13: Claim-check + report endpoint — a bad run is provable
- Story 3.14: Liveness tiers — the room scales while the law holds
- Story 3.15: Public posture — one sealed bundle to one droplet

## Requirements & Constraints

- Adding a Game is one supervised pipeline act: a schema-valid Manifest plus a green gate, with zero Core source changes (the CI dependency check proves the dependency direction holds) and zero hand-placement.
- The verification gate is four layers, all deterministic and zero-LLM-token. L0 = lint (import bans, banned APIs) + Manifest schema. L1 = headless in Node in seconds: attract liveness (stateHash advances each cycle), seeded autoplay running to a real end state via a canonical `gameEnded`/`roundBreak` event, determinism (same seed → same stateHash), and a sealed-build check (static scan + no-network sandbox). L2 = whole-room browser audit. L3 = irreducible human walk. A red automated layer means the game cannot be placed; the Registration skill refuses a red gate.
- The gate design must keep per-game L1 cost near-constant as the arcade grows: tier the real-sim conformance leg (fixture-vs-real) or cap it, so running every registered game through the CI runner stays seconds-cheap.
- The sealed-build predicate: zero outbound network/model calls from the bundle except exactly one named exception — the same-origin report POST. Allowed exceptions are machine-enumerated at build time.
- Registration history is a strictly append-only ledger; the room's presence is a function of the ledger plus a versioned Wall Slot config, not git order. Highest revision per id wins; a content hash makes tamper/drift detectable.
- Placement is a pure function: identical (ledger + slot-config revision) inputs reproduce an identical room. Machines never move; reclaimed and unfilled slots are indistinguishable; a placement that breaks the ≥1.20m aisle lint is refused, and an exhausted pool yields a deterministic "room full" refusal.
- Found-never-announced becomes machine-checked: model attribution exists only on generated Instruction Cards and (future) museum nameplates; marquee shows title only; every text surface declares a kind on a lint whitelist and L2 fails undeclared surfaces, off-whitelist attribution, or any non-diegetic UI marker.
- Refurbish keeps a stable Game id, slot, and Personal-Best continuity; removal takes effect only at a run boundary and returns the slot to the pool. Relocation does not exist in v1.
- One config pass sets every deferred number this epic needs: framerate floor, Patron reaction window, audio channel budget, seated focus-mix duck levels, occlusion hysteresis dead-band + dwell, fault-stall N cycles, wake-set near radius / frustum margin / idle-pulse cadence, recording byte budget + periodic-hash cadence, and the provisional comfort/look-sensitivity numbers. With these set, the no-dead-machines law becomes CI-enforceable. The SM-5 visitor floor (OQ-11) is decided here.
- Accessibility claims still unexercised at a browser tier in earlier epics (settings/site rendering, assistive-tech announcements, real pointer-lock/matchMedia, wait-cue timing) are settled by this epic's L2 audits or the documented L3 human seat, not re-claimed earlier.

## Technical Decisions

- One shared contract harness lives in the Core/contract seam and is used identically by the live kernel, the CI gate scripts, and the replay/build tools — so in-room hashes, CI hashes, and replay hashes are the same currency. Gate skills are thin orchestrators; all gate mechanics live in scripts, not in skills.
- A Game is a two-part plugin: a pure deterministic sim half (no three/WebAudio/DOM/window, no `Math.random`/wall-clock/engine transcendentals — rng and a deterministic math module are injected by Core) and a three.js presentation adapter (imports three + Core service APIs + its own sim only). Core imports no game source; at runtime the only game surface is the build-generated registry.
- Calling protocol: kernel drives sims through the registry — `tick(dt, input)` at constant dt = 1/60 tick units, then `events()` pull; `attract()`/`autoplay(seed)` are one-shot kernel-initiated mode switches; the supervisor wraps every call site. `stateHash()` is wrapper-computed over the game's `snapshot()`; a game-defined hash is lint-red. Sim state mutates only inside `tick()` (deep-freeze between ticks throws otherwise).
- Manifest is JSON, schema-validated at L0, written only by the skill. Required fields cover id (= dir name, kebab), title, originalYear, attribution, cabinetType (stand-up | sit-down | pinball — the three-value vocabulary is the binding Manifest rule), seed (the sole seed source), busy, controls, scoreHigherIsBetter, rulesText, buildRef; optional `presentationOnly`. The control vocabulary is versioned and additive (axis / button {down,pressed} / aim {dx,dy}) — extending it never retypes existing slots; the sim's tick input carries only a `controls` field.
- Lifecycle maps to ledger ops: registered / refurbished (same id, new revision) / removed. A revision change to score scale or score direction marks pre-revision bests legacy and compares only same-revision scores.
- Run Recording = {gameId, bundleRef (served-bundle git snapshot, distinct from the Manifest's buildRef), resolved seed, tick-indexed input changes, periodic + final state hashes}; no PII, not even the visitor id. Storage is a ring that never evicts identity/personal-best keys or a placed cabinet's latest recording. A sim fault seals the recording at the last good tick with a fault marker. Replay reuses the recorded seed verbatim and re-drives through the contract harness; in-room replay is a kernel instance kind mutually exclusive with that cabinet's attract/autoplay/play and is never captured as a new recording.
- Liveness tiers: an awake set recomputed each tick (occupied ∪ near-radius ∪ frustum+margin; everything else idle-pulses at a shared cadence) is a pure tick-state function so replays reproduce the wake schedule. Audible ⇒ awake. Headless L1/L2 run in audit mode with culling disabled.
- The report path: a diegetic claim-check fixture offers the current recording for download and submit; submit POSTs to a thin same-origin Node-stdlib ingest (no auth, size-capped, rate-limited, stores JSON on disk), which validates the bundleRef/revision against known ledger revisions and tags unknown/stale ones. This POST is the bundle's only standing outbound exception.

## UX & Interaction Patterns

- The Instruction Card is generated at build from Manifest attribution + rules text, printed in aged-paper stock behind the coin door, honoring a print budget (one rule per line, capped length) and typography floors (heading ≥20mm, body ≥12mm at 0.5m).
- Banter is fixed authored dialogue trees triggered by events, never generated; it gets a diegetic cabinet-side room-sign subtitle when enabled (dwell ≥ read-time, re-approach re-displays, ≥60mm cap). Settings gains banter volume/mute and subtitle rows.
- With two or more busy cabinets, Patron→Patron handoff is visible end-to-end (a waiting Patron sits as the departing one lifts off) and busy-machine drama stays legible from across the room with no zoom and no UI.
- During play the view zooms in until the cabinet screen dominates the view and zooms back out when the game ends (owner-stated law; binds the sit-down shell and any play reimplementation).
- The report claim-check is a small paper card at a misbehaving cabinet ("something's wrong with this machine" as a room-sign), with staged submit failure ("Couldn't send. Take the card with you.") and a download fallback.

## Cross-Story Dependencies

- Builds on Epic 1/2 foundations already in the repo: the fixed 60Hz kernel, the supervisor/fault containment, the Core Audio Manager + occluder set + liveness/awake machinery, the Patron scheduler + queue/NEXT, the street-door readiness beat, the standard stand-up shell from the Story 2.0 rebuild, and the content-gated screen-paint precedent.
- The pipeline is sequential: the finalized contract + harness (3.1) precedes the deterministic L0/L1 scripts and contract-test skill (3.2); the gate precedes the ledger + Registration skill (3.3); the ledger feeds the Layout System (3.4), the generated Instruction Card (3.5), and lifecycle (3.8). The sit-down shell (3.6) is a prerequisite for equipping the second Game's cabinet by type.
- The threshold config (3.7) is the single source the liveness tiers (3.14), run recording budgets (3.11), and replay cadence (3.12) consume; the health-check audit (3.7) is what makes the no-dead-machines law enforceable and completes the pre-Registration gate (L0–L2).
- Game #2 (3.9) and the Moon Patrol reimplementation (3.10) are the pipeline's proof cases — both flow through the same gate/ledger/layout machinery; Moon Patrol registers as a refurbish under its stable id with the old provisional wrap retired.
- Recording (3.11) must exist before replay (3.12) and the claim-check/report loop (3.13); the report endpoint's standing-exception status is re-proven against the final bundle by the deployment story (3.15).
- Two forward hooks bind here: the contract must be wrappable around a heterogeneous foreign-style module (proven by a spike in 3.1) because Epic 4's museum tables depend on it, and the Zone-bound `presentationOnly` placement path exists in 3.4 for Epic 4/7 pinball without activating it now.
