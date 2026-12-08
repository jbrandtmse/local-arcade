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
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ENTRY_TIMEOUT_MS } from "../../core/entry.ts";
import { CdpClient, CONNECT_OPEN_TIMEOUT_MS, RESPONSE_TIMEOUT_MS } from "./cdp.mjs";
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

// ---- DW-144 (Story 3.9 CI rework): the never-park law ---------------------
// CI run 47872792173: two attempts sat 30–49 min inside Run npm test with
// three live Chrome trees — a wedged browser kept its socket OPEN but
// stopped answering, and the client had no socket-open and no per-command
// deadline. These legs pin the two deadlines plus their sizing law: each
// bound must sit ABOVE every legitimate slow command (so the deadline
// reddens wedging, never healthy slowness) yet finite (so a wedge reddens
// naming its command instead of parking the gate).

test("DW-144 deadline law, all directions: RESPONSE_TIMEOUT_MS rides the imported entry law it must outlive (ENTRY_TIMEOUT_MS — the shipped ceiling the room-tier boot waits ride) yet stays tight enough that a wedge reddens before an outer leg budget can time out anonymously; every bare `Date.now() + <digits>` budget site under tools/ is DISCOVERED by walking for the budget grammar (the law, not a remembered census) and must stay under the ceiling, in either spelling — plain digits or digit separators; AND (Story 3.9 CI rework iteration 2) an awaited IN-PAGE long-poll — the new-Promise `resolve` template whose body opens with its own deadline constant — may NEVER carry a bare wall literal at all: the class the wake-room-qa:235 runway still carried when CI run 47951715471 killed it (a tick-derived allowance is wider than this 120 s per-command ceiling by law, so such waits live node-side, and a short in-page bound interpolates a NAMED constant — the AUDIT_*_WAIT_MS / dwellMs class the second arm counts, anti-vacuous) (mutation: grow a bare deadline literal past the ceiling, or plant a bare in-page literal on the long-poll deadline, and the matching arm reddens naming the site; planted probe: a budget file anywhere under tools/ is discovered by the walk, never missed by a stale census — witness run: a tools/walk-probe-qa.test.ts carrying both grammars reddens BOTH arms, deleted after). CONNECT_OPEN_TIMEOUT_MS towers over the measured healthy loopback dial (78–789 ms observed at the Story 3.9 CI rework) yet stays inside launch()'s own 20 s port-file bound", () => {
  assert.ok(RESPONSE_TIMEOUT_MS > ENTRY_TIMEOUT_MS, `a response ceiling at or under the ${String(ENTRY_TIMEOUT_MS)} ms entry law would KILL a healthy runway wait mid-command (${String(RESPONSE_TIMEOUT_MS)} ms) — the deadline bounds wedges, not slow-but-alive browsers`);
  assert.ok(RESPONSE_TIMEOUT_MS <= 120_000, `a response ceiling looser than 120 s crowds the tightest law-derived outer budget — the executed-smoke leg rides SMOKE_LEG_TIMEOUT_MS = 20 s + ENTRY_TIMEOUT_MS + 190 s = 300 s at tools/l2-audit.test.ts — and a wedge reds as an anonymous test timeout instead of naming its command (while every legitimate slow command stays under the floor law above, so the ceiling never bites healthy slowness) — mutation: loosen RESPONSE_TIMEOUT_MS past 120 s, or grow a bare deadline literal past the ceiling, and this pin reddens`);
  assert.ok(CONNECT_OPEN_TIMEOUT_MS >= 15_000 && CONNECT_OPEN_TIMEOUT_MS < 20_000, `the connect ceiling must tower over the healthy dial yet stay inside launch()'s own 20 s port-file bound (${String(CONNECT_OPEN_TIMEOUT_MS)} ms)`);
  const HERE = path.dirname(fileURLToPath(import.meta.url));
  const sources: Array<{ p: string; src: string }> = [];
  const walkBudgets = (dir: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walkBudgets(p);
      else if (/\.(mjs|cjs|js|ts)$/.test(e.name)) sources.push({ p, src: readFileSync(p, "utf8") });
    }
  };
  walkBudgets(path.resolve(HERE, ".."));
  // Arm 1 (iteration 1 law, kept): every bare `Date.now() + <digits>`
  // under tools/ — discovered, never remembered — stays under the
  // per-command ceiling. After the iteration-2 re-anchor the in-page
  // members of this class are gone (arm 2 forbids them), so what remains
  // is the node-side poll idiom (the two l2-audit loop bounds) — the
  // anti-vacuity floor moved from 3 files to 1 with that conversion, and
  // arm 2's interpolated census is the load-bearing count now.
  const bareSites = sources.filter(({ src }) => /Date\.now\(\) \+ \d[\d_]*/u.test(src));
  assert.ok(bareSites.length >= 1, `the walk must DISCOVER the remaining bare-budget sites under tools/ (the node-side poll idiom at tools/l2-audit.mjs keeps two) — found ${String(bareSites.length)} (${bareSites.map((s) => s.p).join(", ")}); if the budget grammar was renamed, fix the scan with it or this guard goes silently vacuous`);
  for (const { p, src } of bareSites) {
    let seen = 0;
    for (const m of src.matchAll(/Date\.now\(\) \+ (\d[\d_]*)/gu)) {
      seen += 1;
      assert.ok(Number(m[1].replace(/_/gu, "")) < RESPONSE_TIMEOUT_MS, `${p}: a budget literal of ${m[1]} ms must stay under RESPONSE_TIMEOUT_MS (${String(RESPONSE_TIMEOUT_MS)} ms) — a grown wait would be cut mid-command and red as a fake wedge`);
    }
    assert.ok(seen > 0, `${p}: the budget scan found no Date.now() + <budget> site — a template drift would silence this witness`);
  }
  // Arm 2 (iteration 2 law): the awaited in-page long-poll preamble may
  // only interpolate a named constant. A bare wall literal here is the
  // exact shape that died (wake-room-qa:235's `+ 90000`, run 47951715471
  // both attempts): the tick-law allowance (tools/runner-clock.mjs) can
  // exceed RESPONSE_TIMEOUT_MS — the per-command ceiling would CUT the
  // long-poll mid-command — and the widened figures belong node-side in
  // waitPage, while short healthy-slowness bounds in-page (the l2 audit
  // posture, green runner evidence) ride AUDIT_*_WAIT_MS / dwellMs.
  // The interpolation must NAME an identifier (bare or String()-wrapped):
  // digits inside ${...} are a bare wall literal wearing a costume, and
  // arithmetic like ${5000 + dwellMs} is the reflowed-call class RE-3
  // reddens at the boot anchor (mutation: interpolate ${60000} into a
  // preamble and this arm reddens naming the site). Honest limit, same
  // grammar-exactness as the boot anchor: a REFORMATTED preamble (renamed
  // variable, inserted newline) evades this regex and lands in the
  // manual-review class — bounded, not silent, because DW-144's own
  // per-command deadline reddens any awaited in-page wait past
  // RESPONSE_TIMEOUT_MS naming its command.
  let inpageNamed = 0;
  for (const { p, src } of sources) {
    for (const m of src.matchAll(/new Promise\(\(resolve\) => \{ const deadline = Date\.now\(\) \+ ([^;]*);/gu)) {
      const budget = m[1].trim();
      assert.ok(
        /^\$\{(?:[A-Za-z_$][A-Za-z0-9_$]*|String\([A-Za-z_$][A-Za-z0-9_$]*\))\}$/u.test(budget),
        `${p}: an awaited in-page long-poll carries the bare-or-digit-interpolated wall budget \`Date.now() + ${budget}\` — the class that died at tools/wake-room-qa.test.ts in CI run 47951715471. A TICK-derived allowance exceeds the ${String(RESPONSE_TIMEOUT_MS)} ms per-command ceiling (it would be cut mid-long-poll and red as a fake wedge): move that wait node-side (the waitPage idiom, budget derived from tools/runner-clock.mjs), or interpolate a NAMED constant if the bound is a short healthy-slowness one (the AUDIT_*_WAIT_MS posture at tools/l2-audit.mjs) — planted-probe witness: tools/walk-probe-qa.test.ts with this preamble plus a bare literal reddens HERE naming the file`,
      );
      inpageNamed += 1;
    }
  }
  assert.ok(inpageNamed >= 3, `the walk must DISCOVER the interpolated in-page allowance class (tools/l2-audit.mjs carries five — dwellMs + the four AUDIT_*_WAIT_MS — and tools/report-loop-qa.test.ts one) — found ${String(inpageNamed)}; if the long-poll preamble was renamed, fix the scan with it or this guard goes silently vacuous`);
});

test("DW-144 connect(): a socket that neither opens nor errors within the deadline REJECTS naming the url and CLOSES the half-dialled socket (a wedged browser must never park the caller); a late open after the red cannot resolve anything (settled guard)", { timeout: 20_000 }, async () => {
  const Real = (globalThis as { WebSocket: unknown }).WebSocket;
  const dialled: FakeSocket[] = [];
  class WedgedWs extends FakeSocket {
    constructor(url: string) {
      super(url);
      dialled.push(this); // NO open, NO error — exactly the CI wedge shape
    }
  }
  (globalThis as Record<string, unknown>).WebSocket = WedgedWs;
  try {
    const t0 = Date.now();
    await assert.rejects(
      CdpClient.connect("ws://127.0.0.1:9/devtools/browser/wedged", { openTimeoutMs: 500 }),
      /CDP websocket connect to ws:\/\/127\.0\.0\.1:9\/devtools\/browser\/wedged never OPENED within 500 ms/u,
      "the open deadline REJECTS naming the url",
    );
    assert.ok(Date.now() - t0 < 10_000, "the red arrives on the deadline, not after the test budget");
    assert.equal(dialled.length, 1);
    assert.equal(dialled[0]!.closed, true, "the red path closes the half-dialled socket (no leaked dial behind the failure)");
    dialled[0]!.fire("open"); // the wedge "recovers" late — the settled guard must swallow it
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(dialled[0]!.listeners.has("message"), false, "the late open constructed NO live client over the half-dialled socket (the CdpClient constructor would attach its message listener here — drop the settled guard in cdp.mjs and this reds)");
  } finally {
    (globalThis as Record<string, unknown>).WebSocket = Real;
  }
});

test("DW-144 send(): a command whose response never arrives REJECTS on the per-command deadline NAMING the command, drains the pending map, and a late real response then no-ops (mutation: drop the setTimeout arm in cdp.mjs send() and this leg strands to its timeout — RED; shrink RESPONSE_TIMEOUT_MS under 90 s and the floor pin above reddens)", { timeout: 20_000 }, async () => {
  const ws = new FakeSocket("ws://x");
  const client = clientOver(ws);
  const doomed = client.send("Runtime.evaluate", { expression: "1" }, "S1", { responseTimeoutMs: 500 });
  const frame = ws.lastFrame();
  let outcome = "PENDING";
  doomed.then(() => (outcome = "resolved"), (e: Error) => (outcome = `rejected: ${e.message}`));
  await new Promise((r) => setTimeout(r, 1_000));
  assert.match(outcome, /^rejected: CDP Runtime\.evaluate response deadline: no reply within 500 ms/u, "the wedged command reddens NAMING the method (the gate fails legibly)");
  assert.equal(client.pending.size, 0, "the deadline drains the pending id — nothing is stranded");
  ws.emitMessage({ id: Number(frame.id), result: { ok: true } }); // the late answer must find nothing to settle
  assert.equal(client.pending.size, 0, "the late response re-registers nothing — the drained id stays drained after the late frame lands (mutation: drop the pending.delete in send()'s deadline arm and the late response re-enters the map — this reds)");
  // The healthy posture survives the plumbing: a answered command still
  // resolves normally under the default ceiling.
  const healthy = client.send("Page.enable");
  ws.emitMessage({ id: Number(ws.lastFrame().id), result: { ok: true } });
  assert.deepEqual(await healthy, { ok: true });
});

test("DW-144 send(): the deadline timer is DISARMED the moment the reply arrives — a green command must never hold the test process open (counted against the live Timeout handles around the command)", { timeout: 20_000 }, async () => {
  const ws = new FakeSocket("ws://x");
  const client = clientOver(ws);
  const count = () => process.getActiveResourcesInfo().filter((r) => r === "Timeout").length;
  const before = count();
  const p = client.send("Page.enable", {}, undefined, { responseTimeoutMs: 60_000 });
  assert.equal(count(), before + 1, "an in-flight command arms exactly one deadline timer");
  ws.emitMessage({ id: Number(ws.lastFrame().id), result: { ok: true } });
  assert.deepEqual(await p, { ok: true });
  await new Promise((r) => setImmediate(r));
  assert.equal(count(), before, "the resolved command cleared its timer (mutation: resolve without clearTimeout and the process stays held open behind green legs)");
});

test("DW-144 send(): the deadline timer is DISARMED on the REJECT settle too — when the socket close/error abort path fails a pending command through the reject wrapper, the command must not hold the test process open for the rest of the response ceiling (the never-park law on its abort leg; mutation: drop the clearTimeout in cdp.mjs send()'s pending reject wrapper and this leg reds at the handle-count assert)", { timeout: 20_000 }, async () => {
  const ws = new FakeSocket("ws://x");
  const client = clientOver(ws);
  const count = () => process.getActiveResourcesInfo().filter((r) => r === "Timeout").length;
  const before = count();
  const doomed = client.send("Page.enable");
  assert.equal(count(), before + 1, "an in-flight command arms exactly one deadline timer");
  const settled = doomed.catch(() => undefined);
  ws.fire("close"); // the constructor's failPending rejects every pending command through the same wrapper
  await settled;
  await new Promise((r) => setImmediate(r));
  assert.equal(count(), before, "the rejected command cleared its timer — an aborted command never parks the runner for the remaining ceiling (mutation: remove the wrapper's clearTimeout and a live Timeout survives)");
  assert.equal(client.pending.size, 0, "the abort path drains the pending map");
});

test("DW-144 evaluate(): a responseTimeoutMs handed to the evaluate seam REACHES the command deadline — headless, so a browserless runner cannot lose the pass-through (the real-browser wedged leg also owns it, but only where Chrome exists; mutation: drop the responseTimeoutMs pass-through in cdp.mjs evaluate() and the command rides the 120 s default — no red within the race, this leg reddens)", { timeout: 20_000 }, async () => {
  const ws = new FakeSocket("ws://x");
  const client = clientOver(ws);
  let outcome = "PENDING";
  client.evaluate("1 + 1", "S1", { responseTimeoutMs: 500 }).then(() => (outcome = "resolved"), (e: Error) => (outcome = `rejected: ${e.message}`));
  await new Promise((r) => setTimeout(r, 1_000));
  assert.match(outcome, /^rejected: CDP Runtime\.evaluate response deadline: no reply within 500 ms/u, "the seam forwards the ceiling — the deadline bit at 500 ms, not at the 120 s default");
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
