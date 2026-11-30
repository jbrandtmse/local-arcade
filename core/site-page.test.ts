// Story 2.5 fake-doc tier for core/site-page.ts: the AC1 page tree (entry
// control, controls list, six-sentence disclosure block, issues anchor,
// skip anchor), the verbatim copy law (the six sentences byte-verbatim from
// the epic AC, the UX-DR15 line, the IMPORTED workbench constants inside
// the failure block — one vocabulary home), probe3d's boolean legs
// (truthy/null/undefined/throwing getContext, throwaway canvas created
// exactly once and never appended), handler wiring (entry/skip/reload
// with exactly-one-listener semantics and the skip link's preventDefault),
// the dismissal law (one body removal, idempotent, failure state never
// dismisses), and the two negative laws: AC4 (colours only via toCss —
// zero hex literals; plain workbench voice, no era/marketing vocabulary;
// the heading is "The arcade", no OQ-9 name) and AC5 (CLAIM_ROWS empty +
// a negative vocabulary census over the module's string literals — this
// story ships the absence, 2.6 writes the claim through the seam).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  CANVAS_LABEL,
  CLAIM_ROWS,
  CONTROLS_ROWS,
  DISCLOSURE_ROWS,
  ENTRY_LABEL,
  ISSUES_LABEL,
  ISSUES_URL,
  SITE_CONTROLS_HEADING,
  SITE_DEMAND_HEADING,
  SITE_HEADING,
  SKIP_LABEL,
  THREE_D_SUPPORT_LINE,
  mountSitePage,
  probe3d,
  type SitePageDoc,
} from "./site-page.ts";
import { SETTINGS_HIT_TARGET } from "./settings-ui.ts";
import { WORKBENCH_ACTION, WORKBENCH_HEADING } from "./workbench.ts";
import { UI_SURFACE, UI_TEXT, toCss } from "./room/tokens.ts";
import { stripComments } from "../ci/scan-support.mjs";

const REPO = path.resolve(import.meta.dirname, "..");

// DW-66 (Story 2.8): the module scans strip comments via the SHARED
// string-aware walk (ci/scan-support.mjs) — the old replace-chain cut at any
// "//", including inside string/template literals, hiding planted tokens.
// The census patterns live at module scope so the real-code leg and the
// DW-66 planted-literal leg read the SAME rule.
const CODE_CENSUS_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/welcome|amazing|\bepic\b|\bfun\b|exciting|classic|retro|nostalg|legendary|ultimate|discover|explore|experience|80s/, 'the page voice stays plain declarative workbench copy — no era-styled or marketing vocabulary anywhere in the module code'],
  [/non-sighted|sighted|blind|accessib|screen reader|\beyes?\b|completion|completable/, "AC5's negative law: no accessibility/non-sighted-completion claim anywhere in the page module (2.6 writes the verdict through CLAIM_ROWS; this story ships the absence)"],
];
// DW-66 (Story 2.8): the AC4 colour-literal law, lifted to module scope so
// the real-code leg and the DW-66 planted-literal leg read the SAME regexes
// (a hand-copied pattern would drift against the law it pins — DW-33's class).
const COLOR_LITERAL_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/0x[0-9a-fA-F]/, "zero 0x hex literals — tokens.ts owns every hex (the hue-set guard's law extended to the third element module)"],
  [/#[0-9a-fA-F]{3,}\b/, "and zero CSS-colour literals"],
];

// --- the fake recorder (settings-ui.test.ts idiom) --------------------------

class FakeElement {
  tag: string;
  children: FakeElement[] = [];
  attrs = new Map<string, string>();
  style: Record<string, string> = {};
  handlers = new Map<string, Array<(event?: unknown) => void>>();
  textContent: string | null = null;

  constructor(tag: string) {
    this.tag = tag;
  }
  setAttribute(name: string, value: string): void {
    this.attrs.set(name, value);
  }
  getAttribute(name: string): string | null {
    return this.attrs.get(name) ?? null;
  }
  appendChild(node: FakeElement): FakeElement {
    this.children.push(node);
    return node;
  }
  removeChild(node: FakeElement): FakeElement {
    const at = this.children.indexOf(node);
    if (at < 0) throw new Error(`removeChild: ${node.tag} is not a child`);
    this.children.splice(at, 1);
    return node;
  }
  addEventListener(type: string, handler: (event?: unknown) => void): void {
    const list = this.handlers.get(type) ?? [];
    list.push(handler);
    this.handlers.set(type, list);
  }
  listenerCount(type: string): number {
    return this.handlers.get(type)?.length ?? 0;
  }
  fire(type: string, event?: unknown): void {
    for (const handler of this.handlers.get(type) ?? []) handler(event);
  }
}

function fakeDoc(): { doc: SitePageDoc; body: FakeElement; appended: FakeElement[]; removed: FakeElement[] } {
  const body = new FakeElement("body");
  const appended: FakeElement[] = [];
  const removed: FakeElement[] = [];
  const doc = {
    body: {
      appendChild: (node: FakeElement) => {
        appended.push(node);
        return body.appendChild(node);
      },
      removeChild: (node: FakeElement) => {
        removed.push(node);
        return body.removeChild(node);
      },
    },
    createElement: (tag: string) => new FakeElement(tag),
  };
  return { doc: doc as unknown as SitePageDoc, body, appended, removed };
}

function mountFake(): { page: ReturnType<typeof mountSitePage> } & ReturnType<typeof fakeDoc> {
  const env = fakeDoc();
  const page = mountSitePage(env.doc, { onEnter: () => {}, onSettings: () => {}, onReload: () => {} });
  return { page, ...env };
}

function all(el: FakeElement): FakeElement[] {
  return [el, ...el.children.flatMap(all)];
}
function byTag(root: FakeElement, tag: string): FakeElement[] {
  return all(root).filter((n) => n.tag === tag);
}
function byAttr(root: FakeElement, name: string, value: string): FakeElement[] {
  return all(root).filter((n) => n.attrs.get(name) === value);
}

// --- AC1: the page tree -----------------------------------------------------

test("Story 2.5 (AC1/UX-DR15): the mounted page carries the entry control, the controls list, the six-sentence disclosure block, the issues anchor at the exported URL, and the skip anchor — one body append, mounted first", () => {
  const { page, appended } = mountFake();
  assert.equal(page.state(), "open", "a fresh mount is open until the entry control dismisses it");
  assert.equal(appended.length, 1, "exactly one body append: the page root — mounted FIRST in DOM order so every later surface (canvas, vignette, panel) paints above it");
  const root = appended[0]!;
  assert.equal(root.attrs.get("data-page"), "site", "the page root is identifiable in the body record");

  const entry = byAttr(root, "data-entry", "enter");
  assert.equal(entry.length, 1, "exactly one entry control");
  assert.equal(entry[0]!.tag, "button", "a real <button> (WCAG posture inherited from settings-ui)");
  assert.equal(entry[0]!.textContent, ENTRY_LABEL);
  assert.equal(ENTRY_LABEL, "Enter", "authored constant pinned — plain declarative voice, owner veto is one line (Decided-in-stage 4)");
  assert.equal(entry[0]!.style.minHeight, SETTINGS_HIT_TARGET, "the entry control rides settings-ui's exported hit-target law — the inherited WCAG posture is pinned at this tier, not just claimed (mutation: drop the minHeight line in site-page.ts and this reddens)");

  const lists = byTag(root, "ul");
  assert.equal(lists.length, 2, "two lists: controls + disclosures");
  const controlsList = lists.find((l) => l.attrs.get("data-block") == null)!;
  assert.deepEqual(
    controlsList.children.map((li) => li.textContent),
    ["Move: W A S D", "Look: mouse", "Interact: E", "Exit: walk out the front door"],
    "the controls list names shipped behaviour only — WASD move, mouse look, E interact, and walking out the front door (all live since Epic 1/2.4); no future-state rows",
  );
  assert.deepEqual(CONTROLS_ROWS, ["Move: W A S D", "Look: mouse", "Interact: E", "Exit: walk out the front door"], "the exported rows ARE the rendered rows (2.6's seam renders verbatim; a row edit is loud here)");

  const demandList = byAttr(root, "data-block", "disclosures")[0]!;
  assert.deepEqual(
    demandList.children.map((li) => li.textContent),
    [
      "Needs a mouse and keyboard.",
      "First-person movement.",
      "Stereo sound is central.",
      "Bright moving lights.",
      "Desktop browser only.",
      "English only, v1.",
    ],
    "the six demand sentences BYTE-VERBATIM from the epic AC (mutation: reword one sentence anywhere in site-page.ts and this pin reddens — the epic's wording is the contract)",
  );
  assert.deepEqual(DISCLOSURE_ROWS, demandList.children.map((li) => li.textContent), "the rendered block rides the one exported constant");

  const anchors = byTag(root, "a");
  assert.equal(anchors.length, 2, "exactly two real anchors: issues + skip (real <a> elements keep the browser's native focus posture; Decided-in-stage 5)");
  const issues = anchors.find((a) => a.attrs.get("href") === ISSUES_URL)!;
  assert.ok(issues, "the issues link's href IS the exported ISSUES_URL constant (AC1)");
  assert.equal(ISSUES_URL, "https://github.com/jbrandtmse/local-arcade/issues", "AD-26 top-level navigation pinned to the repo origin's issues page (Decided-in-stage 3 — the most owner-visible string in the story; a repoint is a loud one-line edit)");
  assert.equal(issues.getAttribute("target"), null, "a plain same-tab anchor — no target attribute (AD-22 posture)");
  assert.equal(issues.textContent, ISSUES_LABEL);
  assert.equal(ISSUES_LABEL, "Report an issue", "one label for one constant (Decided-in-stage 4)");
  const skip = anchors.find((a) => a.attrs.get("href") === "#settings")!;
  assert.ok(skip, "the skip link carries the #settings href (the 2.4 deep-link state owns the view)");
  assert.equal(skip.textContent, SKIP_LABEL);
  assert.equal(SKIP_LABEL, "Skip to Settings");
  assert.equal(skip.listenerCount("click"), 1, "the skip link has its handler wired at mount");

  assert.equal(byAttr(root, "data-claim", "row").length, 0, "zero claim rows render (the CLAIM_ROWS seam is empty this story — AC5)");
  assert.equal(byTag(root, "h1").length, 1);
  assert.equal(byTag(root, "h1")[0]!.textContent, SITE_HEADING);
  assert.equal(SITE_HEADING, "The arcade", "no invented arcade name (OQ-9 deferred)");
  assert.deepEqual(byTag(root, "h2").map((h) => h.textContent), [SITE_CONTROLS_HEADING, SITE_DEMAND_HEADING], "two section headings: the controls list and the demand block");
  assert.equal(SITE_DEMAND_HEADING, "What this room needs", "plain declarative question-of-fact, not marketing");
});

// --- AC3: the failure block on the page --------------------------------------

test("Story 2.5 (AC3): showFailure replaces the page content with the failure block — the IMPORTED workbench constants + the UX-DR15 line + Reload, one block and one reload listener ever (idempotent)", () => {
  const { page, appended } = mountFake();
  page.showFailure();
  page.showFailure();
  assert.equal(page.state(), "failed");
  const root = appended[0]!;
  const failure = byAttr(root, "data-block", "failure");
  assert.equal(failure.length, 1, "showFailure is idempotent: one failure block ever (mutation: drop the state guard and a double handoff stacks two)");
  assert.equal(byTag(root, "h1").length, 1, "the failure page keeps exactly one document-level h1 — the heading hierarchy survives on the AT-critical error path (mutation: build the failure heading as h2 and this reddens)");
  const words = all(failure[0]!).map((n) => n.textContent).filter((t): t is string => t != null);
  assert.ok(words.includes(WORKBENCH_HEADING) && words.includes(THREE_D_SUPPORT_LINE) && words.includes(WORKBENCH_ACTION), "the Epic-1 panel's copy lives ON this page (Decided-in-stage 2: the panel content, not a new vocabulary)");
  assert.equal(WORKBENCH_HEADING, "The arcade didn't open.", "the failure heading IS the imported workbench constant's value — one vocabulary home (the page restates nothing)");
  assert.equal(WORKBENCH_ACTION, "Reload.", "the action rides the imported constant too");
  assert.equal(THREE_D_SUPPORT_LINE, "Needs a modern desktop browser with 3D support", "UX-DR15's pre-canvas sentence verbatim");
  assert.equal(byAttr(root, "data-entry", "enter").length, 0, "the AC1 content is REPLACED, not layered (the entry control is gone behind a failed boot)");
  assert.equal(byTag(root, "a").length, 0, "and so are the anchors — the failure block is the whole page");
  const reload = byAttr(root, "data-reload", "reload");
  assert.equal(reload.length, 1);
  assert.equal(reload[0]!.tag, "button");
  assert.equal(reload[0]!.style.minHeight, SETTINGS_HIT_TARGET, "the Reload button rides the same exported hit-target law as the entry control");
  assert.equal(reload[0]!.listenerCount("click"), 1, "exactly one reload listener (AC3's copy leg at the unit tier; the boot tier reads the same single-listener shape in the fake DOM)");
});

// --- handler wiring (exactly-once semantics) ---------------------------------

test("Story 2.5: handler wiring — one click listener per control; entry -> onEnter; skip -> preventDefault + onSettings (event-less safe); reload -> injected onReload, absent onReload must not throw", () => {
  const env = fakeDoc();
  const seen: string[] = [];
  let prevented = 0;
  const page = mountSitePage(env.doc, {
    onEnter: () => seen.push("enter"),
    onSettings: () => seen.push("settings"),
    onReload: () => seen.push("reload"),
  });
  const root = env.appended[0]!;
  const entry = byAttr(root, "data-entry", "enter")[0]!;
  assert.equal(entry.listenerCount("click"), 1, "exactly one handler on the entry control");
  entry.fire("click");
  const skip = byAttr(root, "href", "#settings")[0]!;
  skip.fire("click", { preventDefault: () => { prevented += 1; } });
  assert.equal(prevented, 1, "the skip link prevents the default hash jump — the URL never changes and the 2.4 deep-link state owns the view (never a reload, never a hash clear)");
  skip.fire("click");
  assert.deepEqual(seen, ["enter", "settings", "settings"], "the handler fires once per click and survives an event-less call (the module never assumes the host's event shape)");
  page.showFailure();
  const reload = byAttr(root, "data-reload", "reload")[0]!;
  reload.fire("click");
  assert.deepEqual(seen.slice(-1), ["reload"], "the failure block's Reload reaches the injected onReload (the module never names the navigation primitive itself — workbench's injected-reload idiom)");
  const bare = fakeDoc();
  const p2 = mountSitePage(bare.doc, { onEnter: () => {}, onSettings: () => {} });
  p2.showFailure();
  byAttr(bare.appended[0]!, "data-reload", "reload")[0]!.fire("click"); // no onReload wired: the click is a silent no-op, not a throw
});

// --- probe3d -----------------------------------------------------------------

test("Story 2.5 (AC3): probe3d is boolean-safe — truthy context true, null/undefined false, a throwing getContext false — and it creates the throwaway canvas exactly once per call and never touches the body", () => {
  const created: string[] = [];
  const probeDoc = (answer: unknown, throws = false) => ({
    createElement: (tag: string) => {
      created.push(tag);
      return {
        getContext: (): unknown => {
          if (throws) throw new Error("the context request itself throws");
          return answer;
        },
      };
    },
  });
  assert.equal(probe3d(probeDoc({ maxDrawingBufferSize: 16384 })), true, "a truthy webgl2 context answers supported");
  assert.equal(probe3d(probeDoc(null)), false, "a null context answers unsupported");
  assert.equal(probe3d(probeDoc(undefined)), false, "undefined answers unsupported (the == null floor, not a truthiness accident)");
  assert.equal(probe3d(probeDoc(null, true)), false, "a throwing getContext answers unsupported — a probe that throws would itself be a half-boot");
  assert.deepEqual(created, ["canvas", "canvas", "canvas", "canvas"], "one throwaway canvas per probe call, and the probe's doc slice has NO body at all — the canvas can never be appended (detection-before-canvas: the entry never half-loads)");
});

// --- dismissal law -----------------------------------------------------------

test("Story 2.5: dismissal is one body removal, idempotent; a failed page never dismisses (no room behind it); removeCanvas routes through the page's own single body removal", () => {
  const env = fakeDoc();
  const page = mountSitePage(env.doc, { onEnter: () => {}, onSettings: () => {} });
  const root = env.appended[0]!;
  page.close();
  assert.equal(page.state(), "closed");
  assert.deepEqual(env.removed, [root], "exactly one body.removeChild for the dismissal (mutation: remove the root another way and the boot tier's dismissal leg reddens)");
  assert.equal(env.body.children.length, 0, "the body is bare behind the dismissed page");
  page.close();
  assert.equal(env.removed.length, 1, "a second dismissal no-ops (the matrix's Entry-click idempotence; the entry control is gone anyway)");

  const failed = fakeDoc();
  const p2 = mountSitePage(failed.doc, { onEnter: () => {}, onSettings: () => {} });
  p2.showFailure();
  p2.close();
  assert.equal(p2.state(), "failed", "a failed page stays (there is no room to reveal)");
  assert.equal(failed.removed.length, 0, "close() never strips a failed page's root");
  const stray = new FakeElement("canvas");
  failed.body.appendChild(stray); // as the boot append would: the receipt only ever names an APPENDED canvas (the fake's removeChild throws on a stranger)
  p2.removeCanvas(stray);
  assert.deepEqual(failed.removed, [stray], "the boot catch's canvas receipt leaves through the page's own removeCanvas — the page owns the removals");

  // G2 (review): a DISMISSED page never resurrects an invisible failure block.
  // The shipped flow only reaches showFailure while open (boot is synchronous,
  // the entry click lands after), so this pins the state-machine edge directly.
  const dismissed = fakeDoc();
  const p3 = mountSitePage(dismissed.doc, { onEnter: () => {}, onSettings: () => {} });
  p3.close();
  assert.equal(p3.state(), "closed", "dismissed first");
  p3.showFailure();
  assert.equal(p3.state(), "closed", "mutation: loosen the showFailure guard to `if (state === \"failed\")` and a dismissed page flips to failed with a failure block attached to a DETACHED root (an invisible failure screen) — this pin reddens");
  assert.deepEqual(dismissed.removed, [dismissed.appended[0]!], "still exactly the one dismissal removal — showFailure added no body removal");
  assert.equal(byAttr(dismissed.appended[0]!, "data-block", "failure").length, 0, "the detached root's tree was never swapped for a failure block");
});

// --- AC4: style literals + the colour law ------------------------------------

test("Story 2.5 (AC4): the fixed opaque full-viewport UI_SURFACE root per the settings-ui idiom, and zero hex literals in the module — colours ride toCss(UI_*) only", () => {
  const { appended } = mountFake();
  const root = appended[0]!;
  assert.equal(root.style.position, "fixed", "the fixed-overlay root idiom (settings-ui.ts:380-396) — index.html's overflow:hidden would park a static page below the fold, unreachable");
  assert.equal(root.style.background, toCss(UI_SURFACE), "opaque full-viewport UI_SURFACE: the canvas is never glimpsed half-contexted");
  assert.equal(root.style.color, toCss(UI_TEXT));
  assert.equal(root.style.width, "100%");
  assert.equal(root.style.height, "100%");
  assert.equal(root.style.overflowY, "auto", "scrollable inside the viewport (the disclosure list must reach the bottom on a short window)");
  assert.equal(root.children[0]!.style.width, "min(680px, calc(100% - 48px))", "the 2.4 panel's 680px measure capped inside the root's 24px padding — a narrower desktop window reflows rather than forcing a horizontal scrollbar (mutation: plain \"680px\" and this pin reddens)");
  const code = stripComments(readFileSync(path.join(REPO, "core", "site-page.ts"), "utf8"));
  for (const [pattern, why] of COLOR_LITERAL_PATTERNS) {
    assert.ok(!pattern.test(code), why);
  }
});

// --- AC4 copy law + AC5 negative laws ----------------------------------------

test("Story 2.5 (AC4/AC5, negative laws): ASCII copy only; the module's string literals carry no era-styled/marketing vocabulary and no non-sighted-completion claim vocabulary; CLAIM_ROWS ships empty", () => {
  for (const copy of [...DISCLOSURE_ROWS, ...CONTROLS_ROWS, ...CLAIM_ROWS, SITE_HEADING, SITE_CONTROLS_HEADING, SITE_DEMAND_HEADING, ENTRY_LABEL, SKIP_LABEL, ISSUES_LABEL, ISSUES_URL, CANVAS_LABEL, THREE_D_SUPPORT_LINE]) {
    assert.ok(/^[\x20-\x7E]*$/.test(copy), `copy constants stay ASCII (Rule 14): "${copy}"`);
  }
  assert.equal(CLAIM_ROWS.length, 0, "AC5: the claim seam is EMPTY this story — 2.6's spike verdict writes it verbatim (mutation: seed one row and this pin + the census reddens)");
  // The census reads CODE (comments stripped — the module may DOCUMENT its
  // own honesty law without tripping it). Word-bounded stems: "function"
  // never trips \bfun\b, "interact" never trips \bera-stem\b, and a planted
  // claim sentence anywhere in code (not just in the exported rows) trips
  // it (the falsifiability half of AC5).
  const code = stripComments(readFileSync(path.join(REPO, "core", "site-page.ts"), "utf8")).toLowerCase();
  for (const [pattern, why] of CODE_CENSUS_PATTERNS) {
    const hit = code.match(pattern);
    assert.ok(!hit, `${why} (found "${hit?.[0]}")`);
  }
});

// --- the reload row: fresh boot re-mounts -------------------------------------

test("Story 2.5 (matrix Reload row): a fresh boot re-mounts the page — two mounts in one doc are independent controllers, zero page-state persistence", () => {
  const env = fakeDoc();
  const p1 = mountSitePage(env.doc, { onEnter: () => {}, onSettings: () => {} });
  const p2 = mountSitePage(env.doc, { onEnter: () => {}, onSettings: () => {} });
  assert.equal(env.appended.length, 2, "the reload re-creates the page DOM — disclosures always re-shown (nothing about the page survives a reload)");
  p1.close();
  assert.equal(p1.state(), "closed");
  assert.equal(p2.state(), "open", "each mount is its own controller — the second page is untouched by the first's dismissal");
});

// DW-66 (Story 2.8): the AC4/AC5 censuses used a replace-chain that cut at
// ANY "//" — inside a literal too — so a marketing/claim token (or a hex)
// planted after "//" inside a string or template was invisible to them. The
// shared string-aware strip is the fix; this leg pins it on the SAME
// pattern objects the real-code legs read. Reverting either chain to the
// naive form reddens this leg.
test("DW-66 (Story 2.8): the marketing/claim census is string-aware — a token planted after // INSIDE a string literal or template text is SEEN; the same token in a real comment stays invisible; a planted hex after // is seen too", () => {
  const planted =
    'const blurb = "https://example.com// amazing marketing after the double-slash";\n' +
    "const tpl = `era // text carrying a completion claim inside template`;\n" +
    "const hex = \"a url// suffix with 0xdeadbeef and #ff00ff planted\";\n" +
    "// amazing and completion belong to a real comment — invisible to the census\n";
  const out = stripComments(planted).toLowerCase();
  const marketing = out.match(CODE_CENSUS_PATTERNS[0][0]);
  assert.ok(marketing?.[0] === "amazing", "the marketing token after // INSIDE the string literal is SEEN — the naive chain cut at https:// and hid it (the DW-66 blind spot)");
  const claim = out.match(CODE_CENSUS_PATTERNS[1][0]);
  assert.ok(claim?.[0] === "completion", "the claim token in template text containing // survives stripping (matrix: backtick text containing //) and is SEEN");
  assert.ok(COLOR_LITERAL_PATTERNS[0][0].test(out), "the hex scan sees the planted 0x after // inside a literal (fixture red against the AC4 colour law)");
  assert.ok(COLOR_LITERAL_PATTERNS[1][0].test(out), "and the planted CSS colour");
  assert.ok(out.includes("// amazing marketing after the double-slash"), "the literal is kept VERBATIM — string-aware strip never cuts literals");
  const clean = stripComments("// amazing completion claim inside a line comment\n/* sighted eyes inside a block comment */\nconst ok = 1;\n").toLowerCase();
  for (const [pattern, why] of CODE_CENSUS_PATTERNS) {
    assert.ok(!pattern.test(clean), `a documented honesty law in a real COMMENT never trips the census (${why})`);
  }
});
