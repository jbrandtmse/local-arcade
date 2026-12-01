// DW-46 / DW-66 / DW-73 (Stories 2.8 + 3.2): the ONE template-substitution-
// and regex-aware token walk, shared by the AD-1/AD-2 import gate
// (ci/depcheck.mjs) and the source-scanning test legs (`stripComments`
// below). Two hand-rolled scanners would be DW-33's failure mode restated —
// the template-mode law lives here once. (DW-73 note, field precedent from
// the 2.8 review: ci/lint-bans.mjs keeps its OWN token loop with the same
// regex-lexing law — unifying the walks mid-gate would re-open lint-bans'
// setText-re-anchored template posture, so the law idea is ported, not the
// loop.)
//
// DW-46 root cause (measured, not guessed): a bare `scanner.scan()` walk
// treats a template substitution's closing `}` as an ordinary
// CloseBraceToken and the template's CLOSING BACKTICK as a bogus
// NoSubstitutionTemplateLiteral that swallows the rest of the file — every
// token after a `${}`-bearing template is lost, so an import placed after
// one is never seen and an AD violation passes green.
//
// DW-73 root cause (measured): the frame stack counts `{`/`}` characters the
// scanner reports — and the unstable scanner lexes `/` as a plain slash and
// tokenizes a regex BODY as code. `${/x{2/.test(s)}` then an import is the
// witness: the regex's `{` inflates the frame, the substitution's `}` only
// decrements it, the closing backtick opens the bogus swallowing literal,
// and the walk ends at frame depth 1 — a state BOTH older consumers
// silently discarded, so the desynced scan passed green.
//
// The law (substitution-frame stack + regex literals + loud desync):
//   - TemplateHead pushes a frame at depth 0 (we are inside template text,
//     outside any `{}` nesting within the current substitution);
//   - an OpenBraceToken inside the top frame increments its depth (object
//     literals, blocks, nested braces inside `${ ... }`);
//   - a CloseBraceToken at depth 0 is the brace that ENDS the substitution:
//     `scanner.reScanTemplateToken(false)` — capital S, the rescan that
//     re-anchors the scanner inside template mode — returns TemplateMiddle
//     (a new substitution follows: the frame stays pushed, reset to depth 0)
//     or TemplateTail (the template ends: the frame pops);
//   - a CloseBraceToken at depth > 0 just decrements.
//   - DW-73: a slash in REGEX position (not after a value-ish token per the
//     DIVISION_PRECEDING law) is matched to its literal end character-wise
//     and the scanner re-anchors past the flags — the whole literal becomes
//     ONE opaque token, so regex bodies can never inflate a frame (or form a
//     member chain in a ban scan). A slash after a value-ish token reads as
//     division and stays in the stream; a slash with no closing slash on the
//     line is conservatively division too.
//   - DW-73: the final frame depth is LOAD-BEARING. A walk that ends at EOF
//     with frames still open (or without ever seeing EOF) throws a
//     ScannerDesyncError citing where the unclosed frame was opened —
//     moduleSpecifiers/stripComments propagate it. A desynced scan can never
//     return a partial token list that green-passes a violation: either the
//     lexing recovers (regex-literal sources walk green) or the walk is
//     loud (consumers cite the desynced file and exit non-zero).

import { createScanner, SyntaxKind } from "typescript/unstable/ast";

const isTrivia = (t) => t >= SyntaxKind.FirstTriviaToken && t <= SyntaxKind.LastTriviaToken;

// DW-73: thrown when the walk desyncs — an unclosed substitution frame at
// EOF (or a scanner that never reached EOF). `desyncPos` is the character
// offset where the unclosed frame was opened (the TemplateHead), so every
// consumer can cite it as file:line:col.
export class ScannerDesyncError extends Error {
  constructor(message, desyncPos) {
    super(message);
    this.name = "ScannerDesyncError";
    this.desyncPos = desyncPos;
  }
}

// Token kinds that end a value — a `/` after one of these reads as
// division, not as a regex opener (the ci/lint-bans.mjs DIVISION_PRECEDING
// law, ported per the header note; TemplateTail rides it as the completed
// literal it is). The value-ending KEYWORDS ride too: `return this / 2` is
// division, and without this the walk treats that slash as a regex opener,
// swallows the code to the next slash on the line, and can silently drop
// the specifiers after it — the DW-73 failure restated through the wrong
// door.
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
// then reads as division, the conservative side for the frame law.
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

// Visit every token (code AND trivia) in `text` exactly once, template
// substitutions tracked per the law above and regex literals lexed as one
// opaque token. Throws ScannerDesyncError when the walk ends desynced.
// Returns 0 for balanced source.
//
// Note: the synthetic regex token is reported while the scanner is STILL
// anchored at the literal's opening slash — setText(text, end) re-anchors
// past the literal right after the report, before the next scan. Consumers
// must NOT read scanner state (getTokenValue/getTokenStart) for the
// synthetic token; they read it only for comment/string/template kinds
// (the DW-66/moduleSpecifiers shapes), exactly like ci/lint-bans.mjs
// pushes its synthetic regex token with an explicit slice instead.
export function forEachToken(text, onToken) {
  const scanner = createScanner();
  scanner.setText(text);
  const frames = []; // one { depth, pos } per open template substitution
  let prevCode = SyntaxKind.Unknown; // last non-trivia code token (regex-position law)
  let token = scanner.scan();
  let guard = 0;
  while (token !== SyntaxKind.EndOfFile && guard++ < text.length + 16) {
    const pos = scanner.getTokenStart();
    if (!isTrivia(token)) {
      if (token === SyntaxKind.SlashToken && !DIVISION_PRECEDING.has(prevCode)) {
        const end = regexEnd(text, pos);
        if (end > pos) {
          // A literal recognized in REGEX position becomes one opaque
          // token: its body never inflates a frame or forms a member
          // chain. (Division side of the law above: a statement-position
          // regex after a value-ish closer lexes as division, and its
          // body then flows on as ordinary tokens — loud-side residue
          // (a banned chain or an unbalanced brace inside such a body
          // reddens its consumer), never a silent miss.)
          onToken(SyntaxKind.RegularExpressionLiteral, scanner);
          prevCode = SyntaxKind.RegularExpressionLiteral;
          scanner.setText(text, end);
          token = scanner.scan();
          continue;
        }
      }
      if (token === SyntaxKind.TemplateHead) {
        frames.push({ depth: 0, pos });
      } else if (frames.length > 0 && token === SyntaxKind.OpenBraceToken) {
        frames[frames.length - 1].depth += 1;
      } else if (frames.length > 0 && token === SyntaxKind.CloseBraceToken) {
        if (frames[frames.length - 1].depth === 0) {
          // The brace that closes the substitution: re-scan it as a template
          // token so template mode survives the substitution boundary.
          token = scanner.reScanTemplateToken(false);
          if (token === SyntaxKind.TemplateTail) frames.pop();
          else frames[frames.length - 1].depth = 0; // TemplateMiddle: next substitution, frame stays
        } else {
          frames[frames.length - 1].depth -= 1;
        }
      }
      prevCode = token === SyntaxKind.TemplateTail ? SyntaxKind.NoSubstitutionTemplateLiteral : token;
    }
    onToken(token, scanner);
    token = scanner.scan();
  }
  if (token !== SyntaxKind.EndOfFile) {
    // Guard exhausted without EOF: the walk never saw the end — a token
    // drop of exactly the DW-73 shape. Loud, never silent.
    const frame = frames[0];
    throw new ScannerDesyncError(
      `scan-support: token walk desynced — the scanner never reached end-of-file after ${text.length + 16} steps; no token position past the desync is trustworthy (DW-73)`,
      frame ? frame.pos : text.length,
    );
  }
  if (frames.length > 0) {
    const frame = frames[0];
    throw new ScannerDesyncError(
      `scan-support: token walk desynced — a template substitution opened at char ${frame.pos} was never closed (depth ${frame.depth}); every token after the desync point would be silently dropped, so the walk fails loud instead (DW-73)`,
      frame.pos,
    );
  }
  return 0;
}

// Specifier positions from the token stream: `from "..."`, bare
// `import "..."`, `import("...")`, `require("...")`, and the template-
// literal forms of the dynamic calls — including `${}`-bearing heads: the
// head text up to the substitution is cited (an unverifiable dynamic
// specifier is flagged, never missed). `x.from(...)`, `x.import(...)`,
// `x.require(...)` and `{ from: "..." }` never match (a Dot or Colon sits
// before the keyword/value there).
// DW-46: specifiers are seen at EVERY position, including after a
// `${}`-bearing template. DW-73: a desynced walk throws (ScannerDesyncError
// propagates) — the specifier list is never returned partial-and-green.
export function moduleSpecifiers(text) {
  const specs = [];
  let prev = SyntaxKind.Unknown;
  let prevPrev = SyntaxKind.Unknown;
  let prevPrevPrev = SyntaxKind.Unknown;
  forEachToken(text, (token, scanner) => {
    if (isTrivia(token)) return; // whitespace/comments must not break adjacency
    if (
      token === SyntaxKind.StringLiteral ||
      token === SyntaxKind.NoSubstitutionTemplateLiteral ||
      token === SyntaxKind.TemplateHead
    ) {
      const dynamic =
        prev === SyntaxKind.OpenParenToken &&
        prevPrevPrev !== SyntaxKind.DotToken &&
        (prevPrev === SyntaxKind.ImportKeyword || prevPrev === SyntaxKind.RequireKeyword);
      const staticFrom = prev === SyntaxKind.FromKeyword && prevPrev !== SyntaxKind.DotToken;
      const sideEffect = prev === SyntaxKind.ImportKeyword && token !== SyntaxKind.TemplateHead;
      if (dynamic || staticFrom || sideEffect) {
        specs.push({ spec: scanner.getTokenValue(), pos: scanner.getTokenStart() });
      }
    }
    prevPrevPrev = prevPrev;
    prevPrev = prev;
    prev = token;
  });
  return specs;
}

// DW-66: remove comments ONLY where the scanner says a comment is. A naive
// `replace(/\/\/[^\n]*/g, "")` cuts at ANY `//` — including inside string
// and template literals — which hides planted banned/claim tokens from the
// vocabulary census and ban scans. Comment trivia spans become spaces
// (newlines preserved), so every other character keeps its byte position
// and line layout. DW-73: a desynced walk throws — the strip is never
// returned over a silently truncated token stream.
export function stripComments(text) {
  let out = "";
  let last = 0;
  forEachToken(text, (token, scanner) => {
    if (token === SyntaxKind.SingleLineCommentTrivia || token === SyntaxKind.MultiLineCommentTrivia) {
      const start = scanner.getTokenStart();
      const end = scanner.getTokenEnd();
      out += text.slice(last, start) + text.slice(start, end).replace(/[^\n]/g, " ");
      last = end;
    }
  });
  return out + text.slice(last);
}
