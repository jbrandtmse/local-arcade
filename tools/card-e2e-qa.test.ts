// Story 3.5 QA end-to-end (AC1/AC3/AC4/AC5): the Instruction Card chain
// consumed as a DELIVERY CHAIN at repo scale — the two tiers the unit/fixture
// passes could not carry:
// 1. DISTINCT cards meeting DISTINCT cabinets. The shipped census grew from
//    ONE card (this file's writing) to two (galaga's committed row) and the
//    clone tier is where the scoping pins stay falsifiable — every per-
//    placement pin (scene.test.ts's injected pair uses the same gameId
//    twice; scene-qa.test.ts's index scoping) is unfalsifiable against
//    content misattribution below the clone tier.
//    Here a scratch CLONE of the real repo gains a planted winner (manifest +
//    rules asset + a SEAT_KEYS row in the CLONE's core/input/seat-keys.ts —
//    the FR-8 Core-row tension the spec frontmatter defers to 3.9, made
//    visible, never touched in the repo), regenerates BOTH censuses through
//    the real tools, and the CLONE's own buildRoomScene stands one paper
//    sheet per cabinet, each canvas rebuilding ITS OWN cabinet's record.
//    The mesh→canvas→record join is the two-cabinet falsifier the shipped
//    room could not carry (review triage 5/6 rode 3.9 for the content half;
//    this closes it).
// 2. The corrected append-time coverage posture (Spec Change Log 2026-12-01,
//    row 1) as an executed witness: a candidate Manifest bearing a model
//    token greens the character lint BEFORE regeneration (its lettering is
//    not in the frozen census the ladder leg judges) and goes RED after the
//    CI drift posture's regeneration, citing the new marquee.
// Targets (Rule 13): the REPO's own scripts as named child processes with an
// explicit --root at a scratch clone under os.tmpdir(); the CLONE's modules
// imported in-process (the clone's generated/game-placements.ts +
// game-card-content.ts are the only two-card census that exists; the fake
// Three seam is test-local like every scene tier). The real repo's tree is
// read-only; scratch trees removed at process exit. No browser, no dev
// server, no runtime beyond the spawns.
// Law-file overlay (the placement-e2e-qa.test.ts overlayStory35 posture):
// the scene-build tier imports the CLONE's core/room/scene.ts — overlay the
// working tree's three card-law source files (scene.ts, surfaces.ts,
// cards.ts) into the clone so a mid-QA witness (this stage's uncommitted
// mutations) and a post-commit QA run answer the SAME tree; at HEAD the copy
// is a byte-identical no-op. The clone's generated/ files are NEVER overlaid
// — the regenerated two-record census is the point.
// Fresh-environment law: every raw repo/clone file read here is a .ts pinned
// `text eol=lf` by .gitattributes — byte comparisons are CRLF-safe at any
// checkout; the planted rules asset is deliberately CRLF (green on LF
// proves nothing).
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { manifestRef } from "./ledger-validate.mjs";
import { spawnGate } from "./spawn-retry.ts";
import { cloneStanding } from "./clone-standing.ts";
import { buildRoomScene, type RoomScene, type Three } from "../core/room/scene.ts";
import { placementGeometry, SHELL } from "../core/room/cabinets.ts";
import { CARD_CONTROLS_HEADING, CARD_SHEET_HEIGHT_M, CARD_SHEET_WIDTH_M } from "../core/room/cards.ts";
import { PAPER_CARD } from "../core/room/tokens.ts";
import { ATTRIBUTION_MARKER } from "../ci/character-lint.mjs";
import type { PaintContext, PaintSurface } from "../core/room/surfaces.ts";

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
  const scratch = mkdtempSync(path.join(tmpdir(), `card-e2e-${label}-`));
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

// The card-law sources overlaid from the working tree (see the header law):
// the CLONE's scene tier imports these; an uncommitted witness mutation in
// them reaches the clone's build exactly as the 3.4 QA overlay reached the
// ladder. generated/ is never overlaid (the scratch regen is the subject).
// Story 3.6 widened the chain: the working tree's scene.ts imports the
// sit-down shell constants, so cabinets.ts joins the overlay (at HEAD this
// is still a byte-identical no-op; mid-stage it keeps the clone's scene
// tier answerable at all).
// core/tuning.ts joins the overlay (Story 3.7, AD-27): the working-tree
// room tier imports the single config module, and the git-HEAD clone has
// no byte-HEAD copy of it to fall back on.
const LAW_OVERLAYS = ["core/room/scene.ts", "core/room/surfaces.ts", "core/room/cards.ts", "core/room/cabinets.ts", "core/tuning.ts"];
function overlayLawFiles(scratch: string): void {
  for (const rel of LAW_OVERLAYS) {
    writeFileSync(path.join(scratch, ...rel.split("/")), readFileSync(path.join(REPO, ...rel.split("/"))));
  }
}

// Plant a second winner in the CLONE: Manifest + CRLF rules asset + ledger
// row (canonical manifestRef over the exact written bytes — the history is
// what the generators consume, no ladder needed for THIS law) + the seat-key
// row. The seat-keys edit lands in the CLONE's core/ — the spec's frontmatter
// defers the table's binding home to 3.9; QA witnesses the tension at scale,
// it does not resolve it, and the real repo's Core is never touched.
const FAKE_ATTRIBUTION = "vendored fixture (single-author original work, QA plant); not model-authored";
function plantSecondWinner(scratch: string, title: string): void {
  const manifest = {
    id: "fake-game",
    title,
    originalYear: 1981,
    attribution: FAKE_ATTRIBUTION,
    cabinetType: "stand-up",
    seed: 1981,
    busy: 0.5,
    controls: { vocab: 1, axes: ["move"], buttons: ["fire"], aim: [] },
    scoreHigherIsBetter: true,
    rulesText: "assets/rules.txt",
    buildRef: "0123456789abcdef0123456789abcdef01234567",
  };
  const manifestText = JSON.stringify(manifest, null, 2) + "\n";
  mkdirSync(path.join(scratch, "games", "fake-game", "assets"), { recursive: true });
  writeFileSync(path.join(scratch, "games", "fake-game", "manifest.json"), manifestText);
  writeFileSync(path.join(scratch, "games", "fake-game", "assets", "rules.txt"), "Burn the loops.\r\nGrab the coins.\r\n");
  const ledgerPath = path.join(scratch, "arcade-ledger.json");
  const rows = JSON.parse(readFileSync(ledgerPath, "utf8")) as Array<Record<string, unknown>>;
  rows.push({ gameId: "fake-game", seq: rows.length + 1, revision: 1, manifestRef: manifestRef(manifestText), op: "registered" });
  writeFileSync(ledgerPath, JSON.stringify(rows, null, 2) + "\n");
  const skPath = path.join(scratch, "core", "input", "seat-keys.ts");
  const sk = readFileSync(skPath, "utf8");
  const close = sk.lastIndexOf("};");
  assert.ok(close > 0, "the clone's seat-keys.ts carries its closing brace to plant the fake-game row above");
  const row =
    '  "fake-game": {\n' +
    '    axes: { move: { minus: ["ArrowLeft", "KeyA"], plus: ["ArrowRight", "KeyD"] } },\n' +
    '    buttons: { fire: ["KeyZ"] },\n' +
    "  },\n";
  writeFileSync(skPath, sk.slice(0, close) + row + sk.slice(close));
}

// Census-driven baseline: cloneStanding() (./clone-standing.ts) folds the
// clone's OWN ledger — the planted winner seats at B<standing> and every
// count rides it, never a frozen absolute.

interface CardRecLite {
  gameId: string;
  kind: string;
  heading: string;
  rulesLines: readonly string[];
  controlsLines: readonly string[];
  attribution: string;
}
interface PlacementLite {
  volumeId: string;
  slotId: string;
  title: string;
  gameId: string;
}

// --- the fake Three seam + fake canvases (test-local like every scene tier;
// scene-qa.test.ts's rig family — this copy links mesh -> material -> canvas
// -> painted lines, which the card attribution join needs) -------------------

interface GeoRec {
  w: number;
  h: number;
  d: number;
}
interface MatRec {
  params: Record<string, unknown>;
}
interface MeshRec {
  geo: GeoRec;
  mat: MatRec;
  x: number;
  y: number;
  z: number;
}

function fakeThree() {
  const meshes: MeshRec[] = [];
  const lights: { color: number }[] = [];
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
      return {
        position: { set() {} },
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
  return { three, meshes, lights };
}

// Every makeCanvas call is recorded with its painted lines AND its identity,
// so a mesh's material.map.source resolves back to the exact text list the
// painter ran into it — the join the card-attribution leg rides.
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

// --- leg 1: two distinct cards, two cabinets (clone chain at repo scale) ---

test("QA clone Game #2 through the CARD chain: the real tools regenerate the clone's enlarged card census (anchors census-driven off the clone's own ledger — it grows as Games land), the character lint greens it (second marker-bearing attribution INSIDE its own card), and the clone's buildRoomScene stands one PAPER_CARD sheet per cabinet — each canvas rebuilding the record of ITS OWN cabinet (the content-scoping falsifier the one-cabinet room could not carry)", async () => {
  const scratch = cloneRepo("game2");
  overlayLawFiles(scratch);
  const standing = cloneStanding(scratch);
  const winners = standing + 1; // the clone's standing winners + the planted one
  plantSecondWinner(scratch, "Fake Game");

  // 1. Regeneration at repo scale: the second winner seats AND papers itself.
  const regenP = runNode(GEN_PLACEMENTS, ["--root", scratch]);
  assert.equal(regenP.status, 0, `gen-placements over the extended history must green:\n${regenP.stderr}`);
  assert.match(regenP.stdout, new RegExp(`emitted ${winners} placement\\(s\\)`), `every standing machine plus the planted winner seats (the 3.4 chain's placement half, now feeding the card law; the clone stands ${standing}):\n` + regenP.stdout);
  const regenC = runNode(GEN_CARDS, ["--root", scratch]);
  assert.equal(regenC.status, 0, `gen-cards over the extended history must green:\n${regenC.stderr}`);
  assert.match(regenC.stdout, new RegExp(`emitted ${winners} instruction card\\(s\\) from ${winners} live winner\\(s\\)`), "one card per LIVE winner at repo scale (mutation: iterate live.slice(0, 1) in gen-cards' composition loop and the planted winner silently loses its paper — this line reddens, red here):\n" + regenC.stdout);

  // 2. The second card's VALUES: heading uppercased, rules verbatim CRLF-
  //    clean, CONTROLS derived from the planted seat-key row, attribution
  //    verbatim — at real-repo scale, not fixture shape.
  const cardsMod = (await import(pathToFileURL(path.join(scratch, "generated", "game-card-content.ts")).href)) as {
    gameCardContent: readonly CardRecLite[];
  };
  const placementsMod = (await import(pathToFileURL(path.join(scratch, "generated", "game-placements.ts")).href)) as {
    gamePlacements: readonly PlacementLite[];
  };
  const fake = cardsMod.gameCardContent.find((c) => c.gameId === "fake-game");
  const moon = cardsMod.gameCardContent.find((c) => c.gameId === "moon-patrol");
  assert.ok(fake && moon, "the planted winner and the shipped one each have their own card record");
  assert.equal(cardsMod.gameCardContent.length, winners, `exactly one card per live winner (${winners}) — no duplicates, no orphans`);
  assert.equal(fake.kind, "instruction-card", "the second record declares the instruction-card family (AD-24)");
  assert.equal(fake.heading, "FAKE GAME", "heading = Manifest.title uppercased at GENERATION (mutation: emit the title untransformed and the painter's re-upper is the only thing saving it — the GENERATED bytes pin reddens)");
  assert.deepEqual([...fake.rulesLines], ["Burn the loops.", "Grab the coins."], "the CRLF rules asset composed VERBATIM line-for-line, carriage returns nowhere in the emitted bytes (mutation: split on \\n only and the CRLF asset emits one blob-line with a trailing \\r — this deep-equal reddens, red here)");
  assert.deepEqual([...fake.controlsLines], ["move: LEFT ARROW or A / RIGHT ARROW or D", "fire: Z"], "CONTROLS derived from the CLONE's seat-key row — one source at scale, the label map applied (mutation: cardCodeLabel returns the raw code (no Key-strip) in the REPO's core/room/cards.ts — the spawned generator imports that copy, 'fire: KeyZ' reddens here, red here)");
  assert.equal(fake.attribution, FAKE_ATTRIBUTION, "attribution VERBATIM from the planted Manifest, honest marker and all (AD-12/AD-24)");

  // 3. The L0 leg greens the TWO-card census at scale: families declared,
  //    cross-join (two placements <-> two cards), and BOTH marker-bearing
  //    attributions pass because both sit INSIDE their cards.
  const lint = runNode(CHARACTER_LINT, ["--root", scratch]);
  assert.equal(lint.status, 0, `the enlarged card census must green (mutation: delete the card allowlist from leg B and the planted card's honest 'not model-authored' reddens here — the same law, second card):\n${lint.stderr}`);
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
  const banterSheets = placementsMod.gamePlacements.filter((p) => (p as { busy?: boolean }).busy === true).length;
  assert.match(lint.stdout, new RegExp(`${winners} instruction card\\(s\\) \\+ ${winners} claim-check sheet\\(s\\) \\+ ${banterSheets} banter sheet\\(s\\) — families declared, attribution confined to cards`), "the lint's own count relays the clone's room census:\n" + lint.stdout);

  // 4. The scene tier over the CLONE: the only census where two DISTINCT
  //    card records meet two cabinets. Card content must ride the placement
  //    (AD-10) — mesh pose AND painted canvas must answer the placement's
  //    own gameId, never 'the first card in the file'.
  const sceneMod = (await import(pathToFileURL(path.join(scratch, "core", "room", "scene.ts")).href)) as {
    buildRoomScene: typeof buildRoomScene;
  };
  const f = fakeThree();
  const w = fakeCanvases();
  const room: RoomScene = { add() {} };
  sceneMod.buildRoomScene(f.three, room, w.factory);

  const cardMeshes = f.meshes.filter((m) => m.geo.w === CARD_SHEET_WIDTH_M && m.geo.h === CARD_SHEET_HEIGHT_M);
  assert.equal(cardMeshes.length, winners, "one instruction-card sheet per cabinet — the mesh census law at scale (mutation: paint the card only for gameIds already in the shipped census and the planted sheet is missing, red here)");
  assert.equal(cardMeshes[0]!.geo, cardMeshes[1]!.geo, "one shared sheet geometry; only the painted texture is per-cabinet (brief section 7 law, riding the card)");
  for (const m of cardMeshes) {
    assert.equal(m.mat.params["color"], PAPER_CARD, "PAPER_CARD stock, never cabinet stock");
    assert.ok(m.geo.d > 0 && m.geo.d < 0.02, `the sheet is paper-thin (${String(m.geo.d)} m), like the flyer`);
  }

  // Pose: each sheet stands centred on the coin-door centerY, proud of its
  // OWN body front plane by a millimetre standoff, laterally dead-centre.
  // (Gap-2 witness at the geometry tier: posture/depth is falsifiable here;
  // rendered legibility past the closed door is NOT a fakeThree observable —
  // it stays the lead's browser smoke / 3.7's, labelled in the test summary.)
  const matched: Array<{ mesh: MeshRec; placement: PlacementLite }> = [];
  for (const p of placementsMod.gamePlacements) {
    const g = placementGeometry(p.slotId);
    const candidates = cardMeshes.filter((m) => {
      const dx = m.x - g.front.x;
      const dz = m.z - g.front.z;
      const lateral = dx * g.right.x + dz * g.right.z; // on the panel face: dead centre
      const proud = dx * g.facing.x + dz * g.facing.z; // along facing: a small positive standoff
      return Math.abs(lateral) < 1e-9 && proud > 0 && proud < 0.05 && Math.abs(m.y - SHELL.coinDoor.centerY) < 1e-12;
    });
    assert.equal(candidates.length, 1, `exactly one card sheet stands on ${p.slotId}'s front plane at the coin-door centerY (mutation: centre the card at 0 or at the marquee height in the repo's scene.ts mount and centerY reddens for BOTH cabinets, red here)`);
    matched.push({ mesh: candidates[0]!, placement: p });
  }

  // Content attribution: the mesh at a cabinet's pose paints THAT cabinet's
  // record (heading + rules + CONTROLS + controls + attribution, paint-order
  // character rebuild — the scene-qa law, now across two distinct records).
  for (const { mesh, placement } of matched) {
    const rec = cardsMod.gameCardContent.find((c) => c.gameId === placement.gameId);
    assert.ok(rec, `the census carries a card for ${placement.gameId} (cross-join rode the spawn leg above)`);
    const map = mesh.mat.params["map"] as { source: object };
    const texts = w.textsOf(map.source);
    assert.ok(texts, "the card mesh's material samples a recorded canvas — mesh->canvas identity join");
    assert.equal(
      texts.join("").replace(/\s+/g, ""),
      [rec.heading.toUpperCase(), ...rec.rulesLines, CARD_CONTROLS_HEADING, ...rec.controlsLines, rec.attribution].join("").replace(/\s+/g, ""),
      `the sheet at ${placement.slotId} rebuilds ${placement.gameId}'s OWN record in order — content rides the placement (mutation: gameCardContent.find((c) => c.gameId === gameId) -> gameCardContent[0] in the repo's scene.ts cardContentFor — the overlay carries it into the clone, and every sheet rebuilds the FIRST record (the census sorts by gameId: FAKE GAME) — the moon-patrol sheet at B0 reddens first, red here)`,
    );
    assert.ok(texts.some((s) => ATTRIBUTION_MARKER.test(s)), `${placement.gameId}'s card carries its own marker-bearing attribution INSIDE the card canvas`);
  }

  // AD-24 off-card law at scale: marquee/screen/flyer canvases carry no
  // attribution-shaped line; the marquee stays title-only PER cabinet.
  // Review-pass guard: CONTROLS-bearing is only a card discriminator at 4+
  // lines (heading + rules + CONTROLS + attribution minimum) — a candidate
  // titled "CONTROLS" would otherwise have its ONE-line marquee exempted
  // from this off-card scan below.
  const cardCanvases = w.created.filter((c) => c.texts.length >= 4 && c.texts.includes(CARD_CONTROLS_HEADING));
  assert.equal(cardCanvases.length, winners, `exactly ${winners} CONTROLS-bearing canvases — one per cabinet (the shipped one-cabinet room could never falsify this count)`);
  for (const c of w.created) {
    if (cardCanvases.includes(c)) continue;
    for (const s of c.texts) {
      assert.ok(!ATTRIBUTION_MARKER.test(s), `canvas line "${s}" is attribution-shaped but sits OUTSIDE any instruction card (AD-24)`);
    }
  }
  const marqueeOf = (title: string) => w.created.filter((c) => c.texts.length === 1 && c.texts[0] === title.toUpperCase());
  assert.equal(marqueeOf("Moon Patrol").length, 1, "the marquee stays title-only — and the shipped title appears on exactly ONE marquee canvas (mutation: paint the first placement's marquee for every placement and B1's marquee says MOON PATROL, this count reddens, red here)");
  assert.equal(marqueeOf("Fake Game").length, 1, "the second cabinet's marquee letters its OWN title");
});

// --- leg 2: the corrected coverage posture, executed at repo scale ---------

test("QA candidate-marker posture at scale: a candidate Manifest bearing a model token greens the character lint BEFORE regeneration (its lettering is not in the frozen census the ladder leg judges — the 2026-12-01 review correction, first executed witness), and the CI drift posture (regenerate, then lint) reddens citing the NEW marquee (mutation: delete the placement-title scan from ci/character-lint.mjs leg B — the after-regen citation loses its marquee leg and exits 0, red here; mutation: teach the lint to scan games/*/manifest.json candidate text directly — the BEFORE half reddens, the append-time claim the review pass corrected is exactly what this pin refuses to overstate)", () => {
  const scratch = cloneRepo("marker");
  // Census-driven: the candidate lands at the clone's next Wall Slot, not a
  // frozen B1 (galaga's row moved it; see the ./clone-standing.ts fold).
  const nextSlot = `B${String(cloneStanding(scratch))}`;
  plantSecondWinner(scratch, "Claude Engine");

  // BEFORE regeneration: the candidate's lettering lives only in its own
  // Manifest; the ladder leg judges the committed census — green.
  const before = runNode(CHARACTER_LINT, ["--root", scratch]);
  assert.equal(before.status, 0, `the frozen census must green while the candidate's token sits unregenerated (mutation: scan the candidate Manifest in the lint and this greens-to-reds — the corrected posture is a REAL claim about what the L0 leg sees, and this half pins it):\n${before.stderr}`);

  // The CI drift posture: regenerate all three, then verdict.
  const gp = runNode(GEN_PLACEMENTS, ["--root", scratch]);
  assert.equal(gp.status, 0, `gen-placements must carry the title through (generation holds no marker law): ${gp.stderr}`);
  const gc = runNode(GEN_CARDS, ["--root", scratch]);
  assert.equal(gc.status, 0, `gen-cards composes the candidate's card verbatim: ${gc.stderr}`);

  // AFTER regeneration: the token entered the census; L0 reddens, cited.
  const after = runNode(CHARACTER_LINT, ["--root", scratch]);
  assert.equal(after.status, 1, "the regenerated two-cabinet census carries the model token on the marquee — the drift step's regeneration is what makes the candidate's lettering judgeable (matrix rows 6-7 at repo scale)");
  assert.match(after.stderr, new RegExp(`game-placements\\.ts: cabinet-${nextSlot} marquee title: attribution marker "CLAUDE"`), "the citation names the NEW placement's marquee lettering at its census-driven slot — quoted at the census's uppercased form, the placement title law riding through (mutation: drop scanForMarker(p?.title, ...) from leg B and the attract citation survives while the marquee half vanishes — this exact-citation assert reddens, red here):\n" + after.stderr);
});
