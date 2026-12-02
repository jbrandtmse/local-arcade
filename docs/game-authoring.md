# Game Authoring Guidelines

*Binding reference for anyone (human or local LLM) implementing a game for Local Arcade. These rules restate the Architecture Spine's invariants in builder terms — when this doc and the spine disagree, the spine wins and this doc gets fixed. Cites: AD-2, AD-3, AD-4, AD-5, AD-6, AD-7, AD-8, AD-12, AD-15, AD-16, AD-26, AD-27.*

## 1. What a game is

A game is a two-part plugin — you never touch Core code:

```text
games/<game-id>/
  sim/            # pure deterministic rules. No three, no WebAudio, no DOM, no window.
  presentation/   # three.js adapter binding sim state to the cabinet's screen/marquee.
                  #   No WebAudio either (Story 2.1, AD-7): the one Core Audio
                  #   Manager owns the graph; you supply the attract recipe.
  manifest.json   # written by the metadata skill, never by hand.
  assets/         # art, attract-sound recipe (attract-sound.json, plain data
                  #   validated + inlined by the generator at build), impulse
                  #   mapping, dialogue trees.
```

The sim half must run headless in Node in seconds — that's what the CI gates consume. If your rules can't run without a browser, the split is wrong.

### The hooks (names verbatim)

```js
tick(dt, input)   // dt is ALWAYS 1/60 tick units; input = { controls } — nothing else
attract()         // one-shot switch into attract mode (called by kernel)
autoplay(seed)    // one-shot switch into auto-play (Patrons); may be absent only for presentationOnly
events()          // pull this tick's plain-data event list: [{type, payload}, ...]
snapshot()        // plain serializable game state (see §5)
```

`stateHash()` is computed for you by the Core contract wrapper over your `snapshot()` — a game that defines its own `stateHash` is lint-red (AD-5). The kernel calls `tick()` then `events()`, once per global 60Hz tick (AD-8).

### Canonical events (AD-6)

- Every game **must** emit `gameEnded` or `roundBreak` to end an autoplay run — this is what makes "busy is a texture, not a lock" true.
- Scores go out as `scoreSubmitted` with payload `{score: number, initials?: string}`. Never write scores yourself; the kernel owns tables.
- All other event type names are game-local. Patron reactions come from your authored impulse-mapping data asset, not from you animating anything: emit the event, the kernel reacts (AD-23). Your adapter touches only your own cabinet.

## 2. Pseudo-randomness: the injected rng

You never roll your own randomness, and you never seed yourself:

```js
// Provided by the contract wrapper at instantiation — never construct your own:
rng.uniform()            // [0, 1)
rng.range(min, max)      // float in [min, max)
rng.rangeInt(min, max)   // integer in [min, max]
rng.pick(array)
rng.weighted(items, weights)
```

Rules (AD-4):

- `Math.random()` is **lint-red** in the sim half. The wall-clock family — every member of a `Date`/`performance` receiver (`Date.now`, `Date.parse`, `Date.UTC`, `performance.now`, `performance.timeOrigin`, bare `Date`/`performance`, all global spellings, bracket and chain and destructured forms) — is **lint-red in BOTH halves** (AD-3 both-halves law, Story 3.2). There is no legit exception.
- The seed is resolved by the kernel: attract/Patron instances get a *derived* seed (Manifest `seed` + instance role); a human player's session gets a *fresh random* seed — the player still gets surprise, and the run is still fully recorded. You never choose or see your seed directly.
- **Call rng only inside `tick()`.** An rng call in `attract()` setup outside a tick, or in a timer, breaks reproducibility.
- **The rng's cursor is part of your state.** Include it in `snapshot()`:

```js
function snapshot() {
  return {
    shipX: state.shipX,
    // ... all game state ...
    rng: rng.getState(),   // plain numbers, e.g. [s0, s1, s2, s3]
  };
}
```

If you roll a custom generator, make its state a plain array of numbers and restore it from that array — never reseed from time.

### Deterministic math (AD-4)

Engine-variable transcendentals — `Math.random` plus the 22 fns `sin/cos/tan/asin/acos/atan2/atan/pow/exp/log/log2/log10/hypot/cbrt/expm1/log1p/sinh/cosh/tanh/asinh/acosh/atanh` (AD-4 amended, DW-8 widened, Story 3.2) — are **lint-red in the sim half**, and so is the exponent operator `**`/`**=` (the `Math.pow` spelling; write powers as plain products). Browsers and Node are free to differ, and your run must replay bit-identically in CI. Use the Core deterministic math module instead — the wrapper injects it as `ctx.math` at instantiation, the same seam as the rng; your sim never imports from `core/contract/`. Basic `+ - * /` are fine. Physics-looking math belongs inside `tick()` with a **fixed substep count** you control.

## 3. Controls: declared schemes, never devices

Games don't bind key listeners and don't know about keyboards. You **declare a control scheme in the Manifest**, and the kernel maps physical devices onto it each tick:

```json
"controls": {
  "vocab": 1,
  "axes":   ["move"],
  "buttons": ["start", "jump", "fire"],
  "aim":    []
}
```

Slot kinds have a fixed value grammar — this is what keeps two games meaning the same button the same way:

| Kind | Value each tick | Notes |
| --- | --- | --- |
| `axis` | number in [-1, 1] | level signal; kernel combines key pairs (W/S → one axis) |
| `button` | `{down: boolean, pressed: boolean}` | `down` = held level, `pressed` = rising edge this tick (jump edges!) |
| `aim` | `{dx, dy}` | per-tick deltas (mouse-look style); empty in v1 unless declared |

Reading rules (AD-7):

- Read input **only** via `input.controls.<slot>` inside `tick()`. Never inside `attract()`/`autoplay()` setup.
- Never add `window`/`addEventListener` input listeners — lint-red in both halves. When wrapping an existing game (e.g. Moon Patrol's `input.js`), adapt at the seam: throw its input layer away and feed the declared slots.
- Declare only what you use; unused declared slots are noise, invented one-off slot names are schema-red.

**The vocabulary is additive and versioned.** Pointer-lock look + WASD + mouse buttons are the v1 device side. Spinner, twin-stick, extra-button, and mouse-aim primitives will arrive later as new kinds under a bumped `vocab` — they extend the menu; they never retype what's already on it, and no future control addition can break your game. When your game genuinely needs a control the vocabulary lacks, that's an epic request, not a workaround.

### Score tables are presentation-side (AD-16)

Personal Bests and Patron scores render **from the adapter** via the Core storage service. The sim's tick input carries only `controls` — the sim never reads, branches on, or stores score-table content (L0-red). Your score screen: read the service in `presentation/`, draw it on the cabinet screen.

## 4. Timing and sleeping machines (AD-27)

Your sim may **not be ticked every real-world second**: distant machines sleep and idle-pulse until the player gets near or looks. This is normal and never happens to a machine a visitor is playing. So:

- Express everything in **ticks** (sim time = your own tick count), never wall-clock, never "frames since page load".
- Don't assume continuous pacing across modes: an attract cycle in wall-time may stretch while sleeping; that's fine as long as it *always advances* while awake — a stateHash must change every attract cycle or L2 flags a Dead Machine (AD-8).
- No timers, no promises that mutate state, no rAF. All mutation happens inside `tick()`; state is deep-frozen between ticks and an out-of-tick write throws (AD-15).

## 5. Snapshot and stateHash discipline (AD-5, AD-15)

`snapshot()` returns **plain serializable data**: numbers, strings, booleans, null, arrays, objects.

- No class instances, `Map`/`Set` (serialize to sorted arrays instead — rebuild order must be canonical), `Date`, functions, three.js objects, typed-array views of live buffers.
- Floats are fine (same engine replays deterministically thanks to §2's math rule); don't format them to strings.
- Keys don't need manual sorting (the wrapper canonicalizes), but your *game logic* must not depend on `Object.keys` order of rebuilt collections.
- Include the rng cursor (§2). If the run is deterministic, your snapshot + recorded inputs reproduce it — that's the whole contract.

## 6. Recording, replay, and reporting — all kernel-owned (AD-26)

**Never write your own logging, debug traces, or replay code** — the kernel records every instance it drives: `{gameId, bundleRef, seed, inputChanges (tick-indexed), periodic + final stateHash}`, with a fault marker `{tick, errorId, lastGoodHash}` if you throw.

- Reproducing a bug report: `tools/replay <recording.json>` re-drives your sim headless through the same contract harness; in-room playback shows the run on the cabinet's screen. If your sim misbehaves, periodic hashes will show exactly where divergence starts — usually an illegal nondeterminism source (see checklists below).
- Your sim throwing is survivable (the supervisor catches it and keeps the cabinet performing) but is always a **defect**: it surfaces as a Dead-Machine defect with your fault marker. Don't swallow errors internally to avoid it.
- Never `fetch()` anywhere; never touch `localStorage` — the room's one allowed network call is the kernel's report POST.

## 7. Manifest essentials (AD-12)

Written by the metadata skill against `ci/manifest-schema.json` (since Story 3.3 authoring and placement split: the Registration skill never edits the Manifest — it only places the authored file's row in the ledger); relevant to authoring:

- `id` = kebab-case = directory name, stable across refurbish.
- `seed` — the *sole* seed source for derived instances.
- `controls` — your declared scheme (§3). Every declared slot must have a row in the seat-key table (`core/input/seat-keys.ts` — the same table the kernel routes devices through): the Instruction Card's CONTROLS block is derived from it, and a declared slot with no binding is a generation refusal — `tools/gen-cards.mjs` dies before writing a byte, and the CI drift step (regenerate all three generated/ artifacts + `git diff --exit-code`) is where that refusal reddens; the card never advertises keys the kernel won't route (Story 3.5, DW-78).
- `attribution` — your Game's provenance, printed VERBATIM on the cabinet's Instruction Card and nowhere else in the room (AD-12 single source; AD-24: attribution appears only on instruction cards — the character lint reddens it anywhere else, Story 3.5).
- `rulesText` — `assets/rules.txt`, the rules the card prints verbatim (the path is conventional like the attract recipe's; the field names the file). Budgets enforced at build by `tools/gen-cards.mjs`: one rule per line, at most 10 non-empty lines, each at most 80 characters, and the whole composed card must fit its sheet at the typography floors — over budget, the generator dies pre-emission citing your id and the tripped budget (Story 3.5).
- `busy` — desired busy-presence for the Patron scheduler.
- `cabinetType` — `"stand-up"` for the v1 cabinets. The Layout System (Story 3.4) reads it: `"pinball"` Manifests bind to the Pinball Corner's pre-declared slots instead of the Wall Slot rows (the corner stays unactivated in v1 — no pinball game ships), and the value is the input to Story 3.6's shell selection. You never choose a slot; placement is derived from your row at build time.
  **Shell law (Story 3.6): `cabinetType` equips one standard Core-owned shell.** `"stand-up"` and `"sit-down"` (cabinet + attached bench, both hard-corner profiled assemblies) are modelled in `core/room/cabinets.ts` `SHELL_BY_TYPE`; the shell — body, mounts, bench, screen/marquee/coin-door/card positions — belongs to Core and rides the placement's slot geometry, never your code. **A Game never invents furniture**: no custom cabinet models ship in v1 (a future shell enters by its own epic, as data added to that map, and must fit the slot config's pre-declared footprint envelope). Your Manifest choosing an unmodelled `"cabinetType"` is a loud throw naming the type at render build, not a silent default.
- `presentationOnly: true` — museum class: still needs a real per-tick sim half (what it shows must be simulated), but no `autoplay()`.

### Attract-loop recipe (`assets/attract-sound.json`, Story 2.1, AD-7)

The Core Audio Manager owns the one WebAudio graph; your Cabinet's attract sound is **plain data** the build inlines into the registry. The recipe lives at the conventional path `games/<game-id>/assets/attract-sound.json` — since Story 3.3 there is no path to set anywhere: `tools/gen-registry.mjs` derives it from the game's `arcade-ledger.json` winner row, and when the file is present it shape-validates and embeds it; when absent the entry simply carries no attract sound (a bad recipe fails the build, never the browser). It is still NOT a manifest field (AD-12's field set has no `attractSoundPath`, and `ci/manifest-lint.mjs` rejects it as an unknown key; the field enters the manifest only when the spine's AD-12 list gains it). Shape and enforced bounds:

```json
{ "sampleRate": 22050, "loopSeconds": 1.6, "wave": "square", "gain": 0.45,
  "notes": [ { "start": 0, "end": 0.2, "freq": 440, "amp": 0.8 } ] }
```

- `sampleRate`: integer in [8000, 192000] — the `createBuffer` range.
- `loopSeconds`: positive finite; `loopSeconds x sampleRate` must round to at least 1 sample (an empty render fails the gate).
- `wave`: `"square"` or `"triangle"` — shared by every note.
- `gain`: master gain in [0, 1]; `notes[].amp` in [0, 1].
- `notes[].start`/`end`: seconds with `0 <= start < end <= loopSeconds`; `freq`: positive — keep it below `sampleRate/2` (Nyquist) or the note renders silently aliased (the gate bounds positivity only).
- Unknown keys are rejected at every level, with entry-indexed messages.

Worked example: `games/moon-patrol/assets/attract-sound.json`; type: `AttractSound` in `core/contract/wrapper.ts`. Occlusion and level law is Core's (Story 2.1) — you author the loop, the room decides how it reaches each ear.

## 8. L0 pre-flight checklist

Run before asking for review — every line is a lint rule:

- [ ] sim half imports nothing from `three`, WebAudio, DOM/window, or other games
- [ ] neither half names `AudioContext`/`webkitAudioContext`/`OfflineAudioContext` (bare, `new`, on any global receiver — `globalThis`/`window`/`self`/`top`/`parent`/`global` — or destructured) — the Core Audio Manager owns the one graph; your attract sound is an `assets/attract-sound.json` recipe, never a node (Story 2.1, AD-7; `node ci/lint-bans.mjs` checks both halves)
- [ ] no wall-clock in EITHER half (AD-3 both-halves law, Story 3.2): every member of a `Date`/`performance` receiver is red — `Date.now`, `Date.parse`, `Date.UTC`, `performance.now`, `performance.timeOrigin`, bare `Date`/`performance`, `globalThis`/`window` spellings, bracket and optional-chain forms, destructures
- [ ] no engine-variable math in the sim — the Core math module only (AD-4, DW-8 widened): `Math.random` plus the 22 transcendentals `sin/cos/tan/asin/acos/atan2/atan/pow/exp/log/log2/log10/hypot/cbrt/expm1/log1p/sinh/cosh/tanh/asinh/acosh/atanh`, and the exponent operator `**`/`**=` (the `Math.pow` equivalent — spell squares as plain products). The ban binds the sim half only: the presentation adapter legitimately uses engine Math
- [ ] no timers/rAF/promises mutating state; all mutation inside `tick()`
- [ ] rng calls only inside `tick()`; `rng.getState()` inside `snapshot()`
- [ ] input read only via declared `controls` slots inside `tick()`; no listeners; no device knowledge
- [ ] no reading of score tables / storage services from the sim half
- [ ] `gameEnded` / `roundBreak` reachable from `autoplay(seed)` in bounded ticks; scores via `scoreSubmitted` only
- [ ] `snapshot()` is plain-serializable, no Map/Set/class/Date
- [ ] no `fetch`, no `localStorage`, no self-logging, no custom `stateHash`
- [ ] manifest: schema-valid, `controls` declared, attribution intact
- [ ] Instruction Card law (Story 3.5): `assets/rules.txt` ≤ 10 non-empty lines, each ≤ 80 chars, and every declared `controls` slot has a `core/input/seat-keys.ts` row — `tools/gen-cards.mjs` composes the card (heading + rules + CONTROLS + attribution) and dies pre-emission on overflow or an unbound slot — `npm run cards` and the CI drift step are where that refusal reddens (the build chain itself never regenerates the card); `node ci/character-lint.mjs` gates the lettering families, confines attribution markers to card content, and bans non-diegetic UI markers (AD-24/DW-21/UX-DR19)
- [ ] `ci/l1-budgets.json`: record your game's measured L1 budget (DW-80) — run `node ci/l1-gate.mjs --game <id>`, read the citation's endTick, and add `"<id>": { "autoplayCap": <2x endTick>, "measuredEndTick": <endTick>, "measuredOn": "<node version>" }`; an unrecorded game falls back to the 40000 default cap

The gate ladder (Story 3.2, the same one CI runs per push): `node ci/manifest-lint.mjs --game <id>`, `node ci/lint-bans.mjs --game <id>`, `node ci/depcheck.mjs` (repo-wide — the direction law has no per-game scope), then the character leg (Story 3.5): `node ci/character-lint.mjs` (repo-wide — the room's lettering stays in character: every text source maps to a declared family (AD-24's print quartet plus the DW-21 screen-zone family), attribution markers live only inside Instruction Card content, and no HUD/crosshair/waypoint/minimap/tooltip/confirmation chrome is printed anywhere in the room), then the placement leg (Story 3.4): `node ci/layout-lint.mjs --game <id>` virtual-appends your row and replays the whole history through the Layout System — your cabinet must find a slot whose front plane clears the 1.20 m aisle law against walls, pillars, and every standing cabinet; the refusal vocabulary is **"room full"** (all 20 Wall Slots stand), **"aisle lint"** (free slots exist, none passes), and **"pinball corner full"** (a `"pinball"` Manifest arrives when all three Pinball Corner slots are claimed) — any one of them is a red gate like any other. Then headless L1: `node ci/l1-gate.mjs --game <id>` runs the sim through the contract at dt 1/60 inside the recorded tick budget in `ci/l1-budgets.json` — cap overrun with no `gameEnded`/`roundBreak` is red, and every number there names the interpreter it was measured on. For a built bundle, `node ci/sealed-check.mjs` rides `npm run build` — which also re-runs the layout and character lints over the committed history, so a drifted slot config or off-character lettering stops the build. The `contract-test` skill orchestrates the whole ladder and relays exit codes verbatim. Story 3.3 added the machine consumer of the same verdict: `node tools/ledger-append.mjs --game <id>` runs the ladder itself and appends your game's registration row to `arcade-ledger.json` ONLY when every leg exits 0 — a red gate stops the run and the ledger is never touched (red gate = game cannot be placed).

When gates are green, the Registration skill runs the append tool, the ledger gains your row, and the Layout System places your cabinet: at the next build `tools/gen-placements.mjs` replays the ledger history over the Wall Slot config and freezes the census into `generated/game-placements.ts` — first free lint-passing slot in fill order, machines never move, refusals can't reach the ledger. That's the install.
