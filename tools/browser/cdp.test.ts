// Story 3.7 (AD-18): the browser-harness tier — the hand-written CDP client
// and browser discovery/lifecycle helpers, pinned WITHOUT a browser (pure
// frames over a fake WebSocket + injected existence probes). The client is
// the one code the L2 audit rides into Chrome/Edge; a mis-routed promise or
// a dropped flatten-session id would make the audit's verdicts lie, so the
// routing itself gets a pin. The executed browser legs run through
// tools/l2-audit.mjs itself (its test tier spawns the real thing).
// DW-15 note: this file must stay its own process under node --test —
// ci/l1-gate.mjs poisons globalThis.WebSocket inside its sandbox, and this
// tier swaps it.
import test from "node:test";
import assert from "node:assert/strict";
import { CdpClient } from "./cdp.mjs";
import {
  BROWSER_KINDS,
  ENV_OVERRIDE,
  STANDARD_PATHS,
  discoverBrowser,
  parseDevToolsActivePort,
  probedPathsMessage,
} from "./chrome.mjs";

type Listener = (ev: { data?: string }) => void;

class FakeSocket {
  readonly url: string;
  readonly sent: Array<Record<string, unknown>> = [];
  closed = false;
  readonly listeners = new Map<string, Listener[]>();
  constructor(url: string) {
    this.url = url;
  }
  addEventListener(type: string, cb: Listener): void {
    const l = this.listeners.get(type) ?? [];
    l.push(cb);
    this.listeners.set(type, l);
  }
  send(data: string): void {
    this.sent.push(JSON.parse(String(data)) as Record<string, unknown>);
  }
  close(): void {
    this.closed = true;
  }
  fire(type: string, ev: { data?: string } = {}): void {
    for (const cb of this.listeners.get(type) ?? []) cb(ev);
  }
  emitMessage(obj: unknown): void {
    this.fire("message", { data: JSON.stringify(obj) });
  }
  lastFrame(): Record<string, unknown> {
    const f = this.sent[this.sent.length - 1];
    assert.ok(f != null, "at least one frame was sent");
    return f;
  }
}

function clientOver(ws: FakeSocket): CdpClient {
  // Construction (not connect()) is the synchronous seam; connect() is
  // pinned separately over a swapped global WebSocket.
  return new CdpClient(ws as unknown as WebSocket);
}

test("DevToolsActivePort parsing: port on line 1, ws path on line 2, CRLF tolerated; a malformed file answers null (launch() would otherwise dial a garbage URL)", () => {
  assert.deepEqual(parseDevToolsActivePort("4639\n/devtools/browser/abc-123\n"), { port: 4639, wsPath: "/devtools/browser/abc-123" });
  assert.deepEqual(parseDevToolsActivePort("55000\r\n/devtools/browser/x\r\n"), { port: 55000, wsPath: "/devtools/browser/x" });
  assert.equal(parseDevToolsActivePort("0\n/devtools/browser/x"), null, "port 0 is not a published port");
  assert.equal(parseDevToolsActivePort("not-a-port\n/devtools/browser/x"), null);
  assert.equal(parseDevToolsActivePort("4639\n"), null, "missing ws path (the file is mid-write) reads null so launch() keeps polling");
});

test("browser discovery: env override wins when it EXISTS, a stale env override falls back to the standard paths (it must not hijack a real install into a spawn failure), and a miss is null (never a guess)", () => {
  const exists = (p: string): boolean => p === "/opt/own-chrome" || p === STANDARD_PATHS.edge[0];
  assert.equal(discoverBrowser("chrome", { ARCADE_CHROME: "/opt/own-chrome" }, exists), "/opt/own-chrome");
  assert.equal(discoverBrowser("chrome", { ARCADE_CHROME: "/gone/ghost" }, exists), STANDARD_PATHS.chrome.find((p) => exists(p)) ?? null, "stale env falls back to the standard paths (both miss here -> null)");
  assert.equal(discoverBrowser("edge", {}, exists), STANDARD_PATHS.edge[0]);
  assert.equal(discoverBrowser("edge", { ARCADE_EDGE: "" }, exists), STANDARD_PATHS.edge[0], "an empty override is no override");
  assert.equal(discoverBrowser("chrome", {}, () => false), null);
  assert.deepEqual(BROWSER_KINDS, ["chrome", "edge"], "AD-17's enforced targets");
  assert.equal(ENV_OVERRIDE.chrome, "ARCADE_CHROME");
  assert.equal(ENV_OVERRIDE.edge, "ARCADE_EDGE");
});

test("the probed-path miss message names EVERY standard path AND the env override, per kind (the exit-2 grammar: a miss is loud, never silent)", () => {
  const msg = probedPathsMessage(["chrome", "edge"]);
  for (const p of [...STANDARD_PATHS.chrome, ...STANDARD_PATHS.edge]) {
    assert.ok(msg.includes(p), `message names ${p}`);
  }
  assert.ok(msg.includes("ARCADE_CHROME") && msg.includes("ARCADE_EDGE"));
});

test("connect() resolves only after the socket OPENS (a dial failure rejects, never hangs the audit)", async () => {
  const Real = (globalThis as { WebSocket: unknown }).WebSocket;
  const opened: FakeSocket[] = [];
  class FakeWs extends FakeSocket {
    constructor(url: string) {
      super(url);
      opened.push(this);
      setTimeout(() => this.fire("open"), 0);
    }
  }
  (globalThis as Record<string, unknown>).WebSocket = FakeWs;
  try {
    const client = await CdpClient.connect("ws://127.0.0.1:1/devtools/browser/fake");
    assert.equal(opened.length, 1);
    assert.equal(opened[0]!.url, "ws://127.0.0.1:1/devtools/browser/fake");
    client.close();
    assert.equal(opened[0]!.closed, true, "close() closes the socket (teardown reaches the transport)");
  } finally {
    (globalThis as Record<string, unknown>).WebSocket = Real;
  }
});

test("command promises: each send() frames an incrementing id; the matching response resolves it; an error response REJECTS with the method named (a red CDP verdict never surfaces as undefined)", async () => {
  const ws = new FakeSocket("ws://x");
  const client = clientOver(ws);
  const pA = client.send("Page.enable");
  const pB = client.send("Runtime.evaluate", { expression: "1" });
  const [fA, fB] = ws.sent;
  assert.equal(fA!.id, 1);
  assert.equal(fB!.id, 2, "ids increment monotonically");
  assert.equal(fB!.method, "Runtime.evaluate");
  // Out-of-order responses still route by id.
  ws.emitMessage({ id: 2, result: { ok: true } });
  assert.deepEqual(await pB, { ok: true });
  ws.emitMessage({ id: 1, error: { code: -32000, message: "not allowed" } });
  await assert.rejects(pA, /CDP Page\.enable failed.*not allowed/u);
});

test("event fan-out: a flatten-session event merges the FRAME sessionId into the payload (per-session listeners filter on it) while the * wildcard sees the raw frame", () => {
  const ws = new FakeSocket("ws://x");
  const client = clientOver(ws);
  const seen: Array<{ sessionId?: string }> = [];
  const raw: Array<Record<string, unknown>> = [];
  client.on("Page.loadEventFired", (p) => seen.push(p as { sessionId?: string }));
  client.on("*", (p) => raw.push(p as Record<string, unknown>));
  ws.emitMessage({ method: "Page.loadEventFired", sessionId: "S1", params: { timestamp: 1 } });
  ws.emitMessage({ method: "Page.frameNavigated", params: {} });
  assert.equal(seen.length, 1);
  assert.equal(seen[0]!.sessionId, "S1", "the flatten-session id rides INTO the payload (the audit filters its per-page listeners on exactly this)");
  assert.equal(seen[0]!.timestamp, 1);
  assert.equal(raw.length, 2);
  assert.equal(raw[0]!.sessionId, "S1", "wildcard keeps the raw frame shape");
});

test("waitFor: resolves on the FIRST matching event of the right SESSION, ignores another session's, and a silent event REJECTS on the timeout (a hung page is an audit RED, never a hung audit)", async () => {
  const ws = new FakeSocket("ws://x");
  const client = clientOver(ws);
  const p = client.waitFor("Page.loadEventFired", 5000, "S1");
  ws.emitMessage({ method: "Page.loadEventFired", sessionId: "S2", params: {} });
  let settled = false;
  p.then(() => {
    settled = true;
  });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(settled, false, "the WRONG session's event must not resolve it");
  ws.emitMessage({ method: "Page.loadEventFired", sessionId: "S1", params: { timestamp: 7 } });
  const got = await p;
  assert.deepEqual(got, { sessionId: "S1", timestamp: 7 });
  await assert.rejects(client.waitFor("Page.notComing", 40), /Page\.notComing not seen within 40 ms/u);
});

test("evaluate: returnByValue data comes back plain (AD-24: the QA surface is plain data); a page exception REJECTS with the page's own description", async () => {
  const ws = new FakeSocket("ws://x");
  const client = clientOver(ws);
  const p = client.evaluate("window.arcadeDebug.renderer", "S1", { awaitPromise: true });
  const frame = ws.lastFrame();
  const params = frame.params as Record<string, unknown>;
  assert.equal(params.returnByValue, true);
  assert.equal(params.awaitPromise, true);
  assert.equal(frame.sessionId, "S1", "the flatten-session id rides the command frame");
  ws.emitMessage({ id: frame.id, result: { result: { value: { toneMapping: "ACESFilmic" } } } });
  assert.deepEqual(await p, { toneMapping: "ACESFilmic" });

  const q = client.evaluate("throw new Error('boom')", "S1");
  ws.emitMessage({
    id: ws.lastFrame().id,
    result: { exceptionDetails: { text: "Uncaught", exception: { description: "Error: boom" } } },
  });
  await assert.rejects(q, /page eval threw: Error: boom/u);
});

test("attachTo uses a FLATTEN attach (one transport, sessionId per command frame), and keyTap frames a trusted keyDown+keyUp pair with the windows virtual code (the audit's input is browser-TRUSTED, never synthetic-page)", async () => {
  const ws = new FakeSocket("ws://x");
  const client = clientOver(ws);
  const p = client.attachTo("T1");
  const frame = ws.lastFrame();
  assert.equal(frame.method, "Target.attachToTarget");
  assert.deepEqual(frame.params, { targetId: "T1", flatten: true });
  ws.emitMessage({ id: frame.id, result: { sessionId: "S1" } });
  assert.equal(await p, "S1");

  // keyTap AWAITS each command reply before sending the next — the fake
  // browser must answer, exactly like the real one does.
  const tap = client.keyTap("e", "KeyE", 69, "S1");
  for (let i = 0; i < 2; i++) {
    await new Promise((r) => setImmediate(r));
    const f = ws.lastFrame();
    ws.emitMessage({ id: Number(f.id), result: {} });
  }
  await tap;
  const down = ws.sent[ws.sent.length - 2]!;
  const up = ws.sent[ws.sent.length - 1]!;
  assert.equal(down.method, "Input.dispatchKeyEvent");
  assert.equal((down.params as Record<string, unknown>).type, "keyDown");
  assert.equal((down.params as Record<string, unknown>).code, "KeyE");
  assert.equal((down.params as Record<string, unknown>).windowsVirtualKeyCode, 69);
  assert.equal((up.params as Record<string, unknown>).type, "keyUp");

  // Enter needs the CR text: a focused BUTTON activates via the KEY press,
  // and Blink only emits keypress when the keyDown frame carries text —
  // the audit's keyboard Enter-dismissal dies silently without it.
  const enterTap = client.keyTap("Enter", "Enter", 13, "S1");
  for (let i = 0; i < 2; i++) {
    await new Promise((r) => setImmediate(r));
    const f = ws.lastFrame();
    ws.emitMessage({ id: Number(f.id), result: {} });
  }
  await enterTap;
  const enterDown = ws.sent[ws.sent.length - 2]!;
  assert.equal((enterDown.params as Record<string, unknown>).key, "Enter");
  assert.equal((enterDown.params as Record<string, unknown>).text, "\r", "keyDown Enter carries CR (keypress emission)");
});
