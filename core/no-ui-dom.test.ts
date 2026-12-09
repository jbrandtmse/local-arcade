// Story 1.2 AC1 (FR-1, NFR-8, AD-24): the served page grows nothing but
// the canvas main.ts appends — no modal, onboarding, sign-in, cookie wall,
// HUD, crosshair, waypoint, minimap, tooltip, and no pointer-lock request
// prompt (the drag-look fallback is silent, device-layer only). Headless
// pins: (1) index.html's body carries exactly the module script; (2) the
// browser entry and the input service contain no DOM-surface construction
// at all — the entry's only DOM write is appending renderer.domElement;
// (3) real-runtime evidence (Rule 3 pattern from tools/app-serve.test.ts):
// a real dev server serves the body unchanged and the 1.2 shell modules
// resolve in the graph. The in-browser "DOM grew only a canvas" half of
// the row is the lead's Chrome+Edge smoke (spec Manual checks); no browser
// dep is added here.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { createServer } from "vite";
import { ScannerDesyncError, stripComments } from "../ci/scan-support.mjs";

const REPO = path.resolve(import.meta.dirname, "..");
const CONFIG = path.join(REPO, "vite.config.ts");
const DEV_PORT = 4641; // named target, distinct from app-serve's 4639; strictPort pins identity

// Comment-strip + core-tree walk, ONE site in this file (module scope so the
// 1.8 storage scan and the 1.10 camera-law scan REUSE the same site — DW-33
// counts comment-strip sites repo-wide; a fourth independent strip reopens
// it, and per-file isolation is the 1.9-confirmed convention).
// DW-66 (Story 2.8): the internals are now the shared string-aware walk in
// ci/scan-support.mjs — comments are removed only where the scanner reports
// comment tokens. The old two-regex chain cut at ANY "//", including inside
// string and template literals, hiding banned tokens planted after a "//"
// in a literal from every strip-CONSUMING scan below (settings-ui,
// site-page, storage-owner, main.ts-frame, camera-law legs). The raw-read
// ban legs (main.ts DOM-write, input, room, entry/workbench, presentation)
// never read the strip — literals were always visible to them; their
// DW-33 posture carries the inverse edge (a banned word inside a comment
// shows to a raw leg). The DW-66 leg at the end of this file is the pin;
// reverting this one line to the naive chain reddens it.
const strip = (src: string): string => stripComments(src);
const walk = (dir: string, ext: string): string[] => {
  const files: string[] = [];
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) files.push(...walk(full, ext));
    else if (ent.name.endsWith(ext) && !ent.name.includes(".test.")) files.push(full);
  }
  return files;
};

function bodyInner(html: string): string {
  const m = html.match(/<body>([\s\S]*?)<\/body>/);
  assert.ok(m, "index.html has a <body>");
  return m[1]!;
}

test("index.html body holds only the module script \u2014 no markup for any UI surface", () => {
  const html = readFileSync(path.join(REPO, "index.html"), "utf8");
  const body = bodyInner(html);
  const openingTags = [...body.matchAll(/<([a-zA-Z][a-zA-Z0-9-]*)/g)].map((m) => m[1]);
  assert.deepEqual(openingTags, ["script"]);
  assert.match(body, /<script type="module" src="\/core\/main\.ts"><\/script>/);
});

test("core/main.ts builds no DOM surface: the only DOM write is the renderer's canvas append", () => {
  const src = readFileSync(path.join(REPO, "core", "main.ts"), "utf8");
  // Nothing text-bearing or overlay-shaped may appear in the browser entry
  // (diegetic integrity, AD-24/UX-DR18).
  for (const banned of ["createElement", "innerHTML", "insertAdjacentHTML", "document.write", "textContent", "prompt(", "alert(", "confirm("]) {
    assert.ok(!src.includes(banned), `core/main.ts must not use ${banned}`);
  }
  const appends = src.match(/appendChild\(/g) ?? [];
  assert.equal(appends.length, 1, "exactly one DOM append in the entry");
  assert.ok(src.includes("document.body.appendChild(renderer.domElement)"), "it is the canvas append");
});

test("core/input/index.ts is DOM-free: device capture never paints a prompt or overlay", () => {
  const src = readFileSync(path.join(REPO, "core", "input", "index.ts"), "utf8");
  for (const banned of ["document.", "window.", "localStorage", "navigator.", "createElement", "style."]) {
    assert.ok(!src.includes(banned), `input service must not touch ${banned}`);
  }
});

// Story 1.3: the whole authored-room layer (data + scene builder + canvas
// painters) must be DOM-free the same way the input service is — the room
// grows meshes and injected-canvas textures, never markup (AD-24: the
// Welcome Flyer is a texture-mapped surface, not a DOM overlay).
test("core/room modules are DOM-free: room data, scene builder, and painters never touch the DOM", () => {
  const roomDir = path.join(REPO, "core", "room");
  const sources = readdirSync(roomDir).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"));
  assert.ok(sources.length >= 6, "the authored-room modules exist to scan");
  for (const file of sources) {
    const src = readFileSync(path.join(roomDir, file), "utf8");
    for (const banned of ["document.", "window.", "localStorage", "navigator.", "createElement", "style."]) {
      assert.ok(!src.includes(banned), `core/room/${file} must not touch ${banned}`);
    }
  }
});

// Story 1.9: the entry sequence is kernel law — DOM-free exactly like the
// input service (it poses and gates; the CALLER renders). The workbench is
// the ONE core module allowed to touch an element (AD-24's sanctioned
// outside-fiction panel), and its allowance is pinned NARROWLY: exactly one
// createElement (only ever a "canvas"), one append, one remove, one
// listener — the whole mount law — and nothing markup-shaped beyond that.
// (Behavioural halves — remove-first, reload wiring, painted copy — live in
// core/workbench.test.ts; the core/room scan covers room/door.ts via the
// existing room-module loop automatically.)
test("1.9 entry.ts is DOM-free; workbench.ts's DOM surface is exactly the narrow mount law (AD-24)", () => {
  const entry = readFileSync(path.join(REPO, "core", "entry.ts"), "utf8");
  for (const banned of ["document.", "window.", "localStorage", "navigator.", "createElement", "style."]) {
    assert.ok(!entry.includes(banned), `core/entry.ts must not touch ${banned}`);
  }
  const wb = readFileSync(path.join(REPO, "core", "workbench.ts"), "utf8");
  // Call sites are pinned by their dotted call form (the injected-doc
  // interface declarations name the methods without a receiver dot).
  assert.equal((wb.match(/\.createElement\(/g) ?? []).length, 1, "exactly one createElement call in core/workbench.ts (the boot-failure panel's one element; FOUR element modules are allowed in the core tree — this one, 2.4's settings-ui.ts, 2.5's site-page.ts, and 3.13's claim-check.ts, each with its own pinned narrow leg below — everything else stays createElement-banned)");
  assert.ok(wb.includes('createElement("canvas")'), "and it creates only ever a canvas");
  assert.equal((wb.match(/\.body\.appendChild\(/g) ?? []).length, 1, "exactly one append call");
  assert.equal((wb.match(/\.body\.removeChild\(/g) ?? []).length, 1, "exactly one remove call");
  assert.equal((wb.match(/\.addEventListener\(/g) ?? []).length, 1, "exactly one listener call (the Reload wiring)");
  for (const banned of ["document.", "window.", "innerHTML", "textContent", "insertAdjacentHTML", "document.write", "querySelector", "style.", "localStorage"]) {
    assert.ok(!wb.includes(banned), `core/workbench.ts must not use ${banned} — the panel is PAINTED onto its canvas, never marked up`);
  }
});

// Story 2.4 (Rule 2, extending the workbench precedent): the Settings page
// is the SECOND core module allowed real elements — WCAG 2.2 AA structure
// (24px hit targets, focus rings, role="switch"/aria-checked, radiogroups)
// is unservable on a painted canvas, so settings-ui.ts takes real DOM over
// an injected doc slice instead of workbench's painting. The allowance is
// pinned exactly as narrow, reading CODE (comments stripped — the module
// may document its own bans): a per-tag createElement census whose sum
// equals the total call count (no dynamic tag), body mounts ONLY the panel
// root + the vignette overlay, unmount is the one removal, and every
// listener/style/textContent write counted — a new surface node is a loud
// census edit, never a silent grow. No host global, device store, or
// navigation primitive appears in the code at all (the spec's
// falsifiability: planting `location.reload` here reds the ban leg).
test("2.4 settings-ui.ts's DOM surface is exactly the pinned allowlist: per-tag createElement census, body mounts only the panel + vignette, and no host global/store/navigation in code", () => {
  const ui = strip(readFileSync(path.join(REPO, "core", "settings-ui.ts"), "utf8"));
  const census: Record<string, number> = {};
  for (const m of ui.matchAll(/\.createElement\("([a-z0-9]+)"\)/g)) census[m[1]] = (census[m[1]] ?? 0) + 1;
  assert.deepEqual(
    census,
    { div: 8, span: 12, input: 3, button: 3, h1: 1, p: 2, section: 3, h2: 3, label: 2, ul: 1, li: 2 },
    "the element families the page may grow, exactly (rows are div[data-row], groups are section[role=group], sliders are input[range], the remap list is ul>li — a new tag family is loud)",
  );
  assert.equal((ui.match(/\.createElement\(/g) ?? []).length, 40, "the per-tag census sums to EVERY createElement call — no variable/dynamic tag smuggles a family past the census");
  assert.equal((ui.match(/\.appendChild\(/g) ?? []).length, 58, "every tree edge is counted (an extra append is a new surface node — census edit or red; 3.17 banter pair: +4 — two rows into Sound, one control into each row; the rows REUSE the existing createElement call sites — no new tag family)");
  assert.equal((ui.match(/\.body\.appendChild\(/g) ?? []).length, 2, "exactly two page mounts ever: the panel root and the vignette overlay");
  assert.equal((ui.match(/\.body\.removeChild\(/g) ?? []).length, 1, "unmount() is the single page-level removal — the page closes same-document, never by reload");
  assert.equal((ui.match(/\.addEventListener\(/g) ?? []).length, 15, "listener census: back, the two radio-loop change sites (look + preset), rebind/vignette/calm/reset clicks, four slider inputs, the two 3.17 banter commit sites (bvol input, bsub click), and the focusin/focusout ring pair");
  assert.equal((ui.match(/\.style\./g) ?? []).length, 97, "styling is per-element style writes ONLY — no class/stylesheet surface (what those writes SAY is bound by settings-ui.test.ts: copy law, colour law, WCAG structure; 2.4 review pass +7: the fixed-overlay root law and the preset-label real-border cue)");
  assert.equal((ui.match(/\.textContent/g) ?? []).length, 26, "every text write goes through textContent — never innerHTML — and the count makes a new text-bearing node a census edit (3.17: +1 for the banter-volume readout painted in paintSliders)");
  for (const banned of ["document", "window", "location", "localStorage", "navigator", "innerHTML", "insertAdjacentHTML", "querySelector", "classList", "cssText", "insertRule"]) {
    assert.ok(!ui.includes(banned), `settings-ui.ts code must not name ${banned} — the injected doc slice is the WHOLE DOM surface (workbench precedent widened), the device store has one owner, and the page never navigates`);
  }
});

// Story 2.5 (Rule 2, third allowed element module — modelled on the
// settings-ui leg above): the site page is pre-entry, outside-fiction DOM
// (entry control, controls list, disclosure block, issues/skip anchors,
// the failure block). The allowance is pinned exactly as narrow on
// stripped code: a per-tag createElement census summing to every call (the
// probe's one "canvas" counted too — created and DISCARDED), the page
// mounts the body exactly ONCE (dismissal and the boot-catch canvas
// handoff are the two body removals), three listeners total (entry, skip,
// reload), and no host global, device store, navigation primitive, or
// wall-clock call in the code at all (AD-16: the page reads no storage;
// AD-3: no wall-clock). Falsifiability: planting location.reload here reds
// the ban leg; a fourth listener or a second body mount is a loud census
// edit.
test("2.5 site-page.ts's DOM surface is exactly the pinned allowlist: per-tag createElement census (probe canvas created, never appended), one body mount + two removals, three listeners, and no host global/store/navigation/wall-clock in code", () => {
  const sp = strip(readFileSync(path.join(REPO, "core", "site-page.ts"), "utf8"));
  const census: Record<string, number> = {};
  for (const m of sp.matchAll(/\.createElement\("([a-z0-9]+)"\)/g)) census[m[1]] = (census[m[1]] ?? 0) + 1;
  assert.deepEqual(
    census,
    { canvas: 1, div: 3, h1: 2, button: 2, section: 2, h2: 2, ul: 2, li: 2, p: 2, a: 2 },
    "the element families the page may grow, exactly — the ONE canvas is probe3d's throwaway (created and discarded, never appended), divs are the root/content/failure wrappers, h1s are the page heading + the failure heading (only one is ever in the live tree at a time), h2s are the two section headings, anchors are issues+skip, p is the claim-row seam + the failure line (a new tag family is loud)",
  );
  assert.equal((sp.match(/\.createElement\(/g) ?? []).length, 20, "the per-tag census sums to EVERY createElement call — no variable/dynamic tag smuggles a family past the census");
  assert.equal((sp.match(/\.appendChild\(/g) ?? []).length, 19, "every tree edge is counted (an extra append is a new surface node — census edit or red)");
  assert.equal((sp.match(/\.body\.appendChild\(/g) ?? []).length, 1, "exactly ONE page mount ever: the root overlay (the failure block swaps CONTENT inside the root — it never re-mounts the body)");
  assert.equal((sp.match(/\.body\.removeChild\(/g) ?? []).length, 2, "exactly two page-level removals: close() dismissal + removeCanvas (the boot catch's canvas handoff) — same-document, never a reload");
  assert.equal((sp.match(/\.addEventListener\(/g) ?? []).length, 3, "listener census: entry click, skip click, reload click — the whole interaction surface of the page");
  assert.equal((sp.match(/\.style\./g) ?? []).length, 33, "styling is per-element style writes ONLY — no class/stylesheet surface (what those writes SAY is bound by site-page.test.ts: the opaque fixed root law, the toCss colour law, the capped measure)");
  assert.equal((sp.match(/\.textContent/g) ?? []).length, 12, "every text write goes through textContent — never innerHTML — and the count makes a new text-bearing node a census edit");
  for (const banned of ["document", "window", "location", "localStorage", "navigator", "innerHTML", "insertAdjacentHTML", "querySelector", "classList", "cssText", "insertRule", "Date.now", "performance.now", "matchMedia", "fetch"]) {
    assert.ok(!sp.includes(banned), `site-page.ts code must not name ${banned} — the injected doc slice is the WHOLE DOM surface, the page reads NO storage (AD-16), never navigates (the skip link's reload/hook seam lives in the glue), and never reads wall-clock (AD-3: the probe is synchronous)`);
  }
});

// Story 3.13 (Rule 2, FOURTH allowed element module — modelled on the
// settings-ui/site-page legs above): the claim-check sheet's staging panel
// is the element module the WCAG posture (UX-DR23) forces real elements for
// — a labelled text input and button targets are unservable on workbench's
// painted canvas. The allowance is pinned exactly as narrow on stripped
// code: a per-tag createElement census summing to every call (TWO "a" sites
// — the mounted download label, whose click rides the download seam, and
// the blob anchor that carries the only href), the sheet mounts the body
// exactly ONCE and dismisses with the ONE removal (same-document, never a
// reload — the AC8 stay-assert's anchor never moves), four listeners total
// (download, send, watch, close), and NO host global, device store,
// navigation primitive, wall-clock, Blob/URL global (the download seams are
// injected), or fetch in the code at all — the bundle's ONE POST site lives
// in core/report.ts (the sealed census stays at 1; witness: planting fetch
// here reds the ban leg, and the sealed-check exception count would grow).
test("3.13 claim-check.ts's DOM surface is exactly the pinned allowlist: per-tag createElement census (two a-sites, one href), one body mount + one removal, four listeners, and no host global/store/navigation/wall-clock/blob-global/fetch in code", () => {
  const cc = strip(readFileSync(path.join(REPO, "core", "claim-check.ts"), "utf8"));
  const census: Record<string, number> = {};
  for (const m of cc.matchAll(/\.createElement\("([a-z0-9]+)"\)/g)) census[m[1]] = (census[m[1]] ?? 0) + 1;
  assert.deepEqual(
    census,
    { div: 2, h2: 1, p: 2, a: 2, label: 1, input: 1, button: 3 },
    "the element families the sheet may grow, exactly — divs are the root + the actions row, h2 is the panel heading, p is the static stub + the staged line, anchors are the download label + the blob anchor (the one href), the label/input pair is the optional note, buttons are send/watch/close (a new tag family is a loud census edit)",
  );
  assert.equal((cc.match(/\.createElement\(/g) ?? []).length, 12, "the per-tag census sums to EVERY createElement call — no variable/dynamic tag smuggles a family past the census");
  assert.equal((cc.match(/\.appendChild\(/g) ?? []).length, 11, "every tree edge is counted (an extra append is a new surface node — census edit or red)");
  assert.equal((cc.match(/\.body\.appendChild\(/g) ?? []).length, 1, "exactly ONE page mount ever: the sheet root (a re-open rebuilds inside the one mount law — the sheet never stacks)");
  assert.equal((cc.match(/\.body\.removeChild\(/g) ?? []).length, 1, "close() is the single page-level removal — same-document dismissal, never a reload (AC8: the page never navigates)");
  assert.equal((cc.match(/\.addEventListener\(/g) ?? []).length, 4, "listener census: download, send, watch, close — the whole DOM interaction surface of the sheet (the E verb is consumed in the SERVICE, never by a fifth listener)");
  assert.equal((cc.match(/\.style\./g) ?? []).length, 29, "styling is per-element style writes ONLY — no class/stylesheet surface (what those writes SAY is bound by claim-check.test.ts: the toCss token colour law and the authored-membership law)");
  assert.equal((cc.match(/\.textContent/g) ?? []).length, 9, "every text write is a CLAIM_CHECK_* constant or stagedText() — never innerHTML, never the note (the AC2(iii)/AC3(ii) source-pins live in claim-check.test.ts)");
  for (const banned of ["document", "window", "location", "localStorage", "navigator", "innerHTML", "insertAdjacentHTML", "querySelector", "classList", "cssText", "insertRule", "Date.now", "performance.now", "matchMedia", "fetch", "new Blob", "URL."]) {
    assert.ok(!cc.includes(banned), `claim-check.ts code must not name ${banned} — the injected doc slice is the WHOLE DOM surface, the fixture reads NO device store (the ring handle is injected, AD-16), never navigates, never reads wall-clock, and owns NO fetch/Blob/URL global (the ONE POST site is core/report.ts; the blob/object-URL seams are injected)`);
  }
});

// Story 1.5: the game's presentation half is DOM-free like the room painters
// — the kernel hands it a canvas (injected makeCanvas), it never grows one,
// and it never reaches for any other browser surface (AD-2/AD-11). The scan
// covers EVERY presentation source file, not just the entry adapter: a
// second presentation module (sprites.js) is equally inside the ban.
test("the game presentation half is DOM-free: every presentation source paints on the kernel's injected canvas only", () => {
  const presDir = path.join(REPO, "games", "moon-patrol", "presentation");
  const sources = readdirSync(presDir).filter((f) => f.endsWith(".js") && !f.endsWith(".test.js"));
  assert.deepEqual(sources, ["adapter.js", "sprites.js"], "the presentation half's non-test sources are exactly adapter + sprites (a new presentation file enters this scan)");
  for (const file of sources) {
    const src = readFileSync(path.join(presDir, file), "utf8");
    for (const banned of ["document.", "window.", "localStorage", "navigator.", "createElement", "style."]) {
      assert.ok(!src.includes(banned), `games/moon-patrol/presentation/${file} must not touch ${banned}`);
    }
  }
});

// Story 1.8 (AD-16): the device store has ONE owner in core — core/storage.ts
// — and no games source names storage, identity, or the table at all (the
// sim never sees it; the score zone reaches the game cabinet only through
// the presentation-side zone records the glue composes). Scans read CODE
// (comments stripped) so a module can document a ban it enforces without
// tripping the scan.
test("1.8 single storage owner: only core/storage.ts touches the device store, and no games source names storage/identity at all (AD-16)", () => {
  const coreSources = walk(path.join(REPO, "core"), ".ts");
  assert.ok(coreSources.length >= 10, "the core tree exists to scan (a moved/deleted module would silently shrink this scan)");
  const owners = coreSources
    .filter((f) => strip(readFileSync(f, "utf8")).includes("localStorage"))
    .map((f) => path.relative(REPO, f).replace(/\\/g, "/"));
  assert.deepEqual(owners, ["core/storage.ts"], "core/storage.ts is the ONLY core module that touches the device store — the glue, room, input, seat, scheduler, and contract stay store-blind");

  const gamesSources = walk(path.join(REPO, "games"), ".js");
  // 3.10 re-anchor (9 -> 8); Story 3.9 re-anchor (8 -> 13): galaga adds
  // sim rng/world/autoplay/index + its adapter (the provenance scan counts
  // all .js — re-anchored at its own leg).
  assert.equal(gamesSources.length, 13, "the games tree has exactly 13 non-test sources to scan (the provenance scan counts all .js files) — a new game file automatically enters this ban list");
  // Story 3.10 split (spec line 69: the score table is read "via the Core
  // storage service from the adapter, never the sim"): the presentation half
  // LEGITIMATELY names the service seam — adapter.js imports core/storage.ts
  // and calls rowsFor() through the injected StoragePort (a deviation —
  // third widening of this leg, recorded in the report; AD-2/AD-16: only
  // Core ever touches the device store, the adapter only ever its service).
  // The sim half keeps the FULL set — the table still never reaches it.
  // Story 3.9 (Game #2): the seam is per-game, not per-moon-patrol — every
  // games/<id>/presentation directory is the service-seam half; a presentation
  // file for a game that has none would take the FULL (sim) set and red.
  const presDirs = new Set(
    readdirSync(path.join(REPO, "games"), { withFileTypes: true })
      .filter((d) => d.isDirectory()) // games/ holds a .gitkeep besides the game dirs
      .map((d) => path.join(REPO, "games", d.name, "presentation"))
      .filter((p) => existsSync(p)),
  );
  for (const file of gamesSources) {
    const src = strip(readFileSync(file, "utf8"));
    const banned = presDirs.has(path.dirname(file))
      ? ["localStorage", "arcade.visitor", "arcade.pb", "visitorId"]
      : ["localStorage", "arcade.visitor", "arcade.pb", "visitorId", "rowsFor", "storage."];
    for (const b of banned) {
      assert.ok(!src.includes(b), `games/${path.relative(path.join(REPO, "games"), file)} must not name ${b} — the table never reaches the game halves (AD-16; the presentation seam is the storage SERVICE, owned by Core)`);
    }
  }
});

// Story 1.10 (DW-11, AD-24): the IN-VIEW half of the no-UI law — the camera
// is never a content host. Source-text tier (Epic 1's recorded verification
// arrangement for the main glue; the executed-host tier is the 3-2/3-15
// browser harness, DW-12/DW-15 re-owned at the burn-down gate): the camera
// references surviving in core/main.ts code ride an allowlist — the six
// forms 1.9 shipped PLUS 2.3's two read-only haze pose reads PLUS 2.4's
// fov scalar set (the Settings FOV row lands on the camera's own
// projection STATE — state, never a content host) (the glow ramp
// MEASURES the camera pose the frame just wrote from player state; reading
// a pose is not hosting content — the host forms stay banned and the
// statement-level allowlist still reddens any new FORM), checked per
// `;`-delimited statement so an allowed
// line smuggles no second use — every `camera.add`/`camera.attach` FORM
// (chain, subscript, dotted prefix) appears nowhere in
// core non-test code, and the pose/room modules (core/room/*.ts, entry.ts,
// player.ts) stay camera-blind. A planted `camera.add(crosshairMesh)` in
// main.ts reds the allowlist leg (and the ban leg); a `camera` name added
// to a pose module's code reds the camera-blind leg; a plain `scene.add`
// stays green — the room may grow meshes, the camera may not.
test("the camera never hosts content: main.ts camera refs ride the allowlist, camera.add/attach appear nowhere in core non-test code, and pose/room modules stay camera-blind (DW-11, AD-24)", () => {
  const cameraRef = /(^|[^\w$])camera(?![\w$])/;
  const allowForms: Array<[string, RegExp]> = [
    ["construction", /^const camera = new THREE\.PerspectiveCamera\(/],
    ["rotation.order", /^camera\.rotation\.order = "YXZ"$/],
    // Story 3.6 (DW-77): the view branch adds its OWN position/rotation
    // pair — the SAME surviving forms (a pose write from seat tick state,
    // never a new FORM, never a host); the census count below re-anchors
    // 4 -> 6, and the pair stays banned as a FORM the moment it is anything
    // else (the segment-level scan reddens smuggled uses).
    ["pose sets", /^camera\.(position|rotation)\.set\(/],
    ["aspect", /^camera\.aspect = /],
    ["updateProjectionMatrix", /^camera\.updateProjectionMatrix\(\)$/],
    // 2.4 (matrix: Slider-commit live apply): the FOV row writes the
    // camera's OWN projection scalar, then updates the matrix — camera
    // STATE, not content on the camera (the host-form ban below still
    // reddens anything parented to it; no game ever sees this write).
    ["fov set (2.4)", /^camera\.fov = /],
    ["render(scene, camera)", /renderer\.render\(scene, camera\)$/],
    // 2.3 (AC1): the haze law measures distance FROM the camera pose this
    // frame wrote from player tick state. A READ, per statement — no
    // content may ever hang off the camera (the host-form ban below holds),
    // and the pose/room modules stay camera-blind (the third leg): the
    // camera's pose enters the law here, at the glue, nowhere else.
    ["pose reads (2.3 haze)", /^const d[xz] = camera\.position\.[xz] - rig\.center\.[xz]$/],
  ];
  const counts: Record<string, number> = {};
  // Segment-level: every `;`-delimited statement that names the camera
  // must stand on its own as one of the six forms — a second camera use
  // smuggled onto an allowed line (`camera.aspect = 1; camera.add(m)`)
  // is its own segment and gets no pass.
  for (const raw of strip(readFileSync(path.join(REPO, "core", "main.ts"), "utf8")).split("\n")) {
    if (!cameraRef.test(raw)) continue;
    for (const seg of raw.split(";")) {
      const stmt = seg.trim();
      if (!cameraRef.test(stmt)) continue;
      const hit = allowForms.find(([, re]) => re.test(stmt));
      assert.ok(hit, `core/main.ts camera statement is not on the allowlist: "${stmt}" — the camera never hosts content (AD-24)`);
      counts[hit[0]] = (counts[hit[0]] ?? 0) + 1;
    }
  }
  assert.deepEqual(
    counts,
    // 3.6 re-anchor (DW-77 view branch): the standing branch's two pose
    // writes, the seated view branch's two, AND the entry-dolly branch's
    // two — six position/rotation .set statements in total, never a new
    // FORM (mutation: delete either
    // view-branch line in main.ts and this census reddens on the count;
    // smuggle any other camera FORM onto a line and the segment scan
    // reddens on the allowlist leg).
    { construction: 1, "rotation.order": 1, "pose sets": 6, aspect: 1, updateProjectionMatrix: 2, "fov set (2.4)": 1, "render(scene, camera)": 1, "pose reads (2.3 haze)": 2 },
    "the six surviving 1.9 camera forms, 2.3's two READ-ONLY haze pose reads, and 2.4's fov set + its second projection update are ALL the camera ever does in the glue — no new FORM may join silently (host forms stay banned in the leg below)",
  );

  // The host-call FORMS, not the two spellings: dot, optional chain, and
  // string/template subscript, each also reached through a dotted prefix
  // (`ctx.camera.add(...)`).
  const camHost = /(^|[^\w$])camera\s*(?:\?\.|\.)\s*(?:add|attach)\s*\(|(^|[^\w$])camera\s*\[\s*['"`](?:add|attach)['"`]\s*\]/g;
  for (const file of walk(path.join(REPO, "core"), ".ts")) {
    const src = strip(readFileSync(file, "utf8"));
    const bad = src.match(camHost);
    assert.ok(!bad, `${path.relative(REPO, file)} must not host content on the camera (${bad?.[0]}) — a camera-parented mesh would ride the view (AD-24)`);
  }

  // Recursive (like the camHost walk above): a room module placed in a
  // subdirectory must not escape the camera-blind law.
  const blind: string[] = walk(path.join(REPO, "core", "room"), ".ts");
  blind.push(path.join(REPO, "core", "entry.ts"), path.join(REPO, "core", "player.ts"));
  for (const file of blind) {
    assert.ok(!cameraRef.test(strip(readFileSync(file, "utf8"))), `${path.relative(REPO, file)} must stay camera-blind — pose and room data never name the camera (DW-11)`);
  }
});

// Story 3.10 re-anchor (AC1/AC5 Verification pins, re-anchored to their
// retired subject): the vendored Story 1.5 wrap's provenance scan retires
// WITH the wrap (spec AC7 allow-list names this file exactly for this).
// Zero tolerance (witness 6: "copy a vendored wrap file back under
// games/moon-patrol/sim/ -> the re-anchored scan RED, zero sha-bearing
// files"): NO file under games/** — source, test, manifest, rules, asset —
// may contain the old vendoring provenance sha or a PROVISIONAL marker.
// core/contract/wrapper.ts keeps its PROVISIONAL leg (it stays provisional
// — the spec's stay-green list names it).
test("the reimplemented games tree carries NO vendored provenance sha and NO PROVISIONAL marker (re-anchored AC1/AC5 zero-tolerance scan)", () => {
  const VENDORED_SHA = "49c351910af742a86cf97987bc474bb4d7d8da40";
  const gamesDir = path.join(REPO, "games");
  const walkAll = (dir: string): string[] => {
    const files: string[] = [];
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) files.push(...walkAll(full));
      else files.push(full);
    }
    return files;
  };
  const all = walkAll(gamesDir);
  // The shape pin survives the rewrite; Story 3.9 re-anchors 15 -> 23:
  // galaga joins with 5 sources (rng/world/autoplay/index + adapter) and
  // 3 test files (autoplay/index at the plan stage, adapter with the
  // review-pass pin of the presentation half) — every one of them inside
  // this zero-tolerance scan.
  assert.equal(all.filter((f) => f.endsWith(".js")).length, 23, "the games tree still holds exactly 23 .js files (13 sources + 10 tests) — a new games file automatically enters this scan");
  for (const file of all) {
    const src = readFileSync(file, "utf8");
    const rel = path.relative(REPO, file);
    assert.ok(!src.includes(VENDORED_SHA), `${rel} must NOT carry the vendored provenance sha — the wrap is gone (witness 6: copy a wrap file back and this scan REDS)`);
    assert.ok(!src.includes("PROVISIONAL"), `${rel} must NOT carry a PROVISIONAL marker — the game's provisional seams retired with the wrap (AD-14 closed at the game tier)`);
  }
  assert.ok(
    readFileSync(path.join(REPO, "core", "contract", "wrapper.ts"), "utf8").includes("PROVISIONAL"),
    "core/contract/wrapper.ts STILL carries the PROVISIONAL marker (the stay-green list: the wrapper stays provisional; only the GAME's seams retired) — mutation: strip it there and this leg REDS",
  );
});

test("dev serve (real HTTP): the served body is unchanged, the 1.2 shell modules resolve", async () => {
  const server = await createServer({
    configFile: CONFIG,
    root: REPO,
    logLevel: "error",
    server: { host: "127.0.0.1", port: DEV_PORT, strictPort: true },
  });
  try {
    await server.listen();
    const page = await fetch(`http://127.0.0.1:${DEV_PORT}/`);
    assert.equal(page.status, 200);
    const html = await page.text();
    const tags = [...bodyInner(html).matchAll(/<([a-zA-Z][a-zA-Z0-9-]*)/g)].map((m) => m[1]);
    assert.deepEqual(tags, ["script"], "served DOM grows nothing beyond the entry script");

    for (const moduleUrl of [
      "/core/main.ts",
      "/core/containment.ts",
      "/core/player.ts",
      "/core/input/index.ts",
      "/core/room/collision-volumes.ts",
      "/core/room/cabinets.ts",
      "/core/room/slot-config.ts",
      "/core/room/zones.ts",
      "/core/room/signage.ts",
      "/core/room/tokens.ts",
      "/core/room/scene.ts",
      "/core/room/surfaces.ts",
      "/core/seat.ts",
      "/core/patrons/scheduler.ts",
      "/core/patrons/presenter.ts",
      "/core/storage.ts",
      "/core/settings.ts",
      "/core/settings-ui.ts",
      "/core/site-page.ts",
      "/core/entry.ts",
      "/core/workbench.ts",
      "/core/room/door.ts",
      // 3.13 additive: the claim-check pair and the ONE report client
      // resolve in the dev graph (the sheet module is the FOURTH element
      // module; report.ts owns the bundle's single fetch site).
      "/core/room/claim-check.ts",
      "/core/claim-check.ts",
      "/core/report.ts",
      "/generated/game-registry.ts",
      "/games/moon-patrol/presentation/adapter.js",
    ]) {
      const res = await fetch(`http://127.0.0.1:${DEV_PORT}${moduleUrl}`);
      assert.equal(res.status, 200, `${moduleUrl} resolves in the dev graph`);
    }
    const entry = await (await fetch(`http://127.0.0.1:${DEV_PORT}/core/main.ts`)).text();
    assert.ok(entry.includes("createInputService"), "the entry wires the input service");
    assert.ok(entry.includes("createPlayerController"), "the entry wires the player controller");
    assert.ok(entry.includes("addSystem"), "the player runs as a kernel system in the tick");
  } finally {
    await server.close();
  }
});

// DW-66 (Story 2.8): the old naive chain cut at ANY "//" — including inside
// a literal — so a banned token planted after "//" inside a string was
// invisible to the strip-consuming scans (the ones reading
// strip(src).includes(token)). The shared string-aware strip is the fix;
// this leg pins the semantics against the exact includes()-ban scan shape,
// and reverting strip() to the naive chain reddens the first assert.
test("DW-66: a banned token after // INSIDE a string literal or template text is SEEN by the scan; the same token inside a real comment stays invisible; literals keep their layout", () => {
  const planted =
    'const banner = "https://example.com// localStorage the planted token";\n' +
    "const tpl = `walk // past the door and localStorage again`;\n" +
    "// localStorage — a real comment, invisible to the scan\n";
  const out = strip(planted);
  assert.ok(out.includes('const banner = "https://example.com// localStorage the planted token";'), "the string literal survives stripping VERBATIM — a naive chain would cut at https:// and erase the planted token (the DW-66 blind spot)");
  assert.ok(out.includes("walk // past the door and localStorage again"), "template text containing // survives stripping (matrix: backtick text containing //)");
  assert.ok(!out.includes("localStorage — a real comment"), "the real comment's copy is removed — a module may document a ban without tripping the scan");
  assert.equal(out.split("\n").length, planted.split("\n").length, "line layout survives (comment spans blanked, not deleted) so citing scans keep their positions");
  const block = strip("/* localStorage in a block\ncomment spanning lines */\nconst q = 1;\n");
  assert.ok(!block.includes("localStorage"), "a multi-line comment is removed entirely — comment spans only, never a literal");
  assert.equal(block.split("\n").length, 4, "block-comment newlines are preserved — every later line keeps its byte position");
});

// QA (Story 2.8): DW-66 rides the SAME substitution-frame walk as the
// import gate — the DW-66 leg above plants tokens around templates that
// carry NO substitution, so nothing pinned that the walk stays aligned for
// what follows a `${}`-bearing template (the toCss shape plus an
// object-literal substitution that exercises the frame's brace-depth
// counting). A planted token after `//` inside a later string literal must
// stay SEEN, and a REAL comment after the templates must still be removed.
// Mutation: delete the CloseBrace-at-depth-0 reScanTemplateToken handling
// in ci/scan-support.mjs (the DW-46 law, restated) — the closing backtick
// opens the bogus literal that swallows the rest of the file, the comment
// never becomes comment trivia, and its copy SURVIVES (leg red; the DW-46
// gate legs red with it, as the story already recorded).
test("QA (DW-66 x DW-46): the strip stays correct AFTER ${}-bearing templates — brace-depth substitutions keep comment detection aligned", () => {
  const planted =
    "export function toCss(hex: number): string {\n" +
    '  return `#${hex.toString(16).padStart(6, "0")}`;\n' +
    "}\n" +
    "const label = `x${ {o: 1} }y`;\n" +
    'const banner = "https://example.com// localStorage planted inside the literal";\n' +
    "// localStorage — a real comment after the templates, invisible to the scan\n";
  const out = strip(planted);
  assert.ok(
    out.includes('const banner = "https://example.com// localStorage planted inside the literal";'),
    "the literal after the templates survives stripping VERBATIM — the substitutions must not blind the walk",
  );
  assert.ok(
    !out.includes("a real comment after the templates"),
    "the comment after the `${}` templates is still REMOVED — comment detection rides the substitution-frame walk (the DW-46 law)",
  );
  assert.equal(out.split("\n").length, planted.split("\n").length, "line layout survives — citing scans keep their positions");
});

// QA (Story 3.2, DW-73): the matrix says the desync goes loud through
// EITHER scan-support consumer — ci/depcheck.test.ts pins the
// moduleSpecifiers side; the stripComments side had no pin of its own (the
// strip legs above all walk sources that stay balanced). An unclosed
// substitution frame must throw through stripComments — a strip over a
// silently truncated token stream would hide planted tokens from every
// strip-CONSUMING census in this file (mutation: return frames.length at
// EOF in ci/scan-support.mjs's forEachToken instead of throwing and this
// strip returns the truncated output instead of throwing — red here).
test("QA (DW-73): stripComments fails LOUD on an unclosed substitution frame (the second consumer)", () => {
  assert.throws(
    () => strip("const s = `${ {a:1 `;\n// localStorage after the desync\n"),
    (err: unknown) => err instanceof ScannerDesyncError && typeof err.desyncPos === "number",
    "ScannerDesyncError citing the unclosed frame's position (matrix: the scan never silently drops tokens after the desync)",
  );
});
