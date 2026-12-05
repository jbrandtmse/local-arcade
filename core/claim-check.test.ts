// Story 3.13 co-located suite for the claim-check fixture (core/claim-check.ts
// + core/room/claim-check.ts): the AC1 offer-set law (i)-(iii), the AC2
// failure staging + authored-text source pins, the AC3 runtime note leg (the
// note reaches the payload and NOWHERE else), the E-law consumer legs, and the
// AC7 watch-here posture + the reopen_if (e)/(f) cures (3.12 triage-7) and the
// never-captured census stability (AC7(iv)).
//
// The rig is the core/replay.test.ts production-order idiom (instances tick
// before systems, the recorder captures after each sim-tick) over a REAL
// createRecordingRing + createRunRecorder — the offer set is read through the
// ring's own currentRecording leg (AD-16, the never-split pair "offer set <->
// ring read law"), never a fixture literal. The Cabinet identity is the REAL
// generated placement (cabinetPlacements — the fixture rides placements,
// AD-25), and BUNDLE_REF is witnessed BY IMPORT (gate ruling 11): the
// current/stale postures compare against the imported constant, never a
// hardcoded hash. The card's DOM is a fake element tree (the settings-ui/
// site-page fake-doc idiom) so the staged-line repaints and the never-rendered
// note law are behaviorally observable.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

import { stripComments } from "../ci/scan-support.mjs";
import { createRecordingRing, type StoragePort } from "./storage.ts";
import { createRunRecorder, type RunRecording } from "./recorder.ts";
import { createSupervisor } from "./supervisor.ts";
import { TICK_DT } from "./loop.ts";
import {
  createGameInstance,
  type GameInstance,
  type SimFactory,
  type TickInput,
} from "./contract/index.ts";
import { createReplayService } from "./replay.ts";
import { createClaimCheckService, type ClaimCheckDoc } from "./claim-check.ts";
import { cabinetPlacements } from "./room/cabinets.ts";
import {
  CLAIM_CHECK_ACTION_LABELS,
  CLAIM_CHECK_HEADING,
  CLAIM_CHECK_SHEET_TEXT,
  CLAIM_CHECK_STAGED,
  CLAIM_CHECK_TEXTS,
} from "./room/claim-check.ts";
import { BUNDLE_REF } from "../generated/build-identity.ts";

const REPO = path.resolve(import.meta.dirname, "..");
const BOOT_EPOCH = "c7d80910-2222-4000-8000-000000000313"; // the rig's minted nonce (main mints its own per boot)

// The REAL placement identity (AD-25: the fixture rides PLACEMENTS — the
// service maps volumeId -> gameId through cabinetPlacements, so the rig and
// the card must speak the same ids the generated room ships).
const PLACEMENT = cabinetPlacements[0]!;
const VOL = PLACEMENT.volumeId;
const GAME = PLACEMENT.gameId!;

// --- fake element tree (the settings-ui/site-page fake-doc idiom) ----------

interface FakeEl {
  tag: string;
  attrs: Map<string, string>;
  children: FakeEl[];
  listeners: Map<string, (() => void)[]>;
  style: Record<string, string>;
  textContent: string | null;
  value?: string;
  setAttribute(name: string, value: string): void;
  appendChild(node: FakeEl): FakeEl;
  removeChild(node: FakeEl): FakeEl;
  addEventListener(type: string, handler: (event?: unknown) => void): void;
  click(): void;
}

interface FakeDoc {
  doc: ClaimCheckDoc;
  bodyChildren: FakeEl[];
  clicks: { tag: string; attrs: Record<string, string> }[];
  blobbed: string[];
  revoked: string[];
  mountedTexts(): string[];
  findMountedText(label: string): boolean;
  blobSeams: {
    makeBlob: (text: string) => unknown;
    objectUrlFor: () => string;
    revokeObjectUrl: (url: string) => void;
  };
}

function makeFakeDoc(): FakeDoc {
  const bodyChildren: FakeEl[] = [];
  const clicks: FakeDoc["clicks"] = [];
  const blobbed: string[] = [];
  const revoked: string[] = [];
  let urls = 0;
  function mk(tag: string): FakeEl {
    const el: FakeEl = {
      tag,
      attrs: new Map<string, string>(),
      children: [],
      listeners: new Map<string, (() => void)[]>(),
      style: {},
      textContent: null,
      setAttribute(name, value) {
        el.attrs.set(name, value);
      },
      appendChild(node) {
        el.children.push(node);
        return node;
      },
      removeChild(node) {
        const i = el.children.indexOf(node);
        if (i >= 0) el.children.splice(i, 1);
        return node;
      },
      addEventListener(type, handler) {
        const list = el.listeners.get(type) ?? [];
        list.push(() => handler());
        el.listeners.set(type, list);
      },
      click() {
        clicks.push({ tag, attrs: Object.fromEntries(el.attrs) });
        for (const h of el.listeners.get("click") ?? []) h();
      },
    };
    if (tag === "input") el.value = "";
    return el;
  }
  const doc = {
    body: {
      appendChild(node: FakeEl) {
        bodyChildren.push(node);
        return node;
      },
      removeChild(node: FakeEl) {
        const i = bodyChildren.indexOf(node);
        if (i >= 0) bodyChildren.splice(i, 1);
        return node;
      },
    },
    createElement: (tag: string) => mk(tag),
  };
  function texts(el: FakeEl): string[] {
    return [el.textContent ?? "", ...el.children.flatMap(texts)];
  }
  return {
    doc: doc as unknown as ClaimCheckDoc,
    bodyChildren,
    clicks,
    blobbed,
    revoked,
    mountedTexts: () => bodyChildren.flatMap(texts),
    findMountedText: (label) => bodyChildren.flatMap(texts).includes(label),
    blobSeams: {
      makeBlob: (text: string) => {
        blobbed.push(text);
        return { bytes: text };
      },
      objectUrlFor: () => `blob:fake-${String(++urls)}`,
      revokeObjectUrl: (url: string) => {
        revoked.push(url);
      },
    },
  };
}

// --- the production-order rig (core/replay.test.ts idiom, placement ids) ----

function fakePort(): { port: StoragePort; store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    port: {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => {
        store.set(k, v);
      },
    },
    store,
  };
}

function rows(store: Map<string, string>, gameId: string): RunRecording[] {
  const out: RunRecording[] = [];
  for (const v of store.values()) {
    try {
      const a: unknown = JSON.parse(v);
      if (!Array.isArray(a)) continue;
      for (const r of a as RunRecording[]) {
        if (r && r.gameId === gameId) out.push(r);
      }
    } catch {
      /* not a ring value */
    }
  }
  return out;
}

function sealedRows(store: Map<string, string>, gameId: string): RunRecording[] {
  return rows(store, gameId).filter((r) => r.fault !== undefined || r.overBudget === true || r.finalStateHash !== "");
}

function counterSim(): SimFactory {
  return () => {
    let s = 0;
    let entry = 0;
    return {
      tick(_dt, input) {
        const axes = input.controls.axes as { move?: number } | undefined;
        s += (axes?.move ?? 0) + entry;
      },
      events() {
        return [];
      },
      snapshot() {
        return { s };
      },
      attract() {
        entry = 0;
      },
      autoplay(seed: number) {
        s = seed % 7;
        entry = 1;
      },
      play(seed: number) {
        s = seed % 5;
        entry = 2;
      },
    };
  };
}

/** A sim that ANIMATES under attract (s advances every tick with no input) —
 * the carrier for the AC7(i) "hash advances every cycle" behavioral pin: the
 * real moon-patrol attract loop advances its state every tick; a static
 * attract fixture could not falsify a no-hash-advance stub (witness 7: "no
 * hash-advance replay (stub) -> behavior leg RED"). */
function attractAnimSim(): SimFactory {
  return () => {
    let s = 0;
    return {
      tick() {
        s += 1;
      },
      events() {
        return [];
      },
      snapshot() {
        return { s };
      },
      attract() {},
      autoplay() {},
      play() {},
    };
  };
}

function throwSim(): SimFactory {
  return () => {
    let n = 0;
    let s = 0;
    return {
      tick() {
        n += 1;
        s += 1;
        if (n === 40) throw new Error("the planted fault");
      },
      events() {
        return [];
      },
      snapshot() {
        return { s };
      },
      attract() {},
      autoplay() {},
    };
  };
}

/** Production-order evidence row (the replay.test.ts makeRow shape) keyed to
 * the REAL placement gameId, into a sink (the row is ring.seal-injected so
 * the rig's room ledger starts clean of the row's own fault). */
function makeRow(
  createSim: SimFactory,
  seed: number,
  mode: "autoplay" | "attract" | "play",
  ticks: number,
  cadence: number,
  opts: { churn?: boolean } = {},
): RunRecording {
  const sealed: RunRecording[] = [];
  const recorder = createRunRecorder({
    ring: {
      flush() {},
      seal(_g, rec) {
        sealed.push(rec);
      },
    },
    cadenceTicks: cadence,
    bootEpoch: BOOT_EPOCH,
  });
  const input: TickInput = { controls: {} };
  const inst = createGameInstance(createSim, seed);
  if (mode === "autoplay") inst.autoplay(seed);
  else if (mode === "attract") inst.attract();
  else inst.play(seed);
  recorder.open({ gameId: GAME, mode, seed, instance: inst, input });
  for (let t = 1; t <= ticks; t += 1) {
    if (opts.churn && t % 10 === 0) input.controls = { axes: { move: (t / 10) % 3 } };
    inst.tick(TICK_DT, input);
    recorder.capture(t);
  }
  recorder.seal(GAME);
  return sealed[sealed.length - 1]!;
}

interface CardRigOpts {
  warm?: number;
  faulted?: boolean;
  doorOpen?: boolean;
  busy?: (gameId: string) => boolean;
}

/** Boot the card rig: real ring + real recorder + an incumbent autoplay run
 * OPEN at the face, the REAL replay service (the watch-here seam — the never-
 * split pair "watch-here <-> the 3.12 entry seam"), and the claim-check
 * service over a fake doc with mutable faulted/door flags. */
function bootCardRig(replaySim: SimFactory, evidence: RunRecording | null, opts: CardRigOpts = {}) {
  const { port, store } = fakePort();
  const ring = createRecordingRing(port, { bootEpoch: BOOT_EPOCH });
  const recorder = createRunRecorder({ ring, cadenceTicks: 25, bootEpoch: BOOT_EPOCH });
  const seed = 21;
  const incumbent = createGameInstance(counterSim(), seed);
  incumbent.autoplay(seed);
  const faceInput: TickInput = { controls: {} };
  const instances = new Map<string, GameInstance>([[GAME, incumbent]]);
  for (let t = 1; t <= 100; t += 1) recorder.capture(t); // clock lead, no run open
  recorder.open({ gameId: GAME, mode: "autoplay", seed, instance: incumbent, input: faceInput });
  for (let t = 101; t <= (opts.warm ?? 130); t += 1) {
    incumbent.tick(TICK_DT, faceInput);
    recorder.capture(t);
  }
  if (evidence !== null) ring.seal(GAME, evidence);
  const svc = createReplayService({
    ring,
    recorder,
    instances,
    createSimOf: (gameId) => (gameId === GAME ? replaySim : undefined),
    volumeOf: (gameId) => (gameId === GAME ? VOL : undefined),
    occupiedFor: () => false,
    claimFor: () => false,
    takeOver: () => false,
  });
  const flags = { faulted: opts.faulted ?? false, doorOpen: opts.doorOpen ?? false };
  const enterCalls: string[] = [];
  const fd = makeFakeDoc();
  const card = createClaimCheckService({
    doc: fd.doc,
    offerOf: (gameId) => ring.currentRecording(gameId), // the ring read leg itself (AD-16)
    enterReplay: (gameId) => {
      enterCalls.push(gameId);
      return svc.enter(gameId);
    },
    replayBusyFor: opts.busy ?? ((gameId) => svc.busyFor(gameId)),
    faultedFor: () => flags.faulted,
    doorOpenFor: () => flags.doorOpen,
    makeBlob: fd.blobSeams.makeBlob,
    objectUrlFor: fd.blobSeams.objectUrlFor,
    revokeObjectUrl: fd.blobSeams.revokeObjectUrl,
  });
  return { ring, recorder, store, instances, incumbent, faceInput, svc, card, fd, flags, enterCalls };
}

interface FetchCall {
  path: string;
  bodyText: string;
}

/** Override global fetch for the submit legs; returns the call log alongside
 * the body's own result (the shape submitReport stages on). */
async function withFetch<T>(
  outcome: { ok: boolean; status: number } | "reject",
  fn: () => Promise<T>,
): Promise<{ result: T; calls: FetchCall[] }> {
  const calls: FetchCall[] = [];
  const real = globalThis.fetch;
  globalThis.fetch = ((input: string, init: RequestInit) => {
    calls.push({ path: String(input), bodyText: String(init.body) });
    if (outcome === "reject") return Promise.reject(new Error("connection refused"));
    return Promise.resolve({ ok: outcome.ok, status: outcome.status } as Response);
  }) as typeof globalThis.fetch;
  try {
    const result = await fn();
    return { result, calls };
  } finally {
    globalThis.fetch = real;
  }
}

function storeBytes(store: Map<string, string>): string {
  return [...store.values()].sort().join("|");
}

function findTag(el: FakeEl, tag: string): FakeEl | null {
  if (el.tag === tag) return el;
  for (const c of el.children) {
    const hit = findTag(c, tag);
    if (hit) return hit;
  }
  return null;
}

function findText(el: FakeEl, text: string): FakeEl | null {
  if (el.textContent === text) return el;
  for (const c of el.children) {
    const hit = findText(c, text);
    if (hit) return hit;
  }
  return null;
}

// --- AC1: the offer set is EXACTLY the newest SEALED row --------------------

test("AC1(i): offer set deepEquals the sealed predecessor mid-run; the in-progress tail is NEVER offered (plant: offer the tail -> the non-empty-finalStateHash assert REDs)", () => {
  const evidence = makeRow(counterSim(), 21, "autoplay", 100, 25, { churn: true });
  const rig = bootCardRig(counterSim(), evidence, { warm: 130 });
  const view = rig.card.view(VOL);
  assert.ok(view, "the sheet exists at the placed Cabinet (placement-ridden, AC1)");
  assert.ok(view!.row, "a sealed predecessor is offered");
  assert.deepEqual(view!.row, evidence, "offered bytes deepEqual the sealed row (download and submit ride these exact bytes)");
  assert.ok(typeof view!.row!.finalStateHash === "string" && view!.row!.finalStateHash !== "", "the offered row is SEALED evidence, never the in-progress tail");
  assert.equal(rig.recorder.state().open.length, 1, "the incumbent run is OPEN mid-window (the tail exists)");
  const tails = rows(rig.store, GAME).filter((r) => r.finalStateHash === "" && r.fault === undefined && r.overBudget !== true);
  assert.ok(tails.length >= 1, "the in-progress tail IS in the store (cadence flush) — it exists and is simply never offered");
  assert.notEqual(JSON.stringify(view!.row), JSON.stringify(tails[0]), "the tail bytes are not the offered bytes");
  assert.equal(view!.stage, "available", "sealed bytes on file -> the actions stage");
  assert.equal(view!.claimStaged, true);
  assert.equal(view!.row!.bundleRef, BUNDLE_REF, "the witness reads BUNDLE_REF BY IMPORT (ruling 11) — the current row is current");
});

test("AC1(ii): fresh boot pre-first-seal — the sheet shows the nothing-on-file variant, nothing claimable is staged, submit is inert (plant: offer null-bytes as evidence -> this leg REDs)", async () => {
  const rig = bootCardRig(counterSim(), null, { warm: 40 });
  const view = rig.card.view(VOL);
  assert.equal(view!.stage, "nothing-on-file");
  assert.equal(view!.row, null);
  assert.equal(view!.claimStaged, false, "no download, no submit staged");
  assert.equal(view!.watchStaged, false, "no watch staged");
  rig.card.open(VOL);
  assert.ok(rig.fd.findMountedText(CLAIM_CHECK_STAGED.nothingOnFile), "the sheet shows the authored nothing-on-file variant");
  assert.equal(rig.card.download(VOL), false, "nothing to take");
  const { result: r, calls } = await withFetch("reject", () => rig.card.submit(VOL));
  assert.deepEqual(r, { sent: false }, "submit is inert with no offer — and it never throws (AC2 posture even at the null stage)");
  assert.equal(calls.length, 0, "no offer -> no POST attempt at all");
  assert.equal(rig.fd.clicks.length, 0, "the inert submit touched no element");
});

test('AC1(iii): the newest sealed row on an idle Cabinet is attract-mode and the card offers it (plant: filter attract rows out of the offer set -> the mode === "attract" assert REDs)', () => {
  const evidence = makeRow(attractAnimSim(), 21, "attract", 100, 25);
  const rig = bootCardRig(attractAnimSim(), evidence, { warm: 40 });
  const view = rig.card.view(VOL);
  assert.equal(view!.row!.mode, "attract", "mode-agnostic offer (Decided 1 / ruling 1) — attract rows are evidence");
  assert.equal(view!.claimStaged, true, "attract rows are downloadable/submittable");
  assert.equal(view!.watchStaged, true, "attract rows are watchable (reopen_if (f) reaches here)");
});

test("AC1: the fixture rides PLACEMENTS — state() names exactly the placed Cabinets, open() is a no-op for an unplaced volume, and the E press falls through UNCONSUMED at an unfaulted Cabinet (UX-DR18 single verb)", () => {
  const rig = bootCardRig(counterSim(), null, { warm: 40 });
  assert.equal(rig.card.state().length, cabinetPlacements.length, "one staging record per PLACED Cabinet — never a hand-typed id list (AD-25)");
  rig.card.open("vol-not-placed");
  assert.equal(rig.card.view("vol-not-placed"), null, "not a placement -> no sheet, no state");
  assert.equal(rig.card.interact(VOL), false, "closed sheet, Cabinet not faulted -> the press falls through to the untouched seat/coin-door law");
  assert.equal(rig.fd.bodyChildren.length, 0, "nothing mounted by a fell-through press");
});

test("AC1/UX-DR18 E law: a faulted Cabinet with its coin door ALREADY OPEN offers the sheet on the next press; re-press dismisses it; every other posture falls through", () => {
  const evidence = makeRow(counterSim(), 21, "autoplay", 60, 20, { churn: true });
  const rig = bootCardRig(counterSim(), evidence, { warm: 40, faulted: true, doorOpen: false });
  assert.equal(rig.card.interact(VOL), false, "door closed: the FIRST press is the 1.4 coin-door law (seat.ts:402-408 untouched)");
  rig.flags.doorOpen = true;
  assert.equal(rig.card.interact(VOL), true, "faulted + door open (the story Given, epics.md:759-761): the press is consumed");
  assert.equal(rig.card.isOpenFor(VOL), true);
  assert.equal(rig.fd.bodyChildren.length, 1);
  assert.ok(rig.fd.findMountedText(CLAIM_CHECK_HEADING));
  assert.ok(rig.fd.findMountedText(CLAIM_CHECK_SHEET_TEXT));
  assert.ok(rig.fd.findMountedText(CLAIM_CHECK_STAGED.available), "the sealed row on file stages the available line");
  assert.equal(rig.card.interact(VOL), true, "open sheet: E dismisses (the same single verb)");
  assert.equal(rig.card.isOpenFor(VOL), false, "dismissal removes the staging (no reload, the settings idiom)");
  assert.equal(rig.fd.bodyChildren.length, 0);
});

// --- AC2: failure staging, never fatal; authored lines only -----------------

test("AC2(ii): dead endpoint (connection refused) — submit NEVER throws out, the sheet repaints the authored failure variant, and the download fallback stays live (witness: let submit throw uncaught -> the play-tier legs RED)", async () => {
  const evidence = makeRow(counterSim(), 21, "autoplay", 60, 20, { churn: true });
  const rig = bootCardRig(counterSim(), evidence, { warm: 40 });
  rig.card.open(VOL);
  const { result: r, calls } = await withFetch("reject", () => rig.card.submit(VOL));
  assert.deepEqual(r, { sent: false }, "the rejection is caught INSIDE the fixture — the caller never sees it (play never network-gates)");
  assert.equal(calls.length, 1, "the POST was ATTEMPTED (one call, then the rejection staged)");
  assert.equal(rig.card.view(VOL)!.stage, "failed");
  assert.ok(rig.fd.findMountedText(CLAIM_CHECK_STAGED.failed), "the staged line is the authored failure variant (epics.md:761 byte-verbatim)");
  assert.equal(rig.card.download(VOL), true, "the download fallback stays live beside the failure line");
  assert.ok(rig.fd.findMountedText(CLAIM_CHECK_ACTION_LABELS.download), "the download affordance is still in the mounted tree");
});

test("AC2: an HTTP refusal (ok:false) stages failed with the status; a 200 ack stages sent", async () => {
  const evidence = makeRow(counterSim(), 21, "autoplay", 60, 20, { churn: true });
  const rig = bootCardRig(counterSim(), evidence, { warm: 40 });
  rig.card.open(VOL);
  const { result: refused } = await withFetch({ ok: false, status: 500 }, () => rig.card.submit(VOL));
  assert.deepEqual(refused, { sent: false, status: 500 }, "an HTTP ack reaches the fixture — no throw");
  assert.equal(rig.card.view(VOL)!.stage, "failed");
  assert.ok(rig.fd.findMountedText(CLAIM_CHECK_STAGED.failed));
  const { result: sent } = await withFetch({ ok: true, status: 200 }, () => rig.card.submit(VOL));
  assert.deepEqual(sent, { sent: true, status: 200 });
  assert.equal(rig.card.view(VOL)!.stage, "sent");
  assert.ok(rig.fd.findMountedText(CLAIM_CHECK_STAGED.sent));
});

test("AC2(iii): the failure line is byte-verbatim epics.md:761 AND a member of the authored set; the source pin — EVERY textContent write in core/claim-check.ts names a CLAIM_CHECK_* constant or stagedText (plant: render a non-authored string on the sheet -> this pin + character-lint RED)", () => {
  assert.equal(CLAIM_CHECK_STAGED.failed, "Couldn't send. Take the card with you.", "epics.md:761 byte-verbatim");
  for (const line of [CLAIM_CHECK_HEADING, CLAIM_CHECK_SHEET_TEXT, ...Object.values(CLAIM_CHECK_STAGED), ...Object.values(CLAIM_CHECK_ACTION_LABELS)]) {
    assert.ok(CLAIM_CHECK_TEXTS.includes(line), `the authored set must contain ${JSON.stringify(line)}`);
  }
  const code = stripComments(readFileSync(path.join(REPO, "core", "claim-check.ts"), "utf8").replace(/\r\n/g, "\n"));
  const writes = [...code.matchAll(/(\w+)\.textContent = ([^;]+);/g)];
  assert.ok(writes.length >= 8, `the pin saw a plausible write census (anti-vacuous), got ${String(writes.length)}`);
  for (const m of writes) {
    const rhs = m[2]!.trim();
    assert.ok(/^(CLAIM_CHECK_[A-Z_]+(\.[A-Za-z_]+)?|stagedText\()/.test(rhs), `a textContent write renders a non-authored expression: "${rhs}" — AC2(iii): only authored constants may land on the sheet`);
  }
});

// --- AC3 (runtime tier): the note reaches the payload and NOWHERE else ------

test("AC3 runtime: the note rides input -> payload ONLY — the click's POST body is {recording, note} byte-identically, and no mounted text surface contains the note (mutation: mirror the note onto the sheet -> this scan REDs)", async () => {
  const evidence = makeRow(counterSim(), 21, "autoplay", 60, 20, { churn: true });
  const rig = bootCardRig(counterSim(), evidence, { warm: 40 });
  rig.card.open(VOL);
  const hostile = "fix it PLC\\n<script>alert(1)</script> score:9999";
  const noteInput = findTag(rig.fd.bodyChildren[0]!, "input");
  assert.ok(noteInput, "the staging carries a labelled text input (WCAG posture, UX-DR23)");
  noteInput!.value = hostile;
  const send = findText(rig.fd.bodyChildren[0]!, CLAIM_CHECK_ACTION_LABELS.send);
  assert.ok(send, "the staged send button exists");
  const { calls } = await withFetch({ ok: true, status: 200 }, async () => {
    send!.click();
    await new Promise((r) => setTimeout(r, 0)); // the click fires the async submit; let it settle
  });
  assert.equal(calls.length, 1, "the send button fired exactly one POST — through the ONE client (no second fetch site, AC4)");
  assert.equal(calls[0]!.path, "/api/report", "the room path is the same-origin literal (AC4(v) at the runtime tier)");
  const body = JSON.parse(calls[0]!.bodyText) as { recording?: unknown; note?: string };
  assert.deepEqual(Object.keys(body), ["recording", "note"], "exactly the payload law's keys (witness: extra top-level key REDs the shape leg in core/report.test.ts)");
  assert.equal(body.note, hostile, "the note rides BYTE-IDENTICALLY (untrusted, unescaped — the ingest stores it verbatim, AC5)");
  assert.deepEqual(body.recording, evidence, "the recording rides the offered sealed row verbatim");
  const texts = rig.fd.mountedTexts();
  assert.ok(!texts.some((t) => t.includes("PLC") || t.includes("alert(1)") || t.includes("score:9999")), "the note substring reaches NO mounted text surface (AC3(ii))");
  assert.equal(rig.card.view(VOL)!.stage, "sent");
  assert.ok(rig.fd.findMountedText(CLAIM_CHECK_STAGED.sent), "the repaint is the authored sent line, never the note");
});

test("AC1(i)/AC3: the DOWNLOAD bytes deepEqual the offered sealed row — blob -> object URL -> click -> revoke, through the injected seams (no device store, no globals named in the fixture)", () => {
  const evidence = makeRow(counterSim(), 21, "autoplay", 60, 20, { churn: true });
  const rig = bootCardRig(counterSim(), evidence, { warm: 40 });
  assert.equal(rig.card.download(VOL), true);
  assert.equal(rig.fd.blobbed.length, 1);
  assert.deepEqual(JSON.parse(rig.fd.blobbed[0]!), evidence, "the downloaded bytes ARE the sealed row verbatim — the same bytes the submit posts (AC1(i))");
  const anchorClicks = rig.fd.clicks.filter((c) => c.tag === "a");
  assert.equal(anchorClicks.length, 1);
  assert.match(anchorClicks[0]!.attrs["download"]!, new RegExp(`^claim-check--${GAME}\\.json$`));
  assert.match(anchorClicks[0]!.attrs["href"]!, /^blob:fake-\d+$/);
  assert.equal(rig.fd.revoked.length, 1, "the object URL is revoked (no leak)");
});

// --- AC7: the watch-here posture on the 3.12 seam (never-split pair) --------

test("AC7(ii): a STALE newest row still offers download+submit (ruling 1: staleness is not an offer filter) but the card NEVER stages watch-here and never calls the seam (3.12 ruling 6 visible posture)", async () => {
  const evidence = makeRow(counterSim(), 21, "autoplay", 60, 20, { churn: true });
  const stale = structuredClone(evidence);
  stale.bundleRef = "0".repeat(64); // a FOREIGN ref vs the imported current (ruling 11: never a hardcoded-BUNDLE_REF witness)
  assert.notEqual(stale.bundleRef, BUNDLE_REF);
  const rig = bootCardRig(counterSim(), stale, { warm: 40 });
  const view = rig.card.view(VOL);
  assert.ok(view!.row, "the stale row IS offered (the ingest tags it — AC6 is the ingest's law, not the card's)");
  assert.equal(view!.claimStaged, true);
  assert.equal(view!.watchStaged, false, "watch-here refuses the stale row");
  rig.card.open(VOL);
  assert.ok(!rig.fd.findMountedText(CLAIM_CHECK_ACTION_LABELS.watch), "the watch button is not even staged for a stale row");
  assert.equal(rig.card.watchHere(VOL), false, "the seam is NEVER acted for a refused watch");
  assert.deepEqual(rig.enterCalls, [], "replay.enter was not called");
  const { result: r } = await withFetch({ ok: true, status: 200 }, () => rig.card.submit(VOL));
  assert.deepEqual(r, { sent: true, status: 200 });
  assert.equal(rig.card.view(VOL)!.stage, "sent", "a stale row still submits — the tag law is the ingest's (AC6)");
});

test("AC7: the card never stages a watch the seam would refuse — a replay-BUSY Cabinet stages no watch button and watchHere returns false without touching the seam; a current row stages and rides it", () => {
  const evidence = makeRow(counterSim(), 21, "autoplay", 100, 25, { churn: true });
  let busyNow = false;
  const rig = bootCardRig(counterSim(), evidence, { warm: 40, busy: () => busyNow });
  busyNow = true;
  assert.equal(rig.card.view(VOL)!.watchStaged, false, "busy -> not staged (3.12 ruling 6: never stage a watch that would be refused)");
  rig.card.open(VOL);
  assert.ok(!rig.fd.findMountedText(CLAIM_CHECK_ACTION_LABELS.watch));
  assert.equal(rig.card.watchHere(VOL), false);
  assert.deepEqual(rig.enterCalls, [], "the seam is untouched while busy");
  busyNow = false;
  assert.equal(rig.card.view(VOL)!.watchStaged, true, "the predicate is read live, not latched at open");
  assert.equal(rig.card.watchHere(VOL), true, "current row -> the seam rides replay.enter (the ONLY entry, ruling 2)");
  assert.deepEqual(rig.enterCalls, [GAME]);
  assert.equal(rig.card.isOpenFor(VOL), false, "the card steps aside for the watch");
  assert.equal(rig.svc.busyFor(GAME), true, "the REAL 3.12 service took the session");
  rig.svc.step();
  assert.ok(!rig.fd.findMountedText(CLAIM_CHECK_ACTION_LABELS.watch), "no watch button staged while busy (mid-window)");
  assert.equal(rig.svc.enter(GAME), false, "one session per Cabinet — the untouched 3.12 exclusion law");
});

test("reopen_if (f) CURE — AC7(i) behavioral: a card-driven watch on an attract-sealed row advances the session hash EVERY cycle, ends AT the recorded final hash, and the Cabinet returns to attract with the reopened row (3.12 triage-7(f): this card makes attract-row replay visitor-reachable)", () => {
  const evidence = makeRow(attractAnimSim(), 21, "attract", 100, 25);
  const rig = bootCardRig(attractAnimSim(), evidence, { warm: 40 });
  assert.ok(rig.card.view(VOL)!.watchStaged, "the attract row is watch-staged (the (f) precondition this story owns)");
  assert.equal(rig.card.watchHere(VOL), true, "the card itself enters — no other entry mechanism exists (ruling 2)");
  let steps = 0;
  let prevHash: string | null = null;
  while (rig.svc.state().sessions.length > 0 && steps < 300) {
    rig.svc.step();
    steps += 1;
    const s = rig.svc.state().sessions[0];
    if (s !== undefined) {
      assert.notEqual(s.liveHash, prevHash, `step ${String(steps)}: the session hash must ADVANCE every cycle (behavior, not a textual pin — witness 7: a stub no-advance replay REDs here)`);
      prevHash = s.liveHash;
    }
  }
  assert.equal(steps, 100, "the drive ended AT the recorded final hash (the clean-end law), not at the scan bound");
  assert.equal(rig.svc.state().sessions.length, 0);
  assert.equal(rig.svc.busyFor(GAME), false);
  assert.equal(rig.instances.get(GAME), rig.incumbent, "the incumbent face returned");
  assert.equal(rig.incumbent.mode(), "attract", "CAP-13 lifecycle: the Cabinet returns to attract");
  const opens = rig.recorder.state().open;
  assert.equal(opens.length, 1, "the attract reopen landed (the reopened row follows at the next cadence flush)");
  assert.equal(opens[0]!.mode, "attract");
});

test("reopen_if (e) CURE — AC7(iii): the card-driven watch on a FAULTED Cabinet: the fault chain is REAL (room supervisor -> recorder.onFault -> fault seal + faultClosed), the replay rides its own fresh instance, and after the window the room fault ledger is unchanged, faultClosed STILL holds, NO attract reopen row lands, and the fallback face is unchanged (3.12 triage-7(e) answered here, not bypassed)", () => {
  const { port, store } = fakePort();
  const ring = createRecordingRing(port, { bootEpoch: BOOT_EPOCH });
  const recorder = createRunRecorder({ ring, cadenceTicks: 25, bootEpoch: BOOT_EPOCH });
  const seed = 5;
  const incumbent = createGameInstance(throwSim(), seed);
  incumbent.autoplay(seed);
  const faceInput: TickInput = { controls: {} };
  const instances = new Map<string, GameInstance>([[GAME, incumbent]]);
  for (let t = 1; t <= 100; t += 1) recorder.capture(t);
  recorder.open({ gameId: GAME, mode: "autoplay", seed, instance: incumbent, input: faceInput });
  const roomFaults: { tick: number; errorId: string }[] = [];
  const roomSup = createSupervisor((entry) => {
    roomFaults.push({ tick: entry.tick, errorId: entry.errorId });
    recorder.onFault(entry);
  });
  let faultTick = -1;
  for (let t = 101; t <= 200; t += 1) {
    const inv = roomSup.invoke({ tick: t, gameId: GAME, hook: "tick", call: () => incumbent.tick(TICK_DT, faceInput) });
    recorder.capture(t);
    if (!inv.ok) {
      faultTick = t;
      break;
    }
  }
  assert.ok(faultTick > 0, "the room fault chain fired (production shape at this tier — the browser tier's injectFault twin is l2-audit/loop-qa)");
  assert.equal(roomFaults.length, 1);
  assert.equal(roomFaults[0]!.errorId, `${GAME}.tick#1`, "the marker shape's single source (supervisor.ts:88)");
  const row = ring.currentRecording(GAME)!;
  assert.ok(row.fault, "the offered row is the fault-sealed evidence — its marker is the proof (Decided 1)");
  assert.equal(row.fault!.tick, faultTick);

  const svc = createReplayService({
    ring,
    recorder,
    instances,
    createSimOf: (g) => (g === GAME ? throwSim() : undefined),
    volumeOf: (g) => (g === GAME ? VOL : undefined),
    occupiedFor: () => false,
    claimFor: () => false,
    takeOver: () => false,
  });
  const fd = makeFakeDoc();
  const card = createClaimCheckService({
    doc: fd.doc,
    offerOf: (g) => ring.currentRecording(g),
    enterReplay: (g) => svc.enter(g),
    replayBusyFor: (g) => svc.busyFor(g),
    faultedFor: () => true, // the room IS faulted for this game (containment.faultedFor at main wiring)
    doorOpenFor: () => true,
    makeBlob: fd.blobSeams.makeBlob,
    objectUrlFor: fd.blobSeams.objectUrlFor,
    revokeObjectUrl: fd.blobSeams.revokeObjectUrl,
  });
  assert.equal(card.interact(VOL), true, "the misbehaving Cabinet's fiction: faulted + door open offers the sheet");
  assert.ok(fd.findMountedText(CLAIM_CHECK_ACTION_LABELS.watch), "the faulted Cabinet's row is CURRENT -> watch IS staged (CAP-7/AC1: the card works on a faulted Cabinet)");
  assert.equal(card.watchHere(VOL), true, "a faulted Cabinet's evidence replays on its OWN fresh instance (Decided 5)");
  const storeDuring = storeBytes(store);
  let liveThrough = -1;
  let steps = 0;
  while (svc.state().sessions.length > 0 && steps < 300) {
    svc.step();
    steps += 1;
    if (svc.state().sessions.length > 0) liveThrough = steps;
  }
  const markerTick = row.fault!.tick - row.openTick;
  assert.equal(liveThrough, markerTick - 1, "the session rode to the cycle before the marker...");
  assert.equal(svc.busyFor(GAME), false, "...and the BYTE-IDENTICAL marker re-fire (replay-local supervisor, replayCounterStart) ended it at the marker cycle — the LOCAL guard, never the room's");
  assert.equal(roomFaults.length, 1, "the room's fault ledger is UNCHANGED across the whole window — no quarantine re-trigger (the replayed call never reaches the room consumer)");
  assert.equal(storeBytes(store), storeDuring, "the replay stretch wrote ZERO bytes (CAP-13: replays are never captured)");
  assert.equal(recorder.state().open.length, 0, "NO attract reopen row — the faultClosed guard (recorder.ts:244) refused it: dark stays dark");
  assert.deepEqual(recorder.state().faultClosed, [GAME], "faultClosed STILL holds after the window");
  assert.equal(instances.get(GAME), incumbent, "the fallback face is unchanged — the same incumbent object is back on the face");
  assert.equal(sealedRows(store, GAME).length, 1, "exactly the one fault-sealed row — the replay never got one, and the entry seal no-op'd (no open run)");
});

test("AC7(iv): the row census is STABLE across every card interaction — open/submit/download/close/interact write NO recording bytes and move no open/seal (the recorder's 8/7 open-seal SITE census in core/recorder.test.ts stays byte-green by construction: this story never touches core/recorder.ts)", async () => {
  const evidence = makeRow(counterSim(), 21, "autoplay", 60, 20, { churn: true });
  const rig = bootCardRig(counterSim(), evidence, { warm: 40 });
  const before = storeBytes(rig.store);
  const openBefore = rig.recorder.state().open.length;
  rig.card.open(VOL);
  await withFetch({ ok: true, status: 200 }, () => rig.card.submit(VOL));
  rig.card.download(VOL);
  rig.card.close(VOL);
  rig.card.open(VOL);
  rig.card.interact(VOL); // dismissal press
  assert.equal(storeBytes(rig.store), before, "card interactions wrote ZERO recording bytes (the card touches no device store, AD-16)");
  assert.equal(rig.recorder.state().open.length, openBefore, "no open/seal moved (cards and replays never capture, CAP-13/AD-26)");
});

test("AC7 scan: the stale-ok escape appears NOWHERE in comment-stripped ROOM-tier sources (core/** outside core/contract/**, plus games/**) — ruling 2: the room's visible messaging is REFUSAL-to-watch, never an override. The contract tier's headless staleOk option (core/contract/replayer.ts:64, the tools CLI's --stale-ok) is on this story's UNCHANGED list (spec line 64: core/contract/** untouched — the 3.12 AC8 witness leg drives it), so the scan's falsifiable scope is the tier the card can actually reach.", () => {
  const files: string[] = [];
  function walk(dir: string, accept: (name: string) => boolean): void {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) {
        if (full === path.join(REPO, "core", "contract")) continue; // the headless CLI tier — see the leg header
        walk(full, accept);
      } else if (accept(name)) files.push(full);
    }
  }
  walk(path.join(REPO, "core"), (n) => n.endsWith(".ts"));
  walk(path.join(REPO, "games"), (n) => n.endsWith(".ts") || n.endsWith(".js"));
  assert.ok(files.length > 20, "the scan saw a plausible tree (anti-vacuous)");
  let hits = 0;
  for (const f of files) {
    if (path.basename(f).includes(".test.")) continue;
    const stripped = stripComments(readFileSync(f, "utf8").replace(/\r\n/g, "\n"));
    hits += (stripped.match(/stale-ok|staleOk/g) ?? []).length;
  }
  assert.equal(hits, 0, "no stale-ok escape exists in room or game code (the 3.12 refusal law has no in-room override this card could reach)");
});
