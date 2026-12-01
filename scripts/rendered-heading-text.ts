/**
 * Prediction of the heading IDs the Skill Tree consumer's lesson renderer assigns (ADR 0001,
 * Amendment 3, section 14, and its L04-D9C-B6-A implementation note; curriculum contract,
 * "Rendered heading IDs").
 *
 * This is **not** the producer's canonical anchor rule. Canonical anchors (`headingAnchor` in
 * scripts/markdown-references.ts) read the heading's source text and stay unchanged; they decide
 * which heading a link targets. This module predicts what the consumer's renderer does with the same
 * heading: it parses the heading's inline Markdown (CommonMark with GitHub extensions), takes the text
 * content of the result and slugs it like github-slugger 2.0.0. The renderer, not either predictor,
 * is the behavioral reference; tests/fixtures/consumer-rendered-headings.vectors.json records IDs
 * observed by running it.
 *
 * Ported from the Skill Tree's `src/domain/heading-text.ts` at commit
 * 9ccdddd64a0091ff6fbff5b103306e34677181f7, where it is measured against the real renderer. It
 * reproduces exactly the inline constructs that change the rendered text: code spans (with their
 * padding rule), backslash escapes, the character references below, autolinks, inline links, and
 * `*`/`_` emphasis and strong emphasis (delimiter-run rules, intraword `_`, the rule of three as the
 * renderer applies it). Anything it does not reproduce exactly is reported as unpredictable, and a
 * caller must refuse it instead of guessing an ID. Pure: no file system, no dependencies.
 */

/** Text content of a heading and whether this module reproduces the renderer's result exactly. */
export interface RenderedHeadingText {
  text: string;
  /**
   * False when the heading uses a construct whose rendered text is not reproduced exactly: a named
   * character reference outside {@link NAMED_REFERENCES}, a `~` (strikethrough), a bare URL (GitHub
   * autolink literal), an ambiguous control or format character, or a character whose slug treatment
   * differs between {@link renderedSlug} and the renderer's slugger.
   */
  predictable: boolean;
}

/** Named character references decoded here. Any other syntactically valid named reference is unpredictable. */
const NAMED_REFERENCES: Readonly<Record<string, string>> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00A0', copy: '\u00A9',
};

const ASCII_PUNCTUATION = /[!-/:-@[-`{-~]/;
const UNICODE_WHITESPACE = /[\t\n\f\r\p{Zs}]/u;
/** Control and format characters whose whitespace classification differs between parsers: refused, not guessed. */
const AMBIGUOUS_WHITESPACE = /[\u0000-\u0008\u000B\u000E-\u001F\u007F\u0085\u2028\u2029\uFEFF]/;
const ATTENTION_MARKERS = new Set(['*', '_', '~']);
const UNICODE_PUNCTUATION = /[\p{P}\p{S}]/u;
// Inline link tail after `]`: `(`, an optional destination (angle-bracketed, or without spaces with balanced
// parentheses), an optional title separated by whitespace, `)`.
const LINK_TAIL = /^\([ \t]*(?:<(?:[^<>\n\\]|\\.)*>|(?:[^\s()\\<]|\\.|\((?:[^\s()\\]|\\.)*\))(?:[^\s()\\]|\\.|\((?:[^\s()\\]|\\.)*\))*)?(?:[ \t]+(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\((?:[^()\\]|\\.)*\)))?[ \t]*\)/;
const AUTOLINK = /^<([A-Za-z][A-Za-z0-9+.-]{1,31}:[^<>\u0000- ]*)>/;
const EMAIL_AUTOLINK = /^<([A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*)>/;
const CHARACTER_REFERENCE = /^&(?:#([0-9]{1,7})|#[xX]([0-9A-Fa-f]{1,6})|([A-Za-z][A-Za-z0-9]{1,31}));/;
const BARE_URL = /(?:https?:\/\/|www\.)/i;

/**
 * Characters for which {@link renderedSlug} and the renderer's slugger (github-slugger 2.0.0) may
 * disagree: other numbers (superscripts, fractions, circled digits), connector punctuation other than
 * `_`, enclosed alphanumerics, and letters, marks and numbers of the newer Unicode blocks the
 * slugger's table predates. Measured over every code point against the slugger by the consumer; a
 * heading containing one is unpredictable.
 */
const UNPREDICTABLE_SLUG_CHARACTER = /[\p{No}\u203F\u2040\u2054\uFE33\uFE34\uFE4D-\uFE4F\uFF3F\u24B6-\u24E9\u{1F130}-\u{1F189}\u0860-\u08FF\u0C00-\u0DFF\u0E80-\u0EFF\u1700-\u18AF\u1A00-\u1AFF\u1B00-\u1C8F\u1DC0-\u1DFF\u2C00-\u2C5F\u9FF0-\u9FFF\uA7C0-\uA7FF\u{10000}-\u{1F0FF}\u{1F200}-\u{1F2FF}\u{1FB00}-\u{10FFFF}]/u;

interface TextToken { kind: 'text'; value: string }
interface Delimiter {
  kind: 'delimiter';
  char: '*' | '_';
  /** Characters not yet consumed by emphasis; they stay as literal text. */
  count: number;
  canOpen: boolean;
  canClose: boolean;
  /** False once the delimiter can no longer take part in emphasis. */
  active: boolean;
}
interface Bracket { kind: 'bracket'; active: boolean }
type Token = TextToken | Delimiter | Bracket;

const charBefore = (source: string, index: number): string => (index === 0 ? '\n' : String.fromCodePoint(source.codePointAt(index - 1)!));
const charAt = (source: string, index: number): string => (index >= source.length ? '\n' : String.fromCodePoint(source.codePointAt(index)!));

/**
 * Emphasis resolution over `tokens[bottom..]` as the renderer's parser does it (the micromark/markdown-rs
 * "attention" algorithm, which differs from the CommonMark reference in two measured ways): the rule of
 * three compares the *remaining* lengths of the two runs, and every earlier opener is searched. Matched
 * characters are consumed; everything left over stays literal text.
 */
function processEmphasis(tokens: Token[], bottom: number): void {
  for (let closerIndex = bottom; closerIndex < tokens.length; closerIndex += 1) {
    const closer = tokens[closerIndex]!;
    if (closer.kind !== 'delimiter' || !closer.active || !closer.canClose) continue;
    let found = -1;
    for (let i = closerIndex - 1; i >= bottom; i -= 1) {
      const opener = tokens[i]!;
      if (opener.kind !== 'delimiter' || !opener.active || !opener.canOpen || opener.char !== closer.char) continue;
      if ((opener.canClose || closer.canOpen) && closer.count % 3 !== 0 && (opener.count + closer.count) % 3 === 0) continue;
      found = i;
      break;
    }
    if (found === -1) continue;
    const opener = tokens[found] as Delimiter;
    const use = opener.count >= 2 && closer.count >= 2 ? 2 : 1;
    opener.count -= use;
    closer.count -= use;
    for (let i = found + 1; i < closerIndex; i += 1) {
      const between = tokens[i]!;
      if (between.kind === 'delimiter') between.active = false;
    }
    if (opener.count === 0) opener.active = false;
    if (closer.count === 0) closer.active = false;
    else closerIndex -= 1; // the remaining closer characters are tried again
  }
  for (let i = bottom; i < tokens.length; i += 1) {
    const token = tokens[i]!;
    if (token.kind === 'delimiter') token.active = false;
  }
}

/** The rendered text content of an ATX heading whose raw content (after the marker, closing sequence removed) is `raw`. */
export function renderedHeadingText(raw: string): RenderedHeadingText {
  const source = raw.replace(/^[ \t]+|[ \t]+$/g, '');
  const tokens: Token[] = [];
  let predictable = true;
  const text = (value: string): void => { tokens.push({ kind: 'text', value }); };
  let i = 0;
  while (i < source.length) {
    const c = source[i]!;
    if (c === '\\') {
      const next = source[i + 1];
      if (next !== undefined && ASCII_PUNCTUATION.test(next)) {
        text(next);
        i += 2;
      } else {
        text('\\');
        i += 1;
      }
      continue;
    }
    if (c === '`') {
      const run = /^`+/.exec(source.slice(i))![0];
      let close = -1;
      for (let j = i + run.length; j < source.length;) {
        if (source[j] !== '`') { j += 1; continue; }
        const other = /^`+/.exec(source.slice(j))![0];
        if (other.length === run.length) { close = j; break; }
        j += other.length;
      }
      if (close === -1) {
        text(run);
        i += run.length;
        continue;
      }
      let content = source.slice(i + run.length, close);
      // One leading and one trailing space are stripped when both exist and the span is not only spaces.
      if (content.length >= 2 && content.startsWith(' ') && content.endsWith(' ') && !/^ +$/.test(content)) content = content.slice(1, -1);
      text(content);
      i = close + run.length;
      continue;
    }
    if (c === '<') {
      const auto = AUTOLINK.exec(source.slice(i)) ?? EMAIL_AUTOLINK.exec(source.slice(i));
      if (auto) {
        text(auto[1]!);
        i += auto[0].length;
        continue;
      }
      text('<'); // anything else is literal text or raw HTML, which the consumer's lesson guard rejects
      i += 1;
      continue;
    }
    if (c === '&') {
      const ref = CHARACTER_REFERENCE.exec(source.slice(i));
      if (ref) {
        if (ref[3] !== undefined) {
          const named = NAMED_REFERENCES[ref[3]];
          if (named === undefined) predictable = false;
          text(named ?? ref[0]);
        } else {
          const code = ref[1] !== undefined ? Number.parseInt(ref[1], 10) : Number.parseInt(ref[2]!, 16);
          text(code === 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff) ? '\uFFFD' : String.fromCodePoint(code));
        }
        i += ref[0].length;
        continue;
      }
      text('&');
      i += 1;
      continue;
    }
    if (c === '*' || c === '_') {
      const run = (c === '*' ? /^\*+/ : /^_+/).exec(source.slice(i))![0];
      // Flanking as the renderer's parser classifies it: 1 whitespace (or line edge), 2 punctuation, 0 other; a run
      // next to another emphasis marker (`*`, `_`, `~`) may always open (marker after it) or close (marker before it).
      const previous = charBefore(source, i);
      const next = charAt(source, i + run.length);
      const classify = (ch: string): number => (UNICODE_WHITESPACE.test(ch) ? 1 : UNICODE_PUNCTUATION.test(ch) ? 2 : 0);
      const before = classify(previous);
      const after = classify(next);
      const open = after === 0 || (after === 2 && before !== 0) || ATTENTION_MARKERS.has(next);
      const close = before === 0 || (before === 2 && after !== 0) || ATTENTION_MARKERS.has(previous);
      const canOpen = c === '*' ? open : open && (before !== 0 || !close);
      const canClose = c === '*' ? close : close && (after !== 0 || !open);
      tokens.push({ kind: 'delimiter', char: c, count: run.length, canOpen, canClose, active: true });
      i += run.length;
      continue;
    }
    if (c === '~') predictable = false; // GitHub strikethrough is not reproduced
    if (c === '[') {
      tokens.push({ kind: 'bracket', active: true });
      i += 1;
      continue;
    }
    if (c === ']') {
      let opener = -1;
      for (let j = tokens.length - 1; j >= 0; j -= 1) {
        if (tokens[j]!.kind === 'bracket') { opener = j; break; }
      }
      const tail = LINK_TAIL.exec(source.slice(i + 1));
      if (opener !== -1 && (tokens[opener] as Bracket).active && tail) {
        processEmphasis(tokens, opener + 1);
        tokens[opener] = { kind: 'text', value: '' };
        for (const token of tokens.slice(0, opener)) if (token.kind === 'bracket') token.active = false;
        i += 1 + tail[0].length;
        continue;
      }
      if (opener !== -1) tokens[opener] = { kind: 'text', value: '[' };
      text(']');
      i += 1;
      continue;
    }
    const codePoint = String.fromCodePoint(source.codePointAt(i)!);
    text(codePoint);
    i += codePoint.length;
  }
  processEmphasis(tokens, 0);
  const result = tokens
    .map((token) => (token.kind === 'text' ? token.value : token.kind === 'delimiter' ? token.char.repeat(token.count) : '['))
    .join('');
  if (BARE_URL.test(source)) predictable = false; // GitHub autolink literals change emphasis parsing inside URLs
  if (AMBIGUOUS_WHITESPACE.test(source)) predictable = false;
  return { text: result, predictable: predictable && !UNPREDICTABLE_SLUG_CHARACTER.test(result) };
}

/**
 * Base slug of rendered heading text, as github-slugger computes it for the characters this module
 * predicts: lowercased, every character except letters, marks, digits, `_`, `-` and spaces dropped
 * (tabs included), each space turned into `-`, runs not collapsed. Accented letters are kept.
 */
export const renderedSlug = (text: string): string => text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}_\- ]/gu, '').replace(/ /g, '-');

/** Block forms that make a document's rendered heading set unpredictable for the line-based reader. */
export type UnsupportedHeadingForm = 'line-terminator' | 'setext-underline' | 'container-heading' | 'indented-heading' | 'container-fence';

export interface UnsupportedHeadingLine {
  /** 1-based line number. */
  line: number;
  form: UnsupportedHeadingForm;
}

// Same fence and ATX rules as scripts/markdown-references.ts, so both readers skip the same lines.
const FENCE = /^ {0,3}(`{3,}(?!.*`)|~{3,})/;
const ATX = /^ {0,3}#{1,6}(?:[ \t]|$)/;
const CONTAINER_MARKER = /^[ \t]*(?:>|(?:[-+*]|[0-9]{1,9}[.)])(?=[ \t]|$))[ \t]?/;
const SETEXT_UNDERLINE = /^[ \t]*(?:=+|-+)[ \t]*$/;
const INDENTED_ATX = /^(?: {4,}|[ ]{0,3}\t)[ \t]*#{1,6}(?:[ \t]|$)/;
/** A fence marker at the start of a line's content, by the same rule as {@link FENCE}, whatever its indentation. */
const FENCE_CONTENT = /^[ \t]*(?:`{3,}(?!.*`)|~{3,})/;

/** The line without any leading block quote and list markers, and whether it had one. */
function withoutContainers(text: string): { rest: string; contained: boolean } {
  let rest = text;
  let contained = false;
  for (let match = CONTAINER_MARKER.exec(rest); match !== null && match[0] !== ''; match = CONTAINER_MARKER.exec(rest)) {
    rest = rest.slice(match[0].length);
    contained = true;
  }
  return { rest, contained };
}

/**
 * Lines outside fenced code that the consumer's renderer may turn into a heading the line-based reader
 * does not see (or the reverse). Detection is deliberately broader than the renderer: it may refuse a
 * thematic break or an indented code line, never accept a missed heading.
 *
 * - `line-terminator`: a carriage return not followed by a line feed, or U+2028 or U+2029, anywhere
 *   (fenced code included). The renderer may end a line there, the line-based reader does not.
 * - `setext-underline`: a run of `=` or `-` (possibly after block quote or list markers) under a
 *   non-blank line that is not an ATX heading. It can make the line above a heading.
 * - `container-heading`: an ATX heading after block quote or list markers (`> ## x`, `- ## x`).
 * - `indented-heading`: an ATX heading indented by four or more columns, which is a heading inside a
 *   list item and code elsewhere.
 * - `container-fence` (policy, task L04-D9C-B6-A.1): a fence marker outside fenced code that is indented
 *   or follows block quote or list markers (`  ```` ` ````, `- ~~~`, `    ```` ` ````, a tab before the
 *   fence). The renderer may open that fenced block inside a list item or block quote and close it where
 *   the container ends, so the following lines (headings, or code that looks like a heading) are read
 *   differently. Such a document is refused rather than predicted. A fence that starts in column 0 is
 *   top-level for both readers and is not refused. Same rule as the Skill Tree's `unsupportedHeadingLines`
 *   (`src/domain/markdown-structure.ts`, ADR 0005, Amendment 12).
 */
export function unsupportedHeadingLines(source: string): UnsupportedHeadingLine[] {
  const found: UnsupportedHeadingLine[] = [];
  let fence: string | undefined;
  let previous = '';
  source.split(/\r?\n/).forEach((text, index) => {
    const line = index + 1;
    if (/[\r\u2028\u2029]/.test(text)) found.push({ line, form: 'line-terminator' });
    const marker = FENCE.exec(text)?.[1];
    if (fence !== undefined) {
      if (marker !== undefined && marker[0] === fence[0] && marker.length >= fence.length && text.trim() === marker) fence = undefined;
      previous = '';
      return;
    }
    const { rest, contained } = withoutContainers(text);
    if (marker !== undefined) {
      if (!text.startsWith(marker)) found.push({ line, form: 'container-fence' });
      fence = marker;
      previous = '';
      return;
    }
    const underline = SETEXT_UNDERLINE.test(text) || SETEXT_UNDERLINE.test(rest);
    if (underline && withoutContainers(previous).rest.trim() !== '' && !ATX.test(previous)) {
      found.push({ line, form: 'setext-underline' });
    } else if (contained && /^[ \t]*#{1,6}(?:[ \t]|$)/.test(rest)) {
      found.push({ line, form: 'container-heading' });
    } else if (INDENTED_ATX.test(text)) {
      found.push({ line, form: 'indented-heading' });
    } else if (FENCE_CONTENT.test(rest)) {
      found.push({ line, form: 'container-fence' });
    }
    previous = text;
  });
  return found;
}
