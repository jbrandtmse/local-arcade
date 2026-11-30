// DW-46 / DW-66 (Story 2.8): the ONE template-substitution-aware token walk,
// shared by the AD-1/AD-2 import gate (ci/depcheck.mjs) and the source-
// scanning test legs (`stripComments` below). Two hand-rolled scanners would
// be DW-33's failure mode restated — the template-mode law lives here once.
//
// DW-46 root cause (measured, not guessed): a bare `scanner.scan()` walk
// treats a template substitution's closing `}` as an ordinary
// CloseBraceToken and the template's CLOSING BACKTICK as a bogus
// NoSubstitutionTemplateLiteral that swallows the rest of the file — every
// token after a `${}`-bearing template is lost, so an import placed after
// one is never seen and an AD violation passes green.
//
// The law (substitution-frame stack):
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
// A balanced file ends with frame depth 0 (forEachToken returns it; legs
// pin it). Nested templates and templates inside substitutions nest frames.
//
// DW-66 rides the same walk: `stripComments` drops ONLY the spans the
// scanner reports as SingleLine/MultiLineCommentTrivia — never a `//` or
// `/*` that lives inside a string or template literal — and blanks them to
// spaces (newlines kept) so line/col layout survives for citing scans.

import { createScanner, SyntaxKind } from "typescript/unstable/ast";

const isTrivia = (t) => t >= SyntaxKind.FirstTriviaToken && t <= SyntaxKind.LastTriviaToken;

// Visit every token (code AND trivia) in `text` exactly once, template
// substitutions tracked per the law above. Returns the substitution-frame
// depth the walk ended at — 0 for balanced source.
export function forEachToken(text, onToken) {
  const scanner = createScanner();
  scanner.setText(text);
  const frames = [];
  let token = scanner.scan();
  let guard = 0;
  while (token !== SyntaxKind.EndOfFile && guard++ < text.length + 16) {
    if (token === SyntaxKind.TemplateHead) {
      frames.push(0);
    } else if (frames.length > 0 && token === SyntaxKind.OpenBraceToken) {
      frames[frames.length - 1] += 1;
    } else if (frames.length > 0 && token === SyntaxKind.CloseBraceToken) {
      if (frames[frames.length - 1] === 0) {
        // The brace that closes the substitution: re-scan it as a template
        // token so template mode survives the substitution boundary.
        token = scanner.reScanTemplateToken(false);
        if (token === SyntaxKind.TemplateTail) frames.pop();
        else frames[frames.length - 1] = 0; // TemplateMiddle: next substitution, frame stays
      } else {
        frames[frames.length - 1] -= 1;
      }
    }
    onToken(token, scanner);
    token = scanner.scan();
  }
  return frames.length;
}

// Specifier positions from the token stream: `from "..."`, bare
// `import "..."`, `import("...")`, `require("...")`, and the template-
// literal forms of the dynamic calls — including `${}`-bearing heads: the
// head text up to the substitution is cited (an unverifiable dynamic
// specifier is flagged, never missed). `x.from(...)`, `x.import(...)`,
// `x.require(...)` and `{ from: "..." }` never match (a Dot or Colon sits
// before the keyword/value there).
// DW-46: specifiers are seen at EVERY position, including after a
// `${}`-bearing template.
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
// and line layout.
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
