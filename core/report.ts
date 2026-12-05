// Story 3.13 (FR-18, CAP-13, AD-26 Reporting sub-rule @spine:235): the
// bundle's ONE standing outbound call site — the report POST — plus the
// payload law. This file is the shipped bundle's entire egress surface:
// `ci/sealed-check.mjs` machine-enumerates exactly this call as
// `standing-exception:/api/report` (the REPORT_SLOT_FETCH recognizer at
// :68, pre-enumerated by 3.2 and consumed, not modified, per gate ruling
// 4), and the core/**+games/** comment-stripped fetch census is pinned at
// exactly this one site (AC4 — falsifiability is DUAL: a second same-shape
// POST would pass the recognizer alone, so the census leg is mandatory).
//
// THE SHAPE LAW (do not reformat past it, ruling 4): the call must keep
// the literal "/api/report" as the first argument and method:"POST" before
// the first nested brace — the recognizer's `[^}]*` window measures the
// minified text `fetch("/api/report",{method:"POST",…}`. A shape mismatch
// reddens `npm run build` LOUD and the recognizer gets updated DELIBERATELY
// (sealed-check.mjs:65–67 law quoted), never silently widened.
//
// THE PAYLOAD LAW (AD-26:235 verbatim, AC3): exactly `{recording, note?}`
// — recording bytes + optional untrusted note, NOTHING else (3.11
// construction law, NFR-5: no visitor id, no initials, no session data —
// the payload builder touches no device store and no identity).
//
// THE BASE-URL LAW (AC4(v)): same-origin is STRUCTURAL, not config — no
// room call site ever passes `baseUrl` (the co-located source pin scans
// core/**+games/** outside this file for it). `opts.baseUrl` exists for
// the tools tier ONLY: a non-browser caller (the loop-qa Node leg, a
// base-aware harness fetch — test-tier, ruling 5) receives it inside the
// init to resolve the same literal path; the shipped browser fetch ignores
// the extra init key entirely, so the shipped path cannot be redirected.
//
// No node: imports — this is runtime code inside the sealed bundle.

import type { RunRecording } from "./recorder.ts";

/** The report envelope (AD-26:235): recording bytes + note ONLY. */
export interface ReportPayload {
  recording: RunRecording;
  note?: string;
}

/** tools-tier seam only (see the base-url law): the room never passes one. */
export interface ReportOptions {
  baseUrl?: string;
}

/** The minimal ack the fixture needs to stage its sheet variants — the
 * fetch RESPONSE's outcome, never the endpoint's payload (the note is
 * never rendered in the room; AC3). */
export interface ReportAck {
  ok: boolean;
  status: number;
}

/** buildReportPayload — the payload law as a function: the ring row rides
 * verbatim, the note rides ONLY when present. AC3's extra-key witness
 * ("an extra top-level key in the built payload REDs") lands against this
 * one builder — the room has no other way to assemble a submit body. */
export function buildReportPayload(ringRow: RunRecording, note?: string): ReportPayload {
  const payload: ReportPayload = { recording: ringRow };
  if (note !== undefined) {
    payload.note = note;
  }
  return payload;
}

/** submitReport — the bundle's one POST. The literal-path + method-first
 * shape is load-bearing (the shape law in the header). A dead endpoint
 * REJECTS (connection refused) — the caller stages the failure (AC2);
 * HTTP outcomes resolve as an ack so the fixture can stage "sent" vs
 * "Couldn't send" without touching the response body. */
export async function submitReport(payload: ReportPayload, opts: ReportOptions = {}): Promise<ReportAck> {
  const body = JSON.stringify(payload);
  const res = await fetch("/api/report", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
    ...(opts.baseUrl === undefined ? {} : { baseUrl: opts.baseUrl }),
  });
  return { ok: res.ok, status: res.status };
}
