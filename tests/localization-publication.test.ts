import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  competencySourceHash, moduleSourceHash, moduleTranslationHash, publicationEvidenceHash, trackSourceHash,
} from '../scripts/localization-hash.js';
import { loadCurriculum } from '../scripts/load-curriculum.js';
import {
  exactTranslatedText, loadLocalizationOverlays, loadPublicationEvidence, loadTranslatedMarkdown, validateLocalization,
  validateLocalizationOverlays, type CanonicalModule, type LocalizationCatalog, type OverlayFile,
  PUBLICATION_ELIGIBLE_GATE_REVISIONS, SUPPORTED_GATE_REVISIONS, type PublicationBasis, type PublicationEvidenceFile,
} from '../scripts/validate-localization.js';
import { competency, json, workspace } from './support/workspace.js';

// Contract version 2 publication records. Everything here is synthetic: no real translation,
// real module hash, real reviewer or real approval is used as an approved fixture.
/* eslint-disable @typescript-eslint/no-explicit-any */
type Fixture = Record<string, any>;

const ENGLISH = [
  '# Synthetic module', '', '## Learning Objectives', '',
  '- Read the [reference](https://example.com/docs) and run the example.', '',
  '## Steps', '', 'STOP if the synthetic directory is not empty.', '',
  '```sh', '# keep this comment', 'echo "hello"', '```', '',
  '## Completion Criteria', '', 'Return to the [objectives](#learning-objectives).', '',
].join('\n');
const TRANSLATED = [
  '# Módulo sintético', '', '## Objetivos de Aprendizagem', '',
  '- Leia a [referência](https://example.com/docs) e execute o exemplo.', '',
  '## Passos', '', 'PARE se o diretório sintético não estiver vazio.', '',
  '```sh', '# keep this comment', 'echo "hello"', '```', '',
  '## Critérios de Conclusão', '', 'Volte aos [objetivos](#objetivos-de-aprendizagem).', '',
].join('\n');
const STOP_LINE = 9;

const CANONICAL: CanonicalModule = {
  id: 'a', path: 'docs/modules/a.md', markdown: ENGLISH,
  objectivesAnchor: 'learning-objectives', completionCriteriaAnchor: 'completion-criteria',
};
const CATALOG: LocalizationCatalog = {
  competencies: [{ id: 'a', title: 'Synthetic capability', summary: 'Synthetic test record.' }],
  tracks: [{ id: 'foundations', title: 'Synthetic track' }],
  modules: [CANONICAL],
};
const SOURCE = moduleSourceHash(ENGLISH);
const TRANSLATION = moduleTranslationHash(TRANSLATED);
const OTHER = `sha256:${'1'.repeat(64)}`;
const EVIDENCE_PATH = 'curriculum/locales/pt-BR/publication/a.json';
const MAINTAINER = 'synthetic-maintainer';
const APPROVED_AT = '2026-01-13';

function evidenceFor(basis: PublicationBasis): Fixture {
  const structuralValidation = {
    result: 'pass', performedAt: '2026-01-10',
    command: 'npm run validate:curriculum -- --strict-translations', errorCount: 0,
  };
  const gates = basis === 'technical-gates'
    ? {
        structuralValidation,
        mechanicalParity: { result: 'pass', performedAt: '2026-01-10', checks: ['inline-code', 'numbers', 'links'] },
        safetyDirectiveCoverage: {
          result: 'pass', performedAt: '2026-01-10',
          directives: [{ id: 'SD-1', category: 'stop-condition', sourceLine: STOP_LINE, translationLine: STOP_LINE }],
        },
        fidelityAssessment: { result: 'pass', performedAt: '2026-01-11', assessor: 'synthetic-model-b', independence: 'different-model' },
        securityAssessment: { result: 'pass', performedAt: '2026-01-11', assessor: 'synthetic-model-c' },
        safetySpotCheck: {
          result: 'pass', performedAt: '2026-01-12', performedBy: MAINTAINER, directiveIds: ['SD-1'], isTranslationReview: false,
        },
      }
    : {
        structuralValidation,
        humanTranslationReview: { result: 'pass', performedAt: '2026-01-02', reviewedBy: 'synthetic-reviewer' },
      };
  return {
    evidenceVersion: 1, kind: 'module-publication-evidence', locale: 'pt-BR', id: 'a', basis, gateRevision: 1,
    sourceHash: SOURCE, translationHash: TRANSLATION, gates,
    limitations: {
      semanticCorrectnessProven: false, humanTranslationReview: basis === 'human-review', translatedTextExecuted: false,
      statement: 'Synthetic statement: semantic correctness is not proven and the translated text was not executed.',
    },
    findings: [{
      id: 'F-1', gate: basis === 'technical-gates' ? 'fidelityAssessment' : 'humanTranslationReview', target: 'translation',
      impact: 'editorial', disposition: 'accepted', rationale: 'Synthetic wording preference.',
      decidedBy: MAINTAINER, decidedAt: '2026-01-12',
    }],
  };
}

function overlayFor(basis: PublicationBasis | undefined, status: 'draft' | 'reviewed' = basis === 'human-review' ? 'reviewed' : 'draft'): Fixture {
  return {
    localizationVersion: 2, kind: 'module', locale: 'pt-BR', id: 'a', status,
    provenance: {
      sourceHash: SOURCE, method: 'machine-assisted', translatedBy: 'synthetic-translator',
      ...(status === 'reviewed' ? { reviewedBy: 'synthetic-reviewer', reviewedAt: '2026-01-02' } : {}),
    },
    ...(basis === undefined ? {} : {
      publication: {
        basis, sourceHash: SOURCE, translationHash: TRANSLATION, gateRevision: 1,
        evidence: { path: EVIDENCE_PATH, hash: 'sha256:pending' }, approvedBy: MAINTAINER, approvedAt: APPROVED_AT,
      },
    }),
  };
}

interface Scenario {
  overlay: Fixture;
  evidence: Fixture;
  english: string;
  translation: string;
  /** Raw evidence text; defaults to the serialized `evidence`. `null` means undecodable bytes. */
  evidenceText?: string | null;
  includeEvidence: boolean;
  /** Bind `publication.evidence.hash` to the evidence as written (the recorded decision). */
  bindEvidence: boolean;
}

function scenario(basis: PublicationBasis = 'technical-gates'): Scenario {
  return {
    overlay: overlayFor(basis), evidence: evidenceFor(basis), english: ENGLISH, translation: TRANSLATED,
    includeEvidence: true, bindEvidence: true,
  };
}

const overlayFile = (data: unknown, id = 'a', directoryKind: OverlayFile['directoryKind'] = 'module'): OverlayFile => ({
  file: `curriculum/locales/pt-BR/${directoryKind === 'competency' ? 'competencies' : `${directoryKind}s`}/${id}.json`,
  directoryLocale: 'pt-BR', directoryKind, fileId: id, data,
});

function evaluate(s: Scenario, strict = true) {
  const text = s.evidenceText !== undefined ? s.evidenceText : json(s.evidence);
  if (s.bindEvidence && typeof text === 'string' && s.overlay.publication?.evidence !== undefined) {
    s.overlay.publication.evidence.hash = publicationEvidenceHash(text);
  }
  const evidence: PublicationEvidenceFile[] = s.includeEvidence ? [{ file: EVIDENCE_PATH, locale: 'pt-BR', id: 'a', text }] : [];
  return validateLocalizationOverlays(
    [overlayFile(s.overlay)], { ...CATALOG, modules: [{ ...CANONICAL, markdown: s.english }] },
    { strictTranslations: strict }, [translatedFile(s.translation)],
    evidence,
  );
}

/** A translated module as the loader returns it: version 1 text without a leading byte-order mark, plus the flag. */
function translatedFile(text: string) {
  const byteOrderMark = text.startsWith('\uFEFF');
  return {
    file: 'docs/locales/pt-BR/modules/a.md', locale: 'pt-BR', id: 'a',
    content: byteOrderMark ? text.slice(1) : text, ...(byteOrderMark ? { byteOrderMark } : {}),
  };
}

const codes = (issues: { code: string }[]) => issues.map(({ code }) => code);

/**
 * ADR 0001, Amendment 5 (finding F-02): a gate revision 1 `technical-gates` record stays readable and is
 * checked under gate revision 1, but it is never eligible. These are the only errors a record that is
 * otherwise complete reports for each gate revision 1 basis, and its eligibility.
 */
const gr1Errors = (basis: PublicationBasis): string[] => (basis === 'technical-gates' ? ['UNSUPPORTED_GATE_REVISION'] : []);
const gr1Eligibility = (basis: PublicationBasis) => (basis === 'technical-gates'
  ? { publishable: false, reason: 'publication-invalid' }
  : { publishable: true, reason: 'published-human-review', basis });

/** Assert that the scenario is rejected with `code`, in both modes, and is not publishable. */
function expectRejected(s: Scenario, code: string, { warningInDevelopment = false } = {}) {
  const strict = evaluate(structuredClone(s), true);
  expect(codes(strict.errors), JSON.stringify(strict.errors)).toContain(code);
  expect(strict.summary.locales[0]!.modules.publishable).toBe(0);
  expect(strict.eligibility.every(({ publishable }) => !publishable)).toBe(true);
  const development = evaluate(structuredClone(s), false);
  expect(codes(warningInDevelopment ? development.warnings : development.errors)).toContain(code);
  expect(development.summary.locales[0]!.modules.publishable).toBe(0);
  return strict;
}

describe('translation and evidence hashes', () => {
  it('use the module source hash algorithm: SHA-256 over NFC UTF-8 text, nothing else normalized', () => {
    expect(moduleTranslationHash('a'))
      .toBe('sha256:ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb');
    expect(moduleTranslationHash(TRANSLATED)).toBe(moduleSourceHash(TRANSLATED));
    expect(publicationEvidenceHash('{}\n')).toBe(moduleSourceHash('{}\n'));
    expect(moduleTranslationHash('Cafe\u0301')).toBe(moduleTranslationHash('Caf\u00e9'));
    expect(moduleTranslationHash('a\n')).not.toBe(moduleTranslationHash('a\r\n'));
    expect(moduleTranslationHash('a')).not.toBe(moduleTranslationHash('a '));
    expect(moduleTranslationHash('a')).not.toBe(moduleTranslationHash('﻿a'));
  });

  it('loads translated Markdown with the version 1 reading and records a byte-order mark for v2 hashing', () => {
    const root = workspace({
      'docs/locales/pt-BR/modules/a.md': '\uFEFF# A\n',
      'docs/locales/pt-BR/modules/b.md': '# B\n',
      'curriculum/locales/pt-BR/publication/a.json': '\uFEFF{}\n',
    });
    const [withMark, withoutMark] = loadTranslatedMarkdown(root).files;
    expect(withMark).toEqual({ file: 'docs/locales/pt-BR/modules/a.md', locale: 'pt-BR', id: 'a', content: '# A\n', byteOrderMark: true });
    expect(withoutMark).toEqual({ file: 'docs/locales/pt-BR/modules/b.md', locale: 'pt-BR', id: 'b', content: '# B\n' });
    expect(exactTranslatedText(withMark!)).toBe('\uFEFF# A\n');
    expect(exactTranslatedText(withoutMark!)).toBe('# B\n');
    // Evidence is new in version 2 and is read exactly; a leading mark makes it invalid JSON.
    expect(loadPublicationEvidence(root).files[0]!.text).toBe('\uFEFF{}\n');
  });
});

describe('publication eligibility: accepted scenarios', () => {
  it('1. keeps a valid v1 reviewed, current module publishable with no publication record', () => {
    const v1 = { ...overlayFor(undefined, 'reviewed'), localizationVersion: 1 };
    const result = validateLocalizationOverlays([overlayFile(v1)], CATALOG, { strictTranslations: true },
      [{ file: 'docs/locales/pt-BR/modules/a.md', locale: 'pt-BR', id: 'a', content: TRANSLATED }]);
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
    expect(result.eligibility).toEqual([{
      file: 'curriculum/locales/pt-BR/modules/a.json', kind: 'module', locale: 'pt-BR', id: 'a',
      localizationVersion: 1, publishable: true, reason: 'reviewed-current',
    }]);
  });

  it('2. keeps a valid v1 draft unpublished, reported as DRAFT_NOT_PUBLISHABLE in strict mode', () => {
    const v1 = { ...overlayFor(undefined), localizationVersion: 1 };
    const result = validateLocalizationOverlays([overlayFile(v1)], CATALOG, { strictTranslations: true },
      [{ file: 'docs/locales/pt-BR/modules/a.md', locale: 'pt-BR', id: 'a', content: TRANSLATED }]);
    expect(result.errors).toEqual([]);
    expect(codes(result.warnings)).toEqual(['DRAFT_NOT_PUBLISHABLE']);
    expect(result.eligibility[0]).toMatchObject({ publishable: false, reason: 'draft' });
  });

  it('3. keeps a valid v2 draft without a publication record unpublished', () => {
    const s = scenario();
    s.overlay = overlayFor(undefined);
    s.includeEvidence = false;
    const result = evaluate(s);
    expect(result.errors).toEqual([]);
    expect(codes(result.warnings)).toEqual(['DRAFT_NOT_PUBLISHABLE']);
    expect(result.eligibility[0]).toMatchObject({ localizationVersion: 2, publishable: false, reason: 'draft' });
    expect(result.summary.locales[0]!.modules).toEqual({ total: 1, publishable: 0, draft: 1, outdated: 0, missing: 0 });
  });

  it('8. does not publish a v2 reviewed module without a publication record', () => {
    const s = scenario();
    s.overlay = overlayFor(undefined, 'reviewed');
    s.includeEvidence = false;
    const result = evaluate(s);
    expect(result.errors).toEqual([]);
    expect(codes(result.warnings)).toEqual(['PUBLICATION_RECORD_ABSENT']);
    expect(result.eligibility[0]).toMatchObject({ publishable: false, reason: 'no-publication-record' });
  });

  it('4. keeps a complete gate revision 1 technical-gates record readable and draft, but never publishable (ADR 0001, Amendment 5)', () => {
    // Before Amendment 5 this record was publishable. Gate revision 2 is now mandatory for technical-gates;
    // the publishable technical-gates case is covered by tests/localization-publication-v2.test.ts.
    for (const strict of [true, false]) {
      const result = evaluate(scenario(), strict);
      expect(codes(result.errors)).toEqual(['UNSUPPORTED_GATE_REVISION']);
      expect(result.errors[0]!.message).toContain('is no longer eligible for basis "technical-gates"');
      expect(result.errors[0]!.message).toContain('requires gate revision 2');
      expect(result.warnings).toEqual([]);
      expect(result.eligibility).toEqual([{
        file: 'curriculum/locales/pt-BR/modules/a.json', kind: 'module', locale: 'pt-BR', id: 'a',
        localizationVersion: 2, publishable: false, reason: 'publication-invalid',
      }]);
      // Review status is unchanged: the module is counted as draft and not as publishable.
      expect(result.summary.locales[0]!.modules).toEqual({ total: 1, publishable: 0, draft: 1, outdated: 0, missing: 0 });
    }
  });

  it('5. publishes a complete human-review record for a genuinely reviewed translation', () => {
    const result = evaluate(scenario('human-review'));
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
    expect(result.eligibility[0]).toMatchObject({ publishable: true, reason: 'published-human-review', basis: 'human-review' });
    expect(result.summary.locales[0]!.modules).toMatchObject({ publishable: 1, draft: 0 });
  });

  it('accepts a blocking finding that was fixed and an editorial finding that was accepted', () => {
    for (const basis of ['technical-gates', 'human-review'] as const) {
      const s = scenario(basis);
      s.evidence.findings.push({
        id: 'F-2', gate: basis === 'technical-gates' ? 'securityAssessment' : 'humanTranslationReview', target: 'translation',
        impact: 'stop-condition', disposition: 'fixed',
        rationale: 'Synthetic fix recorded before the decision.', decidedBy: MAINTAINER, decidedAt: '2026-01-12',
      });
      const result = evaluate(s);
      // The findings raise nothing; a technical-gates record is still ineligible at gate revision 1.
      expect(codes(result.errors)).toEqual(gr1Errors(basis));
      expect(result.eligibility[0]).toMatchObject(gr1Eligibility(basis));
    }
  });
});

describe('publication eligibility: invalidation by content changes', () => {
  it('6. voids the approval when the English source changes (warning in development, error in strict)', () => {
    const s = scenario();
    s.english = ENGLISH.replace('run the example', 'run the synthetic example');
    const result = expectRejected(s, 'PUBLICATION_SOURCE_STALE', { warningInDevelopment: true });
    expect(codes(result.warnings)).toContain('STALE_TRANSLATION');
    expect(result.eligibility[0]).toMatchObject({ publishable: false, reason: 'publication-stale' });
  });

  it('7. voids the approval when the translated Markdown changes, even by one character', () => {
    const s = scenario();
    s.translation = TRANSLATED.replace('Leia a', 'Consulte a');
    const result = expectRejected(s, 'PUBLICATION_TRANSLATION_STALE', { warningInDevelopment: true });
    expect(result.eligibility[0]).toMatchObject({ publishable: false, reason: 'publication-stale' });
    const whitespace = scenario();
    whitespace.translation = `${TRANSLATED} `;
    expectRejected(whitespace, 'PUBLICATION_TRANSLATION_STALE', { warningInDevelopment: true });
  });

  it('rejects updating the record hashes alone after an edit: the evidence no longer covers them', () => {
    const edited = TRANSLATED.replace('Leia a', 'Consulte a');
    const s = scenario();
    s.translation = edited;
    s.overlay.publication.translationHash = moduleTranslationHash(edited);
    expectRejected(s, 'PUBLICATION_EVIDENCE_BINDING_MISMATCH');

    // Rewriting the evidence hashes too changes the evidence after the decision.
    const rewritten = scenario();
    rewritten.translation = edited;
    rewritten.overlay.publication.translationHash = moduleTranslationHash(edited);
    rewritten.overlay.publication.evidence.hash = publicationEvidenceHash(json(rewritten.evidence));
    rewritten.evidence.translationHash = moduleTranslationHash(edited);
    rewritten.bindEvidence = false;
    expectRejected(rewritten, 'PUBLICATION_EVIDENCE_HASH_MISMATCH');
  });

  it('rejects a record whose source hash differs from provenance.sourceHash', () => {
    const s = scenario();
    s.overlay.publication.sourceHash = OTHER;
    s.evidence.sourceHash = OTHER;
    expectRejected(s, 'INVALID_PUBLICATION_RECORD');
  });
});

describe('stale publication records are never eligible', () => {
  const edits: [string, (s: Scenario) => void][] = [
    ['source', (s) => { s.english = `${ENGLISH}Synthetic addition.\n`; }],
    ['translation', (s) => { s.translation = `${TRANSLATED}Adição sintética.\n`; }],
    ['source and translation', (s) => {
      s.english = `${ENGLISH}Synthetic addition.\n`;
      s.translation = `${TRANSLATED}Adição sintética.\n`;
    }],
  ];
  for (const [label, edit] of edits) {
    it(`a stale ${label} hash is a development warning and a strict error, and is never publishable`, () => {
      for (const basis of ['technical-gates', 'human-review'] as const) {
        const s = scenario(basis);
        edit(s);
        const development = evaluate(structuredClone(s), false);
        expect(codes(development.errors)).toEqual(gr1Errors(basis));
        expect(codes(development.warnings).some((code) => code.startsWith('PUBLICATION_') && code.endsWith('_STALE'))).toBe(true);
        expect(development.eligibility).toHaveLength(1);
        expect(development.eligibility[0]).toMatchObject({ publishable: false, reason: 'publication-stale' });
        expect(development.eligibility[0]).not.toHaveProperty('basis');
        expect(development.summary.locales[0]!.modules.publishable).toBe(0);

        const strict = evaluate(structuredClone(s), true);
        expect(codes(strict.errors).some((code) => code.startsWith('PUBLICATION_') && code.endsWith('_STALE'))).toBe(true);
        expect(strict.eligibility[0]).toMatchObject({ publishable: false, reason: 'publication-stale' });
        expect(strict.summary.locales[0]!.modules.publishable).toBe(0);
      }
    });
  }

  it('a stale evidence hash is an error in both modes and is never publishable', () => {
    for (const strict of [true, false]) {
      const s = scenario();
      s.overlay.publication.evidence.hash = publicationEvidenceHash(json(s.evidence));
      s.evidence.gates.mechanicalParity.checks.push('tables');
      s.bindEvidence = false;
      const result = evaluate(s, strict);
      expect(codes(result.errors)).toContain('PUBLICATION_EVIDENCE_HASH_MISMATCH');
      expect(result.eligibility[0]).toMatchObject({ publishable: false, reason: 'publication-invalid' });
      expect(result.summary.locales[0]!.modules.publishable).toBe(0);
    }
  });

  it('a stale hash keeps the module unpublished even when the record is otherwise invalid too', () => {
    for (const strict of [true, false]) {
      const s = scenario();
      s.english = `${ENGLISH}Synthetic addition.\n`;
      s.evidence.findings[0].disposition = 'open';
      delete s.evidence.findings[0].rationale;
      delete s.evidence.findings[0].decidedBy;
      delete s.evidence.findings[0].decidedAt;
      const result = evaluate(s, strict);
      expect(codes(result.errors)).toContain('UNRESOLVED_PUBLICATION_FINDING');
      expect(result.eligibility[0]).toMatchObject({ publishable: false });
      expect(result.summary.locales[0]!.modules.publishable).toBe(0);
    }
  });

  it('treats adding or removing a byte-order mark in the translation as a change after approval', () => {
    const added = scenario();
    added.translation = `\uFEFF${TRANSLATED}`;
    expectRejected(added, 'PUBLICATION_TRANSLATION_STALE', { warningInDevelopment: true });

    // Approved over the exact text with the mark: accepted while unchanged, stale once the mark is removed.
    // (Gate revision 1 human-review: gate revision 1 technical-gates is never accepted, ADR 0001, Amendment 5.)
    const marked = scenario('human-review');
    marked.translation = `\uFEFF${TRANSLATED}`;
    marked.overlay.publication.translationHash = moduleTranslationHash(`\uFEFF${TRANSLATED}`);
    marked.evidence.translationHash = moduleTranslationHash(`\uFEFF${TRANSLATED}`);
    expect(evaluate(structuredClone(marked)).errors).toEqual([]);
    expect(evaluate(structuredClone(marked)).eligibility[0]).toMatchObject({ publishable: true });
    marked.translation = TRANSLATED;
    expectRejected(marked, 'PUBLICATION_TRANSLATION_STALE', { warningInDevelopment: true });
  });
});

describe('publication eligibility: invalid records', () => {
  it('9. rejects a missing or non-handle approval identity', () => {
    const missing = scenario();
    delete missing.overlay.publication.approvedBy;
    const result = expectRejected(missing, 'INVALID_PUBLICATION_RECORD');
    expect(result.errors[0]!.message).toContain('/publication/approvedBy');
    for (const approvedBy of ['', '@synthetic-maintainer', 'synthetic@example.com', 'Synthetic Maintainer']) {
      const s = scenario();
      s.overlay.publication.approvedBy = approvedBy;
      expectRejected(s, 'INVALID_PUBLICATION_RECORD');
    }
  });

  it('10. rejects a missing, malformed, impossible or premature approval date', () => {
    const missing = scenario();
    delete missing.overlay.publication.approvedAt;
    expectRejected(missing, 'INVALID_PUBLICATION_RECORD');
    for (const approvedAt of ['2026-1-13', '2026-02-30', '2026-01-11']) {
      const s = scenario();
      s.overlay.publication.approvedAt = approvedAt;
      expectRejected(s, 'INVALID_PUBLICATION_RECORD');
    }
  });

  it('14. rejects an unsupported gate revision and gate revision 2 with version 1 evidence', () => {
    const s = scenario();
    s.overlay.publication.gateRevision = 3;
    s.evidence.gateRevision = 3;
    const result = expectRejected(s, 'UNSUPPORTED_GATE_REVISION');
    expect(result.errors.find(({ code }) => code === 'UNSUPPORTED_GATE_REVISION')!.message).toContain('Supported gate revisions: 1, 2.');
    // Gate revision 2 is supported, but never with version 1 evidence: nothing is migrated or inferred.
    const mismatched = scenario();
    mismatched.overlay.publication.gateRevision = 2;
    mismatched.evidence.gateRevision = 2;
    expectRejected(mismatched, 'PUBLICATION_EVIDENCE_BINDING_MISMATCH');
    const zero = scenario();
    zero.overlay.publication.gateRevision = 0;
    expectRejected(zero, 'INVALID_PUBLICATION_RECORD');
  });

  it('15. rejects an invalid or unsupported publication basis', () => {
    for (const basis of ['ai-approved', 'reviewed', '', null]) {
      const s = scenario();
      s.overlay.publication.basis = basis;
      expectRejected(s, 'INVALID_PUBLICATION_RECORD');
    }
  });

  it('16. rejects unsupported localization versions and version 2 for competencies and tracks', () => {
    for (const localizationVersion of [3, 0, '2', 2.5]) {
      const s = scenario();
      s.overlay.localizationVersion = localizationVersion;
      expectRejected(s, 'UNSUPPORTED_LOCALIZATION_VERSION');
    }
    const competencyV2 = {
      localizationVersion: 2, kind: 'competency', locale: 'pt-BR', id: 'a', title: 'Capacidade', summary: 'Resumo.',
      status: 'draft', provenance: { sourceHash: competencySourceHash('Synthetic capability', 'Synthetic test record.'), method: 'human', translatedBy: 'synthetic-translator' },
    };
    const result = validateLocalizationOverlays([overlayFile(competencyV2, 'a', 'competency')], CATALOG);
    expect(codes(result.errors)).toEqual(['UNSUPPORTED_LOCALIZATION_VERSION']);
    expect(result.eligibility).toEqual([]);
  });

  it('20. fails closed for malformed records instead of reading them as version 1 overlays', () => {
    // A publication record under version 1 (or with no version) is never ignored.
    for (const localizationVersion of [1, undefined]) {
      const s = scenario();
      s.overlay.localizationVersion = localizationVersion;
      const result = expectRejected(s, 'SCHEMA_VIOLATION');
      expect(result.eligibility).toEqual([]);
    }
    const malformed: ((publication: Fixture) => unknown)[] = [
      () => null, () => 'approved', () => ({}), (p) => ({ ...p, extra: true }),
      (p) => ({ ...p, evidence: EVIDENCE_PATH }), (p) => ({ ...p, evidence: { path: EVIDENCE_PATH } }),
      (p) => ({ ...p, translationHash: 'sha256:ABC' }), (p) => ({ ...p, sourceHash: undefined }),
      (p) => ({ ...p, evidence: { ...p.evidence, path: '../../etc/a.json' } }),
    ];
    for (const change of malformed) {
      const s = scenario();
      s.overlay.publication = change(s.overlay.publication);
      s.bindEvidence = false;
      const result = expectRejected(s, 'INVALID_PUBLICATION_RECORD');
      expect(result.eligibility).toEqual([]);
    }
  });

  it('rejects an evidence path that is not the predictable location for the module', () => {
    const s = scenario();
    s.overlay.publication.evidence.path = 'curriculum/locales/pt-BR/publication/b.json';
    const result = expectRejected(s, 'INVALID_PUBLICATION_RECORD');
    expect(result.errors.find(({ code }) => code === 'INVALID_PUBLICATION_RECORD')!.message).toContain(EVIDENCE_PATH);
  });
});

describe('publication eligibility: evidence and gates', () => {
  it('11. rejects a publication whose evidence file is missing', () => {
    const s = scenario();
    s.includeEvidence = false;
    const result = expectRejected(s, 'PUBLICATION_EVIDENCE_MISSING');
    expect(result.eligibility[0]).toMatchObject({ publishable: false, reason: 'publication-invalid' });
  });

  it('rejects evidence that is not UTF-8, not NFC, not JSON, or not schema-valid', () => {
    const texts: (string | null)[] = [null, json({ statement: 'Cafe\u0301' }), '{ not json', json({}), '[]'];
    for (const text of texts) {
      const s = scenario();
      s.evidenceText = text;
      // Undecodable bytes cannot be hashed by a test; the record keeps a well-formed hash.
      if (text === null) s.overlay.publication.evidence.hash = OTHER;
      expectRejected(s, 'PUBLICATION_EVIDENCE_INVALID');
    }
    const missingLimitations = scenario();
    delete missingLimitations.evidence.limitations;
    expectRejected(missingLimitations, 'PUBLICATION_EVIDENCE_INVALID');
    const unknownField = scenario();
    unknownField.evidence.approved = true;
    expectRejected(unknownField, 'PUBLICATION_EVIDENCE_INVALID');
  });

  it('rejects evidence edited after the decision, even when its content is still valid', () => {
    const s = scenario();
    s.overlay.publication.evidence.hash = publicationEvidenceHash(json(s.evidence));
    s.evidence.limitations.statement = 'Synthetic statement edited after approval.';
    s.bindEvidence = false;
    expectRejected(s, 'PUBLICATION_EVIDENCE_HASH_MISMATCH');
  });

  it('12. rejects evidence that covers different hashes, another module, basis or gate revision', () => {
    const changes: [string, unknown][] = [
      ['sourceHash', OTHER], ['translationHash', OTHER], ['id', 'b'], ['basis', 'human-review'], ['gateRevision', 2],
    ];
    for (const [field, value] of changes) {
      const s = scenario();
      s.evidence[field] = value;
      expectRejected(s, 'PUBLICATION_EVIDENCE_BINDING_MISMATCH');
    }
  });

  it('13. rejects open blocking findings, accepted blocking findings and open editorial findings', () => {
    const open = scenario();
    open.evidence.findings.push({ id: 'F-2', gate: 'securityAssessment', target: 'translation', impact: 'stop-condition', disposition: 'open' });
    const result = expectRejected(open, 'UNRESOLVED_PUBLICATION_FINDING');
    expect(result.errors.find(({ code }) => code === 'UNRESOLVED_PUBLICATION_FINDING')!.message).toContain('blocking finding F-2');

    const source = scenario();
    source.evidence.findings.push({ id: 'F-2', gate: 'securityAssessment', target: 'source', impact: 'secret-handling', disposition: 'open' });
    expectRejected(source, 'UNRESOLVED_PUBLICATION_FINDING');

    for (const impact of ['command-meaning', 'privilege-boundary', 'cleanup-scope', 'isolation', 'other-safety']) {
      const accepted = scenario();
      accepted.evidence.findings.push({
        id: 'F-2', gate: 'fidelityAssessment', target: 'translation', impact, disposition: 'accepted',
        rationale: 'Synthetic attempt to accept a blocking finding.', decidedBy: MAINTAINER, decidedAt: '2026-01-12',
      });
      expectRejected(accepted, 'UNRESOLVED_PUBLICATION_FINDING');
    }
    const editorial = scenario();
    editorial.evidence.findings[0] = { id: 'F-1', gate: 'fidelityAssessment', target: 'translation', impact: 'editorial', disposition: 'open' };
    expectRejected(editorial, 'UNRESOLVED_PUBLICATION_FINDING');
  });

  it('requires a maintainer disposition (rationale, identity, date) for every closed finding', () => {
    for (const field of ['rationale', 'decidedBy', 'decidedAt']) {
      const s = scenario();
      delete s.evidence.findings[0][field];
      expectRejected(s, 'PUBLICATION_EVIDENCE_INVALID');
    }
    const openWithDecision = scenario();
    openWithDecision.evidence.findings[0].disposition = 'open';
    expectRejected(openWithDecision, 'PUBLICATION_EVIDENCE_INVALID');
    const late = scenario();
    late.evidence.findings[0].decidedAt = '2026-01-14';
    expectRejected(late, 'INVALID_PUBLICATION_RECORD');
  });

  it('rejects every missing or failed technical gate', () => {
    for (const gate of ['structuralValidation', 'mechanicalParity', 'safetyDirectiveCoverage', 'fidelityAssessment', 'securityAssessment', 'safetySpotCheck']) {
      const missing = scenario();
      delete missing.evidence.gates[gate];
      if (gate === 'safetyDirectiveCoverage') delete missing.evidence.gates.safetySpotCheck;
      const result = expectRejected(missing, 'PUBLICATION_GATE_FAILED');
      expect(result.errors.map(({ message }) => message).join('\n')).toContain(`"${gate}" gate is required`);
      const failed = scenario();
      failed.evidence.gates[gate].result = 'fail';
      expectRejected(failed, 'PUBLICATION_GATE_FAILED');
    }
    const errorsReported = scenario();
    errorsReported.evidence.gates.structuralValidation.errorCount = 1;
    expectRejected(errorsReported, 'PUBLICATION_GATE_FAILED');
  });

  it('requires a human-review evidence record for the human-review basis', () => {
    const s = scenario('human-review');
    delete s.evidence.gates.humanTranslationReview;
    expectRejected(s, 'PUBLICATION_GATE_FAILED');
  });

  it('binds the safety spot-check to listed, existing directives', () => {
    const unknown = scenario();
    unknown.evidence.gates.safetySpotCheck.directiveIds = ['SD-9'];
    expectRejected(unknown, 'PUBLICATION_EVIDENCE_INVALID');
    const empty = scenario();
    empty.evidence.gates.safetySpotCheck.directiveIds = [];
    expectRejected(empty, 'PUBLICATION_EVIDENCE_INVALID');
    const duplicate = scenario();
    duplicate.evidence.gates.safetyDirectiveCoverage.directives.push({ ...duplicate.evidence.gates.safetyDirectiveCoverage.directives[0] });
    expectRejected(duplicate, 'PUBLICATION_EVIDENCE_INVALID');
    for (const [sourceLine, translationLine] of [[STOP_LINE + 1, STOP_LINE], [STOP_LINE, 999]]) {
      const blank = scenario();
      blank.evidence.gates.safetyDirectiveCoverage.directives[0] = { id: 'SD-1', category: 'stop-condition', sourceLine, translationLine };
      expectRejected(blank, 'PUBLICATION_EVIDENCE_INVALID');
    }
  });

  it('records the spot-check performer and the approver as separate identities, never inferring one from the other', () => {
    // Different people: accepted by the gate revision 1 checks, and each identity stays where it was recorded.
    // The record is still ineligible, only because gate revision 1 technical-gates is (ADR 0001, Amendment 5).
    const different = scenario();
    different.evidence.gates.safetySpotCheck.performedBy = 'synthetic-spot-checker';
    different.overlay.publication.approvedBy = 'synthetic-approver';
    for (const strict of [true, false]) {
      const result = evaluate(structuredClone(different), strict);
      expect(codes(result.errors)).toEqual(gr1Errors('technical-gates'));
      expect(result.eligibility[0]).toMatchObject(gr1Eligibility('technical-gates'));
    }
    // The same person in both roles is also accepted.
    const same = scenario();
    expect(same.evidence.gates.safetySpotCheck.performedBy).toBe(same.overlay.publication.approvedBy);
    expect(codes(evaluate(same).errors)).toEqual(gr1Errors('technical-gates'));

    // A missing or malformed performer is rejected even though approvedBy is present: it is never filled in.
    const missing = scenario();
    delete missing.evidence.gates.safetySpotCheck.performedBy;
    expect(expectRejected(missing, 'PUBLICATION_EVIDENCE_INVALID').errors.map(({ message }) => message).join('\n'))
      .toContain('performedBy');
    for (const performedBy of ['', '@synthetic-spot-checker', 'checker@example.com', 'Synthetic Checker']) {
      const malformed = scenario();
      malformed.evidence.gates.safetySpotCheck.performedBy = performedBy;
      expectRejected(malformed, 'PUBLICATION_EVIDENCE_INVALID');
    }
    // A missing approver is rejected even though the spot-check names a performer.
    const noApprover = scenario();
    delete noApprover.overlay.publication.approvedBy;
    expectRejected(noApprover, 'INVALID_PUBLICATION_RECORD');

    // The performer is bound to the decision through the evidence hash: changing it afterwards voids the approval.
    const swapped = scenario();
    swapped.overlay.publication.evidence.hash = publicationEvidenceHash(json(swapped.evidence));
    swapped.evidence.gates.safetySpotCheck.performedBy = 'synthetic-spot-checker';
    swapped.bindEvidence = false;
    expectRejected(swapped, 'PUBLICATION_EVIDENCE_HASH_MISMATCH');
  });

  it('rejects impossible evidence dates and evidence dated after the decision', () => {
    const impossible = scenario();
    impossible.evidence.gates.mechanicalParity.performedAt = '2026-04-31';
    expectRejected(impossible, 'PUBLICATION_EVIDENCE_INVALID');
    const later = scenario();
    later.evidence.gates.securityAssessment.performedAt = '2026-02-01';
    expectRejected(later, 'INVALID_PUBLICATION_RECORD');
  });
});

describe('publication never represents AI-assisted text as human-reviewed', () => {
  it('17. rejects every attempt to present a technical-gates publication as a human review', () => {
    // basis human-review on a draft translation.
    const draftAsHuman = scenario('human-review');
    draftAsHuman.overlay = overlayFor('human-review', 'draft');
    draftAsHuman.evidence.limitations.humanTranslationReview = true;
    expectRejected(draftAsHuman, 'PUBLICATION_BASIS_MISMATCH');

    // A human-review gate inside technical-gates evidence.
    const borrowed = scenario();
    borrowed.evidence.gates.humanTranslationReview = { result: 'pass', performedAt: '2026-01-12', reviewedBy: MAINTAINER };
    expectRejected(borrowed, 'PUBLICATION_BASIS_MISMATCH');

    // Limitations claiming a human translation review.
    const claimed = scenario();
    claimed.evidence.limitations.humanTranslationReview = true;
    expectRejected(claimed, 'PUBLICATION_BASIS_MISMATCH');

    // A spot-check presented as a translation review.
    const spotCheck = scenario();
    spotCheck.evidence.gates.safetySpotCheck.isTranslationReview = true;
    expectRejected(spotCheck, 'PUBLICATION_EVIDENCE_INVALID');

    // Semantic correctness can never be claimed as proven.
    const proven = scenario();
    proven.evidence.limitations.semanticCorrectnessProven = true;
    expectRejected(proven, 'PUBLICATION_EVIDENCE_INVALID');

    // Reviewer fields on a draft (the existing rule, unchanged in version 2).
    const reviewerOnDraft = scenario();
    reviewerOnDraft.overlay.provenance.reviewedBy = MAINTAINER;
    reviewerOnDraft.overlay.provenance.reviewedAt = '2026-01-12';
    expectRejected(reviewerOnDraft, 'SCHEMA_VIOLATION');
  });

  it('requires the human-review basis for a reviewed translation and the recorded reviewer in its evidence', () => {
    const reviewedAsTechnical = scenario();
    reviewedAsTechnical.overlay = overlayFor('technical-gates', 'reviewed');
    expectRejected(reviewedAsTechnical, 'PUBLICATION_BASIS_MISMATCH');

    const otherReviewer = scenario('human-review');
    otherReviewer.evidence.gates.humanTranslationReview.reviewedBy = 'someone-else';
    expectRejected(otherReviewer, 'PUBLICATION_EVIDENCE_BINDING_MISMATCH');
    const otherDate = scenario('human-review');
    otherDate.evidence.gates.humanTranslationReview.performedAt = '2026-01-03';
    expectRejected(otherDate, 'PUBLICATION_EVIDENCE_BINDING_MISMATCH');
  });

  it('keeps a gate revision 1 technical-gates record draft, reports no basis for it and never publishes it', () => {
    // A publishable technical-gates entry (gate revision 2) is checked in tests/localization-publication-v2.test.ts.
    const result = evaluate(scenario());
    expect(result.eligibility[0]).not.toHaveProperty('basis');
    expect(result.eligibility[0]!.reason).toBe('publication-invalid');
    expect(result.summary.locales[0]!.modules).toMatchObject({ draft: 1, publishable: 0 });
  });
});

describe('compatibility with competency and track overlays', () => {
  const competencyReviewed = {
    localizationVersion: 1, kind: 'competency', locale: 'pt-BR', id: 'a',
    title: 'Capacidade sintética', summary: 'Registro sintético de teste.', status: 'reviewed',
    provenance: {
      sourceHash: competencySourceHash('Synthetic capability', 'Synthetic test record.'), method: 'human',
      translatedBy: 'synthetic-translator', reviewedBy: 'synthetic-reviewer', reviewedAt: '2026-01-02',
    },
  };
  const trackDraft = {
    localizationVersion: 1, kind: 'track', locale: 'pt-BR', id: 'foundations', title: 'Trilha sintética', status: 'draft',
    provenance: { sourceHash: trackSourceHash('Synthetic track'), method: 'human', translatedBy: 'synthetic-translator' },
  };

  it('keeps the version 1 reading of a translated module with a byte-order mark unchanged', () => {
    const root = workspace({ 'docs/locales/pt-BR/modules/a.md': `\uFEFF${TRANSLATED}` });
    const loaded = loadTranslatedMarkdown(root);
    expect(loaded.errors).toEqual([]);
    expect(loaded.files[0]!.content).toBe(TRANSLATED);
    for (const status of ['reviewed', 'draft'] as const) {
      const v1 = { ...overlayFor(undefined, status), localizationVersion: 1 };
      const withMark = validateLocalizationOverlays([overlayFile(v1)], CATALOG, { strictTranslations: true }, loaded.files);
      const withoutMark = validateLocalizationOverlays([overlayFile(v1)], CATALOG, { strictTranslations: true },
        [{ file: 'docs/locales/pt-BR/modules/a.md', locale: 'pt-BR', id: 'a', content: TRANSLATED }]);
      expect(withMark).toEqual(withoutMark);
      expect(withMark.errors).toEqual([]);
      expect(withMark.eligibility[0]).toMatchObject(status === 'reviewed'
        ? { publishable: true, reason: 'reviewed-current' }
        : { publishable: false, reason: 'draft' });
    }
  });

  it('18. keeps competency and track eligibility unchanged next to a v2 module publication', () => {
    const s = scenario('human-review');
    s.overlay.publication.evidence.hash = publicationEvidenceHash(json(s.evidence));
    const result = validateLocalizationOverlays(
      [overlayFile(competencyReviewed, 'a', 'competency'), overlayFile(trackDraft, 'foundations', 'track'), overlayFile(s.overlay)],
      CATALOG, { strictTranslations: true },
      [{ file: 'docs/locales/pt-BR/modules/a.md', locale: 'pt-BR', id: 'a', content: TRANSLATED }],
      [{ file: EVIDENCE_PATH, locale: 'pt-BR', id: 'a', text: json(s.evidence) }],
    );
    expect(result.errors).toEqual([]);
    expect(codes(result.warnings)).toEqual(['DRAFT_NOT_PUBLISHABLE']);
    expect(result.eligibility.map(({ kind, reason, publishable }) => `${kind} ${reason} ${publishable}`)).toEqual([
      'competency reviewed-current true', 'track draft false', 'module published-human-review true',
    ]);
  });

  it('rejects a publication record on a competency or track overlay', () => {
    for (const [data, kind] of [[competencyReviewed, 'competency'], [trackDraft, 'track']] as const) {
      const withRecord = { ...data, publication: overlayFor('technical-gates').publication };
      const result = validateLocalizationOverlays([overlayFile(withRecord, data.id, kind)], CATALOG);
      expect(codes(result.errors)).toContain('SCHEMA_VIOLATION');
      expect(result.eligibility).toEqual([]);
    }
  });
});

describe('publication evidence loading and repository integration', () => {
  const cli = fileURLToPath(new URL('../scripts/validate-curriculum-cli.ts', import.meta.url));
  function repository(extra: Record<string, string> = {}) {
    return workspace({
      'curriculum/manifest.json': json({ schemaVersion: 1, curriculumVersion: '9.8.7' }),
      'curriculum/competencies/a.json': json(competency('a')),
      'curriculum/tracks/foundations.json': json({ id: 'foundations', title: 'Synthetic track', competencyIds: ['a'] }),
      'docs/modules/a.md': ENGLISH,
      'docs/locales/pt-BR/modules/a.md': TRANSLATED,
      ...extra,
    });
  }
  function published(change: (s: Scenario) => void = () => {}, basis: PublicationBasis = 'technical-gates'): Record<string, string> {
    const s = scenario(basis);
    change(s);
    const text = json(s.evidence);
    s.overlay.publication.evidence.hash = publicationEvidenceHash(text);
    return { 'curriculum/locales/pt-BR/modules/a.json': json(s.overlay), [EVIDENCE_PATH]: text };
  }
  const run = (root: string, ...flags: string[]) => spawnSync(process.execPath, [cli, root, ...flags], { encoding: 'utf8' });

  it('validates a synthetic human-review publication end to end in strict mode', () => {
    const output = run(repository(published(undefined, 'human-review')), '--strict-translations');
    expect(output.stderr).not.toMatch(/^- \[/m);
    expect(output.status).toBe(0);
    expect(output.stdout).toContain('modules 1 publishable, 0 draft, 0 outdated, 0 missing');
  });

  it('fails a complete gate revision 1 technical-gates publication end to end in both modes (ADR 0001, Amendment 5)', () => {
    for (const flags of [[], ['--strict-translations']]) {
      const output = run(repository(published()), ...flags);
      expect(output.status).toBe(1);
      expect(output.stderr).toContain('[UNSUPPORTED_GATE_REVISION] curriculum/locales/pt-BR/modules/a.json');
      expect(output.stderr.match(/^- \[/gm)).toHaveLength(1);
    }
  });

  it('fails the localization stage in strict mode when the English module changes after approval', () => {
    const root = repository({ ...published(undefined, 'human-review'), 'docs/modules/a.md': `${ENGLISH}\nAn added synthetic sentence.\n` });
    const strict = run(root, '--strict-translations');
    expect(strict.status).toBe(1);
    expect(strict.stderr).toContain('[PUBLICATION_SOURCE_STALE] curriculum/locales/pt-BR/modules/a.json');
    const development = run(root);
    expect(development.status).toBe(0);
    expect(development.stdout).toContain('modules 0 publishable, 0 draft, 1 outdated, 0 missing');
  });

  it('fails in both modes when evidence is missing or has an open blocking finding', () => {
    const files = published();
    delete files[EVIDENCE_PATH];
    for (const flags of [[], ['--strict-translations']]) {
      const missing = run(repository(files), ...flags);
      expect(missing.status).toBe(1);
      expect(missing.stderr).toContain('[PUBLICATION_EVIDENCE_MISSING]');
    }
    const open = run(repository(published((s) => {
      s.evidence.findings.push({ id: 'F-2', gate: 'securityAssessment', target: 'translation', impact: 'cleanup-scope', disposition: 'open' });
    })));
    expect(open.status).toBe(1);
    expect(open.stderr).toContain(`[UNRESOLVED_PUBLICATION_FINDING] ${EVIDENCE_PATH}`);
  });

  it('loads evidence only from regular <id>.json files and never as overlays', () => {
    const root = workspace({
      [EVIDENCE_PATH]: '{}', 'curriculum/locales/pt-BR/publication/notes.md': 'x',
      'curriculum/locales/pt-BR/publication/nested/b.json': '{}', 'curriculum/locales/fr-FR/publication/a.json': '{}',
    });
    expect(loadLocalizationOverlays(root).overlays).toEqual([]);
    const loaded = loadPublicationEvidence(root);
    expect(loaded.files.map(({ file }) => file)).toEqual([EVIDENCE_PATH]);
    expect(loaded.errors.map(({ code, file }) => `${code} ${file}`)).toEqual([
      'UNEXPECTED_ENTRY curriculum/locales/pt-BR/publication/nested', 'UNEXPECTED_ENTRY curriculum/locales/pt-BR/publication/notes.md',
    ]);
    expect(codes(loadLocalizationOverlays(workspace({ 'curriculum/locales/pt-BR/publication': 'x' })).errors)).toEqual(['UNEXPECTED_ENTRY']);
  });

  it('reports unreferenced evidence as a warning that grants nothing', () => {
    const s = scenario();
    s.overlay = overlayFor(undefined);
    const result = evaluate(s, false);
    expect(result.errors).toEqual([]);
    expect(codes(result.warnings)).toEqual(['ORPHANED_PUBLICATION_EVIDENCE']);
    expect(result.eligibility[0]).toMatchObject({ publishable: false, reason: 'draft' });
  });
});

describe('production Foundations module translations', () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const MODULES = [
    'git-change-management', 'local-access-and-secrets', 'network-connectivity-basics',
    'process-and-log-inspection', 'shell-script-automation', 'terminal-file-operations',
  ];

  // A draft may honestly be stale (contract: a `draft` with a stale hash is a warning in both modes), so the
  // expected reason is derived from the recorded source hash rather than accepting either value.
  it('19. keeps the six real module translations as unpublished version 1 drafts with no publication record', () => {
    expect(readdirSync(new URL('../curriculum/locales/pt-BR/modules/', import.meta.url)).sort()).toEqual(MODULES.map((id) => `${id}.json`));
    const stale = new Set<string>();
    for (const id of MODULES) {
      const overlay = JSON.parse(readFileSync(new URL(`../curriculum/locales/pt-BR/modules/${id}.json`, import.meta.url), 'utf8'));
      expect(overlay).toMatchObject({ localizationVersion: 1, kind: 'module', status: 'draft' });
      expect(overlay).not.toHaveProperty('publication');
      expect(overlay.provenance).not.toHaveProperty('reviewedBy');
      const english = readFileSync(new URL(`../docs/modules/${id}.md`, import.meta.url), 'utf8');
      if (overlay.provenance.sourceHash !== moduleSourceHash(english)) stale.add(id);
    }
    expect(existsSync(new URL('../curriculum/locales/pt-BR/publication', import.meta.url))).toBe(false);

    const loaded = loadCurriculum(root);
    if (!loaded.ok) throw new Error('the production curriculum must load');
    const catalog = loaded.catalog as unknown as LocalizationCatalog;
    const result = validateLocalization(root, catalog, { strictTranslations: true });
    expect(result.errors).toEqual([]);
    const modules = result.eligibility.filter(({ kind }) => kind === 'module');
    expect(modules.map(({ id, publishable, reason }) => `${id} ${publishable} ${reason}`))
      .toEqual(MODULES.map((id) => `${id} false ${stale.has(id) ? 'outdated' : 'draft'}`));
    expect(result.warnings.filter(({ code }) => code === 'STALE_TRANSLATION').map(({ file }) => file).sort())
      .toEqual([...stale].map((id) => `curriculum/locales/pt-BR/modules/${id}.json`).sort());
    expect(result.summary.locales[0]!.modules).toMatchObject({ publishable: 0, draft: MODULES.length, outdated: stale.size });
  });
});

describe('gate revision 1 is unaffected by gate revision 2 consumer verification reports', () => {
  it('evaluates gate revision 1 records without reports, artifacts or producer Git history', () => {
    // human-review stays publishable; technical-gates is ineligible for its revision alone (ADR 0001, Amendment 5).
    for (const basis of ['technical-gates', 'human-review'] as const) {
      const s = scenario(basis);
      const text = json(s.evidence);
      s.overlay.publication.evidence.hash = publicationEvidenceHash(text);
      // An unrelated artifact and a reader that knows no commit change nothing for revision 1.
      const result = validateLocalizationOverlays(
        [overlayFile(s.overlay)], { ...CATALOG, modules: [{ ...CANONICAL, markdown: s.english }] },
        { strictTranslations: true, readProducerFile: () => undefined }, [translatedFile(s.translation)],
        [{ file: EVIDENCE_PATH, locale: 'pt-BR', id: 'a', text }],
        [{ file: 'curriculum/locales/pt-BR/publication/artifacts/unrelated.json', bytes: new TextEncoder().encode('{}\n') }],
      );
      expect(codes(result.errors)).toEqual(gr1Errors(basis));
      expect(result.eligibility[0]).toMatchObject(gr1Eligibility(basis));
    }
  });

  it('loads gate revision 1 evidence next to an artifacts directory without reporting it', () => {
    const root = workspace({ [EVIDENCE_PATH]: '{}\n', 'curriculum/locales/pt-BR/publication/artifacts/r.json': '{}\n' });
    const loaded = loadPublicationEvidence(root);
    expect(loaded.errors).toEqual([]);
    expect(loaded.files.map(({ file }) => file)).toEqual([EVIDENCE_PATH]);
  });
});

describe('gate revision 1 is unaffected by gate revision 2 historical traceability', () => {
  const HISTORY = 'curriculum/locales/pt-BR/publication/artifacts/a';

  it('evaluates gate revision 1 records next to historical registers and superseded evidence, which it never reads', () => {
    for (const basis of ['technical-gates', 'human-review'] as const) {
      const s = scenario(basis);
      const text = json(s.evidence);
      s.overlay.publication.evidence.hash = publicationEvidenceHash(text);
      // Synthetic, malformed historical artifacts: revision 1 neither resolves nor validates them.
      const result = validateLocalizationOverlays(
        [overlayFile(s.overlay)], { ...CATALOG, modules: [{ ...CANONICAL, markdown: s.english }] },
        { strictTranslations: true }, [translatedFile(s.translation)],
        [{ file: EVIDENCE_PATH, locale: 'pt-BR', id: 'a', text }],
        [`${HISTORY}/historical-findings.json`, `${HISTORY}/superseded/assessment-1.json`].map((file) => ({ file, bytes: new TextEncoder().encode('{"registerVersion": 9}\n') })),
      );
      expect(codes(result.errors)).toEqual(gr1Errors(basis));
      expect(result.eligibility[0]).toMatchObject(gr1Eligibility(basis));
    }
  });

  it('rejects a history field in version 1 evidence instead of reading it as gate revision 2 traceability', () => {
    const s = scenario();
    s.evidence.history = { register: { path: `${HISTORY}/historical-findings.json`, hash: OTHER } };
    const result = expectRejected(s, 'PUBLICATION_EVIDENCE_INVALID');
    expect(JSON.stringify(result.errors)).toContain('/history must NOT have additional properties');
    expect(codes(result.errors)).not.toContain('HISTORICAL_FINDING_DISCONTINUITY');
  });
});

describe('gate revision 1 is unaffected by gate revision 2 rendered-heading verification', () => {
  it('evaluates a gate revision 1 record whose heading repeats the module H1, next to an H1-inclusive report it never reads', () => {
    for (const basis of ['technical-gates', 'human-review'] as const) {
      const translation = TRANSLATED.replace('## Passos', '## Módulo sintético');
      const next = moduleTranslationHash(translation);
      const s = scenario(basis);
      s.overlay = JSON.parse(JSON.stringify(s.overlay).replaceAll(TRANSLATION, next));
      s.evidence = JSON.parse(JSON.stringify(s.evidence).replaceAll(TRANSLATION, next));
      const text = json(s.evidence);
      s.overlay.publication.evidence.hash = publicationEvidenceHash(text);
      // A synthetic report listing the removed H1 and counting it in the slug numbering: revision 1 ignores it.
      const report = { reportVersion: 1, renderedHeadingIds: ['módulo-sintético', 'objetivos-de-aprendizagem', 'módulo-sintético-1', 'critérios-de-conclusão'] };
      const result = validateLocalizationOverlays(
        [overlayFile(s.overlay)], { ...CATALOG, modules: [{ ...CANONICAL, markdown: s.english }] },
        { strictTranslations: true, readProducerFile: () => undefined }, [translatedFile(translation)],
        [{ file: EVIDENCE_PATH, locale: 'pt-BR', id: 'a', text }],
        [{ file: 'curriculum/locales/pt-BR/publication/artifacts/a-consumer-rendered-anchors.json', bytes: new TextEncoder().encode(`${json(report)}`) }],
      );
      expect(codes(result.errors)).toEqual(gr1Errors(basis));
      expect(result.eligibility[0]).toMatchObject({ ...gr1Eligibility(basis), localizationVersion: 2 });
    }
  });
});

describe('gate revision 1 is unaffected by gate revision 2 historical baselines', () => {
  const BASELINE = 'curriculum/locales/pt-BR/publication/baselines/a.json';
  const baseline = (applicability: Record<string, unknown>) => json({
    baselineVersion: 1, kind: 'historical-baseline', module: { locale: 'pt-BR', id: 'a' },
    decision: { decidedBy: { actorKind: 'human', handle: MAINTAINER }, decidedAt: '2026-01-09', rationale: 'Synthetic rationale.' },
    applicability, evidenceContinuity: { status: 'first-evidence' }, revision: { type: 'initial' },
  });

  it('evaluates gate revision 1 records without a baseline, and never applies a baseline\'s obligations to them', () => {
    // A baseline never makes gate revision 1 technical-gates eligible, and its absence never does either
    // (ADR 0001, Amendment 5): only the revision itself is reported, whatever the baseline records.
    for (const basis of ['technical-gates', 'human-review'] as const) {
      for (const baselines of [[], [{ file: BASELINE, locale: 'pt-BR', id: 'a', text: baseline({ status: 'unknown' }) }]]) {
        const s = scenario(basis);
        const text = json(s.evidence);
        s.overlay.publication.evidence.hash = publicationEvidenceHash(text);
        // Even an "unknown" applicability, which blocks gate revision 2, does not concern revision 1.
        const result = validateLocalizationOverlays(
          [overlayFile(s.overlay)], { ...CATALOG, modules: [{ ...CANONICAL, markdown: s.english }] },
          { strictTranslations: true }, [translatedFile(s.translation)],
          [{ file: EVIDENCE_PATH, locale: 'pt-BR', id: 'a', text }], [], baselines,
        );
        expect(codes(result.errors)).toEqual(gr1Errors(basis));
        expect(result.eligibility[0]).toMatchObject(gr1Eligibility(basis));
      }
    }
  });

  it('loads gate revision 1 evidence next to a baselines directory without reporting it', () => {
    const root = workspace({ [EVIDENCE_PATH]: '{}\n', [BASELINE]: baseline({ status: 'no-historical-findings' }) });
    const loaded = loadPublicationEvidence(root);
    expect(loaded.errors).toEqual([]);
    expect(loaded.files.map(({ file }) => file)).toEqual([EVIDENCE_PATH]);
    expect(loaded.baselines.map(({ file }) => file)).toEqual([BASELINE]);
  });
});

describe('gate revision 1 technical-gates is readable but never publication eligible (ADR 0001, Amendment 5, finding F-02)', () => {
  const BASELINE = 'curriculum/locales/pt-BR/publication/baselines/a.json';
  const baselineFile = (applicability: Record<string, unknown>) => ({
    file: BASELINE, locale: 'pt-BR', id: 'a', text: json({
      baselineVersion: 1, kind: 'historical-baseline', module: { locale: 'pt-BR', id: 'a' },
      decision: { decidedBy: { actorKind: 'human', handle: MAINTAINER }, decidedAt: '2026-01-09', rationale: 'Synthetic rationale.' },
      applicability, evidenceContinuity: { status: 'first-evidence' }, revision: { type: 'initial' },
    }),
  });
  function withBaselines(s: Scenario, baselines: { file: string; locale: string; id: string; text: string }[], strict: boolean) {
    const text = json(s.evidence);
    s.overlay.publication.evidence.hash = publicationEvidenceHash(text);
    return validateLocalizationOverlays(
      [overlayFile(s.overlay)], { ...CATALOG, modules: [{ ...CANONICAL, markdown: s.english }] },
      { strictTranslations: strict }, [translatedFile(s.translation)],
      [{ file: EVIDENCE_PATH, locale: 'pt-BR', id: 'a', text }], [], baselines,
    );
  }

  it('declares gate revision 2 as the only eligible revision for technical-gates and keeps human-review at revision 1', () => {
    expect(PUBLICATION_ELIGIBLE_GATE_REVISIONS).toEqual({ 'technical-gates': [2], 'human-review': [1] });
    // Structural support is unchanged: both revisions stay readable.
    expect(SUPPORTED_GATE_REVISIONS[1]!.bases).toEqual(['technical-gates', 'human-review']);
    expect(SUPPORTED_GATE_REVISIONS[2]!.bases).toEqual(['technical-gates']);
  });

  it('is never eligible without a baseline or with an unknown, empty or any other recorded applicability', () => {
    const cases: [string, { file: string; locale: string; id: string; text: string }[]][] = [
      ['no baseline', []],
      ['unknown applicability', [baselineFile({ status: 'unknown' })]],
      ['no historical findings', [baselineFile({ status: 'no-historical-findings' })]],
    ];
    for (const [label, baselines] of cases) {
      for (const strict of [true, false]) {
        const result = withBaselines(scenario(), baselines, strict);
        expect(codes(result.errors), label).toEqual(['UNSUPPORTED_GATE_REVISION']);
        expect(result.eligibility, label).toHaveLength(1);
        expect(result.eligibility[0], label).toMatchObject({ localizationVersion: 2, publishable: false, reason: 'publication-invalid' });
        expect(result.summary.locales[0]!.modules.publishable, label).toBe(0);
      }
    }
  });

  it('stays readable: it passes the schema and is still checked under gate revision 1, reporting its own defects too', () => {
    const missingGate = scenario();
    delete missingGate.evidence.gates.safetySpotCheck;
    const result = expectRejected(missingGate, 'UNSUPPORTED_GATE_REVISION');
    expect(codes(result.errors)).toContain('PUBLICATION_GATE_FAILED');
    expect(codes(result.errors)).not.toContain('SCHEMA_VIOLATION');
    expect(codes(result.errors)).not.toContain('PUBLICATION_EVIDENCE_INVALID');

    const open = scenario();
    open.evidence.findings[0].disposition = 'open';
    for (const field of ['rationale', 'decidedBy', 'decidedAt']) delete open.evidence.findings[0][field];
    expect(codes(expectRejected(open, 'UNSUPPORTED_GATE_REVISION').errors)).toContain('UNRESOLVED_PUBLICATION_FINDING');
  });

  it('is never reinterpreted as gate revision 2, and gate revision 2 is never read as revision 1', () => {
    // A revision 1 record whose evidence claims revision 2 is still read as revision 1 and fails its schema.
    const upgraded = scenario();
    upgraded.evidence.gateRevision = 2;
    upgraded.evidence.evidenceVersion = 2;
    const result = expectRejected(upgraded, 'UNSUPPORTED_GATE_REVISION');
    expect(codes(result.errors)).toContain('PUBLICATION_EVIDENCE_INVALID');
    // Version 1 evidence under a revision 2 record is a binding mismatch, not a fallback to revision 1.
    const downgradedEvidence = scenario();
    downgradedEvidence.overlay.publication.gateRevision = 2;
    expectRejected(downgradedEvidence, 'PUBLICATION_EVIDENCE_BINDING_MISMATCH');
  });

  it('keeps unsupported revisions and gate revision 2 human-review rejected as before', () => {
    const unsupported = scenario();
    unsupported.overlay.publication.gateRevision = 3;
    expect(expectRejected(unsupported, 'UNSUPPORTED_GATE_REVISION').errors[0]!.message).toContain('is not supported');
    const human2 = scenario('human-review');
    human2.overlay.publication.gateRevision = 2;
    expect(expectRejected(human2, 'UNSUPPORTED_GATE_REVISION').errors.map(({ message }) => message).join('\n'))
      .toContain('is defined only for basis "technical-gates", not for "human-review"');
  });

  it('cannot be bypassed by switching to the human-review basis without a genuine human translation review', () => {
    const switched = scenario();
    switched.overlay.publication.basis = 'human-review';
    switched.evidence.basis = 'human-review';
    expectRejected(switched, 'PUBLICATION_BASIS_MISMATCH');
  });

  it('leaves human-review at gate revision 1 and drafts without a record unaffected', () => {
    for (const strict of [true, false]) {
      const human = evaluate(scenario('human-review'), strict);
      expect(human.errors).toEqual([]);
      expect(human.eligibility[0]).toMatchObject({ publishable: true, reason: 'published-human-review', basis: 'human-review' });
      const draft = scenario();
      draft.overlay = overlayFor(undefined);
      draft.includeEvidence = false;
      const unpublished = evaluate(draft, strict);
      expect(unpublished.errors).toEqual([]);
      expect(unpublished.eligibility[0]).toMatchObject({ publishable: false, reason: 'draft' });
    }
  });
});
