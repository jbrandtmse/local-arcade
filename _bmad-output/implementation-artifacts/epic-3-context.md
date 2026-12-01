# Epic 3 Context: The Arcade Grows Itself — Pipeline, Proof, and Repair

<!-- Generated from planning artifacts. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Prove the arcade grows itself: a second Game goes spec→registered through the Game Factory with zero hand-placement and zero Arcade Core edits (SM-2), gated by a deterministic four-layer verification gate. Every game run becomes reproducible evidence — kernel-recorded, replayable bit-identically headlessly and on the cabinet's own screen, and a fault provable through a diegetic claim-check card plus a same-origin report endpoint. This epic finally sets the deferred numeric thresholds that turn the acceptance laws (no dead machines, fiction-pure, reaction windows, performance floors) from prose into CI-enforceable rules — M2 acceptance is incomplete without them — and ships the public deployment posture: one hashed sealed static bundle to one hardened droplet. Stories 3.1–3.2 have landed: the contract seam, Manifest schema, L0 rules, L1/sealed gate scripts, and the contract-test skill are live, and every code push is now CI-judged.

## Stories

- Story 3.1: Game-build contract finalized — harness, Manifest schema, control vocabulary, L0 rules (done)
- Story 3.2: Deterministic gate — L0/L1 scripts, contract-test skill, CI cadence (done)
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

- The CI cadence is live and is epic-level working law: every push and PR is CI-judged by a SHA-pinned GitHub Actions workflow (typecheck, unit tests, L0, L1 for the touched game, build with the sealed check riding the chain); zero LLM tokens; no deploy before 3.15. Story 3.7 adds the scheduled full-room L1–L2 regression. Anything this epic adds plugs into that cadence.
- Checkout hermeticity: any test pinning a checked-out file reads it through a CRLF-tolerant, line-ending-agnostic reader — green on local LF proves nothing (the 3.2 fresh-check lesson).
- Adding a Game is one supervised pipeline act: a schema-valid Manifest plus a green gate, zero Core source changes (the CI dependency check proves it), zero hand-placement.
- The gate is four deterministic layers. L0 = lint + Manifest schema; red means the game cannot be placed. L1 = headless Node in seconds: attract liveness (stateHash advances), seeded autoplay to a real end state via a canonical `gameEnded`/`roundBreak`, twin determinism, sealed-build check (static scan + no-network sandbox). L2 = whole-room browser audit. L3 = irreducible human walk with named seats per law. Registration refuses a red gate; gate logic lives only in scripts, skills are thin orchestrators.
- L1 cost must stay near-constant as the arcade grows: measured per-game tick budgets cap the autoplay leg, and a cap overrun without a canonical end event is red — the end-state law and the cost law are one leg; every recorded budget names the interpreter it was measured on. Conformance testing is tiered: fixture games carry the per-defect pins while real games run through the gate itself.
- Sealed-build predicate: zero outbound network/model calls from the bundle; the single standing exception is exactly the POST to the same-origin report endpoint — method-aware, the URL alone never admits other verbs — with allowed exceptions machine-enumerated at build time.
- Registration history is a strictly append-only ledger: highest revision per id wins, a content hash makes drift/tamper detectable, and the room's presence is a function of the ledger plus a versioned Wall Slot config, not git order. A revision change to score scale or direction marks pre-revision bests legacy. Refurbish keeps the stable id, slot, and Personal-Best continuity; removal lands at a run boundary and returns the slot to the pool; relocation does not exist in v1.
- Placement is a pure function: identical (ledger + slot-config revision) inputs reproduce an identical room; machines never move; reclaimed slots are indistinguishable from unfilled; the ≥1.20m aisle lint and an exhausted slot pool each yield deterministic refusals.
- Found-never-announced becomes machine-checked: attribution exists only on generated Instruction Cards and (future) museum nameplates; the marquee shows title only; every text surface declares a kind on a lint whitelist, and L2 fails undeclared surfaces, off-whitelist attribution, or non-diegetic UI markers.
- One config pass in 3.7 sets every deferred number this epic consumes: framerate floor, Patron reaction window, audio channel budget, seated focus-mix duck levels, occlusion hysteresis dead-band + dwell, fault-stall N cycles, wake-set near radius / frustum margin / idle-pulse cadence, recording byte budget + periodic-hash cadence, and the final comfort/look-sensitivity numbers (mouse-look sensitivity is currently too high and a sensitivity setting is due on the Settings surface). With these set, the no-dead-machines law becomes CI-enforceable. The SM-5 visitor floor (OQ-11) is decided here.
- Browser-tier debt is owned by 3.7's L2 audits, not re-claimed earlier: settings- and site-page rendered claims, assistive-tech announcements, real pointer-lock/matchMedia, wait-cue timing, the Core glue and the real-THREE adapter as an executed browser page walk (source-text pins are not an executed tier), and the renderer-posture pins. These were declined at the 3.2 tier deliberately — the automated gate stays headless Node; a browser runner in CI would be a new third-party dependency.

## Technical Decisions

- One shared contract harness in the Core/contract seam is used identically by the live kernel, the CI gate scripts, and the replay/build tools — in-room, CI, and replay hashes are one currency.
- A Game is a two-part plugin: a pure deterministic sim half and a three.js presentation adapter (imports three + Core service APIs + its own sim only); Core imports no game source, and the only runtime game surface is the build-generated registry. The contract is proven wrappable around heterogeneous foreign-style modules (the 3.1 spike) — Epic 4's museum tables depend on that.
- The determinism law was widened in late 2026: every member of a `Date`/`performance` receiver is lint-banned in the sim half, in bare, bracket, and global-alias forms included; and the no-self-drive and wall-clock bans bind both plugin halves — an adapter derives all motion from sim state read at kernel tick time, no adapter-internal frame-driven animation. The banned transcendental family in the sim half covers the nine implementation-defined fns, the ECMA implementation-approximated family, and the `**` operator; the presentation adapter legitimately uses engine `Math`. The sim's determinism surface is the injected rng plus a Core deterministic math module.
- Calling protocol (live in the contract seam since 3.1): constant dt = 1/60 tick units then `events()` pull; kernel-initiated `attract()`/`autoplay(seed)` mode switches; the supervisor wraps every call site; `stateHash()` is wrapper-computed over `snapshot()` (a game-defined hash is lint-red); sim state mutates only inside `tick()`; the tick input carries only `controls`.
- Manifest rules beyond its code-readable schema: written only by the Metadata/Registration skills; `seed` lives only in the Manifest and is the sole seed source (the kernel resolves a per-instance seed; replay reuses it, never re-derives); `cabinetType` is a three-value vocabulary (stand-up | sit-down | pinball) — the binding Manifest rule, with pinball slots pre-declared but unactivated in v1; the control vocabulary is versioned and additive (`axis` / `button {down,pressed}` / `aim {dx,dy}`) — extending it never retypes existing slots.
- Run Recording = {gameId, bundleRef (served-bundle git snapshot, distinct from the Manifest's buildRef), resolved seed, tick-indexed input changes, periodic + final state hashes}; no PII, not even the visitor id. Ring storage never evicts identity/personal-best keys or a placed cabinet's latest recording; a sim fault seals at the last good tick with a fault marker. In-room replay is a kernel instance kind mutually exclusive with that cabinet's attract/autoplay/play, counts for liveness, and is never captured as a new recording; the kernel owns recording — the L0 storage ban keeps games out of it.
- Liveness tiers: the awake set recomputed each tick (occupied ∪ near-radius ∪ frustum+margin; everything else idle-pulses at a shared cadence) is a pure tick-state function so replays reproduce the wake schedule. Audible ⇒ awake. Headless L1/L2 run in audit mode with culling disabled.
- Report path: a diegetic claim-check fixture offers the current recording for download and submit; submit POSTs to a thin same-origin Node-stdlib ingest (no auth, size-capped, rate-limited, JSON on disk) that validates the bundleRef/revision against known ledger revisions and tags unknown/stale ones.

## UX & Interaction Patterns

- The Instruction Card is generated at build from Manifest attribution + rules text, in aged-paper stock behind the coin door, honoring a print budget (one rule per line, capped length) and typography floors (heading ≥20mm, body ≥12mm at 0.5m).
- Banter is fixed authored dialogue trees triggered by events, never generated; it gets a diegetic cabinet-side room-sign subtitle when enabled (dwell ≥ read-time, re-approach re-displays, ≥60mm cap). Settings gains banter volume/mute and subtitle rows.
- With two or more busy cabinets, Patron→Patron handoff is visible end-to-end and busy-machine drama stays legible across the room with no zoom and no UI; a queued player gets a visible confirmation they are queued, expressed diegetically.
- During play the view zooms in until the cabinet screen dominates and zooms back out when the game ends (owner-stated law; binds the sit-down shell and any play reimplementation).
- The report claim-check is a small paper card at a misbehaving cabinet ("something's wrong with this machine" as a room-sign), with staged submit failure ("Couldn't send. Take the card with you.") and a download fallback.

## Cross-Story Dependencies

- Builds on Epic 1/2 foundations already in the repo: the fixed 60Hz kernel, supervisor/fault containment, the Core Audio Manager + occluder set + liveness machinery, the Patron scheduler + queue/NEXT, and the stand-up shell from the Story 2.0 rebuild.
- Pipeline order: contract + harness (3.1) → gate + contract-test skill (3.2) → ledger + Registration (3.3); the ledger feeds layout (3.4), Instruction Card (3.5), and lifecycle (3.8). The sit-down shell (3.6) must exist before the second Game's cabinet can be equipped by type.
- The 3.7 threshold config is the single source that the liveness tiers (3.14), recording budgets (3.11), and replay cadence (3.12) consume; the 3.7 health-check audit completes the pre-Registration L0–L2 gate and makes the no-dead-machines law enforceable.
- Game #2 (3.9) and the Moon Patrol reimplementation (3.10) are the pipeline's proof cases — both flow through the same gate/ledger/layout machinery; Moon Patrol registers as a refurbish under its stable id with the old provisional wrap retired, and the rewrite must not carry the vendored respawn-pad filter's NaN predicate.
- Recording (3.11) must exist before replay (3.12) and the claim-check/report loop (3.13); cross-engine determinism (browser kernel === Node stateHashes) is proven by the replay harness; 3.15 re-proves the standing exception against the final bundle.
