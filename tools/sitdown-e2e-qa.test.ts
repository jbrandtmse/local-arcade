// Story 3.6 QA end-to-end (the intent-contract's "clone pipeline equips by
// Manifest" row, on the 3.5 card-e2e-qa idiom): a SIT-DOWN winner flows
// through the real chain at repo scale — planted Manifest (cabinetType
// "sit-down") + CRLF rules asset + ledger row + a seat-key row in the
// CLONE's Core — the real generators regenerate, and the CLONE's own
// buildRoomScene stands the sit-down shell: the treatment hue from the
// layout branch, the bench meshes from the sit-down profiles, the shared
// 0.44 x 0.52 face panel at both shells' seated eye lines, the sit-down
// glow token, and its OWN card at the sit-down coin-door centerY. Nothing
// in the clone is hand-placed beyond this story's map — that is FR-11 /
// DW-85's "equips automatically" witness at delivery scale, which the
// one-cabinet shipped room can never carry (and the shipped census stays
// exactly 1: the repo's generated/ is asserted untouched at the end).
// A two-word title is deliberate: the clone's sit-down face must host the
// two-word attract block through drawScreen's fit law — the very law that
// sized this shell (a 0.36 m draft face THREW at scene build). A shrink of
// the sit-down face in the working tree reddens THIS build, not just the
// unit rigs.
// Law-file overlay (the card-e2e-qa.test.ts posture, widened to this
// story's chain): the generators and the clone's scene tier import these
// sources, so the working tree's uncommitted law edits (this stage's
// sit-down map, including the new GLOW_SITDOWN token and the layout
// treatment branch) reach the clone; at HEAD the copy is a byte-identical
// no-op. The clone's generated/ files are NEVER overlaid — the regenerated
// two-cabinet census IS the subject. core/input/seat-keys.ts is likewise
// clone-native (the planted seat row lands in the CLONE's Core — the FR-8
// tension the spec frontmatter defers to 3.9, witnessed, never resolved in
// the repo).
// Fresh-environment law: every raw repo/clone file read here is a .ts/.mjs
// pinned `text eol=lf` by .gitattributes — byte comparisons are CRLF-safe
// at any checkout; the planted rules asset is deliberately CRLF.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { manifestRef } from "./ledger-validate.mjs";
import { spawnGate } from "./spawn-retry.ts";
import { buildRoomScene, type RoomScene, type Three } from "../core/room/scene.ts";
import { FRONT_DOOR_FURNITURE_MESHES } from "../core/room/door.ts";
import { SHELL, SHELL_PART_MESHES, SITDOWN_PART_MESHES, SITDOWN_SHELL, placementGeometry, shellForType } from "../core/room/cabinets.ts";
import { CARD_CONTROLS_HEADING, CARD_SHEET_HEIGHT_M, CARD_SHEET_WIDTH_M } from "../core/room/cards.ts";
import { GLOW_CYAN, GLOW_MARQUEE, GLOW_SITDOWN } from "../core/room/tokens.ts";
import { collisionVolumes } from "../core/room/collision-volumes.ts";
import { wallSlots } from "../core/room/slot-config.ts";
import { signSurfaces } from "../core/room/signage.ts";
import type { PaintContext, PaintSurface } from "../core/room/surfaces.ts";
import { cloneStanding } from "./clone-standing.ts";

const REPO = path.resolve(import.meta.dirname, "..");
const GEN_PLACEMENTS = path.join(REPO, "tools", "gen-placements.mjs");
const GEN_CARDS = path.join(REPO, "tools", "gen-cards.mjs");
const CHARACTER_LINT = path.join(REPO, "ci", "character-lint.mjs");

// Windows spawn-load law lives in tools/spawn-retry.ts (single owner): crash
// codes are retried and never verdicts; gate codes propagate exactly.
interface NodeRun {
  status: number | null;
  stdout: string;
  stderr: string;
}
function runNode(script: string, args: string[]): NodeRun {
  const res = spawnGate(script, args);
  if (res.status !== null && res.status >= 0xc0000000) {
    throw new Error(`${path.basename(script)} spawn crashed (NTSTATUS) three times in a row -- environment, not a verdict`);
  }
  return res;
}

const scratchRoots: string[] = [];
process.on("exit", () => {
  for (const d of scratchRoots) rmSync(d, { recursive: true, force: true, maxRetries: 3 });
});

function cloneRepo(label: string): string {
  const scratch = mkdtempSync(path.join(tmpdir(), `sitdown-e2e-${label}-`));
  rmSync(scratch, { recursive: true, force: true }); // git clone wants the dir absent
  scratchRoots.push(scratch);
  let cloned = false;
  for (let attempt = 0; attempt < 2 && !cloned; attempt++) {
    const res = spawnSync("git", ["clone", "--quiet", REPO, scratch], { encoding: "utf8" });
    if (res.status !== 0) {
      rmSync(scratch, { recursive: true, force: true, maxRetries: 3 });
      if (attempt === 1) assert.fail(`git clone failed: ${res.stderr}`);
      continue;
    }
    cloned = true;
  }
  return scratch;
}

// The sit-down-chain sources overlaid from the working tree (see the header
// law): the generator imports layout/tokens/cabinets; the clone's scene
// tier imports scene/surfaces/cards/cabinets — and transitively slot-config
// (the slot table cabinets reads) and collision-volumes (the room shell the
// scene builds on, whose mesh census this leg's own formula reads).
// generated/ is NEVER overlaid.
const LAW_OVERLAYS = [
  "tools/gen-placements.mjs",
  // Story 3.7 (AD-27): the single config module — the overlaid room tier
  // (cabinets, surfaces...) imports it, and a git-HEAD clone predates it.
  "core/tuning.ts",
  "core/room/cabinets.ts",
  "core/room/slot-config.ts",
  "core/room/collision-volumes.ts",
  "core/room/layout.ts",
  "core/room/scene.ts",
  "core/room/surfaces.ts",
  "core/room/cards.ts",
  "core/room/tokens.ts",
];
function overlayLawFiles(scratch: string): void {
  for (const rel of LAW_OVERLAYS) {
    writeFileSync(path.join(scratch, ...rel.split("/")), readFileSync(path.join(REPO, ...rel.split("/"))));
  }
}

// Plant the sit-down winner in the CLONE: Manifest (cabinetType "sit-down",
// TWO-word title — the face-law witness) + CRLF rules asset + ledger row
// (canonical manifestRef over the exact written bytes) + the seat-key row
// in the clone's seat-keys.ts. The clone's Core grows the row; the repo's
// never moves.
const FAKE_ATTRIBUTION = "vendored fixture (single-author original work, QA plant); not model-authored";
function plantSitDownWinner(scratch: string): void {
  const manifest = {
    id: "sitty",
    title: "Sitty Nights",
    originalYear: 1982,
    attribution: FAKE_ATTRIBUTION,
    cabinetType: "sit-down",
    seed: 1982,
    busy: 0.5,
    controls: { vocab: 1, axes: ["move"], buttons: ["fire"], aim: [] },
    scoreHigherIsBetter: true,
    rulesText: "assets/rules.txt",
    buildRef: "0123456789abcdef0123456789abcdef01234567",
  };
  const manifestText = JSON.stringify(manifest, null, 2) + "\n";
  mkdirSync(path.join(scratch, "games", "sitty", "assets"), { recursive: true });
  writeFileSync(path.join(scratch, "games", "sitty", "manifest.json"), manifestText);
  writeFileSync(path.join(scratch, "games", "sitty", "assets", "rules.txt"), "Sit down.\r\nReach the top.\r\n");
  const ledgerPath = path.join(scratch, "arcade-ledger.json");
  const rows = JSON.parse(readFileSync(ledgerPath, "utf8")) as Array<Record<string, unknown>>;
  rows.push({ gameId: "sitty", seq: rows.length + 1, revision: 1, manifestRef: manifestRef(manifestText), op: "registered" });
  writeFileSync(ledgerPath, JSON.stringify(rows, null, 2) + "\n");
  const skPath = path.join(scratch, "core", "input", "seat-keys.ts");
  const sk = readFileSync(skPath, "utf8");
  const close = sk.lastIndexOf("};");
  assert.ok(close > 0, "the clone's seat-keys.ts carries its closing brace to plant the sitty row above");
  const row =
    '  "sitty": {\n' +
    '    axes: { move: { minus: ["ArrowLeft", "KeyA"], plus: ["ArrowRight", "KeyD"] } },\n' +
    '    buttons: { fire: ["KeyZ"] },\n' +
    "  },\n";
  writeFileSync(skPath, sk.slice(0, close) + row + sk.slice(close));
}

// Census-driven baseline: cloneStanding() (./clone-standing.ts) folds the
// clone's OWN ledger — the planted winner seats at B<standing> and every
// count rides it, never a frozen absolute.

interface PlacementLite {
  volumeId: string;
  slotId: string;
  title: string;
  gameId: string;
  cabinetType: string;
  hue: number;
  marqueeHue: number;
  busy: boolean;
}
interface CardRecLite {
  gameId: string;
  kind: string;
  heading: string;
  rulesLines: readonly string[];
  controlsLines: readonly string[];
  attribution: string;
}

// --- the fake Three seam + fake canvases (the card-e2e-qa rig family, kept
// local; mesh -> material -> canvas -> painted lines is the join the card
// attribution leg rides) -----------------------------------------------------

interface GeoRec {
  w: number;
  h: number;
  d: number;
}
interface ExtrudeRec {
  points: unknown;
  depth: number;
}
interface MatRec {
  params: Record<string, unknown>;
}
interface MeshRec {
  geo: GeoRec | ExtrudeRec;
  mat: MatRec;
  x: number;
  y: number;
  z: number;
}

function fakeThree() {
  const meshes: MeshRec[] = [];
  const lights: { color: number }[] = [];
  // Group poses are recorded too: the screen assembly (bezel + emissive
  // face) lives in a sub-group at (0, shell.screen.centerY, z) with the
  // face) lives in a sub-group at (0, shell.screen.centerY, screenGroupZ)
  // with the faces LOCAL inside it — the centerY law rides the group.
  const groups: { x: number; y: number; z: number }[] = [];
  const three: Three = {
    boxGeometry(w, h, d) {
      return { w, h, d } satisfies GeoRec;
    },
    extrudeGeometry(points, depth) {
      return { points, depth };
    },
    cylinderGeometry(radiusTop, radiusBottom, height, radialSegments) {
      return { radiusTop, radiusBottom, height, radialSegments };
    },
    sphereGeometry(radius, widthSegments, heightSegments) {
      return { radius, widthSegments, heightSegments };
    },
    standardMaterial(params) {
      return { params: { ...params } } satisfies MatRec;
    },
    mesh(geometry, material) {
      const rec: MeshRec = {
        geo: geometry as GeoRec,
        mat: (Array.isArray(material) ? material[0] : material) as MatRec,
        x: NaN,
        y: NaN,
        z: NaN,
      };
      meshes.push(rec);
      return {
        position: {
          set(x: number, y: number, z: number) {
            rec.x = x;
            rec.y = y;
            rec.z = z;
          },
        },
        rotation: { set() {} },
      };
    },
    group() {
      const rec = { x: NaN, y: NaN, z: NaN };
      groups.push(rec);
      return {
        position: {
          set(x: number, y: number, z: number) {
            rec.x = x;
            rec.y = y;
            rec.z = z;
          },
        },
        rotation: { set() {}, y: 0 },
        add() {},
      };
    },
    pointLight(color) {
      lights.push({ color });
      return {
        position: { set() {} },
        rotation: { set() {} },
      };
    },
    ambientLight() {
      return {};
    },
    canvasTexture(source) {
      return { source };
    },
    markTextureUpdated() {},
  };
  return { three, meshes, lights, groups };
}

function fakeCanvases() {
  const created: { surface: PaintSurface; texts: string[] }[] = [];
  const factory = (width: number, height: number): PaintSurface => {
    const texts: string[] = [];
    const ctx: PaintContext = {
      fillStyle: "",
      font: "",
      textAlign: "",
      fillRect() {},
      fillText(t) {
        texts.push(t);
      },
      // Deterministic generous per-character estimate (0.92em of the set
      // font) — same fake-metric family as surfaces.test.ts / scene-qa.
      measureText(text) {
        const m = /(\d+(?:\.\d+)?)px/.exec(ctx.font);
        if (!m) throw new Error("fake measureText: font string carries no px size");
        return { width: text.length * 0.92 * Number(m[1]) };
      },
      save() {},
      restore() {},
      translate() {},
      rotate() {},
      beginPath() {},
      arc() {},
      stroke() {},
      lineWidth: 0,
      createRadialGradient() {
        return { addColorStop() {} };
      },
    };
    const surface: PaintSurface = { width, height, getContext: (kind) => (kind === "2d" ? ctx : null) };
    created.push({ surface, texts });
    return surface;
  };
  const textsOf = (source: unknown): string[] | undefined =>
    created.find((c) => c.surface === source)?.texts;
  return { factory, created, textsOf };
}

// --- the clone chain: a sit-down winner equips itself end to end ------------

test("QA clone a SIT-DOWN winner through the whole chain: the real generators carry cabinetType + the GLOW_SITDOWN treatment into the clone's enlarged census (anchors census-driven off the clone's own ledger — it grows as Games land; the stand-up B0 record line byte-identical to the repo's), the character lint greens it, and the clone's buildRoomScene stands the sit-down shell — bench extrusions off the sit-down profiles, the shared 0.44 x 0.52 face panel seated at the sit-down centerY, the GLOW_SITDOWN halo, and its OWN card at the sit-down coin-door centerY — with the repo's generated/ untouched (DW-85/FR-11 equips-by-Manifest at repo scale)", async () => {
  // Story 3.9: the repo's generated/ is legitimately DIRTY mid-story (the
  // galaga candidate's deliverables until the ledger append + commit). The
  // law: nothing THIS chain spawns may touch the repo — porcelain captured
  // BEFORE, compared AFTER; identical before/after = zero drift caused here,
  // whatever the baseline (mutation: point a spawned regen at the repo and
  // the delta reddens even on a dirty tree).
  const baseline = spawnSync("git", ["-C", REPO, "status", "--porcelain", "--", "generated/"], { encoding: "utf8" });
  assert.equal(baseline.status, 0, `git status over generated/ must run: ${baseline.stderr}`);
  const scratch = cloneRepo("sitdown");
  overlayLawFiles(scratch);
  const standing = cloneStanding(scratch);
  const winners = standing + 1; // the clone's standing winners + the planted one
  const nextSlot = `B${String(standing)}`;
  plantSitDownWinner(scratch);

  // 1. Regeneration at repo scale: the sit-down winner SEATS itself (layout
  //    treatment) and PAPERS itself (one card per live winner) — no hand-
  //    placement anywhere in the chain.
  const regenP = runNode(GEN_PLACEMENTS, ["--root", scratch]);
  assert.equal(regenP.status, 0, `gen-placements over the extended history must green:\n${regenP.stderr}`);
  assert.match(regenP.stdout, new RegExp(`emitted ${winners} placement\\(s\\)`), `the clone's standing machines plus the planted sit-down one seat (the clone stands ${standing}):\n` + regenP.stdout);
  const regenC = runNode(GEN_CARDS, ["--root", scratch]);
  assert.equal(regenC.status, 0, `gen-cards over the extended history must green:\n${regenC.stderr}`);
  assert.match(regenC.stdout, new RegExp(`emitted ${winners} instruction card\\(s\\) from ${winners} live winner\\(s\\)`), "the sit-down winner gets its card automatically:\n" + regenC.stdout);

  // The clone's OWN cabinets module (the same instance its scene.ts imports
  // — the profile-array identity joins below ride it). It resolves against
  // the overlaid law files and the freshly regenerated clone census.
  const cloneCabs = (await import(pathToFileURL(path.join(scratch, "core", "room", "cabinets.ts")).href)) as unknown as typeof import("../core/room/cabinets.ts");

  // 2. The clone census: treatment + type passthrough, and the shipped B0
  //    record LINE byte-identical to the repo's own generated file (the
  //    stand-up treatment is untouched by this story's layout branch).
  const placementsMod = (await import(pathToFileURL(path.join(scratch, "generated", "game-placements.ts")).href)) as {
    gamePlacements: readonly PlacementLite[];
  };
  assert.equal(placementsMod.gamePlacements.length, winners, `exactly the clone's census + the planted winner (${winners} placements)`);
  const sitty = placementsMod.gamePlacements.find((p) => p.gameId === "sitty");
  assert.ok(sitty, "the sit-down winner is in the census");
  assert.equal(sitty.cabinetType, "sit-down", "the Manifest's cabinetType rides the record end to end (the one-geometry-source key)");
  assert.equal(sitty.slotId, nextSlot, `the sit-down winner claims the WALL pool at the clone's next authored Wall Slot (${nextSlot}) like any standard placement — never a pinball corner`);
  assert.equal(sitty.hue, GLOW_SITDOWN, "the layout branch gave it the NEW sit-down treatment token (DW-85; mutation: revert the layout treatment ternary to one hue and the emitted hue drifts here, red)");
  assert.equal(sitty.marqueeHue, GLOW_MARQUEE, "the marquee family is shared across shells (unchanged law)");
  assert.equal(sitty.busy, true, "busy emission unchanged (AD-12 carrier)");
  const cloneGen = readFileSync(path.join(scratch, "generated", "game-placements.ts"), "utf8").split("\n");
  const repoGen = readFileSync(path.join(REPO, "generated", "game-placements.ts"), "utf8").split("\n");
  const b0Clone = cloneGen.filter((l) => l.includes('"cabinet-B0"'));
  const b0Repo = repoGen.filter((l) => l.includes('"cabinet-B0"'));
  assert.equal(b0Clone.length, 1, "exactly one B0 record line in the clone census");
  assert.deepEqual(b0Clone, b0Repo, "the shipped B0 record line is BYTE-IDENTICAL between the clone's regenerated file and the repo's — the stand-up treatment untouched by the sit-down branch (mutation: key the layout treatment off gameId instead of cabinetType and B0's hue line drifts here, red)");

  // 3. The card law rode the same winner: heading uppercased, CRLF asset
  //    verbatim, CONTROLS from the CLONE's planted seat-key row.
  const cardsMod = (await import(pathToFileURL(path.join(scratch, "generated", "game-card-content.ts")).href)) as {
    gameCardContent: readonly CardRecLite[];
  };
  assert.equal(cardsMod.gameCardContent.length, winners, "one card per live winner at scale");
  const card = cardsMod.gameCardContent.find((c) => c.gameId === "sitty");
  assert.ok(card, "the sit-down winner has its own card record");
  assert.equal(card.kind, "instruction-card", "the sit-down winner's record declares the instruction-card family (AD-24 rides the new shell)");
  assert.equal(card.heading, "SITTY NIGHTS", "heading = Manifest title uppercased at generation");
  assert.deepEqual([...card.rulesLines], ["Sit down.", "Reach the top."], "the CRLF rules asset composed verbatim (the 3.5 asset law rides the sit-down winner too)");
  assert.deepEqual([...card.controlsLines], ["move: LEFT ARROW or A / RIGHT ARROW or D", "fire: Z"], "CONTROLS derived from the CLONE's seat-key row");

  // 4. L0 greens the two-cabinet two-shell census (the second marker-bearing
  //    attribution sits inside ITS card).
  const lint = runNode(CHARACTER_LINT, ["--root", scratch]);
  assert.equal(lint.status, 0, `the enlarged mixed-shell census must green at L0:\n${lint.stderr}`);
  // Story 3.13 re-anchor: the clone at 3.13 HEAD carries the claim-check
  // sheet law, so the lint's count clause gains its sheet count (ruling 8)
  // — the relay law itself is unchanged: one card AND one sheet per live
  // winner, counted census-driven (galaga's committed row moved these
  // totals once the frozen 2s reddened; mutation: hand-anchor them and the
  // relay assert redden at the next census growth, red here).
  // Story 3.17 re-anchor: the banter family joined the relay grammar —
  // "+ N banter sheet(s)" now stands between the claim-check part and the
  // em-dash boundary (ci/character-lint.mjs:570-573). The banter count is
  // NO fourth hand-anchor: it mirrors the lint's OWN census law —
  // banterSignSurfaces = cabinetPlacements.filter(busy === true)
  // (core/room/banter-signs.ts:110-111; the lint's busyVids join at
  // ci/character-lint.mjs:429-437) — derived from the CLONE's freshly
  // regenerated placement census, so the whole sequence rides the clone's
  // ledger together (mutation: a family part vanishes or any count drifts
  // and this one anchored sequence reddens, red here).
  const banterSheets = placementsMod.gamePlacements.filter((p) => p.busy === true).length;
  assert.match(lint.stdout, new RegExp(`${winners} instruction card\\(s\\) \\+ ${winners} claim-check sheet\\(s\\) \\+ ${banterSheets} banter sheet\\(s\\) — families declared, attribution confined to cards`), "the lint's own count relays the clone's room census:\n" + lint.stdout);

  // 5. The scene tier over the CLONE: the sit-down shell stands. A THROW
  //    from drawScreen's fit law on the two-word attract would kill THIS
  //    build if the sit-down face were shrunk — the face law at repo scale.
  const sceneMod = (await import(pathToFileURL(path.join(scratch, "core", "room", "scene.ts")).href)) as {
    buildRoomScene: typeof buildRoomScene;
  };
  const f = fakeThree();
  const w = fakeCanvases();
  const room: RoomScene = { add() {} };
  sceneMod.buildRoomScene(f.three, room, w.factory);

  // Mesh census law at scale (the scene.test.ts formula, run over a MIXED
  // two-shell census): the cabinet term is the per-type part lists summed
  // over the CLONE's own generated placements — the sit-down branch ADDS,
  // it never restyles the stand-up count, and the stand-up term grows with
  // the committed census (the collisionVolumes terms above are census-
  // independent: placement-derived entries are kind "cabinet" and stay
  // outside both filters).
  const standUps = placementsMod.gamePlacements.filter((p) => p.cabinetType === "stand-up").length;
  const sitDowns = placementsMod.gamePlacements.filter((p) => p.cabinetType === "sit-down").length;
  const expectedMeshes =
    collisionVolumes.filter((v) => v.kind !== "cabinet").length +
    collisionVolumes.filter((v) => v.kind === "wall").length +
    2 + // ceiling + floor
    wallSlots.length +
    signSurfaces.length +
    standUps * SHELL_PART_MESHES +
    sitDowns * SITDOWN_PART_MESHES +
    placementsMod.gamePlacements.length + // one instruction card per placement, world-mounted outside the shell parts
    FRONT_DOOR_FURNITURE_MESHES;
  assert.equal(
    f.meshes.length,
    expectedMeshes,
    "the mesh count follows the authored-data formula with standUps x SHELL_PART_MESHES + sitDowns x SITDOWN_PART_MESHES over the clone census (mutation: drop the sit-down coin-door family from the scene branch and the count leaves the formula while every stand-up rig stays green — red here)",
  );

  // The bench: profiled extrusions + the seat box the envelope law sizes.
  const benchPanels = f.meshes.filter((m) => (m.geo as ExtrudeRec).points === cloneCabs.SITDOWN_BENCH_SIDE_PROFILE);
  assert.equal(benchPanels.length, sitDowns * 2, "two bench side extrusions per sit-down cabinet off the sit-down BENCH profile (the hard-corner idiom on the new shell)");
  const sidePanels = f.meshes.filter((m) => (m.geo as ExtrudeRec).points === cloneCabs.SITDOWN_SIDE_PROFILE);
  assert.equal(sidePanels.length, sitDowns * 2, "two body side extrusions per sit-down cabinet off the sit-down SIDE profile");
  const panelT = (benchPanels[0]!.geo as ExtrudeRec).depth; // the panel thickness feeds the seat-box law
  // DW-96 re-anchor (Story 3.7): the slab's front edge starts clear of the
  // coin-door/slot sheet (frontOffset + door half-thickness + 0.02 m), not
  // on the old front plane it interpenetrated; the back edge still IS the
  // envelope boundary the aisle law lints. Same law scene.test.ts pins.
  const benchClear = 0.02;
  const benchFrontEdge = SITDOWN_SHELL.frontOffset + SITDOWN_SHELL.coinDoor.thickness / 2 + benchClear;
  const seat = f.meshes.filter((m) => {
    const g = m.geo as GeoRec;
    // Float-tolerant: the mount literals equal these derived laws only up
    // to representation error.
    return (
      Math.abs(g.w - (SITDOWN_SHELL.body.width - 2 * panelT)) < 1e-9 &&
      g.h === 0.05 &&
      Math.abs(g.d - (SITDOWN_SHELL.collision.depth / 2 - benchFrontEdge)) < 1e-9
    );
  });
  assert.equal(seat.length, sitDowns, "exactly one bench seat box per sit-down cabinet: body width minus the panel thickness, spanning the DOOR-SHEET clearance to the ENVELOPE back edge (DW-96: the collision-box-equals-slot-footprint law, witnessed across the clone chain)");
  assert.ok(Math.abs(seat[0]!.z - (benchFrontEdge + SITDOWN_SHELL.collision.depth / 2) / 2) < 1e-12, "the seat box is centred between the door-sheet clearance and the envelope back edge, behind the body's front plane");
  assert.ok(seat[0]!.y > 0.2 && seat[0]!.y < 0.8, `the seat top rides seated-hip height (${String(seat[0]!.y)} m), not body height (mutation: hoist the bench seat to stand-up eye height in the repo's scene.ts mount and the sit-down comfort story dies HERE first, red)`);

  // The one-geometry-source face law at scale: BOTH shells carry the SAME
  // screen panel dims (drawScreen's fit law forced it) at their OWN shell's
  // centerY — the sit-down screen sits LOWER than the stand-up one.
  assert.deepEqual(
    [SHELL.screen.width, SHELL.screen.height],
    [SITDOWN_SHELL.screen.width, SITDOWN_SHELL.screen.height],
    "the working tree itself declares the shared face panel (the fit-law law the clone build then EXECUTES; mutation: shrink the sit-down face in cabinets.ts and this pin reddens BEFORE the build even runs)",
  );
  const faceMeshes = f.meshes.filter((m) => {
    const g = m.geo as GeoRec;
    const e = m.mat.params["emissive"];
    return g.w === SHELL.screen.width && g.h === SHELL.screen.height && e != null;
  });
  assert.equal(faceMeshes.length, winners, `exactly ${winners} emissive screen-face panels — one per placement, both shells carry the 0.44 x 0.52 face (mutation: shrink the sit-down face in the working tree's cabinets.ts — the overlay carries it into the clone and either the build THROWS in drawScreen or this census reddens, red here)`);
  // The face MESHES sit local inside the screen sub-group; the seated eye
  // line rides the GROUP's pose — the sit-down screen group at 1.04, the
  // stand-up's at 1.28 (control sub-groups ride deck heights, never these).
  const sitGroups = f.groups.filter((g) => Math.abs(g.y - SITDOWN_SHELL.screen.centerY) < 1e-12);
  const standGroups = f.groups.filter((g) => Math.abs(g.y - SHELL.screen.centerY) < 1e-12);
  assert.equal(sitGroups.length, sitDowns, "exactly one screen sub-group per sit-down placement at the seated eye line 1.04 — the face rides its shell's centerY (lower), never a retyped height (mutation: key the screen group's position off SHELL unconditionally in the repo's scene.ts — the sit-down screen group rises to 1.28, this count drops to 0 and the stand-up count doubles, red here)");
  assert.equal(standGroups.length, standUps, "exactly one screen sub-group per stand-up placement at eye line 1.28 — the stand-up faces ride their own shell's centerY");

  // The treatment rides the room: exactly one halo in the NEW token; the
  // stand-up halo keeps its token byte-unchanged. (The room's own zone and
  // door lights share marquee/red hues — only the per-cabinet halo hues are
  // cabinet-typed, so those are the counted families.)
  assert.equal(f.lights.filter((l) => l.color === GLOW_SITDOWN).length, sitDowns, "every sit-down halo lights in GLOW_SITDOWN (DW-85 through to the shipped rig; mutation: reuse GLOW_CYAN for the sit-down treatment in layout.ts and a NEW token never ships — this count is 0, red here)");
  assert.equal(f.lights.filter((l) => l.color === GLOW_CYAN).length, standUps, `exactly one GLOW_CYAN halo per stand-up machine (${standUps} at the clone census — the stand-up treatment unchanged)`);

  // The card per cabinet at the SHELL-KEYED coin-door centerY — the sit-down
  // card rides the SIT-DOWN centerY (0.45), not the stand-up 0.67 line.
  const cardMeshes = f.meshes.filter((m) => m.geo.w === CARD_SHEET_WIDTH_M && m.geo.h === CARD_SHEET_HEIGHT_M);
  assert.equal(cardMeshes.length, winners, "one instruction-card sheet per cabinet");
  const matched: Array<{ mesh: MeshRec; placement: PlacementLite }> = [];
  for (const p of placementsMod.gamePlacements) {
    const g = placementGeometry(p.slotId, p.cabinetType);
    const centerY = shellForType(p.cabinetType).coinDoor.centerY;
    const candidates = cardMeshes.filter((m) => {
      const dx = m.x - g.front.x;
      const dz = m.z - g.front.z;
      const lateral = dx * g.right.x + dz * g.right.z; // on the panel face: dead centre
      const proud = dx * g.facing.x + dz * g.facing.z; // along facing: a small positive standoff
      return Math.abs(lateral) < 1e-9 && proud > 0 && proud < 0.05 && Math.abs(m.y - centerY) < 1e-12;
    });
    assert.equal(candidates.length, 1, `${p.slotId} (${p.cabinetType}) stands one card at ITS shell's coin-door centerY (mutation: mount the card at the SHELL-agnostic SHELL.coinDoor.centerY in the repo's scene.ts and the sit-down card reddens here while B0 stays green — the cross-shell scoping falsifier, red)`);
    matched.push({ mesh: candidates[0]!, placement: p });
  }
  for (const { mesh, placement } of matched) {
    const rec = cardsMod.gameCardContent.find((c) => c.gameId === placement.gameId);
    assert.ok(rec, "the census carries a card for every placement's gameId");
    const map = mesh.mat.params["map"] as { source: object };
    const texts = w.textsOf(map.source);
    assert.ok(texts, "the card mesh's material samples a recorded canvas — mesh->canvas identity join");
    assert.equal(
      texts.join("").replace(/\s+/g, ""),
      [rec.heading.toUpperCase(), ...rec.rulesLines, CARD_CONTROLS_HEADING, ...rec.controlsLines, rec.attribution].join("").replace(/\s+/g, ""),
      `the sheet at ${placement.slotId} rebuilds ${placement.gameId}'s OWN record — content rides the placement across BOTH shells`,
    );
  }

  // The live face lettering at repo scale: the sit-down face hosts its
  // TWO-word attract title — drawScreen's fit law EXECUTED on the sit-down
  // shell at clone scale. (DW-68: the build face is an announce-false face,
  // next "" — the NEXT row lands on the main.ts re-paint, the boot tier's
  // leg; the fit law's blockHeight check still budgets the NEXT row.)
  const sittyScreen = w.created.find((c) => c.texts.length === 2 && c.texts[0] === "SITTY" && c.texts[1] === "NIGHTS");
  assert.ok(sittyScreen, "the sit-down face painted SITTY / NIGHTS — drawScreen's fit law ACCEPTS the two-word attract on the sit-down shell's face at clone scale (mutation: shrink the face and buildRoomScene throws 'paintScreen: attract block does not fit above the NEXT row' before any assert runs)");
  assert.equal(
    w.created.filter((c) => c.texts.length === 1 && c.texts[0] === "SITTY NIGHTS").length,
    1,
    "the sit-down marquee letters its OWN title once (the 3.5 per-cabinet marquee law rides the new shell; mutation: paint the first placement's marquee for every placement and this count is 0 while MOON PATROL doubles, red here)",
  );

  // 6. The REPO's generated/ carries zero drift CAUSED BY THIS CHAIN — the
  //    porcelain is identical before and after (the manager.test.ts census-
  //    probe's law, proven at the source; Story 3.9 re-anchor: compared to
  //    the BEFORE state, not to a clean tree, because the mid-story galaga
  //    candidate legitimately dirties generated/).
  const drift = spawnSync("git", ["-C", REPO, "status", "--porcelain", "--", "generated/"], { encoding: "utf8" });
  assert.equal(drift.status, 0, `git status over generated/ must run: ${drift.stderr}`);
  assert.equal(drift.stdout.trim(), baseline.stdout.trim(), "the repo's generated/ porcelain is IDENTICAL before and after the whole clone chain (the shipped-census law as a DELTA — every spawned regen in this file ran only against --root scratch)");
});
