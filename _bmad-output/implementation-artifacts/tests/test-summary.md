# Test Automation Summary — Story 3.17 (QA stage, 2026-12-10)

Target: the delivered scope of Story 3.17 (baseline `9ca760a`; delivery `96525c1`; stage HEAD `c56847a` lead bookkeeping; branch `ARC-1-epic3`). Acceptance: the patron-handoff / authored-banter / diegetic-subtitle laws at the ROOM tier in a live browser. Framework: the project's convention — `node --test` + the `tools/browser` CDP rig; no new dependency. Stage constraints honored: nothing committed (tree left uncommitted per the stage file), no push; `arcade-ledger.json`, `core/tuning.ts`, `.github/workflows/`, `_bmad-output/planning-artifacts/`, `deferred-work.md` untouched; `generated/` touched ONLY by the sanctioned P3b plant and restored via `git checkout HEAD --` (generator never run).

## Gap-hunt result
1. **The live-room voice tier was the gap (Rule 3).** The dev tier's banter/patron witnesses ride unit seams and the smoke tier; the subtitles-OFF posture declined at L2 entirely, and the shipped defects this story's review passes named (single-slot hold collapse, unbounded fire-rate backlog, latch-string-only OFF pin) are exactly the shapes only a LIVE room can witness. `tools/room-voices-qa.test.ts` (NEW, 3 boot legs) closes it: boot A (no-tree negative + seeded arrival + handoff pair), boot B (asset∪HANDOFF membership, occurrence-0 pair order, dwell floors, coalesce bound, NEAR freeze/FRESH re-approach), boot C (REAL Settings panel via trusted clicks: OFF blank-paper-on-every-frame + hold-liveness-under-blank + loop liveness + gate-wrap bound arm; ON repaint; volume-0 still paints).
2. **Membership joined where character-lint cannot reach:** boot B's paint-stream join runs against the on-disk `games/galaga/assets/dialogue.json`, so a `generated/game-registry.ts` line-swap surfaces as an outsider in the LIVE paint stream (witnessed).
3. **No vacuity:** 7/7 plants witnessed red at named arms (below); boot A's no-tree arm is a negative with a witnessed positive twin (the pair paints); the OFF-window liveness arms run on a flushed, tick-stamped subject set (see Decisions).

## Generated Tests
- [x] `tools/room-voices-qa.test.ts` (QA, NEW, 3 legs) — joins the `browser-QA (cap 1)` tier.
- [x] `tools/run-tests.test.ts` (QA, membership line) — `tools/room-voices-qa.test.ts` added to the named browser-QA list; census phase line `browser-QA (cap 1 of 8 suites, 8 cores) phase — 8 files` carries it.

## Verification run (post-QA)
- Standalone boots GREEN on the delivered tree: boot A 389 s (default GL), boot B 511.7 s and boot C 713 s (SW-GL rig — this box's DW-153 class, lead-authorized, env-gated to standalone legs). `npm run typecheck`: clean (TC_EXIT=0) at every stage step.
- Arg-free census (`node tools/run-tests.mjs`, no env, no positional args, DW-149 law): membership line witnessed; boot A GREEN 392 s, boot C GREEN 68.6 s at CI shape. Boot B + l2-audit's two quick legs + report-loop 3.13 browser leg drew the boot-phase 3D-block flake in the same run (DW-153 class, 4 of 8 browser boots — occurrence tally now 5 standalone + 4 census, all boot-phase "Needs a modern desktop browser with 3D support" page text). Two deterministic headless reds stand at HEAD unrelated to this stage: `card-e2e-qa:353`/`sitdown-e2e-qa:401` expect character-lint's relay `3 instruction card(s) + 3 claim-check sheet(s) —` but 3.17's banter sheets joined that grammar (`+ 3 banter sheet(s)`) — reported to the lead for re-anchor-or-DW; foreign test files, not touched.

## Mutation witnesses (7, each plant → named RED → revert → sha256 equals baseline)
- P1 `dialogue.ts:129` treeless fallback (653dba66…) → boot A `:384` "the no-tree Cabinet's sheet is STILL blank…" RED (baseline b51c45d9… restored).
- P2 `surfaces.ts:1009` retire → `dwellTicks/4` (f5f7798a…) → dwell-floor RED "the frozen line survived 81 ticks from the re-approach tick (floor 290)" — the floor law exists twice (re-approach + head-to-head); the earlier copy caught first (baseline 91bb1d8e…).
- P3a `surfaces.ts` feed-coalesce deleted (8727476f…) → boot B `:570` "depth stays under the distinct-eventId bound 18 — observed max 332 (mutation: delete the feed coalesce…)" RED at DEFAULT GL (CI-shape witness).
- P3b `generated/game-registry.ts` greeting → outsider swap (4db63f98…) → boot B `:531` membership RED `outsiders: [P3b plant outsider line from nowhere.]`; restore via `git checkout HEAD --` only (baseline 0a948cc4…).
- P4a `main.ts:1567` ternary neutered (5956bf2b…) → boot C `:634` "OFF sheet repaints to BLANK PAPER… (main.ts:1567's ternary is THE gate…)" RED at default GL.
- P4b `main.ts` hold-step gated on the row (ceffb7b1…) → boot C `:656` "the hold's state kept CHANGING during the OFF window (2 change samples) — … gate banterHold.step on banterSubtitlesOn…" RED.
- P5 `settings-ui.ts:749` bsub commit neutered (d65491f1…) → boot C `:614` "the trusted click flipped the row through the REAL settings-ui commit path…" RED.
All five target baselines re-verified byte-clean at stage end; `git status` shows only this stage's paths + the lead's bookkeeping.

## Decisions
- DW-153 rig law: software-GL args ride this file's launch line ONLY under `QA_SWIFTSHADER=1` (standalone legs); the census stays env-free/CI-shape or its evidence is void (lead ruling); one `DOM_TRANSITION_WAIT_MS` 15 s rider on the same gate. `tools/browser/chrome.mjs` untouched.
- `--window-size=1280,900` UN-GATED in the arm (all boots): the headless default 485 px puts the skip link below the fold (geometry witnessed: rect y 494.5..532.5, ih 485); `tools/l2-audit.mjs:326-329` already legislates "A named window size, never the default" with the exact skip-link/Back clicks GREEN at 1280,900. Viewport geometry masks no GL behavior; the census run itself stays arg-free.
- Arm fixes this stage (test surface only): recorder flush at the OFF-window boundary (drainRecorder flushes the whole standing buffer); re-teleport near the Cabinet after the exit-view Back click (Back teleports to ENTRY_SPAWN — `main.ts:1046-1051` — and the correct NEAR law freezes dwell, witnessed via the forensic sample dump); scrollIntoView + elementFromPoint hit-proof + pre-aim containment + screenshot/page-text capture on click arms.
- Runner law: no positional args to `run-tests.mjs` (DW-149); legs run background-launched + foreground SELF-POLL until `WRAP_EXIT` (no-backgrounding law after three inter-turn stalls); hard wrapper timeout per leg; bootRoom cleans up handles on mid-boot throw (fixed this stage after a 139-min leak wedge).

## Issues Encountered
- bootRoom handle leak → 139-min wedge (lead-killed; forensics: live Chrome profile `arcade-l2-profile-Ri7XtS`); fixed cleanup-on-throw + page-text diagnostic — every DW-153 miss since self-reports the boot block in its error.
- DW-153 boot-block flake: 5 standalone + 4 census occurrences, recorded; SW-GL arms banked boot B + boot C greens (green-under-SW-GL proves arm logic, not default-GL behavior — census carries the CI-shape greens).
- Boot C click arm took five serial arm-defect diagnoses (selector stripped by page close; node type-stripper nested-template syntax; below-fold geometry; whole-buffer drain; Back-teleport freeze) — each closed by forensics, never by weakening a bar; the click mechanism itself proved in bootc-8 (the lead's fallback (b) withdrawn).
- Stale clone anchors (card-e2e/sitdown-e2e lint grammar) reddened in census — content class, reported, untouched.

# Test Automation Summary — Story 3.9 (QA stage, 2026-12-07)

Target: the delivered scope of Story 3.9 (`git diff --name-only 55c35b0..HEAD` — galaga plugin, the `--candidate` tier in the three generators, the ladder's generator legs + DW-93 restore, `generated/*`, the ledger row seq 3, pipeline-init, spec-galaga artifacts). Acceptance criteria: the spec's 5 ACs + the I/O & Edge-Case Matrix + the 7 pre-named mutation witnesses. Code head at stage start: `a394c4a` (branch `ARC-1-epic3`); every stage run left HEAD unchanged. Framework: the project's convention — `node --test` over co-located `*.test.ts` / `games/**/*.test.js` (`npm test`); no new dependency. Stage constraints honored: `arcade-ledger.json` never written (no real append — an arcade row append is irreversible), `generated/` never hand-edited, planning artifacts untouched, no browser-tier substitution (none was needed; the story's user-facing surface is the build-time census, exercised via real generator invocations + the existing browser suites owned by the lead).

## Gap-hunt result

1. **The real-committed-history tier was the genuine gap.** The dev tier's admission witnesses ride fixture trees (`game-admission-e2e.test.ts`, `ledger-append.test.ts`) because a fixture is the only lawful place a ladder can append; the committed surface — the real three-row ledger, the real galaga B1 census, the real dialogue asset — had no test of its own. `tools/admission-census-qa.test.ts` (NEW, 4 legs) closes it read-only: generators run with `--root` pointing at a scratch copy of (core, games, generated, arcade-ledger.json) and `--out` inside the scratch at the committed relative depth; the repo tree is never written, scratch roots are `mkdtemp`'d and removed on exit.
2. **Refurbish posture at real history was unpinned (matrix row 4).** Fixtures prove the tier for a not-standing id; the "never double-adds the STANDING id" half at real scale was prose. Now: `--candidate galaga --op refurbished` → placement/card RECORDS byte-equal the committed census, exactly one galaga placement, one galaga card, one `id: "galaga"` registry entry line equal to the committed line, and the emitted provenance carries row 4 `galaga rev 2 refurbished … -> (no claim: id already standing)` (the replay's own per-row witness, not an end-state guess).
3. **Reproducibility at the real-history tier (matrix row 7 half).** Two scratch regens of each of the three generators: byte-identical to each other AND byte-equal to the committed census — the fresh-clone regen witness (`the clone's generated/ matches committed`) executed in-test, not just by the lead's drift trio.
4. **AC5 had no pin at all (review pass VG5 saw this; its fix rode a rejected spec edit).** The posture is now pinned directly: `games/galaga/assets/dialogue.json` exists, parses as a versioned authored tree keyed on the canonical emitted types (`gameEnded`/`roundBreak`/`gameover` among them), every branch a non-empty list of authored `{id,line}` nodes; and zero `dialogue` occurrence across the four committed census bytes, the five generator/ladder tools, and the galaga plugin JS — absence-from-machinery as the declared 3.17 posture, machine-checked.
5. **No vacuity found or shipped.** Every leg has an observed RED (mutations below); the AC2 comparison pairs RECORDS (candidate-leg provenance legitimately differs — the virtual row's witness line is asserted separately), so the compare could not pass vacuously on a differing record census.

## Generated Tests
- [x] `tools/admission-census-qa.test.ts` (QA, NEW, 4 legs) — AC3 committed-census join (B1-beside-B0, busy+marquee, card attribution verbatim from the Manifest, homage lettering); AC2 refurbish posture at real history; AC4 two-regen reproducibility + committed-equality at real history; AC5 dialogue authored-tree + zero-consumption scan. Discoverable by `npm test` (`tools/**/*.test.ts`); standalone green 4/4.
- [x] `tools/card-e2e-qa.test.ts`, `tools/sitdown-e2e-qa.test.ts`, `tools/sitdown-boot-slate-qa.test.ts` (QA REPAIR, existing delivered tests re-anchored, no new legs) — these clone-tier suites were standalone-RED at `a394c4a`: the I2 census-growth class, in the three files I2's fold did not reach. `git clone` reads committed HEAD, and implement's pass-4 ran pre-finalize (HEAD `55c35b0`, clone census 1) — the frozen `2`s/`B1`s answered there; the finalize commits landed galaga's row, the clone census grew to 2, and the frozen anchors reddened (`emitted 3 placement(s)` vs `/emitted 2/`; lint citation `cabinet-B2` vs frozen `cabinet-B1`; `3 entries` vs `/2 entr/`; boot-slate's B1-targeted claim hitting galaga's stand-up). Independence proven by moving the QA file aside — identical reds. Fix extends the live I2 fold idiom (from `placement-e2e-qa.test.ts`) into each file: fold the clone's own ledger (ops per gameId) → planted seat `B<standing>`, generator/registry/lint counts, mesh/face/canvas/halo/queue sets derived from the clone's generated census (per-cabinetType shell-part counts), boot scheduler's own tracked-cabinet set; the never-QUEUED falsifier widened from "B0 only" to "every face but the claim's" (stronger per-volume witness). Red (observed standalone, pre-fix) -> green (observed, post-fix): 2/2, 1/1, 1/1; green under the full parallel run. This retires follow-up-review named risk (1).

## Verification run (post-QA)
- `node --test tools/admission-census-qa.test.ts`: 4/4 green (baseline and final). `node --test tools/ledger-append.test.ts`: 26/26 green at baseline AND 26/26 post-mutation-revert. `node --test ci/ci-config.test.ts`: 18/18 green post-revert. `npm run typecheck`: clean with all stage changes present. The lead's baseline (all L0 legs green, drift trio byte-stable at `af71a678…`) was not re-run: no delivered SOURCE file was touched by this stage — final tree: the QA file (untracked) + the three re-anchored clone suites (`card-e2e-qa`, `sitdown-e2e-qa`, `sitdown-boot-slate-qa`, modified) + this summary + the spec `## Verification` QA section, nothing else; HEAD still `a394c4a`.
- Full-suite state at stage end: `npm test` 1104/1108. The 4 reds are the documented browser-tier parallel-load class — l2-audit-qa hermetic-concurrency, l2-audit executed-smoke (framerate 23.3 vs floor 24 under load), report-loop-qa 3.13-loop (E-probe null), wake-room-qa culling — each isolated standalone GREEN (4/4, 7/7, 2/2, 3/3; wake-room-qa isolated for the first time this stage), per the flake law. The three previously-red clone suites now pass INSIDE the full parallel run.
- Rule 19 — 5 mutation observations (one per AC; each planted → named RED → restored → `git status --short`/`git diff --stat` clean):
  - AC1: add a ladder-step line naming `ci/l1-gate.mjs` to `pipeline-init/SKILL.md` → `ci/ci-config.test.ts` "the pipeline-init skill stays a thin cycle orchestrator" RED: `the pipeline-init skill must not name ci/l1-gate.mjs — it holds no gate logic` (pre-named witness 6). AC1's artifact half (spec-galaga artifacts, acceptance stamped) is planning-artifact data this stage may not hand-edit; the skill pin is the pinning test.
  - AC2: drop the candidate splice in `tools/gen-registry.mjs` (bootstrap: `winners = []`; non-bootstrap: `winners = committed`) → `tools/ledger-append.test.ts` "DW-83 inversion" RED at exit `1 !== 0` with the live citation `generated/game-registry.ts has no entry for this game (createSim is unreachable; regenerate with npm run registry; AD-1/AD-9)` (pre-named witness 1, observed for the first time; 7 further legs reddened off the same root: green-append, L1-cap, lifecycle-asymmetry, sealed-check, L2, registration-skill-command, scratch-git-repo).
  - AC3: `manifest.json` attribution "with Claude Code" -> "by hand" → QA AC3 leg RED: `the card credits the authoring model VERBATIM from the Manifest` (diff `…with Claude Code…` vs `…by hand…`).
  - AC4: append a `` // built ${Date.now()} `` footer to the placement template in `tools/gen-placements.mjs` → QA AC4 leg RED (two scratch regens differ; neither equals the committed census — pre-named witness 7's posture at real history).
  - AC5: move `games/galaga/assets/dialogue.json` aside → QA AC5 leg RED: `the authored dialogue asset exists (the Story 3.17 precondition)`.
- Hermeticity: every generator run wrote only inside the leg's own `mkdtemp` scratch root (repo `generated/` untouched throughout — contrast the dev tier's ladder-restore path, already pinned in `ledger-append.test.ts`); scratch trees removed on exit; the real ledger was only ever read; no subagents; every test run foreground with `timeout: 600000`, one suite per call.

## Anti-vacuity verdicts
- AC2's pair structure is a mutual falsifier: the RECORDS compare must survive a provenance that legitimately grows by the virtual row — an assertion that compared whole files would pass for the wrong reason at fixture scale and fail here; the row-4 provenance assert pins the other half (a candidate that silently vanishes from the replay reddens it, as the splice mutation showed via the dev tier).
- AC5's zero-occurrence scan is pinned against vacuity by its companion existence leg (the file IS on disk and IS authored tree data — the scan subject exists) and by the AC5 mutation (a removed asset reddens existence; the scan's bite on an embedded-consumption regression is the declared 3.17 seam).
- The dev tier's witnesses 2–5, 7 remain as recorded by the implement stage and the lead's AD Layer-1 gate (9 witnesses at HEAD); this stage did not re-litigate them — the one pre-named witness with no in-run observation (witness 1) is now witnessed (AC2 above).

# Test Automation Summary — Story 3.10 (QA stage, 2026-12-04)

Target: the implemented deliverable of Story 3.10 (code head `d95d9d9` — the Moon Patrol rewrite, vendored wrap retired; branch `ARC-1-epic3` at `d15fad7`). Acceptance criteria: the spec's 7 ACs + I/O matrix + the 9 pre-named mutation witnesses, plus the lead's gate ruling 3 (injected-port-only pin, AD-16) and the DW-25 beyond-dev-tier gap. Framework: the project's convention — `node --test` over co-located `*.test.js`/`*.test.ts` (`npm test`); no new dependency. Stage constraints: `arcade-ledger.json` READ-ONLY (PB continuity proven with Map-port fixtures, never the real ledger), zero product-code edits (games/core/ci untouched — findings recorded only), no subagents, foreground-only runs.

## Gap-hunt result
The dispatch's four gap tiers, adjudicated and executed:
1. **DW-25 beyond the dev tier — the gap was REAL.** The dev's leg plants one minefield ON the pad; the span-law failure class (a neutered `extent()` branch reads NaN, NaN never filters) survives that leg for two shapes it never plants. `games/moon-patrol/sim/world_gameplay.test.js` (QA extension, 2 legs): (a) a crater+minefield OVERLAP straddling the pad's RIGHT edge — both removed, a touch-only crater (`x1 == padR`) and a beyond-pad field survive, then a sweep asserts NO surviving hazard of EITHER shape (`extent()` reused from the law's own module) overlaps the pad the buggy actually spawned into; (b) minefields straddling exactly ONE pad edge (left and right) both cleared, `x2 == padL` / `x1 == padR` touchers survive (`ground.length === 2`). Hazards are planted during the frozen dying phase (step()'s dying branch returns before any movement) so the pad edges are exact. Falsifier: dropping `minefield` from `course.js` `extent()`'s x1/x2 branch reddens all three DW-25 legs at once (M3 below).
2. **Gate ruling 3 as a machine leg — was absent; now executed.** `tools/moon-patrol-storage-qa.test.ts` leg 1 walks every `.js/.ts/.mjs/.json/.txt` under `games/moon-patrol/` and bans (i) `new StorageService`, (ii) a value-import clause carrying the `StorageService` specifier (type-only imports pass; it is an interface — `core/storage.ts:175` — so a value import could not load anyway), (iii) any raw `"arcade.` / `'arcade.` / `` `arcade. `` key string; every violation cites the offending file (`deepEqual` diff of `{file, rule, line}`). A positive anchor pins the sanctioned seam is real: the adapter calls `createStorageService({ storage: storagePort … })` — the HANDED port is what the factory receives (anchor REDs if injection is defaulted away; M11).
3. **PB continuity both shapes AT THE STORAGE LAYER — was op-tier-only (the refurbish e2e); now direct.** Same file legs 2–3: planted pre-reimplementation records (un-stamped `{initials,score}` and hib-stamped `{…,hib:true}`) on Map-backed device ports under `PB_KEY_PREFIX<uid>.moon-patrol`; leg 2 reads through `higherIsBetterFor: directionFromDisk` — the direction taken from the REAL on-disk `manifest.json` — both shapes render live (`XYZ 1200`, `ABC 48100`), `state()` marks `legacy: false`, un-stamped self-describes `hib: true`, device bytes byte-identical (`writes === []` + snapshot deep-equal); leg 3 under a flipped resolver excludes both from `rowsFor`, marks both LEGACY, bytes STILL untouched (AD-16 read-time legacy). Falsifiers: M4 (real manifest flip reddens leg 2's live/no-legacy asserts — witness 4's storage-layer ride), M12 (drop the `pb.hib === hib` exclusion → leg 3 RED), M13 (the tempting read-path legacy rewrite → leg 3's bytes assert RED).
4. **Honesty-scan census integrity — executed.** The re-anchored zero-tolerance scan (`core/no-ui-dom.test.ts:350`) reddens on a sha marker in a SOURCE file (M6a, `sim/world.js`) AND in a TEST file (M6b, `sim/course.test.js`), and its census leg fires first on an ADDED whole file (M6c: `sim/qa-probe.js` → `exactly 15 .js files (8 sources + 7 tests)` RED). Consequence honored: the QA added NO `.js` under `games/` (the new legs ride the two existing test files + one `tools/` file).
5. **All 9 spec mutation witnesses re-verified by this stage personally** (M1–M9 below), each planted → named RED → restored; the story's code footprint `23a56a1..HEAD` re-checked ⊆ the AC7 allow-list (spec :85, ruling 2).

## Generated Tests
- [x] `games/moon-patrol/sim/world_gameplay.test.js` (QA extension, +2 legs) — the DW-25 pad-shape gap legs above.
- [x] `tools/moon-patrol-storage-qa.test.ts` (QA, NEW, 3 legs) — injected-port scan (+positive anchor); storage-layer PB continuity (direction-preserving refurbish, real-manifest resolver); flipped-direction LEGACY detection. Fixture idiom only (Map ports, planted records); the real ledger untouched.
- [x] `games/moon-patrol/presentation/adapter.test.js` (QA re-anchor) — the score-table test's planted device bytes now key through Core's exported `VISITOR_KEY`/`PB_KEY_PREFIX` instead of retyped `"arcade.*"` strings; behavior legs unchanged. Required by ruling 3's letter: the old raw strings would have reddened leg 1 at baseline (recorded decision below).

## Verification run (post-QA)
- `npm test`: **872/872 pass** (867 at dev finalize + the 5 QA legs; ~213 s). `npm run typecheck`: clean. `node tools/ledger-validate.mjs`: GREEN — 1 winner, 1 live: moon-patrol rev 2. `node tools/gen-registry.mjs && git diff --exit-code -- generated/`: DRIFT-OK. No mutation left in the tree (`git status` shows only the three QA test files).
- Rule 19 — 16 mutation observations, every one RED then restored (M-code: mutation → observed RED):
  - M1 (witness 1, AC1): `if (!stands)` → `if (false && !stands)` in `tools/ledger-append.mjs` → refurbish continuity e2e RED: `the refusal cites the standing precheck (op-history tie, DW-86): expected: /refuses before the gate ladder/`.
  - M2 (witness 2, AC2): plant `const qaWitness = performance.now();` in `sim/index.js` → `node ci/lint-bans.mjs --game moon-patrol` exit 1: `games\moon-patrol\sim\index.js:19:21: no-performance-now (sim time = tick count; AD-3)`. (The witness's mid-ladder half rides the ladder's verbatim `ci/lint-bans.mjs` child — `ledger-append.mjs:101-104` — the same exit the gate ladder sees; not re-executed against the real ledger, which is READ-ONLY at this stage.)
  - M3 (witness 3, AC3/DW-25): drop `|| item.type === 'minefield'` from `extent()` → THREE legs RED: dev's `the x1/x2-spanning minefield ON the pad is removed (DW-25)`; QA overlap leg `the x1/x2 minefield overlapping the crater is removed too (both shapes, same moment — DW-25)`; QA straddle leg `the minefield straddling the pad LEFT edge is cleared`.
  - M4 (witness 4, AC4): `manifest.json` `scoreHigherIsBetter: true → false` → `manifest-semantics.test.js` RED (`semantics identity is byte-equal across the Story 3.10 rewrite`); QA storage leg 2 RED (`un-stamped best renders live through rowsFor (the direction on disk is higher-wins…)`); `node tools/ledger-validate.mjs` violation: `row 1 (moon-patrol): manifestRef does not match sha256 … row carries bf66b547…, manifest hashes to dfbd7428…; content drift/tamper with no new row (AD-9)`.
  - M5a (witness 5, AC5): `attractT += dt;` frozen in `sim/index.js` → `node ci/l1-gate.mjs --root . --game moon-patrol` exit 1: `conformance: attract cycle 0 left the stateHash unchanged — Dead Machine (AD-8/AD-15) [game moon-patrol, tick budget 11686]`.
  - M5b (witness 5, AC5): `attract-sound.json` gain 0.45→0.44 → adapter.test.js RED (`attract-sound.json frozen`, actual `9ec4df42…` vs pinned `c58603b0…`) AND `core/audio/synth.test.ts` RED (`authored recipe: pinned loop length and pinned hash of the samples` — "recipe + renderer drift turns this red").
  - M6a/M6b/M6c (witness 6, AC6): see Gap-hunt 4 — the scan names `games\moon-patrol\sim\world.js`, then `games\moon-patrol\sim\course.test.js`, then the census assert for the added file.
  - M7 (witness 7, AC7): one comment line into `core/storage.ts` → the footprint check (`git diff --name-only` vs the AC7 allow-list, spec :85; scoped to CODE commits by ruling 2) REDS — `core/storage.ts` is not on the list (`games/moon-patrol/**`, `generated/**`, `ci/l1-budgets.json` + `ci/l1-gate.test.ts`, `tools/refurbish-continuity-qa.test.ts`, `core/no-ui-dom.test.ts`, + ruling-2's three history re-anchor `tools/*.test.ts`). The story's committed code footprint verified ⊆ that list.
  - M8 (witness 8, DW-80 budget honesty): cap 11686→3000 in `ci/l1-budgets.json` → `ci/l1-gate.test.ts` REAL-repo leg RED (~6.7 s run): `conformance: autoplay run 0 reached no canonical gameEnded/roundBreak within 3000 ticks (AD-6/AD-8) [game moon-patrol, tick budget 3000]` — the re-recorded number is load-bearing.
  - M9 (witness 9, entry convention): rename `sim/index.js` → `node tools/gen-registry.mjs` exit 1: `winner (moon-patrol): sim source not found: games/moon-patrol/sim/index.js (sim paths derive by convention and must exist under games/moon-patrol/sim/ — AD-1 plugin direction)`.
  - M10 (ruling-3 leg): plant `import { StorageService } …`, `new StorageService({})` and `"arcade.pb.witness"` in `presentation/sprites.js` → scan leg RED naming `games/moon-patrol/presentation/sprites.js` three times, one per rule (construction / raw key / value-import).
  - M11 (ruling-3 anchor): `createStorageService({ storage: storagePort ?? browserStoragePort() })` → `({ storage: browserStoragePort() })` → the positive anchor RED (`the handed storagePort is the port the factory actually receives`).
  - M12/M13 (CAP-11 legs): see Gap-hunt 3.
- Restore proof, CRLF law met from this story's side (3.5's hazard, inverted): index blobs are LF; the worktree files `games/moon-patrol/{sim/course.js,sim/world.js,manifest.json,assets/attract-sound.json}` + `ci/l1-budgets.json` are w/CRLF under `core.autocrlf=true` (no `.gitattributes` pin). A `git cat-file blob HEAD:<path> > <path>` restore there is byte-equal to the HEAD blob (`git hash-object` == `git rev-parse HEAD:<path>` recorded for all: course.js `a574ab79…`, world.js `290288bf…`, index.js `c6d7545b…`, sprites.js `0d7b671f…`, adapter.js `b84d2f0e…`, course.test.js `f3fc7de5…`) but flips the worktree to LF and `git status` reports a phantom ` M`. Final proof for the w/CRLF files is therefore the checkout form: `git checkout HEAD -- <path>` + `git diff --exit-code -- <path>` CLEAN (recorded per M). For w/LF files both proofs hold.
- Hermeticity: no runtimes beyond named foreground spawns; `:5174` untouched; the real `arcade-ledger.json` never written (validator + gen-registry run read-only; gen-registry emits byte-identical, drift-pinned); every mutation restored before the final suite; no `_bmad-output/planning-artifacts/`, `sprint-status.yaml`, `deferred-work.md` or `unattended/` touch.

## Anti-vacuity verdicts
- No vacuous witnesses found. Every leg added this stage has an observed RED mutation (M3, M4, M10–M13); the scan's silence-on-clean is pinned against vacuity by the positive anchor (M11) and by the file-reach asserts (adapter.js present, ≥15 scannable files — a new game file enters the scan automatically, matching the honesty-scan census idiom). The dev tier's own witnesses re-ran green at baseline before each plant (867/867 at stage start).
- The PB continuity pair is a mutual falsifier: leg 2 asserts live-under-disk-direction, leg 3 asserts excluded-under-flip; either comparison breaking reddens exactly one (M4/M12).

## Findings (product bugs)
- **None.** The rewrite's sim, adapter, manifest, budgets, honesty scan and continuity chain behave as pinned; the QA stage touched no product code.
- Deviations (recorded, spec-cited): (1) witness 6 was executed as a sha-marker plant into a source file, a test file, and a census-visible added file rather than literally "copy a vendored wrap file back" — the zero-tolerance scan (re-anchored per AC7/lead ruling 1) reddens identically on the marker and the census assert; (2) witness 2's second half ("the append refuses mid-ladder, ledger untouched") was reasoned through the ladder's verbatim `ci/lint-bans.mjs` child rather than re-executed against the real ledger (READ-ONLY constraint), with the named lint RED observed directly.

## Decisions (unattended stage, spec/spine-cited)
- **Ruling-3 wording vs the shipped seam.** The pin bans constructing/importing a storage CLASS and retyping device keys; the adapter consumes the service through Core's sanctioned factory + handed port (`createStorageService`, `browserStoragePort` default) — the same seam the 3.10 split-ban in `core/no-ui-dom.test.ts` blesses (AD-16 single-owner). The machine leg therefore bans `new StorageService`, value-imports of `StorageService`, and raw `arcade.*` strings, and additionally pins the seam stays real (anchor), instead of banning the factory itself.
- **adapter.test.js raw-key re-anchor is a test-layer fix (authorized), not a finding:** the file's planted rows carried raw `"arcade.pb…"` strings; under ruling 3's literal scope (`games/moon-patrol/**`) the new scan would have reddened at baseline. The rows now ride Core's exported pin constants — strictly stronger (they key through the single-owner module).
- **No new `.js` under `games/`** — the honesty-scan census (15 .js) is the AC6 pin; the DW-25 legs joined the existing sim test file, the storage legs live in `tools/`.
- Fixture direction source: leg 2 reads the resolver from the real `manifest.json` (directionFromDisk idiom, refurbish-continuity precedent) so witness 4's flip lands on this leg too; leg 3's flipped resolver is hardcoded on purpose (the detection class, not the shipped direction).

## Coverage
- AC1: witness re-observed (M1) + continuity e2e green at baseline. AC2: M2. AC3/DW-25: dev leg + the two gap legs, all falsified by M3. AC4/CAP-11: M4 three-way + legs 2–3 with M12/M13. AC5: M5a (l1 Dead Machine) + M5b (asset byte-pin + synth recipe pin). AC6: M6a/b/c. AC7: M7 footprint witness + committed-footprint ⊆ allow-list re-check. DW-80: M8. Entry law: M9. Ruling 3: leg 1 + M10/M11.

## Next Steps
- Lead: commit this file + the three QA test files (explicit pathspecs); the AC7 code footprint re-check at the final gate already passes (`23a56a1..HEAD` ⊆ allow-list, `core/no-ui-dom.test.ts` the single Core exception).
- 3.11+ inherits: the injected-port scan and the storage-layer CAP-11 legs are generic templates for the next refurbish (the positive anchor is the pattern for ruling-3-style pins).

---

# Test Automation Summary — Story 3.6 (QA stage, 2026-12-02)

Target: the implemented deliverable of Story 3.6 (`fd8be03..adae1de` — 22 files, +1986/−104: the `SHELL_BY_TYPE` map + sit-down shell in `core/room/cabinets.ts`, the `treatmentHue` branch + `GLOW_SITDOWN`, the scene shell branch + loud throw, the DW-77 tick-state zoom + dominance fit law in `core/seat.ts`, the DW-76 per-volume "QUEUED" slate (surfaces + main glue), the shell-keyed camera branch, the cue-panner keying). Acceptance criteria: the spec's Tasks & Acceptance + I/O & Edge-Case Matrix. Framework: the project's existing convention — `node --test` over co-located `*.test.ts` (`npm test`); no new dependency. CLI-only tier: no browser, :5174 (the owner's Vite server) untouched, the ledger and every ledger script untouched, the shipped census stays exactly 1 — clone scratch only.

## Gap-hunt result
The four gap targets from the dispatch, adjudicated and executed:
1. **Review-authored integration legs falsify — confirmed.** `core/audio/manager.test.ts` sit-down cue-panner leg: dropping the `cabinetType` argument from `coinDoorPoseFor` reddens ONLY that leg (1 fail / 33, stand-up census legs green). `core/seat.test.ts` sit-down-through-`SeatTrackEntry.placement`-seam leg: dropping the `entry.placement ??` arm of `placementFor` reddens exactly it (1 fail / 14). Both are real falsifiers, not incidental greens.
2. **DW-76 repaint guard cannot mask a never-repainting face — proven by construction AND by mutation.** The leg asserts `repaintGuard < 60` after the pump-until-paint loop; starving the B0 face of every composite (`volumeId === "cabinet-B0"` skip in the composite loop) exhausts the guard and reddens that assert — a silent face is a RED face, never a skipped one. (For a PRESENTED face like B0's, paints flow every frame regardless of the flip gate, so the guard's slack is never load-bearing for the slate reading itself.)
3. **The two matrix rows the reject list called census-2-only are now executed at scratch tier.** `tools/sitdown-boot-slate-qa.test.ts` (QA, new): a scratch clone grows a second busy sit-down cabinet (planted Manifest + minimal contract sim + no-op presentation, clone gen-registry/placements/cards regenerated), the CLONE's shipped `core/main.ts` boots in-process on the boot-qa fake-browser rig, the E wait-claim lands at B1 only, and the LIVE faces show exactly one QUEUED per repaint at B1's face while B0's face letters NEXT on every repaint and NEVER a QUEUED (M10: re-keying the trailing queued arg to `announceByVolume` reddens the never-face assert exactly). `core/main-boot-qa.test.ts` [DW-77 ramp-OUT] leg (QA): the scheduler's visitor-seated gameEnded flip (no E, no synthetic attract — the matrix row's named provenance) walks the live camera strictly back out on tick state within PLAY_ZOOM_RAMP_TICKS while the Visitor stays seated (M9: deleting `st.instance.attract()` runs the flip-guard out red).
4. **Dominance arithmetic pin can fail — confirmed.** `PLAY_VIEW_DOMINANCE_FLOOR` 0.6→0.9 reddens the seat fit-law pin (stand-up close pose 0.79 fails the floor).

Implement's AC witnesses were ALSO each re-demonstrated at QA with lighter mutations (shell-throw softening, treatment-line delete, seam drop, floor widen, census plant straight into `generated/game-placements.ts`, queued arg → false) — ten mutations observed red, ten byte-identical restores (`git -c core.autocrlf=input checkout HEAD -- <path>`, `git hash-object` == HEAD blob), all recorded with hashes in the spec's `## Verification`.

## Generated Tests
- [x] `core/main-boot-qa.test.ts` (QA extension) — "Story 3.6 boot tier [DW-77 ramp-OUT]": scheduler-canonical-end zoom-out at the shipped camera, chair law intact, FOV invariant in both directions; self-arming, leaves the visitor standing; passes solo (regex pattern) and in-file (18/18).
- [x] `tools/sitdown-boot-slate-qa.test.ts` (QA, new) — clone-boot slate personal-vs-room row above; hermetic (temp clone removed on exit, repo `generated/` drift-pinned at the end, per-file process isolation).

## First-run failures (recorded per Rule 19 hermeticity)
- **DW-77 boot leg was SOLO-RED on the clean tree** (the file's own solo-pass law violated): its 8000-tick handover bound sits below the shipped derived-seed autoplay run lengths — measured first-break ticks 9593 / 12547 / 9672 for runCounts 0/1/2 of seed 1982 (autoplay suite pins worst end 13648). Full-file CI stayed green because earlier legs catch a mid-run Patron. Patched: bound 8000→14500 (observation slack only, no law touched); DW-77 solo + full-file green. The new ramp-OUT leg rides the same bound.
- Clone-boot stance: a pitch-0 center-of-view ray sails OVER the sit-down cabinet (shell top 1.45 m < eye 1.6 m) — `targetId` null, no claim. Fixed by pitching the stance −0.45 (the sit-down room's own aim scale) and asserting `player.state.targetId === "cabinet-B1"` (the targeting law now witnessed at sit-down scale).

## Coverage
- AC1 (shell render + loud throw): QA mutation at scene tier; clone chain stands.
- AC2 (equips by Manifest): layout mutation red; clone census hue/marquee/busy pins green.
- AC3 (playPoseFor shell-keyed + seam): seam mutation red; seat suite green.
- AC4 (zoom + dominance): floor mutation red; NEW boot ramp-OUT leg closes the mode-provenance-at-boot gap the review had rejected as duplicable — dispatch overrode, executed.
- AC5 (QUEUED slate): drop-flag mutation red at DW-76; NEW clone-boot leg lands the per-volume isolation row at room scale (scratch census-2), falsifiable by announce/global/wrong-volume keying.
- AC6 (census stays 1): straight-into-`generated/` plant reddens the emission/census legs + the manager reopen probe; every QA clone pins the repo `generated/` byte-untouched.
- Stays (labelled, not faked): comfort/dominance FINALS → DW-96/3.7; perceptual halves (dominance-as-felt, QUEUED-as-legible) → DW-97/3.7 L2+L3; sit-down shipped-room behavior → 3.9 census growth. The ramp-OUT mid-stance camera numbers stay provisional per DW-60 posture.

## Decisions (small ambiguities decided at the stage, unattended run)
- Stage-file "lead commits" note superseded by the dispatch's explicit LOCALE commit contract (no push) — followed the dispatch.
- DW-77 solo-red guard: patched (hermeticity is a binding file law) rather than reported-only; the patch is a bound number + comment, zero law text.
- The clone-boot file overlays the whole causal chain (main.ts, scheduler.ts, seat.ts, surfaces.ts + the sitdown list) rather than the scene-only list — the boot's routing lives in main.ts; at a clean HEAD every overlay is a byte-identical no-op. `core/input/seat-keys.ts` is deliberately NOT overlaid (the planted row is clone-native).
- Sitty's planted sim emits NO events (never breaks) — chosen so the B1 claim stands forever mid-leg (no handover can flip the witness); the sit-down cabinet's E-stance pitch is asserted, not assumed.
- Mutation targets chosen lighter than implement's where the same pin bites (generated/ file plant vs full ledger plant; single-line arg drops) — each documented with the suite that reddens.

## Verification run (post-QA)
- `npm test`: **791/791 pass** (789 at review finalize + the 2 QA legs; ~80 s).
- `npm run typecheck`: clean. `node ci/depcheck.mjs`: exit 0. `node ci/lint-bans.mjs`: exit 0.
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/`: DRIFT-OK (1 entry, byte-unchanged).
- `npm run build`: green; sealed-check dist GREEN (only the pre-existing chunk-size notice).
- New legs: solo + full-file green; boot-qa file 18/18; clone-boot 1/1 standalone (~6 s).
- Rule 19: 10 QA mutations observed red, 10 byte-identical restores; recorded in the spec's `## Verification` QA witness block.

## Next Steps
- 3.7 inherits: comfort/dominance FINAL config, perceptual L2+L3 tier (the two clone/boot witnesses here prove the MACHINERY of isolation and provenance; legibility stays 3.7's).
- 3.9's real second placement re-runs the slate-isolation row against the shipped census and reopens the manager focus probe — the clone-boot rig here is the pattern for that.
- Nothing deferred to `deferred-work.md` from this stage (stage forbids ledger writes); observations above ride this summary.

---

# Test Automation Summary — Story 3.5 (QA stage, 2026-12-01)

Target: the implemented deliverable of Story 3.5 (`01378cc..bf12736` — 25 files, +1953/−80: the fit law `core/room/cards.ts`, the generator `tools/gen-cards.mjs`, the third byte-stable artifact `generated/game-card-content.ts`, the L0 leg `ci/character-lint.mjs`, the card mount in `core/room/scene.ts`, the `core/input/seat-keys.ts` extraction, and the ladder/build/ci-config wiring + the story's own pins). Acceptance criteria: the spec's Tasks & Acceptance + I/O & Edge-Case Matrix. Framework: the project's existing convention — `node --test` over co-located `*.test.ts` (`npm test`); no new dependency. Real-runtime tier (Rule 3): the CLI tier — the REAL generator/lint scripts as named subprocesses (exit codes + stdout citations + emitted-module imports) against scratch clones, and the clone's law modules loaded in-process. CLI-only stage: no browser, :5174 untouched, the ledger and every ledger script untouched, `generated/` never written at the repo.

## Gap-hunt result
The implement pass (6 witnesses) + review pass (6 witnesses + 3 re-verified batches) pin every AC and I/O-matrix row at the unit and single-tool tiers with recorded mutations — none re-demonstrated. The dispatch's named suspicion zones, adjudicated: (1) `CARD_EM_WIDTH = 0.55` — stays **(inference)**: nothing at this tier measures what a real font draws (the QA rig's 0.92em `measureText` stand-in is test-local), and the fit law + pre-emission refusal pin what the model CONCLUDES, not what ships legible; only 3.7's real-font browser tier / the lead's smoke can close it — frontmatter residual risk 1 stands, label recorded. (2) Card legibility past the CLOSED coin door — the fakeThree seam witnesses mount posture (y exactly `SHELL.coinDoor.centerY`, proud standoff in (0, 0.05)), geometry, mesh census, and canvas-content identity; it cannot witness rendered occlusion. Posture law is now falsifiable at QA (M-C family); pixel adjudication rides the lead's smoke / 3.7 (triage 4 unchanged). (3) Per-placement card-canvas scoping — the review pass recorded it NON-DEMONSTRABLE (the shipped ONE-card census makes a misattributed canvas green). The gap was REAL: closed at the QA tier — the clone chain plants a second live winner with DISTINCT content, the real tools regenerate, and the clone's `buildRoomScene` is imported in-process: swapping the record lookup for `gameCardContent[0]` now reddens (M-C observed). The `scene-qa.test.ts` variant the review named rides 3.9's real second placement; the e2e half is executed now. (4) 3.5 analogues of the 3.4 precedent: real-repo `gen-cards` double-emit + committed-artifact equality is ALREADY pinned in `tools/gen-cards.test.ts` (verified — not a gap, no duplicate added); the clone-repo second-game end-to-end through card generation + character-lint was the real one — it is leg 1. (5) The corrected append-time coverage posture (Spec Change Log row 1: the candidate's candidate-time green / regen-red posture is about what the L0 leg SEES at the committed census) had no executed witness anywhere — triage 5/6 left it as argument; leg 2 executes it at repo scale with both halves falsifiable (M-D, M-E).

## Generated Tests
- [x] `tools/card-e2e-qa.test.ts` (QA, NEW, 2 legs) — leg 1: "QA clone Game #2 through the CARD chain": clone the real repo at HEAD into os.tmpdir(), plant `games/fake-game` (Manifest with marker-bearing attribution, CRLF rules asset, ledger row with the repo's own `manifestRef` helper, `SEAT_KEYS` row in the CLONE's seat table), overlay the working-tree law files (`scene.ts`/`surfaces.ts`/`cards.ts` — the mid-story QA posture, byte-identical no-ops post-commit; `generated/` NEVER overlaid), regen with the real `gen-placements`/`gen-cards` (stdout 2/2 pins), import the clone's emitted `game-card-content.ts` (heading "FAKE GAME", rules verbatim, `controlsLines` deep-equal off the seat table, attribution verbatim), `character-lint --root clone` exits 0 citing 2 cards with attribution confined to `cards/`, and the in-process `buildRoomScene` stands exactly 2 card meshes (shared geo identity, PAPER_CARD, thin) — per-placement pose match via `placementGeometry` — with each mesh's canvas text rebuilding the record of ITS OWN cabinet (content-attribution rebuild from the census), card canvases == 2, no ATTRIBUTION_MARKER line on any non-card canvas, both single-line marquee canvases present. Leg 2: "QA candidate-marker posture at scale": plant the second winner titled "Claude Engine"; character-lint BEFORE regen exits 0 (the frozen census is what the ladder leg judges — first executed witness of the review correction); regen all three; lint AFTER regen exits 1 citing `game-placements.ts: cabinet-B1 marquee title: attribution marker "CLAUDE"` (the uppercased citation shape pins the placement-title law too).

## Verification run (post-QA)
- Loop line (the story's eight suites + the QA file): 87/87 FORWARD and 87/87 REVERSE launch order. `npm test`: 766/766 (764 at dev finalize + 2 QA). `npm run typecheck`: 0. `git diff --exit-code -- generated/`: clean — the clone regenerates only under scratch. `npm run build` not re-run (test-only change; the once-per-story build ran at dev finalize).
- First-run failures: 1 — leg 2's citation regex expected `attribution marker "Claude"`; the generated placement title is uppercased by the generator, so the real citation quotes `"CLAUDE"`. Pin fixed (now also covers the title-uppercasing law); zero code-under-test change.
- Rule 19: 5 QA mutation demonstrations — M-A gen-cards loop `live.slice(0, 1)` -> leg 1 red at the regeneration count; M-B `cards.ts` seat-code label loses `slice(3)` -> leg 1 red at the `controlsLines` deep-equal ("fire: KeyZ"); M-C `scene.ts` record lookup -> `gameCardContent[0]` -> leg 1 red at the content-attribution rebuild (B0's sheet rebuilds the first, FAKE GAME, record); M-D placement-title scan deleted from the lint's leg B -> leg 2 red at the after-regen verdict (exit 0, no citation); M-E lint taught to scan the candidate Manifest directly -> leg 2 red at the BEFORE-regen green pin (exit 1 citing "Claude"). Each red observed with attribution, reverted, `sha256sum -c` byte-identical, file re-green. Lines recorded in the spec's `## Verification` QA-witnesses block. `mutations_demonstrated=5`.
- `.mjs` restore hazard (found under M-D, recorded because it is this repo's CRLF law met from the other side): `core.autocrlf=true` and `.gitattributes` pins only `*.ts text eol=lf`, so `ci/character-lint.mjs` checks out CRLF while agent-authored edits sit LF — `git checkout -- <mjs>` after a mutation silently SMUDGES the LF worktree file to CRLF (16 290 vs 15 984 bytes) while `git diff` still reads clean (normalization hides it). Byte-identical restore for unpinned-`.mjs` mutations therefore uses `git cat-file blob HEAD:<path> > <path>` (blob bytes, no smudge) verified by `sha256sum -c` + `git hash-object` == HEAD blob. Residual cosmetic: `git status --short` keeps showing ` M ci/character-lint.mjs` (the autocrlf smudge-compare artifact; `git diff -- ci/character-lint.mjs` empty, content verified) — commit with explicit pathspecs, never `git add -A`.
- Hermeticity/targets (Rule 13): every repo script runs as a named child process with an explicit `--root` at the scratch clone (spawn-retry law: crash codes retried, gate codes propagate); the clone reads committed HEAD only — this stage's uncommitted files never enter it (the law overlay is a no-op post-commit); scratch trees removed at process exit; the repo's `generated/`, `core/`, ledger, and `arcade-ledger.json` are never written; no runtimes beyond named spawns; :5174 untouched; no browser.

## Coverage
- AC1 (heading/rules-verbatim/attribution-verbatim from the Manifest): implement fixture pins + QA re-observes all three VERBATIM through the real chain at repo scale (leg 1 emitted-module pins, second game).
- AC2 (budgets + fit refuse pre-emission): implement pins stand (the refusal matrix is fixture-tier-complete); no QA duplicate.
- AC3 (one card sheet per placement, posture, census): implement one-cabinet pins + QA: the two-placement pose + per-cabinet content attribution — now falsifiable (M-C).
- AC4 (character lint three legs): implement fixture legs + QA: second marker-bearing attribution green INSIDE its own card (leg 1) and the candidate-vs-census coverage posture executed both directions (leg 2; M-D/M-E).
- AC5 (CONTROLS derived from the single SEAT_KEYS table, DW-78): implement pins + QA: deep-equal emitted controls for a game whose seat row exists only in the clone's table (M-B).
- AC6 (ladder/build wiring rides): implement ladder witnesses + 3.4's ladder chain stand; QA runs the character leg as part of the scaled chain (exit 0 over 2 cards, exit 1 cited on drift).

## Next Steps
- Lead: commit `tools/card-e2e-qa.test.ts` + the spec QA-witnesses block + this summary (explicit pathspecs — see the ` M ci/character-lint.mjs` cosmetic above), then the per-story smoke; the coin-door legibility adjudication (triage 4) rides that walk and 3.7's real-font tier.
- 3.9 (Game #2, SM-2): the shipped `scene-qa.test.ts` two-cabinet scoping variant the review named becomes writable against the real second placement — leg 1's in-clone half folds into it. The FR-8 tension the clone chain makes visible: planting a second winner edits the CLONE's Core-owned `core/input/seat-keys.ts` row (gen-cards reads the table from the root; the table's Core home is adjudicated at 3.9 per the spec's Design Note) — 3.9's design should carry this QA observation.

# Test Automation Summary — Story 3.4 (QA stage, 2026-12-01)

Target: the implemented deliverable of Story 3.4 (`git diff --name-only 9826a0c..149974d` — the placement law `core/room/layout.ts` + `PINBALL_SLOTS`, the generated census `generated/game-placements.ts` + `tools/gen-placements.mjs`, the L0 leg `ci/layout-lint.mjs` wired into the append ladder and the build chain, the `buildRoomScene` placements seam, and the story's own pins). Acceptance criteria: the spec's Tasks & Acceptance + I/O & Edge-Case Matrix. Framework: the project's existing convention — `node --test` over co-located `*.test.ts` (`npm test`); no new dependency. Real-runtime tier (Rule 3): the CLI tier — the real generator/lint/append scripts as named subprocesses with exit-code + stdout/stderr + emitted-artifact assertions, and the emitted module loaded in Node. CLI-only stage: no browser work, :5174 untouched, the ledger and every ledger script untouched.

## Gap-hunt result
The implement pass (6 AC witnesses) + review pass (7 witnesses) pin every I/O-matrix row and AC at the unit and single-tool tiers with recorded mutations — none re-demonstrated. Three chain halves were unexecuted: (1) AC1's "run twice" at REPO scale (the fixture tier emitted twice; the repo tier once, against the committed artifact); (2) AC4's shipped half — "the shipped v1 room contains zero pinball placements" — had no dedicated witness anywhere (fixture binds, emission bytes, and the tool-surface corner-full walk are all on the fixture side); (3) AC6/FR-8's full-scale half — the only end-to-end zero-Core leg (ledger-append.test.ts) registers into a minimal fixture tree; no tier walked Game #2 through the REAL repo's clone: candidate verdict, full append ladder, regeneration, working-tree shape, and the loaded emitted module. The deferred tool-surface aisle-lint exit (frontmatter item 5 / triage 13) stays deferred — walking it needs a slot-config override seam at the tool surface (a production change, out of QA scope); the function tier pins the aisle reason/detail.

## Generated Tests
- [x] `tools/placement-e2e-qa.test.ts` (QA, NEW, 2 legs) — leg 1: the real generator twice into one out path is byte-identical (to itself and the committed artifact), and the shipped census carries zero pinball placements (no `P\d` slotId, no GLOW_VIOLET, no pinball cabinetType). leg 2: clone the real repo at HEAD into a temp dir, author `games/fake-game` (manifest-lint-shape Manifest + ladder-green sim), pre-plant the scratch registry entry (the DW-83 bootstrap posture), commit the plant; layout-lint `--game` verdicts "PLACES at B1"; the real append ladder greens; regeneration emits 2; the clone's uncommitted changes are EXACTLY `arcade-ledger.json` + `generated/game-placements.ts` (zero `core/`); the emitted module `import()`s with moon-patrol unmoved at B0 and fake-game at B1/volumeId `cabinet-B1`; layout-lint re-verdicts the extended history green listing both in claim order.

## Verification run (post-QA)
- Loop line (story's eight suites + QA file): 115/115 FORWARD and 115/115 REVERSE order. `npm test`: 731/731 (729 at dev finalize + 2 QA). `npm run typecheck`: 0. `node ci/depcheck.mjs`: 0. `node ci/lint-bans.mjs`: 0. `node tools/gen-registry.mjs && node tools/gen-placements.mjs && git diff --exit-code -- generated/`: byte-unchanged. `npm run build` not re-run (test-only change; the once-per-story build ran at dev finalize).
- Fresh-environment law: every raw repo-file byte comparison here is on `.ts` files pinned `text eol=lf` by `.gitattributes` (verified `git ls-files --eol`), so CRLF checkouts never false-red; scratch-clone flows inherit the same attribute.
- Rule 19: 3 QA mutation demonstrations — (a) Date-stamp into the emitted template -> leg 1 red at the double-emit clause (AC1); (b) moon-patrol manifest cabinetType -> pinball + ledger manifestRef recomputed -> leg 1 red at the shipped-zero-pinball clause (AC4); (c) gen-placements writes `core/probe-qa.ts` under the root -> leg 2 red at the zero-Core changed-set (AC6/FR-8). Each red observed, reverted, `git status --short`/`git diff --stat` byte-identical (only the new test file + this bookkeeping remain), suite re-green. Lines recorded in the spec's `## Verification` QA witnesses block. `mutations_demonstrated=3`.
- Hermeticity/targets (Rule 13): repo emissions write to temp out paths only; the clone lives under os.tmpdir() and is gated by the REPO's own scripts with explicit `--root`; clone reads committed HEAD only, so this stage's uncommitted files never enter it; all temp trees removed at process exit; no runtimes beyond named spawns, no dev-server contact.

## Coverage
- AC1: REPO value-identical + drift witness (implement) + QA: the twice-at-repo-scale half.
- AC2: fill/never-move/skip-when-exhausted (implement function tier) + QA: never-move and B0->B1 adjacency re-observed through the real chain at full scale.
- AC3: refusal legs at function + tool + append tiers (implement) — no QA addition (the deferred tool-side aisle exit stands per frontmatter item 5).
- AC4: fixture bind + emission + corner-full legs (implement) + QA: the shipped-room zero-pinball half.
- AC5: DW-43 formula legs (implement) — no QA addition needed.
- AC6: shared-surface census rides + fixture-scale zero-Core (implement) + QA: the full-repo-scale zero-Core chain.

## Next Steps
- Lead commits `tools/placement-e2e-qa.test.ts` + the spec Verification QA block + this summary (the stage forbids committing), then the fresh-environment forward/reverse check (already exercised: 115/115 both orders) and the per-story smoke.
- 3.9's Game #2 (SM-2) lands exactly the flow this leg rehearsed; if 3.8 grows the registry-entry bootstrap into a mechanical path, leg 2's `preplantRegistryEntry` moves with it (the anchor assertion names that coupling).

# Test Automation Summary — Story 3.1 (QA stage, 2026-11-30)

Target: the implemented deliverable of Story 3.1 (`git diff --name-only 8d9ccdd..04acc38` — the Manifest schema + gate `ci/manifest-schema.json`/`ci/manifest-lint.mjs`, the completed L0 ban set in `ci/lint-bans.mjs`, the conformance runner `core/contract/conformance.ts` + index re-export, the AD-2 foreign-wrap spike, the seeded `games/moon-patrol/manifest.json` + `assets/rules.txt`, the package.json `manifest-lint` script, and the story's own pins). Acceptance criteria: the spec's Tasks & Acceptance + I/O & Edge-Case Matrix. Framework: the project's existing convention — `node --test` over co-located `*.test.ts` (`npm test`); no new dependency. This story's deliverable IS the harness (CLI gates + a library runner): the real-runtime tiers are the gates' own `execFileSync` subprocess legs (exit code + citation assertions, the established fixture convention) and the executable conformance/wrapper legs — no browser surface exists yet.

## Gap-hunt result
The implement (5 witnesses) + review (4 witnesses) passes cover AC3/AC4, every I/O-matrix row, and AC1/AC2/AC5's primary legs with recorded mutations — none re-demonstrated. Nine unpinned halves found: (1) the schema's ONE optional field — no fixture anywhere carried `presentationOnly`, so the AD-8 museum class could false-red at L0 (or a mistyped flag slip) unnoticed; (2) the nonEmpty law (no empty-string fixture); (3) the duplicate-slot law (the seen-set never ran); (4) the file-level JSON-shape law (half-written JSON / array manifest — the crash guards were review-patched but uncited); (5) `rulesText` existence + the <=10-line law — the gates validate the path SHAPE only, and NO tier resolves the bytes (the 3.5 Instruction Card reads them; measured 8 lines); (6) the lint-bans mirror of the `--root` usage guard (E10's sibling posture had a leg only on the manifest-lint side); (7) `runConformance` through the `core/contract/index.ts` public surface — 3.2's gate imports it that way, and nothing did (measured: deleting the re-export reddens ONLY the new leg); (8-9) the L0 gate PAIR over one tree: nothing proves the schema-gated manifest and the lint-bans whitelist agree on the SAME tree (pair-green), nor that a schema-valid manifest drift reddens exactly one gate, once, cited at the read.

## Generated Tests
- [x] `ci/l0-gates-qa.test.ts` (QA, NEW, 2 legs) — "one game tree passes BOTH L0 gates" (fixture game, schema-valid manifest, sim reads exactly its declared scheme: manifest-lint AND lint-bans exit 0 on one root) and "a manifest-only slot rename is schema-green and gate-red" (drop `jump` from the declaration, sim untouched: manifest-lint stays 0, lint-bans exits 1 with EXACTLY one violation cited file:line:col at the chain-head read — the pair-level "red gate = game cannot be placed" witness 3.2 leans on).
- [x] `ci/manifest-lint.test.ts` (QA, 5 legs) — presentationOnly accepted-when-present + mistyped-red; empty title/attribution cite nonEmpty; duplicate slot cites the index; broken-JSON and array-manifest cite at the file level (one violation each, not a cascade); the shipped rulesText asset resolves and carries 1-10 non-empty lines.
- [x] `ci/lint-bans.test.ts` (QA, 1 leg) — `--root` without a value exits 2 with the usage line (the mirrored guard, pinned on its own side at last).
- [x] `core/contract/conformance.test.ts` (QA, 1 leg) — `index.ts` re-exports the runner ITSELF (identity-equal) and a museum-class drive through the surface runs liveness, skips autoplay.

## Verification run (post-QA)
- Loop command (`core/contract/**`, `ci/**`, gen-registry + registry-e2e): 125/125 (116 at dev finalize + 9 QA, +0.4 s — no added real-sim legs, per the deferred ~34 s cost note).
- `npm test`: 598/598 (589 + 9 QA). `npm run typecheck`: 0. `node ci/manifest-lint.mjs`/`ci/lint-bans.mjs`/`ci/depcheck.mjs`: 0. `node tools/gen-registry.mjs && git diff --exit-code -- generated/`: byte-unchanged. `npm run build` not re-run (test-only change; the once-per-story build ran at dev finalize).
- Hermeticity: the five story test files run in one sweep REVERSE order: 55/55 green; `ci/l0-gates-qa.test.ts` green standalone; every leg builds its own tmp fixture tree (mkdtemp), reads the repo read-only, no shared state, no runtimes beyond explicit-`--root` subprocess targets (Rule 13).
- Rule 19: 9 QA mutation demonstrations — schema presentationOnly delete, checkScalar nonEmpty delete, checkStringArray seen-set disable, isPlainObject-guard delete (each reddened ONLY its manifest-lint QA leg); rules.txt rename (QA leg only — every shipped gate walks green over the move); lint-bans --root-guard delete (QA leg only, crash-exit 1 != usage-exit 2); index.ts runConformance export delete (conformance.test.ts dies at module load, everything else green — the unpinned-surface proof); manifestControls path-repoint (both pair legs red + controls-fixture + real-repo collateral — shared manifest-read path); controlsDeclaredHits-wiring drop (drift pair-leg red, both gates green-green, drift walks through; controls-fixture collateral). Each red observed with attribution, reverted `git checkout`, `git diff --exit-code` byte-identical; lines recorded in the spec's `## Verification` QA block. `mutations_demonstrated=9`.

## Coverage
- AC1: schema-gate fixture legs (implement) + QA: optional-field, nonEmpty, duplicate-slot, file-level JSON-shape halves + the rulesText asset's existence/count.
- AC2: ban-set fixture legs (implement + review) + QA: the --root usage-guard mirror + the controls-declared rule proven load-bearing at the pair tier.
- AC3/AC4: implement pins stand complete (runner legs + spike + real-sim, mutations recorded) — no QA addition needed; the runner's public surface now joins them.
- AC5: parity + delivered-scheme pins (implement) + QA: the two-gate pair over one tree (manifest-as-whitelist agreement + drift isolation, cited once at the read).

## Next Steps
- Lead commits the four test files (one NEW) + the spec Verification QA block + this summary (the stage forbids committing), then the fresh-environment forward/reverse check and the per-story smoke — the smoke can run `npm run manifest-lint` beside the other gates (its package.json wiring was dev-finalized; the AGENTS.md row stays the lead's deferred item).
- 3.2's L1 orchestrates `runConformance` through `core/contract/index.ts` — the new surface leg is the import-shape guarantee; the pair file's green-half leg doubles as a regression canary for 3.2's L0 wiring over real games.

# Test Automation Summary — Story 2.8 (QA stage, 2026-11-29)

## Gap-hunt result
The implement suite pins every I/O-matrix row and AC with recorded mutations (the lead's four
witnesses: scan-support frame-stack/reScan deletion, player pitch-clamp weakening, main.ts
`rotation.set` arg swap, no-ui-dom `strip()` revert) — none repeated. The gap hunt found five
unpinned halves, now each pinned and witnessed: (1) dynamic `import()`/`require()` specifier
SHAPES after a `${}` template — DW-46 claims every position, only the static import-from shape
was pinned post-template; (2) comment-strip correctness after `${}`-bearing templates — DW-66
rides the DW-46 walk and nothing pinned the interaction; (3) the Always constraint "depcheck's
stderr format unchanged" had no byte-level pin (all legs used loose regexes); (4) the walk's
false-red guard (`x.from(...)`, `{ from: ... }`) had no green fixture shape; (5) site-page's
DW-66 leg (the SECOND named strip site) had never been observed red. DW-73 (regex-literal brace
inside `${}` desyncs the frame stack) is ledger-owned (owner=burndown) — no leg added pins that
blind behaviour; the ledger was not touched, per dispatch.

## Generated Tests
- [x] ci/depcheck.test.ts (QA, 3 legs): "QA DW-46: dynamic import() and require() specifiers
  AFTER a ${} template are cited at their own lines" (both shapes, own-line citations, exact
  citation count); "QA: a .from(...) method call and a { from: \"...\" } object key draw no
  citation (no false red)"; "QA: depcheck's stderr citation format is byte-stable (exact bytes
  for a known violation)" — full violation line + summary line by equality.
- [x] core/no-ui-dom.test.ts (QA, 1 leg): "QA (DW-66 x DW-46): the strip stays correct AFTER
  ${}-bearing templates" — planted in-literal banner survives verbatim, a real comment after
  nested-brace substitutions is still stripped, line layout preserved.

## Verification run (post-QA)
- `npm test`: 558/558 pass (554 at dev finalize + 4 QA legs).
- `npm run typecheck`: 0. `node ci/depcheck.mjs`: 0. `node ci/lint-bans.mjs`: 0.
  `node tools/gen-registry.mjs && git diff --exit-code -- generated/`: clean. `npm run build`:
  ok (pre-existing chunk-size warning).
- Per-file: depcheck.test.ts 18/18, no-ui-dom.test.ts 14/14, site-page.test.ts 9/9,
  player.test.ts 16/16, main-boot-qa.test.ts 15/15.
- Hermeticity: all 4 new legs green SOLO by name-pattern (flag BEFORE the file — v24 quirk);
  the story's five test files green in reversed order 72/72.
- Rule 19: 5 QA mutations demonstrated — (a) `moduleSpecifiers` dynamic clause ->
  `const dynamic = false;` -> QA post-template dynamic leg red (+2 pre-existing dynamic legs);
  (b) `staticFrom` loosened to prev/prevPrev -> false-red leg red (only it); (c) AD-1 message
  reworded in depcheck.mjs -> byte-stability leg red (only it); (d) CloseBrace-at-depth-0
  reScan branch deleted from `forEachToken` -> DW-66×DW-46 leg red at the
  comment-still-REMOVED assert (DW-11 leg red, collateral on the shared walk); (e) `stripComments`
  reverted to the pre-DW-66 naive chain -> site-page DW-66 leg red (its first observed red; a
  DIFFERENT site than the lead's no-ui-dom `strip()` witness). All mutations in
  ci/scan-support.mjs / ci/depcheck.mjs, each reverted md5-identical to the implement baseline
  (scan-support `3d4bffbbd333d99292a6c8ac962598e2`, depcheck.mjs
  `acaf7f19c41911cd82183e88e3baa6cd`); lines recorded in the spec's `## Verification`.

## Next Steps
- Lead commits the two test files + the spec Verification block + this summary (stage forbids
  committing; tree left uncommitted at HEAD b9747cd).
- DW-73 stays burndown-owned: every new leg uses only balanced-source shapes, so a DW-73 fix
  to the frame-depth law rides these pins for free — nothing here pins the desync behaviour.

# Test Automation Summary — Story 2.6 (QA stage, 2026-11-29)

## Gap-hunt result
The implement suite executes every I/O-matrix row and all AC pins with recorded mutations (11
executed, incl. the review pass's six) — no re-demonstration needed. The one named residual from the
implement stage (followup_review_recommended: "no test pins walk-out behaviour end-to-end — the
claim survives a room exit within WAIT_LEAVE_DWELL_TICKS and releases past it; the law rests on
corrected comments plus the UNBROKEN-absence seam leg") is now closed: the matrix's
"Fault / room-exit" row's room-exit half runs at the real-rig tier. The announce→paint runtime leg
stays DW-44 glue-tier (source-text pins in main-glue.test.ts) — main.ts is browser glue, not
executable in the node suite; the lead's per-story smoke carries that half. DW-69 (cue loop-phase
confirmation quality) is ledger-owned (owner Story 3.7), untouched.

## Generated Tests
- [x] core/patrons/scheduler.test.ts (QA leg) — "2.6 QA walk-out end to end": real rig (loop +
  player + seat + scheduler, busy B0 off placements); claim held at mid-play, REAL walk-out (KeyS
  off the machine, east to the door axis, north through the 2.4 non-blocking door plane into the
  street strip — stands outside by the shipped exit detector's own predicate), claim survives the
  crossing (no void exists), releases on exactly the WAIT_LEAVE_DWELL_TICKS-th unbroken
  out-of-reach dispatch counted independently, stays released, re-entry press re-joins with a
  fresh join cue (plain-data cue JSON round-trip pinned).

## Verification run (post-QA)
- `npm test`: 545/545 pass (544 at dev finalize + 1 QA leg).
- `npm run typecheck`: 0. `node ci/depcheck.mjs`: 0. `node ci/lint-bans.mjs`: 0.
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/`: clean. `npm run build`: ok
  (pre-existing chunk-size warning).
- Hermeticity: scheduler.test.ts green standalone; scheduler.test.ts + scheduler-breaks.test.ts
  green in both orders.
- Rule 19: 2 QA mutations demonstrated on the new leg — (a) dwell-RELEASE block removed from
  scheduler.ts -> walk-out leg red (queue never releases); (b) WAIT_LEAVE_DWELL_TICKS = 1 ->
  walk-out leg red (releases before the crossing). Both reverted byte-identical (blob 6b6237cf);
  lines recorded in the spec's `## Verification`.

## Next Steps
- Lead commits the test edit + spec Verification block + this summary (stage forbids committing).
- The 30 s provisional dwell number (1800) and the cue phase-alignment (DW-69) settle with 3.7 —
  this leg's exact-count assert is constant-driven, so 3.7's renumber rides it for free.

# Test Automation Summary — Story 2.5 (QA stage, 2026-11-28)

Target: the implemented deliverable of Story 2.5 (`git diff --name-only 7b211e5..HEAD` — the site page module `core/site-page.ts`, its boot re-order/probe-gate/catch-handoff/label wiring in `core/main.ts`, and the story's own pins: `core/site-page.test.ts`, `core/main-glue.test.ts`, `core/main-boot-qa.test.ts`, `core/main-boot-three-shim.mjs`, `core/no-ui-dom.test.ts`). Acceptance criteria: the spec's Tasks & Acceptance + I/O & Edge-Case Matrix. Framework: the project's existing convention — `node --test` over co-located `*.test.ts` (`npm test`); no new dependency, no browser harness (frontmatter deferred items 1/3 — the executed AT/browser tier stays the Epic-3 harness + the M1 walk; the real-runtime tiers this story already carries: the six-boot executable boot tier and the no-ui-dom real-HTTP dev-serve leg resolving `/core/site-page.ts`).

## Gap-hunt result
The implement pass + the review patch round recorded 12 demonstrated mutations covering AC1-AC5, the dismissal law, the executed catch-handoff leg, the closed-state guard, the width cap, and the preventDefault/reload/openExitView seams — the suite re-verified green over them (no re-demonstration). The one residual found: **the boot gate's BEFORE-append fault shape was unexecuted after this story moved its handoff target.** main.ts calls renderer construction "the usual thrower" (1.9's boot gate) — but with the page handoff shipped, no boot drove that shape: the probe-fail boot never reaches the catch, and the fifth boot faults AFTER the append. Consequence measured, not inferred: deleting the catch's `if (bootCanvas != null)` guard left all 537 pre-QA tests green — the page could be handed a phantom `removeCanvas(null)` receipt on the construction-throw path with no tier noticing. Closed by the leg below; nothing else unpinned found (the walk-out-under-page, stacking, and AT rows are the triage-ruled browser-tier envelope — frontmatter deferred items, untouched per dispatch).

## Generated Tests
### Executable boot tier extension (existing files, in place)
- [x] `core/main-boot-qa.test.ts` (QA) — a SIXTH boot (`./main.ts?boot-throw-at-construction`): renderer construction throws with `bootCanvas` never receipted — exactly ONE body append (the page, carrying the failure block: WORKBENCH_HEADING + the UX-DR15 line + Reload, no entry control), ZERO canvas nodes ever in the body record, ZERO removals (the guard executed — the page is never handed a phantom), `window.arcadeDebug` unchanged (bootArcade never reached its assignment).
- [x] `core/main-boot-three-shim.mjs` (QA, rig support — not a test file) — the existing `__threeShimThrow` seam gains its `"at-construction"` answer at the `WebGLRenderer` constructor (the seam the fifth leg already owns, extended not copied).

## Verification run (post-QA)
- `npm test`: 538/538 pass (537 at dev finalize + 1 QA test).
- `npm run typecheck`: 0. `node ci/depcheck.mjs`: 0. `node ci/lint-bans.mjs`: 0.
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/`: byte-identical.
- Hermeticity: the four story test files run in one sweep FORWARD and REVERSE order: 49/49 both orders; the QA leg arms its seam for its own boot only and snapshots records before acting (the established boot-qa posture). :5173 untouched; no browser instance; the ledger untouched (nothing new to file — the four frontmatter deferred items stand unchanged).
- Rule 19: 1 QA mutation demonstration — delete the `if (bootCanvas != null)` guard in main.ts's boot catch -> ONLY the new leg reds (fail 1 / pass 13 in-file; every other tier green — the discriminator); reverted, `sha256sum -c` byte-identical (main.ts 9b62d7ac…), boot tier re-green 14/14. Recorded in the spec's `## Verification` QA block. `mutations_demonstrated=1`.
- `npm run build` not re-run (test-only change; the once-per-story build ran at dev finalize).

## Next Steps
- Lead commits `core/main-boot-qa.test.ts` + `core/main-boot-three-shim.mjs` + the spec Verification QA block + this summary (this stage forbids committing), then the fresh-environment forward/reverse check and the per-story smoke. The smoke can cross-check the new shape live: with WebGL2 blocked via a construction-level override (not just context-null), the page shows the failure block and the body holds no canvas node — the before-append shape the boot tier now executes headless.

---

# Test Automation Summary — Story 2.4 (QA stage, 2026-11-28)

Target: the implemented deliverable of Story 2.4 (`git diff --name-only 0eccd50..664c6d1` — the device-layer settings tier `core/settings.ts` + `core/settings-ui.ts`, the storage export, the consumer seams in `core/{main,player,storage}.ts`, `core/input/index.ts`, `core/audio/{manager,mix}.ts`, the `door-front` walk-out + tokens, and the story's own pins). Acceptance criteria: the spec's Tasks & Acceptance + I/O & Edge-Case Matrix. Framework: the project's existing convention — `node --test` over co-located `*.test.ts` (`npm test`); no new dependency, no browser harness (frontmatter deferred item 1 — the executed AT/browser tier stays the Epic-3 harness + M1 walk). The 27 implement witnesses, the lead's 7 Layer-1 witnesses, and the boot tier itself were not re-run (per dispatch); the dispatch named ONE open leg for this QA pass.

## Gap-hunt result (the named residual: focus-mix strength boot composition, frontmatter deferred item 3)
The dispatch asked whether the boot-qa fake audio graph + `arcadeDebug` legs can pin that the shipped `createAudioManager` call carries the live strength row (commit a strength change, observe the executed composition). Verdict: NOT FEASIBLE this story — and not for the seat-cycle cost alone; for a structural reason now MEASURED, not inferred. The shipped main.ts injects no placements, so the shipped composition rides the authored `cabinetPlacements` census: exactly ONE chain. The strength factor enters the mix law ONLY on the "other" side of the seated-focus layer (`focusMultiplierFor`: self/none -> 1); a seated visitor at the room's only Cabinet arms "self" on the only chain — multiplier 1 for any strength, and 2.1's occupancyGate zeroes that chain's gain regardless. There is no chain for "other" to land on, so a strength commit moves no observable field at any tier reachable through the shipped glue: the VG-1 falsifier (drop the option) survives every executed tier by the room's census, not by tier weakness. A writable leg needs a SECOND placement (Epic 3's second busy placement) — out of this story's boundary (placement untouched, DW-29 posture). Recorded with the measurement in the spec's QA block. Not forced; the boot tier and its shim were not touched.

## Generated Tests
### Structural-premise pin + reopen probe (existing file, in place)
- [x] `core/audio/manager.test.ts` (QA) — one test, the shipped call's exact rig shape (default placements, injected strength getter, seated-only scheduler view): shipped placement census == 1; shipped chain census == 1 (THE REOPEN PROBE — reddens when Epic 3 ships the second busy placement, the moment the boot-tier strength leg becomes writable); seated chain focus == "self"; strength 100 -> 0 moves NOTHING in `state().chains` (deep-equal) and no graph param write (every actuated gain is the gate-zero or the master default — 2 params: one chain gain + one master).

## Verification run (post-QA)
- `npm test`: 523/523 pass (522 at dev finalize + 1 QA test).
- `npm run typecheck`: 0. `node ci/depcheck.mjs`: 0. `node ci/lint-bans.mjs`: 0.
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/`: byte-identical.
- Hermeticity: reversed-order audio run (`mix`, `manager`) 54/54; the QA rig builds its own graph/scheduler/player/entry, touches no shared surface (authored data read-only). :5173 untouched; no browser instance; the boot-qa narrative untouched (frontmatter deferred item 4 stands unchanged — noted for the lead, not re-opened).
- Rule 19: 2 QA mutation demonstrations — (1) the QA probe's witness: swap the self/other arms of the manager's focus derivation -> probe red (`focus == "self"` leg; co-reds the four pre-existing 2.2/2.4 focus legs, the swap being a law change), reverted sha256 byte-identical (manager.ts 1da05f29…), audio batch re-green. (2) the call-site text pin (main-glue.test.ts:606 — previously had NO mutation line, a Rule-19 LOW closed in-pass): delete the `focusStrength` option line from the shipped call in main.ts -> text pin red while the boot tier stays fully green — the executed-hop gap the probe measures the cause of; reverted sha256 byte-identical (main.ts 7a65f1b6…). `mutations_demonstrated=2`.
- `npm run build` not re-run (test-only change; the once-per-story build ran at dev finalize 664c6d1).

## Next Steps
- Lead commits `core/audio/manager.test.ts` + the spec Verification QA block + this summary (this stage forbids committing), then the fresh-environment forward/reverse check and the per-story smoke. The smoke can sanity-check the deferred hop from the live page: at a seated cabinet with the second cabinet absent, the focus-strength slider audibly does NOTHING today — that is the shipped one-chain room, not a bug; it becomes exercisable with the second busy placement (the probe's reopen).
- Reviewer note: the QA test asserts the ONE-placement census twice (`cabinetPlacements.length` and the manager's chain count) — intentional: it is the reopen probe, designed to red when Epic 3's placement lands, forcing the boot-tier strength leg (DW item 3's executable half) into that story's verification.

---

# Test Automation Summary — Story 2.3 (QA stage, 2026-11-27)

Target: the implemented deliverable of Story 2.3 (`git diff --name-only 8f45485..78d7fc3` — the pure atmosphere tier `core/room/atmosphere.ts`, the `CabinetLightHandle`/`cabinetLights` handoff in `core/room/scene.ts`, the boot rig pairing + `frame()` glow block + `arcadeDebug.atmosphere` leg in `core/main.ts`, and the story's own pins). Acceptance criteria: the spec's Tasks & Acceptance + I/O & Edge-Case Matrix. Framework: the project's existing convention — `node --test` over co-located `*.test.ts` (`npm test`); no new dependency, no browser harness (the by-sight/browser tier stays frontmatter `deferred` item 1 — the lead's smoke / Epic-3 harness).

## Generated Tests

### The executable boot tier the implement stage flagged as missing (NEW files)
- [x] `core/main-boot-qa.test.ts` (QA) — the flagged residual risk closed: the shipped `frame()` glow block EXECUTES headless. The test boots the shipped `core/main.ts` inside Node (its real boot path, including the `bootArcade()` try/catch — a boot throw lands on the workbench and reddens the `arcadeDebug` presence pin loudly), drives the entry beat to `control` on a deterministic fake performance clock + rAF queue (~212 pumps, +17 ms/pump = one tick each), then observes the shipped writes: `arcadeDebug.atmosphere` rows carry the XZ Euclidean camera-to-placement-centre distance, `hazeFactor = hazeFactor(distanceM)` with the spawn row exactly 1 (matrix Near leg), `pulseApplied = glowPulse(phase counter)`, `glowIntensity` the bit-exact `CABINET_LIGHT_INTENSITY x pulseApplied x hazeFactor`; the recorded real rig graph shows the built halo/spill pair settled to the row and all eight built-dark bleed nodes lit at their authored anchors in the SOURCE cabinet's marquee hue at `SPILL_INTENSITY x pulseApplied x hazeFactor`. A synthetic walk (`player.teleport` to the far interior corner): distance strictly larger, haze strictly below 1 yet `>= HAZE_FLOOR` — the never-reads-dead law (UX-DR17) observed at the executable tier, not only at the fake-rig tier.
- [x] `core/main-boot-three-shim.mjs` (QA, rig support — not a test file) — the `module.registerHooks` seam that maps `"three"` -> real three re-export with a no-op `WebGLRenderer` stub (boot's one DOM-coupled constructor) and recording `PointLight` construction. Reached ONLY from the QA test's resolve hook (parentURL-guarded); every other suite runs in its own `node --test` process and never sees it. Fake `window`/`document`/`OffscreenCanvas` (proportionate `measureText` keeps the painter fit laws honest — narrower than any real condensed stack, so the too-WIDE throws behave as in the browser) + silent-graph/degraded-storage paths unstubbed by construction. No production file changed to enable this.

## Gap-hunt result
The 15 implement witnesses + the lead's 10 Layer-1 witnesses cover the law tiers, the fake-rig censuses and the wiring pins — none re-run. The one open leg was the implement stage's named residual: a semantic rewrite inside the pinned glow-block lines, or a bleed mispairing, surfaces at no executed tier. Closed by the boot tier above. Notably the boot tier is a STRICTER witness source than the text pins: all three QA mutations below keep every main-glue substring pin green (they rewrite semantics while preserving the pinned substrings) — exactly the class the spec's Review Triage deferred to the executed tier.

## Verification run (post-QA)
- `npm test`: 480/480 pass (478 at dev finalize + 2 QA tests).
- `npm run typecheck`: 0. `node ci/depcheck.mjs`: 0. `node ci/lint-bans.mjs`: 0.
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/`: byte-identical.
- Hermeticity: the QA file boots its own globals and passes standalone; it is discovered by the `npm test` glob (Rule 8) and ran green inside the full 480-test run alongside every other suite (per-file process isolation). :5173 untouched; no browser instance started.
- Rule 19: 3 QA mutation demonstrations — one per AC my tests pin, none duplicating the recorded 25. (1) AC1: `const haze = hazeFactor(distanceM);` -> `hazeFactor(distanceM) * 0.5;` in `frame()` — boot law-identity pin red (row 0.5 vs law 1), main-glue green. (2) AC2: `THREE.pointLight(p.marqueeHue, ...)` -> `p.hue` in `buildSpillNodes` — boot SOURCE-hue pin red (cyan bleed vs amber marquee) at the REAL rig graph. (3) AC3: `const pulseApplied = glowPulse(cabinets.phase);` -> `glowPulse(cabinets.phase) && glowPulse(0);` (pin substrings intact) — boot phase-twin pin red (pulse frozen while the counter swells). Each red observed in `core/main-boot-qa.test.ts`, reverted, `git diff --stat` byte-identical, boot tier re-green; recorded in the spec's `## Verification` QA block. `mutations_demonstrated=3`.
- `npm run build` not re-run (test-only change; the once-per-story build ran at dev finalize 78d7fc3).

## Next Steps
- Lead commits `core/main-boot-qa.test.ts` + `core/main-boot-three-shim.mjs` + the spec Verification block + this summary (this stage forbids committing), then runs the fresh-environment forward/reverse check and the per-story smoke — the smoke can now cross-check the boot tier's numbers against the live `arcadeDebug.atmosphere` rows.
- Reviewer note: the shim is inert outside its own test process (parentURL-guarded hook); no production file or CI gate changed. The QA tier reads `CABINET_LIGHT_REACH`/`SPILL_REACH_M` to attribute recorded lights at boot — if 3.7 re-tunes those constants it must keep them distinct (the attribution idiom, same shape as the scene.test census).

---

# Test Automation Summary — Story 2.2 (QA stage, 2026-11-27)

Target: the implemented deliverable of Story 2.2 (`git diff --name-only 12d71cc..9779d19` — the proximity ladder + seated focus law in `core/audio/mix.ts`, the new pure channel budget `core/audio/budget.ts`, the manager's distance/budget/focus wiring in `core/audio/manager.ts`, and the story's own pins). Acceptance criteria: the spec's Tasks & Acceptance + I/O & Edge-Case Matrix. Framework: the project's existing convention — `node --test` over co-located `*.test.ts` (`npm test`); no new dependency, no browser/audio-runtime harness (frontmatter `deferred` item 1 — fake-graph rig + pure-law literals + source pins are this story's falsifiable tier; no browser-E2E harness until Epic 3).

## Generated Tests

### Seated-volume wiring (existing file, in place)
- [x] `core/audio/manager.test.ts` (QA addition) — the lead-flagged falsifiability gap: the spec's item "`seatedVolumeId` wired wrong (all chains other) -> the composition pin red" had no manager-tier red — the composition pin lives at the law tier (`mix.test.ts`), and every pre-QA seated fixture seats at the FIRST placement (B0), so a manager that resolves the seated volume to the wrong cabinet behaves identically for all of them. The new pin seats the SECOND placement (B1): B0 lands the focus floor ON its own low rung (symbol product AND literal 0.0078125), the debug record carries `focus` self/other per chain, B1's attract stays gate-silent, and standing up lifts the layer one tick later.

## Gap-hunt result
The implement pass (15 witnesses) and the lead's 10 Layer-1 witnesses cover AC1-AC8 and the interlock legs — none re-run. The one open leg was the lead's flagged `seatedVolumeId` wiring gap. Closing it at the manager tier required an in-scope patch: `ChainDebug` gains the additive `focus` leg ("self"/"other"/"none") — at the param tier the "self" leg is provably unobservable (2.1's `occupancyGate` zeroes the seated chain's gain for any focus value, as the collapse pin already records), so the debug record is the manager-tier window on the wiring; it already carries the applied tier of every other mix layer (`appliedId`, `ladderApplied`). Purely additive: every existing reader is field-accessed, `deepEqual`-free; full suite green after.

## Verification run (post-QA)
- `npm test`: 461/461 pass (460 at dev finalize + 1 QA test).
- `npm run typecheck`: 0. `node ci/depcheck.mjs`: 0. `node ci/lint-bans.mjs`: 0.
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/`: no drift (test + one debug-field change add no registry field).
- Hermeticity: reversed-file-order audio run (`manager`, `budget`, `mix`) 59/59 green.
- Rule 19: 2 QA mutation demonstrations — (1) `seatedVolumeId` resolved to `view.cabinets[0].volumeId` (seating detected, volume mis-resolved): ONLY the new pin reds (the record legs flip, B0's floor reads 0.125), every pre-QA pin green — the new pin's discriminator; (2) `seatedVolumeId` read as `?.gameId` (no chain matches; every chain reads "other"): the record leg reds ('other' !== 'self') while every param-tier pin stays green — the gain tier cannot see the self/other distinction (gate x any multiplier = 0), which is exactly why the record leg closes the gap. Each red observed, reverted, `sha256sum`-verified byte-identical (manager.ts d17c3aa4…), suite re-green 461/461. Recorded in the spec's `## Verification` QA block.
- `npm run build` not re-run (test + debug-field change; the once-per-story build ran at dev finalize). :5173 untouched; no browser or audio-runtime instance started. The by-ear/browser tiers stay the lead's smoke + Epic-3 harness per frontmatter `deferred` item 1.

## Next Steps
- Lead commits `core/audio/manager.test.ts` + `core/audio/manager.ts` (the additive `focus` debug leg) + the spec Verification block + this summary (this stage forbids committing), then runs the fresh-environment forward/reverse check and the per-story smoke. The `focus` leg is flagged for the code reviewer: an additive debug field not named in the spec, justified by Rule 19 (no observation window for the "self" leg otherwise).

---

# Test Automation Summary — Story 2.1 (QA stage, 2026-11-26)

Target: the implemented deliverable of Story 2.1 (`git diff --name-only 09a273b..HEAD` — the Core Audio Manager `core/audio/{manager,mix,occlusion,synth}.ts` + suites, the boot/gesture wiring in `core/main.ts` + glue pins, the `attractSound` registry seam (`core/contract/wrapper.ts`, `tools/gen-registry.mjs`, `tools/registry-list.json`, `generated/game-registry.ts`), the moon-patrol recipe, and the both-halves lint ban). Acceptance criteria: the spec's Tasks & Acceptance + I/O & Edge-Case Matrix. Framework: the project's existing convention — `node --test` over co-located `*.test.ts` (`npm test`); no new dependency, no browser/audio-runtime harness (DW-15/DW-44 posture; the story's own frontmatter defers the executed browser tier as DW-47 — fake-graph rig, pure-law literals, and source pins are this story's falsifiable tier).

## Generated Tests

### Gap-hunt additions (existing files, in place)
- [x] `core/audio/manager.test.ts` (QA addition) — the AD-23 consumption pin: every pre-QA rig feeds the manager fresh per-call state objects, so a manager writing back into scheduler occupancy, player pose, entry state/pose, the registry recipe, or the authored collisionVolumes list (the 2.0 continuity line: "read the list, never edit") had no observable leg. The pin feeds stable objects, snapshots six inputs, runs 35 ticks across the raycast/dwell/actuation paths, and proves every input byte-identical.
- [x] `tools/gen-registry.test.ts` (QA additions) — (1) the SHIPPED bundle carries the attract loop: authored asset -> `tools/registry-list.json` leg -> parsed content of the embed in `generated/game-registry.ts` (the AC's "the recipe is embedded" claim had no pin on the shipped artifact — every other attract test reads the asset file directly, and the regeneration test only proves committed == regenerated); (2) the entry-indexed failure-message law (matrix row 6, "entry-indexed message (the impulsePath idiom)"): the malformed-recipe failure names `entry <i> (<id>)` with a real list index (a second-entry fixture — a hardcoded or dropped prefix sailed every substring pin).

## Gap-hunt result
The other AC and matrix legs were already executed with recorded mutations (25 witnesses: 9 implement + 16 review pass; the lead separately re-verified the AD-1/AD-2 depcheck legs, the lint-bans RED in both plugin halves, the gen-registry drift leg, and the dwell/deadband law swaps — no re-demonstration needed). The three additions above are the only unpinned binding legs found. Discriminators: the silent-drop witness (list leg removed AND regenerated) reddens ONLY the embed pin while the byte-identical-regeneration pin and the whole pre-QA suite stay green — the shipped bundle would go silent with everything else passing; the prefix-strip witness reddens only the entry-index pin; the bobPhase write-back reddens only the AD-23 pin.

## Verification run (post-QA)
- `npm test`: 428/428 pass (425 at dev finalize + 3 QA tests).
- `npm run typecheck`: 0. `node ci/depcheck.mjs`: 0. `node ci/lint-bans.mjs`: 0.
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/`: byte-identical.
- Hermeticity: `core/audio/manager.test.ts` + `tools/gen-registry.test.ts` run together forward AND in reverse order: 25/25 green both orders; the embed test's regeneration leaves the committed module byte-identical (no state left behind).
- Rule 19: 3 QA mutation demonstrations (AD-23 write-back `bobPhase = 7` in `tick()`; `attractSoundPath` drop + regen; `entry ${i} (${entry.id}): ` prefix strip). Each red observed with attribution, reverted, file sha256-verified byte-identical to the pre-mutation baseline (manager.ts d1b03743…, gen-registry.mjs 65cf221a…, registry-list.json cb12cfb6…, generated/game-registry.ts f4e1053a…), suite re-green 428/428. Recorded in the spec's `## Verification` QA block.
- `npm run build` not re-run (test-only change; the story's once-per-story build already ran at dev finalize). :5173 untouched; no browser or audio-runtime instance started. The by-ear / browser tiers stay the lead's smoke + Epic-3 harness per DW-47.

## Next Steps
- Lead commits `core/audio/manager.test.ts` + `tools/gen-registry.test.ts` + the spec Verification block + this summary (this stage forbids committing), then runs the fresh-environment forward/reverse check and the per-story smoke.

---

# Test Automation Summary — Story 2.0 (QA stage, 2026-11-26)

Target: the implemented deliverable of Story 2.0 (`git diff --name-only fbe9ce2..HEAD` — the DW-29 cabinet rebuild in `core/room/` (profiles, per-cabinet group assembly, seam extension, tokens, three new painters), the DW-24 yaw-wrap law in `core/player.ts`, the DW-23 exposure re-derivation + ACES posture in `core/main.ts`, the cap split, and the story's own pins). Acceptance criteria: the spec's Tasks & Acceptance + I/O & Edge-Case Matrix. Framework: the project's existing convention — `node --test` over co-located `*.test.ts` (`npm test`); no new dependency; no browser harness (DW-15 precedent — the executed renderer-posture tier lands Epic 3, the source-pin tier stands).

## Generated Tests

### Scene-suite QA extensions (existing file, in place)
- [x] `core/room/scene.test.ts` (QA additions) — (1) the contact shadow's `depthWrite === false` half of brief 4f (the pre-QA message claimed the pair; only `transparent` was asserted — with depth on, the pool occludes the carpet it grounds); (2) the metalness ceiling law (no material exceeds the brief's 0.3; the metal parts ride exactly 0.3 — unpinned, a re-tune to 0.9 renders every metal part black with the suite green); (3) the DW-23 measurement made executable — three 0.187.0's shipped ACES fit constants, /0.6 exposure scale and gray-preserving matrices parsed from `ShaderChunk` at test time, re-evaluating the measured table (1.0→0.763, 1.2→0.804, 2.0→0.888, CEILING 1.18→0.80, FLOOR 0.17→0.20) — a three upgrade now reddens the curve anchor and forces re-derivation instead of leaving the literals orphaned on a moved curve (Story 2.3 integration seam).

## Gap-hunt result
Every AC and every matrix row already had an executed, falsifiable pin (the eight brief verification tests on real three geometry, the DW-24 reproduction, the exposure inequality + IS drift pins, the six narrowed laws, the posture source-pins, the NEXT-cap mirrors). The three additions above are the only unpinned binding laws found. The Auto Run Result's named follow-up risk ("confirm the 0x204659 literal matches the shipped darkenHex(GLOW_CYAN, 0.35)") is verified: 0x5bc8ff → 32/70/89 = 0x204659; no derived re-pin added (the spec's literal-value law forbids it). The triage-authored tests reviewed for vacuity — the fake `rotation.y` setter + `ry: NaN` initial reddens on a dropped group-yaw assignment, the painter tests assert observed canvas ops, the material-colour pins key on token values — none found passing vacuously.

## Verification run (post-QA)
- `npm test`: 381/381 pass (379 pre-QA + 2 QA tests; the depthWrite assertion rides an existing test).
- `npm run typecheck`: 0. `node ci/depcheck.mjs`: 0. `node ci/lint-bans.mjs`: 0.
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/`: byte-identical.
- Hermeticity: the story's nine changed test files run in REVERSE order in one process: 121/121 green.
- Rule 19: 6 QA-pass mutation demonstrations — yaw-wrap delete (AC2: DW-24 + accumulation pin red), depth 0.020 (AC1: verification 2 red), CEILING 1.30 (AC3: IS pin + new curve-anchor red), third emissive (AC4: emissive-scan + verification 6 red), depthWrite true (QA pin red), metalness 0.9 (QA pin red). Each red observed, reverted, `git diff | sha256sum` byte-identical to the pre-mutation baseline, suite re-green 381/381. Recorded in the spec's `## Verification` QA block.
- `npm run build` not re-run (test-only change; not in the dispatch's loop list). :5173 untouched; no browser instance started.

## Next Steps
- Lead commits `core/room/scene.test.ts` + the spec Verification block + this summary (this stage forbids committing), then runs the fresh-environment forward/reverse check and the per-story smoke (the brief's by-eye light retune stays with that smoke per the brief's order).

---

# Test Automation Summary — Story 1.7 (QA stage, 2026-11-24)

Target: the implemented deliverable of Story 1.7 (`git diff --name-only 131ad25..e214182` on ARC-1-epic1 — the new `core/containment.ts` seam (boot guard, guardInstance quarantine, stall watcher, injectFault), the widened supervisor (ring cap + HookName), the optional `faultedFor` legs in seat/scheduler, and the main.ts rewiring + moved pins). Acceptance criteria: the spec's Tasks & Acceptance + I/O & Edge-Case Matrix. Framework: the project's existing convention — `node --test` over co-located `*.test.ts` (`npm test`); no new dependency; no browser harness this epic (DW-12/DW-15 precedent — the `arcadeDebug.containment.injectFault` flow and the Chrome+Edge row stay the lead's smoke).

## Generated Tests

### Fault-site QA probes
- [x] `core/containment-fault-sites.test.ts` (QA) — the three kernel→sim sites whose FIRST-fault path had never been executed: (1) the watcher's own stateHash sample — a throwing stateHash quarantines at its own site, one record under hook "stateHash" at the cycle boundary (not "tick", not "stall"), the watcher stops sampling without synthesizing a stall, the frozen hash stays the safe total; (2) the composed Rule 1 consumer integration — the scheduler's dwell launch through the boot-seam guard into a throwing autoplay(): one `moon-patrol.autoplay#1` record at the launch tick, the Patron lifts on the next dispatch (occupancy attract, figure off, queue void), and across 480 further ticks the launch gate never relaunches while the loop keeps ticking (runCount/lastSeed/raw-hook counters all frozen at the fault); (3) the snapshot() site nothing on the tick path calls — first-fault quarantine at a non-tick site freezes the loop-driven tick hooks too, and post-quarantine reads stay total.

## Gap-hunt result
Every other matrix row and AC pin was already executed by the implement suite with recorded mutations (the 11-row review triage plus 11 demonstrated mutations stand); the site legs above were the unexecuted remainder. Notably, mutation 1.7m (watcher sampling stateHash unguarded) reddens ONLY the new QA pin — the entire pre-QA containment suite stays green — the discriminator this QA tier adds.

## Coverage
- AC1: tick/events sites (implement) + QA: stateHash, snapshot, autoplay site quarantines (every wrapped hook, not just the tick-path ones).
- AC4: stall predicate + live-half pins (implement) + QA: a throwing stateHash at the watcher is a hook fault, not a stall.
- AC5: figure-lift/no-relaunch pins (implement) + QA: the launch SITE as the fault origin, composed through the real attach seam + loop + scheduler.
- AC6: cap/drain/stamp-order pins (implement) — no QA addition needed; gates re-run at QA finalize.
- Lead-tier rows (fresh environment forward/reverse, Chrome+Edge injectFault smoke) untouched per dispatch.

## Verification run (post-QA)
- `npm test`: 298/298 pass (295 at dev finalize + 3 QA).
- `npm run typecheck`: 0. `node ci/depcheck.mjs`: 0. `node ci/lint-bans.mjs`: 0.
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/`: no drift. `npm run build`: green (entry-chunk warning precedent).
- QA file green standalone and against scheduler/scheduler-breaks/seat neighbours in BOTH orders (hermeticity spot-check; every rig builds its own loop/instances).
- Rule 19: 3 QA mutation demonstrations (1.7m watcher direct-sample — pre-QA suite blind, QA pin red; 1.7n launch-gate delete — composed pin red; 1.7o snapshot-leg bypass — QA pin red + two corroborating containment pins). Each red observed, reverted, `git status`/`git diff --stat` byte-identical, suite re-green 298/298. Recorded in the spec's `## Verification` QA block.

## Next Steps
- Committed by the lead already (`bdac3a5` QA test file; Verification/tracker bookkeeping through `a4ae068`) — this CR pass corrected the stale "Lead commits" instruction. Remaining lead-tier work: the fresh-environment forward/reverse check and the Chrome+Edge injectFault smoke.

---

# Test Automation Summary — Story 1.5 (QA stage, 2026-11-23)

Target: the implemented deliverable of Story 1.5 (`git diff --name-only 584110e..HEAD` — the vendored Moon Patrol plugin `games/moon-patrol/sim|presentation`, the wrapper `play(seed)` seam, `core/seat.ts` + the extended input/player/cabinets/surfaces/main legs, the one-entry registry, and the story's own test pins). Acceptance criteria: the spec's Tasks & Acceptance + I/O & Edge-Case Matrix. Framework: the project's existing convention — `node --test` with native TS type-stripping (`*.test.ts` under `core/`, `ci/`, `tools/`; `games/**/*.test.js` joined this story); no new dependency (spine-pinned set). The "E2E" surface is the scripted module surface (real kernel loop, real wrapper instance from the generated registry, real seat service) — `window.arcadeDebug` execution and the Chrome+Edge matrix rows stay the lead's browser smoke (DW-12/DW-15 precedent: the executed browser tier lands with the Epic-3 harness).

## Generated Tests

### Control-mapping QA probes
- [x] `core/seat-controls.test.ts` (QA) — AC4's executed declared-slot law beyond the move-letter leg the implement suite drove: KeyX/KeyK jump ('jump' fx drains + buggy airborne vs a grounded no-key twin), KeyZ/KeyJ fire (the fwd+up volley — buggy-exclusive, so the twin's never-shooting pin is airtight vs tank 'fire' fx — plus 'fire' fx), ArrowRight→fast cap 190 / ArrowLeft→slow floor 100 with the free-run-shortfall arithmetic. Plus the UX-DR24 legend law as a three-way set identity (adapter on-screen legend text ↔ core/main.ts authored SEAT_KEYS ↔ the key set these tests drive), nine keys both directions — the defect class that once advertised PAUSE/MUTE on a dead vocab had no tie between screen text and kernel map; closed at the established source-pin tier (DW-15).
- [x] `core/visit-arc.test.ts` (QA) — the whole-visit E2E on the module surface, one run: walk, E opens, E sits (seeded play, play pose, debug record), die mid-seat, attract resumes ALIVE in place (hash advances 120 ticks), Enter restarts on a fresh kernel seed (rebuilt world at spawn x), E stands (exact pose restore, door closed, attract), the cycle RE-ARMS (open/sit/play/stand again — the 1.4 door law survives a full death cycle), room walking resumes; plus drained pair order + plain-data identity + bounded arcadeDebug.seat event record. The stand-after-death-and-restart and second-sit path was covered by no single implement test.

## Coverage
- AC1/AC2: untouched by QA — fully pinned at the gate + wrapper tier (provenance/PROVISIONAL scans, depcheck sim leg, conformance tests with recorded mutations).
- AC3: cycle-hash + adapter op-log pins (implement) + QA: mid-visit attract liveness inside a whole play session, legend set-identity.
- AC4: E-law + move-axis + transcript-identity pins (implement) + QA: jump/fire/arrow slots executed with twins, stand + re-sit on the repeat cycle.
- AC5: death/Enter/seed-role pins (implement) + QA: the same facts asserted on the arc run (pair order, plain data, fresh-seed restart, bounded window) with independent stub seeds [8, 5150, 77].
- AC6: gates re-run at QA finalize (245/245); registry drift still exact.

## Verification run (post-QA)
- `npm test`: 245/245 pass (238 pre-QA + 7 QA). New files green standalone and in either run order (hermeticity spot-check).
- `npm run typecheck`: 0. `node ci/depcheck.mjs`: 0. `node ci/lint-bans.mjs`: 0.
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/`: byte-identical, one entry.
- Rule 19: 5 QA mutation demonstrations — seat buttons loop narrowed to the first slot (KeyX jump red), standUp skips the door close (arc door pin red), sim stops emitting scoreSubmitted (arc pair-order red, reads 'burst'), attract clock frozen (arc hash-advance red), legend drops 'X or K' alt (legend set-identity red). Each named pin went red, reverted, file md5-verified byte-identical (seat.ts d2fbb78…, sim/index.js d114310…, adapter.js a5d6c5c…), tree verified clean after every revert, final full-suite sweep green 245/245 plus all gates. Recorded in the spec's `## Verification` QA block.

## Next Steps
- Lead commits the QA test files + this block (this stage forbids committing), then runs the fresh-environment forward/reverse check (Rule 19 fresh_check) and the Chrome+Edge smoke.
- 1.6 autoplay/scheduler will touch the arc rig only through the registry entry and the seat track entry — the QA probes read both from `generated/game-registry.ts`, never retype them.

---

# Test Automation Summary — Story 1.4 (QA stage, 2026-11-23)

Target: the implemented deliverable of Story 1.4 (`git diff --name-only de093fc..HEAD` — code only: the new authored module `core/room/cabinets.ts` + derived `cabinet-B0` entry in `collision-volumes.ts`, the `paintMarquee`/`paintScreen`/`repaintScreen` additions to `surfaces.ts`, the extended Three seam in `scene.ts` (rotation, texture marker, per-placement parts + lights, returned handles), the `main.ts` wiring, and the story's own test pins). Acceptance criteria: the spec's Tasks & Acceptance + I/O & Edge-Case Matrix. Framework: the project's existing convention — `node --test` with native TS type-stripping (`*.test.ts` under `core/`, `ci/`, `tools/`); no new dependency (spine-pinned set). The "Chrome vs Edge" matrix row stays the lead's browser smoke (DW-12 precedent — a browser harness would be an escalation).

## Generated Tests

### Cabinet shell QA probes
- [x] `core/room/cabinets-qa.test.ts` (QA) — AC1: the REAL 1.2 resolver walks against the derived entry (pressed flush at body-front + PLAYER_RADIUS, side slide, same-entry centred targeting — the smoke's "the body stops the walk" now has an automated leg) and an independent test-local re-derivation of the footprint from the slot record + SHELL spec; AC2: the painter uppercase law at mixed-case input (the authored record is already uppercase — the law had no pin until this probe); AC3: liveness/determinism/repaint-cost through the REAL `createKernelLoop` — equal-tick runs paint byte-identical FULL op-logs, 0-tick differs from 30-tick, 4 repaints across 31 frame reads; AC4: the pose law as geometric invariants (hinge fixed, exact 90 deg axis-swap about the SAME point, lever preserved, slot rigid); AC5: every SHELL part built exactly once at its spec dims, every part colour a tokens.ts hex (material leg of the token law).

## Coverage
- AC1: exact-id + derived-AABB pins (implement) + QA: real-resolver blocking/slide/target walk, independent geometry re-derivation.
- AC2: cap equality + marquee op-log + fontPx pins (implement) + QA: uppercase law at mixed-case input (the pre-QA suite was blind to a dropped toUpperCase).
- AC3: phase/paint-step + scan-law + same-canvas pins (implement) + QA: byte-identical full op-logs via the real kernel loop, repaint-cost counting.
- AC4: Rule-1 integration + exact pose numbers (implement) + QA: pose-law invariants (hinge/slot rigidity independent of the exact values).
- AC5: light-hue set + text-set + mesh-formula pins (implement) + QA: part-mesh existence + token-colour material law.
- Real dev-serve + DOM scans stay as the implement extended them; Chrome-vs-Edge stays the lead's smoke.

## Verification run (post-QA)
- `npm test`: 177/177 pass (171 pre-QA + 6 QA).
- `npm run typecheck`: 0. `node ci/depcheck.mjs`: 0. `node ci/lint-bans.mjs`: 0.
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/`: byte-identical, registry 0 entries.
- `npm run build`: green (same three.js chunk-size warning as 1.3 — unchanged).
- QA file green standalone and against its neighbours in both run orders (hermeticity spot-check).
- Rule 19: 5 QA mutation demonstrations — one per AC, none re-running the lead's five gate classes or the four review-pass lines: blocksMovement flip (walk passes through the body), toUpperCase drop (implement suites stay green — the QA probe is the discriminator), bandOffset decoupled from the paint step (dead screen), hinge flipped to visitor-right (axis-swap breaks), raw near-miss hex on the coin-slot material (token-set red). Each red observed with attribution, reverted, `git diff --stat` byte-identical, suite re-green 177/177. Recorded in the spec's `## Verification` QA block.
- Gap hunt finding: the uppercase law (AC2's "exactly the placement title verbatim, uppercased") had no executable pin — the authored record satisfies it by construction; closed by the QA probe, no implementation change needed.

## Next Steps
- Lead commits the QA test files (this stage forbids committing).
- 1.5 driving attract content through the shell will move the QA AC3 op-log probes only if the zone record changes (they read it from `placementByVolumeId`, never retype it).

---

# Test Automation Summary — Story 1.3 (QA stage, 2026-11-22; lead refresh for rework pass 1 + cr-2 — DW-18)

Target: the implemented deliverable of Story 1.3 (`git diff --name-only 438b840..HEAD` — story_base to head, covering rework pass 1 `a85fa07` and cr-2's test patches; the QA stage itself ran from the pre-rework baseline `cbc66b65` —
the rewritten `core/room/collision-volumes.ts`, new authored modules
`slot-config/zones/signage/tokens/surfaces/scene`, `core/main.ts` wiring, and the story's
own test files). Framework: the project's existing convention — `node --test` with native
TS type-stripping (`*.test.ts` under `core/`, `ci/`, `tools/`); no new dependency. The
"Chrome vs Edge" matrix row stays the lead's browser smoke tier (DW-12/DW-15 precedent —
no browser harness this epic).

## Generated Tests

### Authored-room data + real-resolver QA probes
- [x] `core/room/room-qa.test.ts` (QA) — front-facade seams (the two front-wall segments plug
  the door exactly, street-floor/street-wall share one bounding seam); street-volume
  passability through the real 1.2 resolver (cross the strip sideways, walk its depth, an
  outside walk presses the door's street face); entry-spawn clearance + wiring + yaw-0
  facing; fill-scan order re-derived independently from run membership; roadmap stretch
  membership and amber positions; Casual Alley kept-clean law BOTH ways (no slot, no
  blocking volume); aisle probes (main aisle >=1.20, pillar->cabinet-box >=5.0 recorded
  5.05, per-slot approach clears every blocker >=0.70); sampled sightlines + the
  ear-blocks-eye occluder-subset pin (test-local slab clip, AD-7 keeps the production
  raycast in Epic 2); paintFlyer sentinel probes (the painter prints only the injected
  string — in only the injected colours, on one injected canvas). The wrap + fit-law
  containment law (every painted line MEASURES within the sheet minus 2x the margin;
  throws on a word or leading that no longer fits) is pinned at the implementation tier
  in `surfaces.test.ts` (rework pass 1), not in the QA file — cr-2 re-attribution.

### Scene-builder QA probes through the injected Three seam
- [x] `core/room/scene-qa.test.ts` (QA) — the envelope-spanning ceiling slab carries the
  Room Black token and rests above the wall top; the front-wall wainscot bands never
  intrude into the door opening (1.9's swing clearance — the review pass fixed this but no
  probe held it); the build-time one-surface law (the only painted text across every
  injected canvas is the flyer record's string — checked by substring + character
  order across the wrapped lines since rework pass 1, not by exact wrap points); the scene consumes the authored
  zone/roadmap/door lighting with hues drawn only from zone tokens + amber + door glow.

## Coverage
- AC1: id-set/door/street pins (implement) + QA: facade seam contiguity, street-volume
  passability, closed door from BOTH sides, entry-spawn clearance.
- AC2: pitch/order/roadmap pins (implement) + QA: fill order re-derived from runs, stretch
  membership (side runs, front half).
- AC3: implement sightlines + QA: independent slab-clip sightlines, occluder-subset
  ear-blocks-eye law.
- AC4: hues/lights pins (implement) + QA: Casual Alley kept-clean BOTH ways, amber never
  crossing zones.
- AC5: implement probes + QA: independent aisle probe set incl. per-slot approach against
  EVERY blocker.
- AC6: verbatim record + fake-canvas pins (implement) + QA: painter prints only the
  injected string (sentinel), build-time one-surface law.
- AC7: extrusion/emissive/BoxGeometry pins (implement) + QA: ceiling Room Black
  token-specific, wainscot never crosses the door gap.
- Real dev-serve + DOM scans stay as the implement extended them (`core/no-ui-dom.test.ts`);
  Chrome-vs-Edge stays the lead's smoke.

## Verification run (post-QA)
- `npm test`: 157/157 pass (141 pre-QA + 14 QA + 2 rework pass 1 fit-law/containment probes).
- cr-2 (rework re-review, 2026-11-22): 4 test files patched — comment parity
  ("rework pass 1"/"review pass 3" labels) plus a new scene.test.ts assertion that the
  flyer canvas measures the record's sheet metres (texture aspect == mesh aspect); no new
  tests. Re-verified 157/157 green at lead resume 2026-11-22.
- `npm run typecheck`: 0. `node ci/depcheck.mjs`: 0. `node ci/lint-bans.mjs`: 0.
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/`: byte-identical.
- QA files green in one run forward and reverse order (hermeticity spot-check).
- Rule 19: 9 QA mutation demonstrations — 1-2 per AC, each a mutation CLASS the lead's
  gate list (door delete, L2 0.05, pillar-1 +1x, workshop hue, pillar-1 into L-aisle,
  middot drop, emissive add, build-call delete) did not cover: street-floor flip,
  spawn-into-door-clearance, index swap, pillar-2 z-shift, alley-rect swallow, pillar
  widening, painter invented copy, ceiling token swap, wainscot sign flip. Each red
  observed, reverted byte-identical (sha256), QA file re-green. Pin-independence shown
  where probes overlap (e.g. the index swap reddened fill order only; the pillar widening
  reddened aisles only). Recorded in the spec's `## Verification` QA block.
- Gap hunt finding: none blocking. The pre-QA suite's wainscot/door-gap law (fixed in
  review pass 1) had no pin holding it — now pinned by scene-qa; no implementation change
  was needed to make any QA probe pass.

## Next Steps
- Lead commits the QA test files (this stage forbids committing).
- 1.4's shells entering the volume list will move QA's kept-clean and approach probes only
  if they legitimately violate the authored minima; sightline pins sample the pillar-kind
  subset on purpose (Epic 2 widens its own set on its own pins).

---

# Test Automation Summary — Story 1.2 (QA stage, 2026-11-21)

Target: the implemented deliverable of Story 1.2 (`git diff --name-only 56765fa..HEAD` —
`core/input/`, `core/player.ts`, `core/room/collision-volumes.ts`, `core/loop.ts`,
`core/main.ts`, and the story's own test files).
Framework: the project's existing convention — `node --test` with native TS type-stripping
(`*.test.ts` under `core/`, `ci/`, `tools/`). No new dependency; the in-browser halves of the
no-UI law and Chrome/Edge parity stay the lead's per-story browser smoke (DW-11), as an added
browser harness would be a spine-pinned-set escalation.

## Generated Tests

### Controller / device-view QA pins
- [x] `core/player-qa.test.ts` (QA) — X-face circle-vs-AABB clamp + wall slide (side walls
  block and sliding along them keeps walking); targeting-ray pitch term (looking steeply up
  past a cabinet stub clears the target); aim-delta consumption exactly once through the real
  input service + real loop (no carry into the next tick); the AC7 determinism seam —
  `core/player.ts`/`core/input/index.ts` use contract math only, never wall-clock or
  engine-variable intrinsics.

### Browser-glue static-contract pins (no browser harness this story)
- [x] `core/main-glue.test.ts` (QA) — `frame()` reads player tick state only (camera position
  = x/z + eye height + the bob term, rotation = pitch/yaw, YXZ order, no wall-clock reads in
  render — AD-3); pointer-lock denial swallowed silently and visibility/blur clear the device
  buffer (AC3, UX-DR18); device listeners are pure forwarders and the lock check compares
  `document.pointerLockElement` to the canvas (AD-7 thin glue, AC4).

## Coverage
- AC1: existing DOM pins (implement suite + real dev-serve) + lead's html-body-hud-div mutation — no QA addition needed.
- AC2: look-sign and walk pins (implement) + QA: consumed-once through the real loop, camera-Y bob term in the render read.
- AC3: aim-channel pin (implement) + QA: silent denial catch, blur/visibility glue, lock-element compare.
- AC4: E-edge, click-inert, reach pins (implement) + QA: targeting-ray pitch term.
- AC5/AC6: placeholder-data and blocking pins (implement) + QA: X-face clamp/slide — the pre-QA suite was blind to an inverted X pushout face.
- AC7: replay-identity pin (implement) + QA: determinism-seam construction pin.
- The rendered (in-view) half of AC5/no-UI and Chrome-vs-Edge equality remain the lead's smoke (DW-11, Epic 3 CI matrix).

## Verification run (post-QA)
- `npm test`: 113/113 pass (106 pre-QA + 7 QA).
- `npm run typecheck`: 0. `node ci/depcheck.mjs`: 0. `node ci/lint-bans.mjs`: 0.
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/`: byte-identical.
- QA files pass standalone in both orders (hermeticity spot-check).
- Rule 19: 7 QA mutation demonstrations — one per QA pin, none re-running the 13 already
  demonstrated (6 implement + 7 lead gate); each red observed, reverted, tree byte-identical.
  Recorded in the spec's `## Verification` QA block. Notable: the consumed-once claim got its
  first demonstrated red (mutation 3), and the X-face inversion (mutation 1) red was invisible
  to the entire pre-QA suite.

## Next Steps
- Lead commits the QA test files (stage forbids this agent from committing).
- 1.3 rewrites `core/room/collision-volumes.ts`: QA pins cite volume ids and derive faces from
  the data, so they move with the data per the spec's Shared surfaces line, not before it.
- When a browser harness decision lands (Epic 3 CI matrix), the glue pins here are the static
  contract it must reproduce live.

---

# Test Automation Summary — Story 1.1 (QA stage, 2026-11-21)

Target: the implemented deliverable of Story 1.1 (`git diff --name-only 22602bc..HEAD`).
Framework: the project's existing convention — Node's built-in `node --test` with native TS
type-stripping (`npm test` discovers `*.test.ts` under `core/`, `ci/`, `tools/`). No new
third-party dependency (spine-pinned set; browser harness would need one — escalated by design,
the browser smoke stays with the lead's per-story check per spec intent-3).

## Generated Tests

### Composed kernel e2e
- [x] `core/e2e-kernel.test.ts` (QA) — loop + wrapper + supervisor + rng wired as `core/main.ts`
  wires the registry: deterministic twin transcripts (events + stateHash, seed-bound),
  mid-run `tick()` fault contained (neighbours keep performing), `events()` fault contained
  per call site, backgrounded-tab burst bounded with per-tick events kept.

### Build-artifact / CLI e2e
- [x] `tools/registry-e2e.test.ts` (QA) — real generator invocation over a temp repo; the emitted
  registry module `import()`ed and wired through the kernel; behavior identical to direct
  construction with declared seeds; fresh regeneration replays identically.
- [x] `tools/app-serve.test.ts` (QA) — real Vite dev serve over HTTP (named target
  `127.0.0.1:4639`, strictPort) serving the entry module graph; real production build asserting
  the static bundle (hashed entry chunk, three bundled, Room Black call). Headless half of the
  Dev-serve matrix row; console/render half remains the lead's browser smoke.

## Coverage
- AC1: bootstrap pins (implement suite) + serve/build real-runtime artifacts (QA).
- AC2: seed-dir pins (implement suite) — no QA addition needed.
- AC3/AC4/AC5: unit pins (implement suite) + composed multi-instance runs with fault injection and
  catch-up under load (QA). The out-of-tick-write -> supervisor chain (G27) and cross-engine
  determinism (G31) stay deferred per the ledger — not re-exercised here.
- AC6: gate pins (implement suite) + registry-as-consumable-module determinism (QA).
- AC7: lint-ban fixture pins (implement suite) — gates already run as real subprocesses there.

## Verification run (post-QA)
- `npm test`: 66/66 pass (59 implement + 7 QA).
- `npm run typecheck`: 0. `node ci/depcheck.mjs`: 0. `node ci/lint-bans.mjs`: 0.
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/`: byte-identical.
- QA files green in one run forward and reverse order (hermeticity spot-check).
- Rule 19: 3 QA mutation demonstrations (one per QA file), each red observed, reverted,
  blob-verified; recorded in the spec's `## Verification`.

## Next Steps
- Lead commits the QA test files (stage file forbids this agent from committing).
- When 1.5 lands its first real sim, extend `tools/registry-e2e.test.ts`'s wiring path to the
  moon-patrol entry rather than fixtures.
- Full browser-console serve check happens at the lead's per-story smoke (and the CI browser
  target needs an owned decision if it is ever automated — new dependency class).

---

# Test Automation Summary — Story 1.6 (QA stage, 2026-11-23)

Target: the implemented deliverable of Story 1.6 (`git diff --name-only 4f334c1..HEAD` on ARC-1-epic1).
Framework: the project's existing convention — `node --test` over co-located `*.test.ts` /
`*.test.js` (`npm test`). No new dependency; no browser harness this epic (DW-12/DW-15 precedent —
the `window.arcadeDebug` execution row and the Chrome+Edge matrix stay the lead's smoke).

## Generated Tests

### Patron scheduler — canonical-break coverage
- [x] `core/patrons/scheduler-breaks.test.ts` (QA) — the roundBreak half of the break law,
  unpinned by every executed rig leg (all natural autoplay/gameover drains are gameEnded): present
  claim honoured at a level-clear break through the SeatHandover seam, and the absent claim's
  same-break re-offer on the next derived seed with the wait persisting.

## Gap-hunt result
The implement suite (scheduler/presenter/autoplay suites + moved 1.5 pins + gen-registry fixtures +
no-ui-dom provenance scan) executes every other I/O-matrix row and all six AC pins with recorded
mutations — no re-demonstration needed. One matrix leg left unpinned by choice, recorded in the
stage's Decisions: the wait row's "a second cabinet's E while waiting" error cell is unreachable
at M0 (exactly one busy placement — pinned; byGame uniqueness — pinned; the triage's IA5 rejected
the same two-claimant class). The lead-tier rows (fresh environment, Chrome+Edge) untouched.

## Coverage
- AC1/AC2/AC3/AC6: implement pins stand (executed + mutations recorded in the spec); no QA addition needed.
- AC4/AC5: implement gameEnded pins + QA roundBreak pins (the previously unexecuted half).
- Matrix: every automatable row now has an executed test; error-cell and lead rows as above.

## Verification run (post-QA)
- `npm test`: 274/274 pass (272 at dev finalize + 2 QA).
- `npm run typecheck`: 0. `node ci/depcheck.mjs`: 0. `node ci/lint-bans.mjs`: 0.
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/`: clean.
- QA file green standalone; forward and reverse order against `scheduler.test.ts` (hermeticity).
- Rule 19: 1 QA mutation demonstrated — `drop roundBreak from the break-kind condition` killed both
  new pins red (gameEnded rig pins stayed green; the pre-existing impulse-scope pin also dies,
  confirming the condition's other leg), reverted byte-identical (blob a12ebc29 before/after);
  recorded in the spec's `## Verification`.

## Next Steps
- Lead commits the QA test file + spec Verification line (stage forbids this agent from committing).
- Epic 3's second busy placement makes the wait row's second-cabinet leg executable — pair it with
  the Manifest `busy` story's QA pass.

---

## Story 3.7 — QA stage (qa-2, crash re-spawn)

Target: the Story 3.7 deliverable (story code head 30b7501; branch head df0f4dc). This pass re-spawned after `3-7-l2-room-audit-qa-1` died mid-run on an API timeout; its uncommitted debris — the `tools/browser/cdp.mjs` failPending/readyState patch (+15 lines) and three untracked `*-qa.test.ts` files — was treated as unverified starting material and reproduced tier-by-tier before keeping.

### Debris adjudication (all KEPT on reproduced green)
- `tools/browser/cdp.mjs` — KEEP, rides this commit: failPending on ws close/error + `send()` rejects when `ws.readyState >= 2` (dead-socket posture: a browser that dies mid-run reddens the audit's leg, never hangs it). Patch-state blob `cb840533a412a30101308532e1018f692056aa22`.
- `tools/browser/cdp-qa.test.ts` — KEEP (2 legs): fake-transport dead-socket law + one REAL-browser killed-mid-command leg (executes, ~2 s; skip is loud via discoverBrowser).
- `tools/l2-audit-qa.test.ts` — KEEP (4 legs): two-concurrent-CLI hermeticity, present-but-unlaunchable-browser red grammar, stale-env-override fallback, unknown-flag usage grammar. All four executed green on this box (Chrome 157 + Edge installed, dist/ built; concurrent quick audits 14.5 s total).
- `core/audio/budget-qa.test.ts` — KEEP (4 legs): the DW-53 x DW-54 interaction over the shipped census-1 B0 geometry (real placement + placementGeometry read-only, injected ghost chains; `computeBudget` pure over its args).

### Gap-matrix witnesses (Rule 19: mutation applied, failure observed, revert byte-identical — `git -c core.autocrlf=input checkout HEAD -- <path>`, `git hash-object` == HEAD blob unless noted)
- (a) leg-census anti-vacuousness, CLI tier: renamed the `ax-canvas-label` leg invocation in `tools/l2-audit.mjs` → `node tools/l2-audit.mjs --root . --quick` exited 1 citing `leg census red — executed 4 of 5 expected; missing [ax-canvas-label]` — an unrun leg is itself the failure. Restore verified (l2-audit blob `d07e8b1c5ae1c9cb11e710194a9e425af12eb538`).
- (b) exit grammar + killed-browser teardown: usage=2 (`--nope` names flag+usage; `--root` without value; bad `--browser`; missing dist/ naming `npm run build`), red=1 (planted never-booting dist → `boot: L2 red` + `legs executed before the red: 0 of 5`; calc.exe and package.json overrides → exit 1 with `harness: L2 red` naming DevToolsActivePort + the census line), green=0 (quick + concurrent runs) — all executed at the l2-audit / l2-audit-qa tiers. Killed-browser witness: reverted `cdp.mjs` to HEAD (no failPending, no readyState guard) → BOTH cdp-qa legs red (2/2): fake transport strands the command (outcome `PENDING`), the REAL leg observes `HANG > 6 s` after `process.kill`. With the patch kept: the in-flight command rejects at once and `close()` completes after the external kill. cdp.mjs restored to the patched blob cb840533 (byte-verified against a temp copy — its baseline is the uncommitted patch, not HEAD).
- (c) tuning single-source (AC2): `core/tuning.ts` FRAMERATE_FLOOR_FPS 24→999 → quick audit exit 1 `framerate: L2 red — measured 28.9 fps over 2000 ms — under the configured floor FRAMERATE_FLOOR_FPS=999 (core/tuning.ts)` (the matrix row 5 pre-named witness, executed here). Re-hardcode half: `core/audio/budget.ts` NEAR_RADIUS_M re-export → literal 7 → `core/tuning.test.ts` consumer pin red exactly at `budget.ts re-exports the near radius` (1 fail / 5). Restores byte-identical (tuning `63cbd17591c95cd85e3e7b0bdf129f44b5ecf1c1`, budget `07d079d466f17afbc84ed931ed533afacd04008c`).
- (d) DW-53/54 at the census-1 tier via injection: dropping the filter term `&& a.hasRecipe` in `budget.ts` → budget-qa 3 fail / 4 (recipe-less-seat, seated-silent corner, the NEAREST_N exact vector — the recipe-bearing pair leg stays green, correctly not discriminating on the filter); dropping the sort's seated-priority term → 2 fail / 4 (exactly the two DW-54 order legs). Census-1 guard: gen-registry + gen-placements + gen-cards then `git diff --exit-code -- generated/` clean (all three byte-unchanged); audio sim tiers + budget-qa 64/64 green.
- (e) DW-65 focus-landing pin — DONE-inherited, witnessed clean by qa-1 (dropping the `setAttribute("tabindex", "-1")` line reddens exactly the boot-qa shim recorder + the 3.7 glue source pin, 2/38, then byte-clean restore). Not re-run per dispatch.
- (f) two-audit hermeticity: `node --test tools/l2-audit-qa.test.ts` hermeticity leg — two CONCURRENT `--quick` CLI audits both exit 0 GREEN, each boot line cites its own ephemeral 127.0.0.1 port (the two ports differ, neither 5174), each browser its own scratch user-data-dir. Collision-guard witness: serveDist `listen(0)` → `listen(4650)` → the second concurrent run dies `EADDRINUSE` (`syscall: 'listen'`, `port: 4650`, no GREEN) while the first stays green — a fixed port is detectably fatal. l2-audit.mjs restored byte-identical.
- Extra discriminators for kept CLI legs: unknown-flag enumeration branch neutered (`&& false`) → `--nope` silently accepted, audit proceeds to L2 GREEN exit 0 instead of usage 2 (the l2-audit-qa leg reddens); stale-override guard `exists(fromEnv)` dropped in `chrome.mjs` → the bogus ARCADE_CHROME hijacks discovery, the bogus path cited 3x in output, exit 1 spawn crash instead of the fallback GREEN (leg reddens). chrome.mjs restored byte-identical (`cf7fc2574bb671d0bd77c62dde08cea8f0827f61`).

### Verification run (qa-2, on the final state)
- `npm run typecheck` 0. L0 chain depcheck / lint-bans / manifest-lint / ledger-validate / layout-lint / character-lint all 0. Generated-trio drift guard clean.
- Tiers: audio sim + budget-qa 64/64; `tools/browser/cdp.test.ts` + cdp-qa 11/11 (real kill leg executes); `tools/l2-audit.test.ts` + l2-audit-qa 11/11.
- `npm test` (once): 835/835 green (825 baseline + the 10 kept QA legs). `npm run build` (once): green incl. sealed-check. `node tools/l2-audit.mjs --root .` (once, after build): exit 0 — L2 GREEN — 23 legs (21 fixed + 2 per-placement over 1 placement) on headless Chrome/157 SwiftShader; dist/ untouched, ledger + generated artifacts byte-unchanged.

## Story 3.8 — QA stage

Target: the Story 3.8 deliverable (implement head b60812c; branch head 13e6aa1) — `--op` in `tools/ledger-append.mjs`, the DW-86 op-history tie in `tools/ledger-validate.mjs`, the op-aware candidate at `ci/layout-lint.mjs`, the CAP-11 PB direction stamp in `core/storage.ts`, the lifecycle e2e tier, the skill verbs. The implement stage's eight pre-named witnesses all run green; this pass adds the gap-matrix legs below (167 kept lines, five files, pure additions over HEAD — `git diff --numstat` shows zero deletions) and re-executes every kept leg's mutation.

### Kept QA legs (executed green; the legs that close the matrix gaps)
- `tools/ledger-append.test.ts` (+68): (a) the not-standing refusal over a fixture ledger that holds ANOTHER game's live row — per-op exit 1, the pre-ladder tie grammar cited, ledger sha256 equal before/after, zero ladder output (`!/manifest-lint|lint-bans|depcheck|character-lint|layout-lint|l1-gate/`); (d) the CLI-tier lifecycle asymmetry leg — refurbish-of-standing keeps B0 (`PLACES at B0 … keeps its slot`), removal frees it, a SECOND removal and a departed-id refurbish both REFUSE with the ledger bytes hash-unchanged, and a fresh `registered` row RECLAIMS B0 through fill (ascending seq 4); (b) the broken-Manifest probe inside the removable leg — `ci/manifest-lint.mjs` run STANDALONE against the fixture exits 1 citing `missing required field "attribution"`.
- `tools/ledger-validate.test.ts` (+8): the single-defect count pin (`/1 ledger violation\(s\)/`) on the refurbish-first leg — the tie red must stand alone.
- `ci/layout-lint.test.ts` (+21): the committed refurbish-first tamper leg THROUGH the placement tool with no candidate — the citation carries row index, gameId and seq, and stands as the ONLY violation.
- `core/storage.test.ts` (+53): (c) the legacy mark is PER-GAME — a flip of one game marks ONLY that game's stamped PB (`rowsFor` excludes the flipped, keeps the sibling `["DEF 7"]`; `state()` flags only the flipped; both games' bytes survive); (c) the lower-wins edges — an UNSTAMPED record under a lower-wins direction is legacy-marked and excluded (the tolerant default is the M0 DEFAULT, never the live direction), bytes survive, and a STAMPED lower-wins best of 0 HOLDS against a later 5.
- `tools/lifecycle-e2e.test.ts` (+17): hash-walk harness anti-vacuity — a clean before/after pair diffs `[]`, a planted `core/seed-mirror.ts` is NAMED by path (the zero-Core witness is able to name offenders at all, so witness 7's posture is an executed capability).

### Gap-matrix witnesses (Rule 19: mutation applied, failure observed, restore byte-identical — `git -c core.autocrlf=input checkout HEAD -- <path>` with `git hash-object` == HEAD blob for product files; sha256-verified temp-copy restore for test files carrying kept additions)
- W1 (a) — the validator's committed-history standing tie neutered (`else if (false && !standing.get(row.gameId))`) in `tools/ledger-validate.mjs` → `tools/ledger-validate.test.ts` 3 fail/18 (refurbish-first, never-stood removal, refurbish-after-removed) AND the new `ci/layout-lint.test.ts` committed-tamper leg 1 fail/16 (the history replays lint-GREEN and the fill scan would place the refurbish — the DW-86 relocation back in the door). Restore verified, blob `4e15c9ec2eed9bba38b1015215fc05c1114250cb`.
- W2 (a) — the append precheck neutered (`if (false && op !== "registered")`) in `tools/ledger-append.mjs` → 5 fail/24: both DW-86 refusal legs, the new not-standing-over-foreign-ledger leg (its sha256-equal and zero-ladder-output asserts die the moment the op reaches the ladder), refurbish-after-removed, and the CLI asymmetry leg. Restore verified, blob `ef4106f0c2353c7a6179dde35c152fef203a49ab`.
- W3 (a/d) — the precheck's `removed` → not-standing reset neutered (`else if (false && row.op === "removed") stands = false;`) → exactly 2 fail/24: refurbish-after-removed + the asymmetry leg; the refusal grammar shifts from `refuses before the gate ladder` to the layout-lint candidate-tier tie (the layered tie still refuses downstream — defense in depth — but the BEFORE-the-ladder pin is live and the fill half stays green). Restore verified, blob `ef4106f0…` re-checked equal.
- W4 (b) — the broken-Manifest fixture completed (`fixtureTree("green")`, attribution back) → the probe reddens (manifest-lint standalone GREEN, `0 !== 1`) while the removal itself would still green: the fixture's Manifest is GENUINELY lint-red standalone and the removal leg is NOT vacuous — the shed is what makes it green. Test-file restore sha256-verified (`93f47454a7d617d67685bade9a464eaa708d0b0970e105819e0e6e581b8c7a13`).
- W5 (b) — an unknown row field planted (`tampered: true` on the refurbish-first RowFix) → the count pin reddens at `2 ledger violation(s)` vs the pinned 1: the tie still fires but the fixture stops being a single-defect witness (a pile of shape errors would let the tie citation hide among unrelated reds). Restore sha256-verified (`d0a03da9f572517eab6cd65fc720bd73e82a872f2e52d96b1a4b90907a5602d1`).
- W6 (c) — `directionFor` hard-routed to the whole-service fallback (`return higherIsBetter;`) in `core/storage.ts` → 3 fail: the per-game leg (the mismatched stamp SERVES — `["ABC 100"]` where `[]` is required), the lower-wins-edges leg (the unstamped record serves `["OLD 3"]` where exclusion is required), and as collateral the existing resolver leg (70 displaces 68 on the lower-wins golf board). A single direction coin for the whole service dies at every tier. Restore verified, blob `0422efbb618ebbae53a7038efc249a51407744d8`.
- W7 (c) — `parsePb`'s tolerant default flipped to lower-wins (`: true` → `: false`) → exactly the two unstamped legs red (the implement M0-default leg + the lower-wins edge leg); the stamped flip leg stays GREEN — precise discrimination: only the tolerant-default route moves. Restore verified, same blob re-checked equal.
- W8 (b) — `diffHashes`' added/changed half neutered (`of after` → `of new Map()`) in `tools/lifecycle-e2e.test.ts` → the planted half reddens (`[]` vs `["core/seed-mirror.ts"]`) while the clean-pair half stays green (the harness discriminates in both directions); every `assertAppendFootprint` leg loses even its own `arcade-ledger.json` entry. Restore sha256-verified (`d528481c513bb2734822f0974ed44c345339560ca594ce75fd0ac1b3b50984b1`).
- W9 (e) — the registration thinness pin flipped POSITIVE (`assert.ok(!reg.includes(gate))` → `reg.includes(gate)` at `ci/ci-config.test.ts:265`) → the thinness leg reddens on the FIRST gate name against the UNmutated (correctly thin) `SKILL.md`: the negative loop runs and is live, it would notice ladder enumeration. Restore verified, blob `5a08055107b11190098ca6263e116111ded46bd9`.
- W10 (e) — the complement: a gate-enumerating "pre-flight" line planted in `.claude/skills/registration/SKILL.md` (`node ci/lint-bans.mjs --root .`) with the pin INTACT → the same leg reddens citing `the registration skill must not name ci/lint-bans.mjs` — the pin catches real ladder-drift, not just a flipped assert. Restore verified, blob `3f382e1b666406c011a3b9966713f4240ef26f74`.
- W11 (b) — the shed undone: `ci/manifest-lint.mjs` re-added to the removed ladder → `game with a broken Manifest is still removable` reddens (a gate now blocks what LEAVES; the Faulted-machine-stays-removable law is load-bearing). Restore verified, blob `ef4106f0…` re-checked equal.

### Stage-2 re-verification (the stalled stage re-spawned against 2558b12, 2026-12-03)
- Debris verdict: ALL five tiers KEPT as recorded — the 191-insertion diff is pure addition and every recorded kept leg is live. Re-spawn clean re-runs: `ci/layout-lint.test.ts` 16/16, `core/storage.test.ts` 23/23, `tools/ledger-append.test.ts` 24/24, `tools/ledger-validate.test.ts` 18/18, `ci/ci-config.test.ts` 12/12, and `tools/lifecycle-e2e.test.ts` 2/2 — the FIRST execution that tier ever received (neither the stalled stage nor the lead's spot-run covered it).
- Witnesses RE-EXECUTED (mutation re-applied on 2558b12, failure re-observed, restore re-verified blob-equal): W1 (3 fail/18 validate + 1 fail/16 the committed-tamper leg; blob `4e15c9ec…` equal), W2 (5 fail/24), W11 (exactly the broken-Manifest leg red, 1 fail/24; blob `ef4106f0…` equal), W4 (the sed hit BOTH call sites of the broken-Manifest fixture — the removable leg's standalone probe AND the schema-invalid leg red together, 2 fail/24: both legs' premise is the broken Manifest, and the standalone probe is what keeps the removable leg non-vacuous; restore byte-equal to the recorded sha256 `93f47454…`), W6 (4 fail — the recorded 3 PLUS the implement stage's direction-flip leg: the hard-route also kills per-game legacy marking, so the mutation discriminates one leg more than recorded; blob `0422efbb…` equal), W7 (exactly the two unstamped legs red, the stamped flip legs green), W10 (planted ladder line reddens the pin citing `the registration skill must not name ci/lint-bans.mjs`; blob `3f382e1b…` equal).
- Witnesses BACKED by re-run, not re-mutated: W3 (the asymmetry leg's `refuses before the gate ladder` grammar + sha256-unchanged asserts run green — that grammar exists ONLY on the precheck route the mutation bypasses); W5 (the refurbish-first leg's `1 ledger violation(s)` count pin runs green, and the unknown-field shape law has its own independent legs); W8 (all five `assertAppendFootprint` legs plus the anti-vacuity leg ran green — diffHashes names every append's real `arcade-ledger.json` offender and names the planted `core/seed-mirror.ts`, both harness directions execute in-tier); W9 (the thinness loop ran green against the unmutated skill AND red under re-executed W10 — both directions of the negative loop live).
- Once tier, re-run on 2558b12 with the kept suite: typecheck 0; depcheck / lint-bans / character-lint / layout-lint all 0; gen-trio + `git diff --exit-code -- generated/` byte-clean; `npm test` (once): 860/860 green (854 at b60812c + the 6 kept QA legs); `npm run build` (once): green incl. sealed-check (2 files scanned, 0 unexcepted outbound); `node tools/ledger-validate.mjs` real repo: GREEN — 1 winner, moon-patrol rev 1.

## Story 3.11 — QA stage

Target: the Story 3.11 deliverable (story code head 275c79c; branch head 3536b48, spawn tree clean). The pass RE-EXECUTES all nine pre-named mutation witnesses against the implement-stage suite, and closes the two lead probes (GAP-A: the AC1 census counted RAW source, so commenting out a real open/seal site kept the count at 7/6 while the product lost the call; GAP-B: planting `Date.now()` in `core/recorder.ts` reddened NOTHING at any tier). Six kept legs, two re-anchored legs; no product code changed by this stage.

### Kept QA legs (executed green)
- `core/recorder.test.ts` census RE-ANCHOR (GAP-A closure): the AC1 open/seal census now counts COMMENT-STRIPPED code through the house `strip()` idiom (`stripComments` from `ci/scan-support.mjs`, string-aware per DW-66 — same consumer as `core/no-ui-dom.test.ts`); the AC3 node:-scan switched to the same single strip site (DW-33). A planted LIVE open site still reddens (count rises) AND a commented-out dead site reddens (count drops) — witnessed below. The `+82` net diff is pure leg work.
- `core/recorder.test.ts` GAP-B leg (AD-3 source law at the recorder file): scans stripped `core/recorder.ts` for `Date.` / `performance.` / `setTimeout` / `setInterval` — scope kept STRICTLY at the one file per the lead brief (the wiring files legitimately own the real clock). Anti-vacuity built in: the leg also asserts the file still names its cure (`lastTick`), so a scan of an emptied file cannot pass.
- `core/recorder.test.ts` GAP-A liveness ×2 (census is not liveness): the REAL `createPatronScheduler` with the injected `RunBoundary` handle — a scripted dwell dispatch at `ATTRACT_DWELL_TICKS` seals the open attract run and opens the autoplay recording on `derivedSeed(seed, 0)` (AD-4 resolved seed at the scheduler tier); the REAL `createSeatService` sit/play/stand sequence produces the play recording on the kernel seed and reopens attract on the registry seed through `seedOf` (AD-4 fallback at the seat tier). Both services receive the recorder through the exact structural handle type their opts declare (`const boundary: RunBoundary = recorder`).
- `core/recorder.test.ts` AC4 fault-hook family at the REAL guard tier: a throwing sim (hook "tick"), `injectFault` (hook "inject"), and the stall predicate with a constant-stateHash sim (`cycleTicks: 4, stallCycles: 2` — stall at guarded tick 8, hook "stall") each seal EXACTLY ONE recording under their own hook (`/^<game>\.(tick|inject|stall)#\d+$/` — the global supervisor counter keeps ids per-hook-verifiable without pinning order), finalized at the last SAMPLED hash, no entry past the seal tick; post-fault churn (more ticks, a second inject, a direct late `onFault`) produces no second seal and no reopens (`faultClosed` holds all three). The stall half had never been exercised through the recorder before.
- `core/recorder.test.ts` device-quota honesty (I/O matrix row): recorder over the REAL `createRecordingRing` with a port whose `setItem` always throws — two full open/capture/seal cycles complete with ZERO faults, `degraded` flag set, zero bytes on the device, the overlay serves the ring's own writes (`bytesByGame` > 0).
- `core/main-boot-qa.test.ts` PII-at-the-device leg: a valid-v4-shape canary id planted at `arcade.visitor`, planted initials through `debug.storage.recordScoreSubmitted` (the exact method the scoreSubmitted ingest delegates to, `storage.ts:478` — honesty note in the leg comment; driving a real play stretch to a scoreSubmitted is not boot-tier), boot, fault-seal, then EVERY `arcade.rec.*` KEY AND VALUE scanned for `[CANARY_ID, CANARY_ID-prefix, CANARY_INITIALS, "visitorId", "initials"]`. Anti-vacuity asserts inside the leg: the PB row must carry the canaries (scan bites a store that provably contains them), and the recording scan set must be non-empty and cross the sealed row.
- Deviations (recorded, not silently taken): (1) the scoreSubmitted honesty note above; (2) the main-glue raw-substring pins left untouched — the lead brief scoped GAP-A at the recorder.test census, and the boot-qa behavioral leg is the named witness for the main.ts site (W9 below reddens it through the census anyway); (3) GAP-B scope not widened to wiring files per brief.

### Gap-matrix witnesses (Rule 19: mutation applied, failure observed, restore byte-identical — `git -c core.autocrlf=input checkout HEAD -- <path>` with `git hash-object` == HEAD blob for every product file touched: `core/patrons/scheduler.ts`, `core/recorder.ts`, `core/storage.ts`, `core/tuning.ts`, `core/main.ts`, `games/moon-patrol/presentation/adapter.js`)
- W1 (AC1, re-verified): fourth LIVE open site planted as a conformance helper in `core/patrons/scheduler.ts` → census RED `core/patrons/scheduler.ts: recorder.open sites — actual: 3, expected: 2` (recorder.test census leg).
- GAP-A witness (AC1, the closure's own mutation): the REAL scheduler seal site commented out inside `launch()` → census RED `core/patrons/scheduler.ts: recorder.seal sites — actual: 1, expected: 2`. Under the implement stage's RAW scan this plant stayed GREEN — the closed hole, re-proven closed. The GAP-A scheduler-liveness leg reddens too (`the dispatch sealed the open attract run`, 0 ≠ 1) — count and liveness both bite.
- W2 (AC2, re-verified): `capture` stamps changes at `tick + 1` → 3 fail/22: the capture stamp-shape leg (`exactly the JSON-changed ticks carry entries`), the scripted counter re-drive, and the SHIPPED moon-patrol play re-drive.
- W3 (AC3, re-verified): (i) one-char edit into hashed shipped source (`core/storage.ts`) + `node tools/gen-registry.mjs` → BUNDLE_REF MOVES `cf930df6f5be…4d29307 → bee515d9062b…e518817e795` (load-bearing, not decorative); restore + regen → `git diff --exit-code -- generated/` byte-clean. (ii) regen-twice idempotency, CRLF-immunity, self-exclusion, test-blindness, and the independent-walker repo cross-check: `tools/gen-registry.test.ts` 22/22 green (all five identity legs named). (iii) `import { execSync } from "node:child_process"` planted in `core/recorder.ts` → AC3 census RED: `core/recorder.ts imports a node: builtin in code (comment-stripped)`.
- W4 (AC4, re-verified): `endRun(gameId, run)` commented out in `onFault` (sampling continues past quarantine) → 4 fail/22: the supervisor-seal leg, the injectFault-breadth leg, the fault-pruning leg, and the new fault-hook-family leg.
- W5 (AC5, re-verified): (a) the `&& !placed(gameId)` placement-protection dropped in the ring seal → `core/storage.test.ts` 2 fail/31: the ring-eviction law leg (placed solo over budget must survive) and the shipped-census protection leg (moon-patrol B0 protected through generated placement data, not an id list). (b) `RECORDING_BYTE_BUDGET_BYTES` halved → `core/tuning.test.ts` RED at the settled-values pin. Recorded judgement (not a bug): the recorder boundary leg's shipped-budget case stays green under a halve alone — its "halving moves the cut EARLIER" half executes at the INJECTED tier (`half < small`), and the tuning literal is pinned by tuning.test plus the re-export equality assert, exactly as the leg's own message declares.
- W6 (AC6, re-verified at BOTH tiers): (a) `deviceId`/`initials` canary fields planted in the recording builder → unit scan RED (canary loop + exact top-level key census) AND the new boot-tier scan RED citing `arcade.rec arcade.rec.moon-patrol: the recording bytes name "initials"`. (b) NEW device-tier half: the leak planted BELOW the recorder — `(recording as …).who = read(VISITOR_KEY)` inside the ring's `seal` → boot PII leg RED citing `the recording bytes name "d3ad0000-1111-4222-8333-444455556666"` while ALL 22 recorder.test legs stay GREEN: the unit scan is blind below the sink; the device scan is the only catcher there. This is the proof the new boot leg is not a duplicate.
- W7 (AC7, re-verified): (a) `localStorage.setItem("arcade.rec.x","1")` planted in `games/moon-patrol/presentation/adapter.js` → `node ci/lint-bans.mjs --game moon-patrol` exit 1 citing `adapter.js:437:3: no-storage`; ledger bytes untouched (`ledger-validate` GREEN after). (b) `void (globalThis …).localStorage` planted in `core/recorder.ts` → the no-ui-dom single-owner scan RED: actual `["core/recorder.ts","core/storage.ts"]` vs expected `["core/storage.ts"]`.
- W8 (AC8, re-verified): (a) the `opts.ring.flush` moved OUT of the cadence gate into per-tick capture → write-law leg RED `writes 201 <= S + ceil(N/cadence) = 11`. (b) `RECORDING_HASH_CADENCE_TICKS` halved → tuning.test RED AND the default-cadence leg RED in exactly its pre-named grammar (samples land at 1800/3600/… instead of 3600/7200).
- W9 (wiring honesty, re-verified): the main.ts boot-attach open loop commented out → boot-qa leg RED at `the boot-attach opened a recorded run for the shipped cabinet` AND the census RED `core/main.ts: recorder.open sites — actual: 0, expected: 1` (stripped counting). The new boot PII leg reddens too (no recorded row reaches the store) — the shipped boot, not just the source text, is what the tier proves.
- GAP-B witness (the closure's own mutation): `void Date.now();` planted in `capture()` → recorder.test 21/22: ONLY the new AD-3 source leg reddens, every behavioral leg (fidelity, fault family, write law, degrade) stays green — the lead's gap reproduced verbatim and closed exactly where it claimed.

### Anti-vacuity verdicts
- Census vacuous-witness class (HIGH in the lead probe): CLOSED — commenting a real site out reddens (GAP-A witness above), planting a live one reddens, and the liveness legs prove the counted sites produce recordings end-to-end (census alone never was liveness).
- GAP-B leg anti-vacuity: the plant reddens it while 21 behavioral legs stay green (the gap was real, the cure is scoped); the cure-assert (`lastTick`) stops an emptied-file pass.
- Boot PII leg: carries its own bite-proof (canary-carrying PB row + non-empty scan set asserted before the scan), and W6b proves it catches a leak every unit tier misses.
- No vacuous witness found among the implement stage's 22+5 existing legs: every one of the nine pre-named mutations reddened at least one PRE-EXISTING leg (W1→census, W2→3, W3→census/identity, W4→4, W5→2+pin, W6→AC6 scan, W7→lint-bans+no-ui-dom, W8→write law+cadence, W9→boot-qa+census).
- Findings (product bugs): NONE. Every AC behaved to spec under mutation; the two gaps were test-layer gaps, now closed.

### Verification run (on the final state, post-QA)
- `npm run typecheck` 0. `node ci/depcheck.mjs` 0; `node ci/lint-bans.mjs` 0; `node tools/ledger-validate.mjs` GREEN (1 winner, 1 live: moon-patrol rev 2); `node tools/gen-registry.mjs && git diff --exit-code -- generated/` byte-clean (identity file byte-identical to HEAD across all witness regens).
- `npm test` (once): 911/911 green (905 baseline + the 6 kept QA legs; 22/22 recorder.test, 22/22 main-boot-qa.test.ts, 31/31 storage.test, 5/5 tuning.test, 22/22 gen-registry.test, 15/15 no-ui-dom).
- Every planted mutation restored byte-identically (checkout-compare pair + hash-object == HEAD blob; the `*.ts` EOL-normalization makes the pair check the load-bearing one on this box, autocrlf=true).

## Story 3.12 — QA stage

Target: the Story 3.12 deliverable (story code head 31e6297; branch head 45ecd6c, spawn tree clean). The pass RE-EXECUTES all nine spec mutation witnesses against the implement-stage suite (all reddened, all restored byte-identically), closes GAP-C (the spec I/O row "L2 whole-room audit | replay legs live | audit green; a scripted replay during audit reads live (never a Dead-Machine defect)" was un-automated — a scripted `replay-live` L2 leg automates it), and adds three falsifiable legs where a story law had no tier-level carrier. No product code changed by this stage.

### Kept QA legs (executed green)
- `tools/l2-audit.mjs` `replay-live` leg (GAP-C closure): scripted LAST on the first page so the injected fault cannot touch any other leg. Runway guard: an OPEN autoplay recording of the placed game must reach 240 cycles. The sanctioned `arcadeDebug.containment.injectFault` trigger (Story 1.7 idiom — the REAL fault chain, hook "inject") must fault-seal exactly one live row (`arcade.rec.<gameId>` census +1; `faultClosed` holds the gameId), the fault law must lift the Cabinet back to attract (scheduler view), and `arcadeDebug.replay.enter` must be accepted. The face is sampled at the SAME seam the dead-machine legs use (`instances.get(gameId).stateHash()`), 3× ~400 ms apart: pairwise-distinct and NEVER the quarantine stub `08f44b07b5901a25` — the Dead-Machine predicate INVERTED per CAP-7. CAP-13: the sealed-row census never moves across the window. Executes green at L2, 24 legs (leg census green).
- `core/replay.test.ts` W2b carrier leg (new): the stripped `core/replay.ts` must name `replayCounterStart(rec.fault?.errorId)` — the room supervisor's replay-local pre-seed has NO behavioural readout at the in-room tier (the room view carries no errorId re-fire; only the headless tier observes it), so without this pin the AC2/Decided-5 pre-seed was a silent-regression shape at this tier (Anti-vacuity, below). Witness below.
- `core/replay.test.ts` CAP-8 ingest kind-gate, service tier (new): the REAL `createStorageService` over a Map-backed port + the bootRig's live replay session; `kindOf` mirrors main.ts (the replay-busy term FIRST). A `scoreSubmitted` ingested mid-busy writes NO `arcade.pb.*` bytes, credits no PB and no Patron row, and leaves ONLY the idle-run debug record; the SAME record after the session ends writes PB bytes — the gate is the replay term, not the scoreSubmitted channel (main-glue's kindOf pin ties the behaviour to main's actual first term). Witness below.
- `core/contract/replayer.test.ts` wrapper-scope scan (new): the COMMENT-STRIPPED `core/contract/wrapper.ts` names no `bootEpoch` (the run-identity TRIPLE and its per-boot nonce stay single-owner recorder/storage; the wrapper keeps the 3-member InstanceMode seam). Self-proving: the same scan asserts the stripped `replayer.ts` DOES name it where it is legal — the scanner is not blind. Witness below.
- Deviations (recorded, not silently taken): (1) spec witness 5 AS WRITTEN (an engine-sensitive fixture sim reddening Node-vs-Chrome list equality) is not executable on this box — Node and Chrome are the same V8 family; the falsifiability carrier is the DW-7 transcendental battery in `tools/replay-browser-qa.test.ts`, witnessed biting BOTH directions (W5 below). (2) The `replay-live` leg is placed LAST in source order (fault isolation; the static-row legs are fault-tolerant and the two second-browser legs own fresh instances), and scripts the fault via the sanctioned containment trigger — the room has no other scripted-fault seam. (3) The CAP-8 witness's neutered-gate plant trips its Patron-run assert first (product: an idle-kind `recordScoreSubmitted` lands in the Patron ring, not the PB) — the gate bites whichever downstream row the neuter credits; the leg asserts all three shapes.

### Gap-matrix witnesses (Rule 19: mutation applied, failure observed, restore byte-identical — `git -c core.autocrlf=input checkout HEAD -- <path>` with `git hash-object` == HEAD blob for every product file touched: `core/replay.ts`, `core/contract/replayer.ts`, `core/contract/wrapper.ts`, `core/main.ts`, `core/storage.ts`, `core/patrons/scheduler.ts`, `core/loop.ts`, `games/moon-patrol/sim/index.js`)
- W1 (AC1 CLI localization): `if (false && res.firstDivergence)` in `tools/replay.mjs` → tools/replay.test 4 fail/12 — the poison leg's tick-name assert (`:87`, names tick 80), the AC3 CLI leg, the SHIFTED-change leg, the AC2 after-marker leg. The exit-1 half stays green — the refusal still fires; the LOCALIZATION is the witness.
- W2 (AC2 pre-seed, headless carrier): counter pre-seed dropped at the contract supervisor (`replayer.ts:252` → `createSupervisor(undefined, 0)`) → exactly 1 fail/11 — the AC2 witness's byte-identical re-fire match at `replayer.test.ts:284` flips false. The same mutation in `replay.ts` reddened NOTHING at the room tier (Anti-vacuity, below) → closed by the new pin: dropping the argument at the `createSupervisor` call in `core/replay.ts` → 1 fail/11, only the new pin reddens (`replay.test.ts:424`).
- W3 (AC3 seed law verbatim): planted re-derivation at the MODE-ENTRY call: (a) `autoplay(rec.seed + 1)` at `replayer.ts:213` → 7 fail/11, divergence localized precisely `{"tick":0,"expected":"e1cf360f61ee71a2","actual":"e1cb320f61ea81ff"}` while the AC3 planted-mismatch leg stays GREEN (precise discrimination); (b) `replay.ts:163` → 1 fail/9, AC5 in-room at `replay.test.ts:269`. Recorded note: planting at the CONSTRUCTOR seed arg (`createGameInstance(createSim, rec.seed + 1)`) stays GREEN — that argument is behaviorally dead for sims whose entry hook re-seeds; the live AD-4 seed law is the mode-entry call (which is what the tier pins).
- W4 (AC4 bundle-seal posture): (a) one comment line appended to `games/moon-patrol/sim/index.js` + regen → BUNDLE_REF MOVES `e98031f4…33c02 → f92c30a68550755e…4beb` ("over 62 input file(s)"), CLI 8 fail/12 (fixture-identity + every stale-refusal leg — rows from another build REFUSE); restore + regen → `generated/` byte-clean. (b) `import "../../games/moon-patrol/sim/index.js"` planted in `core/contract/replayer.ts` → `node ci/depcheck.mjs` exit 1 `core\contract\replayer.ts:33:8: Core imports games/**`.
- W5 (AC5 cross-engine, carrier per deviation (1)): (a) Node-side samples list tampered AFTER Node's own asserts (`samples[0].hash = "deadbeef…"`) → battery leg GREEN, cross-engine leg RED at `replay-browser-qa.test.ts:91` (the DW-7 deepEqual diff); (b) PAGE-side battery output perturbed by 1e-9 → battery leg RED at `:58` (`0.47942553960420303` vs `0.479425538604203`), cross-engine green. The comparison object bites both ways.
- W6 (AC6 wiring honesty): (i) a replay-purpose `recorder.open(...)` planted after main's replay-service block → exactly 1 fail/19 main-glue — the 3.11 stay-pin at `:818` (`2 !== 1`); (ii) the `heldFor` term removed at `scheduler.ts:363` → exactly 1 fail/13 — the 3.12 dwell-gate leg at `scheduler.test.ts:242` (`'autoplay' !== 'attract'`); (iii) the liveHash update removed in `replay.ts drive()` → 4 fail/9 (AC5 in-room, AC2 in-room, AC7 takeover, AC7/CAP-8) — the CAP-7 assert fires at `replay.test.ts:295` ("step 2: the live hash must advance every tick").
- W7 (AC7 exclusion + CAP-8 gate + initiation): (i) ungated kindOf (`if (false && replay.busyFor(gameId))` at `main.ts:945`) → the main-glue kindOf pin RED at `:369` (replay-busy is the FIRST kindOf branch); (ii) a live replay identifier planted in `scheduler.ts` (`const attractReplayHold = 0; void attractReplayHold;`) → the AC7 scan RED at `replay.test.ts:417`; (iii) the ingest kind-gate neutered (`if (false && kind === "idle")` at `storage.ts:470`) → exactly 1 fail/11 — ONLY the new CAP-8 service-tier leg reddens ("a replay-busy ingest credited a Patron-run row").
- W8 (AC8 identity + freshness): (i) the `epochOf` term dropped from the ring upsert (`storage.ts:657–661`) → storage.test exactly 1 fail/33 — the DW-106 witness at `:1059` (the boot-1 epoch row vanishes — the upsert replaced across boots); (ii) the freshness gate neutered (`if (false && rec.bundleRef !== BUNDLE_REF …)`) → 2 fail/21 across tools/replay.test + core/replay.test — BOTH stale-refusal legs (CLI and in-room); (iii) `{ staleOk: true }` at the in-room load (`replay.ts:143`) → exactly 1 fail/9 — the AC8 in-room leg at `replay.test.ts:346`.
- W9 (AC1 census honesty at story scale): (a) a duplicate `opts.recorder?.seal(gameId)` in `replay.ts` → exactly 1 fail/25 — the census RED at `recorder.test.ts:586` `core/replay.ts: recorder.seal sites — 2 !== 1` (lead V1's second-seal-site pin, re-verified); (b) an open site planted in `core/loop.ts` — a file ABSENT from the OPEN/SEAL maps → census RED at `recorder.test.ts:585` `core/loop.ts: recorder.open sites — 1 !== 0` (the `OPEN[rel] ?? 0` form makes a planted site ANYWHERE in core reddens on its own row — spec witness 9 verbatim).
- GAP-C witness (the closure's own mutation): the face swap neutered (`opts.instances.set(gameId, session.guard.instance)` removed at `replay.ts:203`) → rebuild → `l2-audit: replay-live: L2 red — cabinet-B0 reads as a DEAD MACHINE across its replay window: face stateHash 08f44b07b5901a25 -> 08f44b07b5901a25 -> 08f44b07b5901a25`, with "legs executed before the red: 23 of 24" — every other leg green. Restore + rebuild → L2 GREEN, 24 legs. The quarantined incumbent reads as the stub — exactly the Dead-Machine defect the spec row forbids.
- busyGate-term witness: the `|| (volumeToGame.has(volumeId) && replay.busyFor(volumeToGame.get(volumeId)!))` term removed from `playingFor` in `main.ts` → exactly 1 fail/19 main-glue — the busyGate pin at `:281–286` ("3.12: an ACTIVE replay session on the Cabinet's game counts as playing").
- Wrapper-scan witness: `const bootEpoch = ""; void bootEpoch;` appended to `core/contract/wrapper.ts` → 1 fail/12 — ONLY the new scan leg reddens, while its self-pin half (the scan SEES `bootEpoch` in replayer.ts) stays green — the doesNotMatch is a real assertion, not a blind scanner.

### Anti-vacuity verdicts
- Census vacuous-witness class: CLOSED at story scale — a second seal at a declared site reddens its own row (W9a), a planted site in a file absent from the maps reddens on that row (W9b); the 8-open/7-seal totals re-verified; lead V1 re-verified (W9a reproduces its exact grammar).
- Silent-regression class FOUND and closed (MEDIUM, test layer, not product): the in-room supervisor pre-seed had no behavioural carrier — the AC2 mutation reddened the headless witness, but the same-class mutation at `replay.ts:196` reddened NOTHING at the room tier (the room view exposes no errorId re-fire, so no behavioural leg could see it). The new source-pin leg is the carrier; witnessed above. This is the anti-vacuity finding the brief asked for; the vacuous-witness class proper (a pre-existing leg that cannot redden) did not occur: all nine pre-named mutations reddened at least one pre-existing leg.
- W5: spec witness 5 as written is NOT executable here — Node and Chrome are the same V8 family (the battery leg measures that parity bit-for-bit and it is green). The cross-engine equality claim is carried by a falsifiable battery that bites from both sides (W5a/W5b); carrier substitution recorded, not a vacuous witness.
- Stale refusal + `--stale-ok` legs: W8(ii) reddens both refusal legs, and the W3(a) run reddened the `--stale-ok` leg itself — the override path actually drives, so the leg is live.
- Stay-pin discrimination: W6(i) and the busyGate witness each reddened exactly ONE pin while every neighbouring stay-pin held — the pins discriminate rather than blanket-failing.
- CAP-8 kind-gate: the new service-tier leg reddens ONLY under the storage neuter (10/11 replay legs hold under it) and its post-session half proves the gate, not the channel, is what protects the board.
- Findings (product bugs): NONE — every AC behaved to spec under all fifteen-plus mutations. Recorded notes (not bugs): the `createGameInstance(createSim, rec.seed)` seed argument is behaviorally inert for sims whose entry hook re-seeds — the live AD-4 verbatim-seed law rides the mode-entry call (W3's discovery; the pins name the live site); `core/supervisor.ts:68`'s doc comment cites the old template coordinate ":78" (the seed law moved to :88) — left as a nit for CR.

### Verification run (on the final state, post-QA)
- `npm run typecheck` 0; `node ci/depcheck.mjs` 0; `node ci/lint-bans.mjs` 0; `node tools/ledger-validate.mjs` GREEN (1 winner, 1 live: moon-patrol rev 2); `git diff --exit-code -- generated/` byte-clean (BUNDLE_REF `e98031f4b0fc…33c02` byte-unchanged across every witness regen — no product movement).
- `npm test` (once): 954/954 green (951 baseline + the 3 kept QA legs; core/replay.test.ts 11/11, core/contract/replayer.test.ts 12/12, tools/replay.test 12/12).
- `node tools/l2-audit.mjs --root .` (post-GAP-C, post-restore): L2 GREEN — 24 legs incl. `replay-live` (fault-sealed row 1→2, attract lift, face hashes advanced over 800 ms, sealed-row census 2→2 across the window).
- Every planted mutation restored byte-identically (checkout-compare pair + hash-object == HEAD blob; autocrlf box — the pair check is the load-bearing one).

## Story 3.13 — QA stage

Target: the Story 3.13 deliverable (story code head c7213b3; branch head e7774dc at spawn, tree clean; BUNDLE_REF 6309c6fd). Baseline verified first: typecheck 0 and 999/999 green at HEAD (loop-qa browser tier green, 28 s). All nine pre-named mutation witnesses RE-EXECUTED; the lead-flagged closures V1–V6 vacuity-checked with own plants; GAP-C (room-tier E-reachability of the claim-check consumer) found UNCOVERED and closed with a new leg; three test-layer keeps. No product code changed by this stage.

### Kept QA legs (test layer; executed green, suite count stable at 999 — additions ride existing legs)
- `services/report-ingest/server.test.ts` named-constants leg (V6 closure): the cap must be DERIVED IN SOURCE — the comment-stripped `server.mjs` must match `export const MAX_BODY_BYTES = 2 * RECORDING_BYTE_BUDGET_BYTES;` and carry NO bare `1048576` literal. The shipped value pin alone passed a local duplicate constant (V6 suspicion CONFIRMED — test-tier gap, fixed; see verdicts).
- `tools/report-loop-qa.test.ts` browser tier, provenance triple pin (V3-iii): the pulled clean AND fault rows share the live session `bootEpoch` the card offered, and that boot provably ≠ the committed fixture's boot — a store seeded with fixture copies REDs here as well as the note/errorId legs.
- `tools/report-loop-qa.test.ts` browser tier, GAP-C reachability block: the site page is closed through its own law, the l2 wait-claim approach pose (`placementGeometry`-computed, Node-side) is teleported to, `player.state.targetId` resolves the placed Cabinet's volume, then THREE browser-trusted E taps run the E law end-to-end in the live room: E#1 falls through to the untouched 1.4 coin-door law (no sheet yet), E#2 at the faulted Cabinet with the door open MOUNTS the sheet (main's 3.13 composite ran), the offered row is the newest SEALED fault row at that moment, E#3 dismisses through the same verb.
- `tools/report-loop-qa.test.ts` spawnIngest `close()` made IDEMPOTENT (QA harness fix): the second `once("exit")` await on an already-exited child never settled — a witness plant that kills the ingest mid-test hung the finally-block close and MASKED the plant's RED behind the test timeout. Discovered under W9a; fixed; W9a then reddened in 15 s with a named assertion.

### Gap-matrix witnesses (Rule 19: mutation applied, failure observed, restore byte-identical — `git checkout HEAD -- <path>` with `git hash-object` == `git rev-parse HEAD:<path>` for every product file touched: `core/storage.ts`, `core/claim-check.ts`, `core/report.ts`, `core/recorder.ts`, `core/replay.ts`, `core/site-page.ts`, `core/main.ts`, `services/report-ingest/server.mjs`, `package.json`, `games/moon-patrol/sim/index.js`, `games/moon-patrol/presentation/adapter.js`, `generated/game-card-content.ts`; edited TEST files restored by sha256 temp-copy pair)
- W1 (AC1 offer set): (a) sealed filter dropped (`currentRecording` returns every row) → 12 fail/49 across `core/claim-check.test.ts` + `core/storage.test.ts` — the AC1(i) tail-never-offered leg (non-empty-finalStateHash assert) and the 3.12 ring-read leg; (b) attract rows filtered out of `offered()` → exactly AC1(iii) + reopen_if (f) RED; (c) `viewOf` stops deriving nothing-on-file from a null row → exactly AC1(ii) RED; (d) one `// qa` byte appended to `games/moon-patrol/sim/index.js` + regen → BUNDLE_REF MOVES 6309c6fd→83e283d7 → `tools/replay.test` 8 fail: the fixture-identity leg (the EOL-hash carrier) + every stale-refusal CLI leg; restore + regen → `generated/` byte-clean at 6309c6fd.
- W2 (AC2 failure staging): `catch { throw err; }` in `submit` → exactly AC2(ii) RED (the uncaught submit reddens the play-tier legs by design). Boot-gate half: top-level `await submitReport(...)` planted in `core/main.ts` → loop browser leg RED at `window.arcadeDebug (a missing surface means the boot THREW) not reached within 30000 ms` — a network-gated boot kills the play tier FIRST, exactly the pre-named posture.
- W3 (AC3 payload/note): (i) `visitorId` extra key in `buildReportPayload` → 3 RED (AC3 runtime keys-census, payload law, PII posture); (ii) faithful note-mirror in the fixture (note retained + appended in `repaint`) → AC3 runtime substring-scan RED — recorded nuance: a CLICK-TIME mirror is erased by the post-ack repaint and stays green; the mirror must survive repaint to be a faithful plant; (iii) the same hostile text mirrored onto the generated claim-check sheet text → `node ci/character-lint.mjs` exit 1, THREE named violations (not a member of the authored `CLAIM_CHECK_TEXTS` set; attribution marker "Claude"; banned UI marker "HUD"), GREEN after restore.
- W4 (AC4 egress census): build tier — absolute https URL + `method:"GET"` + `navigator.sendBeacon` planted together in `core/report.ts` → `npm run build` EXIT 1, `sealed-check: 2 sealed-bundle violation(s)` naming the outbound `fetch` primitive (recognizer refuses the non-literal URL) AND the `sendBeacon`; GREEN rebuild after restore (`standing-exception:/api/report x1` re-enumerated). Second fetch site planted in `core/claim-check.ts` → census leg RED (sites ≠ ["core/report.ts"]) AND the no-ui-dom claim-check banned-token leg RED. Room-side `baseUrl` at the submit call → base-url source pin single RED (the runtime path stayed literal — the shipped path cannot be redirected). Game-half fetch planted in `games/moon-patrol/presentation/adapter.js` → `node ci/lint-bans.mjs` EXIT 1 `no-fetch`. V2 census comment-strip BOTH directions: (V2a) the real fetch commented out (Response stub in place, code valid) → census leg RED (count 0) + runtime submit-shape RED; (V2b) the fetch POST verbatim planted inside a COMMENT in `core/claim-check.ts` → 22/22 GREEN — comment-stripping live in both directions.
- W5 (AC5 ingest): header + stream cap checks both neutered (`> Number.POSITIVE_INFINITY`) → size law single RED (recorded: a cap ×10 bump stays GREEN — the leg POSTs imported-cap+ε, so the falsifier must decouple enforcement from the exported constant; the named 413 grammar leg proves the cap names its derivation); `rateLimited` returns false → rate law single RED; load law bypassed (`rec = body.recording`) → the SHIPPED-load-law leg RED (the tampered 1e400/fractional/negative family + the named-400 grammar that quotes the shipped law — the 3.12 CR hang class stays a bounded named refusal); out-of-purity import planted (`../../tools/ledger-validate.mjs`) → purity leg RED; fake `express` dependency in `package.json` → the SAME purity leg's deps deepEqual RED (the deps byte rides that leg).
- W6 (AC6 tags/winners): reject-on-stale (422 before any write) → tag law single RED (the stored+200+tag posture is the witness); winners hardcoded `{revision:99, op:"registered"}` → tag law (forged-gameId unknown direction) + accept-path (revision stamp) RED — the unknown-tag/null-revision leg cannot pass vacuously; `readWinners` revision +1 → startup cross-check leg RED (vs `tools/ledger-validate.mjs` winners — one validator never two) + accept-path stamp mismatch RED.
- W7 (AC7 stale posture): staleness check dropped in `watchStaged` → AC7(ii) single RED (stale offers download+submit but never stages watch-here); `staleOk: true` planted as a REAL call option in `core/claim-check.ts` → AC7 scan RED; the scan's `core/contract` exclusion removed → scan RED from the contract tier's own occurrences — at HEAD the scan is GREEN WITH `replayer.ts:64`/`:133–134` present, so the exclusion is deliberate (scope = the tier the card can reach), and the shipped header comment in `core/claim-check.ts` literally names `--stale-ok/staleOk` in PROSE while the green scan strips it (V1, closed both ways). (V4f) liveHash update removed in `replay.ts` → reopen_if (f) CURE RED + 5 replay.test behavioral legs; (V4e) `faultClosed` reopen-guard dropped in `recorder.ts:244` → reopen_if (e) CURE single RED (attract reopen after the faulted-card window is exactly what the leg forbids).
- W8 (AC8 mounted page): the issues-anchor append dropped from `site-page.ts:279` → the 2.5 AC1 mounted-page census leg single RED (the issues-anchor-at-exported-URL pin named in the witness).
- W9 (AC9 loop, both tiers): (a) ingest killed BEFORE submit → loop browser leg RED `actual: { sent: false, status: 502 }` vs the 200 ack (post-harness-fix; before the close()-idempotency fix the same plant surfaced as the test timeout — recorded); kill-before-PULL variant RED too. (b) OFFER-SET LEAK AT THE LOOP TIER — RECORDED FINDING: with (a)'s storage plant active, `tools/report-loop-qa.test.ts` stays GREEN: the loop tier's deepEqual compares the offer against the newest localStorage row, which at the read moments IS the same flushed tail, so the browser tier cannot discriminate sealed-vs-tail; the falsifiable carrier is the CORE tier (W1a: AC1(i)'s non-empty-finalStateHash + the storage ring leg both RED). Carrier substitution recorded — not a vacuity: the pre-named mutation reddens pre-existing legs, just not at the loop tier. (c) V3-i re-verified: CLI spawn output replaced by an in-process stub → leg RED at the "parsed from the SPAWNED process's own stdout" regex (spawn-by-path pin live, dev W9 confirmed). (d) fault seal neutered in `onFault` (fault stamp + endRun removed, `faultClosed.add` KEPT) → RED `the fault-sealed row becomes the offer … not reached within 15000 ms` — nothing to offer, exactly the pre-named posture.
- V3-ii (pull-from-store honesty): store wiped and re-seeded with the committed-fixture copies before the pull → leg RED at `expected: /^moon-patrol\.inject#\d+$/` (the fault copy carries the fixture's `.tick#` marker, not the session's inject marker); doctored variant (copy's marker rewritten to `inject#7`) → the new bootEpoch provenance pin REDS (`a1b2c3d4-0000-…` fixture boot vs `474a23d1-…` session boot) — the same-session/cross-engine chain cannot be satisfied by fixture copies.
- V3-iv (mismatch legs): `throwFactoryAt(fault.tick - rec.openTick + 1)` off-by-one → mismatch leg RED `actual: null, expected: 841` (endTick) — the re-drive must fire AT the recorded tick; the leg cannot pass vacuously (`res.fault?.match` is false only when a factory really fired there).
- GAP-C witness (the new leg's own mutation): the 5-line `claimCheck.interact` consumer removed from main.ts's 3.13 composite re-registration (registrations revert to seat/toggle only) → loop browser leg RED at `E#2 at the FAULTED Cabinet with the door open MOUNTS the sheet — main's 3.13 composite ran in the live room`, with the target probe and E#1 fall-through green ahead of it — the card's E affordance is proven reachable at the placed Cabinet's volume, not just wired.

### Anti-vacuity verdicts
- V1 (staleOk scan): CLOSED both directions — a real code occurrence reddens; a prose comment occurrence and the contract tier's real occurrences stay green at HEAD; removing the contract exclusion reddens → the exclusion is deliberate, not blind.
- V2 (fetch census comment-strip): CLOSED both directions (comment-out → RED count 0; comment-in → GREEN).
- V3 (loop two-tier honesty): CLOSED — shipped CLI by path (stub plant RED), provenance triple (doctored-copy plant RED), mismatch off-by-one (RED). The one substitution: W9b's loop-tier bite does not exist (see W9b finding); core tier carries.
- V4 (AC7 cures): CLOSED — both cures bite (f: hash-advance; e: faultClosed-guarded dark-stays-dark).
- V5 (note-never-rendered): CLOSED — runtime mirror REDs the substring scan (once the mirror survives the repaint); the lint tier REDs membership + attribution + banned-marker legs.
- V6 (cap derivation): VACUITY FOUND AND CLOSED (test layer, not product): the shipped leg pinned only `MAX_BODY_BYTES === 2*1_048_576`; a local duplicate `const QA_LOCAL_CAP = 1048576 * 2` with `MAX_BODY_BYTES = QA_LOCAL_CAP` stayed green under the shipped asserts and reddens ONLY under the new source-derivation pin. `core/tuning.ts` itself byte-untouched throughout.
- Pre-existing legs: none of the nine pre-named mutations found a vacuous witness — every mutation reddened at least one implement-stage leg; the W9b insensitivity is a tier-coverage note, recorded, with the core-tier carrier already live.
- Findings (product bugs): NONE — every AC behaved to spec under all ~30 mutations. Test-layer fixes kept: the ingest-cap derivation pin (V6) and the spawnIngest close()-idempotency (masked-RED hazard).

### Deviations (recorded, not silently taken)
- W4(i)/(ii)/(iii) fired as ONE combined build plant (one `npm run build` exit 1 naming both violating sites; the GET-shape direction is additionally carried by the shipped `ci/sealed-check.test.ts` recognizer-direction legs, green in-suite).
- W5's "planted third-party import" used a repo-RESOLVABLE out-of-set specifier (`tools/…`) instead of unresolvable `express`, keeping the purity leg's RED attributable instead of crashing the file's load; the `express` flavor is the same moduleSpecifiers assert plus the package.json deps byte (both fired).
- The new GAP-C/provenance pins live INSIDE the existing loop-qa browser test (fault isolation, one boot cost); suite count stays 999 by design — kept QA value lands as asserts, not new test() legs.
- The faithful note-mirror plant needs to survive repaint (click-time write alone is erased by the ack repaint) — first plant attempt recorded as non-faithful, re-fired correctly.

### Verification run (on the final state, post-QA)
- `npm run typecheck` 0. `node ci/depcheck.mjs` 0; `node ci/lint-bans.mjs` 0; `node ci/character-lint.mjs` GREEN (1 instruction card + 1 claim-check sheet); `node tools/ledger-validate.mjs` GREEN (moon-patrol rev 2); `node tools/gen-registry.mjs && git diff --exit-code -- generated/` byte-clean (BUNDLE_REF 6309c6fd unchanged across every witness regen).
- `npm test` (once, post-QA): 999/999 green (baseline 999 at spawn; the loop-qa browser tier 22.8 s WITH the new provenance + reachability blocks; ingest suite 11/11 WITH the new derivation pin). `npm run build` re-greened after the W4 build plant (sealed-check dist GREEN).
- Every planted mutation restored byte-identically (hash-object == HEAD blob recorded per product file above; edited test files via sha256 temp-copy pair — autocrlf box, the pair check is load-bearing).
