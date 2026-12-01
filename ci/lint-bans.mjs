#!/usr/bin/env node
// L0 lint bans over BOTH plugin halves (AD-4/AD-8/AD-7 subset). Story 3.1
// completes the ban set: on top of wall-clock/transcendentals (sim-only) and
// the WebAudio graph family (both halves), the gate now also bans
// localStorage/sessionStorage (no-storage), window input listeners
// (no-window-listeners, call form), fetch (no-fetch), game-declared
// stateHash (no-game-statehash — declaration/property-key forms only; the
// wrapper-CALL form x.stateHash() stays legal, AD-5), and every sim-half
// `controls.<cat>.<slot>` read that fails to resolve in that game's
// manifest.json slot lists (no-undeclared-controls-read, AD-7). All new
// rules bind both halves except controls-declared (sim-only — the declared
// scheme is the sim's contract surface).
// games/<game-id>/sim/** gets the nondeterminism bans: Math.random, the
// engine-variable Math transcendentals (DW-8 widened the set to 22:
// sin/cos/tan/asin/acos/atan2/pow/exp/log plus the ECMA implementation-
// approximated atan/log2/log10/hypot/cbrt/expm1/log1p/sinh/cosh/tanh/
// asinh/acosh/atanh — replace with the core/contract math module), and the
// `**`/`**=` exponent operator (the Math.pow equivalent, DW-8). The
// wall-clock family (DW-39) binds BOTH halves: every member of a Date or
// performance receiver — Date.now/parse/UTC, performance.now/timeOrigin,
// any other member — plus bare identifiers, globalThis./window. spellings,
// bracket access, and destructure sources; only the Math-family rules stay
// sim-only (the render half is outside the replay law).
// The WebAudio graph family (Story 2.1, AD-7): any AudioContext/
// webkitAudioContext/OfflineAudioContext reference (bare, new, dotted or
// bracket on a global receiver (globalThis/window/self/top/parent/global),
// or destructured out of one) is red in BOTH halves: the Core Audio Manager
// owns the one graph; games supply assets and requests, never nodes. The
// wall-clock family binds BOTH halves (DW-39, AD-3 both-halves law); the
// Math-family rules stay sim-only (presentation halves may use Math.random —
// the render half is outside the replay law; the shipped adapter's engine
// Math is legitimate).
// The rules bind FORMS, not spellings: member chains (dot and
// optional-chain), bracket-string access, destructured-global binding sources
// (renaming the binding does not launder the source name), and bare
// Date/performance identifiers (no-date-use / no-performance-use — wall-clock
// aliasing). Math-as-value (globalThis.Math passed as a value) is sanctioned;
// Math is never flagged bare. Deeper evasions (alias chains, computed
// receivers, dynamic member names) are the full L0 data-flow pass, Epic 3.
// Deterministic script via the pinned TypeScript scanner
// (typescript/unstable/ast; comments are trivia and never match), zero LLM.
// The unstable scanner lexes `/` as a plain slash and tokenizes a regex
// body as code, so the scan recognizes regex literals positionally and
// re-anchors after them: text inside a literal recognized in regex
// position becomes one opaque token and never matches. A slash after a
// value-ish token reads as division — it stays in the stream, and
// division operands of banned globals stay banned uses.

import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { createScanner, SyntaxKind, computeLineStarts } from "typescript/unstable/ast";

const args = process.argv.slice(2);
const rootIdx = args.indexOf("--root");
if (rootIdx >= 0 && args[rootIdx + 1] === undefined) {
  console.error("lint-bans: --root requires a value (the repo or fixture root to walk)");
  process.exit(2);
}
const root = path.resolve(rootIdx >= 0 ? args[rootIdx + 1] : process.cwd());
const gamesDir = path.join(root, "games");
// Story 3.2 L0 scoping: `--game <id>` narrows the walk to one game directory
// (the touched-game CI runs); everything else is unchanged. A --game naming
// no game directory is the anti-vacuous-green case: a walk that validates
// NOTHING must not exit 0 (guard after the games/ walk guard below).
const gameIdx = args.indexOf("--game");
if (gameIdx >= 0 && args[gameIdx + 1] === undefined) {
  console.error("lint-bans: --game requires a value (the game id to scope the walk to)");
  process.exit(2);
}
const onlyGame = gameIdx >= 0 ? args[gameIdx + 1] : undefined;

// Anti-vacuous-green law (shared with ci/manifest-lint.mjs): a --root whose
// walk reaches no game directories must not exit 0 — an exit-0 here would
// be a WRONG --root green-passing nothing (a mistyped flag consumed as the
// value lands in the same red-cite path).
if (!statSyncSafe(gamesDir).isDirectory()) {
  console.error(`lint-bans: no games/ directory under ${root} (point --root at a repo root)`);
  process.exit(1);
}
if (readdirSync(gamesDir).length === 0) {
  console.error(`lint-bans: games/ under ${root} holds no game directories — the walk validated NOTHING`);
  process.exit(1);
}
if (onlyGame !== undefined && !statSyncSafe(path.join(gamesDir, onlyGame)).isDirectory()) {
  console.error(`lint-bans: no games/${onlyGame}/ under ${root} (--game named no game — the walk validated NOTHING)`);
  process.exit(1);
}
// The same law one level in: `games/<id>/` may EXIST as a scaffold (manifest
// only, no sim or presentation half). The scoped walk over it collects no
// file and green-passes while every sibling stays unscanned — manifest-lint
// and l1-gate both red such a game through their manifest checks, so
// lint-bans must not be the quiet asymmetry.
if (onlyGame !== undefined && halfFiles("sim").length + halfFiles("presentation").length === 0) {
  console.error(`lint-bans: games/${onlyGame}/ holds no sim or presentation source file — the scoped walk validated NOTHING`);
  process.exit(1);
}

// Banned-API config: receiver object + property name. DW-8 (Story 3.2)
// widened the transcendental set to the ECMA implementation-approximated
// Math functions on top of the nine spine-named ones — all engine-variable
// across browsers/Node, so a sim that replays bit-identically in CI must not
// touch any of them (core/contract math module only).
const TRANSCENDENTALS = [
  "sin", "cos", "tan", "asin", "acos", "atan2", "pow", "exp", "log",
  "atan", "log2", "log10", "hypot", "cbrt", "expm1", "log1p",
  "sinh", "cosh", "tanh", "asinh", "acosh", "atanh",
];
const BANS = [
  { receiver: "Math", prop: "random", rule: "no-math-random (rng is injected by the kernel; AD-4)" },
  { receiver: "Date", prop: "now", rule: "no-date-now (sim time = tick count; AD-3)" },
  { receiver: "performance", prop: "now", rule: "no-performance-now (sim time = tick count; AD-3)" },
  ...TRANSCENDENTALS.map((prop) => ({
    receiver: "Math",
    prop,
    rule: `no-engine-transcendental (Math.${prop} is engine-variable; use the core/contract math module; AD-4)`,
  })),
];
const BAN_LOOKUP = new Map(BANS.map((b) => [`${b.receiver}.${b.prop}`, b.rule]));

function statSyncSafe(p) {
  try {
    return statSync(p);
  } catch {
    return { isDirectory: () => false };
  }
}

function listSourceFiles(dir) {
  const found = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) found.push(...listSourceFiles(full));
    else if (/\.(?:ts|mts|cts|js|mjs|cjs)$/.test(name)) found.push(full);
  }
  return found;
}

function halfFiles(half) {
  const files = [];
  for (const gameId of readdirSync(gamesDir)) {
    if (onlyGame !== undefined && gameId !== onlyGame) continue; // --game scoping
    const dir = path.join(gamesDir, gameId, half);
    if (statSyncSafe(dir).isDirectory()) files.push(...listSourceFiles(dir));
  }
  return files;
}

function lineAndCol(lineStarts, pos) {
  let lo = 0;
  let hi = lineStarts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (lineStarts[mid] <= pos) lo = mid;
    else hi = mid - 1;
  }
  return { line: lo + 1, col: pos - lineStarts[lo] + 1 };
}

// Wall-clock aliasing rules (new rules over already-banned APIs; the
// transcendental ban SET itself is fixed). A bare Date/performance
// identifier is a wall-clock value regardless of which member is used.
const NO_DATE_USE = "no-date-use (wall-clock values are banned; sim time = tick count; AD-3)";
const NO_PERFORMANCE_USE = "no-performance-use (wall-clock values are banned; sim time = tick count; AD-3)";
const WALLCLOCK_SOURCES = new Set(["globalThis", "window"]);
// Wall-clock globals reached through the sanctioned Math-as-value
// receivers: globalThis.Date / window.performance are references to the
// banned substance itself — only Math keeps its sanctioned value form.
const GLOBAL_CLOCK = new Map([
  ["globalThis.Date", NO_DATE_USE],
  ["window.Date", NO_DATE_USE],
  ["globalThis.performance", NO_PERFORMANCE_USE],
  ["window.performance", NO_PERFORMANCE_USE],
]);
// DW-39 (Story 3.2): the wall-clock FAMILY is closed — every member of a
// Date/performance receiver is a wall-clock value (Date.parse/Date.UTC and
// performance.timeOrigin join the .now members; an invented member would
// hit the same rule). The two .now spellings keep their specific rules
// (citation quality); everything else on those receivers cites the family
// rule. DW-39 widens the whole family to BOTH halves per AD-3's both-halves
// law — the render half may not read wall-clock either (games/*/presentation
// measured zero hits; the shipped adapter proves it).
const wallclockFamilyRule = (receiver) =>
  receiver === "Date" ? NO_DATE_USE : receiver === "performance" ? NO_PERFORMANCE_USE : undefined;
// Is `${receiver}.${name}` an owned wall-clock/banned member access?
const bannedAccessKey = (receiver, name) =>
  BAN_LOOKUP.has(`${receiver}.${name}`) || wallclockFamilyRule(receiver) !== undefined;

// Materialize the non-trivia token stream once: comment text never
// tokenizes, so prose or strings mentioning Math.random or "new Date"
// cannot trip a ban, and the lookbacks below read cleanly. The unstable
// scanner lexes `/` as a plain slash and tokenizes a regex body as code,
// so a slash in regex position is matched to its literal end character-
// wise and the scanner re-anchors after it — the body becomes one opaque
// token. A slash after a value-ish token is division: it stays in the
// stream, and division operands of banned globals stay banned uses.
// Value-ending KEYWORDS ride too (`return this / 2`, `return null / x`):
// without them the slash reads as a regex opener, the regex lexer swallows
// code to the next slash on the line, and a banned member chain in that
// span is never seen — silent-miss, the one shape a ban gate cannot have.
const DIVISION_PRECEDING = new Set([
  SyntaxKind.Identifier, SyntaxKind.NumericLiteral, SyntaxKind.BigIntLiteral,
  SyntaxKind.StringLiteral, SyntaxKind.NoSubstitutionTemplateLiteral,
  SyntaxKind.RegularExpressionLiteral, SyntaxKind.CloseParenToken,
  SyntaxKind.CloseBracketToken, SyntaxKind.CloseBraceToken,
  SyntaxKind.PlusPlusToken, SyntaxKind.MinusMinusToken,
  SyntaxKind.ThisKeyword, SyntaxKind.SuperKeyword, SyntaxKind.TrueKeyword,
  SyntaxKind.FalseKeyword, SyntaxKind.NullKeyword,
]);

// Exclusive end (past trailing flags) of the regex literal opening at
// `open`, or -1 when no closing slash sits on the line — a stray slash
// then reads as division, the conservative side for the bans.
function regexEnd(text, open) {
  let inClass = false;
  for (let i = open + 1; i < text.length; i++) {
    const c = text[i];
    if (c === "\\") i++;
    else if (c === "\n") return -1;
    else if (inClass && c === "]") inClass = false;
    else if (!inClass && c === "[") inClass = true;
    else if (!inClass && c === "/") {
      i++;
      while (i < text.length && /[a-z]/.test(text[i])) i++;
      return i;
    }
  }
  return -1;
}

// The unstable scanner lexes each backtick independently and never knows
// a `${...}` substitution CLOSED: at the template's closing backtick it
// starts a fresh literal and swallows the rest of the file (or the next
// backtick) into one token. So after each substitution-closing `}`, the
// tail text is consumed character-wise to the next `${` (re-arm the
// scanner inside the substitution) or to the closing backtick (template
// over, normal scanning resumes). Literal parts stay one opaque token;
// substitution contents are scanned as code, so bans see identifiers
// inside them (a planted `new AudioContext()` inside a template leg is
// as red as one in a statement).
function templateTailEnd(text, closeBrace) {
  for (let i = closeBrace + 1; i < text.length; i++) {
    const c = text[i];
    if (c === "\\") i++;
    else if (c === "`") return { end: i + 1, closed: true };
    else if (c === "$" && text[i + 1] === "{") return { end: i + 2, closed: false };
  }
  return { end: text.length, closed: true }; // unterminated: consume to EOF
}

function scanTokens(text) {
  const scanner = createScanner();
  scanner.setText(text);
  const isTrivia = (t) => t >= SyntaxKind.FirstTriviaToken && t <= SyntaxKind.LastTriviaToken;
  const toks = [];
  const openSubsts = []; // one frame per open template: brace depth inside the substitution
  let guard = 0;
  let prevCode = SyntaxKind.Unknown;
  while (guard++ < text.length + 16) {
    const kind = scanner.scan();
    if (kind === SyntaxKind.EndOfFile) break;
    if (isTrivia(kind)) continue; // whitespace/comments must not break the chain
    const pos = scanner.getTokenStart();
    if (kind === SyntaxKind.SlashToken && !DIVISION_PRECEDING.has(prevCode)) {
      const end = regexEnd(text, pos);
      if (end > pos) {
        // A literal recognized in REGEX position becomes one opaque
        // token: its body never forms a member chain or a bare-identifier
        // reference. A statement-position regex after a value-ish closer
        // (if (c) /re/.test(s)) lexes as division instead and its body
        // flows on as code tokens — a banned chain inside such a body
        // reddens loudly, the conservative side of this law.
        toks.push({ kind: SyntaxKind.RegularExpressionLiteral, value: text.slice(pos, end), pos });
        prevCode = SyntaxKind.RegularExpressionLiteral;
        scanner.setText(text, end);
        continue;
      }
    }
    if (kind === SyntaxKind.TemplateHead) {
      openSubsts.push({ brace: 0 });
      toks.push({ kind, value: scanner.getTokenValue(), pos });
      prevCode = kind;
      continue;
    }
    if (openSubsts.length > 0) {
      const frame = openSubsts[openSubsts.length - 1];
      if (kind === SyntaxKind.OpenBraceToken) frame.brace++;
      else if (kind === SyntaxKind.CloseBraceToken && frame.brace === 0) {
        // This `}` closes the substitution (not a nested block): consume
        // the template tail up to the next `${` or the closing backtick.
        const tail = templateTailEnd(text, pos);
        toks.push({
          kind: tail.closed ? SyntaxKind.TemplateTail : SyntaxKind.TemplateMiddle,
          value: text.slice(pos, tail.end),
          pos,
        });
        prevCode = tail.closed ? SyntaxKind.NoSubstitutionTemplateLiteral : SyntaxKind.TemplateHead;
        if (tail.closed) openSubsts.pop();
        scanner.setText(text, tail.end);
        continue;
      } else if (kind === SyntaxKind.CloseBraceToken) frame.brace--;
    }
    toks.push({ kind, value: scanner.getTokenValue(), pos });
    prevCode = kind;
  }
  return toks;
}

const isMemberLink = (t) => t !== undefined && (t.kind === SyntaxKind.DotToken || t.kind === SyntaxKind.QuestionDotToken);

// Banned-member access on a receiver: `receiver.prop` (dot or optional
// chain), `receiver["prop"]` (string or plain-template subscript), and
// their optional-chained subscript form `receiver?.["prop"]`. Receivers
// on the sanctioned value globals (globalThis./window. + Date/performance)
// hit the wall-clock-use rules; globalThis./window. + Math stays green —
// the Math-as-value form is sanctioned. Renaming or re-spelling the
// access does not launder the banned member.
// Does the identifier at `i` head a banned-member access (chain or
// bracket), i.e. is the chain/bracket rule its sole owner?
function headsBannedAccess(toks, i) {
  const t = toks[i];
  const off = isMemberLink(toks[i + 1]) ? 1 : 0; // `?.[` subscript
  const open = toks[i + 1 + off];
  const str = toks[i + 2 + off];
  const close = toks[i + 3 + off];
  if (
    open?.kind === SyntaxKind.OpenBracketToken &&
    (str?.kind === SyntaxKind.StringLiteral || str?.kind === SyntaxKind.NoSubstitutionTemplateLiteral) &&
    close?.kind === SyntaxKind.CloseBracketToken
  ) {
    return bannedAccessKey(t.value, str.value);
  }
  const nx = toks[i + 1];
  const prop = toks[i + 2];
  if (isMemberLink(nx) && prop?.kind === SyntaxKind.Identifier) {
    return bannedAccessKey(t.value, prop.value);
  }
  return false;
}

// Chain/bracket rule lookup (DW-39 widened): specific BAN_LOOKUP rules, then
// the value-receiver spellings, then the wall-clock family. Math-receiver
// keys bind the sim half only (presentation halves may use engine Math —
// Math-as-value is sanctioned and the render half is outside the replay
// law); the Date/performance family binds both halves.
function chainRule(key, receiver, sim) {
  const rule = BAN_LOOKUP.get(key) ?? GLOBAL_CLOCK.get(key) ?? wallclockFamilyRule(receiver);
  if (rule !== undefined && receiver === "Math" && !sim) return undefined;
  return rule;
}

function accessHits(toks, sim) {
  const hits = [];
  let receiver = "";
  let receiverPos = -1;
  let sawMemberLink = false;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (isMemberLink(t)) {
      sawMemberLink = true;
      continue;
    }
    if (t.kind === SyntaxKind.Identifier) {
      if (sawMemberLink && receiver) {
        const key = `${receiver}.${t.value}`;
        const rule = chainRule(key, receiver, sim);
        // L4 sole-owner posture, mirrored on the value receivers:
        // `globalThis.Date.now()` is ONE no-date-now hit (the chain leg);
        // `globalThis.Date` on its own is the wall-clock-use hit.
        if (rule && !(GLOBAL_CLOCK.has(key) && headsBannedAccess(toks, i))) hits.push({ rule, pos: receiverPos });
      }
      const off = isMemberLink(toks[i + 1]) ? 1 : 0; // `?.[` subscript
      const open = toks[i + 1 + off];
      const str = toks[i + 2 + off];
      const close = toks[i + 3 + off];
      if (
        open?.kind === SyntaxKind.OpenBracketToken &&
        (str?.kind === SyntaxKind.StringLiteral || str?.kind === SyntaxKind.NoSubstitutionTemplateLiteral) &&
        close?.kind === SyntaxKind.CloseBracketToken
      ) {
        // getTokenValue() on a string/plain-template token is the string
        // CONTENT (delimiters already stripped), so it concatenates directly.
        const key = `${t.value}.${str.value}`;
        const rule = chainRule(key, t.value, sim);
        if (rule) hits.push({ rule, pos: t.pos });
      }
      receiver = t.value;
      receiverPos = t.pos;
      sawMemberLink = false;
      continue;
    }
    sawMemberLink = false;
  }
  return hits;
}

// Destructured-global binding source: `const { prop: x } = Math|Date|
// performance|globalThis|window` — when `=` is preceded by a closing brace,
// walk back to the matching `{` and flag every banned source name inside it
// (the SOURCE-side key/shorthand names are checked, so renaming the binding
// to `r` or `t` does not launder it). The walk-back is deliberately coarse
// at direct-member level; deeper laundering is the Epic 3 data-flow pass.
function destructureHits(toks, sim) {
  const hits = [];
  const sourceRule = (source, name) => {
    if (source === "Date" || source === "performance") {
      // DW-39 family: pulling ANY member out of a wall-clock constructor is
      // aliasing the wall-clock substance itself; .now keeps its specific
      // rule for citation quality.
      return BAN_LOOKUP.get(`${source}.${name}`) ?? wallclockFamilyRule(source) ?? null;
    }
    if (source === "Math") return sim ? BAN_LOOKUP.get(`${source}.${name}`) ?? null : null;
    if (WALLCLOCK_SOURCES.has(source)) {
      // Math-as-value stays sanctioned even through globalThis/window;
      // pulling the wall-clock globals out is aliasing itself.
      if (name === "Date") return NO_DATE_USE;
      if (name === "performance") return NO_PERFORMANCE_USE;
    }
    return null;
  };
  for (let j = 1; j < toks.length - 1; j++) {
    if (toks[j].kind !== SyntaxKind.EqualsToken) continue;
    const src = toks[j + 1];
    if (src.kind !== SyntaxKind.Identifier) continue;
    // Effective source: a bare global, or the member spelling on the
    // value receivers (`= window.Math`, `= globalThis.Date`) — the
    // prefix must not launder the source family any more than a rename.
    let source = src.value;
    if (WALLCLOCK_SOURCES.has(src.value)) {
      const nx2 = toks[j + 2];
      const nx3 = toks[j + 3];
      const member =
        isMemberLink(nx2) && nx3?.kind === SyntaxKind.Identifier ? nx3.value
        : nx2?.kind === SyntaxKind.OpenBracketToken && nx3?.kind === SyntaxKind.StringLiteral &&
          toks[j + 4]?.kind === SyntaxKind.CloseBracketToken ? nx3.value
        : "";
      if (member) {
        if (member !== "Math" && member !== "Date" && member !== "performance") continue;
        source = member;
      }
    }
    if (!(source === "Math" || source === "Date" || source === "performance" || WALLCLOCK_SOURCES.has(source))) continue;
    if (toks[j - 1].kind !== SyntaxKind.CloseBraceToken) continue;
    let depth = 0;
    let k = j - 1;
    for (; k >= 0; k--) {
      if (toks[k].kind === SyntaxKind.CloseBraceToken) depth++;
      else if (toks[k].kind === SyntaxKind.OpenBraceToken && --depth === 0) break;
    }
    if (depth !== 0) continue; // unbalanced: not a binding pattern we trust
    for (let m = k + 1; m <= j - 2; m++) {
      const t = toks[m];
      if (t.kind !== SyntaxKind.Identifier) continue;
      if (toks[m - 1]?.kind === SyntaxKind.ColonToken) continue; // renamed binding name, not a source name
      const rule = sourceRule(source, t.value);
      if (rule) hits.push({ rule, pos: t.pos });
    }
  }
  return hits;
}

// Bare wall-clock identifiers: `Date`/`performance` with a non-member-link
// token on BOTH sides — `new Date()`, bare `Date()`, aliases (`const d =
// Date`), division operands (`60000 / Date`), bare `performance`
// references. Member access stays on the chain/bracket rules
// (no-date-now / no-performance-now, single hit each); property keys and
// labels (`{ performance: 1 }`) name nothing at runtime. Pattern text
// never reaches here: scanTokens masks every regex literal body into one
// opaque token.
function bareWallclockHits(toks) {
  const hits = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.kind !== SyntaxKind.Identifier || (t.value !== "Date" && t.value !== "performance")) continue;
    if (isMemberLink(toks[i - 1]) || isMemberLink(toks[i + 1])) continue;
    const nx = toks[i + 1];
    if (nx?.kind === SyntaxKind.ColonToken) continue; // property key or label, not a value reference
    if (nx?.kind === SyntaxKind.OpenBracketToken) continue; // subscript access: chain/bracket rules own it
    hits.push({ rule: t.value === "Date" ? NO_DATE_USE : NO_PERFORMANCE_USE, pos: t.pos });
  }
  return hits;
}

// DW-8 (Story 3.2): the exponent operator `**` (and `**=`) is the Math.pow
// equivalent — the same engine-variability law as the transcendental set,
// caught on the scanner's token walk (`**`/`**=` are single tokens, so this
// leg is a straight kind scan; a `*` multiplication or `*=` never matches).
// Sim-only like the rest of the AD-4 determinism surface.
const NO_EXPONENT = "no-exponent-operator (x ** y is Math.pow-equivalent — engine-variable; use the core/contract math module; AD-4)";
function exponentHits(toks) {
  const hits = [];
  for (const t of toks) {
    if (t.kind === SyntaxKind.AsteriskAsteriskToken || t.kind === SyntaxKind.AsteriskAsteriskEqualsToken) {
      hits.push({ rule: NO_EXPONENT, pos: t.pos });
    }
  }
  return hits;
}

// Story 2.1 (AC: the L0 ban covers BOTH halves): no-webaudio-graph. Any
// reference to the WebAudio context family is the graph-building substance
// itself — the Core Audio Manager owns the one graph (AD-7); a game half
// that names AudioContext is building nodes, not supplying assets. Forms:
// bare identifier (`new AudioContext`, aliases, extends), dotted/bracket on
// the globalThis/window receivers, and destructure sources. Property keys
// named AudioContext name nothing at runtime (colon guard, like the
// bare-wall-clock rule's); member access ON an object (`ctx.AudioContext`)
// stays green — same sanctioned posture as obj.Date in the wall-clock leg.
const NO_WEBAUDIO = "no-webaudio-graph (the Core Audio Manager owns the WebAudio graph; games supply assets and requests, never nodes; AD-7)";
const WEBAUDIO_NAMES = new Set(["AudioContext", "webkitAudioContext", "OfflineAudioContext"]);
// The global receivers the graph family can hang off. Wider than the
// wall-clock value receivers: the ban's whole point is that NO spelling
// of the global reaches a game half, so self./top./parent./global. are
// banned receivers here even where they stay sanctioned Math-as-value
// paths for the wall-clock rules.
const WEBAUDIO_RECEIVERS = new Set(["globalThis", "window", "self", "top", "parent", "global", "frames", "opener"]);

// Story 3.1: generalized from the Story 2.1 graph rule. A NAMED global
// family — bare identifier, dotted/optional-chain or bracket-string member on
// a global-alias receiver, or destructure source — is the substance itself.
// The WebAudio graph family, localStorage/sessionStorage, and fetch share
// this shape exactly; the posture carries over verbatim: property keys and
// labels (colon guard) name nothing at runtime, member access ON a
// non-global object (`obj.fetch`) stays green like `obj.AudioContext`, and
// deeper evasions (alias chains, dynamic member names) are the Epic 3
// data-flow pass.
function globalFamilyHits(toks, names, rule) {
  const hits = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    // "global" lexes as a keyword token (declare global), not an
    // Identifier — the receiver leg must see it too.
    if (t.kind !== SyntaxKind.Identifier && t.kind !== SyntaxKind.GlobalKeyword) continue;
    if (WEBAUDIO_RECEIVERS.has(t.value)) {
      // globalThis.AudioContext / window["OfflineAudioContext"]: the
      // receiver leg owns these (sole-owner posture); the bare leg skips
      // them via the member-link guard below.
      if (isMemberLink(toks[i + 1])) {
        // dotted / optional-chain: window.AudioContext, globalThis?.AudioContext
        const member = toks[i + 2];
        if (member?.kind === SyntaxKind.Identifier && names.has(member.value)) {
          hits.push({ rule, pos: t.pos });
          continue;
        }
      }
      const off = isMemberLink(toks[i + 1]) ? 1 : 0;
      const open = toks[i + 1 + off];
      const str = toks[i + 2 + off];
      const close = toks[i + 3 + off];
      if (
        open?.kind === SyntaxKind.OpenBracketToken &&
        (str?.kind === SyntaxKind.StringLiteral || str?.kind === SyntaxKind.NoSubstitutionTemplateLiteral) &&
        close?.kind === SyntaxKind.CloseBracketToken &&
        names.has(str.value)
      ) {
        hits.push({ rule, pos: t.pos });
        continue;
      }
    }
    if (!names.has(t.value)) continue;
    if (isMemberLink(toks[i - 1])) continue; // property access on some object
    if (toks[i + 1]?.kind === SyntaxKind.ColonToken) continue; // property key or label
    hits.push({ rule, pos: t.pos });
  }
  return hits;
}

// Destructured source leg for a global family (both halves): pulling
// `{ AudioContext }` / `{ fetch }` / `{ localStorage }` out of
// globalThis/window/self/... is aliasing the substance itself. Mirrors the
// wall-clock destructure walk-back at the value receivers.
function globalFamilyDestructureHits(toks, names, rule) {
  const hits = [];
  for (let j = 1; j < toks.length - 1; j++) {
    if (toks[j].kind !== SyntaxKind.EqualsToken) continue;
    const src = toks[j + 1];
    if (src.kind !== SyntaxKind.Identifier || !WEBAUDIO_RECEIVERS.has(src.value)) continue;
    if (toks[j - 1].kind !== SyntaxKind.CloseBraceToken) continue;
    let depth = 0;
    let k = j - 1;
    for (; k >= 0; k--) {
      if (toks[k].kind === SyntaxKind.CloseBraceToken) depth++;
      else if (toks[k].kind === SyntaxKind.OpenBraceToken && --depth === 0) break;
    }
    if (depth !== 0) continue; // unbalanced: not a binding pattern we trust
    for (let m = k + 1; m <= j - 2; m++) {
      const t = toks[m];
      if (t.kind !== SyntaxKind.Identifier) continue;
      if (toks[m - 1]?.kind === SyntaxKind.ColonToken) continue; // renamed binding name, not a source name
      if (names.has(t.value)) hits.push({ rule, pos: t.pos });
    }
  }
  return hits;
}

const webaudioHits = (toks) => globalFamilyHits(toks, WEBAUDIO_NAMES, NO_WEBAUDIO);
const webaudioDestructureHits = (toks) => globalFamilyDestructureHits(toks, WEBAUDIO_NAMES, NO_WEBAUDIO);

// Story 3.1 (I/O matrix "localStorage / addEventListener / fetch planted"):
// the kernel owns persistence and the room's single same-origin report POST
// (AD-16/AD-26); games never touch storage and never fetch. Same forms as
// the graph family: bare (incl. aliasing: `const f = fetch`), global-alias
// receiver dotted/bracket, destructure source.
const NO_STORAGE = "no-storage (games never touch localStorage/sessionStorage; the kernel owns persistence; AD-16/AD-26)";
const STORAGE_NAMES = new Set(["localStorage", "sessionStorage"]);
const NO_FETCH = "no-fetch (no outbound call from a game half; the room's one allowed network call is the kernel's same-origin /api/report POST; AD-26)";
const FETCH_NAMES = new Set(["fetch"]);

// Story 3.1: no input listeners in EITHER half (AD-7, docs/game-authoring.md
// §3): the kernel maps devices onto declared control slots. The ban binds
// the CALL form — the identifier immediately followed by `(` covers bare
// calls, member calls on any object (window/document/element/`this`), and
// method-definition shorthand (`{ addEventListener() {} }` wires the same
// listener machinery); the optional-chain call forms `el.addEventListener?.(`
// and `window?.addEventListener(` ride the same law (the chain token does
// not launder the call), as do the bracket-string call forms — plain,
// `window?.["addEventListener"](`, and the optional-call-after-subscript
// `window["addEventListener"]?.(` — on an identifier or `this` receiver. A
// bare colon-key (`{ addEventListener: fn }`) or a plain member READ names
// nothing at runtime and stays green — the Epic 3 data-flow pass chases a
// handler stashed behind a key to a synthetic call.
const NO_WINDOW_LISTENERS = "no-window-listeners (no input listeners in either half; the kernel maps devices onto declared control slots; AD-7)";
const LISTENER_NAMES = new Set(["addEventListener", "removeEventListener"]);
function listenerHits(toks) {
  const hits = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.kind !== SyntaxKind.Identifier || !LISTENER_NAMES.has(t.value)) continue;
    const nx = toks[i + 1];
    // `name(` and the optional-chain call `name?.(` — both open the call;
    // a plain member read (`const f = el.addEventListener`) names nothing.
    if (
      nx?.kind === SyntaxKind.OpenParenToken ||
      (nx?.kind === SyntaxKind.QuestionDotToken && toks[i + 2]?.kind === SyntaxKind.OpenParenToken)
    ) {
      hits.push({ rule: NO_WINDOW_LISTENERS, pos: t.pos });
    }
  }
  for (let i = 0; i + 4 < toks.length; i++) {
    const recv = toks[i];
    if (recv.kind !== SyntaxKind.Identifier && recv.kind !== SyntaxKind.ThisKeyword) continue;
    let k = i + 1;
    if (toks[k]?.kind === SyntaxKind.QuestionDotToken) k++; // `recv?.["name"](`
    const open = toks[k];
    const str = toks[k + 1];
    const close = toks[k + 2];
    const openCall = toks[k + 3];
    if (
      open?.kind === SyntaxKind.OpenBracketToken &&
      (str?.kind === SyntaxKind.StringLiteral || str?.kind === SyntaxKind.NoSubstitutionTemplateLiteral) &&
      close?.kind === SyntaxKind.CloseBracketToken &&
      LISTENER_NAMES.has(str.value) &&
      (openCall?.kind === SyntaxKind.OpenParenToken ||
        (openCall?.kind === SyntaxKind.QuestionDotToken && toks[k + 4]?.kind === SyntaxKind.OpenParenToken))
    ) {
      hits.push({ rule: NO_WINDOW_LISTENERS, pos: recv.pos });
    }
  }
  return hits;
}

// Story 3.1 (AD-5): stateHash() is the WRAPPER's, computed over snapshot().
// A game DECLARING or KEYING its own stateHash is banned; the wrapper-call
// form stays legal (games/tests call `g.stateHash()` all over). Declaration/
// property-key forms: `function stateHash(` (function-declaration name),
// `function* stateHash(` (generator), `const/let/var stateHash =` (binding),
// and `stateHash:` as an object/class property KEY — the key test requires a
// non-member link before the name, so `cond ? instance.stateHash : null`
// (a read, colon from the ternary) stays green. A class-method shorthand
// (`stateHash() {}`) is lexically identical to a call at scan depth —
// chasing that distinction is the Epic 3 data-flow pass; the matrix's
// planted forms land here.
const NO_GAME_STATEHASH = "no-game-statehash (stateHash() is computed by the contract wrapper over snapshot(); a game-defined stateHash declaration or property key is banned; AD-5)";
function statehashDeclarationHits(toks) {
  const hits = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.kind !== SyntaxKind.Identifier || t.value !== "stateHash") continue;
    const prev = toks[i - 1];
    const isFunctionName =
      prev?.kind === SyntaxKind.FunctionKeyword ||
      (prev?.kind === SyntaxKind.AsteriskToken && toks[i - 2]?.kind === SyntaxKind.FunctionKeyword);
    const isBindingName =
      prev?.kind === SyntaxKind.ConstKeyword ||
      prev?.kind === SyntaxKind.LetKeyword ||
      prev?.kind === SyntaxKind.VarKeyword;
    const isPropertyKey = toks[i + 1]?.kind === SyntaxKind.ColonToken && !isMemberLink(prev);
    if (isFunctionName || isBindingName || isPropertyKey) {
      hits.push({ rule: NO_GAME_STATEHASH, pos: t.pos });
    }
  }
  return hits;
}

// Story 3.1 (AD-7): every sim-half `controls.<cat>.<slot>` read resolves in
// that game's manifest.json slot lists. The scan binds member CHAINS and
// ANCHORS them: a cat read is checked only when its chain reaches the
// controls object — the direct link (`input.controls.buttons.nuke`), an
// identifier bound to one (`const c = input.controls; c.axes.move` — the
// vendored moon-patrol sim is the real-repo witness), or a cat map
// destructured out of one (`const { buttons } = input.controls`, incl. the
// renamed binding `{ buttons: b }`). Cat-named fields on other objects
// (`w.state.aim.target`, `save.buttons.reset`) are not controls reads and
// stay green. Forms: dot, optional chain (incl. `a?.b`), bracket-string,
// `?.["..."]`, and mixed chains (`controls["buttons"].nuke`). A read whose
// cat/slot pair misses the manifest goes red citing the file:line:col of
// the chain head. Multi-hop alias chains and computed member names are the
// disclosed Epic 3 data-flow posture.
const CONTROL_CATS = new Set(["axes", "buttons", "aim"]);
const manifestControlsCache = new Map();
function manifestControls(gameId) {
  if (manifestControlsCache.has(gameId)) return manifestControlsCache.get(gameId);
  let controls = null;
  try {
    const doc = JSON.parse(readFileSync(path.join(gamesDir, gameId, "manifest.json"), "utf8"));
    if (doc !== null && typeof doc === "object" && doc.controls !== null && typeof doc.controls === "object") {
      controls = doc.controls;
    }
  } catch {
    // missing/broken manifest: every declared-slot read is undeclared here;
    // manifest-lint cites the manifest itself separately.
  }
  manifestControlsCache.set(gameId, controls);
  return controls;
}

// Story 3.1 review: keyword-receiver roots (`this.controls.buttons.nuke`,
// `const c = this.controls; c.buttons.nuke`) anchor like identifier roots —
// an OO-wrapped vendored game stashes the controls object on `this`.

// One member access opening at head position `i`: returns { idx, name } —
// idx is the property-name token for dot/chain forms, the closing bracket
// for subscript forms (chain walks re-enter there) — or null. Head-kind
// agnostic by design: subscript-access re-entry starts at a `]` token.
function propAccess(toks, i) {
  let j = i + 1;
  let chain = false;
  if (toks[j]?.kind === SyntaxKind.QuestionDotToken) {
    chain = true;
    j++;
  }
  const t = toks[j];
  if (t?.kind === SyntaxKind.DotToken) {
    const p = toks[j + 1];
    return p?.kind === SyntaxKind.Identifier ? { idx: j + 1, name: p.value } : null;
  }
  if (chain && t?.kind === SyntaxKind.Identifier) return { idx: j, name: t.value };
  if (t?.kind === SyntaxKind.OpenBracketToken) {
    const s = toks[j + 1];
    if (
      (s?.kind === SyntaxKind.StringLiteral || s?.kind === SyntaxKind.NoSubstitutionTemplateLiteral) &&
      toks[j + 2]?.kind === SyntaxKind.CloseBracketToken
    ) {
      return { idx: j + 2, name: s.value };
    }
  }
  return null;
}

// One-hop controls bindings: identifiers that ARE a controls object, and
// identifiers bound to a cat map destructured out of one. A binding counts
// when the `=` RHS is an identifier chain ending at a `controls` access —
// `const c = input.controls`, `const { buttons } = input.controls`, and the
// renamed `{ buttons: b } = input.controls` (the BINDING name is recorded).
function controlsChainHeads(toks) {
  const controlsHeads = new Set();
  const catHeads = new Map();
  for (let j = 1; j < toks.length; j++) {
    if (toks[j].kind !== SyntaxKind.EqualsToken) continue;
    let h = j + 1;
    if (toks[h]?.kind !== SyntaxKind.Identifier && toks[h]?.kind !== SyntaxKind.ThisKeyword) continue;
    let last = null;
    for (;;) {
      const acc = propAccess(toks, h);
      if (acc === null) break;
      last = acc;
      h = acc.idx;
    }
    if (last === null || last.name !== "controls") continue;
    const target = toks[j - 1];
    if (target?.kind === SyntaxKind.Identifier && !isMemberLink(toks[j - 2])) {
      controlsHeads.add(target.value); // `const c = input.controls`
    } else if (target?.kind === SyntaxKind.CloseBraceToken) {
      // walk back to the destructuring pattern's matching `{`
      let depth = 0;
      let m = j - 1;
      for (; m >= 0; m--) {
        if (toks[m].kind === SyntaxKind.CloseBraceToken) depth++;
        else if (toks[m].kind === SyntaxKind.OpenBraceToken && --depth === 0) break;
      }
      if (m < 0) continue;
      for (m += 1; m < j - 1; m++) {
        const p = toks[m];
        if (p.kind !== SyntaxKind.Identifier || !CONTROL_CATS.has(p.value)) continue;
        if (toks[m + 1]?.kind === SyntaxKind.ColonToken) {
          const binding = toks[m + 2];
          if (binding?.kind === SyntaxKind.Identifier) catHeads.set(binding.value, p.value);
        } else {
          catHeads.set(p.value, p.value);
        }
      }
    }
  }
  return { controlsHeads, catHeads };
}

function controlsDeclaredHits(toks, gameId) {
  const hits = [];
  const { controlsHeads, catHeads } = controlsChainHeads(toks);
  const check = (cat, slot, pos) => {
    const declared = manifestControls(gameId)?.[cat];
    if (!Array.isArray(declared) || !declared.includes(slot.name)) {
      hits.push({
        rule: `no-undeclared-controls-read (controls.${cat}.${slot.name} is not a declared slot in games/${gameId}/manifest.json controls.${cat}; AD-7)`,
        pos,
      });
    }
  };
  for (let i = 0; i < toks.length; i++) {
    const head = toks[i];
    if (head.kind !== SyntaxKind.Identifier && head.kind !== SyntaxKind.ThisKeyword) continue;
    // Sole-owner posture: a walk starts only at a chain HEAD. `input`
    // already walks the whole `input.controls["buttons"]["fire"]` chain;
    // re-entering at the continuation `controls` would double-report the
    // same read at two columns.
    if (isMemberLink(toks[i - 1])) continue;
    let h = i;
    if (catHeads.has(head.value)) {
      // The head IS a cat map: its FIRST member access is the slot.
      const slot = propAccess(toks, i);
      if (slot !== null) check(catHeads.get(head.value), slot, head.pos);
      h = slot === null ? i : slot.idx;
    }
    let afterControls = head.value === "controls" || controlsHeads.has(head.value);
    for (;;) {
      const acc = propAccess(toks, h);
      if (acc === null) break;
      if (afterControls && CONTROL_CATS.has(acc.name)) {
        const slot = propAccess(toks, acc.idx);
        if (slot !== null) check(acc.name, slot, head.pos);
      }
      if (acc.name === "controls") afterControls = true;
      h = acc.idx;
    }
  }
  return hits;
}

// Hits are merged positionally: every file's stream stays sorted by
// source position, like the single-pass scanner it replaces. Two legs
// can OWN the same token positionally (a destructured `{ AudioContext }`
// or `{ Date }` is hit by the destructure leg AND the bare leg, and a
// shorthand re-export adds a third) — the per-file report dedupes an
// identical file:line:col:rule to a single violation, so counts stay
// honest while the position sort still owns the order.
function bannedChains(toks, sim) {
  return [...accessHits(toks, sim), ...destructureHits(toks, sim), ...bareWallclockHits(toks)];
}

const violations = [];
const halves = [
  ...halfFiles("sim").map((file) => ({ file, sim: true, gameId: path.relative(gamesDir, file).split(path.sep)[0] })),
  ...halfFiles("presentation").map((file) => ({ file, sim: false, gameId: path.relative(gamesDir, file).split(path.sep)[0] })),
];
const seenViolations = new Set();
for (const { file, sim, gameId } of halves) {
  const text = readFileSync(file, "utf8");
  const lineStarts = computeLineStarts(text);
  const toks = scanTokens(text);
  // The Math/transcendental/exponent rules bind the sim half only, as does
  // controls-declared; the wall-clock family (DW-39) and the
  // graph/storage/fetch/listener/stateHash-family rules bind BOTH halves
  // (Story 3.1 completed set + Story 3.2 widening).
  const familyLegs = [
    ...webaudioHits(toks),
    ...webaudioDestructureHits(toks),
    ...globalFamilyHits(toks, STORAGE_NAMES, NO_STORAGE),
    ...globalFamilyDestructureHits(toks, STORAGE_NAMES, NO_STORAGE),
    ...globalFamilyHits(toks, FETCH_NAMES, NO_FETCH),
    ...globalFamilyDestructureHits(toks, FETCH_NAMES, NO_FETCH),
    ...listenerHits(toks),
    ...statehashDeclarationHits(toks),
  ];
  // bannedChains runs over BOTH halves (chainRule reddens the
  // Date/performance family everywhere and stays Math-silent in
  // presentation); the exponent operator and the controls-declared anchor
  // stay sim-only.
  const simLegs = sim ? [...exponentHits(toks), ...controlsDeclaredHits(toks, gameId)] : [];
  const legs = [...bannedChains(toks, sim), ...familyLegs, ...simLegs];
  for (const { rule, pos } of legs.sort((a, b) => a.pos - b.pos)) {
    const { line, col } = lineAndCol(lineStarts, pos);
    const message = `${path.relative(root, file)}:${line}:${col}: ${rule}`;
    if (seenViolations.has(message)) continue;
    seenViolations.add(message);
    violations.push(message);
  }
}

if (violations.length > 0) {
  for (const v of violations) console.error(`lint-bans: ${v}`);
  console.error(`lint-bans: ${violations.length} banned-API use(s) in plugin halves`);
  process.exit(1);
}
