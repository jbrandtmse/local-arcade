// Story 1.8 (AD-16): the storage/identity service — the spine's SVC
// "storage/identity" box, realized as ONE core module (Design Notes 1: the
// box names one service; splitting identity from scores would scatter the
// `arcade.*` law). Three parts:
//
// 1. Identity — `visitorId()`: read `arcade.visitor`, UUIDv4-shape-validate,
//    else generate via the injected `uuidFn` (default crypto.randomUUID(),
//    verified present in Node 26 and evergreen Chrome/Edge) and write ONCE.
//    A corrupt stored value regenerates + rewrites (self-heal — inference).
//    Nothing else about the visitor exists anywhere (no other key, no PII).
// 2. Table state — Personal Bests persisted under
//    `arcade.pb.<visitorId>.<gameId>` as `{initials, score, hib}` (Story 3.8,
//    CAP-11 half: `hib` is the score direction stamped AT WRITE from the
//    game's AD-12 `scoreHigherIsBetter` (the per-game resolver option below;
//    the global `higherIsBetter` option stays the fallback). A pre-stamp
//    record parses with the M0 default true. A refurbish that flips the
//    direction makes the stored record's stamped direction incomparable —
//    the best reads LEGACY: excluded from `rowsFor` ranking and marked in
//    `state()`. The flip never rewrites the device bytes (AD-16 continuity:
//    legacy is a read-time comparison; PBs survive keyed on the stable
//    gameId). The score-SCALE half of CAP-11 stays parked (spec 3.8 —
//    no machine-representable form in any contract artifact).), plus a
//    Patron-run ring that is
//    RUNTIME-ONLY: derived seeds replay the same Patron runs every boot
//    (1.6 `derivedSeed`), so persisting them would store recomputable,
//    potentially-stale state (inference). Missing initials get a
//    kernel-derived anonymous pseudonym [A-Z]{3} (inference, labelled: the
//    derivation shape itself): Patron — deterministic
//    from the run's RESOLVED seed (AD-4 currency); visitor — from
//    (visitorId, gameId, run tick). The derivation is pure integer mixing
//    over the seed/identity triple (extends the `derivedSeed` idiom at
//    scheduler.ts:48-53 — a new tiny hash because the sibling returns
//    32-bit seeds, not letters); no `Math.random`, no wall clock anywhere.
//    Game-supplied initials sanitize to exactly 3 chars from A-Z (NFR-5:
//    PII never enters the table; sanitize, never reject-crash).
// 3. Reads — `rowsFor(gameId)`: the content law (no PB → best Patron row
//    alone; PB → PB row first, then the best Patron row; both empty → [] so
//    the CAP-8 score zone stays honestly empty) under the AD-28 cap-2 view
//    (the measured B0-face fit law: baselines 177/309, a 3rd collides with
//    the NEXT floor — the collision law in the painter stays the loud
//    guard). `state()` is the plain-data debug view for arcadeDebug.storage.
//
// Ingest — `ingest(records, ctx)` is a pure loop over the ALREADY-drained
// records (AD-23 single-drainer: the ingest leg rides the patrons system's
// existing drain, this module never calls drainEvents); classification and
// seed come from the caller's ctx closures over scheduler + seat (the 1.6
// BusyGate / 1.7 faultedFor deferred-closure injection idiom). Idle-classified
// scoreSubmitted records NEITHER PB nor Patron row — an authoring oddity
// must not fabricate history (CAP-8 honesty; recorded in the debug view only).
//
// Storage port — `getItem`/`setItem` injected; the default port reaches
// `globalThis.localStorage` (a missing global is a thrown access), and the
// SERVICE wraps EVERY port call in try/catch: quota / private-mode degrades
// to an in-memory session (writes mirror into the
// memory overlay first, reads fall back to it) with zero supervisor faults
// — a private-mode browser is a device-layer condition, not a room fault
// (the room-never-crashes law binds; inference, labelled). Node has no
// `localStorage` global — tests inject a Map-backed fake (hermetic; identity
// seeded per test).
//
// The sim never sees any of this (AD-16): the table never enters tick input,
// snapshot, or stateHash; this module imports core only (loop event records)
// and games/** imports nothing. No DOM beyond the injected port.

import type { EventRecord } from "./loop.ts";
// Story 3.11 (AD-26/AD-16): the recording ring — the SECOND service in this
// one module (AD-16's sole-device-store-owner law: a second store-touching
// core module is banned, so the ring rides here beside the identity/PB
// service and core/recorder.ts stays store-blind).
import type { RunRecording } from "./recorder.ts";
import { RECORDING_BYTE_BUDGET_BYTES } from "./tuning.ts";
import type { CabinetPlacement } from "./room/cabinets.ts";
import { gamePlacements } from "../generated/game-placements.ts";

// --- keys, shape laws, and the exported pin constants -------------------------

/** The visitor-identity key (AD-16: the `arcade.*` namespace). */
export const VISITOR_KEY = "arcade.visitor";

/** Personal-Best key prefix: `arcade.pb.<visitorId>.<gameId>` — the key
 * carries both legs of the (stable gameId, visitorId) pair (FR-7; AD-9's
 * stable-across-refurbish leg is the gameId one). */
export const PB_KEY_PREFIX = "arcade.pb.";

/** UUIDv4 shape, validated on READ (a stored value that fails regenerates +
 * rewrites — self-heal) and on WRITE of a generated value. */
export const UUID_V4_SHAPE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Initials law (NFR-5): exactly 3 chars A–Z — uppercase, strip, slice,
 * pad; the pad char is (inference, labelled: era scoreboard convention). */
export const INITIALS_LENGTH = 3;
export const INITIALS_PAD_CHAR = "X";

/** AD-28 fit law (measured, lead probe 2026-11-24 against the real painter
 * + authored B0 data): the view caps at 2 rows — PB + best Patron; the
 * Patron-only view keeps best 1. A 3rd row would collide with the 0.18m
 * NEXT floor (baselines 177/309 fit, the 3rd throws) — the painter's
 * collision law stays the guard, this cap keeps it unreachable by law. */
export const SCORE_ROW_CAP = 2;

/** Patron-run ring bound — runtime-only, LABELLED PLACEHOLDER (the spine
 * defers numeric thresholds; the SEAT_EVENT_WINDOW push/shift + supervisor
 * ring idiom, Rule 2). 32 rows covers every run a browser session replays. */
export const PATRON_RUN_RING_MAX = 32;

/** Idle-classified scoreSubmitted ring — debug view only (never a PB, never
 * a Patron row: CAP-8 honesty). LABELLED PLACEHOLDER, same idiom. */
export const IDLE_RUN_RING_MAX = 16;

// --- types -------------------------------------------------------------------

/** The injected device slice (Map-backed fakes in tests; the browser
 * default wraps localStorage behind this module's try/catch). */
export interface StoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface PersonalBest {
  initials: string;
  score: number;
  /** The score direction this best was EARNED under, stamped at write
   * (Story 3.8, CAP-11 half; true = higher wins). A record written before
   * the stamp exists reads as the M0 default `true`. The current per-game
   * direction comes from the `higherIsBetterFor` resolver — a record whose
   * `hib` differs from it is LEGACY (incomparable, never ranked). */
  hib: boolean;
}

/** The debug-view PB record (Story 3.8): the stored record plus the
 * read-time LEGACY mark — true when the stamped direction no longer matches
 * the game's current direction (a direction-flipping refurbish). */
export interface PersonalBestDebug extends PersonalBest {
  legacy: boolean;
}

export interface PatronRunRow {
  gameId: string;
  initials: string;
  score: number;
  /** Sim time of the scoreSubmitted record (AD-3: stamped by tick). */
  tick: number;
}

export interface IdleRunRow {
  gameId: string;
  score: number;
  tick: number;
}

export type RunKind = "visitor" | "patron" | "idle";

export interface IngestContext {
  /** Occupancy classification, main.ts closures over scheduler + seat:
   * scheduler occupancy BEFORE seat state (occupancy-first), else idle. */
  kindOf: (gameId: string) => RunKind;
  /** The run's RESOLVED seed (the scheduler's `lastSeed` — AD-4 currency). */
  seedOf: (gameId: string) => number;
  /** The patrons body's tick stamp (drawTick) — sim time, never a clock. */
  tick: number;
}

export interface StorageState {
  visitorId: string;
  /** Personal Bests this service has touched, keyed by gameId, each marked
   * with the read-time LEGACY flag (Story 3.8, CAP-11 half). */
  personalBests: Record<string, PersonalBestDebug>;
  patronRuns: readonly PatronRunRow[];
  idleRuns: readonly IdleRunRow[];
  /** True once a port read/write threw (quota / private mode — labelled,
   * zero faults; the session keeps its in-memory overlay). */
  degraded: boolean;
  lastIngestTick: number;
}

export interface ScoreSubmittedInput {
  gameId: string;
  score: number;
  initials?: string;
}

export interface StorageService {
  /** Read-or-generate the visitor id (eagerly at boot — "first visit
   * generates"). Written once; read back without rewrite on a reload. */
  visitorId(): string;
  /** One classified score: visitor → Personal Best (iff better); patron →
   * Patron-run ring row. `seed` is the run's resolved seed (patron) or
   * null. Idle classification never calls this (ingest records it in the
   * debug view only). */
  recordScoreSubmitted(entry: ScoreSubmittedInput, kind: "visitor" | "patron", seed: number | null, tick: number): void;
  /** Pure loop over ALREADY-drained records (AD-23: no drain here) — the
   * patrons body's one ingest leg. */
  ingest(records: readonly EventRecord[], ctx: IngestContext): void;
  /** The content-law view for the score zone: [] while the table is empty
   * (the 1.4 CAP-8 zone stays empty byte-unchanged). */
  rowsFor(gameId: string): readonly string[];
  /** Plain-data debug view (the arcadeDebug.storage record). */
  state(): StorageState;
}

export interface StorageServiceOptions {
  storage?: StoragePort;
  uuidFn?: () => string;
  /** Higher-wins Personal Best law at M0: the whole-service fallback
   * direction, used when the per-game resolver has no answer (default
   * true). Story 3.8 wires `higherIsBetterFor` as the primary source. */
  higherIsBetter?: boolean;
  /** Story 3.8 (CAP-11 half, AD-12): the per-game score direction, wired
   * from the registry entry's `scoreHigherIsBetter` (core/main.ts). `undefined`
   * means no answer for that id — the `higherIsBetter` fallback decides. */
  higherIsBetterFor?: (gameId: string) => boolean | undefined;
}

// --- initials sanitize + pseudonym derivation ---------------------------------

/** Uppercase, strip everything outside A-Z, slice to 3, pad to 3 (the
 * matrix order: uppercase, strip, slice, pad). Never rejects — game-supplied
 * text that cannot be initials still yields 3 harmless letters (NFR-5). */
export function sanitizeInitials(raw: string): string {
  const kept = raw.toUpperCase().replace(/[^A-Z]/g, "").slice(0, INITIALS_LENGTH);
  return kept.padEnd(INITIALS_LENGTH, INITIALS_PAD_CHAR);
}

/** Present initials count as supplied only when they carry at least one
 * letter — anything else is treated as missing and gets the pseudonym. */
export function isUsableInitials(raw: unknown): raw is string {
  return typeof raw === "string" && /[A-Za-z]/.test(raw);
}

/** FNV-1a-style 32-bit string mix + xorshift-multiply steps — the
 * `derivedSeed` integer-mix family (Math.imul keeps products exact), here
 * shaping LETTERS instead of seeds. No Math.random, no wall clock: the same
 * inputs always spell the same three letters, across reloads and browsers. */
function mixAscii(h: number, s: string): number {
  let x = h >>> 0;
  for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return x;
}

function mixStep(h: number): number {
  let x = h >>> 0;
  x ^= x << 13;
  x >>>= 0;
  x ^= x >>> 17;
  x ^= x << 5;
  x >>>= 0;
  return (x + 0x9e3779b1) >>> 0;
}

function lettersFrom(seed32: number): string {
  let x = seed32 >>> 0;
  let out = "";
  for (let i = 0; i < INITIALS_LENGTH; i++) {
    x = mixStep(x);
    out += String.fromCharCode(65 + (x % 26));
  }
  return out;
}

/** Patron pseudonym: letters from the run's RESOLVED seed — the same
 * derived seed replays the same run next boot, so the same Patron returns
 * with the same scoreboard name (AD-4 currency). */
export function patronPseudonym(seed: number): string {
  return lettersFrom(mixAscii(0x811c9dc5, `patron:${seed >>> 0}`));
}

/** Visitor missing-initials pseudonym: letters from
 * (visitorId, gameId, run tick). Stable for that triple; reload stability
 * for a Personal Best comes from the persisted PB record, not re-derivation. */
export function visitorPseudonym(id: string, gameId: string, tick: number): string {
  return lettersFrom(mixAscii(0x811c9dc5, `visitor:${id}|${gameId}|${tick >>> 0}`));
}

/** Row rendering: `INITIALS SCORE` — initials first (they never exceed the
 * 3-letter law), plain score. Exported so pins never retype the format. */
export function rowText(r: { initials: string; score: number }): string {
  return `${r.initials} ${r.score}`;
}

// --- the service ---------------------------------------------------------------

/** The browser-edge default port: `globalThis.localStorage`. A missing
 * global is a thrown access — the service's `read()`/`write()` try/catch
 * turns that (and quota / private mode) into a labelled degrade; the
 * session keeps its memory overlay. */
function localStoragePort(): StoragePort {
  return {
    getItem: (key) => {
      const ls = (globalThis as { localStorage?: { getItem(k: string): unknown } }).localStorage;
      if (ls == null) throw new Error("storage: globalThis.localStorage is unavailable");
      const v = ls.getItem(key);
      return typeof v === "string" ? v : null;
    },
    setItem: (key, value) => {
      const ls = (globalThis as { localStorage?: { setItem(k: string, v: string): void } }).localStorage;
      if (ls == null) throw new Error("storage: globalThis.localStorage is unavailable");
      ls.setItem(key, value);
    },
  };
}

/** Story 2.4 (additive): the same browser-edge port, handed to a second
 * single-owner service (core/settings.ts) without that module ever naming
 * the device store — the name stays localStorage-free so the storage
 * single-owner scan in core/no-ui-dom.test.ts keeps its one-owner law. */
export function browserStoragePort(): StoragePort {
  return localStoragePort();
}

// DW-30 (Story 3.15, the http-origin mislabel class): crypto.randomUUID is a
// SECURE-CONTEXT API — on an http origin the call TypeErrors, and pre-DW-30
// that TypeError minted mid-boot (main.ts's bootEpoch sat outside every
// guard), so bootArcade's catch mislabelled a HEALTHY room as "the arcade
// didn't open". The whole Core mints through this ONE guarded function —
// core/main-glue.test.ts's single-site scan pins that law; do not add a
// second .randomUUID call site. It rides the native function when the
// context offers it (the deployed posture is https, AD-20), and otherwise —
// absent property, shadowed property, or an engine that exposes it and still
// throws — mints a shape-legal v4 off Math.random with the version nibble
// stamped 4 and the variant nibble inside [89ab] (the UUID_V4_SHAPE law
// above, which every caller re-reads). Not a security-grade id: the room
// needs uniqueness, not secrecy — the same posture FNV ids already take.
export function mintUuidV4(): string {
  const holder = (globalThis as { crypto?: Crypto }).crypto;
  const native = holder?.randomUUID;
  if (typeof native === "function") {
    try {
      return native.call(holder);
    } catch {
      // fall through to the fallback mint (the DW-30 condition, executed)
    }
  }
  const hex = (n: number): string => {
    let s = "";
    for (let i = 0; i < n; i += 1) s += Math.floor(Math.random() * 16).toString(16);
    return s;
  };
  const variant = "89ab"[Math.floor(Math.random() * 4)]!;
  return `${hex(8)}-${hex(4)}-4${hex(3)}-${variant}${hex(3)}-${hex(12)}`;
}

export function createStorageService(opts: StorageServiceOptions = {}): StorageService {
  const port = opts.storage ?? localStoragePort();
  const uuidFn = opts.uuidFn ?? mintUuidV4;
  const higherIsBetter = opts.higherIsBetter ?? true;

  // The live direction for one game (Story 3.8): the per-game resolver (the
  // registry's `scoreHigherIsBetter`) first, the whole-service fallback
  // otherwise. Read fresh on every call — a refurbish's flipped direction
  // lands at next boot's wiring, never by rewriting stored bytes.
  function directionFor(gameId: string): boolean {
    return opts.higherIsBetterFor?.(gameId) ?? higherIsBetter;
  }

  // The session overlay: every write lands here FIRST (so a throwing port
  // still reads back through this service), reads consult it before the
  // port. A reload is a NEW service over the port — that is the persistence
  // path; the overlay only makes a degraded session serve its own writes.
  const memory = new Map<string, string>();
  let degraded = false;

  function read(key: string): string | null {
    const mem = memory.get(key);
    if (mem !== undefined) return mem;
    try {
      const v = port.getItem(key);
      return v == null ? null : v;
    } catch {
      degraded = true; // device-layer condition, not a room fault (labelled)
      return null;
    }
  }

  function write(key: string, value: string): void {
    memory.set(key, value);
    try {
      port.setItem(key, value);
    } catch {
      degraded = true;
    }
  }

  // --- identity ---------------------------------------------------------------
  let id: string | null = null;

  function visitorId(): string {
    if (id != null) return id;
    const stored = read(VISITOR_KEY);
    if (stored != null && UUID_V4_SHAPE.test(stored)) {
      id = stored;
      return stored; // returning visit: read back, NO rewrite
    }
    // First visit — or a corrupt stored value self-heals (regenerate +
    // rewrite, inference).
    const fresh = uuidFn();
    if (!UUID_V4_SHAPE.test(fresh)) {
      throw new Error(`storage: the uuidFn returned "${fresh}" — not a UUIDv4 (identity law, AD-16)`);
    }
    write(VISITOR_KEY, fresh);
    id = fresh;
    return fresh;
  }

  // --- Personal Bests -----------------------------------------------------------
  const pbCache = new Map<string, PersonalBest>(); // games this service touched (debug view)

  function pbKey(gameId: string): string {
    return `${PB_KEY_PREFIX}${visitorId()}.${gameId}`; // key = (stable gameId, visitorId)
  }

  function parsePb(raw: string): PersonalBest | null {
    try {
      const v = JSON.parse(raw) as { initials?: unknown; score?: unknown; hib?: unknown } | null;
      if (v == null || typeof v.initials !== "string" || typeof v.score !== "number" || !Number.isFinite(v.score)) {
        return null; // corrupt PB value self-heals on the next accepted score
      }
      // Tolerant reader (Story 3.8): a pre-stamp record — written before the
      // `hib` law existed — self-describes with the M0 higher-wins default.
      const hib = typeof v.hib === "boolean" ? v.hib : true;
      return { initials: sanitizeInitials(v.initials), score: v.score, hib };
    } catch {
      return null;
    }
  }

  function readPb(gameId: string): PersonalBest | null {
    const cached = pbCache.get(gameId);
    if (cached !== undefined) return cached;
    const raw = read(pbKey(gameId));
    if (raw == null) return null;
    const pb = parsePb(raw);
    if (pb != null) pbCache.set(gameId, pb);
    return pb;
  }

  // --- the Patron-run ring -------------------------------------------------------
  const patronRuns: PatronRunRow[] = [];
  const idleRuns: IdleRunRow[] = [];
  let lastIngestTick = -1;

  function better(score: number, best: number, hib: boolean): boolean {
    return hib ? score > best : score < best;
  }

  function recordScoreSubmitted(entry: ScoreSubmittedInput, kind: "visitor" | "patron", seed: number | null, tick: number): void {
    const { gameId } = entry;
    const score = entry.score;
    if (typeof score !== "number" || !Number.isFinite(score)) return; // payload honesty: never crash the room
    const initials = isUsableInitials(entry.initials)
      ? sanitizeInitials(entry.initials)
      : kind === "patron"
        ? patronPseudonym(seed ?? 0)
        : visitorPseudonym(visitorId(), gameId, tick);
    if (kind === "visitor") {
      const hib = directionFor(gameId);
      const existing = readPb(gameId);
      // Direction-comparability law (Story 3.8, CAP-11 half): a stamped
      // record only competes under the direction it was earned in. A legacy
      // (direction-flipped) best is incomparable — the next accepted score
      // under the CURRENT direction becomes the new best; the flip itself
      // never rewrites the device bytes (read-time legacy, AD-16).
      if (existing == null || existing.hib !== hib || better(score, existing.score, hib)) {
        const pb: PersonalBest = { initials, score, hib };
        pbCache.set(gameId, pb);
        write(pbKey(gameId), JSON.stringify(pb));
      }
      // Lower (or equal) score than the comparable PB: ignored, the PB is kept.
    } else {
      patronRuns.push({ gameId, initials, score, tick });
      while (patronRuns.length > PATRON_RUN_RING_MAX) patronRuns.shift(); // SEAT_EVENT_WINDOW ring idiom
    }
  }

  // --- reads ---------------------------------------------------------------------
  function rowsFor(gameId: string): readonly string[] {
    const hib = directionFor(gameId);
    const pb = readPb(gameId);
    let best: PatronRunRow | null = null;
    for (const r of patronRuns) {
      if (r.gameId !== gameId) continue;
      if (best == null || better(r.score, best.score, hib)) best = r; // ties keep the first (stable, deterministic)
    }
    const rows: string[] = [];
    // Content law: PB row first — but only a DIRECTION-COMPARABLE PB ranks
    // (Story 3.8 CAP-11 half): a legacy best (stamped under a direction the
    // refurbish flipped away from) is excluded, the view degrades to
    // Patron-only; its stored bytes stay untouched.
    if (pb != null && pb.hib === hib) rows.push(rowText(pb));
    if (best != null && rows.length < SCORE_ROW_CAP) rows.push(rowText(best)); // PB + best Patron; Patron-only view: best 1
    return rows; // [] while the table is empty -> the CAP-8 zone renders nothing
  }

  // --- ingest ---------------------------------------------------------------------
  function ingest(records: readonly EventRecord[], ctx: IngestContext): void {
    lastIngestTick = ctx.tick;
    for (const rec of records) {
      if (rec.event.type !== "scoreSubmitted") continue; // AD-6: the canonical channel is the ONLY source
      const payload = rec.event.payload as { score?: unknown; initials?: unknown } | null;
      if (payload == null || typeof payload.score !== "number" || !Number.isFinite(payload.score)) continue;
      const kind = ctx.kindOf(rec.gameId);
      if (kind === "idle") {
        // Neither PB nor Patron run — an authoring oddity fabricates no
        // history (CAP-8); recorded in the debug view only.
        idleRuns.push({ gameId: rec.gameId, score: payload.score, tick: rec.tick });
        while (idleRuns.length > IDLE_RUN_RING_MAX) idleRuns.shift();
        continue;
      }
      const seed = kind === "patron" ? ctx.seedOf(rec.gameId) : null;
      recordScoreSubmitted(
        { gameId: rec.gameId, score: payload.score, initials: typeof payload.initials === "string" ? payload.initials : undefined },
        kind,
        seed,
        rec.tick,
      );
    }
  }

  function state(): StorageState {
    // The debug view marks each touched PB LEGACY when its stamped
    // direction no longer matches the game's current one (Story 3.8).
    const personalBests: Record<string, PersonalBestDebug> = {};
    for (const [gameId, pb] of pbCache) personalBests[gameId] = { ...pb, legacy: pb.hib !== directionFor(gameId) };
    return {
      visitorId: visitorId(),
      personalBests,
      patronRuns: patronRuns.slice(),
      idleRuns: idleRuns.slice(),
      degraded,
      lastIngestTick,
    };
  }

  return { visitorId, recordScoreSubmitted, ingest, rowsFor, state };
}

// --- Story 3.11 (AD-26): the recording ring service --------------------------
// The AD-26 recording bytes live under `arcade.rec.<gameId>` — ONE key per
// game, the value a JSON array, OLDEST FIRST: the last element doubles as the
// in-progress run's tail (flush replaces it in place; the recorder's write
// law keeps device writes at S + ceil(N/cadence), never per tick), and the
// sealed run lands in that same slot. Nothing about the visitor enters the
// key or the value (AC6/AD-16/NFR-5: recordings are keyed on the run
// identity TRIPLE (gameId, openTick, bootEpoch) — gate ruling 2 grown by
// the DW-106 cure (3.12 Decided 3) — never on the visitor id, and the
// recorder-side PII law keeps the values clean; this service
// never enumerates device keys, so PB/visitor bytes can never be touched by
// a ring write — the no-enumeration law IS the protected-key law, witnessed
// by the planted-bytes legs in core/storage.test.ts).
//
// Eviction law (the RECORDING_BYTE_BUDGET_BYTES row, AD-27): the budget
// applies to the serialized VALUE; overflow cuts from the OLDEST end. The
// newest sealed recording never gets cut to make room for older history —
// for PLACED gameIds (the generated placement census — room data, never a
// hand-typed id list, the scheduler idiom) it survives even when it alone
// exceeds the budget; an UNplaced game's over-budget solo recording is
// dropped entirely (a game with no cabinet in the room keeps no history —
// and its bytes must never crowd out a placed machine's newest run).

/** Recording key prefix (exported pin: the ring's namespace, distinct from
 * VISITOR_KEY/PB_KEY_PREFIX — the prefix legs in core/storage.test.ts hold
 * the line). */
export const RECORDING_KEY_PREFIX = "arcade.rec.";

export interface RecordingRingOptions {
  /** Placement census whose gameIds are protected newest-run survivors.
   * Shipped default: the generated placement census (AD-10/FR-16). */
  placements?: readonly CabinetPlacement[];
  /** Byte-budget override for the test tiers' boundary legs; production
   * rides the tuning row (AD-27). */
  byteBudget?: number;
  /** The per-boot nonce (DW-106 triple, 3.12 Decided 3) — the SAME value
   * main.ts injects into the recorder at construction. The upsert identity
   * matches on (gameId, openTick, bootEpoch); this option is the ring's
   * side of the pair, and it fills the epoch for rows whose recorder was
   * built without one (the pre-3.12 test rigs). */
  bootEpoch?: string;
}

/** Plain-data debug view of the ring (never the bytes — the audit reads the
 * device value through the store like any other consumer). */
export interface RecordingRingState {
  /** gameIds this service instance touched (debug-view census). */
  games: string[];
  /** Serialized value length per touched gameId, bytes. */
  bytesByGame: Record<string, number>;
  degraded: boolean;
}

/** The recorder's sink (core/recorder.ts RecordingSink) — implemented
 * structurally by this service; the recorder names no storage module.
 * Story 3.12 adds the READ leg: `currentRecording(gameId)` returns the
 * newest SEALED row (the in-progress tail is not evidence) or null — the
 * device-store key name stays inside this file (AD-16: replay core and
 * tooling read recordings only through this leg). */
export interface RecordingRingService {
  flush(gameId: string, recording: RunRecording): void;
  seal(gameId: string, recording: RunRecording): void;
  currentRecording(gameId: string): RunRecording | null;
  state(): RecordingRingState;
}

export function createRecordingRing(port: StoragePort, opts: RecordingRingOptions = {}): RecordingRingService {
  const budget = opts.byteBudget ?? RECORDING_BYTE_BUDGET_BYTES;
  const placements = opts.placements ?? gamePlacements;

  // The identity/PB service's degrade law, verbatim in behavior: writes land
  // in the memory overlay FIRST, reads consult the overlay before the port,
  // a throwing port (private mode / quota / missing global) degrades the
  // session to memory with zero supervisor faults — device-layer condition,
  // not a room fault (the room-never-crashes law; the 1.8 label).
  const memory = new Map<string, string>();
  let degraded = false;

  function read(key: string): string | null {
    const mem = memory.get(key);
    if (mem !== undefined) return mem;
    try {
      const v = port.getItem(key);
      return v == null ? null : v;
    } catch {
      degraded = true;
      return null;
    }
  }

  function write(key: string, value: string): void {
    memory.set(key, value);
    try {
      port.setItem(key, value);
    } catch {
      degraded = true;
    }
  }

  const touched = new Set<string>();

  function keyFor(gameId: string): string {
    return `${RECORDING_KEY_PREFIX}${gameId}`;
  }

  function placed(gameId: string): boolean {
    return placements.some((p) => p.gameId === gameId);
  }

  /** Parse the value array, tolerant-reader posture (the PB parse idiom): a
   * corrupt or shape-wrong value self-heals — it is replaced wholesale by
   * the next upsert, and rows of the wrong shape are dropped. */
  function readTail(key: string): RunRecording[] {
    const raw = read(key);
    if (raw == null) return [];
    try {
      const v: unknown = JSON.parse(raw);
      if (!Array.isArray(v)) return [];
      return v.filter(
        (r): r is RunRecording =>
          r != null &&
          typeof r === "object" &&
          typeof (r as RunRecording).gameId === "string" &&
          typeof (r as RunRecording).openTick === "number" &&
          // bootEpoch rides the triple (DW-106) but the reader stays
          // TOLERANT: a row without the field (a pre-3.12 device value) is
          // kept and matched on the empty epoch — corrupt-shape epochs
          // (non-string) drop the row like any other wrong shape.
          ((r as RunRecording).bootEpoch === undefined ||
            typeof (r as RunRecording).bootEpoch === "string"),
      );
    } catch {
      return [];
    }
  }

  /** The row's boot epoch, filled from this service's boot for rows whose
   * recorder carried none (the pair the DW-106 cure injects together). */
  function epochOf(rec: RunRecording): string {
    return rec.bootEpoch ?? opts.bootEpoch ?? "";
  }

  function upsert(tail: RunRecording[], rec: RunRecording): void {
    // Run identity (gate ruling 2, grown to the triple by the DW-106 cure
    // — 3.12 Decided 3): (gameId, openTick, bootEpoch), the key already
    // carrying gameId. The tail element IS this run when openTick AND
    // bootEpoch match — flush replaces it in place (the run stays ONE array
    // row from open to seal); anything else appends. The bootEpoch leg is
    // what saves boot-1's sealed tick-0 row from boot-2's tick-0 open: the
    // per-boot nonce differs, so boot-2 appends — a sealed row can never be
    // silently replaced (the DW-106 mutation witness reddens without it).
    const last = tail[tail.length - 1];
    if (
      last !== undefined &&
      last.openTick === rec.openTick &&
      epochOf(last) === epochOf(rec)
    ) {
      tail[tail.length - 1] = rec;
    } else tail.push(rec);
  }

  function flush(gameId: string, recording: RunRecording): void {
    touched.add(gameId);
    const key = keyFor(gameId);
    const tail = readTail(key);
    upsert(tail, recording);
    // flush NEVER evicts: the tail is the newest recording (protection law),
    // and the recorder's own byte law truncate-seals before the value can
    // grow unbounded mid-run.
    write(key, JSON.stringify(tail));
  }

  function seal(gameId: string, recording: RunRecording): void {
    touched.add(gameId);
    const key = keyFor(gameId);
    const tail = readTail(key);
    upsert(tail, recording);
    while (JSON.stringify(tail).length > budget && tail.length > 1) tail.shift(); // cut OLDEST first
    if (tail.length === 1 && JSON.stringify(tail).length > budget && !placed(gameId)) {
      // Unplaced game, one over-budget recording: no history is kept for a
      // machine that stands in no cabinet (the placement census is the
      // protected-key authority — room data, never an id list).
      tail.length = 0;
    }
    write(key, JSON.stringify(tail));
  }

  function currentRecording(gameId: string): RunRecording | null {
    // The newest SEALED row: the in-progress tail (finalStateHash still "",
    // no end marker) is a live run, not evidence — replay and Story 3.13's
    // fixture submit read sealed rows through this leg (the AD-16 name
    // stays inside this file). Scans newest-first like every ring read.
    const tail = readTail(keyFor(gameId));
    for (let i = tail.length - 1; i >= 0; i -= 1) {
      const row = tail[i]!;
      if (row.fault !== undefined || row.overBudget === true || row.finalStateHash !== "") return row;
    }
    return null;
  }

  function state(): RecordingRingState {
    const bytesByGame: Record<string, number> = {};
    for (const g of touched) bytesByGame[g] = (read(keyFor(g)) ?? "[]").length;
    return { games: [...touched].sort(), bytesByGame, degraded };
  }

  return { flush, seal, currentRecording, state };
}
