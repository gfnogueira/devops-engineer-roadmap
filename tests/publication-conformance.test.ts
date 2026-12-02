import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateCurriculumRepository } from '../scripts/validate-curriculum-repository.js';
import type { LocalizationIssue } from '../scripts/validate-localization.js';
import {
  NO_HISTORY_PRODUCER_COMMIT, OTHER_TRANSLATION_SUFFIX, bytesHash, loadConformance, prepareScenario, type Conformance, type Expectation,
  type Operation, type Scenario,
} from './support/publication-conformance.js';
import { json, workspace } from './support/workspace.js';

// Publication contract conformance (curriculum contract, "Publication contract conformance"). Every
// scenario of tests/fixtures/publication-conformance.v1.json is materialized as a synthetic producer
// repository on disk, with a real Git commit of the bound content, and validated by the producer's
// repository validator (the path of `npm run validate:curriculum`) in development and strict mode.
// No validator is mocked. The expected decisions and categories come from the fixture, which derives
// them from the contract; the consumer runs the same scenarios against its own validators.

const { data: C } = loadConformance();
const CONTEXT = 'producer-repository';
const REAL_MODULE_IDS = ['terminal-file-operations', 'local-access-and-secrets', 'git-change-management'];
const OPERATIONS = ['set', 'remove', 'append', 'copy', 'replace'];

// Global and system Git configuration are ignored (no signing, no hooks); dates are fixed.
const gitEnv = {
  ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'synthetic', GIT_AUTHOR_EMAIL: 'synthetic@example.invalid', GIT_AUTHOR_DATE: '2026-01-01T00:00:00Z',
  GIT_COMMITTER_NAME: 'synthetic', GIT_COMMITTER_EMAIL: 'synthetic@example.invalid', GIT_COMMITTER_DATE: '2026-01-01T00:00:00Z',
};
const git = (root: string, ...args: string[]): string => {
  const result = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', env: gitEnv });
  if (result.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${result.stderr}`);
  return result.stdout.trim();
};
const write = (root: string, path: string, text: string): void => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
};

/** A synthetic producer repository for one scenario: catalog, a Git commit of the producer content, then the publication files. */
function materialize(s: Scenario): string {
  const prepared = prepareScenario(C, s);
  const { paths, competency } = C.module;
  const root = workspace({
    'curriculum/manifest.json': json({ schemaVersion: 1, curriculumVersion: '9.8.7' }),
    [`curriculum/competencies/${competency.id}.json`]: json(competency),
    'curriculum/tracks/foundations.json': json({ id: 'foundations', title: 'Synthetic track', competencyIds: [competency.id] }),
  });
  git(root, 'init', '--quiet');
  let producerCommit = NO_HISTORY_PRODUCER_COMMIT;
  if (s.producerCommit !== 'absent') {
    write(root, paths.english, prepared.english);
    write(root, paths.translation, s.producerCommit === 'other-translation' ? prepared.translation + OTHER_TRANSLATION_SUFFIX : prepared.translation);
    git(root, 'add', paths.english, paths.translation);
    git(root, 'commit', '--quiet', '--no-verify', '-m', 'Synthetic producer content');
    producerCommit = git(root, 'rev-parse', 'HEAD');
  }
  const { files } = prepared.finish(producerCommit);
  for (const [path, text] of files) write(root, path, text);
  return root;
}

const categoryOf = new Map(Object.entries(C.categories).flatMap(([category, { producerCodes }]) => producerCodes.map((code) => [code, category] as const)));
const categories = (issues: readonly LocalizationIssue[]): Set<string> => new Set(issues.map(({ code }) => categoryOf.get(code) ?? `unmapped:${code}`));

function run(root: string, strict: boolean) {
  const result = validateCurriculumRepository(root, [], { strictTranslations: strict });
  if (result.valid) {
    const locale = result.localization!.summary.locales.find(({ locale: l }) => l === C.module.locale)!;
    return { errors: [] as LocalizationIssue[], warnings: result.localization!.warnings, publishable: locale.modules.publishable };
  }
  // A failure before the localization stage means the synthetic catalog itself is wrong: never a scenario result.
  if (result.stage !== 'localization') throw new Error(`Synthetic repository failed at stage ${result.stage}: ${JSON.stringify(result.errors)}`);
  const locale = result.summary.locales.find(({ locale: l }) => l === C.module.locale)!;
  return { errors: result.errors, warnings: result.warnings, publishable: locale.modules.publishable };
}
const describeIssues = (issues: readonly LocalizationIssue[]): string => issues.map(({ code, message }) => `[${code}] ${message}`).join('\n');

describe('publication conformance fixture (version 1)', () => {
  it('is versioned, uniquely identified and limited to the defined operations, targets, contexts and categories', () => {
    expect(C.conformanceVersion).toBe(1);
    expect(C.executedContexts).toContain(CONTEXT);
    for (const context of C.executedContexts) expect(Object.keys(C.contexts)).toContain(context);
    const ids = C.scenarios.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of C.scenarios) {
      expect(s.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(Object.keys(C.fixtures)).toContain(s.fixture);
      expect(s.rule.length).toBeGreaterThan(0);
      for (const op of s.ops) {
        expect(OPERATIONS).toContain(op.op);
        expect(op.target).toMatch(/^(english|translation|overlay|evidence|baseline|report:[a-z-]+|artifact:curriculum\/[A-Za-z0-9/._-]+)$/);
      }
      for (const expectation of [s.expect, ...Object.values(s.contexts ?? {})]) {
        expect(['publishable', 'not-publishable']).toContain(expectation.decision);
        if (expectation.decision === 'publishable') expect(expectation.categories).toEqual([]);
        else if (expectation === s.expect) expect(expectation.categories.length).toBeGreaterThan(0);
        for (const category of expectation.categories) expect(Object.keys(C.categories)).toContain(category);
      }
      for (const context of Object.keys(s.contexts ?? {})) expect(Object.keys(C.contexts)).toContain(context);
    }
  });

  it('is synthetic: no real module identifier and no real TFO content hash', () => {
    const { bytes } = loadConformance();
    const text = bytes.toString('utf8');
    for (const id of REAL_MODULE_IDS) expect(text).not.toContain(id);
    for (const hash of [
      '449951b9f69389a047cc16587f56c86f14d45b35eeb887e3be881912949e4aa2', '343c3c7312b4fbb886969b6d034714f156d2a070d230e752d47170e22b23e694',
      'bb2edae93f9720325f26f5a354b6d456ee58d7e7fce1110b48a1ba85ca2e13f5',
    ]) expect(text).not.toContain(hash);
    expect(text).toBe(text.normalize('NFC'));
  });

  it('references the heading conformance vectors by exact bytes instead of repeating them', () => {
    const bytes = readFileSync(new URL(`../${C.headingVectors.path}`, import.meta.url));
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(C.headingVectors.sha256);
    const vectors = JSON.parse(bytes.toString('utf8')) as { vectorsVersion: number; cases: unknown[] };
    expect(vectors.vectorsVersion).toBe(C.headingVectors.vectorsVersion);
    expect(vectors.cases).toHaveLength(C.headingVectors.cases);
  });

  it('covers every contract area with accepted and rejected scenarios', () => {
    const areas = new Map<string, { accepted: number; rejected: number }>();
    for (const s of C.scenarios) {
      const entry = areas.get(s.area) ?? { accepted: 0, rejected: 0 };
      if (s.expect.decision === 'publishable') entry.accepted += 1; else entry.rejected += 1;
      areas.set(s.area, entry);
    }
    expect([...areas.keys()].sort()).toEqual(['ai-review', 'binding', 'consumer-reports', 'gate-revisions', 'history', 'human-review', 'safety-traceability']);
    for (const [area, { rejected }] of areas) expect(rejected, area).toBeGreaterThan(0);
    for (const area of ['ai-review', 'gate-revisions', 'history', 'safety-traceability']) expect(areas.get(area)!.accepted, area).toBeGreaterThan(0);
  });
});

describe('publication conformance: producer repository validation with Git history', () => {
  const expectationFor = (s: Scenario): Expectation => s.contexts?.[CONTEXT] ?? s.expect;

  it.each(C.scenarios.map((s) => [s.id, s] as const))('%s', (_id, s) => {
    const expected = expectationFor(s);
    const root = materialize(s);
    for (const strict of [false, true]) {
      const { errors, warnings, publishable } = run(root, strict);
      const mode = strict ? 'strict' : 'development';
      if (expected.decision === 'publishable') {
        expect(errors, `${mode}:\n${describeIssues(errors)}`).toEqual([]);
        expect([...categories(warnings)].filter((category) => !category.startsWith('unmapped:')), mode).toEqual([]);
        expect(publishable, mode).toBe(1);
        continue;
      }
      expect(publishable, mode).toBe(0);
      for (const category of expected.categories) {
        // A fallback category (a stale publication) is a warning in development and an error in strict mode;
        // every other category is an error in both modes.
        const reported = C.categories[category]!.fallback === true && !strict ? warnings : errors;
        expect([...categories(reported)], `${mode}: expected ${category}\n${describeIssues([...errors, ...warnings])}`).toContain(category);
      }
    }
  });
});

describe('publication conformance materialization rejects malformed fixture input (audit L04-D9C-C, finding F-06)', () => {
  const COMMIT = 'a'.repeat(40);
  const base = (id: string): Scenario => structuredClone(C.scenarios.find((s) => s.id === id)!);
  const withOps = (ops: Operation[], fixture = 'gr2'): Scenario => ({
    id: 'synthetic-malformed', area: 'binding', rule: 'test', fixture, description: 'test', ops, expect: { decision: 'not-publishable', categories: ['publication-gate-failed'] },
  });
  const materialized = (c: Conformance, s: Scenario) => prepareScenario(c, s).finish(COMMIT).files;

  it('rejects an unknown operation stage instead of silently skipping the operation', () => {
    for (const stage of ['before-binding', 'after-bindng', 'After-Binding', '']) {
      const op = { op: 'set', target: 'evidence', pointer: '/limitations/statement', value: 'x', stage } as unknown as Operation;
      expect(() => prepareScenario(C, withOps([op])), stage).toThrow(`unknown stage ${JSON.stringify(stage)}`);
    }
  });

  it('rejects a stage on a fixture\'s own operations, which always run before binding', () => {
    const c: Conformance = structuredClone(C);
    c.fixtures['gr2-history']!.ops![0]!.stage = 'after-binding';
    expect(() => prepareScenario(c, base('history-valid'))).toThrow('fixture operations run before binding and have no stage');
  });

  it('rejects a template token that is unknown, embedded in a longer string or written into Markdown', () => {
    const cases: [string, Operation][] = [
      ['unknown token', { op: 'set', target: 'evidence', pointer: '/limitations/statement', value: '{{evidenceHash}}' }],
      ['embedded token', { op: 'set', target: 'overlay', pointer: '/publication/translationHash', value: 'prefix {{translationHash}}' }],
      ['token in a report', { op: 'set', target: 'report:consumer-rendered-anchors', pointer: '/consumer/commit', value: '{{consumerCommit}}' }],
      ['token in Markdown', { op: 'replace', target: 'translation', from: 'Volte aos [objetivos]', to: 'Volte aos {{sourceHash}} [objetivos]' }],
      ['token after binding', { op: 'set', target: 'evidence', pointer: '/limitations/statement', value: '{{sourceHash}}', stage: 'after-binding' }],
    ];
    for (const [label, op] of cases) expect(() => materialized(C, withOps([op])), label).toThrow(/unresolved token \{\{/);
  });

  it('rejects a token left in a fixture document', () => {
    const c: Conformance = structuredClone(C);
    c.documents['gr2-baseline'].decision.rationale = '{{rationale}}';
    expect(() => materialized(c, base('gr2-valid-strong-independence'))).toThrow('unresolved token {{rationale}} in baseline');
  });

  it('resolves only whole-string tokens and preserves the intentionally invalid values of negative scenarios', () => {
    // A value written as a wrong hash is kept, never "corrected" by token resolution or binding.
    const mismatch = materialized(C, base('evidence-source-hash-mismatch'));
    expect(JSON.parse(mismatch.get(C.module.paths.evidence)!).sourceHash).toBe(`sha256:${'1'.repeat(64)}`);
    // An unbound reference keeps its written hash.
    const unbound = materialized(C, base('evidence-hash-mismatch'));
    expect(JSON.parse(unbound.get(C.module.paths.overlay)!).publication.evidence.hash).toBe(`sha256:${'1'.repeat(64)}`);
    // An after-binding change is written without rebinding: the record still names the earlier bytes.
    const changed = materialized(C, base('evidence-changed-after-approval'));
    const evidence = changed.get(C.module.paths.evidence)!;
    expect(JSON.parse(evidence).limitations.statement).toBe('Synthetic: edited after approval.');
    expect(JSON.parse(changed.get(C.module.paths.overlay)!).publication.evidence.hash).not.toBe(bytesHash(evidence));
    // Gate revision 3, unknown to every validator, is materialized as written.
    expect(JSON.parse(materialized(C, base('gate-revision-unsupported')).get(C.module.paths.overlay)!).publication.gateRevision).toBe(3);
  });

  it('materializes every canonical scenario without a fixture error and without a remaining token', () => {
    for (const s of C.scenarios) {
      const files = materialized(C, s);
      for (const [path, text] of files) expect(text, `${s.id} ${path}`).not.toMatch(/\{\{[^}]*\}\}/);
    }
  });
});
