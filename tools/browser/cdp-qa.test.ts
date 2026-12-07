// Story 3.7 QA (AD-18, the audit's never-hang law): the dead-socket posture
// of the hand-written CDP client. A browser that dies mid-run must redden
// the audit (the leg's harness-error path), never strand it: every
// in-flight send() rejects on the socket's close/error events, and a send
// onto an already-closed socket rejects at once (a dead WebSocket drops
// sent frames silently - observed - so no pending id may be queued). Two
// tiers: a fake transport for the exact law bytes, and one REAL-browser
// leg that kills the launched process mid-command and bounds the settle.
// Hermetic: the real leg launches and tears down its own browser (own
// scratch profile, own ephemeral port), depends on no other leg.
import test from "node:test";
import assert from "node:assert/strict";
import { CdpClient, CONNECT_OPEN_TIMEOUT_MS } from "./cdp.mjs";
import { discoverBrowser, launch } from "./chrome.mjs";

// A minimal transport with the one field the law reads: readyState.
class DeadSocket {
  readyState = 1; // OPEN
  readonly sent: string[] = [];
  private readonly listeners = new Map<string, Array<() => void>>();
  addEventListener(type: string, cb: () => void): void {
    const l = this.listeners.get(type) ?? [];
    l.push(cb);
    this.listeners.set(type, l);
  }
  send(data: string): void {
    this.sent.push(data);
  }
  close(): void {
    this.readyState = 3;
  }
  fire(type: string): void {
    for (const cb of this.listeners.get(type) ?? []) cb();
  }
}

test("dead-socket law (fake transport): the close event REJECTS every pending command ('aborted: connection closed'), and send() onto a CLOSED socket REJECTS immediately ('not sent: connection closed') without queueing a pending id - no command may survive its socket (mutation: delete the close/error listeners or the readyState guard in cdp.mjs and both legs strand -> this bounded race reddens)", { timeout: 20_000 }, async () => {
  const ws = new DeadSocket();
  const client = new CdpClient(ws as unknown as WebSocket);
  const inFlight = client.send("Runtime.evaluate", { expression: "1" });
  let outcome = "PENDING";
  inFlight.then(() => (outcome = "resolved")).catch((e: Error) => (outcome = `rejected: ${e.message}`));
  ws.readyState = 3;
  ws.fire("close");
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(outcome, "rejected: CDP Runtime.evaluate aborted: connection closed", "the in-flight command rejects when the socket closes");
  assert.equal(client.pending.size, 0, "the pending map drains - nothing is stranded");
  const post = client.send("Page.enable");
  await assert.rejects(post, /CDP Page\.enable not sent: connection closed/u, "a fresh command on a dead socket rejects at once instead of being dropped into it");
});

// DW-144 (Story 3.9 CI rework): the WEDGED-responder posture — the socket
// stays open, the browser process stays alive, but a command never gets a
// response (the shape behind CI run 47872792173's 30-49 min park). The
// kill legs above own the close/error paths; this leg owns the deadline:
// an in-page promise that never settles must REDDEN the send within its
// responseTimeoutMs, naming the command, while the browser is otherwise
// perfectly healthy (every other command still answers).
test("wedged responder (REAL browser, bounded): an in-page promise that never settles reddens the send on its per-command deadline NAMING Runtime.evaluate within the bound - and the same still-live client keeps answering later commands (the deadline bounds the wedge, not the session; mutation: drop the setTimeout arm in cdp.mjs send() and this leg strands to its timeout, RED)", { timeout: 90_000, skip: discoverBrowser("chrome") == null ? "loud skip: no Chrome binary via the standard paths or ARCADE_CHROME - on a browser box this leg must execute" : false }, async () => {
  const b = await launch("chrome");
  try {
    const t0 = Date.now();
    const cdp = await CdpClient.connect(b.wsUrl);
    const connectMs = Date.now() - t0;
    assert.ok(connectMs < CONNECT_OPEN_TIMEOUT_MS, `a healthy loopback dial measured ${String(connectMs)} ms - the CONNECT_OPEN_TIMEOUT_MS ceiling itself must never bite a live browser (DW-144 sizing witness: the assert rides the ceiling it names, never a tighter hand-picked budget)`);
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const s = await cdp.attachTo(targetId);
    await cdp.pageEnable(s);
    await cdp.runtimeEnable(s);
    const load = cdp.waitFor("Page.loadEventFired", 15_000, s);
    await cdp.pageNavigate("about:blank", s);
    await load;
    const wedged = cdp.evaluate("new Promise(() => {})", s, { awaitPromise: true, responseTimeoutMs: 3_000 });
    const outcome = await Promise.race([
      wedged.then(() => "resolved").catch((e: Error) => `rejected: ${e.message}`),
      new Promise((r) => setTimeout(() => r("HANG > 6 s"), 6_000)),
    ]);
    assert.match(outcome, /^rejected: CDP Runtime\.evaluate response deadline: no reply within 3000 ms/u, `a never-settling command must REJECT on its deadline naming the command (observed: ${outcome})`);
    const stillAlive = await cdp.evaluate("1 + 1", s);
    assert.equal(stillAlive, 2, "the browser answers the NEXT command - the deadline cut the wedge, it did not break the session");
  } finally {
    await b.close().catch(() => undefined);
  }
});

test("killed browser mid-run (REAL browser, bounded): with a command in flight, process.kill of the launched browser REJECTS that command within 6 s (never HANGs), and the launch handle's close() completes on the external kill (teardown law, hermetic profile removal)", { timeout: 90_000, skip: discoverBrowser("chrome") == null ? "loud skip: no Chrome binary via the standard paths or ARCADE_CHROME - on a browser box this leg must execute" : false }, async () => {
  const b = await launch("chrome");
  try {
    const cdp = await CdpClient.connect(b.wsUrl);
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const s = await cdp.attachTo(targetId);
    await cdp.pageEnable(s);
    await cdp.runtimeEnable(s);
    const load = cdp.waitFor("Page.loadEventFired", 15_000, s);
    await cdp.pageNavigate("about:blank", s);
    await load; // the session is READY before the kill: the leg's subject is death-mid-run, never a race against boot
    const inFlight = cdp.evaluate("new Promise((r) => setTimeout(() => r('never-arrives'), 30000))", s, { awaitPromise: true });
    await new Promise((r) => setTimeout(r, 250)); // the command is in flight when the browser dies
    process.kill(b.pid);
    const outcome = await Promise.race([
      inFlight.then(() => "resolved").catch((e: Error) => `rejected: ${e.message}`),
      new Promise((r) => setTimeout(() => r("HANG > 6 s"), 6_000)),
    ]);
    assert.match(outcome, /^rejected/u, `a browser that dies mid-command must REJECT the in-flight command (the audit then reddens the leg), not hang it (observed: ${outcome})`);
    const closed = await Promise.race([
      b.close().then(() => "closed"),
      new Promise((r) => setTimeout(() => r("CLOSE HANG > 10 s"), 10_000)),
    ]);
    assert.equal(closed, "closed", "close() completes after an external kill - exitCode-null signal death must not hang the teardown (the scratch profile is removed whatever happened in between)");
  } finally {
    await b.close().catch(() => undefined);
  }
});
