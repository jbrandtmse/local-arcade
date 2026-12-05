// Story 3.13 (FR-18, CAP-13, AD-25@221, AD-26:227–235): the claim-check
// fixture SERVICE — the AD-25 tip-jar law in action: a room-owned fixture
// that OWNS its staging state (no manifest, no game cooperation,
// deterministic authored data), rides the PLACEMENT list for its per-Cabinet
// sheets, and speaks to the room only through injected plain-data slices
// (the 1.6 BusyGate idiom, AD-7/AD-16):
//
// - OFFER SET (Decided 1 / ruling 1): EXACTLY ring.currentRecording(gameId)
//   — newest SEALED row, never the in-progress tail (storage.ts:692–695);
//   null offers NOTHING (nothing-on-file staging, actions not staged);
//   mode-agnostic (attract/autoplay rows are offerable — reopen_if (f));
//   staleness is NOT an offer filter — a stale row still downloads and
//   submits (the ingest tags it), only watch-here refuses it (3.12 ruling 6).
//   The ring handle is INJECTED by main wiring — the fixture names no
//   device store (AD-16 single-owner scan stays byte-green).
// - ACTIONS (Decided 2): download (browser blob + object URL through
//   injected seams — never a device store), submit (the ONE report client
//   in core/report.ts — this file names NO fetch: the census stays at 1),
//   watch-here -> replay.enter ONLY (replay.ts:134; arcadeDebug.replay
//   stays the debug twin; --stale-ok/staleOk appears NOWHERE here or in any
//   room code — the visible messaging is REFUSAL-to-watch, 3.12 ruling 6).
// - FAILURE STAGING (AC2): submit NEVER throws out — a dead endpoint
//   (connection refused) or an HTTP refusal repaints the authored staged
//   variant "Couldn't send. Take the card with you." and the download
//   fallback stays live. Play never gates on the network.
// - THE NOTE: optional untrusted free text read from the staging's input
//   into the payload ONLY — this module never writes it to any surface
//   (AC3(ii)); the staged lines are CLAIM_CHECK_STAGED constants, never a
//   concatenation (the membership law in core/room/claim-check.ts).
// - THE E LAW (UX-DR18's single verb gains "offer the report"): interact()
//   is a CONSUMER of the press, not a replacement — it consumes the press
//   only (a) to dismiss an open sheet, and (b) at a FAULTED Cabinet whose
//   coin door is already OPEN: the misbehaving Cabinet's fiction (Story
//   3.13's own Given, epics.md:759–761). Every other press returns false
//   and main's composite falls through to the untouched 1.4/1.5 seat and
//   coin-door laws (the main-glue source pins at :162/:237 stay byte-green;
//   player.ts:260–262's Map is last-wins, so main re-registers the
//   composite AFTER those lines).
// - THE SHEET'S TEXT: every rendered line ∈ the authored set (core/room/
//   claim-check.ts) — the panel heading, the stub lettering, the staged
//   variants, the action labels; every textContent write names a
//   CLAIM_CHECK_* constant (the AC2(iii) source-pinnable shape). DOM
//   staging is the FOURTH allowed element module after
//   workbench/settings-ui/site-page (core/no-ui-dom.test.ts census leg):
//   real elements over an injected doc slice (WCAG posture per UX-DR23 —
//   a labelled text input and button targets are unservable on a painted
//   canvas), zero host global, zero store, zero navigation, zero wall
//   clock, and NO fetch (the POST lives in core/report.ts alone).

import { BUNDLE_REF } from "../generated/build-identity.ts";
import { buildReportPayload, submitReport } from "./report.ts";
import type { RunRecording } from "./recorder.ts";
import { cabinetPlacements } from "./room/cabinets.ts";
import {
  CLAIM_CHECK_ACTION_LABELS,
  CLAIM_CHECK_HEADING,
  CLAIM_CHECK_SHEET_TEXT,
  CLAIM_CHECK_STAGED,
} from "./room/claim-check.ts";
import { UI_ACCENT, UI_SURFACE, UI_TEXT, toCss } from "./room/tokens.ts";

// --- injected element slice (the settings-ui/site-page idiom, own tag set —
// this module never names the host document) --------------------------------

export interface ClaimCheckStyle {
  position: string;
  right: string;
  bottom: string;
  zIndex: string;
  background: string;
  color: string;
  border: string;
  borderRadius: string;
  padding: string;
  fontFamily: string;
  maxWidth: string;
  pointerEvents: string;
  margin: string;
  fontSize: string;
  letterSpacing: string;
  width: string;
  boxSizing: string;
  cursor: string;
  display: string;
  gap: string;
  flexWrap: string;
  textDecoration: string;
}

export interface ClaimCheckEl {
  setAttribute(qualifiedName: string, value: string): void;
  appendChild(node: ClaimCheckEl | Node): unknown;
  removeChild(node: ClaimCheckEl | Node): unknown;
  addEventListener(type: string, handler: (event?: unknown) => void): void;
  style: ClaimCheckStyle;
  textContent: string | null;
  click(): void;
}

export interface ClaimCheckInputEl extends ClaimCheckEl {
  value: string;
}

export interface ClaimCheckDoc {
  body: {
    appendChild(node: ClaimCheckEl | Node): unknown;
    removeChild(node: ClaimCheckEl | Node): unknown;
  };
  createElement(tag: "input"): ClaimCheckInputEl;
  createElement(tag: "div" | "h2" | "p" | "label" | "button" | "a"): ClaimCheckEl;
}

/** The staging lifecycle (the sheet's visible state machine, AC1/AC2).
 * "nothing-on-file" is derived (currentRecording null), never stored. */
export type ClaimCheckStage = "available" | "sent" | "failed";

export interface ClaimCheckView {
  volumeId: string;
  gameId: string | null;
  open: boolean;
  /** Derived: row == null -> "nothing-on-file"; else the stored stage. */
  stage: ClaimCheckStage | "nothing-on-file";
  /** The offered SEALED row (deepEqual to the ring's bytes), null when no
   * sealed evidence exists yet. */
  row: RunRecording | null;
  /** watch-here staged? (a row exists, it is CURRENT, and the Cabinet is
   * not replay-busy — the card never stages a watch that would be refused,
   * 3.12 ruling 6). */
  watchStaged: boolean;
  /** download/submit staged? */
  claimStaged: boolean;
}

export interface ClaimCheckResult {
  sent: boolean;
  /** The ack's HTTP status when one was reached; absent when the
   * connection refused or nothing was offered. */
  status?: number;
}

export interface ClaimCheckOptions {
  doc: ClaimCheckDoc;
  /** The ring read leg (AD-16): main injects recordingRing.currentRecording
   * — the fixture stays store-blind. */
  offerOf: (gameId: string) => RunRecording | null;
  /** The 3.12 entry seam (replay.enter, replay.ts:134) — the ONLY replay
   * entry this card has; refusals return false (stale, busy, occupied). */
  enterReplay: (gameId: string) => boolean;
  replayBusyFor: (gameId: string) => boolean;
  /** The containment read (the E law's faulted predicate). */
  faultedFor: (gameId: string) => boolean;
  /** The coin-door read (the E law's open-door predicate). */
  doorOpenFor: (volumeId: string) => boolean;
  /** The download seams (browser edge supplies the real ones; no global is
   * named here — the blob/object-URL posture is injected like workbench's
   * reload source). */
  makeBlob: (text: string) => unknown;
  objectUrlFor: (blob: unknown) => string;
  revokeObjectUrl: (url: string) => void;
}

export interface ClaimCheckService {
  /** The E-press consumer (the header's E law). TRUE = the press was
   * consumed; FALSE = main's composite must run the seat/coin-door law. */
  interact(volumeId: string): boolean;
  open(volumeId: string): void;
  close(volumeId: string): void;
  isOpenFor(volumeId: string): boolean;
  view(volumeId: string): ClaimCheckView | null;
  state(): ClaimCheckView[];
  /** Download the offered row as JSON bytes via the injected blob/object-URL
   * seams. FALSE when nothing is offered (nothing-on-file). */
  download(volumeId: string): boolean;
  /** Submit the offered row (+ optional untrusted note) through the ONE
   * report client. NEVER throws (AC2): the outcome stages the sheet. */
  submit(volumeId: string, note?: string): Promise<ClaimCheckResult>;
  /** watch-here: replay.enter ONLY, and only when staged. */
  watchHere(volumeId: string): boolean;
}

interface SheetMount {
  root: ClaimCheckEl;
  stagedLine: ClaimCheckEl;
}

export function createClaimCheckService(opts: ClaimCheckOptions): ClaimCheckService {
  // One placement-keyed staging record per placed Cabinet (AD-25: the
  // fixture rides PLACEMENTS, never a hand-typed id list).
  const stage = new Map<string, ClaimCheckStage>();
  const mounted = new Map<string, SheetMount>();

  function gameOf(volumeId: string): string | null {
    const p = cabinetPlacements.find((c) => c.volumeId === volumeId);
    return p?.gameId ?? null;
  }

  function offered(volumeId: string): RunRecording | null {
    const gameId = gameOf(volumeId);
    if (gameId == null) return null;
    return opts.offerOf(gameId);
  }

  function watchStaged(row: RunRecording | null, gameId: string | null): boolean {
    if (row == null || gameId == null) return false;
    // Staleness refuses WATCH only (ruling 1: staleness is not an offer
    // filter) — and the card never stages a watch replay.enter would
    // refuse (3.12 ruling 6's visible messaging).
    if (row.bundleRef !== BUNDLE_REF) return false;
    return !opts.replayBusyFor(gameId);
  }

  function stagedText(volumeId: string, row: RunRecording | null): string {
    if (row == null) return CLAIM_CHECK_STAGED.nothingOnFile;
    switch (stage.get(volumeId) ?? "available") {
      case "sent":
        return CLAIM_CHECK_STAGED.sent;
      case "failed":
        return CLAIM_CHECK_STAGED.failed;
      default:
        return CLAIM_CHECK_STAGED.available;
    }
  }

  function repaint(volumeId: string): void {
    const m = mounted.get(volumeId);
    if (m == null) return;
    // Authored membership law: the ONLY writes to any sheet text surface
    // are CLAIM_CHECK_* constants — never a concatenation, never the note
    // (AC3(ii); AC2(iii) source-pins this shape).
    m.stagedLine.textContent = stagedText(volumeId, offered(volumeId));
  }

  function mount(volumeId: string): void {
    if (mounted.has(volumeId)) return;
    const row = offered(volumeId);
    const root = opts.doc.createElement("div");
    root.setAttribute("role", "region");
    root.setAttribute("aria-label", CLAIM_CHECK_HEADING);
    root.style.position = "fixed";
    root.style.right = "24px";
    root.style.bottom = "24px";
    root.style.zIndex = "40";
    root.style.background = toCss(UI_SURFACE);
    root.style.color = toCss(UI_TEXT);
    root.style.border = `1px solid ${toCss(UI_ACCENT)}`;
    root.style.borderRadius = "6px";
    root.style.padding = "14px";
    root.style.fontFamily = "'Archivo Narrow', Arial, sans-serif";
    root.style.maxWidth = "320px";
    root.style.pointerEvents = "auto";
    const heading = opts.doc.createElement("h2");
    heading.textContent = CLAIM_CHECK_HEADING;
    heading.style.margin = "0 0 6px";
    heading.style.fontSize = "20px";
    const stub = opts.doc.createElement("p");
    stub.textContent = CLAIM_CHECK_SHEET_TEXT;
    stub.style.margin = "0 0 6px";
    stub.style.letterSpacing = "0.04em";
    const stagedLine = opts.doc.createElement("p");
    stagedLine.textContent = stagedText(volumeId, row);
    stagedLine.style.margin = "0 0 10px";
    stagedLine.style.fontSize = "16px";
    root.appendChild(heading);
    root.appendChild(stub);
    root.appendChild(stagedLine);
    const actions = opts.doc.createElement("div");
    actions.style.display = "flex";
    actions.style.gap = "8px";
    actions.style.flexWrap = "wrap";
    if (row != null) {
      // download + submit (with the optional note input) — staged ONLY
      // when a sealed row is offered (nothing-on-file stages NOTHING
      // claimable, AC1(ii)).
      const anchor = opts.doc.createElement("a");
      anchor.textContent = CLAIM_CHECK_ACTION_LABELS.download;
      anchor.style.cursor = "pointer";
      anchor.style.textDecoration = "underline";
      // The mounted label rides the SAME download seam as the programmatic
      // call below (one data path, same bytes either way, AC4).
      anchor.addEventListener("click", () => {
        service.download(volumeId);
      });
      actions.appendChild(anchor);
      const noteLabel = opts.doc.createElement("label");
      noteLabel.textContent = CLAIM_CHECK_ACTION_LABELS.note;
      noteLabel.style.fontSize = "14px";
      const note = opts.doc.createElement("input");
      note.setAttribute("type", "text");
      note.setAttribute("aria-label", CLAIM_CHECK_ACTION_LABELS.note);
      note.style.width = "220px";
      note.style.boxSizing = "border-box";
      actions.appendChild(noteLabel);
      actions.appendChild(note);
      const send = opts.doc.createElement("button");
      send.textContent = CLAIM_CHECK_ACTION_LABELS.send;
      send.style.cursor = "pointer";
      send.addEventListener("click", () => {
        // The note's ONLY data path is the payload (AC3): read into
        // submit(), never rendered back onto the sheet. Empty string =
        // no note key at all (buildReportPayload's optionality law).
        void submit(volumeId, note.value === "" ? undefined : note.value);
      });
      actions.appendChild(send);
      const gameId = gameOf(volumeId);
      if (gameId != null && watchStaged(row, gameId)) {
        const watch = opts.doc.createElement("button");
        watch.textContent = CLAIM_CHECK_ACTION_LABELS.watch;
        watch.style.cursor = "pointer";
        watch.addEventListener("click", () => {
          void service.watchHere(volumeId);
        });
        actions.appendChild(watch);
      }
    }
    const close = opts.doc.createElement("button");
    close.textContent = CLAIM_CHECK_ACTION_LABELS.close;
    close.style.cursor = "pointer";
    close.addEventListener("click", () => {
      service.close(volumeId);
    });
    actions.appendChild(close);
    root.appendChild(actions);
    opts.doc.body.appendChild(root);
    mounted.set(volumeId, { root, stagedLine });
  }

  function viewOf(volumeId: string): ClaimCheckView | null {
    const p = cabinetPlacements.find((c) => c.volumeId === volumeId);
    if (p == null) return null;
    const row = offered(volumeId);
    return {
      volumeId,
      gameId: p.gameId ?? null,
      open: mounted.has(volumeId),
      stage: row == null ? "nothing-on-file" : stage.get(volumeId) ?? "available",
      row,
      watchStaged: watchStaged(row, p.gameId ?? null),
      claimStaged: row != null,
    };
  }

  async function submit(volumeId: string, note?: string): Promise<ClaimCheckResult> {
    const row = offered(volumeId);
    if (row == null) return { sent: false };
    // The payload law rides the ONE builder ({recording, note?} ONLY); the
    // room call site passes NO baseUrl (same-origin is structural — the
    // core/report.ts source pin). NEVER a try-less await: a dead endpoint
    // REJECTS and the rejection must stage, not escape (AC2 witness ii:
    // an uncaught submit reddens the play-tier legs by design).
    try {
      const ack = await submitReport(buildReportPayload(row, note));
      stage.set(volumeId, ack.ok ? "sent" : "failed");
      repaint(volumeId);
      return { sent: ack.ok, status: ack.status };
    } catch {
      stage.set(volumeId, "failed");
      repaint(volumeId);
      return { sent: false };
    }
  }

  const service: ClaimCheckService = {
    interact(volumeId) {
      if (mounted.has(volumeId)) {
        // Dismissal rides the same single verb (UX-DR18: E is ONE verb;
        // the settings idiom's same-document close, never a reload).
        service.close(volumeId);
        return true;
      }
      const gameId = gameOf(volumeId);
      if (gameId == null) return false;
      // The misbehaving-Cabinet affordance (header's E law): the faulted
      // Cabinet's E still runs the 1.4 coin-door law FIRST (seat.ts:402–
      // 408 untouched); with the door already open, the next press offers
      // the report. Every other press falls through untouched.
      if (opts.faultedFor(gameId) && opts.doorOpenFor(volumeId)) {
        service.open(volumeId);
        return true;
      }
      return false;
    },
    open(volumeId) {
      if (!cabinetPlacements.some((p) => p.volumeId === volumeId)) return;
      mount(volumeId);
    },
    close(volumeId) {
      const m = mounted.get(volumeId);
      if (m == null) return;
      opts.doc.body.removeChild(m.root);
      mounted.delete(volumeId);
    },
    isOpenFor(volumeId) {
      return mounted.has(volumeId);
    },
    view: viewOf,
    state() {
      return cabinetPlacements
        .map((p) => viewOf(p.volumeId))
        .filter((v): v is ClaimCheckView => v != null);
    },
    download(volumeId) {
      const row = offered(volumeId);
      if (row == null) return false;
      // Browser blob + object URL through injected seams (the spec's
      // "the card's blob-download is a browser object URL, not a device
      // store"). The bytes are the SEALED row verbatim — the same bytes
      // the submit path posts (AC1(i): offered bytes deepEqual the sealed
      // row). The mounted panel's download label is wired to THIS call (its
      // click runs download()); the blob anchor here is the one element that
      // ever carries an href — two "a" SITES, one data path.
      const url = opts.objectUrlFor(opts.makeBlob(JSON.stringify(row, null, 1)));
      const anchor = opts.doc.createElement("a");
      anchor.setAttribute("href", url);
      anchor.setAttribute("download", `claim-check--${row.gameId}.json`);
      anchor.click();
      opts.revokeObjectUrl(url);
      return true;
    },
    submit,
    watchHere(volumeId) {
      const v = viewOf(volumeId);
      if (v == null || v.gameId == null || !v.watchStaged) return false; // never act a refused watch
      const entered = opts.enterReplay(v.gameId);
      if (entered) service.close(volumeId); // the card steps aside for the watch
      return entered;
    },
  };
  return service;
}
