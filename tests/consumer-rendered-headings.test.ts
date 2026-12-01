import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { consumerRenderedHeadings } from '../scripts/consumer-verification-report.js';
import { headingAnchor, parseMarkdown } from '../scripts/markdown-references.js';
import { renderedHeadingText, renderedSlug, unsupportedHeadingLines } from '../scripts/rendered-heading-text.js';

// Consumer-rendered heading prediction (ADR 0001, Amendment 3, section 14, implementation note
// L04-D9C-B6-A). Every input is synthetic Markdown. The expected IDs of the vectors were observed by
// running the Skill Tree's lesson renderer; these tests never run the consumer.

interface Vector {
  id: string;
  markdown: string;
  renderer: { status: 'rendered'; headingIds: string[] } | { status: 'guarded' };
  producer?: 'predicts' | 'refuses';
}
const VECTORS = JSON.parse(readFileSync(new URL('./fixtures/consumer-rendered-headings.vectors.json', import.meta.url), 'utf8')) as {
  vectorsVersion: number; observedWith: { repository: string; commit: string }; cases: Vector[];
};
const ids = (markdown: string): string[] => consumerRenderedHeadings(markdown).headings.map(({ id }) => id);
const refuses = (markdown: string): boolean => {
  const { headings, h1Count, unsupported } = consumerRenderedHeadings(markdown);
  return h1Count !== 1 || unsupported.length > 0 || headings.some(({ predictable }) => !predictable);
};
const slugOf = (heading: string): { slug: string; predictable: boolean } => {
  const { text, predictable } = renderedHeadingText(heading);
  return { slug: renderedSlug(text), predictable };
};

describe('heading conformance vectors (version 1)', () => {
  it('are versioned, uniquely identified and observed at a named consumer commit', () => {
    expect(VECTORS.vectorsVersion).toBe(1);
    expect(VECTORS.observedWith).toMatchObject({ repository: 'devops-skill-tree', commit: expect.stringMatching(/^[0-9a-f]{40}$/) });
    const vectorIds = VECTORS.cases.map(({ id }) => id);
    expect(new Set(vectorIds).size).toBe(vectorIds.length);
    for (const vector of VECTORS.cases) {
      expect(vector.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      // Policy is recorded only where the renderer accepted the document; a guarded document is never a publication case.
      if (vector.renderer.status === 'rendered') expect(['predicts', 'refuses']).toContain(vector.producer);
      else expect(vector.producer).toBeUndefined();
    }
  });

  it('cover every required category', () => {
    const vectorIds = VECTORS.cases.map(({ id }) => id);
    for (const required of [
      'plain-headings', 'portuguese-accents', 'unicode-letters', 'tabs-and-spaces', 'nonbreaking-spaces', 'emoji', 'asterisk-emphasis',
      'strong-emphasis', 'underscore-emphasis', 'inline-code', 'code-span-padding', 'markdown-links', 'character-references',
      'escaped-punctuation', 'closing-heading-markers', 'duplicate-headings', 'duplicate-suffix-collisions', 'removed-h1-collision',
    ]) expect(vectorIds).toContain(required);
    expect(VECTORS.cases.filter(({ producer }) => producer === 'refuses').length).toBeGreaterThan(0);
    expect(VECTORS.cases.filter(({ renderer }) => renderer.status === 'guarded').length).toBeGreaterThan(0);
  });

  it('cover container-scoped fences (L04-D9C-B6-A.1) and keep top-level fence controls', () => {
    const byId = new Map(VECTORS.cases.map((vector) => [vector.id, vector]));
    for (const refused of [
      'refused-list-fence-closed-by-container', 'refused-list-indented-fence-hides-heading', 'refused-list-tilde-fence', 'refused-list-marker-fence',
      'refused-blockquote-fence', 'refused-blockquote-tilde-fence', 'refused-nested-container-fence', 'refused-nested-list-fence',
      'refused-indented-top-level-fence', 'refused-tab-indented-fence',
    ]) {
      expect(byId.get(refused)).toMatchObject({ renderer: { status: 'rendered' }, producer: 'refuses' });
      expect(unsupportedHeadingLines(byId.get(refused)!.markdown).map(({ form }) => form)).toContain('container-fence');
    }
    for (const control of ['fenced-code-not-heading', 'top-level-fences-with-literal-headings', 'top-level-fence-after-list', 'top-level-longer-fence', 'top-level-fence-crlf']) {
      expect(byId.get(control)).toMatchObject({ renderer: { status: 'rendered' }, producer: 'predicts' });
    }
  });

  it.each(VECTORS.cases.filter(({ producer }) => producer === 'predicts'))('predicts the rendered IDs exactly: $id', ({ markdown, renderer }) => {
    expect(refuses(markdown)).toBe(false);
    expect(ids(markdown)).toEqual((renderer as { headingIds: string[] }).headingIds);
  });

  it.each(VECTORS.cases.filter(({ producer }) => producer === 'refuses'))('fails closed on a renderer-supported input it does not predict: $id', ({ markdown }) => {
    expect(refuses(markdown)).toBe(true);
  });
});

describe('renderer inline normalization', () => {
  it.each([
    ['_termo_ x_y', 'termo-x_y'], ['__forte__ e __init__', 'forte-e-init'], ['snake_case_name', 'snake_case_name'], ['x__y__z', 'x__y__z'],
    ['_a_b_', 'a_b'], ['_ a _', '_-a-_'], ['*ênfase* **negrito** ***ambos***', 'ênfase-negrito-ambos'], ['**a***b**', 'ab'],
  ])('resolves emphasis and strong emphasis: %j -> %j', (heading, slug) => {
    expect(slugOf(heading)).toEqual({ slug, predictable: true });
  });

  it.each([
    ['` a `', 'a'], ['`` a`b ``', 'ab'], ['`  `', '--'], ['`_x_` and `a*b`', '_x_-and-ab'], ['`cd -`', 'cd--'],
  ])('applies the code span padding rule: %j -> %j', (heading, slug) => {
    expect(slugOf(heading)).toEqual({ slug, predictable: true });
  });

  it.each([
    ['A &amp; B', 'a--b'], ['&#95;x&#95;', '_x_'], ['&#x41;&#X42;', 'ab'], ['&copy; &quot;q&quot;', '-q'], ['&nbsp;x', 'x'], ['&#0; zero', '-zero'],
  ])('decodes supported character references: %j -> %j', (heading, slug) => {
    expect(slugOf(heading)).toEqual({ slug, predictable: true });
  });

  it.each([
    ['Vis&atilde;o', 'an unsupported named reference'], ['&bogus;', 'an unknown named reference'], ['~~riscado~~', 'strikethrough'],
    ['~a~ b', 'a single tilde'], ['veja https://example.com/a_b_', 'a bare URL'], ['www.example.com', 'a www URL'],
    ['[o guia](https://example.com/x_y_)', 'a URL in a link destination'], ['nota¹', 'an other-number character'], ['½', 'a fraction'],
    ['Ⓐ', 'an enclosed alphanumeric'], ['x\u000By', 'a control character'], ['x\uFEFFy', 'a byte-order mark'],
  ])('refuses %j (%s) instead of guessing', (heading) => {
    expect(renderedHeadingText(heading).predictable).toBe(false);
  });

  it('keeps escaped punctuation literal and link text without the destination', () => {
    expect(slugOf('\\_x\\_ \\* \\[a\\]')).toEqual({ slug: '_x_--a', predictable: true });
    expect(slugOf('Veja [o *guia*](../guia.md#a_b_ "t") agora')).toEqual({ slug: 'veja-o-guia-agora', predictable: true });
    expect(slugOf('[x] (b)')).toEqual({ slug: 'x-b', predictable: true });
  });

  it('keeps Unicode letters, marks and digits and drops tabs, non-breaking spaces and symbols', () => {
    expect(slugOf('Critérios de conclusão')).toEqual({ slug: 'critérios-de-conclusão', predictable: true });
    expect(slugOf('Cafe\u0301 日本語')).toEqual({ slug: 'cafe\u0301-日本語', predictable: true });
    expect(slugOf('A\tB a\u00A0b')).toEqual({ slug: 'ab-ab', predictable: true });
    expect(slugOf('Pronto 😀 ✓')).toEqual({ slug: 'pronto--', predictable: true });
  });
});

describe('rendered heading body', () => {
  it('excludes the module H1 and numbers collisions like the renderer, after normalization', () => {
    expect(ids('# T\n\n## A\n\n## A\n\n## A-1\n\n## A\n')).toEqual(['a', 'a-1', 'a-1-1', 'a-2']);
    expect(ids('# Same\n\n## Same\n\n## Same\n')).toEqual(['same', 'same-1']);
    // `_A_`, `*A*`, `` `A` `` and `&#65;` render as the same text, so they collide.
    expect(ids('# T\n\n## _A_\n\n## *A*\n\n## `A`\n\n## &#65;\n')).toEqual(['a', 'a-1', 'a-2', 'a-3']);
    const { headings, h1Count } = consumerRenderedHeadings('# _T_\n\n## _T_\n');
    expect(h1Count).toBe(1);
    expect(headings.map(({ line, level, id }) => [line, level, id])).toEqual([[3, 2, 't']]);
  });

  it('marks unpredictable headings without dropping them from the sequence', () => {
    const { headings } = consumerRenderedHeadings('# T\n\n## A\n\n## ~~B~~\n\n## C\n');
    expect(headings.map(({ predictable }) => predictable)).toEqual([true, false, true]);
  });

  it('reports block forms that can add or hide rendered headings', () => {
    const forms = (markdown: string) => unsupportedHeadingLines(markdown).map(({ line, form }) => [line, form]);
    expect(forms('# T\n\nParágrafo\n---\n')).toEqual([[4, 'setext-underline']]);
    expect(forms('# T\n\nParágrafo\n===\n')).toEqual([[4, 'setext-underline']]);
    expect(forms('# T\n\nParágrafo\n-\n')).toEqual([[4, 'setext-underline']]);
    expect(forms('# T\n\n> ## Citado\n\n- ## Item\n\n1. ## Número\n')).toEqual([[3, 'container-heading'], [5, 'container-heading'], [7, 'container-heading']]);
    expect(forms('# T\n\n1. item\n\n    ## Dentro\n\n\t## Tab\n')).toEqual([[5, 'indented-heading'], [7, 'indented-heading']]);
    expect(forms('# T\n\nTexto\r## Oculto\n')).toEqual([[3, 'line-terminator']]);
    expect(forms('# T\n\n## A\u2028B\n\n```\nx\u2029y\n```\n')).toEqual([[3, 'line-terminator'], [6, 'line-terminator']]);
    // CRLF line endings, thematic breaks after a blank line or a heading, tables and fenced code are fine.
    expect(forms('# T\r\n\r\n## A\r\n')).toEqual([]);
    // Container-scoped fences: indented, after list or block quote markers, nested, tab-indented, backtick or tilde.
    expect(forms('# T\n\n- item\n  ```\n## X\n')).toEqual([[4, 'container-fence']]);
    expect(forms('# T\n\n- item\n\n    ```\n  ## X\n    ```\n')).toEqual([[5, 'container-fence'], [7, 'container-fence']]);
    expect(forms('# T\n\n- ~~~\n\n> ```\n\n> - a\n>   ~~~\n\n- a\n\t```\n')).toEqual([[3, 'container-fence'], [5, 'container-fence'], [8, 'container-fence'], [11, 'container-fence']]);
    expect(forms('# T\r\n\r\n   ```\r\n## X\r\n   ```\r\n')).toEqual([[3, 'container-fence']]);
    // Inside a top-level fence, indented fence-like lines are code, not container fences.
    expect(forms('# T\n\n````md\n- ```\n  ~~~\n    ```\n````\n\n## A\n')).toEqual([]);
    expect(forms('# T\n\n---\n\n## A\n---\n\n| a | b |\n| --- | --- |\n\n```md\n> ## x\nText\n---\n    ## y\n```\n\n- item\n')).toEqual([]);
  });
});

describe('producer canonical anchors are unchanged', () => {
  it('keeps the line-based anchor rule of the curriculum contract', () => {
    expect(headingAnchor('_term_')).toBe('_term_');
    expect(headingAnchor('A &amp; B')).toBe('a-amp-b');
    expect(headingAnchor('<code>x</code>')).toBe('codexcode');
    expect(headingAnchor('Copy & verify')).toBe('copy--verify');
    expect(headingAnchor('1. Establish the boundary')).toBe('1-establish-the-boundary');
    expect(headingAnchor('A\tB')).toBe('a-b');
    expect(headingAnchor('Veja [o guia](https://example.com/x) agora')).toBe('veja-o-guia-agora');
    const anchors = parseMarkdown('# T\n\n## Ação\n\n## Ação\n').anchors;
    expect(anchors.get('ação')).toEqual([3, 5]);
    expect(anchors.has('ação-1')).toBe(false);
  });

  it('keeps the canonical line-based fence reading for documents the rendered prediction refuses', () => {
    // A fence marker indented by up to three spaces still opens a fence for the canonical reader, so the heading
    // below it has no canonical anchor; the rendered prediction refuses the document instead (container-fence).
    const markdown = '# T\n\n- item\n  ```\n## X\n';
    expect([...parseMarkdown(markdown).anchors.keys()]).toEqual(['t']);
    expect(refuses(markdown)).toBe(true);
  });

  it('differs from the rendered ID where the renderer normalizes inline Markdown', () => {
    const markdown = '# T\n\n## _termo_ &amp; ` a `\n';
    expect(parseMarkdown(markdown).headings[1]!.anchor).toBe('_termo_-amp--a-');
    expect(ids(markdown)).toEqual(['termo--a']);
  });
});
