# L3 — the human room walk (AD-8's top tier)

The automated tiers (L0 lint, L1 headless sim, L2 room audit in
`tools/l2-audit.mjs`) witness only what a browser can witness. The seats
below are the named L3 legs: each is closable ONLY by a seated human
(Rule 15), and no automated leg claims them. Every recorded number names
the environment it was measured on (l1-budgets precedent).

How to take a seat: `npm run build`, serve `dist/` (the owner's dev server
or any static server), open it in a real desktop browser, put on the
comfort posture the seat names, and walk. Record the row's date, browser,
and machine; sign it. A seat stays open until a human signs it.

## SM-1 — the fresh-visitor walk (both required variants)

SPEC.md CAP-1/success: a fresh visitor — never the builder — walks in
cold and locates a playing cabinet and sits down within the first minute,
the clock pinned to the first tick of first-person control (not page
load), with zero UI hints.

- Variant A (normal audio): locate by ear alone — attract audio, the
  discovery ladder, the wait-cue blip pair.
- Variant B (master-muted): locate by attract graphics and Patron body
  drama alone — then wait through the NEXT ritual and play a real game.
  Deaf/HoH and low-vision testers are mandatory participants (the
  accessibility floor binds release).
- First-visit posture is part of the seat: comfort preset seeded ON by
  `prefers-reduced-motion` when the OS asks for it.

Seat: owner recruits a cold visitor per session; the builder never takes
this seat for their own build. Sign each variant separately.

## SM-4 — the builder's bar (never a gate)

"It feels like the arcade from the memory." Owner-confirmed 2026-11-20:
SM-4 is the tie-breaker between shippable builds, never a pass/fail gate.
Recorded here as the named seat it is: a builder walks a built room and
writes one honest line (date, build SHA, the line).

## Vestibular comfort finals (DW-60's declined limb)

The law shapes and numbers settled at the config tier (`core/tuning.ts`:
bob ladder `BOB_AMPLITUDE`/`BOB_PRESET_LOW_DIVISOR`, `MOUSE_SENSITIVITY`
= 0.0035 measured from the flick-budget leg, `ARROW_LOOK_PX_PER_TICK`,
`TEMPO_CALM_EVERY_N`, and the vignette overlay). The FINAL comfort FEEL
is human-only:

- Sit with bob at each preset rung for a full cabinet run: no nausea,
  the walk reads as walking.
- The measured flick (the audit scripted ~1000 px fast flicks to 3.5 rad
  at sens 50 and stayed inside the [π, 3π/2] window) — re-feel it by
  hand: does a fast real flick land where you meant?
- Sign-off row: date, preset, browser, gut verdict.

## Felt screen-dominance + the QUEUED read (DW-97's declined limb)

The analytic half ships automated (seat.ts's projected-corner fit law:
face corners inside the view at both sit-down poses; dominance
0.77/0.81 ≥ the 0.6 floor; the audit's rendered QUEUED-subtext witness).
The felt half is this seat:

- Sit at a sit-down cabinet (the DW-96/97 dims: eye 1.6 m, rest standoff
  0.25 m, close 0.15 m, 120-tick zoom ramp): the screen DOMINATES as
  felt — no part of the face is cut, no leaning needed.
- Watch a Patron's queue form at a busy cabinet: the slate's QUEUED
  marker READS as queue confirmation to a first-time viewer (not noise,
  not an error).
- Sign-off row: date, cabinet slot, verdict on both clauses.

## Real-GPU framerate confirmation

`core/tuning.ts` FRAMERATE_FLOOR_FPS = 24 is labeled
`measured@headless-Chromium-SwiftShader` (the CI posture). A real GPU
(the droplet, and a plain desktop) must hold the shipped room at the
global fixed 60 Hz tick without tripping the floor; if a real-GPU walk
measures lower sustained FPS than headless did, that number rides back
into the config row with its environment named. Seat: run
`node tools/l2-audit.mjs --root . --browser chrome` against a served
`dist/` while touching nothing — the audit prints its measured FPS row —
then sign the observed value against the environment.

## Flash-ceiling by-eye line (DW-102's coverage-boundary limb)

The automated half bounds the animated GLOW-LIGHT family only:
`core/tuning.ts` FLASH_RATE_CEILING_PER_SEC = 3 is enforced PER LIT
SURFACE by the audit's `flashes-rate` leg (tools/l2-audit.mjs samples the
atmosphere glowIntensity frame rows per authored element). NFR-9's
aggregate clause — the lit surfaces visible at once flashing TOGETHER —
has no machine arithmetic (the boundary comment at `core/tuning.ts`
records that undefined arithmetic as the probe's coverage boundary), so
the aggregate is judged here, by eye:

- Stand where several cabinets' marquee/attract flicks AND the pillar
  spill pulses are visible at once: does the aggregate read as strobing
  (dizzying, seizure-adjacent) even though each element sits under the
  3-per-second per-surface ceiling? If it does, name the surfaces and
  the build — whatever number rides back is config-tier work, never a
  number invented at this seat.
- Watch the cabinet faces themselves for strobing. Emissive faces and
  textures ship STATIC today (the byte-preserved exactly-two-emissive
  census; the frame's light leg never ramps emissive), so the probe has
  nothing emissive to sample — this line exists to watch FOR animated
  emissive faces or textures the day one ships.
- Sign-off row: date, browser, which lit surfaces were in view, gut
  verdict on the aggregate read.

## Pending-human numbers ledger

| Number | Config row | Settled on | Closes at this L3 seat |
| --- | --- | --- | --- |
| framerate floor | `FRAMERATE_FLOOR_FPS` | measured@headless-Chromium-SwiftShader | real-GPU walk above |
| Patron reaction window | `PATRON_REACTION_WINDOW_TICKS` | measured@headless-Chromium (delta 0 + 1 tick headroom, recorded by the audit's causality leg) | human glance at the felt reaction timing only — the pairing itself is already audit-measured |
| vestibular comfort | bob/turn laws | law-shape + measured sensitivity | vestibular finals above |
| felt dominance / QUEUED read | `PLAY_VIEW_DOMINANCE_FLOOR` fit | analytic fit law | DW-97 felt seat above |

## SM-5 / OQ-11 — the visitor floor (owner-decided 2026-12-06; landing work open)

OQ-11 (SPEC.md): SM-5's falsifiable floor — "≥N fresh visitors who heard
about the arcade and walked in unaided, counted from aggregate droplet
access logs (no PII); N set at M2". **This is an owner number.** This
story does NOT invent N: `core/tuning.ts` deliberately carries no
visitor-floor row (`core/tuning.test.ts` pins its absence), and the seat
is recorded here as owner-pending. When the lead returns an N, it lands
in `core/tuning.ts` as ONE named row with the counting posture restated;
nothing else in Story 3.7 waits on it.

**Decided by the owner 2026-12-06** (inbox `U-16`, answered `--by owner --via
attended`, answer_ref `2026-12-06T18:19:04Z#53`): **N = 1 fresh unaided visitor
within 30 days of public launch.** Measurement posture: aggregate daily distinct
salted-source counts, no per-visitor records (NFR-5). The floor is only
*evaluable* after the OQ-9 public-launch gate.

Two rows were filed when the number came back, because deciding N did not make
SM-5 measurable:

- `DW-133` — the N is not landed yet: this section's own recipe (one named
  `core/tuning.ts` row + the counting posture restated) is unstarted, and
  `core/tuning.test.ts` still pins the row's **absence**, so the pin flips with it.
- `DW-134` — no visitor-counting surface exists anywhere, and OQ-11's
  "heard about the arcade and walked in unaided" clause is not something a log can
  answer. Fix order is: restate the floor in measurable terms through the owning
  spec skill (never a hand edit to `SPEC.md`), then land a leg or scheduled job
  that produces the aggregate count with no per-visitor storage.
