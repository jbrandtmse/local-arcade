// Story 1.3 QA additions: probes over the scene builder through its injected
// Three seam, targeting boundaries the pre-QA scene suite left unpinned —
// (1) the ceiling slab covering the full envelope must carry the Room Black
// token specifically (AC7: "ceiling Room Black"), not just be a slab; (2) the
// front-wall wainscot bands must never reach into the door opening (1.9's
// door-open beat swings through that gap at low height — the review pass
// tightened this and no probe held it); (3) every string the built scene
// paints onto any canvas is an authored record's string — the Welcome Flyer
// verbatim line plus each cabinet placement's title/zone words, nothing
// invented (AD-24 text law at build time, 1.4 wording). Fake seam + fake canvases are
// test-local (the scene's contract is the seam, not three itself).
import test from "node:test";
import assert from "node:assert/strict";
import { buildRoomScene, type Placed, type RoomScene, type Three } from "./scene.ts";
import { DOOR_HALF_W, INTERIOR, WALL_T, WALL_TOP } from "./collision-volumes.ts";
import { signSurfaces, WELCOME_FLYER } from "./signage.ts";
import { CARD_CONTROLS_HEADING } from "./cards.ts";
import { cabinetPlacements } from "./cabinets.ts";
import { gameCardContent } from "../../generated/game-card-content.ts";
import { ATTRIBUTION_MARKER } from "../../ci/character-lint.mjs";
import { zones } from "./zones.ts";
import { FRONT_DOOR_LIGHTS } from "./door.ts";
import { GLOW_CYAN, GLOW_MARQUEE, GLOW_RED, ROOM_BLACK, toCss } from "./tokens.ts";
import type { PaintContext, PaintSurface } from "./surfaces.ts";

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

interface LightRec {
  color: number;
  x: number;
  y: number;
  z: number;
}

function fakeThree() {
  const meshes: MeshRec[] = [];
  const lights: LightRec[] = [];
  let ambients = 0;
  const three: Three = {
    boxGeometry(w, h, d) {
      return { w, h, d } satisfies GeoRec;
    },
    // Story 2.0 (DW-29 rebuild): this rig must speak the EXTENDED seam —
    // the brief's "every headless fake" requirement.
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
      const placed: Placed = {
        position: {
          set(x, y, z) {
            rec.x = x;
            rec.y = y;
            rec.z = z;
          },
        },
        // 1.4 seam extension: the coin-door parts carry a rotation.
        rotation: { set() {} },
      };
      return placed;
    },
    group() {
      return {
        position: { set() {} },
        rotation: { set() {}, y: 0 },
        add() {},
      };
    },
    pointLight(color) {
      const rec: LightRec = { color, x: NaN, y: NaN, z: NaN };
      lights.push(rec);
      return {
        position: {
          set(x, y, z) {
            rec.x = x;
            rec.y = y;
            rec.z = z;
          },
        },
        rotation: { set() {} },
      };
    },
    ambientLight() {
      ambients += 1;
      return {};
    },
    canvasTexture(source) {
      return { source };
    },
    markTextureUpdated() {},
  };
  return { three, meshes, lights, ambientCount: () => ambients };
}

const built = (() => {
  const f = fakeThree();
  const canvasTexts: string[][] = [];
  const canvasTextStyles: string[][] = [];
  const scene: RoomScene = { add() {} };
  const factory = (width: number, height: number): PaintSurface => {
    const texts: string[] = [];
    const styles: string[] = [];
    canvasTexts.push(texts);
    canvasTextStyles.push(styles);
    const ctx: PaintContext = {
      fillStyle: "",
      font: "",
      textAlign: "",
      fillRect() {},
      fillText(t) {
        texts.push(t);
        styles.push(ctx.fillStyle);
      },
      // Deterministic generous per-character estimate (0.92em of the set
      // font) - same fake-metric family as surfaces.test.ts (rework pass 1).
      measureText(text) {
        const m = /(\d+(?:\.\d+)?)px/.exec(ctx.font);
        if (!m) throw new Error("fake measureText: font string carries no px size");
        return { width: text.length * 0.92 * Number(m[1]) };
      },
      // Story 2.0: the side-art / overlay / contact-shadow painters use the
      // transform + path legs — the needLeg guard in surfaces.ts throws on
      // a missing one, so this fake implements them (and carries no text).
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
    return { width, height, getContext: (kind) => (kind === "2d" ? ctx : null) };
  };
  buildRoomScene(f.three, scene, factory);
  return { ...f, canvasTexts, canvasTextStyles };
})();

// --- AC7: the ceiling is Room Black, token-derived, resting on the walls ----

test("the envelope-covering ceiling slab carries the Room Black token and rests above the wall top (AC7 'ceiling Room Black')", () => {
  const ceilings = built.meshes.filter(
    (m) => m.geo.w === INTERIOR.width + 2 * WALL_T && m.geo.d === INTERIOR.depth + 2 * WALL_T,
  );
  assert.equal(ceilings.length, 1, "exactly one slab spans the full envelope (walls are narrower)");
  const c = ceilings[0]!;
  assert.equal(c.mat.params["color"], ROOM_BLACK, "ceiling colour is the Room Black token, not a wall token");
  assert.ok(c.y > WALL_TOP, "the slab sits above the wall tops, not inside the room");
});

// --- AC7: wainscot bands never cross the door opening -----------------------

test("front-wall wainscot bands stop at the door faces: nothing intrudes into the door opening at low height (1.9's swing clearance)", () => {
  const doorOpeningMinX = -DOOR_HALF_W;
  const doorOpeningMaxX = DOOR_HALF_W;
  const frontBands = built.meshes.filter((m) => m.geo.h === 1.0 && m.z > INTERIOR.depth / 2 - 0.05);
  assert.equal(frontBands.length, 2, "one wainscot band on each front-wall segment");
  for (const b of frontBands) {
    const bandMinX = b.x - b.geo.w / 2;
    const bandMaxX = b.x + b.geo.w / 2;
    const intrudes = bandMaxX > doorOpeningMinX + 1e-9 && bandMinX < doorOpeningMaxX - 1e-9;
    assert.ok(!intrudes, `front wainscot band [${bandMinX}, ${bandMaxX}] must not reach into the door opening`);
  }
});

// --- AC6/AD-24 at build time: all painted text comes from authored records --

test("build-time text law: every painted string is an authored record's string — the flyer's verbatim line, each placement's title words, its zone strings, and its generated instruction card; nothing invented (AD-24 whitelist + 1.4 + 3.5)", () => {
  const DOT = String.fromCharCode(0xb7);
  const withText = built.canvasTexts.filter((t) => t.length > 0);
  assert.equal(withText.length, 1 + 3 * cabinetPlacements.length, "flyer + one marquee + one screen + one instruction-card canvas per placement carry the only text (mutation: delete the card paint in scene.ts and this census reddens)");
  // Story 2.0: the rebuild adds side-art, control-overlay and contact-
  // shadow canvases — pure shape painters, zero text (the AD-24 law
  // extended, never relaxed: textless canvases must STAY textless).
  const textless = built.canvasTexts.filter((t) => t.length === 0);
  assert.equal(
    textless.length,
    3 + 2 * cabinetPlacements.length,
    "carpet + street glazing + ONE shared contact shadow + per-placement side art + control overlay carry no painted text",
  );
  const flyerCanvas = withText.find((t) => t.some((s) => WELCOME_FLYER.text.includes(s)));
  assert.ok(flyerCanvas, "the flyer canvas carries the verbatim line");
  // Story 3.5: the card canvases are collected ONCE and consumed per
  // placement by index below — a find() inside the placement loop would
  // hand every placement the SAME card canvas, silently passing while the
  // room holds one cabinet and quietly pinning the wrong pair at two.
  // Review-pass guard: the CONTROLS line alone is not a discriminator — a
  // game literally titled "CONTROLS" letteres its ONE-line marquee (and its
  // attract screen) with exactly that string. A real card canvas carries at
  // least heading + rules + CONTROLS + attribution = 4 lines.
  const cardCanvases = withText.filter((t) => t.length >= 4 && t.includes(CARD_CONTROLS_HEADING));
  assert.equal(cardCanvases.length, cabinetPlacements.length, "exactly one instruction-card canvas per placement (the per-placement legs below are scoped, not first-match)");
  // Verbatim in the metric-robust form (rework pass 1 word-wrap moved the
  // split points): substring membership + character order, nothing invented.
  for (const t of flyerCanvas) assert.ok(WELCOME_FLYER.text.includes(t), `painted line "${t}" is a substring of the verbatim string`);
  assert.equal(
    flyerCanvas.join("").replace(/\s+/g, ""),
    WELCOME_FLYER.text.split(` ${DOT} `).join("").replace(/\s+/g, ""),
    "painted characters rebuild the verbatim string in order",
  );
  for (const [pi, p] of cabinetPlacements.entries()) {
    const titleWords = p.title.toUpperCase().split(/\s+/);
    // Story 2.0 contract change 4: the marquee is ONE line — the whole
    // uppercased title joined with single spaces, never stacked words.
    const marquee = withText.find((t) => t.length === 1 && t[0] === p.title.toUpperCase());
    assert.ok(marquee, `marquee canvas lettered with exactly the one-line title "${p.title.toUpperCase()}"`);
    // Story 2.6 (DW-68) moved pin: the boot face composes next: "", so the
    // screen canvas is anchored by its attract words — and carries NO NEXT
    // row at build (announce is lawfully false at tick 0; the NEXT glyph
    // only rides once the content gate opens at frame tier).
    const attractWords = p.screenZones.attract.toUpperCase().split(/\s+/);
    const screen = withText.find((t) => t.length === attractWords.length && attractWords.every((w, k) => t[k] === w));
    assert.ok(screen, `the screen canvas lettered with exactly the attract words [${attractWords.join(", ")}]`);
    const allowed = new Set([...titleWords, ...attractWords, p.screenZones.next.toUpperCase(), ...p.screenZones.score]);
    for (const s of screen) assert.ok(allowed.has(s), `screen painted "${s}", which is no zone string of the record`);
    assert.ok(!screen.includes(p.screenZones.next.toUpperCase()), "the boot screen canvas carries no NEXT row (mutation: restore the ungated boot paint in scene.ts and this reddens)");

    // Story 3.5 (FR-9/AD-24/AD-10): the instruction-card canvas — anchored
    // by the derived CONTROLS heading — rebuilds the GENERATED record in
    // paint order (metric-robust character-order law, the flyer's own),
    // and it is the ONLY canvas allowed to carry attribution-shaped text
    // (the marker regex is imported from ci/character-lint.mjs — one law,
    // never a second copy).
    const rec = gameCardContent.find((c) => c.gameId === p.gameId);
    assert.ok(rec, `generated card content exists for placement ${String(p.gameId)} (AD-10: content rides the placement)`);
    const card = cardCanvases[pi];
    assert.ok(card, `the ${String(pi + 1)}th card canvas answers placement ${String(p.gameId)} — canvases are consumed in placement order, never first-match (mutation: at two placements every leg below judges the SAME canvas twice — with index scoping the second placement's own rebuild reddens; the shipped one-cabinet room pins this scoping at the census line above)`);
    assert.equal(
      card.join("").replace(/\s+/g, ""),
      [rec.heading.toUpperCase(), ...rec.rulesLines, CARD_CONTROLS_HEADING, ...rec.controlsLines, rec.attribution]
        .join("")
        .replace(/\s+/g, ""),
      "the card's painted characters rebuild heading + rules + CONTROLS + controls + attribution in order — nothing invented (mutation: hand-author a card line in surfaces.ts/scene.ts and this reddens)",
    );
    for (const t of withText) {
      if (cardCanvases.includes(t)) continue; // ALL card canvases are the allowlist, not just this placement's
      for (const s of t) assert.ok(!ATTRIBUTION_MARKER.test(s), `canvas line "${s}" is attribution-shaped but sits OUTSIDE the instruction card (AD-24: attribution only on cards)`);
    }
    assert.ok(card.some((s) => ATTRIBUTION_MARKER.test(s)), "the shipped attribution rides INSIDE the card canvas — the off-card law above is never vacuously green (mutation: drop the attribution from the paint and both card legs reddens)");
  }
  assert.equal(signSurfaces.length, 1, "the paper signage whitelist still holds exactly one surface");
});

// --- 1.4 AC5: the NEXT/marquee lettering hue law at the scene tier ----------

// Story 2.6 (DW-68) narrowed+moved pin: at boot the screen face composes
// next: "" (announce lawfully false at tick 0), so this scene-tier leg can
// only see the attract rows — every boot screen row must carry the machine
// hue, and the NEXT row must be ABSENT. The NEXT-row hue law (marquee-amber
// family) survives at the painter tier: cabinets.test.ts pins the NEXT glyph
// at the injected marquee hue on both the fallback and composite paths —
// which is exactly the hue scene.ts injects (p.marqueeHue) when the gate is
// open at frame tier.
test("1.4 lettering hues (2.6-narrowed): the marquee carries the placement's marquee hue and every boot screen row the machine hue — no NEXT row exists at boot (1.4 AC5, mockup .next/.attract; Story 3.9 re-anchor: placement-order scoping — galaga's one-word title makes marquee and boot screen letter identical words, so findIndex would judge one canvas twice; canvases are consumed in placement order, and within a placement the screen face paints before the marquee — the same order scoping the card legs above ride)", () => {
  // Non-card text canvases, in build order: the room-text flyer comes with
  // the room (before the cabinet loop), then each placement contributes
  // exactly [screen, marquee]. The tail slice is the census — the text
  // anchors below keep it from pairing garbage.
  const nonCardText = built.canvasTexts.filter(
    (t) => t.length > 0 && !t.includes(CARD_CONTROLS_HEADING),
  );
  const roomTextCount = nonCardText.length - 2 * cabinetPlacements.length;
  assert.ok(roomTextCount >= 1, "the room-text flyer canvas still precedes the cabinet canvases");
  const placed = nonCardText.slice(-2 * cabinetPlacements.length);
  const placedStyles = built.canvasTextStyles.filter(
    (_, i) => built.canvasTexts[i]!.length > 0 && !built.canvasTexts[i]!.includes(CARD_CONTROLS_HEADING),
  ).slice(-2 * cabinetPlacements.length);
  cabinetPlacements.forEach((p, pi) => {
    const attractWords = p.screenZones.attract.toUpperCase().split(/\s+/);
    const screenTexts = placed[2 * pi]!;
    const marqueeTexts = placed[2 * pi + 1]!;
    // text anchors: the pairing is the placement's own, never a guess
    assert.ok(
      screenTexts.length === attractWords.length && attractWords.every((w, k) => screenTexts[k] === w),
      `${p.slotId}'s screen canvas letters exactly its attract words (placement-order scoping honest)`,
    );
    assert.deepEqual(marqueeTexts, [p.title.toUpperCase()], `${p.slotId}'s marquee canvas letters exactly its one-line title`);
    const marqueeStyles = placedStyles[2 * pi + 1]!;
    assert.equal(marqueeStyles.length, 1, "the marquee letters exactly its one line (2.0 contract change 4)");
    for (const style of marqueeStyles) {
      assert.equal(style, toCss(p.marqueeHue), `marquee lettering style ${style} is not the placement's marquee hue`);
    }
    const screenStyles = placedStyles[2 * pi]!;
    assert.equal(screenTexts.length, screenStyles.length, "every screen line was recorded with its style");
    assert.equal(screenTexts.length, attractWords.length, "the boot screen canvas letters exactly the attract rows (no NEXT row at tick 0 — mutation: drop the boot next: \"\" compose and a marquee-hue NEXT row reddens both legs here)");
    for (let k = 0; k < screenTexts.length; k++) {
      assert.equal(screenStyles[k], toCss(p.hue), `boot screen row "${screenTexts[k]}" carries ${String(screenStyles[k])}, not the machine's own hue family`);
    }
  });
});

// --- AC4 consumption: the builder lights zones + roadmap from authored data --

test("the scene consumes the authored lighting: one point light per zone + roadmap light, hues drawn only from the zone tokens, amber, and door glow (AC4 lights-consumed leg)", () => {
  const zoneHues = new Set(zones.map((z) => z.hue));
  for (const z of zones) {
    const l = built.lights.find((x) => x.x === z.light.x && x.y === z.light.y && x.z === z.light.z);
    assert.ok(l, `authored ${z.id} light position is built`);
    assert.equal(l.color, z.hue);
  }
  for (const l of built.lights) {
    assert.ok(
      zoneHues.has(l.color) || l.color === GLOW_MARQUEE || l.color === GLOW_RED || l.color === GLOW_CYAN,
      `light hue ${l.color.toString(16)} is a zone token, roadmap amber, door glow, or a cabinet placement hue`,
    );
  }
  assert.equal(
    built.lights.length,
    zones.length + 2 + 1 + FRONT_DOOR_LIGHTS + 2 * cabinetPlacements.length,
    "4 zone + 2 amber + 1 door glow + 2 cabinet (spill + halo) + the 1.9 street pair (bleed + glass sheen) point lights",
  );
  assert.equal(built.ambientCount(), 1);
});
