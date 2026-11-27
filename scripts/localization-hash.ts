import { createHash } from 'node:crypto';

/**
 * Deterministic hashes for localization overlays (localization contract versions 1 and 2).
 *
 * A hash identifies the exact English metadata a translation was made from. It is computed
 * over metadata fields only, never over source-file bytes, so reformatting a JSON record does
 * not make a translation stale but any wording change does.
 *
 *   competency: sha256( UTF-8( JSON.stringify({ title: NFC(title), summary: NFC(summary) }) ) )
 *   track:      sha256( UTF-8( JSON.stringify({ title: NFC(title) }) ) )
 *
 *   module:     sha256( UTF-8( NFC(canonical English Markdown file text) ) )
 *
 * The module hash covers the whole canonical English Markdown document, so any edit to it makes
 * a module translation stale. No line-ending, trailing-whitespace or BOM normalization is applied.
 *
 * Version 2 publication records reuse exactly the same text hash for two more inputs:
 *
 *   translation: sha256( UTF-8( NFC(translated Markdown file text) ) )
 *   evidence:    sha256( UTF-8( NFC(publication evidence file text) ) )
 *
 * The validator requires both files to be NFC already, so NFC never changes what is hashed for
 * an accepted file. File text is decoded as strict UTF-8 with any byte-order mark kept.
 *
 * The property order is fixed as written. The value is rendered as `sha256:` followed by 64
 * lowercase hexadecimal digits. No trimming, case folding or whitespace collapsing is applied.
 * Changing this algorithm is a localization contract change.
 */
export const HASH_PREFIX = 'sha256:';

function digest(canonical: string): string {
  return `${HASH_PREFIX}${createHash('sha256').update(canonical, 'utf8').digest('hex')}`;
}

/** The exact string hashed for a competency. */
export function competencyCanonicalSource(title: string, summary: string): string {
  return JSON.stringify({ title: title.normalize('NFC'), summary: summary.normalize('NFC') });
}

/** The exact string hashed for a track. A track has only one translatable field, `title`. */
export function trackCanonicalSource(title: string): string {
  return JSON.stringify({ title: title.normalize('NFC') });
}

/** The exact string hashed for a module: the canonical English Markdown in NFC form. */
export function moduleCanonicalSource(markdown: string): string {
  return markdown.normalize('NFC');
}

/** The one whole-text hash shared by module sources, translations and publication evidence. */
export function textHash(text: string): string {
  return digest(moduleCanonicalSource(text));
}

export function moduleSourceHash(markdown: string): string {
  return textHash(markdown);
}

/** `publication.translationHash`: the whole translated Markdown, hashed like the English source. */
export function moduleTranslationHash(markdown: string): string {
  return textHash(markdown);
}

/** `publication.evidence.hash`: the whole publication evidence file text. */
export function publicationEvidenceHash(text: string): string {
  return textHash(text);
}

export function competencySourceHash(title: string, summary: string): string {
  return digest(competencyCanonicalSource(title, summary));
}

export function trackSourceHash(title: string): string {
  return digest(trackCanonicalSource(title));
}
