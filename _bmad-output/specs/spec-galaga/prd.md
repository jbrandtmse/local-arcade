---
title: 'Galaga — per-game PRD material (Story 3.9 Game #2)'
status: final
created: '2026-12-06'
updated: '2026-12-06'
---

# Galaga — game-level product record

Feeds the epics step for the Game cycle started by `pipeline-init`. The
binding contract is `SPEC.md` (same folder) + `research.md`; this PRD adds
the experience/feature framing the epics acceptance rows consume. Nothing
here re-decides SPEC constraints; admission infrastructure is owned by the
Story 3.9 implementation spec.

## Product

The second Cabinet in the arcade: a Galaga (1981, Namco) walk-up stand-up
machine, built from scratch as a two-part plugin, admitted exactly like
moon-patrol will be admitted a second time — through the ladder, not by
hand. It is the SM-2 proof case: spec → placed Cabinet, zero Core edits
during admission, zero manual placement.

## Experience

A visitor walks up, presses start on a busy attract loop whose theme is
recognizable eyes-closed, and steers one fighter left/right along the
bottom lane. Enemy formations breathe above; periodically fighters peel off
in curved dives. One shot line up, one bullet at a time feel; a hit costs
a ship, three ships and out — the score submits, the cabinet slams its
reaction, and attract returns. Clearing a wave opens the next, harder; the
wave break is a visible beat, not a reset. Across the room the machine is
readable by sound: formation hum, dive whistle, wave-break chime, and the
theme on attract.

## Features (capability framing for epics acceptance)

- F1 **The game body (CAP-1):** waves, dive threats, lives, score by
  enemy type × state; autoplay demonstrably ends — the acceptance stamp is
  the cited gate contract, not inlined criteria.
- F2 **The screen (CAP-2):** attract liveness, the lane, formations,
  score table; paints only from snapshot state.
- F3 **The voice (CAP-3):** attract-sound recipe, impulse mapping, rules
  lines, and the authored dialogue banter tree whose consumption is a
  later story's — its acceptance is that it EXISTS as authored tree data.
- F4 **The paperwork (CAP-4):** the Manifest, authored by the metadata
  skill, schema-gate green; attribution credits the authoring model.
- F5 **The admission (CAP-5):** the full ladder green pre-row, the row
  lands, the censuses observe a placed Cabinet with its Instruction Card;
  SM-2 evidence (zero Core edits, zero hand-placement, reproducible
  layout) comes from the implementation spec's admission witness.

## Success measures (game level)

The append command exits 0 green end-to-end; the Cabinet stands at the
next free Wall Slot in every census; a fresh environment replays the same
layout and the same autoplay run.

## Open items

- Capture/dual-fighter fidelity: deferred (SPEC non-goal; golden-age
  anchor epic question, `research.md`).
