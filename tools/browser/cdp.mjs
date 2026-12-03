// Story 3.7 (AD-18): the hand-written Chrome DevTools Protocol client for
// the L2 room audit — ZERO dependencies: Node's global WebSocket (Node 24
// LTS ships it; the engines floor is 26), JSON frames, integer command ids,
// event fan-out. Deliberately tiny: only the domains tools/l2-audit.mjs
// actually drives (Page, Runtime, Input, Accessibility, Fetch, Emulation,
// Target) — a missing domain is a feature request, not a shim.
// DW-15 isolation note: this client must NEVER share a process with
// ci/l1-gate.mjs (which POISONS globalThis.WebSocket inside its sandbox) —
// per-file process isolation under node --test makes that structural.

export class CdpClient {
  /** Connect to a browser-level webSocketDebuggerUrl. Resolves once the
   * socket is OPEN (the CDP handshake is just frames). */
  static connect(wsUrl) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      ws.addEventListener("open", () => resolve(new CdpClient(ws)));
      ws.addEventListener("error", () => reject(new Error(`CDP websocket connect failed: ${wsUrl}`)));
    });
  }

  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.handlers = new Map(); // method -> Set<cb>
    ws.addEventListener("message", (ev) => this.onMessage(String(ev.data)));
    // A dead socket must not strand its in-flight commands: every pending
    // send() REJECTS on close/error, so a browser that dies mid-run reddens
    // the audit's leg (the harness-error path) instead of hanging the whole
    // audit forever (the killed-browser posture, witnessed by
    // tools/browser/cdp-qa.test.ts at both tiers).
    const failPending = (reason) => {
      for (const p of this.pending.values()) p.reject(new Error(`CDP ${p.method} aborted: ${reason}`));
      this.pending.clear();
    };
    ws.addEventListener("close", () => failPending("connection closed"));
    ws.addEventListener("error", () => failPending("connection error"));
  }

  onMessage(raw) {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (msg.id != null) {
      const p = this.pending.get(msg.id);
      if (p != null) {
        this.pending.delete(msg.id);
        // Error response frames carry NO method field — the name comes from
        // the pending entry the command registered.
        if (msg.error != null) p.reject(new Error(`CDP ${p.method} failed: ${JSON.stringify(msg.error)}`));
        else p.resolve(msg.result);
      }
      return;
    }
    if (msg.method != null) {
      // Flatten-attached session events carry the frame's sessionId —
      // merge it into the payload so per-session listeners can filter.
      const payload = { ...(msg.params ?? {}) };
      if (msg.sessionId != null && payload.sessionId == null) payload.sessionId = msg.sessionId;
      for (const cb of this.handlers.get(msg.method) ?? []) cb(payload);
      for (const cb of this.handlers.get("*") ?? []) cb(msg);
    }
  }

  /** Subscribe to an event method (or "*" for every event). Returns the
   * unsubscribe function. */
  on(method, cb) {
    const set = this.handlers.get(method) ?? new Set();
    set.add(cb);
    this.handlers.set(method, set);
    return () => set.delete(cb);
  }

  send(method, params = {}, sessionId = undefined) {
    // A closed/closing socket DROPS sent frames silently (observed at the
    // cdp-qa tier: after a killed browser, ws.send neither throws nor
    // answers) — reject at once instead of stranding a pending id.
    if (this.ws.readyState >= 2) return Promise.reject(new Error(`CDP ${method} not sent: connection closed`));
    const id = this.nextId++;
    const frame = { id, method, params };
    if (sessionId != null) frame.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify(frame));
    });
  }

  /** Attach flat to a page target: every subsequent session-scoped command
   * passes the returned sessionId (no separate transport). */
  async attachTo(targetId) {
    const { sessionId } = await this.send("Target.attachToTarget", { targetId, flatten: true });
    return sessionId;
  }

  /** Runtime.evaluate with a returnByValue JSON round-trip (the page QA
   * surface reads — arcadeDebug rows — are plain data by law, AD-24). */
  async evaluate(expression, sessionId, { awaitPromise = false } = {}) {
    const r = await this.send(
      "Runtime.evaluate",
      { expression, returnByValue: true, awaitPromise },
      sessionId,
    );
    if (r.exceptionDetails != null) {
      throw new Error(`page eval threw: ${String(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)}`);
    }
    return r.result?.value;
  }

  /** Wait for a one-shot event (with a hard timeout — a hung page is an
   * audit RED, never a hung audit). */
  waitFor(method, timeoutMs, sessionId = undefined) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        off();
        reject(new Error(`CDP event ${method} not seen within ${String(timeoutMs)} ms`));
      }, timeoutMs);
      const off = this.on(method, (params) => {
        if (sessionId != null && params.sessionId !== sessionId) return;
        clearTimeout(timer);
        off();
        resolve(params);
      });
    });
  }

  // --- the domain conveniences the audit calls by name ---------------------

  pageNavigate(url, sessionId) {
    return this.send("Page.navigate", { url }, sessionId);
  }
  runtimeEnable(sessionId) {
    return this.send("Runtime.enable", {}, sessionId);
  }
  pageEnable(sessionId) {
    return this.send("Page.enable", {}, sessionId);
  }
  captureScreenshot(sessionId, { format = "png", clip } = {}) {
    return this.send("Page.captureScreenshot", { format, clip }, sessionId);
  }
  keyDown(key, sessionId, { code, keyCode = 0, text = "" } = {}) {
    return this.send("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode: keyCode, text }, sessionId);
  }
  keyUp(key, sessionId, { code, keyCode = 0 } = {}) {
    return this.send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: keyCode }, sessionId);
  }
  async keyTap(key, code, keyCode, sessionId) {
    // The text field is what makes Blink emit the keypress/char event —
    // a focused BUTTON activates on Enter via keypress("\r"), so a keyDown
    // frame without text moves focus fine but never presses the button.
    const text = key.length === 1 ? key : key === "Enter" ? "\r" : "";
    await this.keyDown(key, sessionId, { code, keyCode, text });
    await this.keyUp(key, sessionId, { code, keyCode });
  }
  mouse(type, x, y, sessionId, extra = {}) {
    return this.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1, ...extra }, sessionId);
  }
  fullAxTree(sessionId) {
    return this.send("Accessibility.getFullAXTree", {}, sessionId);
  }
  setEmulatedMedia(prefersReducedMotion, sessionId) {
    return this.send(
      "Emulation.setEmulatedMedia",
      { features: [{ name: "prefers-reduced-motion", value: prefersReducedMotion }] },
      sessionId,
    );
  }
  fetchEnable(patterns, sessionId, requestStage = "Request") {
    return this.send("Fetch.enable", { patterns, handleAuthRequests: false, requestStage }, sessionId);
  }
  fetchFailRequest(requestId, errorReason, sessionId) {
    return this.send("Fetch.failRequest", { requestId, errorReason }, sessionId);
  }
  fetchContinueRequest(requestId, sessionId) {
    return this.send("Fetch.continueRequest", { requestId }, sessionId);
  }

  close() {
    try {
      this.ws.close();
    } catch {
      // already closed
    }
  }
}
