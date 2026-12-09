// Story 1.2 QA additions: static pins on the browser glue (core/main.ts)
// that no executed test reaches until a browser harness exists —
// (1) the render side READS player tick state only: camera position is
// x/z plus eye height with the bob term, rotation is (pitch, yaw) in the
// YXZ order, and the frame computes no motion from wall-clock (AD-3,
// I/O matrix "Head bob" camera-Y half); (2) pointer-lock denial stays
// silent at the console and lock-loss/blur/visibility all drop the device
// buffer (AC3, UX-DR18); (3) every device listener forwards to the input
// service and the pointerlockchange glue compares the lock element to the
// canvas (AD-7: the glue keeps no device state of its own); (4) Story 1.3's
// room wiring: the authored room is built into the page scene exactly once
// through the real Three adapter with injected OffscreenCanvas painters, and
// the player starts on the authored volumes at ENTRY_SPAWN. Pins the source
// contract; the lead's Chrome+Edge smoke covers in-browser behaviour. Story
// 1.6 moved two 1.5 pins (the seat creation no longer takes the loop; the
// seat system takes forwarded records) and adds the patrons-wiring pins:
// one drain per tick in a cabinets->patrons->seat registered order, and the
// figure re-pose legs in frame() (banned wall-clock still banned). Story
// 1.7 moved the boot body to core/containment.ts (the seat/scheduler
// creation pins drop to block tier to see the faultedFor injection, the
// createPresentation pin travels to the containment-wiring test), widens
// the face gate to containment.faultedFor + drawFaulted, and pins the
// supervisor-wrapped draw legs (the wall-clock ban stands byte-unchanged —
// frame() stamps draw-fault records from the drawTick tick-state variable).
// Story 1.9 moved the boot body inside one bootArcade() function behind a
// boot-gate catch (renderer construction throws -> workbench), so the
// multi-line regexes re-anchor to the two-space indentation bootArcade
// gives its body; the substring pins survive byte-unchanged. 1.9 adds the
// entry-beat wiring pins below and moves two pins (the player-step view
// composition, the arcadeDebug line).
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { stripComments } from "../ci/scan-support.mjs";

const REPO = path.resolve(import.meta.dirname, "..");
const MAIN = readFileSync(path.join(REPO, "core", "main.ts"), "utf8");
const CONTAINMENT = readFileSync(path.join(REPO, "core", "containment.ts"), "utf8");
// 3.11 CR (GAP-A idiom): the recorder census/registration pins count CODE,
// never commented text — a comment that MENTIONS `recorder.open(` reddens a
// raw-text pin (false red), and the scanner-based strip from
// ci/scan-support.mjs is the one cure the DW-66 law names. Byte-substring
// pins below stay on raw MAIN (they pin source bytes verbatim).
const MAIN_CODE = stripComments(MAIN);

function frameBody(src: string): string {
  // 1.9: frame() now lives inside bootArcade(), so its closing brace sits
  // at exactly two spaces — the fixed two-space anchor (not \s*) keeps the
  // body ending at frame()'s own brace, not an inner block's.
  const m = src.match(/function frame\(\): void \{([\s\S]*?)\n {2}\}/);
  assert.ok(m, "core/main.ts has a frame() render function");
  return m[1]!;
}

// 1.7 block tier: the seat/scheduler creations became multi-line (the
// faultedFor injection), so substring pins read the whole creation block —
// the substring must sit INSIDE the named service's block, not just
// somewhere in the file. 1.9: the blocks close at bootArcade's two-space
// indent now (fixed width, same reason as frameBody).
function creationBlock(src: string, decl: string): string {
  const m = src.match(new RegExp(`const ${decl} = create\\w+\\(\\{[\\s\\S]*?\\n {2}\\}\\);`));
  assert.ok(m, `core/main.ts creates "${decl}" in a multi-line creation block`);
  return m[0];
}

test("render reads tick state only: camera position/rotation come from player state incl. the bob term (AC2, AD-3)", () => {
  assert.match(MAIN, /camera\.rotation\.order = "YXZ"/, "yaw-then-pitch order matches the controller convention");
  const body = frameBody(MAIN);
  assert.ok(body.includes("player.state"), "frame reads player state");
  assert.ok(body.includes("camera.position.set(p.x,"), "camera x is the player's tick x");
  assert.ok(
    body.includes("EYE_HEIGHT + math.sin(p.bobPhase) * p.bobAmp"),
    "camera y is eye height plus the distance-driven bob",
  );
  assert.ok(body.includes(", p.z)"), "camera z is the player's tick z");
  assert.ok(body.includes("camera.rotation.set(p.pitch, p.yaw, 0)"), "rotation is pitch/yaw from state");
  assert.equal((body.match(/renderer\.render\(/g) ?? []).length, 1, "exactly one render call per frame");
  for (const banned of ["performance.now", "Date.now", "Math.random", "tickCount"]) {
    assert.ok(!body.includes(banned), `frame() must not read ${banned} (motion derives from tick state, not wall-clock)`);
  }
});

test("pointer-lock denial is silent and lock-loss/blur/visibility drop the device buffer (AC3, UX-DR18)", () => {
  assert.ok(
    MAIN.includes("Promise.resolve(renderer.domElement.requestPointerLock()).catch(() => {})"),
    "a rejected lock request must be swallowed silently (Esc cooldown, gesture policy)",
  );
  assert.ok(
    MAIN.includes('document.addEventListener("visibilitychange", () => input.visibilityChanged());'),
    "hidden-tab transitions clear the device buffer",
  );
  assert.ok(
    MAIN.includes('window.addEventListener("blur", () => input.visibilityChanged());'),
    "window blur clears the buffer too, so no walk/drag sticks",
  );
});

test("device glue is thin and forwards to the input service; the lock check compares the element to the canvas (AC4, AD-7)", () => {
  assert.ok(MAIN.includes('canvas.addEventListener("click", () => input.canvasClick());'), "click only (re)arms lock via the service");
  assert.ok(
    MAIN.includes("input.pointerLockChanged(document.pointerLockElement === canvas)"),
    "pointerlockchange reflects whether THIS canvas holds the lock",
  );
  assert.ok(MAIN.includes("input.mouseMove(e.movementX, e.movementY)"), "mousemove forwards raw movement deltas");
  assert.ok(MAIN.includes("input.mouseDown(e.button)"), "mousedown forwards for the drag-look fallback");
  assert.ok(MAIN.includes("input.mouseUp(e.button)"), "mouseup ends a drag");
  assert.ok(
    MAIN.includes('document.documentElement.addEventListener("mouseleave", () => input.mouseUp(0));'),
    "leaving the document ends a drag (a mouseup outside the window never arrives)",
  );
  assert.ok(MAIN.includes("if (!e.repeat) input.key(e.code, true);"), "keydown keeps one fresh press edge per physical press");
  assert.ok(MAIN.includes("input.key(e.code, false)"), "keyup releases the level");
  assert.ok(!MAIN.includes("addEventListener(\"wheel\""), "no undocumented device channel");
});

test("the authored room reaches the page once: buildRoomScene through the real Three adapter + injected OffscreenCanvas factory, spawn on the authored volumes at ENTRY_SPAWN, clear colour from the token (1.3 AC1/AC2/AC7 wiring)", () => {
  assert.equal((MAIN.match(/buildRoomScene\(/g) ?? []).length, 1, "the room is built exactly once into the page scene");
  assert.ok(MAIN.includes("buildRoomScene(three, scene, makeCanvas);"), "built through the injected seam, not a second inline copy");
  // Every seam method the room consumes must be mapped through to its real
  // THREE constructor with the seam's own parameter order — the source-pin
  // tier's coverage of the adapter legs the scene suite cannot see (the
  // executed tier lands with the Epic-3 browser harness, DW-15).
  for (const fwd of [
    "new THREE.BoxGeometry(w, h, d)",
    "new THREE.MeshStandardMaterial(params",
    "new THREE.Mesh(geometry",
    "new THREE.PointLight(color, intensity, distance)",
    "new THREE.AmbientLight(color, intensity)",
    "new THREE.CanvasTexture(source",
    // Story 2.0 (DW-29 rebuild): the extended seam — profile extrusion, the
    // round primitives, and the local-frame group all map through.
    "new THREE.Shape()",
    "new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })",
    "new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments)",
    "new THREE.SphereGeometry(radius, widthSegments, heightSegments)",
    "new THREE.Group()",
  ]) {
    assert.ok(MAIN.includes(fwd), `Three seam maps through: ${fwd}`);
  }
  // 2.0 (DW-23 substrate + brief section 5): the renderer posture — the
  // curve the scene.test.ts exposure literals were MEASURED against, and
  // the sRGB/anisotropy legs every painted canvas texture gets.
  assert.ok(MAIN.includes("renderer.toneMapping = THREE.ACESFilmicToneMapping;"), "ACES filmic tone mapping is live (the DW-23 law's substrate)");
  assert.ok(MAIN.includes("renderer.toneMappingExposure = 1.0;"), "exposure 1.0 \u2014 the measured curve assumes it");
  assert.ok(MAIN.includes("texture.colorSpace = THREE.SRGBColorSpace;"), "every CanvasTexture is sRGB (the washed-out-colour fix)");
  assert.ok(MAIN.includes("texture.anisotropy = renderer.capabilities.getMaxAnisotropy();"), "every CanvasTexture gets max anisotropy (sharp at grazing angles)");
  assert.ok(MAIN.includes("new OffscreenCanvas(width, height)"), "painters get OffscreenCanvas factories (the page still grows one DOM node)");
  assert.ok(MAIN.includes("createPlayerController(collisionVolumes, ENTRY_SPAWN)"), "the visitor spawns at the authored door spawn on the authored volume list");
  assert.ok(MAIN.includes("renderer.setClearColor(ROOM_BLACK, 1)"), "clear colour comes from tokens.ts, never a retyped hex");
});

test("1.4 cabinet wiring: the phase advances as a kernel system, coin doors toggle ONLY through the player-routed E handler, the frame poses doors and repaints screens from state (never wall-clock), the texture-update leg maps through, and arcadeDebug carries the runtime (1.4 AC3/AC4/AC5)", () => {
  // 2.4 pin move (moved-pin precedent, 1.9/2.1/2.3): the calm-cabinets
  // tempo wrap sits AT this call site, so the body is no longer a one-
  // liner — the phase-law call itself survives byte-unchanged inside.
  assert.ok(MAIN.includes('loop.addSystem("cabinets", () => {'), "attract phase mutates inside the tick only (AD-15)");
  assert.ok(MAIN.includes("stepCabinetPhase(cabinets, 1)"), "the phase-law call survives byte-unchanged (the 2.4 calm wrap wraps the call site, it never touches the law body)");
  assert.ok(MAIN.includes("cabinetsTick % tempoEveryN(settings.rows()) === 0"), "the calm tempo wrap is TICK-counted (AD-3) and advances every tick when calm is off (tempoEveryN = 1 = today's law)");
  assert.ok(MAIN.includes("for (const p of cabinetPlacements)"), "interactables register per placement record, never hand-typed ids");
  assert.ok(
    MAIN.includes("player.registerInteractable(p.volumeId, (id) => toggleCoinDoor(cabinets, id));"),
    "the E handler flips coin-door state, routed inside player.step (inside the tick)",
  );
  assert.ok(MAIN.includes("(texture as THREE.Texture).needsUpdate = true"), "the Three seam's markTextureUpdated maps to the real needsUpdate flag");
  const body = frameBody(MAIN);
  assert.ok(body.includes("coinDoorPose(d.id, coinDoorOpen(cabinets, d.id))"), "door pose each frame comes from the pose law reading state — the frame never decides open/closed");
  assert.ok(body.includes("d.mesh.position.set(pose.panel.x, pose.panel.y, pose.panel.z)"), "the frame APPLIES the pose to the door mesh (the law alone would leave the door frozen)");
  assert.ok(body.includes("d.mesh.rotation.set(0, pose.panel.yaw, 0)"), "and the door's swing");
  assert.ok(body.includes("d.slot.position.set(pose.slot.x, pose.slot.y, pose.slot.z)"), "the coin slot rides the same pose");
  assert.ok(body.includes("d.slot.rotation.set(0, pose.slot.yaw, 0)"), "and its rotation");
  assert.ok(body.includes("screenPaintStep(cabinets)"), "the repaint cadence is tick-derived state, not wall-clock");
  assert.ok(body.includes("paintStep !== lastScreenPaintStep"), "screens repaint only when the paint step changed");
  assert.ok(body.includes("lastScreenPaintStep = paintStep;"), "the gate records the step it just painted (else every frame would repaint)");
  assert.ok(body.includes("repaintScreen("), "the gate's body actually repaints (a gate with no paint call leaves every screen frozen)");
  assert.ok(body.includes("s.canvas,"), "the repaint rewrites the handle's own canvas (repaint-into-the-same-canvas leg)");
  // 1.8 pin move: the fallback repaint no longer consumes the raw placement
  // zones — it consumes the COMPOSED records (authored zones spread + the
  // table's rows). The placement record itself is never edited (read-only
  // room data).
  assert.ok(
    body.includes("{ ...placement.screenZones, score: storage.rowsFor(placement.gameId) }"),
    "the composed zones spread the authored record and replace ONLY the score leg with the table's rows (mutation: paint the raw zones and the score zone stays empty forever — red here)",
  );
  assert.match(body, /repaintScreen\(\s*s\.canvas,\s*zones,/, "the repaint consumes the composed zone records");
  // 2.0 cap split (AD-28): the NEXT leg at the SHIPPED page must ride the
  // 0.18 m SCREEN_NEXT_CAP_M floor, never the 0.09 m marquee cap. The
  // containment/storage/scheduler/cabinets-qa mirrors call surfaces.ts with
  // their own constants, so only these pins observe main.ts's own argument
  // pairing (the executed tier still waits for the 3.2 harness, DW-44).
  assert.match(
    body,
    /repaintScreen\(\s*s\.canvas,[\s\S]*?SCREEN_ATTRACT_CAP_M,\s*SCREEN_NEXT_CAP_M,/,
    "the shipped repaint pairs the attract cap with the AD-28 NEXT cap, in order (mutation: swap these two args — red here)",
  );
  assert.match(
    body,
    /compositeScreen\(\s*s\.canvas,[\s\S]*?SCREEN_NEXT_CAP_M,/,
    "the shipped composite feeds the busy-screen face the AD-28 NEXT cap (the NEXT row paints at 0.18 m on the live page)",
  );
  assert.ok(body.includes("paintStep,"), "the repaint receives the tick-derived paint step (liveness source)");
  assert.ok(body.includes("three.markTextureUpdated(s.texture)"), "a repaint marks the SAME texture dirty (no second canvas)");
  // 1.9 moved pin: the arcadeDebug line gains the entry sequence (phase +
  // timeToPlayableMs + failNow) beside the rest — console-only, zero UI.
  // 2.1 moved it again: the line gains the Core Audio Manager. 2.3 moved it
  // once more: the line gains the atmosphere leg (per-cabinet haze/pulse/
  // glow rows the frame writes — plain data for the smoke walk).
  // 2.4 moved it again: the line gains the settings service (device rows +
  // stored/degraded flags) and the guarded instances map (the boot tier's
  // stateHash-identity pin reads the LIVE instances — settings never
  // fork a seeded run). 3.7 moved it once more (re-anchor, moved-pin
  // precedent): the row list is unchanged through sitePage and the block
  // gains the renderer posture leg (DW-44) — which pushed the assignment
  // multi-line; the pin now rides the exact LF block, full list, exact
  // order, nothing re-typed.
  assert.ok(
    MAIN.includes(
      "window.arcadeDebug = {\n    player,\n    loop,\n    cabinets,\n    seat,\n    scheduler,\n    presenter,\n    containment,\n    storage,\n    recorder,\n    replay,\n    claimCheck,\n    entry,\n    audio,\n    atmosphere: atmosphereLegs,\n    settings,\n    instances,\n    sitePage: sitePage!,\n    renderer: {",
    ),
    "the console smoke can read the cabinet runtime, the seat cycle (1.5), the Patron scheduler + figure presenter (1.6), the containment handle with injectFault (1.7 — the smoke drives a REAL fault chain), the storage/identity service (1.8 — the smoke reads visitorId + rowsFor), the entry sequence (1.9 — phase, the timeToPlayableMs measurement, and failNow to drive the workbench swap through the real law), the atmosphere leg (2.3 — per-cabinet distanceM / hazeFactor / pulseApplied / glowIntensity), the settings service (2.4 — the effective device rows, device-layer only), the live game instances (2.4 — the identity pin's read side), the site-page controller (2.5 — state() open/closed/failed), the renderer posture row (3.7/DW-44 — tone curve name, exposure, colour space, anisotropy cap, read live), the run recorder (3.11/AD-26 — the open-run census and fault-closed list, state() read-back only; the sealed bytes live in the device store), and the claim-check fixture (3.13/FR-18/AD-25 — the offer-set view/state read-backs and the fixture's actions for the loop QA; the POST itself fires only through core/report.ts, never from the console row) — console-only, zero UI (AD-24)",
  );
  for (const banned of ["performance.now", "Date.now", "Math.random", "tickCount"]) {
    assert.ok(!body.includes(banned), `the 1.4 frame legs must not read ${banned} either (liveness derives from tick state)`);
  }
});

test("1.5 seat wiring (1.6/1.7-moved pins): the seat service owns the game-cabinet E-law, the seated view law, the raw-code slot mapping in-tick, and the event sink to the presentation half (AC4/AC5 wiring)", () => {
  const seatBlock = creationBlock(MAIN, "seat");
  assert.ok(seatBlock.includes("createSeatService({"), "the seat is created over the kernel's own player/cabinets (1.6 pin move: the loop leg left with the drain)");
  assert.ok(seatBlock.includes("busy: busyGate,"), "the seat sees the scheduler only through the injected busy gate (1.6)");
  assert.ok(
    seatBlock.includes("faultedFor: (gameId) => containment.faultedFor(gameId),"),
    "1.7: the containment predicate reaches the seat as a deferred closure — the faulted E-law and same-tick release run in the SHIPPED entry, not only in the unit rigs",
  );
  assert.ok(MAIN.includes("seat.track({"), "game-wired placements track with instance, kernel input object, controls, and the authored legend keys");
  assert.ok(MAIN.includes("seatTrackVolumeIds.has(p.volumeId)"), "the seat E-routing gate IS the track gate (an entry without controls or legend keys keeps the plain 1.4 law, never an untracked-seat fault)");
  assert.ok(MAIN.includes("player.registerInteractable(p.volumeId, (id) => seat.handleInteract(id));"), "a tracked game cabinet routes E through the seat (the plain 1.4 toggle stays for the rest)");
  // 1.9 moved pin: the entry gate composes OUTSIDE the seat law — the
  // player system consumes the seat's view through the entry's input gate
  // (seated -> zeroed axes/aim, E kept; pre-control -> everything quiet).
  // 2.4 moved it again: the third argument is the preset's EFFECTIVE bob
  // scalar (at the shipped default rows the 1.2 bob law is byte-identical).
  assert.ok(MAIN.includes("player.step(1, entry.playerView(seat.playerView(input.takeView())), bobAmplitude(settings.rows()));"), "the player system consumes the seat's view under the entry gate (1.9 composition law; the seat's own law byte-unchanged) plus the comfort preset's effective bob amplitude (2.4)");
  assert.ok(MAIN.includes('loop.addSystem("seat", () => seat.step(input.takeCodeView(), patronsRecords));'), "the seat maps raw codes onto declared slots inside the tick, AFTER the patrons dispatch, on the records the patrons system drained (1.6 pin move: the seat no longer drains — AD-23)");
  assert.ok(MAIN.includes("seat.setEventSink((rec) => presentations.get(rec.gameId)?.onEvent?.(rec.event));"), "the seat's drained records ride to the presentation half (sole M0 consumer)");
  assert.match(
    MAIN,
    /attachGameEntries\(\s*gameRegistry,\s*loop,\s*supervisor,\s*makeCanvas,\s*\)/,
    "1.7 pin move: the instances + presentations now come from the containment seam — exactly ONE boot call site, every factory under the guard (DW-2)",
  );
  assert.ok(!MAIN.includes("createGameInstance("), "1.7: main.ts builds no instance directly — a second unguarded boot call is exactly the AC3 crash this pin catches");
  const body = frameBody(MAIN);
  assert.ok(body.includes("pres.drawFrame(instance.snapshot());"), "the game half paints from the instance snapshot every frame");
  assert.ok(body.includes("compositeScreen("), "the Core composites the game canvas under the Core-painted NEXT row");
  assert.match(body, /compositeScreen\(\s*s\.canvas,\s*faceZones,/, "1.8 pin moved by 2.6: the COMPOSITE path keeps the raw authored zones SPREAD (never the Core table — the vendored presentation's session HI-SCORE is not the table, AD-16) and hands the composite the announce-gated compose — the gate stays data-shaped, no signature change");
  assert.ok(body.includes("(containment.faultedFor(placement.gameId) || drawFaulted.has(placement.gameId));"), "1.7: a quarantined sim half takes the fallback painter (the face gate widens past 'has a presentation'; 3.6 review: the fault reading is ONE variable — faceFaulted — also gating the fallback's queued flag)");
  assert.ok(body.includes("if (faceComposites) continue;"), "a compositing face still skips the paint-step fallback (the 1.5 gate law survives under the wider gate)");
});

test("1.5 render-chain re-arm: frame() arms requestAnimationFrame BEFORE its draw legs (a throwing game draw must not strand the chain; AD-15 posture, DW-2/DW-6 fault family)", () => {
  assert.equal((MAIN.match(/requestAnimationFrame\(frame\)/g) ?? []).length, 2, "exactly two rAF(frame) sites: the bootstrap kick and the in-frame re-arm");
  const body = frameBody(MAIN);
  const rearm = body.indexOf("requestAnimationFrame(frame);");
  assert.ok(rearm >= 0, "the frame body re-arms its own chain");
  assert.ok(rearm < body.indexOf("pres.drawFrame(instance.snapshot());"), "the re-arm precedes the game half's drawFrame (game adapter code may throw)");
  assert.ok(rearm < body.indexOf("compositeScreen("), "and the Core composite");
  assert.ok(rearm < body.indexOf("renderer.render("), "and the room render");
});

test("1.6 patrons wiring: one drain per tick in a patrons system registered BETWEEN cabinets and seat, the seat<->scheduler mutual reference deferred through injected closures, run states tracked off the placement busy flag, and the figure re-posed from kernel state only (AD-23/AD-3 wiring)", () => {
  // Seat and scheduler see only their injected slices of each other; the
  // mutual reference resolves at CALL time (deferred closures), never by
  // mutating a finished object.
  assert.ok(MAIN.includes("const presenter = createFigurePresenter();"), "the kernel owns the reaction library + figure state");
  assert.ok(MAIN.includes("busyFor: (volumeId) => scheduler.busyFor(volumeId),"), "the seat's busy leg defers to the scheduler");
  // 2.6 (DW-67) deferral RE-ANCHORED by Story 3.12: the scheduler term
  // stays, plus the replay-busy term (AC7 — an active replay session reads
  // as "playing", mid-replay E claims the wait). The deferral shape is what
  // the pin owns; the mutation that breaks it (a non-deferred lock) still
  // reds the scheduler-term assert.
  assert.ok(
    MAIN.includes("playingFor: (volumeId) =>")
      && MAIN.includes("scheduler.playingFor(volumeId)")
      && MAIN.includes("replay.busyFor(volumeToGame.get(volumeId)!)"),
    "2.6 (DW-67): the sit-vs-wait branch defers to the scheduler's live occupancy — busy is a texture, never a lock; 3.12: an ACTIVE replay session on the Cabinet's game counts as playing (sit blocked mid-replay, the claim is honoured at the break)",
  );
  assert.ok(MAIN.includes("claimWait: (volumeId) => scheduler.claimWait(volumeId),"), "and the sticky wait claim defers too (2.6 moved pin: the toggleWait deferral retired with the toggle)");
  const schedBlock = creationBlock(MAIN, "scheduler");
  assert.ok(schedBlock.includes("createPatronScheduler({"), "the scheduler gets the seat through the SeatHandover interface (one direction, scheduler -> seat)");
  assert.ok(
    schedBlock.includes("faultedFor: (gameId) => containment.faultedFor(gameId),"),
    "1.7: the same containment predicate reaches the scheduler (dwell re-arm + break relaunch gated in the SHIPPED entry)",
  );

  // Busy is room data: run states are tracked per busy placement record —
  // no hand-typed id list anywhere in the glue.
  assert.ok(MAIN.includes("if (p.busy !== true || p.gameId == null) continue;"), "the track gate reads the placement's busy flag (AD-12 provisional carrier)");
  assert.ok(MAIN.includes("impulses: entry.impulses ?? {},"), "the mapping reaches the scheduler only through the generated registry (AD-1)");

  // Exactly ONE consumer of the event queue per tick — the patrons system
  // — with the seat on forwarded records (the "no second drain" Never).
  assert.equal((MAIN.match(/drainEvents\(/g) ?? []).length, 1, "the entry drains the event queue exactly once per tick");
  assert.ok(MAIN.includes('loop.addSystem("patrons", () => {'), "the patrons system is a registered kernel system (supervisor-wrapped, AD-15)");
  assert.ok(MAIN.includes("patronsRecords = loop.drainEvents();"), "it drains once per tick");
  assert.ok(MAIN.includes("presenter.step(loop.tickCount);"), "it advances the figure reaction in-tick (AD-3)");
  assert.ok(MAIN.includes("scheduler.dispatch(patronsRecords, loop.tickCount);"), "it runs the impulse stage + break arbitration in-tick");
  // Order INSIDE the patrons body: dispatch must run on THIS tick's drained
  // records (a reorder keeps every substring above and still feeds the
  // scheduler the previous tick's records — AC2's same-tick reaction law and
  // break-tick arbitration would ship broken through the shipped entry).
  const pm = MAIN.match(/loop\.addSystem\("patrons", \(\) => \{([\s\S]*?)\n {2}\}\);/);
  assert.ok(pm, "the patrons system is one registered block");
  const pBody = pm![1];
  const drainAt = pBody.indexOf("patronsRecords = loop.drainEvents();");
  const stepAt = pBody.indexOf("presenter.step(loop.tickCount);");
  const dispatchAt = pBody.indexOf("scheduler.dispatch(patronsRecords, loop.tickCount);");
  assert.ok(
    drainAt >= 0 && stepAt > drainAt && dispatchAt > stepAt,
    "inside the patrons body the order is drain -> figure step -> dispatch on this tick's records (AD-23 same-tick phase order in the shipped entry)",
  );
  // 1.7 (DW-3 drain half): the drain is the body's FIRST statement — a
  // dispatch that throws must never cost this tick's queue (the queue is
  // already handed to the consumers before anything can fault).
  assert.ok(
    pBody.trimStart().startsWith("patronsRecords = loop.drainEvents();"),
    "the drain leads the patrons body (mutation: moving it below the dispatch silently loses records on a throwing tick — AC6's drain regression)",
  );
  // 1.7 draw-stamp leg: frame() stamps its draw-fault records from this
  // tick-state variable, which is why the frame's "tickCount" ban above
  // stays byte-unchanged (AD-3 — sim time comes from the tick, not a clock).
  assert.ok(pBody.includes("drawTick = loop.tickCount;"), "the patrons body stamps the draw-record tick (the frame reads drawTick, never the loop's clock)");
  assert.ok(
    drainAt >= 0 && drainAt < pBody.indexOf("drawTick = loop.tickCount;") && pBody.indexOf("drawTick = loop.tickCount;") < stepAt,
    "1.7: the stamp rides right behind the drain, ahead of the legs a fault can cost — a throwing presenter/dispatch never leaves it a tick stale (mutation: moving the stamp below the dispatch reds this pin)",
  );
  // 1.8 (AC2/AD-23/AD-4): the storage ingest leg rides the SAME drained
  // records (no second drainEvents — the count pin above stands), runs
  // after the tick stamp (its ctx.tick reads drawTick) and BEFORE
  // presenter.step + scheduler.dispatch: during a Patron run the scheduler
  // occupancy and lastSeed are the LIVE run (AD-4 currency). Mutation: move
  // the ingest leg below the dispatch and every pin below reds (the score
  // would credit the NEXT run's derived seed).
  const ingestAt = pBody.indexOf("storage.ingest(patronsRecords,");
  assert.ok(ingestAt >= 0, "the patrons body carries the storage ingest leg on the drained records (the single-drainer law: ingest consumes patronsRecords, never a fresh drain)");
  assert.ok(
    pBody.indexOf("drawTick = loop.tickCount;") < ingestAt && ingestAt < stepAt,
    "the ingest leg runs after the tick stamp and ahead of the presenter/dispatch legs (same-tick phase order in the shipped entry)",
  );
  assert.ok(pBody.includes("tick: drawTick,"), "the ingest ctx stamps sim time from the tick-state variable (AD-3: no wall clock in a storage path)");
  assert.ok(pBody.includes("?.lastSeed ?? 0"), "the seedOf leg reads the scheduler's RESOLVED run seed (AD-4 currency for Patron pseudonyms)");
  // Classification order (occupancy-first): the kindOf closure asks the
  // scheduler state() view BEFORE the seat state() view. Mutation: ask the
  // chair first and a Patron-run score classifies visitor-side — the
  // executed storage suite's precedence test and this pin both red.
  const kindBlock = pBody.match(/kindOf: \(gameId\) => \{([\s\S]*?)\n\s*\},/);
  assert.ok(kindBlock, "kindOf is a closure over the scheduler + seat plain-data state() views (neither interface widens — the 1.7 pins stay byte-unchanged)");
  const kindBody = kindBlock![1];
  assert.ok(
    kindBody.indexOf('occ === "patron-autoplay"') >= 0 && kindBody.indexOf("seat.state()") > kindBody.indexOf("scheduler.state()"),
    "occupancy is consulted before the chair (occupancy-before-seat classification)",
  );
  // Story 3.12 (AC7/CAP-8): the run-kind gate for a replay-driven Cabinet.
  // Mutation witness (7a): DELETE the line from core/main.ts and this pin
  // REDS — with the term gone the ingest classifier would read the
  // Cabinet's occupancy through a replay window (a replayed scoreSubmitted
  // reaching ingest classifies patron/visitor-side and credits the PB
  // bytes; the service tier never surfaces those events at all — the
  // core/replay.test.ts CAP-8 leg is the structural half).
  assert.ok(
    kindBody.includes('if (replay.busyFor(gameId)) return "idle";')
      && kindBody.indexOf('if (replay.busyFor(gameId)) return "idle";') < kindBody.indexOf("const occ"),
    "the replay-busy term is the FIRST kindOf branch (3.12 Code Map: the ingest leg gates on run kind before occupancy)",
  );
  assert.ok(frameBody(MAIN).includes("tick: drawTick,"), "the draw legs' fault records stamp the tick-stamped variable");
  // AD-23's fixed phase order realized as registration order: cabinets,
  // then patrons, then seat (seat's controls apply to the NEXT tick).
  const cabinetsAt = MAIN.indexOf('loop.addSystem("cabinets"');
  const patronsAt = MAIN.indexOf('loop.addSystem("patrons"');
  const seatAt = MAIN.indexOf('loop.addSystem("seat"');
  assert.ok(cabinetsAt >= 0 && patronsAt > cabinetsAt && seatAt > patronsAt, "registration order IS cabinets -> patrons -> seat");

  // The figure: three boxes at the Wall Warm token, built once per BUSY
  // placement at the seat's play pose, invisible at boot — and the frame
  // RE-POSES from kernel state (the coin-door idiom; render never decides).
  assert.ok(MAIN.includes("if (p.busy !== true) continue;"), "figures are built per busy placement record, never per hand-typed id");
  assert.ok(MAIN.includes("const pose = presenter.figurePose(p.volumeId);"), "the figure stands at the seat's authored play pose (reused law)");
  assert.ok(MAIN.includes("three.standardMaterial({ color: WALL_WARM })"), "hard-cornered box stack in the Wall Warm token (inference-authored look)");
  assert.ok(MAIN.includes("partMesh.visible = false;"), "no Patron stands at boot attract");
  const body = frameBody(MAIN);
  // Story 3.17 re-anchor: the frame re-poses the figure PAIR. The seat
  // figure rides figureActive() (1.6's occupancy read — meaning UNCHANGED)
  // and the waiting figure rides figureWaiting() (the DW-68 predicate) OR
  // live handoff carriers. The pose math itself moved into poseFigure()
  // (boot tier, outside frame()); the frame passes visibility reads and
  // tick-tier offset snapshots, never loop.tickCount (the 1.4 frame ban).
  assert.ok(body.includes("poseFigure(pair.seat, scheduler.figureActive(pair.volumeId), pair.seatOffset)"), "the frame READS whether the Patron drives — the seat figure appears/disappears with occupancy");
  assert.ok(body.includes("poseFigure(pair.wait, scheduler.figureWaiting(pair.volumeId) || pair.carrierLive, pair.waitOffset)"), "the waiting figure stands on the DW-68 predicate — a queued Patron member or live carriers, never a guess");
  assert.ok(MAIN.includes("f.legs.visible = visible;") && MAIN.includes("f.torso.visible = visible;") && MAIN.includes("f.head.visible = visible;"), "all three parts follow the visibility read (poseFigure — one pose law serves BOTH figures of the pair)");
  assert.ok(MAIN.includes("pair.seatOffset = carriers != null ? carriers.seatClaim : presenter.figureOffset(pair.volumeId);"), "the seat pose delta is a pure read of presenter tick state (no wall-clock; recomputed in the patrons SYSTEM, read by render)");
  assert.ok(MAIN.includes("pair.waitOffset = carriers != null ? carriers.liftOff : presenter.waitSway(loop.tickCount);"), "the wait stance sways off TICK state (the never-wall-clock law extended to the 3.17 figure)");
  assert.ok(MAIN.includes("f.torso.position.set(f.base.x + leanX, FIGURE_PARTS.torso.centerY + off.torsoY, f.base.z + leanZ)"), "the torso re-poses from the reaction offset + the lean along the placement facing");
  assert.ok(MAIN.includes("f.head.position.set(f.base.x + leanX, FIGURE_PARTS.head.centerY + off.headY, f.base.z + leanZ)"), "and the head rides the torso");
});

// Story 1.7: the containment seam in the shipped entry. The boot body
// MOVED to core/containment.ts (one guarded call site remains), the frame
// decides every face through the widened gate, and each draw leg is
// supervisor-wrapped with a persistent per-face flip. The executed tiers
// cover the laws themselves (containment/seat/scheduler suites); these
// pins prove the SHIPPED entry routes through them.
test("1.7 containment wiring: the boot body lives behind attachGameEntries with every factory under hook \"boot\", the loop is handed the GUARDED instance, the face gate reads faultedFor + drawFaulted, draw legs are supervisor-wrapped with a forever-flip on fault, and main.ts keeps no unguarded factory call", () => {
  assert.ok(
    MAIN.includes('import { attachGameEntries, type Containment } from "./containment.ts";'),
    "the containment seam is a core module (AD-1: core owns it; the seam imports no games)",
  );
  assert.ok(!MAIN.includes("createGameInstance("), "main.ts creates no sim directly (mutation: a direct unguarded boot here is the AC3 crash — one throwing factory kills the page)");
  assert.ok(!MAIN.includes("createPresentation("), "nor a presentation directly — the moved boot body must not leave a second unguarded copy behind");

  // The seam itself (source tier): factories under the boot guard, the
  // guarded instance reaching the loop, and the 1.5 canvas-factory law at
  // its new home.
  assert.ok(CONTAINMENT.includes('hook: "boot",'), "every factory runs under the supervisor's boot hook (DW-2: a throwing factory is one fault record, not a dead page)");
  assert.ok(CONTAINMENT.includes("createGameInstance(entry.createSim, entry.seed ?? 0)"), "the sim half is built THROUGH the wrapper inside the guard (the AD-8 contract seeding law intact)");
  assert.ok(CONTAINMENT.includes("entry.createPresentation!({ makeCanvas })"), "the kernel hands the presentation its canvas through the injected factory (the 1.5 pin travels with the moved body)");
  assert.ok(CONTAINMENT.includes("loop.addInstance(entry.id, guard.instance, tickInput);"), "the loop is handed the GUARDED instance — the quarantine is on the shipped surface, not a test-only decorator");

  // AC3's consequence half: a boot-faulted entry leaves the instances/
  // instanceInputs maps without that entry, and the track gates' null
  // checks are the shipped bridge from that state to the plain 1.4 law
  // (fallback face, coin-door E) for its Cabinet.
  assert.ok(
    MAIN.includes("instance == null || tickInput == null"),
    "the seat-track gate drops a boot-faulted entry (no instance/TickInput) — never a track on missing parts (mutation: dropping the instance null-check reds this pin)",
  );
  assert.ok(
    MAIN.includes("entry == null || instance == null || entry.seed == null"),
    "the scheduler-track gate degrades the same way — a boot-faulted game gets no Patron run state (AC3, matrix row 1)",
  );

  // The frame's face gate and draw legs.
  const body = frameBody(MAIN);
  assert.ok(body.includes("const faceFaulted ="), "the frame reads a face's fault status through ONE variable — containment OR draw (3.6 review: the same reading gates the fallback's queued flag)");
  assert.ok(body.includes("const faceComposites ="), "the frame decides the face path through ONE gate variable");
  assert.ok(body.includes("presentations.has(placement.gameId) && !faceFaulted;"), "a face with no live presentation OR a faulted one falls back (boot-half fault, never-wired cabinet, quarantined sim, dead draw leg)");
  assert.ok(body.includes("containment.faultedFor(placement.gameId) || drawFaulted.has(placement.gameId)"), "a face whose draw leg faulted once falls back FOREVER (bounded logging — the Never against silent per-frame retry, DW-3)");
  assert.ok(body.includes("if (faceComposites) continue;"), "and the fallback body runs for exactly the gated faces");
  assert.ok(MAIN.includes("const drawFaulted = new Set<string>();"), "the draw-fault flip is persistent state, not a frame-local");
  assert.ok(body.includes('containment.faultedFor(placement.gameId) || drawFaulted.has(placement.gameId)) continue;'), "the draw loop skips faulted faces BEFORE invoking (one fault per face, forever — not one per frame)");
  assert.ok(body.includes("supervisor.invoke({"), "each draw+composite leg goes through the supervisor (AD-15), not a bare try/catch");
  assert.ok(body.includes('hook: "draw",'), "draw faults are attributed under hook \"draw\" with the gameId (AD-26 shape: <gameId>.draw#N)");
  assert.ok(body.includes("if (!draw.ok) drawFaulted.add(placement.gameId);"), "a draw fault flips ONLY that face — neighbours and the sim half keep performing (halves fault independently)");
});

// Story 1.8: the storage/identity service in the shipped entry. The executed
// laws live in core/storage.test.ts (identity, table, pseudonyms, content
// law, degradation); these pins prove the SHIPPED entry wires the service:
// eager identity at boot, browser-edge defaults at creation, the ingest leg
// on the patrons drain (order pins in the 1.6 test above), the composed
// zones on the fallback face (moved pin in the 1.4 test), and the debug
// handle exposure (console-only read-back, AC4's smoke half).
test("1.8 storage wiring (AD-16): the service is a core import created with browser-edge defaults, the identity is generated EAGERLY at boot before loop.start, and the debug type carries the service", () => {
  assert.ok(
    MAIN.includes('import { browserStoragePort, createStorageService, type StorageService } from "./storage.ts";'),
    "storage is a core module consumed by the glue (AD-1 import direction: core -> core, games import nothing); 2.4 widens the import with browserStoragePort — STILL the only route to the device store, the glue names no localStorage itself (moved-pin precedent)",
  );
  // Story 3.8 moved-pin (sanctioned widening, CAP-11 direction wiring):
  // 1.8's zero-argument pin becomes "the ONLY argument is the direction
  // resolver" — the browser-edge law it enforced still binds: no storage
  // port, no uuidFn override reaches the constructor.
  const storageCall = /const storage = createStorageService\(([\s\S]*?)\);/.exec(MAIN);
  assert.ok(storageCall, "the service is created in the glue exactly once (mutation: build a SECOND storage service and two pbCaches drift apart — red here)");
  const storageArgs = storageCall[1];
  assert.ok(storageArgs.includes("higherIsBetterFor:"), "the shipped glue feeds the per-game PB direction resolver — the direction comes from the sealed registry entry, the same bytes the sim ships with (CAP-11 wiring: zero fetches, the entry is the single source)");
  assert.ok(storageArgs.includes("scoreHigherIsBetter"), "the resolver reads scoreHigherIsBetter off the registry entry (mutation: resolve the direction from a fetch or a per-game callback authored into games/ — this pin and depcheck both redden)");
  assert.ok(!storageArgs.includes("storage:") && !storageArgs.includes("uuidFn:"), "the service keeps its browser-edge defaults (the localStorage port + DW-30's guarded mintUuidV4 — native crypto.randomUUID when the context offers it, a shape-legal v4 otherwise — the glue reaches no device API directly)");
  // Same comment-stripped scan posture as the no-ui-dom single-owner scan:
  // the ban binds CODE, so a comment may document the law without tripping it.
  // DW-107 fold: the module-level MAIN_CODE (ci/scan-support.mjs
  // stripComments) replaces this site's old LOCAL naive-strip shadow — a
  // `//` inside a string literal is trivia only where the scanner says so
  // (the DW-66 class: the naive strip let `"a//b"; localStorage.setItem(`
  // hide the banned token from this very leg). The self-scan leg at the end
  // of this file bans the naive strips from ever coming back.
  assert.ok(!MAIN_CODE.includes("localStorage"), "main.ts itself never names the device store in code — single-owner law: core/storage.ts is the only core file that does (the no-ui-dom scan enforces the rest)");
  const bootAt = MAIN.indexOf("storage.visitorId();");
  const startAt = MAIN.indexOf("loop.start();");
  assert.ok(bootAt >= 0 && startAt >= 0 && bootAt < startAt, "the identity is generated EAGERLY at boot (\"first visit generates\"): the id exists before the loop runs — 1.9's boot beat rides this wiring");
  assert.ok(MAIN.includes("storage: StorageService;"), "the arcadeDebug type carries the storage service (the console smoke reads the table — zero UI, AD-24)");
});

// Story 1.9: the street-door beat in the shipped entry. The boot gate
// (renderer construction throws -> workbench, never a half-loaded room),
// the supervisor-wrapped entry system registered BEFORE player, the camera
// branch, the front-door re-pose + light-ramp legs, the render-success
// stamp, and the one-shot workbench swap. The executed beat laws live in
// core/entry.test.ts / core/room/door.test.ts / core/workbench.test.ts;
// these pins prove the SHIPPED entry routes through them (DW-12 tier).
test("1.9 entry-beat wiring (2.5-moved pins): the whole boot runs inside ONE wrapped bootSite() under a catch that hands the failure to the site page, the entry system registers BEFORE player and gates its view from outside the seat law, the camera branches on entry.phase, the front-door assembly re-poses and the street lights ramp from entry state every frame, markFrameRendered rides ONLY a successful render, the workbench swap is one-shot with removeCanvas first, and arcadeDebug carries the entry (AC1-AC4 wiring)", () => {
  // Boot gate (1.9 AC4, handoff target moved by 2.5 AC3): one catch over
  // the whole boot. The page handoff keeps the append receipt (bootCanvas
  // — null until the append runs) so even a boot fault AFTER the canvas
  // is in leaves the body with one canvas, and the catch's own handoff
  // cannot die uncaught. 2.5 moved pins, recorded not deleted: the catch
  // body swapped mountWorkbench({...}) for the page controller's
  // showFailure()/removeCanvas, and the single try now wraps bootSite().
  assert.ok(MAIN.includes("try {\n  bootSite();\n} catch (err) {"), "2.5 moved pin (1.9 -> 2.5): the whole boot body runs under ONE catch at the device edge — now wrapping bootSite(), the page-mount + probe gate in front of bootArcade()");
  assert.ok(MAIN.includes("bootCanvas = renderer.domElement;"), "the append is receipted at boot scope (mutation: drop the catch's sitePage.removeCanvas(bootCanvas) call and a post-append boot fault strands the canvas in the body — the fail-after-append boot leg executes the law; the AC4 every-path law)");
  assert.ok(MAIN.includes("sitePage.showFailure();"), "2.5 moved pin: the catch hands the failure to the PAGE (the Epic-1 panel content lives on the site page pre-boot — AC3)");
  assert.ok(MAIN.includes("if (bootCanvas != null) sitePage.removeCanvas(bootCanvas);"), "and the appended canvas leaves through the page's own single body removal (the AC4 every-path law survives the handoff move)");
  assert.ok(!MAIN.includes('mountWorkbench({ reason: "unsupported"'), "2.5 moved pin recorded: the pre-boot catch no longer mounts the painted workbench (the count pin below proves 2 -> 1)");
  assert.ok(MAIN.includes("} catch (mountErr) {"), "the boot catch guards its own handoff (a broken document must not swallow the original boot error)");
  assert.ok(MAIN.includes("function bootArcade(): void {"), "the boot body is exactly one wrapped function (mutation: leave boot code OUTSIDE the try and the half-boot ships)");
  assert.equal((MAIN.match(/mountWorkbench\(\{/g) ?? []).length, 1, "2.5 moved pin (2 -> 1): the pre-boot failure now rides the site page — the ONE remaining mount site is the one-shot mid-run frame swap (the entry.ts stall law stays byte-identical); nowhere else in the glue");
  // Entry system: registered BEFORE player (the gate composes the view the
  // player consumes on the same tick); supervisor-wrapped like every system
  // (the wrap law is core/loop.test.ts; the call site is pinned here).
  const entryAt = MAIN.indexOf('loop.addSystem("entry"');
  const playerAt = MAIN.indexOf('loop.addSystem("player"');
  assert.ok(entryAt >= 0 && playerAt > entryAt, "the entry system registers BEFORE \"player\" (mutation: register it after and the beat's gate misses a tick of input — this order pin reds)");
  assert.ok(MAIN.includes('loop.addSystem("entry", () => entry.step());'), "the beat steps inside the tick (AD-3/AD-15: supervisor-wrapped, tick-counted)");
  const entryBlock = creationBlock(MAIN, "entry");
  assert.ok(entryBlock.includes("createEntrySequence({"), "the sequence is created at boot");
  assert.ok(entryBlock.includes("spawn: ENTRY_SPAWN,") && entryBlock.includes("eyeHeight: EYE_HEIGHT,"), "the dolly ends on the authored spawn pose at the authored eye height (the no-pop takeover, AC1)");
  assert.ok(entryBlock.includes("now: () => performance.now(),"), "wall-clock enters the sequence ONLY as the injected source (AD-3: init check + control stamp, both labelled inside entry.ts)");
  // The frame legs.
  const body = frameBody(MAIN);
  assert.ok(body.includes('if (entry.phase() !== "control")'), "the camera belongs to the entry until control hands over");
  assert.ok(body.includes("camera.position.set(ep.x, ep.y, ep.z)"), "beat frames pose the camera from entry.pose() — street view, then the tick-derived dolly");
  assert.ok(body.includes("camera.position.set(p.x, EYE_HEIGHT + math.sin(p.bobPhase) * p.bobAmp, p.z)"), "the existing player-read lines survive byte-unchanged in the else branch");
  assert.ok(body.includes("frontDoorOpenPose(front.openFraction)"), "the front-door assembly re-poses from entry state every frame (the coin-door idiom: render READS the beat)");
  assert.ok(body.includes("fd.panel.rotation.set(0, fdPose.panel.yaw, 0)"), "the panel's swing is APPLIED (a law nobody applies leaves the door frozen)");
  assert.ok(body.includes("fd.handle.rotation.set(0, fdPose.handle.yaw + frontDoorHandleYaw(front.handleFraction), 0)"), "the handle's twist composes ON TOP of the swing yaw (its own beat leg)");
  assert.ok(body.includes("frontDoorRamp(front.bleedFraction)"), "the street lights ramp off the entry's bleedFraction");
  assert.ok(body.includes("fd.bleedLight.intensity = ramp.bleed.intensity;") && body.includes("fd.glassLight.distance = ramp.glass.distance;"), "the ramp values are APPLIED to both lights every frame");
  assert.ok(
    body.includes("fd.panel.position.set(fdPose.panel.x, fdPose.panel.y, fdPose.panel.z)") &&
      body.includes("fd.glass.position.set(fdPose.glass.x, fdPose.glass.y, fdPose.glass.z)") &&
      body.includes("fd.glass.rotation.set(0, fdPose.glass.yaw, 0)") &&
      body.includes("fd.handle.position.set(fdPose.handle.x, fdPose.handle.y, fdPose.handle.z)") &&
      body.includes("fd.bleedLight.distance = ramp.bleed.distance;") &&
      body.includes("fd.glassLight.intensity = ramp.glass.intensity;"),
    "every frame-leg ASSIGNMENT is pinned, not just a subset: drop the glass position and the glazing welds to the closed pose while the panel swings; drop a light pair and the ramp half-runs (cr-1: six of the ten assignments were droppable with the whole suite green; mutation: delete any one assignment and this pin reds)",
  );
  // One-shot workbench swap with the remove-first law at the call site.
  assert.ok(MAIN.includes("let workbenchMounted = false;"), "the swap guard is persistent boot state (1.7's drawFaulted posture: never a silent per-frame try)");
  assert.ok(body.includes('if (front.phase === "workbench" && !workbenchMounted)'), "the swap is gated on the phase AND the one-shot flag");
  // Story 3.14 re-anchor (DW-35): the ONE mountWorkbench call site moved
  // into the bootArcade-local helper mountTerminalWorkbench — the entry
  // stall swap AND the render-fault latch (render throw / contextlost)
  // both ride it, each behind the same one-shot guard. The canvas handoff
  // is pinned over MAIN now (frameBody no longer contains the mount).
  assert.ok(MAIN.includes("removeCanvas: canvas,"), "the live 3D canvas is handed to the mount (workbench.ts removes it FIRST — the <=1-canvas law); mutation: drop it and workbench.test's order pin reds");
  assert.ok(body.includes("mountTerminalWorkbench(\"asset-timeout\")"), "the frame's entry-stall swap calls the single mount helper (3.14 helper re-anchor; mutation: inline a second mountWorkbench and the one-site pin below reds)");
  assert.ok(body.includes("if (workbenchMounted) return;"), "the terminal phase stops the frame legs — the room's draw legs never run into the detached canvas (mutation: remove the guard and the workbench page runs the whole room pipeline every frame for nothing)");
  // The ready-gate evidence rides only a SUCCESSFUL render.
  const renderAt = body.indexOf("renderer.render(scene, camera);");
  const stampAt = body.indexOf("entry.markFrameRendered();");
  assert.ok(renderAt >= 0 && stampAt > renderAt, "the frame stamp rides AFTER the render call returned (a throwing render never counts — while ZERO frames have rendered the stall law drives the workbench, AC4; a wedge AFTER the first rendered frame is outside this story's matrix — deferred, review pass 1)");
  // Debug surface gains the entry (console-only trigger for the swap).
  assert.ok(MAIN.includes("entry: EntrySequence;"), "the arcadeDebug type carries the entry sequence");
});

// Story 2.1 (AC: one manager, one graph): the boot wiring pins — exactly
// one AudioContext construction site in the boot body, the audio system
// registered after patrons/seat (the mix reads this tick's settled
// occupancy), the three wired gestures each carry a resume attempt, and
// arcadeDebug gains the manager. The existing input pin substrings
// (canvasClick, mouseDown, key(e.code, true)) stay byte-unchanged above.
test("2.1 audio wiring: one AudioContext construction, audio after seat, gesture-driven resume, arcadeDebug carries the manager", () => {
  const constructions = MAIN.match(/new AudioContext\(/g) ?? [];
  assert.equal(constructions.length, 1, "exactly one AudioContext construction site in main.ts \u2014 the repo's one graph (AD-7)");
  assert.ok(MAIN.includes("graph: buildAudioGraph(),"), "the manager gets its graph from ONE guarded site (the seam idiom, like the Three injection)");
  assert.ok(MAIN.includes("return createWebAudioGraph(new AudioContext());"), "the sole construction is injected into the manager's browser adapter");
  // The boot gate (AC4) turns a THROWING boot into the workbench — so an
  // insecure origin (no AudioContext global on plain http) or a throwing
  // constructor must take the silent graph INSIDE bootArcade, never reach
  // that gate: audio absence is silent, never a lost room (AD-15).
  assert.ok(
    MAIN.includes('if (typeof AudioContext === "undefined") return createSilentGraph();') &&
      MAIN.includes("} catch {\n      return createSilentGraph();\n    }"),
    "no AudioContext global AND a construction throw both fall to the silent graph (mutation: delete either leg and the room dies on a blocked-audio environment \u2014 red here)",
  );

  // AD-15/AD-23: audio joins the system order AFTER patrons/seat, so every
  // tick mixes against this tick's settled occupancy.
  const patronsAt = MAIN.indexOf('loop.addSystem("patrons"');
  const seatAt = MAIN.indexOf('loop.addSystem("seat"');
  const audioAt = MAIN.indexOf('loop.addSystem("audio"');
  assert.ok(patronsAt > 0 && seatAt > patronsAt && audioAt > seatAt, "registration order: ... patrons -> seat -> audio");
  const audioBlock = MAIN.match(/loop\.addSystem\("audio", \(\) => \{([\s\S]*?)\n {2}\}\);/);
  assert.ok(audioBlock, "the manager body is one supervisor-wrapped system BLOCK (2.6 moved pin: the 2.1 one-liner grew the cue-drain leg inside the same slot)");
  assert.ok(audioBlock[1].includes("for (const cue of scheduler.drainWaitCues()) audio.waitCue(cue.volumeId);"), "2.6 (DW-67): the wait-claim cues cross from the scheduler to the ONE Manager in the audio system slot (AD-6 plain-data records, AD-7 one graph) — no other consumer exists");
  assert.ok(audioBlock[1].includes("audio.tick();"), "the mix law still runs inside the same registered block");
  assert.ok(audioBlock[1].indexOf("drainWaitCues()") < audioBlock[1].indexOf("audio.tick();"), "the drain leg PRECEDES the mix tick — the claim's envelope rides this tick's settled queue (AD-23 phase order at the shipped entry)");

  // Autoplay law at the device edge: click, mousedown and keydown each
  // attempt one resume (rejected attempts are swallowed in the manager and
  // retried by the next gesture — no timer in main.ts for it).
  assert.ok(MAIN.includes('canvas.addEventListener("click", () => audio.requestResume());'), "click attempts resume");
  assert.ok(MAIN.includes('window.addEventListener("mousedown", () => audio.requestResume());'), "mousedown attempts resume");
  assert.ok(MAIN.includes('window.addEventListener("keydown", () => audio.requestResume());'), "keydown attempts resume");
  assert.ok(!/\bset(Timeout|Interval)\s*\(/.test(MAIN), "resume is gesture-driven: no setTimeout/setInterval CALL anywhere in the glue (the pin bans the call form, not any pair of words around 'audio')");

  // Debug surface carries the manager (mix numbers are plain data; the
  // by-ear claim is browser-tier, never made from here).
  assert.ok(MAIN.includes("audio: AudioManager;"), "the arcadeDebug type carries the audio manager");
});

// Story 2.3 (AC1-AC4 wiring): the glow-ramp pins. The executed gradient
// lives in core/room/atmosphere.test.ts (laws) and the fake-rig pin in
// core/room/scene.test.ts (handles observable in the recorded graph);
// these pins prove the SHIPPED entry routes the frame's light tier through
// the laws and the handles (DW-12 tier), and that the wiring stays
// asymmetric by construction: no audio surface anywhere in the glow ramp.
test("2.3 atmosphere wiring: the spill tier builds exactly once from the volume + placement records at scene assembly, frame() applies nominal x pulse x haze onto the cabinet light handles AND every bleed node AND the debug legs, the glow block sits between the figure re-pose and the draw legs, arcadeDebug carries the additive atmosphere leg, and the wiring touches no audio/occlusion surface (AC1-AC4 wiring)", () => {
  assert.ok(MAIN.includes('} from "./room/atmosphere.ts";'), "the tier is imported at the device edge");
  assert.equal((MAIN.match(/buildSpillNodes\(/g) ?? []).length, 1, "exactly ONE spill-tier build site — boot scope, the buildRoomScene idiom (a per-frame build would rebuild the graph 60x/s)");
  assert.ok(MAIN.includes("buildSpillNodes(three, scene, collisionVolumes, cabinetPlacements);"), "the build rides the REAL volume list + authored placements through the injected seam (the same three/scene the room build got — one geometry source, AC2)");
  assert.ok(MAIN.includes("handles.cabinetLights"), "the glow ramp's source is the RoomHandles.cabinetLights pair — the SAME two lights 2.0 built, no new face lights");
  assert.ok(MAIN.includes("center: placementGeometry(placementByVolumeId(pair.volumeId).slotId).center,"), "the haze rig measures from the placement's AUTHORED body centre — mutation: center to {x:0,z:0} reddens HERE while the law suites stay green (the shipped gradient would flatten to distance-from-origin, AC1)");
  assert.ok(MAIN.includes("rigsByVolumeId.set(pair.volumeId, rig);"), "the rig map keys by the handle's volumeId — the pairing the bleed loop rides (mutation: delete -> red here)");
  assert.ok(MAIN.includes("rig.bleed.push(node);"), "every built bleed node lands on its source cabinet's rig — an ungrouped node ships dark forever, the inert-tier bug this story exists to fix (mutation: delete -> red here)");
  const body = frameBody(MAIN);
  assert.ok(body.includes("glowPulse(cabinets.phase)"), "the pulse rides the cabinet phase counter (kernel tick state, AD-3/AD-15)");
  assert.ok(body.includes("hazeFactor(distanceM)"), "the haze rides this frame's camera distance (the pose the camera branch above just wrote from tick state)");
  assert.ok(body.includes("camera.position.x - rig.center.x") && body.includes("camera.position.z - rig.center.z"), "distance is camera pose minus the authored body centre — no new per-frame pose state (AC1)");
  assert.ok(body.includes("const distanceM = Math.sqrt(dx * dx + dz * dz);"), "the metric is pinned: XZ Euclidean (mutation: Manhattan sums red this while every law/rig suite stays green — the shipped haze would silently reshape)");
  assert.ok(body.includes("const glow = CABINET_LIGHT_INTENSITY * pulseApplied * haze;"), "nominal x pulse x haze — the authored nominal is multiplied, never retyped (the haze tier acts on point lights only)");
  assert.ok(body.includes("const spillGlow = SPILL_INTENSITY * pulseApplied * haze;"), "each bleed node rides the same law on its SOURCE cabinet's nominal — the gradient carries into the blind spots (AC3)");
  // Pin EVERY assignment — a droppable line is an unwired law.
  assert.ok(
    body.includes("rig.pair.halo.intensity = glow;") &&
      body.includes("rig.pair.spill.intensity = glow;") &&
      body.includes("for (const node of rig.bleed) node.light.intensity = spillGlow;") &&
      body.includes("rig.leg.distanceM = distanceM;") &&
      body.includes("rig.leg.hazeFactor = haze;") &&
      body.includes("rig.leg.pulseApplied = pulseApplied;") &&
      body.includes("rig.leg.glowIntensity = glow;"),
    "every glow-ramp ASSIGNMENT is pinned: drop a handle line and one of the two 2.0-built lights stays dark-built forever (the inert-tier bug this story exists to fix); drop the bleed line and the spill tier ships as dark nodes; drop a leg line and the smoke walk loses its gradient readout (mutation: delete any one — red here)",
  );
  // Story 3.17 re-anchor: the figure re-pose loop walks the PAIR list now.
  const figuresAt = body.indexOf("for (const pair of figurePairs)");
  const glowAt = body.indexOf("const pulseApplied = glowPulse(");
  const paintAt = body.indexOf("const paintStep = screenPaintStep(cabinets);");
  const renderAt = body.indexOf("renderer.render(scene, camera);");
  assert.ok(
    figuresAt >= 0 && glowAt > figuresAt && glowAt < paintAt && paintAt < renderAt,
    "the glow ramp is the frame's light leg: after the figure re-pose, before the draw legs and the render (the frontDoorRamp posture — render READS kernel state, never paces it)",
  );
  assert.ok(MAIN.includes("atmosphere: AtmosphereDebug[];"), "the arcadeDebug TYPE carries the additive atmosphere leg (console-only, zero UI, AD-24)");
  // AC4 at the wiring level: the 2.3 wiring imports nothing from
  // core/audio/ (the sole audio import is 2.1's manager), and the glow
  // ramp in frame() names no audio/occlusion surface (comments stripped —
  // the law is about mechanism, not prose).
  const audioImports = MAIN.match(/from "\.\/audio\/[^"]+"/g) ?? [];
  assert.equal(audioImports.length, 1, 'main.ts imports exactly ONE core/audio module (2.1\'s "./audio/manager.ts") — the atmosphere wiring adds none');
  // DW-107 fold: the scanner-confirmed strip (ci/scan-support.mjs) replaces
  // this site's old naive two-pass .replace strip — same ban, never
  // cutting inside a string literal.
  const noComments = stripComments(body);
  for (const banned of ["occlusion", "segHitsRect", "audio", "Panner", "emissive"]) {
    assert.ok(!noComments.includes(banned), `the glow ramp in frame() carries no ${banned} surface — AC2 asymmetry by design, and AC6's other half: the frame's light leg writes point-light intensity only, emissive faces are NEVER ramped (the DW-23 exposure budget and screen-stays-brightest law ride build-tier only)`);
  }
});

// Story 2.4 (Code Map: "wiring pins for the new boot block"): the settings
// tier's boot posture — eager service, getters as the live seam into every
// consumer, the crossing-detector system, and the panel/vignette built
// OVER THERE (core/settings-ui.ts + the no-ui-dom leg counts its DOM; this
// file grows no markup, and the DOM-growth pins above stay byte-unchanged).
test("2.4 settings/exit boot block: eager service before consumers, scalars ride live getters, the crossing system reads only tick state, and the panel/vignette/hash legs land with no markup grown here", () => {
  assert.ok(MAIN.includes("const settings = createSettingsService({"), "the settings service is created eagerly (the storage.visitorId pattern — the seed lands before the door opens)");
  assert.ok(MAIN.includes("storage: browserStoragePort(),"), "the device store is reached ONLY through storage.ts's browser-port factory (the single-owner scan binds this)");
  assert.ok(MAIN.includes('prefersReducedMotion: () => matchMedia("(prefers-reduced-motion: reduce)").matches'), "the first-visit seed port is the LOCAL reduced-motion read (AD-18: the sealed bundle stays sealed)");
  assert.ok(
    MAIN.indexOf("const settings = createSettingsService({") < MAIN.indexOf("const camera = new THREE.PerspectiveCamera("),
    "settings boots BEFORE its first consumer — FOV feeds camera construction (mutation: build the camera at 60 and a stored 90 is ignored forever)",
  );
  assert.ok(MAIN.includes("new THREE.PerspectiveCamera(fov(settings.rows())"), "the camera opens at the stored FOV (defaults = 60 = the 1.x construction, byte-identical)");
  assert.ok(MAIN.includes("bindingTable: () => bindingTable(settings.rows()),"), "the remap table rides the input service as a live getter (no service rebuild — AD-7)");
  assert.ok(MAIN.includes("lookSource: () => settings.rows().lookSource,"), "the look-source gate rides live too");
  // 3.13 re-anchor (additive term): the claim-check sheet joins the settings
  // page in owning the keyboard while it is up (the note input needs real
  // keys, UX-DR23) — the exit-view term survives byte-unchanged inside.
  assert.ok(MAIN.includes("lookEnabled: () => !exitViewOpen && !claimCheckMounted(),"), "the settings page AND the claim-check sheet own the keyboard while up: the LOOK channel is gated (arrows navigate the page, stray drags turn nothing) while MOVEMENT stays live — the walk-back law, AC7, extended to the sheet (mutation: drop either term -> the boot tier's gate leg is red)");
  assert.ok(MAIN.includes("aimMultiplier: () => aimMultiplier(settings.rows()),"), "the sensitivity multiplier rides live too (50 -> 1.0 = the 1.2 law byte-unchanged)");
  assert.ok(MAIN.includes("focusStrength: () => focusStrength(settings.rows()),"), "the focus-mix strength rides the audio manager as a live getter into mix.ts");
  assert.ok(MAIN.includes("audio.setMasterGain(masterGain(settings.rows()));"), "the master gain boots at the row's gain (100 -> 1.0 = the 2.1 graph unchanged at defaults)");
  assert.ok(MAIN.includes("camera.fov = fov(rows);"), "a slider commit lands on the LIVE camera (matrix Slider-commit row — projection update right behind it)");
  assert.ok(MAIN.includes('loop.addSystem("exit", () => {'), "the crossing detector is a kernel system: pure tick pose state, no wall clock, no DOM pointer events");
  assert.ok(MAIN.includes("p.z >= streetEdgeZ && Math.abs(p.x) <= doorFront.max.x"), "the open condition derives from the AUTHORED volume records, never retyped literals");
  assert.ok(MAIN.includes("p.z <= doorFront.min.z"), "the door's inner face is the close side — the volume gap IS the dead-band (no per-tick flapping)");
  assert.ok(
    MAIN.includes('if (entry.phase() !== "control") return;'),
    "the detector is CONTROL-phase law: defensive guard over the entry window (matrix #settings-at-load row; the boot tier falsifies the never-auto-close LAW through the openedByCrossing arm — the entry dolly is view-side, so this line alone is text-tier-pinned)",
  );
  assert.ok(MAIN.includes("document.exitPointerLock();"), "opening the exit view releases the pointer lock SILENTLY (no prompt, no message — UX-DR18 posture)");
  assert.ok(MAIN.includes("player.teleport({ ...ENTRY_SPAWN, pitch: 0 });"), "Back to the arcade re-enters at the authored spawn, same document — no navigation, no reload (and no claim restored: the absence laws already ran)");
  assert.ok(MAIN.includes("mountSettingsPanel({"), "the panel is BUILT by core/settings-ui.ts (the injected-doc module); main.ts itself grows no markup");
  assert.ok(MAIN.includes("vignetteOverlay = mountVignetteOverlay(document);"), "the vignette overlay is created ONCE at boot, by settings-ui (off at rest, display-only toggle)");
  assert.ok(MAIN.includes('if (location.hash === "#settings") openExitView();'), "the deep link boots straight into the exit view over the street/entry context (matrix #settings row; 2.5's skip-link hook)");
  // 3.13 additive re-anchor: the claim-check E-composite adds the FIFTH site
  // (mount/dismiss of the sheet rides the same buffer-drop idiom — no held
  // key walks through the staging); the four existing sites stay byte-green.
  assert.ok(
    (MAIN.match(/input\.visibilityChanged\(\)/g) ?? []).length === 5,
    "exactly five call sites: the two 1.2 listener sites (visibilitychange, blur) stay, plus panel open + close (the buffer-drop idiom — no held key walks through the panel) plus the 3.13 claim-check sheet mount/dismiss in the E composite (the same idiom, the note input needs a clean buffer)",
  );
  assert.ok(MAIN.includes("settings: SettingsService;") && MAIN.includes("instances: Map<string, GameInstance>;"), "the arcadeDebug TYPE carries the additive 2.4 legs (the boot tier's stateHash-identity read side)");
});

// Story 2.5 (Code Map: "NEW text pins for the site-page boot block" —
// model: the 2.4 settings/exit boot block above): the page mounts BEFORE
// the renderer exists, the probe gate runs before bootArcade(), the boot
// catch hands failure to the page, the canvas label lands at renderer
// construction, and the skip link reaches the real openExitView seam. The
// executed half — body order, the recorded label pair, dismissal, and the
// probe-fail fourth boot — is core/main-boot-qa.test.ts's 2.5 tier.
test("2.5 site-page boot block: page mounted before the renderer, probe gate before bootArcade, catch hands the failure to the page, canvas label at construction, skip link wired to openExitView", () => {
  assert.ok(MAIN.includes("sitePage = mountSitePage(document, {"), "the site page is mounted by core/site-page.ts (the injected-doc module; main.ts still grows no markup — the no-ui-dom leg counts the page's DOM over there)");
  assert.ok(MAIN.includes("import {\n  CANVAS_LABEL,\n  mountSitePage,\n  probe3d,\n  type SitePage,\n} from \"./site-page.ts\";"), "the page module is imported by name (site-page is core-internal, AD-1 — depcheck reads the direction)");
  const mountAt = MAIN.indexOf("sitePage = mountSitePage(document, {");
  const probeAt = MAIN.indexOf("if (!probe3d(document)) {");
  const bootCallAt = MAIN.indexOf("  bootArcade();\n}");
  const rendererAt = MAIN.indexOf("new THREE.WebGLRenderer(");
  const labelAt = MAIN.indexOf('renderer.domElement.setAttribute("role", "img");');
  const appendAt = MAIN.indexOf("document.body.appendChild(renderer.domElement)");
  assert.ok(mountAt >= 0 && probeAt > mountAt && probeAt < bootCallAt, "the mount precedes the probe gate, and the gate precedes the bootArcade() call — detection-before-canvas in source order (mutation: reorder and the probe-fail boot boots a room, reddening this and the fourth-boot leg)");
  assert.ok(probeAt < rendererAt && bootCallAt < rendererAt, "the renderer is constructed only INSIDE bootArcade, behind the gate — the probe answers before any canvas exists (AC3)");
  assert.ok(MAIN.includes("    sitePage.showFailure();\n    return;\n  }"), "probe fail: the failure block lands on the page and bootArcade NEVER runs — the entry never half-loads (mutation: drop the return and the boot continues into a renderer throw -> the fourth-boot boot tier reddens)");
  assert.ok(MAIN.includes("if (sitePage != null) {"), "the catch guards the handoff (a mountSitePage throw leaves no page to show failure on — one logged line, never an uncaught second throw)");
  assert.ok(labelAt > rendererAt && labelAt < appendAt, "the canvas label pair lands right after renderer CONSTRUCTION, before the canvas is appended (AC2/UX-DR22)");
  assert.ok(MAIN.includes('renderer.domElement.setAttribute("aria-label", CANVAS_LABEL);'), "aria-label rides the single exported constant (the boot shim's attribute recorder asserts the recorded pair at the boot tier)");
  assert.ok(
    MAIN.includes("onEnter: () => {\n      sitePage?.close();") && MAIN.includes("bootCanvas?.focus();\n    },"),
    "the entry control dismisses through the controller's idempotent close() AND lands focus on the canvas (DW-65, Story 3.7: the first keystroke reaches the room without a click; the boot tier executes the activeElement landing, and the canvas tabindex=-1 attribute is asserted there too)",
  );
  assert.ok(MAIN.includes("onSettings: () => openSettingsHook(),"), "the skip link reaches the glue seam — not a mock panel (Rule 1 Integration: the boot tier fires it against the REAL openExitView)");
  assert.ok(MAIN.includes("openSettingsHook = openExitView;"), "the seam IS the idempotent openExitView the hash hook uses — never a reload, never a hash clear (2.4 BH-9 posture; the assignment sits inside bootArcade, before any click can land — a probe-fail page carries no skip link)");
  assert.ok(
    MAIN.indexOf("openSettingsHook = openExitView;") < MAIN.indexOf('if (location.hash === "#settings") openExitView();'),
    "the hook is armed before the deep-link hook runs (one path for both entries into the exit view)",
  );
  assert.ok(MAIN.includes("onReload: () => location.reload(),"), "the failure block's Reload is the real one, wired at the glue — the page module never names the navigation primitive (workbench's injected-reload idiom)");
  assert.ok(MAIN.includes("sitePage: SitePage;"), "the arcadeDebug TYPE carries the additive 2.5 leg (field-access readers only — the boot tier reads state())");
});

// Story 3.7 (DW-65/DW-44) glue pins: the DW-65 focus landing (canvas
// tabindex + the Enter handler's focus call) and the arcadeDebug renderer
// posture row the L2 audit reads back — the tone curve BY NAME, exposure,
// colour space, anisotropy cap. The executed half (attributes recorded,
// activeElement after Enter, the posture row's live values) is
// core/main-boot-qa.test.ts's 3.7 tier; the room-level focus/contrast/
// failure-block legs are tools/l2-audit.mjs's browser tier.
test("3.7 glue: the canvas is programmatically focusable but tab-inert (DW-65), the Enter handler focuses it after close(), and arcadeDebug gains the renderer posture row read from the LIVE renderer (DW-44) — tone curve name, exposure, output colour space, anisotropy cap", () => {
  assert.ok(MAIN.includes('renderer.domElement.setAttribute("tabindex", "-1");'), "DW-65: tabindex=\"-1\" on the renderer's own element — focusable by script, OUT of the tab ring (role=img promises no operable Tab stop; the audit's tab-order leg asserts the room's tab walk never lands on the canvas)");
  const tabindexAt = MAIN.indexOf('renderer.domElement.setAttribute("tabindex", "-1");');
  const appendAt = MAIN.indexOf("document.body.appendChild(renderer.domElement)");
  assert.ok(tabindexAt > 0 && tabindexAt < appendAt, "the focusability lands before the canvas joins the DOM (one element, attributes first — the label-pair ordering posture)");
  assert.ok(MAIN.includes("toneMapping: toneCurveName(renderer.toneMapping),"), "the posture row names the tone curve THROUGH toneCurveName — a bare number would make the audit re-derive the shipped law's meaning (mutation: cite renderer.toneMapping raw and the audit leg's \"ACESFilmic\" comparison dies)");
  assert.ok(MAIN.includes("toneMappingExposure: renderer.toneMappingExposure,") && MAIN.includes("outputColorSpace: renderer.outputColorSpace,") && MAIN.includes("maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),"), "exposure, colour space and the anisotropy cap are read from the LIVE renderer — the boot lines' text is not the evidence (DW-44: posture witnesses, not source greps, inside the audit)");
  assert.ok(MAIN.includes("case THREE.ACESFilmicToneMapping:") && MAIN.includes('return "ACESFilmic";'), "the shipped boot curve (bootArcade sets ACESFilmic at exposure 1.0) has a NAME in the mapping (mutation: change bootArcade's curve — the row answers with the new name and the audit's expectation reddens in lockstep)");
  assert.ok(MAIN.includes("renderer: ArcadeRendererPosture;"), "the arcadeDebug TYPE carries the additive 3.7 leg (plain scalars; the boot tier reads the live values)");
});

// Story 2.6 (DW-67/DW-68) glue pins: the announce gate and the wait-cue
// drain in the SHIPPED entry. The executed half lives in the scheduler
// suites (queue/occupancy law + cues) and core/audio/manager.test.ts
// (the cue subgraph); these pins prove main.ts routes queue state to the
// renderer AND the mix — the I/O matrix's "queue state feeds… the
// Core-painted face" row at the shipped wiring, DW-44 tier.
test("2.6 glue: busyGate defers playingFor/claimWait, the frame composes the NEXT leg through the announce gate on BOTH paint paths, the repaint gate widens to announce flips, and the audio block drains the wait cues before the mix tick", () => {
  const body = frameBody(MAIN);
  assert.ok(body.includes('c.occupancy === "patron-autoplay" || c.queue.length > 0'), "announce = Patron mid-play OR a held claim, read from scheduler.state() — visitor-seated does NOT announce (Design Notes 6; mutation: add visitor-seated and a seated Cabinet keeps its NEXT row — red here)");
  assert.ok(body.includes("if (paintStep !== lastScreenPaintStep || flagsChanged)"), "occupancy/queue transitions ARE paint steps: an announce flip repaints inside a steady paint step (matrix transition row)");
  assert.ok(body.includes('next: announceByVolume.get(placement.volumeId) === true ? tableZones.next : ""'), "the FALLBACK face gates NEXT on the announce data — empty zone renders nothing (the score-row empty-zone precedent; AD-28 geometry untouched)");
  assert.ok(body.includes('next: announceByVolume.get(placement.volumeId) === true ? placement.screenZones.next : ""'), "the COMPOSITE face gates NEXT the same way — both paint paths honour the gate (AC2)");
  assert.ok(body.includes("lastAnnounce = announceByVolume;"), "the gate records the announce map it just painted (a gate that never records would repaint every frame — the 1.5 cost law intact)");
});

// Story 3.6 (DW-77/DW-76) glue pins, DW-44 tier: the play-view zoom rides
// the frame as a pure READ of seat tick state (the entry-dolly posture —
// frame never advances it, never touches FOV), and the queue slate's flag
// reaches BOTH paint paths as the trailing paint argument, with a queued
// flip alone widening the repaint gate. The executed zoom law lives in
// core/seat.test.ts; the slate's painter law in the cabinets.test.ts screen
// cluster; these pins prove the SHIPPED entry routes through both.
test("3.6 glue: the camera branches on a seat.playViewPose() READ (null = the pre-3.6 standing branch byte-unchanged; the view branch poses position+rotation from the view with the bob still the player's), frame() touches no FOV, the screen face height rides placement.cabinetType, and the queued flag feeds both paint paths with a queued flip alone counting as a paint step (DW-77/DW-76 wiring)", () => {
  const body = frameBody(MAIN);
  assert.ok(body.includes("const view = seat.playViewPose();"), "the frame READS the seat's play-view pose — the ramp advances in seat.step, never in render (mutation: compute the zoom inside frame() and the pose stops being tick-deterministic — red here plus the seat suite)");
  assert.ok(body.includes("if (view == null) {"), "null (nobody seated, or the ramp fully out) takes the standing branch (mutation: branch on the seated flag instead and the ramp-out never hands the camera back — red here)");
  assert.ok(body.includes("camera.position.set(p.x, EYE_HEIGHT + math.sin(p.bobPhase) * p.bobAmp, p.z)"), "the pre-3.6 standing lines survive byte-unchanged inside the null branch (the 1.9 pin above also still reads them)");
  assert.ok(body.includes("camera.position.set(view.x, view.y + math.sin(p.bobPhase) * p.bobAmp, view.z)"), "the seated branch poses from the VIEW's x/z and shell eye height, bob still riding the player's own bobPhase (the zoom narrows the stance, it never freezes the bob)");
  assert.ok(body.includes("camera.rotation.set(view.pitch, view.yaw, 0)"), "the view's re-aimed pitch and facing yaw apply in the DW-24 (pitch, yaw, 0) shape on the YXZ order");
  assert.ok(body.indexOf("const view = seat.playViewPose();") < body.indexOf("renderer.render(scene, camera);"), "the read precedes the render (the same posture as every other frame-read leg)");
  // DW-77's Never: zoom is pose state, never a lens change. Comment-
  // stripped: the frame's CODE may not name fov at all (the branch comment
  // documents the ban, the code must not exercise it). DW-107 fold: the
  // scanner-confirmed strip replaces this site's old naive two-pass
  // .replace strip (the fov ban binds CODE, and code keeps its strings).
  const frameCode = stripComments(body);
  assert.ok(!frameCode.includes("fov"), "frame() names no fov token anywhere — applyRows owns the camera's FOV (mutation: add a camera.fov nudge in the else branch — DW-77's exact Never — and this reds)");
  assert.equal((MAIN.match(/camera\.fov\s*=/g) ?? []).length, 1, "exactly ONE camera.fov assignment in the whole glue (the 2.4 settings commit) — 3.6 adds no second FOV writer");
  // One geometry source at the paint sites: the face height comes from the
  // placement's shell, never the retyped 0.52 (the stand-up value survives
  // as shellForType("stand-up") — byte-identical face bytes for B0).
  assert.equal((body.match(/shellForType\(placement\.cabinetType\)\.screen\.height/g) ?? []).length, 2, "both repaint paths read the face height through the shell map keyed by cabinetType (mutation: retype 0.52 at either site and a sit-down face paints with stand-up geometry — red here)");
  // DW-76 at the wiring: one queued map from the scheduler's queue length,
  // the flip alone widens the paint gate, and the flag rides as the
  // trailing argument on BOTH the fallback repaint and the composite.
  assert.ok(body.includes("queuedByVolume.set(c.volumeId, c.queue.length > 0);"), "the queued flag is the queue LENGTH alone (announce can stay true while the queue drains — mutation: reuse the announce flag and the slate hangs at an autoplay cabinet with an empty queue)");
  assert.ok(body.includes("lastQueued.get(volumeId) !== queuedByVolume.get(volumeId)"), "a queued flip alone IS a paint step (mutation: compare announce only and the 1->0 clear at a still-occupied cabinet never repaints — red here)");
  assert.ok(body.includes("lastQueued = queuedByVolume;"), "the gate records the queued map it just painted (the lastAnnounce posture — else every frame repaints)");
  assert.equal((body.match(/queuedByVolume\.get\(placement\.volumeId\) === true/g) ?? []).length, 2, "the queued flag reaches BOTH paint paths (fallback repaint + live composite) as the trailing paint argument");
  // AD-28's byte posture at the shipped entry (AC5's error cell, 3.6 review):
  // the DRAW-fault path keeps the queue alive kernel-side (the scheduler's
  // void is containment-only), so the FALLBACK site's flag must be
  // fault-gated — a faulted face's painting stays byte-unchanged, no slate.
  assert.ok(body.includes("!faceFaulted && queuedByVolume.get(placement.volumeId) === true,"), "the queued flag never reaches a faulted face's fallback paint (mutation: drop the !faceFaulted arm and the new boot-qa fallback leg letters QUEUED on the faulted face — red there; the composite site needs no gate: its face is fault-free by gate construction)");
});

// Story 3.11 (AD-26): the run recorder in the shipped entry. The executed
// state-machine laws live in core/recorder.test.ts (shape, tick law, fault
// seal, budget cut, PII census) and the ring laws in the storage suite;
// these pins prove the SHIPPED entry Wires the recorder with the census
// law: the recorder system registered FIRST among the kernel systems (the
// capture-before-sim tick law Story 3.12's replay reads), exactly ONE
// boot-attach open site in main.ts (AC1 census — the other seven open/seal
// sites live in seat.ts / scheduler.ts, pinned per-file in the recorder
// suite), the fault fan-out keeping the ONE "[supervisor fault]" boot-smoke
// console line byte-unchanged with the recorder consumer appended, and
// both run-boundary services taking the injected handle.
test("3.11 recorder wiring (AD-26): the recorder system registers FIRST, main.ts carries exactly ONE boot-attach open site (the AC1 census), the fault fan-out appends the recorder consumer BEHIND the one console line, and seat + scheduler take the injected handle", () => {
  assert.ok(
    MAIN.includes('loop.addSystem("recorder", () => recorder.capture(loop.tickCount));'),
    "the recorder is a registered kernel system stamping from loop.tickCount alone (AD-3 — it keeps no clock of its own)",
  );
  const recorderAt = MAIN_CODE.indexOf('loop.addSystem("recorder"');
  // FIRST among ALL kernel systems, not just before "entry"/"cabinets": the
  // law main.ts:685 states is FIRST-among-systems, and a system registered
  // above the recorder re-orders the capture stamp against that system
  // (witness: an extra `loop.addSystem("preboot", ...)` above the recorder
  // left the old two-name pin GREEN — the pin checked 2 of the 8 systems).
  const systemNames = [...MAIN_CODE.matchAll(/loop\.addSystem\("([^"]+)"/g)].map((m) => m[1]!);
  assert.ok(
    recorderAt >= 0 && systemNames[0] === "recorder" && systemNames.length >= 3,
    "the recorder system is registered FIRST among the kernel systems — capture(t) runs before every game's sim-tick t on tick t, so a stamp means 'consumed by this tick' (mutation: register ANY kernel system above \"recorder\" — including a new one — and this pin reds; the old pin watched only \"entry\"/\"cabinets\" and green-passed a system above the recorder)",
  );
  assert.equal((MAIN_CODE.match(/recorder\??\.open\(/g) ?? []).length, 1, "AC1 census: exactly ONE open site in main.ts (the boot-attach loop), counted on comment-STRIPPED code (GAP-A idiom — a comment MENTIONING recorder.open( does not join the census, and NEUTRALIZING the live site by commenting it out drops the count to 0 and reds) — Story 3.12's replay must enter a NEW site, and widening THIS pin is a deliberate law change, never a silent one");
  assert.equal((MAIN_CODE.match(/recorder\??\.seal\(/g) ?? []).length, 0, "main.ts opens at boot and never seals (same stripped counting) — run ends belong to the seat/scheduler boundaries (mutation: a boot-time seal would end the tick-0 attract run before its first sim-tick)");
  assert.ok(MAIN.includes("for (const [gameId, instance] of instances) {"), "the boot-attach open iterates the ATTACHED instances — a boot-faulted entry never reached the map, so it gets no recording (matrix row 1, AC3)");
  assert.ok(
    MAIN.includes("console.error(`[supervisor fault] tick=${entry.tick} id=${entry.errorId}: ${entry.message}`);"),
    "the boot smoke's ONE console line survives the widened onFault arrow byte-unchanged (the boot/l2 smoke watches exactly this line — an additive consumer may not re-flow it)",
  );
  assert.ok(MAIN.includes("recorder.onFault(entry);"), "the recorder's fault consumer rides the SAME fan-out behind the console line (AD-15: the supervisor wraps the whole consumer — the added leg cannot take the room down; the marker law itself executes in the recorder suite)");
  const recBlock = creationBlock(MAIN, "recorder");
  assert.ok(recBlock.includes("createRunRecorder({"), "the recorder is created in one multi-line creation block (the 1.7 block-tier idiom)");
  assert.ok(recBlock.includes("ring: recordingRing,"), "the recorder rides the injected ring sink — it is store-blind (AD-16: core/storage.ts stays the sole device-store owner)");
  assert.ok(
    recBlock.includes("seedOf: (gameId) => gameRegistry.find((e) => e.id === gameId)?.seed,"),
    "AD-4 fallback: an open without a resolved seed records the registry entry's AUTHORED seed (the attract runs), from the sealed registry bytes — never a fetch",
  );
  assert.ok(MAIN.includes('import { createRecordingRing } from "./storage.ts";'), "the ring is the SECOND service in the one storage module, reached through a second import line (the 1.8 import string above stays byte-unchanged — moved-pin posture; the single-owner scan still sees one module naming the store)");
  assert.ok(creationBlock(MAIN, "seat").includes("recorder,"), "the seat takes the recorder handle — its four visitor-side run boundaries (sit, Enter-restart, stand, not-busy gameEnded flip) seal-then-open through it");
  assert.ok(creationBlock(MAIN, "scheduler").includes("recorder,"), "the scheduler takes the recorder handle — launch and the busy gameEnded flip seal-then-open through it");
});

test("3.13 AC8 stay-assert: the repo's new-issue anchor REMAINS top-level navigation on the mounted page (FR-18:68) — site-page.test.ts:140/:180 own the two anchors' shape; this leg names their CONTINUED PRESENCE in the shipped sources so a deletion or retarget cannot pass silently (the l2 trusted-click leg at l2-audit.mjs:325/:408 stays the executed twin — Fetch-intercepted-aborted, sealed posture: top-level navigation, never a bundle outbound call)", () => {
  const SITE = readFileSync(path.join(REPO, "core", "site-page.ts"), "utf8");
  assert.ok(SITE.includes("export const ISSUES_URL ="), "the issues URL keeps its one labelled constant (owner-repointable, Decided-in-stage 3)");
  assert.ok(SITE.includes("export const ISSUES_LABEL ="), "the anchor keeps its labelled constant (same-tab <a>, no target attribute)");
  assert.ok(SITE.includes('const issues = doc.createElement("a");'), "the issues anchor is still built (deleting it reddens HERE before the site-page pins even run their click legs)");
  assert.ok(SITE.includes('issues.setAttribute("href", ISSUES_URL);'), "the anchor still points at the labelled constant (a retarget off the constant reddens)");
  assert.ok(SITE.includes("content.appendChild(issues);"), "the anchor is still mounted INTO the page");
  assert.ok(SITE.includes('const skip = doc.createElement("a");'), "the skip anchor stands beside it (the two-anchor posture, site-page.test.ts:181)");
  assert.ok(MAIN.includes("mountSitePage(document,"), "the glue still mounts the site page at top level — and the claim-check sheet (core/claim-check.ts) is room-tier staging, never a navigation surface: the two DOM families stay lawfully separate (the new fixture adds NO second outbound path, AC4/AC8)");
});

// Story 3.14 (AD-27/DW-35): wake wiring + render containment source pins.
// The EXECUTED wake laws live in core/wake.test.ts (predicate boundaries,
// pulse cadence, purity, closure); the executed DW-35 behavior lives in
// main-boot-qa.test.ts (the render-fault plant). These pins prove the
// SHIPPED entry wires both, and keep the pre-3.14 render posture visible:
// still exactly ONE renderer.render call (1.5's pin above), stamp after
// return (the 1.9 pin above), one mountWorkbench site (the 2.5 pin).
test("3.14 wake wiring + DW-35 render containment: the wake system registers as a kernel system (the 3.11 pin keeps the recorder FIRST), the occupancy truth is seat.seatedAt (the chair law, never a scheduler row), the ONE render call rides supervisor.invoke under gameId \"core.render\" hook \"render\", the render-fault latch arms the one-shot workbench only AFTER the first marked frame, the webglcontextlost tripwire synthesizes ONE receipt through the same invoke idiom, and arcadeDebug grows the wake read-back additively", () => {
  const body = frameBody(MAIN);
  assert.ok(MAIN.includes('loop.addSystem("wake", () => wake.step(loop.tickCount));'), "the wake core runs as a registered kernel system stamping from loop.tickCount alone (systems run LAST and are NEVER gated — AC7(v): recorder capture, the replay step, and the scheduler keep running at system tier while Cabinets sleep; the recorder-first pin above owns the ordering)");
  assert.ok(MAIN.includes("occupiedAt: (volumeId) => seat.seatedAt(volumeId),"), "the CHAIR law is the wake occupancy truth (Decided 1 — a seat-side cabinet the scheduler never lists still wakes; mutation: read a scheduler row instead and the chair leg is gone with the suite green nowhere else)");
  assert.ok(MAIN.includes('new URLSearchParams(location.search).get("audit") === "1"'), "the ?audit=1 posture reads location.search once at boot (ruling 5): forces every placement awake while the wake system STILL runs — state() stays the live read-back");
  // DW-35: the single render call site, supervisor-wrapped.
  assert.ok(body.includes('gameId: "core.render",') && body.includes('hook: "render",'), "the whole-scene render is a supervisor-wrapped Core call site (gameId \"core.render\" — the loop-systems idiom, never a game's; DW-35)");
  const invokeAt = body.indexOf('supervisor.invoke({\n      tick: drawTick,\n      gameId: "core.render",');
  const renderAt = body.indexOf("renderer.render(scene, camera);");
  assert.ok(invokeAt >= 0 && invokeAt < renderAt, "the literal render call sits INSIDE the invoke argument (mutation: hoist it out of the wrap and the receipt law is gone — this pin reds; the 1.5/1.9 render-order pins above stay green either way, which is why THIS pin exists)");
  assert.ok(body.includes('} else if (entry.state().framesRendered > 0 && !workbenchMounted) {'), "the render-fault latch arms only AFTER the first marked frame (pre-first-frame throws stay the entry stall law's — entry.ts byte-untouched) and only through the one-shot guard (never a per-frame fault flood into the 64-record ring)");
  assert.equal((MAIN.match(/mountTerminalWorkbench\("render-fault"\)/g) ?? []).length, 2, "BOTH DW-35 arms (the render-throw latch and the contextlost tripwire) call the shared mount helper with the render-fault reason — the ONE mountWorkbench site stays single (the 2.5 pin above); the reason row distinguishes this posture from the asset-timeout swap");
  assert.ok(MAIN.includes('canvas.addEventListener("webglcontextlost"'), "the context-loss tripwire is REGISTERED on the live canvas (the boot shim's addEventListener is a no-op — the executed arm rides the room tier/l2; this pin proves registration, containment.ts:137-146 is the synthesis idiom it copies)");
  assert.ok(MAIN.includes("call: () => {\n        throw new Error(\"webglcontextlost: the GL context is gone (DW-35 tripwire)\");"), "the tripwire synthesizes ONE receipt through supervisor.invoke (the stall/inject idiom — a fault RECORD, nothing rethrown, no per-frame retry)");
  assert.equal((MAIN.match(/^\s+wake,$/gm) ?? []).length, 1, "arcadeDebug grows the wake read-back ADDITIVELY — exactly one shorthand member (the 1.9 exact-block pin above stays byte-unchanged; mutation: remove `wake,` and the room-tier legs lose their seam AND this pin reds)");
});

// Story 3.17 (AD-25/AD-7/AD-24/UX-DR9): the dialogue + banter glue wiring.
// The executed laws live one tier down — dialogue.test.ts (rotation,
// replay-identical lines), banter-signs.test.ts (hold FIFO/coalesce/NEAR),
// surfaces.test.ts (the painter fit laws), main-boot-qa.test.ts (the boot
// reaches the room) and the L2 banter-signs leg (the painted half). These
// pins prove the SHIPPED entry routes every line through ONE drain, feeds
// ONE hold, cues on ONE edge, and latches the subtitle row at the
// composition site — the falsifiable hosts the mutation notes name.
test("3.17 dialogue/banter glue: the stage is kernel-built and handed to the scheduler, exactly ONE drainDialogueLines() site feeds the hold, the cue rides the takePaintStart EDGE (per painted line, never per record), the subtitle latch gates the composition site ONLY, and arcadeDebug grows the banter read-back additively", () => {
  assert.ok(MAIN.includes("const dialogueStage = createDialogueStage();"), "the ONE kernel dialogue stage is constructed in the boot scope (AD-25: one stage serves the trees, the run-open cue, and the handoff exchange)");
  assert.ok(MAIN.includes("stage: dialogueStage,"), "the stage is handed to the scheduler's options — no other owner exists (mutation: hand it to a second consumer and the exactly-one drain below cannot hold — red there)");
  assert.equal((MAIN_CODE.match(/drainDialogueLines\(\)/g) ?? []).length, 1, "exactly ONE drainDialogueLines() consumer in main.ts (AD-25 one stage / one consumer pass — mutation: split the feed across two sites and the sign replays lines out of drain order AND this census reddens; the unit suites stay green, so this is the only host)");
  assert.ok(MAIN.includes("for (const line of scheduler.drainDialogueLines()) {\n      banterHold.feed(line.volumeId, { eventId: line.eventId, line: line.line, dwellTicks: line.window });"), "the drain feeds the per-Cabinet subtitle hold VERBATIM at the tick tier — the record's window row rides along so main.ts holds ZERO dwell policy (the dwell is surfaces.ts + tuning law)");
  assert.ok(MAIN.includes("banterHold.step(sheet.volumeId, loop.tickCount, banterNear(sheet));"), "the hold advances on TICK state with the NEAR reading (the presence law reuses TARGET_REACH at the sheet reach box). Mutation note, honest scope (3.17 review): inverting banterNear reddens THIS pin — GLUE tier ONLY; the far-edge/freeze/re-approach laws are pinned in core/room/banter-signs.test.ts at the unit tier, and the L2 banter-signs leg never tests the far edge — no claim is made here that the audit reddens on it");
  assert.ok(MAIN.includes("if (banterHold.takePaintStart(sheet.volumeId)) audio.banterCue(sheet.volumeId);"), "the cue re-arms per LINE as it STARTS painting — never per drain record (loopback-1 KEEP 6: a coalesced-away line makes no sound; the EDGE read is pinned HERE, the decay/gain law at core/audio/manager.test.ts)");
  assert.equal((MAIN_CODE.match(/audio\.banterCue\(/g) ?? []).length, 1, "exactly ONE banter-cue call site in the glue (AD-7: the ONE Manager owns the graph — no second consumer)");
  assert.equal((MAIN_CODE.match(/drainHandoffs\(\)/g) ?? []).length, 1, "the handoff role swap has ONE drained site, in the patrons system (the kernel record is the ONLY thing that flips pair roles — the boot-qa handover legs are the executed twin; a second reader desyncs the figures)");
  // Witness 4 host (3.17 review pass 2, rejected-then-pinned): the
  // composition-site ternary. A behavioural OFF toggle cannot be witnessed
  // at the L2 leg (its no-UI law forbids panel play), so THIS pin is the
  // promised falsifiable surface for banterSubtitles.
  assert.ok(MAIN.includes("const next = banterSubtitlesOn === true ? banterHold.currentLine(sheet.volumeId) : null;"), "the composition site gates the PRINT on the banterSubtitles row alone (UX-DR9: off hides the print ONLY — the cue and the hold keep their own truth; mutation: drop the ternary and every line paints with subtitles off — this pin reddens)");
  assert.ok(MAIN.includes("banterSubtitlesOn = rows.banterSubtitles;"), "the row lands through applyRows as a live LATCH (the 2.4 live-apply idiom — the cue's gain rides the Manager's own getter instead; mutation: re-read settings.rows() per frame and behaviour looks identical while this pin reddens — the one-write-per-commit shape stays honest)");
  assert.ok(MAIN.includes("banter: banterDebug,"), "arcadeDebug grows the banter read-back ADDITIVELY (the painted-state mirror per sheet — witness 10: the L2 banter-signs leg's painted-half poll reads THIS seam)");
});

// Story 3.15 (DW-30): the ONE-mint scan. Pre-fix this tree minted at TWO
// unguarded sites (storage's default uuidFn + main.ts's bootEpoch) — the
// spec's DW-30 shape: every http-origin (non-secure-context) visitor met a
// TypeError mid-boot, the catch mislabelled a healthy room as "the arcade
// didn't open", and visitorId/bootEpoch died mid-entry. DW-30 folds both
// call sites into core/storage.ts's exported guarded mint (native
// crypto.randomUUID when present — https is the deployed posture — else a
// Math.random v4 with the version/variant nibbles stamped). The scan counts
// .randomUUID in CODE (comments stripped, same posture as the MAIN_CODE pin
// above) across EVERY core/** non-test source: exactly one, in storage.ts.
test("DW-30 single-site mint: exactly ONE core/** non-test file references .randomUUID, it is core/storage.ts (the guarded mint's home), and the shipped bootEpoch rides mintUuidV4 through a separate import line", () => {
  const CORE = path.join(REPO, "core");
  const hits: string[] = [];
  const walk = (dir: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      if (!e.name.endsWith(".ts") || e.name.endsWith(".test.ts")) continue;
      const code = stripComments(readFileSync(p, "utf8"));
      const n = (code.match(/\.randomUUID\b/g) ?? []).length;
      if (n > 0) hits.push(`${path.relative(REPO, p).replaceAll("\\", "/")} (${String(n)})`);
    }
  };
  walk(CORE);
  assert.equal(hits.length, 1, `core/** references .randomUUID at exactly ONE site in code (found: ${hits.join(", ") || "none"}) — DW-30's one-mint law (mutation: revert main.ts's bootEpoch to a direct crypto.randomUUID() and this reddens at 2 — the pre-DW-30 tree this spec names, red HERE first)`);
  assert.ok(hits[0] === "core/storage.ts (1)", `the one site is core/storage.ts (found ${hits[0] ?? "none"}) — mintUuidV4's guarded home; mutation: mint directly in main.ts again and this reddens naming the file`);
  assert.ok(MAIN_CODE.includes("const bootEpoch = mintUuidV4();"), "the shipped bootEpoch mints through the guard (mutation: mint for visitorId only and leave bootEpoch direct — this pin reddens even before the site-count one, because code==2 AND the call text differs)");
  // The never-split pair (storage edit <-> separate import line): 1.8's
  // byte-exact storage import pin above stays UNTOUCHED — the guard reaches
  // the glue through its own line, the 3.11 recorder-import precedent.
  assert.ok(MAIN.includes('import { mintUuidV4 } from "./storage.ts";'), "the mint rides its OWN import line — 1.8's storage-import pin stays byte-exact (mutation: widen that pin's line instead and BOTH this and the 1.8 pin above redden — the sanctioned shape is the separate line, the 3.11 createRecordingRing precedent at :91)");
});

// Story 3.16 (DW-107): the DW-66 law made self-pinning. This file carried
// three naive comment strips — the local MAIN_CODE shadow in the 1.8
// storage leg, and two frame-body strips in the 2.3/3.6 legs — folded at
// 3.16 to ci/scan-support.mjs's stripComments, and this leg keeps them
// dead: the ban of a technique lives in the file that used it (the
// single-site mint scan above is the sibling idiom). The scan reads THIS
// file's source through stripComments itself: prose about the banned
// strips gets blanked (comments document the law without tripping it —
// the exact posture MAIN_CODE applies to main.ts), while a planted strip
// in CODE survives and reddens the leg (AC4's witness: the old naive
// strip let `"a//b"; localStorage.setItem(` hide from the 1.8 ban leg —
// with the scanner strip that plant goes RED there). The needle literals
// below carry doubled backslashes so their source bytes cannot
// self-match the fragments they name.
test("DW-107 self-scan: every comment strip in this file goes through ci/scan-support.mjs stripComments — naive block-comment and line-comment .replace strips are banned in this file's code (mutation witness: paste any old naive strip back into this file and this leg reddens; a planted `" + "// inside a main.ts string plus localStorage used to slip the 1.8 ban past the naive strip — stripComments catches it there)", () => {
  const src = readFileSync(path.join(REPO, "core", "main-glue.test.ts"), "utf8").replace(/\r\n/g, "\n");
  const code = stripComments(src);
  for (const naive of [".replace(/\\/\\*", ".replace(/\\/\\/"]) {
    assert.ok(!code.includes(naive), `this file's CODE carries the naive strip prefix ${JSON.stringify(naive)} — DW-66: comment-stripping goes through the scanner (ci/scan-support.mjs), never a .replace that can cut inside a string literal (mutation: plant the old strip anywhere in this file — red here)`);
  }
  assert.ok(code.includes("stripComments(MAIN)"), "the module-level MAIN_CODE stays the scanner strip feeding the 1.8 localStorage ban and the 3.15 mint census (mutation: re-fork a local strip and the pin above reddens while THIS one names the sites)");
  assert.ok(code.includes("stripComments(body)"), "both frame-body bans (2.3 light leg, 3.6 fov Never) run on scanner-stripped code too — the fold grew the stripComments sites by 3 (AC4)");
});
