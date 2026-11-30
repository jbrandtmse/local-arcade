// Story 2.5 (AC1-AC5, UX-DR15/UX-DR22): the site page — the third allowed
// element module after workbench.ts (painted) and settings-ui.ts (marked
// up), same injected-doc idiom, same outside-fiction token fence. The page
// exists only PRE-entry and outside the fiction (AD-24 governs room
// surfaces, not this page; the 2.4 vignette carries the same posture note
// for the Epic-3 character-lint author). AD-26's top-level-navigation
// posture lands here too: the issues link is a plain same-tab <a href> —
// visitor navigation, never a bundle outbound call (AD-11/AD-18 untouched).
//
// The module's shape IS the law (no-ui-dom.test.ts pins it narrowly, on
// stripped code): a per-tag createElement census, exactly ONE body append
// (the page root — mounted FIRST in DOM order so every later surface,
// canvas, vignette and settings panel, paints above it), exactly TWO body
// removals (dismissal + the boot catch's canvas handoff), THREE listeners
// total (entry, skip, reload — the reload source is injected like
// workbench's, so the module never names the navigation primitive itself),
// and no host global, device store, storage read, or wall-clock call in the
// code at all (AD-16: the page reads NO storage; AD-3: no wall-clock — the
// probe is synchronous).
//
// Detection-before-canvas (AC3): probe3d() is the pre-canvas front end of
// the Epic-1 detection family (the boot catch + the entry stall checks) —
// a throwaway canvas whose webgl2 context is requested and DISCARDED,
// never appended. A null context, an undefined context, and a throwing
// getContext all answer false, so bootArcade() never runs and the entry
// never half-loads. The probe proves 3D SUPPORT (three 0.187's renderer
// floor), not speed — slowness on capable-but-weak hardware stays the
// shipped entry.ts slow-init/stall law's post-canvas coverage (frontmatter
// deferred item 2).
//
// Honesty law (AC5, UX-DR22): the page claims nothing it has not measured.
// CLAIM_ROWS ships EMPTY — Story 2.6's spike verdict writes its claim or
// disclaimer through that one data seam verbatim (the claim is NOT made
// here); this story pins the empty array and a negative vocabulary census
// over the module's string literals.
//
// Copy law (AC4): plain declarative workbench voice — the six demand
// sentences byte-verbatim from the epic AC (DISCLOSURE_ROWS), everything
// else authored constants pinned by site-page.test.ts. No era-styled
// chrome, no marketing, no invented arcade name (OQ-9). Colours ride
// toCss(UI_*) only — zero hex literals in this module; tokens.ts owns
// every hex.

import { SETTINGS_HIT_TARGET } from "./settings-ui.ts";
import type { SettingsDoc, SettingsEl } from "./settings-ui.ts";
import { WORKBENCH_ACTION, WORKBENCH_HEADING } from "./workbench.ts";
import { UI_ACCENT, UI_FOCUS, UI_MUTED, UI_SURFACE, UI_TEXT, toCss } from "./room/tokens.ts";

/** The page's only heading — the plain noun. The arcade's own name stays
 * unrevealed (OQ-9 deferred to the naming decision). */
export const SITE_HEADING = "The arcade";

/** The six demand sentences, BYTE-VERBATIM from the epic AC (UX-DR15's
 * plain declarative disclosure; the epic's wording is the contract — a
 * reword is a spec edit, not a copy taste). ASCII only (Rule 14). */
export const DISCLOSURE_ROWS: readonly string[] = [
  "Needs a mouse and keyboard.",
  "First-person movement.",
  "Stereo sound is central.",
  "Bright moving lights.",
  "Desktop browser only.",
  "English only, v1.",
];

/** Shipped behaviour only — every row names something that already works
 * (WASD move, mouse look, E interact, walking out the front door reaches
 * Settings since 2.4). No future-state rows. */
export const CONTROLS_ROWS: readonly string[] = [
  "Move: W A S D",
  "Look: mouse",
  "Interact: E",
  "Exit: walk out the front door",
];

/** Story 2.6's claim seam (UX-DR22): the non-sighted spike verdict writes
 * rows through THIS array verbatim — a claim on pass, a disclaimer on
 * fail. This story ships the negative law: the array is empty and the
 * page renders zero claim rows. */
export const CLAIM_ROWS: readonly string[] = [];

export const SITE_CONTROLS_HEADING = "Controls";
export const SITE_DEMAND_HEADING = "What this room needs";

export const ENTRY_LABEL = "Enter";
export const SKIP_LABEL = "Skip to Settings";

/** AD-26's top-level navigation: the repository's issues page as ONE
 * labelled constant (one-line owner-repointable; Decided-in-stage 3). A
 * plain same-tab <a href> — no target attribute, no scripted navigation
 * (the page itself never navigates, the visitor chooses). */
export const ISSUES_URL = "https://github.com/jbrandtmse/local-arcade/issues";
export const ISSUES_LABEL = "Report an issue";

/** AC2's assistive-tech entry name for the canvas (UX-DR22; role="img"
 * carries it — the room's rendered content is otherwise unexposed). The
 * label names the room and the Enter control (Decided-in-stage 7).
 * main.ts sets it on renderer.domElement via setAttribute at
 * construction; the boot shim's attribute recorder asserts it. */
export const CANVAS_LABEL = "The arcade room, first-person view. Use the Enter button to go in.";

/** UX-DR15's pre-canvas sentence, verbatim — the failure block's line when
 * the probe says there is no 3D support. The heading/action reuse the
 * shipped workbench constants (single vocabulary home, Decided-in-stage
 * 2): the Epic-1 panel lives ON this page pre-boot. */
export const THREE_D_SUPPORT_LINE = "Needs a modern desktop browser with 3D support";

/** The page lifecycle (the I/O matrix's spine): open until the entry
 * control dismisses it; failed once the probe or a boot throw replaced the
 * content with the failure block; closed after dismissal. */
export type SitePageState = "open" | "closed" | "failed";

export interface SitePageOptions {
  /** The entry control's click — the glue closes the page. The entry beat
   * was NEVER gated (Decided-in-stage 1): dismissal reveals a room already
   * live or reaching control (2.4's #settings-at-load posture). */
  onEnter: () => void;
  /** The skip link — the glue opens the SAME idempotent settings view the
   * #settings hash hook uses (never a reload, never a hash clear; the 2.4
   * BH-9 posture). */
  onSettings: () => void;
  /** The failure block's Reload — injected exactly like workbench's
   * onReload seam (the module never names the navigation primitive); the
   * glue wires the real one. */
  onReload?: () => void;
}

export interface SitePage {
  state(): SitePageState;
  /** Replaces the page's content with the failure block (AC3): the
   * workbench copy constants + the 3D-support line + Reload, rendered by
   * THIS module on THIS page. Idempotent — one failure block, one reload
   * listener, ever. */
  showFailure(): void;
  /** Dismisses the page (the entry control): exactly one body removal,
   * idempotent — a second dismissal no-ops. */
  close(): void;
  /** Hands an already-appended element — the boot catch's canvas receipt —
   * back through the page's own single body removal, so the body never
   * holds a stray canvas (the AC4 every-path law carried over). */
  removeCanvas(el: SettingsEl | Node): void;
}

/** The injected-doc slice: the settings-ui.ts family EXTENDED with the one
 * tag it lacks (Rule 2 — no third doc-type family is forked). The anchor
 * element rides the plain SettingsEl shape (href is an attribute, not a
 * widened member). */
export type SitePageDoc = SettingsDoc & {
  createElement(tag: "a"): SettingsEl;
};

/** The probe's element slice: a throwaway canvas is only ever asked for a
 * context — it is never styled, appended, or rendered. */
export interface ProbeCanvasEl {
  getContext(contextId: string): unknown;
}

export interface ProbeDoc {
  createElement(tag: "canvas"): ProbeCanvasEl;
}

/** Story 2.5 (AC3): the synchronous WebGL2 support floor — the three 0.187
 * renderer's own floor, asked BEFORE any renderer exists. null, undefined,
 * and a throwing getContext are all answered false (a probe that throws
 * would itself be a half-boot); the answer is always a boolean. */
export function probe3d(doc: ProbeDoc): boolean {
  try {
    return doc.createElement("canvas").getContext("webgl2") != null;
  } catch {
    return false;
  }
}

/** Story 2.5 (AC1/AC3): mount the site page — FIRST in DOM order, before
 * the renderer is ever constructed. The root is the fixed, opaque, full-
 * viewport outside-fiction overlay (the settings-ui.ts root idiom); the
 * content wrapper is what showFailure() swaps. */
export function mountSitePage(doc: SitePageDoc, opts: SitePageOptions): SitePage {
  let state: SitePageState = "open";

  const root = doc.createElement("div");
  root.setAttribute("data-page", "site");
  // The fixed-overlay idiom (settings-ui.ts:380-396): index.html fills the
  // viewport under `overflow: hidden`, so a static-flow page would sit
  // below the fold, unreachable. Opaque UI_SURFACE over the whole
  // viewport: the canvas is never glimpsed half-contexted, and the page
  // mounts FIRST so every later positioned surface paints above it
  // without a z-index ladder.
  root.style.position = "fixed";
  root.style.left = "0";
  root.style.top = "0";
  root.style.width = "100%";
  root.style.height = "100%";
  root.style.overflowY = "auto";
  root.style.background = toCss(UI_SURFACE);
  root.style.color = toCss(UI_TEXT);
  root.style.padding = "48px 24px 96px";

  const content = doc.createElement("div");
  // The 2.4 panel's 680px measure (same desktop-only posture), capped by
  // min() so a narrower desktop window reflows inside the root's 24px
  // padding instead of forcing a horizontal scrollbar — the cap rides the
  // existing SettingsStyle members (the family is settings-ui's, not
  // widened for this page).
  content.style.width = "min(680px, calc(100% - 48px))";

  const heading = doc.createElement("h1");
  heading.textContent = SITE_HEADING;
  content.appendChild(heading);

  // The entry control — a real <button> (WCAG posture inherited from
  // settings-ui: 24px-class hit target, focus-visible default, no custom
  // outline handling). Its click dismisses; the beat was never gated.
  const entry = doc.createElement("button");
  entry.setAttribute("type", "button");
  entry.setAttribute("data-entry", "enter");
  entry.textContent = ENTRY_LABEL;
  entry.style.minHeight = SETTINGS_HIT_TARGET;
  entry.style.padding = "10px 18px";
  entry.style.background = toCss(UI_ACCENT);
  entry.style.color = toCss(UI_SURFACE);
  entry.style.fontWeight = "600";
  entry.style.borderRadius = "6px";
  entry.style.cursor = "pointer";
  entry.addEventListener("click", () => opts.onEnter());
  content.appendChild(entry);

  const controls = doc.createElement("section");
  controls.setAttribute("role", "group");
  controls.setAttribute("aria-label", SITE_CONTROLS_HEADING);
  const controlsHeading = doc.createElement("h2");
  controlsHeading.textContent = SITE_CONTROLS_HEADING;
  controls.appendChild(controlsHeading);
  const controlsList = doc.createElement("ul");
  for (const row of CONTROLS_ROWS) {
    const item = doc.createElement("li");
    item.textContent = row;
    controlsList.appendChild(item);
  }
  controls.appendChild(controlsList);
  content.appendChild(controls);

  const demands = doc.createElement("section");
  demands.setAttribute("role", "group");
  demands.setAttribute("aria-label", SITE_DEMAND_HEADING);
  const demandsHeading = doc.createElement("h2");
  demandsHeading.textContent = SITE_DEMAND_HEADING;
  demands.appendChild(demandsHeading);
  const demandList = doc.createElement("ul");
  demandList.setAttribute("data-block", "disclosures");
  for (const row of DISCLOSURE_ROWS) {
    const item = doc.createElement("li");
    item.textContent = row;
    demandList.appendChild(item);
  }
  demands.appendChild(demandList);
  content.appendChild(demands);

  // The claim seam (AC5): each row renders as one plain paragraph,
  // verbatim. Empty today — Story 2.6 writes the rows through CLAIM_ROWS;
  // until then this loop renders nothing and the negative census holds.
  for (const row of CLAIM_ROWS) {
    const claim = doc.createElement("p");
    claim.setAttribute("data-claim", "row");
    claim.textContent = row;
    content.appendChild(claim);
  }

  // AD-26 top-level navigation: a plain same-tab <a href> (no target —
  // Decided-in-stage 5); the visitor's own navigation, never a scripted
  // one. Real anchor elements keep the browser's native focus/keyboard
  // posture (WCAG 2.2 AA inheritance, same as settings-ui).
  const issues = doc.createElement("a");
  issues.setAttribute("href", ISSUES_URL);
  issues.textContent = ISSUES_LABEL;
  issues.style.display = "block";
  issues.style.padding = "10px 18px";
  issues.style.color = toCss(UI_FOCUS);
  issues.style.cursor = "pointer";
  content.appendChild(issues);

  // The skip link: href="#settings" carries the same-document posture,
  // and the handler opens the SAME idempotent settings view the hash hook
  // uses — preventDefault keeps the URL hash untouched (a bare hash jump
  // would strand the page's scroll and re-render nothing; the 2.4 deep
  // link already owns this state).
  const skip = doc.createElement("a");
  skip.setAttribute("href", "#settings");
  skip.textContent = SKIP_LABEL;
  skip.style.display = "block";
  skip.style.padding = "10px 18px";
  skip.style.color = toCss(UI_FOCUS);
  skip.style.cursor = "pointer";
  skip.addEventListener("click", (event?: unknown) => {
    (event as { preventDefault?: () => void } | undefined)?.preventDefault?.();
    opts.onSettings();
  });
  content.appendChild(skip);

  root.appendChild(content);
  doc.body.appendChild(root);

  // The failure block (AC3): the Epic-1 panel's copy — IMPORTED
  // workbench constants, never restated (single vocabulary home) — plus
  // the UX-DR15 3D-support line and the Reload action. Lazily built: a
  // supported boot never grows these nodes, so the fresh-page census stays
  // the AC1 tree.
  function buildFailure(): SettingsEl {
    const failure = doc.createElement("div");
    failure.setAttribute("data-block", "failure");
    // The failure heading is the page's ONE h1 while it stands — content
    // (with the page heading) was just removed, and the error path is the
    // most AT-critical one: an h2-only document would collapse the
    // heading hierarchy exactly when the visitor needs the outline most.
    const failureHeading = doc.createElement("h1");
    failureHeading.textContent = WORKBENCH_HEADING;
    failure.appendChild(failureHeading);
    const supportLine = doc.createElement("p");
    supportLine.textContent = THREE_D_SUPPORT_LINE;
    supportLine.style.color = toCss(UI_MUTED);
    failure.appendChild(supportLine);
    const reload = doc.createElement("button");
    reload.setAttribute("type", "button");
    reload.setAttribute("data-reload", "reload");
    reload.textContent = WORKBENCH_ACTION;
    reload.style.minHeight = SETTINGS_HIT_TARGET;
    reload.style.padding = "10px 18px";
    reload.style.background = toCss(UI_ACCENT);
    reload.style.color = toCss(UI_SURFACE);
    reload.style.fontWeight = "600";
    reload.style.borderRadius = "6px";
    reload.style.cursor = "pointer";
    reload.addEventListener("click", () => opts.onReload?.());
    failure.appendChild(reload);
    return failure;
  }

  return {
    state: () => state,
    showFailure(): void {
      if (state !== "open") return; // idempotent, and a dismissed page never resurrects an invisible failure block
      state = "failed";
      root.removeChild(content);
      root.appendChild(buildFailure());
    },
    close(): void {
      if (state !== "open") return; // idempotent dismissal (matrix Entry-click row)
      state = "closed";
      doc.body.removeChild(root);
    },
    removeCanvas(el: SettingsEl | Node): void {
      doc.body.removeChild(el);
    },
  };
}
