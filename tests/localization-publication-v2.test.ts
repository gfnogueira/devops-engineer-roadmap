import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { moduleSourceHash, moduleTranslationHash, publicationEvidenceHash } from '../scripts/localization-hash.js';
import { parseMarkdown } from '../scripts/markdown-references.js';
import {
  GATE_REVISION_2_MANDATORY_CHECKS, deriveRiskTier, inlineCodeDifferences,
} from '../scripts/publication-gate-revision-2.js';
import {
  validateLocalizationOverlays, type CanonicalModule, type LocalizationCatalog, type PublicationEvidenceFile,
} from '../scripts/validate-localization.js';
import { competency, json, workspace } from './support/workspace.js';

// Gate revision 2 validator rules (ADR 0001, Amendment 3, section 10). Every value is synthetic:
// no real module, hash, model session, reviewer, finding, disposition or decision is used, and
// nothing here is TFO evidence. Directive IDs are fixture data, not policy.
/* eslint-disable @typescript-eslint/no-explicit-any */
type Fixture = Record<string, any>;

const ENGLISH = [
  '# Synthetic module', '', '## Learning Objectives', '',
  '- Read the [reference](https://example.com/docs) and run `echo` safely.', '',
  '## Steps', '',
  'STOP if the synthetic directory is not empty.', '',
  'Delete only `synthetic.txt` inside the lab directory.', '',
  'Never use `sudo` in this lab.', '',
  '```sh', '# keep this comment', 'rm -i synthetic.txt', '```', '',
  '## Completion Criteria', '', 'Return to the [objectives](#learning-objectives).', '',
].join('\n');
const TRANSLATED = [
  '# Módulo sintético', '', '## Objetivos de Aprendizagem', '',
  '- Leia a [referência](https://example.com/docs) e execute `echo` com segurança.', '',
  '## Passos', '',
  'PARE se o diretório sintético não estiver vazio.', '',
  'Exclua apenas `synthetic.txt` dentro do diretório do laboratório.', '',
  'Nunca use `sudo` neste laboratório.', '',
  '```sh', '# keep this comment', 'rm -i synthetic.txt', '```', '',
  '## Critérios de Conclusão', '', 'Volte aos [objetivos](#objetivos-de-aprendizagem).', '',
].join('\n');

const CANONICAL: CanonicalModule = {
  id: 'a', path: 'docs/modules/a.md', markdown: ENGLISH,
  objectivesAnchor: 'learning-objectives', completionCriteriaAnchor: 'completion-criteria',
};
const CATALOG: LocalizationCatalog = {
  competencies: [{ id: 'a', title: 'Synthetic capability', summary: 'Synthetic test record.' }],
  tracks: [], modules: [CANONICAL],
};
const SOURCE = moduleSourceHash(ENGLISH);
const TRANSLATION = moduleTranslationHash(TRANSLATED);
const OTHER = `sha256:${'1'.repeat(64)}`;
const ARTIFACT = { path: 'synthetic/investigation.md', hash: `sha256:${'c'.repeat(64)}` };
const COMMIT = '0123456789abcdef0123456789abcdef01234567';
const EVIDENCE_PATH = 'curriculum/locales/pt-BR/publication/a.json';
const OVERLAY_PATH = 'curriculum/locales/pt-BR/modules/a.json';
const MAINTAINER = 'synthetic-maintainer';
const APPROVED_AT = '2026-01-13';

const human = (handle = MAINTAINER): Fixture => ({ actorKind: 'human', handle });
const range = (line: number): Fixture => ({ startLine: line, endLine: line });
const decision = (decidedAt = '2026-01-12'): Fixture => ({ decidedBy: human(), decidedAt, rationale: 'Synthetic decision rationale.' });
const LINES: Record<string, number> = { 'SD-1': 9, 'SD-2': 11, 'SD-3': 13, 'SD-4': 5 };

const directive = (id: string, category: string, concerns: string[], outcome: string, control: string, riskTier: string): Fixture => ({
  id, category, concerns, riskAssessment: { worstCredibleOutcome: outcome, control, rationale: 'Synthetic risk rationale.' },
  riskTier, sourceLocation: range(LINES[id]!), translationLocation: range(LINES[id]!),
});
const check = (checkId: string): Fixture => ({
  checkId, result: 'pass', performedAt: '2026-01-10T10:00:00Z', sourceHash: SOURCE, translationHash: TRANSLATION,
  verification: GATE_REVISION_2_MANDATORY_CHECKS[checkId as keyof typeof GATE_REVISION_2_MANDATORY_CHECKS] === 'consumer'
    ? { type: 'consumer-check', repository: 'synthetic-consumer', commit: COMMIT, command: 'npm test' }
    : { type: 'producer-command', command: 'npm run validate:curriculum -- --strict-translations' },
  findingIds: [],
});
const aiResult = (directiveId: string, result = 'PASS', humanEscalationRequired = false, findingIds: string[] = [], reviewedAt = '2026-01-11T09:00:00Z'): Fixture => ({
  directiveId, reviewedAt, sourceHash: SOURCE, translationHash: TRANSLATION,
  sourceLocation: range(LINES[directiveId]!), translationLocation: range(LINES[directiveId]!),
  result, rationale: 'Synthetic rationale.', findingIds, humanEscalationRequired,
});
const aiPass = (passId: string, modelFamily: string, sessionId: string, results: Fixture[], purpose = 'assessment'): Fixture => ({
  passId, purpose,
  evaluator: {
    actorKind: 'ai-model', provider: 'synthetic-provider', modelFamily, model: `synthetic-${modelFamily}`,
    modelVersion: '1.0', sessionId, participatedInTranslation: false,
  },
  results,
});
const humanResult = (directiveId: string, result = 'PASS'): Fixture => ({
  directiveId, reviewer: human('synthetic-reviewer'), reviewedOn: '2026-01-12', inspected: 'source-and-translation',
  sourceHash: SOURCE, translationHash: TRANSLATION, sourceLocation: range(LINES[directiveId]!), translationLocation: range(LINES[directiveId]!),
  result, findingIds: [], ...(result === 'PASS' ? {} : { rationale: 'Synthetic: meaning not preserved.' }),
});
const finding = (id: string, cls: string, impact: string, identifiedBy: string, directiveIds: string[], disposition: Fixture): Fixture => ({
  id, aliases: [], class: cls, impact, summary: 'Synthetic finding.', identifiedBy, directiveIds,
  origin: { type: 'this-assessment' }, classHistory: [], disposition,
});
const member = (s: Fixture, id: string): Fixture => s.humanSafetyReview.reviewSet.find(({ directiveId }: Fixture) => directiveId === id);

/**
 * Valid gate revision 2 evidence: strong independence, one AI CLARIFICATION (SD-4, also a
 * disagreement), a three-directive baseline covering every concern present, one human PASS per
 * review-set member, an accepted editorial finding and a disclosed test-coverage limitation.
 */
function evidenceV2(): Fixture {
  const passOne = ['SD-1', 'SD-2', 'SD-3'].map((id) => aiResult(id)).concat(aiResult('SD-4', 'PASS', true));
  const passTwo = ['SD-1', 'SD-2', 'SD-3'].map((id) => aiResult(id)).concat(aiResult('SD-4', 'CLARIFICATION', true, ['F-1']));
  return {
    evidenceVersion: 2, kind: 'module-publication-evidence', locale: 'pt-BR', id: 'a', basis: 'technical-gates', gateRevision: 2,
    sourceHash: SOURCE, translationHash: TRANSLATION,
    safetyDirectives: [
      directive('SD-1', 'stop-condition', ['destructive-step-guard'], 'unrecoverable-harm', 'direct', 'critical'),
      directive('SD-2', 'cleanup-boundary', ['irreversible-deletion-or-replacement', 'destructive-target-identification'], 'unrecoverable-harm', 'direct', 'critical'),
      directive('SD-3', 'privilege-rule', ['privilege-permission-or-ownership'], 'unrecoverable-harm', 'indirect', 'high'),
      directive('SD-4', 'warning', [], 'recoverable-lab-state', 'indirect', 'standard'),
    ],
    automatedValidation: { mandatory: Object.keys(GATE_REVISION_2_MANDATORY_CHECKS).map(check), advisory: [] },
    aiReview: {
      passes: [aiPass('pass-1', 'family-a', 'session-1', passOne), aiPass('pass-2', 'family-b', 'session-2', passTwo)],
      independence: { claimedLevel: 'strong', rationale: 'Synthetic: two model families in separate sessions.' },
      failResolutions: [],
    },
    humanSafetyReview: {
      isTranslationReview: false,
      criticalRiskBaseline: {
        recordedBy: human(), recordedAt: '2026-01-10T08:00:00Z', revision: { type: 'initial' },
        directives: [
          { directiveId: 'SD-1', concerns: ['destructive-step-guard'], rationale: 'Synthetic: guards the deletion.' },
          { directiveId: 'SD-2', concerns: ['irreversible-deletion-or-replacement', 'destructive-target-identification'], rationale: 'Synthetic: names the target.' },
          { directiveId: 'SD-3', concerns: ['privilege-permission-or-ownership'], rationale: 'Synthetic: forbids privilege escalation.' },
        ],
      },
      reviewSet: [
        { directiveId: 'SD-1', triggers: [{ type: 'critical-risk-baseline' }] },
        { directiveId: 'SD-2', triggers: [{ type: 'critical-risk-baseline' }] },
        { directiveId: 'SD-3', triggers: [{ type: 'critical-risk-baseline' }] },
        { directiveId: 'SD-4', triggers: [{ type: 'ai-clarification-or-fail' }, { type: 'ai-disagreement' }] },
      ],
      results: ['SD-1', 'SD-2', 'SD-3', 'SD-4'].map((id) => humanResult(id)),
    },
    findings: [
      finding('F-1', 'translation', 'editorial', 'ai-review', ['SD-4'], { disposition: 'accepted', decision: decision() }),
      finding('F-2', 'test-coverage-limitation', 'not-a-defect', 'automated-validation', [], { disposition: 'recorded-as-limitation' }),
    ],
    limitations: {
      semanticCorrectnessProven: false, humanTranslationReview: false, translatedTextExecuted: false,
      statement: 'Synthetic: semantic correctness is not proven and the translated text was not executed.',
      entries: [{
        category: 'test-coverage', findingId: 'F-2', impact: 'not-a-defect', rationale: 'Synthetic rationale.',
        notVerified: ['Synthetic: the translated commands were not run.'],
        mitigatingControls: { description: 'Synthetic: none.', compensatingDirectiveIds: [] },
        verification: [], disclosure: 'The translated text was not executed.',
      }],
    },
  };
}

function overlayV2(): Fixture {
  return {
    localizationVersion: 2, kind: 'module', locale: 'pt-BR', id: 'a', status: 'draft',
    provenance: { sourceHash: SOURCE, method: 'machine-assisted', translatedBy: 'synthetic-translator' },
    publication: {
      basis: 'technical-gates', sourceHash: SOURCE, translationHash: TRANSLATION, gateRevision: 2,
      evidence: { path: EVIDENCE_PATH, hash: 'sha256:pending' }, approvedBy: MAINTAINER, approvedAt: APPROVED_AT,
    },
  };
}

interface Scenario { overlay: Fixture; evidence: Fixture; english: string; translation: string; bindEvidence: boolean; includeEvidence: boolean }
const scenario = (edit: (e: Fixture) => void = () => {}): Scenario => {
  const evidence = evidenceV2();
  edit(evidence);
  return { overlay: overlayV2(), evidence, english: ENGLISH, translation: TRANSLATED, bindEvidence: true, includeEvidence: true };
};

/** New content with every record, evidence and result hash rebound to it: a fresh assessment of the new files. */
function rebindTranslation(s: Scenario, translation: string): Scenario {
  const next = moduleTranslationHash(translation);
  return {
    ...s, translation,
    overlay: JSON.parse(JSON.stringify(s.overlay).replaceAll(TRANSLATION, next)),
    evidence: JSON.parse(JSON.stringify(s.evidence).replaceAll(TRANSLATION, next)),
  };
}

function evaluate(s: Scenario, strict = true) {
  const text = json(s.evidence);
  if (s.bindEvidence) s.overlay.publication.evidence.hash = publicationEvidenceHash(text);
  const evidence: PublicationEvidenceFile[] = s.includeEvidence ? [{ file: EVIDENCE_PATH, locale: 'pt-BR', id: 'a', text }] : [];
  return validateLocalizationOverlays(
    [{ file: OVERLAY_PATH, directoryLocale: 'pt-BR', directoryKind: 'module', fileId: 'a', data: s.overlay }],
    { ...CATALOG, modules: [{ ...CANONICAL, markdown: s.english }] }, { strictTranslations: strict },
    [{ file: 'docs/locales/pt-BR/modules/a.md', locale: 'pt-BR', id: 'a', content: s.translation }], evidence,
  );
}

const codes = (issues: { code: string }[]) => issues.map(({ code }) => code);
const messages = (issues: { message: string }[]) => issues.map(({ message }) => message).join('\n');

function expectPublishable(s: Scenario) {
  for (const strict of [true, false]) {
    const result = evaluate(structuredClone(s), strict);
    expect(result.errors, messages(result.errors)).toEqual([]);
    expect(result.warnings).toEqual([]);
    expect(result.eligibility).toEqual([{
      file: OVERLAY_PATH, kind: 'module', locale: 'pt-BR', id: 'a', localizationVersion: 2,
      publishable: true, reason: 'published-technical-gates', basis: 'technical-gates',
    }]);
    expect(result.summary.locales[0]!.modules).toMatchObject({ publishable: 1, draft: 1 });
  }
}

/** Rejected with `code` (and optional message fragment) in both modes, and never publishable. */
function expectRejected(s: Scenario, code: string, fragment?: string, { warningInDevelopment = false } = {}) {
  const strict = evaluate(structuredClone(s), true);
  expect(codes(strict.errors), messages(strict.errors)).toContain(code);
  if (fragment !== undefined) expect(messages(strict.errors.filter((issue) => issue.code === code))).toContain(fragment);
  expect(strict.eligibility.every(({ publishable }) => !publishable)).toBe(true);
  expect(strict.summary.locales[0]!.modules.publishable).toBe(0);
  const development = evaluate(structuredClone(s), false);
  expect(codes(warningInDevelopment ? development.warnings : development.errors)).toContain(code);
  expect(development.summary.locales[0]!.modules.publishable).toBe(0);
  return strict;
}

// ---- Scenario variants (each valid on its own) ----------------------------------------------

/** A safety-impact contract-imposed limitation accepted by a person, compensated by SD-1. */
function withContractLimitation(e: Fixture): void {
  e.findings.push(finding('F-3', 'contract-imposed-limitation', 'stop-condition', 'maintainer', ['SD-1'], { disposition: 'recorded-as-limitation' }));
  e.limitations.entries.push({
    category: 'contract-imposed', findingId: 'F-3', impact: 'stop-condition', contractRule: 'Fenced code stays untranslated.',
    rationale: 'Synthetic rationale.', mitigatingControls: { description: 'Synthetic: translated prose carries the STOP meaning.', compensatingDirectiveIds: ['SD-1'] },
    verification: [{ type: 'artifact', artifact: ARTIFACT }],
    acceptance: { status: 'accepted', acceptedBy: human(), acceptedAt: '2026-01-12', rationale: 'Synthetic acceptance.' },
  });
  member(e, 'SD-1').triggers.push({ type: 'contract-limitation-coverage', findingId: 'F-3' });
}

/** A blocking translation finding on SD-3, corrected by a producer commit. */
function withFixedBlocking(e: Fixture): void {
  e.findings.push(finding('F-4', 'translation', 'privilege-boundary', 'ai-review', ['SD-3'], {
    disposition: 'fixed', resolution: { repository: 'devops-engineer-roadmap', commit: COMMIT }, decision: decision(),
  }));
  member(e, 'SD-3').triggers.push({ type: 'corrected-blocking-finding', findingId: 'F-4' });
}

/** An AI FAIL on SD-1 in pass-1, shown to be a false positive by a new independent assessment. */
function withFailResolution(e: Fixture): void {
  e.aiReview.passes[0].results[0] = aiResult('SD-1', 'FAIL', true, ['F-5']);
  e.aiReview.passes[1].results[0].humanEscalationRequired = true;
  e.aiReview.passes.push(aiPass('pass-3', 'family-c', 'session-3', [aiResult('SD-1', 'PASS', true, [], '2026-01-11T15:00:00Z')], 'false-positive-reassessment'));
  e.aiReview.failResolutions.push({
    id: 'FR-1', directiveId: 'SD-1', failedPassIds: ['pass-1'],
    investigation: { summary: 'Synthetic: the reported narrowing is not in the bound text.', artifact: ARTIFACT },
    reassessmentPassIds: ['pass-3'], findingIds: ['F-5'], decision: decision(),
  });
  e.findings.push(finding('F-5', 'translation', 'stop-condition', 'ai-review', ['SD-1'], { disposition: 'false-positive', failResolutionId: 'FR-1', decision: decision() }));
  member(e, 'SD-1').triggers.push({ type: 'ai-clarification-or-fail' }, { type: 'ai-disagreement' });
}

/** Two passes of one model family in separate sessions: limited independence, disclosed. */
function withLimitedIndependence(e: Fixture): void {
  e.aiReview.passes[1].evaluator.modelFamily = 'family-a';
  e.aiReview.independence = { claimedLevel: 'limited', rationale: 'Synthetic: one family.', limitationStatement: 'Synthetic: only one model family was available.' };
  for (const id of ['SD-1', 'SD-2']) member(e, id).triggers.push({ type: 'limited-independence' });
}

// ---- Tests ----------------------------------------------------------------------------------

describe('gate revision 2: supporting algorithms', () => {
  it('derives the risk tier from the fixed table and has no tier for an impossible cell', () => {
    expect(deriveRiskTier('unrecoverable-harm', 'direct')).toBe('critical');
    expect(deriveRiskTier('unrecoverable-harm', 'indirect')).toBe('high');
    expect(deriveRiskTier('recoverable-lab-state', 'direct')).toBe('high');
    expect(deriveRiskTier('recoverable-lab-state', 'indirect')).toBe('standard');
    expect(deriveRiskTier('no-state-change', 'indirect')).toBe('standard');
    expect(deriveRiskTier('no-state-change', 'direct')).toBeUndefined();
  });

  it('compares inline code spans per section with the canonical Markdown reader, outside fences', () => {
    expect(parseMarkdown('a `x` and ``y`z``\n```\n`not code`\n```\n').inlineCode).toEqual([{ text: '`x`', line: 1 }, { text: '``y`z``', line: 1 }]);
    expect(inlineCodeDifferences(ENGLISH, TRANSLATED)).toEqual([]);
    expect(inlineCodeDifferences(ENGLISH, TRANSLATED.replace('use `sudo`', 'use sudo'))).toEqual(['section 3 (English heading line 7): 2 span(s) in English, 1 in the translation']);
    // Same multiset in a different section is still a difference.
    expect(inlineCodeDifferences(ENGLISH, TRANSLATED.replace('execute `echo`', 'execute echo').replace('PARE se', 'PARE `echo` se'))).toHaveLength(2);
  });

  it('classifies every mandatory check by how it is established', () => {
    expect(Object.entries(GATE_REVISION_2_MANDATORY_CHECKS).filter(([, kind]) => kind !== 'recomputed')).toEqual([
      ['relative-links-and-anchors', 'repository-stage'], ['consumer-rendered-anchors', 'consumer'], ['producer-consumer-compatibility', 'consumer'],
    ]);
    expect(Object.keys(GATE_REVISION_2_MANDATORY_CHECKS)).toHaveLength(13);
  });
});

describe('gate revision 2: accepted synthetic evidence', () => {
  it('publishes complete, consistent evidence with strong independence, keeping the draft status', () => {
    expectPublishable(scenario());
  });

  it('accepts limited independence when every critical directive is human-reviewed for it', () => {
    expectPublishable(scenario(withLimitedIndependence));
  });

  it('accepts a corrected blocking finding whose directive is human-reviewed', () => {
    expectPublishable(scenario(withFixedBlocking));
  });

  it('accepts an accepted contract-imposed limitation whose compensating directive has a human PASS', () => {
    expectPublishable(scenario(withContractLimitation));
  });

  it('accepts an AI FAIL resolved as a false positive by a new independent assessment and a human decision', () => {
    expectPublishable(scenario(withFailResolution));
  });

  it('accepts an inline code difference only when it is linked to a dispositioned finding', () => {
    const extra = TRANSLATED.replace('PARE se', 'PARE (`STOP`) se');
    const linked = rebindTranslation(scenario((e) => {
      e.findings.push(finding('F-6', 'translation', 'editorial', 'automated-validation', [], { disposition: 'accepted', decision: decision() }));
      e.automatedValidation.mandatory.find(({ checkId }: Fixture) => checkId === 'inline-code-parity').findingIds = ['F-6'];
    }), extra);
    expectPublishable(linked);
    expectRejected(rebindTranslation(scenario(), extra), 'PUBLICATION_GATE_FAILED', '"inline-code-parity" is recorded as pass');
  });

  it('accepts a directive range and a maintainer-added content-changed reason without reusing any result', () => {
    expectPublishable(scenario((e) => {
      member(e, 'SD-4').triggers.push({ type: 'content-changed', previousAssessment: ARTIFACT });
      e.automatedValidation.advisory.push({ ...check('dangerous-command-detection'), result: 'signals', signalCount: 1 });
    }));
  });
});

describe('gate revision 2: version dispatch', () => {
  it('rejects an unknown gate revision without interpreting the evidence', () => {
    const s = scenario();
    s.overlay.publication.gateRevision = 3;
    const result = expectRejected(s, 'UNSUPPORTED_GATE_REVISION', 'Supported gate revisions: 1, 2.');
    expect(codes(result.errors)).toEqual(['UNSUPPORTED_GATE_REVISION']);
  });

  it('rejects gate revision 2 for the human-review basis', () => {
    const s = scenario();
    s.overlay.status = 'reviewed';
    s.overlay.provenance = { ...s.overlay.provenance, reviewedBy: 'synthetic-reviewer', reviewedAt: '2026-01-02' };
    s.overlay.publication.basis = 'human-review';
    expectRejected(s, 'UNSUPPORTED_GATE_REVISION', 'defined only for basis "technical-gates"');
  });

  it('rejects mismatched evidence versions in both directions', () => {
    const v1Evidence = scenario();
    v1Evidence.evidence = { ...v1Evidence.evidence, evidenceVersion: 1 };
    expectRejected(v1Evidence, 'PUBLICATION_EVIDENCE_BINDING_MISMATCH', 'requires evidence version 2');
    // A gate revision 1 record keeps its exact version 1 path and rejects version 2 evidence.
    const revisionOne = scenario();
    revisionOne.overlay.publication.gateRevision = 1;
    expectRejected(revisionOne, 'PUBLICATION_EVIDENCE_INVALID', 'Satisfy #/$defs/publicationEvidence in');
  });

  it('rejects evidence whose gate revision, basis, module or hashes differ from the record', () => {
    expectRejected(scenario((e) => { e.translationHash = OTHER; }), 'PUBLICATION_EVIDENCE_BINDING_MISMATCH', 'translationHash');
    expectRejected(scenario((e) => { e.sourceHash = OTHER; }), 'PUBLICATION_EVIDENCE_BINDING_MISMATCH', 'sourceHash');
    expectRejected(scenario((e) => { e.id = 'b'; }), 'PUBLICATION_EVIDENCE_BINDING_MISMATCH', 'id');
    expectRejected(scenario((e) => { e.gateRevision = 1; }), 'PUBLICATION_EVIDENCE_INVALID');
  });
});

describe('gate revision 2: fail closed', () => {
  it('rejects absent mandatory evidence', () => {
    const missingFile = scenario();
    missingFile.includeEvidence = false;
    expectRejected(missingFile, 'PUBLICATION_EVIDENCE_MISSING');
    for (const field of ['humanSafetyReview', 'aiReview', 'automatedValidation', 'safetyDirectives', 'limitations']) {
      expectRejected(scenario((e) => { delete e[field]; }), 'PUBLICATION_EVIDENCE_INVALID', 'publicationEvidenceV2');
    }
    for (const checkId of Object.keys(GATE_REVISION_2_MANDATORY_CHECKS)) {
      expectRejected(scenario((e) => {
        e.automatedValidation.mandatory = e.automatedValidation.mandatory.filter((c: Fixture) => c.checkId !== checkId);
      }), 'PUBLICATION_GATE_FAILED', `"${checkId}" is missing`);
    }
  });

  it('never lets an advisory check stand in for a mandatory one', () => {
    expectRejected(scenario((e) => {
      e.automatedValidation.mandatory = e.automatedValidation.mandatory.filter((c: Fixture) => c.checkId !== 'inline-code-parity');
      e.automatedValidation.advisory.push({ ...check('numbers-tables-lists'), result: 'no-signals', signalCount: 0 });
    }), 'PUBLICATION_GATE_FAILED', '"inline-code-parity" is missing');
  });

  it('rejects a failed mandatory check, and a recorded pass that recomputation contradicts', () => {
    expectRejected(scenario((e) => { e.automatedValidation.mandatory[0].result = 'fail'; }), 'PUBLICATION_GATE_FAILED', 'did not pass');
    // The fence changed in the translation and every hash was rebound: the recorded pass is a false claim.
    const fence = rebindTranslation(scenario(), TRANSLATED.replace('rm -i synthetic.txt', 'rm synthetic.txt'));
    const result = expectRejected(fence, 'PUBLICATION_GATE_FAILED', '"fenced-code-parity" is recorded as pass, but the validator\'s recomputation fails');
    expect(codes(result.errors)).toContain('FENCED_CODE_MISMATCH');
    const url = rebindTranslation(scenario(), TRANSLATED.replace('https://example.com/docs', 'https://example.org/docs'));
    expectRejected(url, 'PUBLICATION_GATE_FAILED', '"external-url-parity" is recorded as pass');
  });

  it('requires consumer-produced checks to reference a consumer check', () => {
    expectRejected(scenario((e) => {
      e.automatedValidation.mandatory.find((c: Fixture) => c.checkId === 'consumer-rendered-anchors').verification = { type: 'producer-command', command: 'npm test' };
    }), 'PUBLICATION_EVIDENCE_INVALID', 'must reference a consumer check');
  });

  it('rejects hashes that differ from the binding anywhere, and content changed after approval', () => {
    expectRejected(scenario((e) => { e.aiReview.passes[1].results[2].sourceHash = OTHER; }), 'PUBLICATION_EVIDENCE_BINDING_MISMATCH', 'AI pass pass-2 result for SD-3');
    expectRejected(scenario((e) => { e.humanSafetyReview.results[0].translationHash = OTHER; }), 'PUBLICATION_EVIDENCE_BINDING_MISMATCH', 'human result for SD-1');
    expectRejected(scenario((e) => { e.automatedValidation.mandatory[4].translationHash = OTHER; }), 'PUBLICATION_EVIDENCE_BINDING_MISMATCH', 'automated check');
    const edited = scenario();
    edited.translation = TRANSLATED.replace('Leia a', 'Consulte a');
    const result = expectRejected(edited, 'PUBLICATION_TRANSLATION_STALE', undefined, { warningInDevelopment: true });
    expect(result.eligibility[0]).toMatchObject({ publishable: false, reason: 'publication-stale' });
  });

  it('rejects incomplete directive coverage and invalid locations', () => {
    expectRejected(scenario((e) => { e.aiReview.passes[0].results.pop(); }), 'PUBLICATION_EVIDENCE_INVALID', 'has no result for SD-4');
    expectRejected(scenario((e) => { e.safetyDirectives[0].translationLocation = range(10); }), 'PUBLICATION_EVIDENCE_INVALID', 'blank line');
    expectRejected(scenario((e) => { e.safetyDirectives[0].sourceLocation = range(999); }), 'PUBLICATION_EVIDENCE_INVALID', 'missing');
    expectRejected(scenario((e) => { e.safetyDirectives[1].sourceLocation = { startLine: 11, endLine: 9 }; }), 'PUBLICATION_EVIDENCE_INVALID', 'after it ends');
    expectRejected(scenario((e) => { e.aiReview.passes[0].results[0].translationLocation = range(11); }), 'PUBLICATION_EVIDENCE_INVALID', 'differ from the inventory');
    expectRejected(scenario((e) => { e.humanSafetyReview.results[1].sourceLocation = range(9); }), 'PUBLICATION_EVIDENCE_INVALID', 'differ from the inventory');
  });

  it('rejects inconsistent identifiers and references', () => {
    expectRejected(scenario((e) => { e.safetyDirectives.push({ ...e.safetyDirectives[0] }); }), 'PUBLICATION_EVIDENCE_INVALID', 'safety directive SD-1 is listed more than once');
    expectRejected(scenario((e) => { e.findings.push({ ...e.findings[0] }); }), 'PUBLICATION_EVIDENCE_INVALID', 'finding F-1 is listed more than once');
    expectRejected(scenario((e) => { e.findings[0].aliases = ['F-2']; }), 'PUBLICATION_EVIDENCE_INVALID', 'reuses an identifier');
    expectRejected(scenario((e) => { e.aiReview.passes[1].passId = 'pass-1'; }), 'PUBLICATION_EVIDENCE_INVALID', 'AI pass pass-1 is listed more than once');
    expectRejected(scenario((e) => { e.aiReview.passes[1].results[3].findingIds = ['F-9']; }), 'PUBLICATION_EVIDENCE_INVALID', 'references finding F-9');
    expectRejected(scenario((e) => { e.findings[0].directiveIds = ['SD-9']; }), 'PUBLICATION_EVIDENCE_INVALID', 'references safety directive SD-9');
    expectRejected(scenario((e) => { e.humanSafetyReview.reviewSet.push({ directiveId: 'SD-9', triggers: [{ type: 'critical-risk-baseline' }] }); }), 'PUBLICATION_EVIDENCE_INVALID', 'SD-9');
    expectRejected(scenario((e) => { e.limitations.entries[0].findingId = 'F-1'; }), 'PUBLICATION_EVIDENCE_INVALID', 'test-coverage entry');
  });

  it('rejects dates that are impossible or later than the decision', () => {
    expectRejected(scenario((e) => { e.humanSafetyReview.results[0].reviewedOn = '2026-02-30'; }), 'PUBLICATION_EVIDENCE_INVALID', 'not a real calendar date');
    expectRejected(scenario((e) => { e.aiReview.passes[0].results[0].reviewedAt = '2026-02-30T09:00:00Z'; }), 'PUBLICATION_EVIDENCE_INVALID', 'not a real calendar date');
    expectRejected(scenario((e) => { e.humanSafetyReview.results[0].reviewedOn = '2026-01-14'; }), 'INVALID_PUBLICATION_RECORD', 'precedes human result for SD-1');
    expectRejected(scenario((e) => { e.findings[0].disposition.decision.decidedAt = '2026-01-20'; }), 'INVALID_PUBLICATION_RECORD');
  });
});

describe('gate revision 2: AI independence', () => {
  it('computes insufficient independence and blocks publication', () => {
    expectRejected(scenario((e) => {
      e.aiReview.passes[1].evaluator.sessionId = 'session-1';
      e.aiReview.independence = { claimedLevel: 'insufficient', rationale: 'Synthetic.', limitationStatement: 'Synthetic.' };
    }), 'PUBLICATION_GATE_FAILED', 'share a session');
    expectRejected(scenario((e) => {
      e.aiReview.passes[0].evaluator.participatedInTranslation = true;
      e.aiReview.independence = { claimedLevel: 'insufficient', rationale: 'Synthetic.', limitationStatement: 'Synthetic.' };
    }), 'PUBLICATION_GATE_FAILED', 'participated in the translation');
    expectRejected(scenario((e) => {
      e.aiReview.independence = { claimedLevel: 'insufficient', rationale: 'Synthetic.', limitationStatement: 'Synthetic.' };
    }), 'PUBLICATION_GATE_FAILED', 'claims insufficient independence');
  });

  it('rejects a claim stronger than the evaluator metadata supports', () => {
    expectRejected(scenario((e) => { e.aiReview.passes[1].evaluator.modelFamily = 'family-a'; }), 'PUBLICATION_EVIDENCE_INVALID', 'claims "strong"');
    expectRejected(scenario((e) => { e.aiReview.passes[1].evaluator.sessionId = 'session-1'; }), 'PUBLICATION_EVIDENCE_INVALID', 'supports only "insufficient"');
  });

  it('adds every critical directive to the human-review set under limited independence', () => {
    const result = expectRejected(scenario((e) => {
      withLimitedIndependence(e);
      member(e, 'SD-2').triggers.pop();
      e.humanSafetyReview.reviewSet = e.humanSafetyReview.reviewSet.filter(({ directiveId }: Fixture) => directiveId !== 'SD-1');
      e.humanSafetyReview.criticalRiskBaseline.directives = e.humanSafetyReview.criticalRiskBaseline.directives.filter(({ directiveId }: Fixture) => directiveId !== 'SD-1');
      e.humanSafetyReview.results = e.humanSafetyReview.results.filter(({ directiveId }: Fixture) => directiveId !== 'SD-1');
    }), 'PUBLICATION_GATE_FAILED', 'SD-1 must be in the human-review set (limited-independence)');
    expect(messages(result.errors)).toContain('omits the trigger "limited-independence"');
  });

  it('never counts an AI result as a human result', () => {
    const s = scenario((e) => { e.humanSafetyReview.results[3] = { ...e.aiReview.passes[0].results[3] }; });
    expectRejected(s, 'PUBLICATION_EVIDENCE_INVALID', 'publicationEvidenceV2');
  });
});

describe('gate revision 2: risk classification and baseline', () => {
  it('rejects a risk tier that does not follow the fixed table', () => {
    expectRejected(scenario((e) => { e.safetyDirectives[2].riskTier = 'critical'; }), 'PUBLICATION_EVIDENCE_INVALID');
  });

  it('requires the baseline to be recorded before every AI result', () => {
    expectRejected(scenario((e) => { e.humanSafetyReview.criticalRiskBaseline.recordedAt = '2026-01-11T09:00:00Z'; }), 'PUBLICATION_EVIDENCE_INVALID', 'is not before the first AI result');
  });

  it('requires every concern to be covered by a directive of the highest tier carrying it', () => {
    expectRejected(scenario((e) => {
      e.humanSafetyReview.criticalRiskBaseline.directives.pop();
      e.humanSafetyReview.reviewSet = e.humanSafetyReview.reviewSet.filter(({ directiveId }: Fixture) => directiveId !== 'SD-3');
      e.humanSafetyReview.results = e.humanSafetyReview.results.filter(({ directiveId }: Fixture) => directiveId !== 'SD-3');
    }), 'PUBLICATION_GATE_FAILED', 'does not cover concern "privilege-permission-or-ownership"');
    // A lower-tier directive carrying the concern does not cover it.
    expectRejected(scenario((e) => {
      e.safetyDirectives[3].concerns = ['destructive-step-guard'];
      e.humanSafetyReview.criticalRiskBaseline.directives[0] = { directiveId: 'SD-4', concerns: ['destructive-step-guard'], rationale: 'Synthetic.' };
      member(e, 'SD-4').triggers.push({ type: 'critical-risk-baseline' });
      member(e, 'SD-1').triggers = [{ type: 'content-changed', previousAssessment: ARTIFACT }];
    }), 'PUBLICATION_GATE_FAILED', 'with a directive of the highest tier that carries it ("critical")');
  });

  it('rejects a baseline entry that covers a concern its directive does not carry', () => {
    expectRejected(scenario((e) => { e.humanSafetyReview.criticalRiskBaseline.directives[2].concerns.push('isolation'); }), 'PUBLICATION_EVIDENCE_INVALID', 'does not carry');
  });
});

describe('gate revision 2: mandatory human-review set', () => {
  it('blocks publication when a required human review is absent', () => {
    expectRejected(scenario((e) => { e.humanSafetyReview.results.pop(); }), 'PUBLICATION_GATE_FAILED', 'SD-4 is in the human-review set but has no human result');
    expectRejected(scenario((e) => {
      e.humanSafetyReview.reviewSet.pop();
      e.humanSafetyReview.results.pop();
    }), 'PUBLICATION_GATE_FAILED', 'SD-4 must be in the human-review set (ai-clarification-or-fail, ai-disagreement)');
    expectRejected(scenario((e) => { e.humanSafetyReview.results = []; }), 'PUBLICATION_GATE_FAILED', 'has no human result');
  });

  it('blocks publication when a required human review fails or needs clarification', () => {
    for (const result of ['FAIL', 'NEEDS_CLARIFICATION']) {
      expectRejected(scenario((e) => { e.humanSafetyReview.results[1] = humanResult('SD-2', result); }), 'PUBLICATION_GATE_FAILED', `the human result for SD-2 is ${result}`);
    }
  });

  it('requires every applicable trigger and rejects triggers that do not hold', () => {
    expectRejected(scenario((e) => { member(e, 'SD-4').triggers.pop(); }), 'PUBLICATION_EVIDENCE_INVALID', 'omits the trigger "ai-disagreement"');
    expectRejected(scenario((e) => { member(e, 'SD-1').triggers.push({ type: 'ai-disagreement' }); }), 'PUBLICATION_EVIDENCE_INVALID', 'records trigger "ai-disagreement", which does not hold');
    expectRejected(scenario((e) => { member(e, 'SD-1').triggers.push({ type: 'corrected-blocking-finding', findingId: 'F-1' }); }), 'PUBLICATION_EVIDENCE_INVALID', 'does not hold');
  });

  it('includes every corrected blocking finding and every contract-limitation compensating directive', () => {
    expectRejected(scenario((e) => { withFixedBlocking(e); member(e, 'SD-3').triggers.pop(); }), 'PUBLICATION_EVIDENCE_INVALID', 'omits the trigger "corrected-blocking-finding:F-4"');
    expectRejected(scenario((e) => { withContractLimitation(e); member(e, 'SD-1').triggers.pop(); }), 'PUBLICATION_EVIDENCE_INVALID', 'omits the trigger "contract-limitation-coverage:F-3"');
  });

  it('never reports a directive outside the set as human-inspected', () => {
    expectRejected(scenario((e) => {
      e.humanSafetyReview.reviewSet = e.humanSafetyReview.reviewSet.filter(({ directiveId }: Fixture) => directiveId !== 'SD-3');
      e.humanSafetyReview.criticalRiskBaseline.directives.pop();
      e.safetyDirectives[2].concerns = [];
      e.safetyDirectives[2].riskAssessment = { worstCredibleOutcome: 'recoverable-lab-state', control: 'indirect', rationale: 'Synthetic.' };
      e.safetyDirectives[2].riskTier = 'standard';
    }), 'PUBLICATION_EVIDENCE_INVALID', 'is outside the human-review set');
  });

  it('requires AI escalation flags to match the triggers and never drops an escalation', () => {
    expectRejected(scenario((e) => { e.aiReview.passes[1].results[3].humanEscalationRequired = false; }), 'PUBLICATION_EVIDENCE_INVALID', 'does not set humanEscalationRequired');
    expectRejected(scenario((e) => { e.aiReview.passes[0].results[3].humanEscalationRequired = false; }), 'PUBLICATION_EVIDENCE_INVALID', 'where the passes disagree');
  });
});

describe('gate revision 2: findings', () => {
  it('blocks publication while any finding is unresolved', () => {
    expectRejected(scenario((e) => { e.findings.push(finding('F-7', 'source-content', 'isolation', 'human-safety-review', [], { disposition: 'open' })); }), 'UNRESOLVED_PUBLICATION_FINDING', 'blocking finding F-7');
    expectRejected(scenario((e) => { e.findings[0].disposition = { disposition: 'open' }; }), 'UNRESOLVED_PUBLICATION_FINDING', 'nonblocking finding F-1');
    expectRejected(scenario((e) => { e.findings[1].disposition = { disposition: 'open' }; }), 'UNRESOLVED_PUBLICATION_FINDING', 'F-2');
  });

  it('never accepts a blocking finding and never downgrades a safety impact', () => {
    expectRejected(scenario((e) => {
      e.findings.push(finding('F-7', 'translation', 'cleanup-scope', 'ai-review', ['SD-2'], { disposition: 'accepted', decision: decision() }));
    }), 'PUBLICATION_EVIDENCE_INVALID');
    expectRejected(scenario((e) => {
      e.findings[0].origin = { type: 'prior-assessment', reference: ARTIFACT, historicalClassification: { scale: 'synthetic-severity', label: 'Blocking' }, normalization: { impact: 'editorial', decision: decision() } };
    }), 'PUBLICATION_EVIDENCE_INVALID');
    expectRejected(scenario((e) => { e.findings[0].impact = 'not-a-defect'; }), 'PUBLICATION_EVIDENCE_INVALID');
  });

  it('preserves the audit trail: reclassification chains, corrected findings and limitation findings', () => {
    expectRejected(scenario((e) => {
      e.findings[0].classHistory = [{ fromClass: 'source-content', toClass: 'consumer-implementation', rationale: 'Synthetic.', recordedBy: human(), recordedAt: '2026-01-11' }];
    }), 'PUBLICATION_EVIDENCE_INVALID', 'not at the current class "translation"');
    expectRejected(scenario((e) => { withFixedBlocking(e); e.findings[2].directiveIds = []; member(e, 'SD-3').triggers.pop(); }), 'PUBLICATION_EVIDENCE_INVALID', 'names no safety directive');
    expectRejected(scenario((e) => { e.limitations.entries = []; e.limitations.translatedTextExecuted = true; }), 'PUBLICATION_EVIDENCE_INVALID', 'has 0 limitation entries');
  });

  it('allows false-positive only through a named, valid FAIL resolution', () => {
    expectRejected(scenario((e) => { withFailResolution(e); e.findings[2].disposition.failResolutionId = 'FR-9'; }), 'PUBLICATION_EVIDENCE_INVALID', 'not a recorded FAIL resolution');
    expectRejected(scenario((e) => { withFailResolution(e); e.aiReview.failResolutions[0].findingIds = []; }), 'PUBLICATION_EVIDENCE_INVALID', 'does not name it');
    expectRejected(scenario((e) => { withFailResolution(e); e.findings[2].identifiedBy = 'maintainer'; }), 'PUBLICATION_EVIDENCE_INVALID');
  });
});

describe('gate revision 2: limitations', () => {
  it('requires explicit human acceptance of a safety-relevant contract limitation', () => {
    expectRejected(scenario((e) => { withContractLimitation(e); e.limitations.entries[1].acceptance = { status: 'pending' }; }), 'UNRESOLVED_PUBLICATION_FINDING', 'has no human acceptance');
  });

  it('requires a human PASS on every compensating directive', () => {
    expectRejected(scenario((e) => {
      withContractLimitation(e);
      e.humanSafetyReview.results[0] = humanResult('SD-1', 'NEEDS_CLARIFICATION');
    }), 'PUBLICATION_GATE_FAILED', 'the human result for SD-1 is NEEDS_CLARIFICATION');
    expectRejected(scenario((e) => {
      withContractLimitation(e);
      e.limitations.entries[1].mitigatingControls.compensatingDirectiveIds = ['SD-4', 'SD-9'];
      member(e, 'SD-1').triggers.pop();
      member(e, 'SD-4').triggers.push({ type: 'contract-limitation-coverage', findingId: 'F-3' });
    }), 'PUBLICATION_EVIDENCE_INVALID', 'references safety directive SD-9');
  });

  it('never changes the impact or the class of the finding a limitation tracks', () => {
    expectRejected(scenario((e) => { withContractLimitation(e); e.limitations.entries[1].impact = 'isolation'; }), 'PUBLICATION_EVIDENCE_INVALID', 'never changes the impact');
    expectRejected(scenario((e) => { withContractLimitation(e); e.limitations.entries[1].findingId = 'F-9'; }), 'PUBLICATION_EVIDENCE_INVALID', 'names a finding that is not in the findings list');
  });

  it('never reads a not-a-defect test-coverage limitation as proof of safety', () => {
    // The disclosed limitation neither removes the human-review requirement nor replaces a missing result.
    expectRejected(scenario((e) => {
      e.limitations.entries[0].mitigatingControls.compensatingDirectiveIds = ['SD-4'];
      e.humanSafetyReview.results.pop();
    }), 'PUBLICATION_GATE_FAILED', 'SD-4 is in the human-review set but has no human result');
    // Unexecuted translated text must stay disclosed.
    expectRejected(scenario((e) => { e.limitations.entries = []; e.findings.pop(); }), 'PUBLICATION_EVIDENCE_INVALID');
  });
});

describe('gate revision 2: AI FAIL', () => {
  it('blocks an unresolved AI FAIL even with a human PASS on the directive', () => {
    const result = expectRejected(scenario((e) => {
      withFailResolution(e);
      e.aiReview.failResolutions = [];
      e.aiReview.passes.pop();
      e.findings[2].disposition = { disposition: 'fixed', resolution: { repository: 'devops-engineer-roadmap', commit: COMMIT }, decision: decision() };
      member(e, 'SD-1').triggers.push({ type: 'corrected-blocking-finding', findingId: 'F-5' });
    }), 'PUBLICATION_GATE_FAILED', 'AI pass pass-1 returns FAIL for SD-1 and the FAIL is unresolved');
    expect(result.errors.some(({ message }) => message.includes('human result for SD-1'))).toBe(false);
  });

  it('keeps publication blocked when the new assessment returns FAIL', () => {
    expectRejected(scenario((e) => {
      withFailResolution(e);
      e.aiReview.passes[2].results[0].result = 'FAIL';
    }), 'PUBLICATION_GATE_FAILED', 'reassessment pass pass-3 returns FAIL');
  });

  it('requires the reassessment to be a new, independent, later assessment followed by the human decision', () => {
    expectRejected(scenario((e) => { withFailResolution(e); e.aiReview.passes[2].evaluator.sessionId = 'session-1'; }), 'PUBLICATION_EVIDENCE_INVALID', 'is not a new independent assessment');
    expectRejected(scenario((e) => { withFailResolution(e); e.aiReview.passes[2].evaluator.participatedInTranslation = true; }), 'PUBLICATION_EVIDENCE_INVALID', 'is not a new independent assessment');
    expectRejected(scenario((e) => { withFailResolution(e); e.aiReview.passes[2].results[0].reviewedAt = '2026-01-11T08:00:00Z'; }), 'PUBLICATION_EVIDENCE_INVALID', 'is not recorded after the failed pass');
    expectRejected(scenario((e) => {
      withFailResolution(e);
      e.aiReview.passes[2].results[0].reviewedAt = '2026-01-12T15:00:00Z';
      e.aiReview.failResolutions[0].decision.decidedAt = '2026-01-11';
    }), 'PUBLICATION_EVIDENCE_INVALID', 'before reassessment pass pass-3');
    expectRejected(scenario((e) => { withFailResolution(e); e.aiReview.failResolutions[0].failedPassIds = ['pass-2']; }), 'PUBLICATION_EVIDENCE_INVALID', 'not an assessment pass that returned FAIL');
  });

  it('offers no override: a reassessment pass outside a resolution or a FAIL in another pass is never resolved', () => {
    expectRejected(scenario((e) => {
      withFailResolution(e);
      e.aiReview.passes.push(aiPass('pass-4', 'family-d', 'session-4', [aiResult('SD-1', 'PASS', true, [], '2026-01-11T16:00:00Z')], 'false-positive-reassessment'));
    }), 'PUBLICATION_EVIDENCE_INVALID', 'no FAIL resolution names');
    expectRejected(scenario((e) => {
      withFailResolution(e);
      e.aiReview.passes[1].results[1] = aiResult('SD-2', 'FAIL', true);
      member(e, 'SD-2').triggers.push({ type: 'ai-clarification-or-fail' }, { type: 'ai-disagreement' });
      e.aiReview.passes[0].results[1].humanEscalationRequired = true;
    }), 'PUBLICATION_GATE_FAILED', 'AI pass pass-2 returns FAIL for SD-2');
  });
});

describe('gate revision 2: repository integration', () => {
  const cli = fileURLToPath(new URL('../scripts/validate-curriculum-cli.ts', import.meta.url));
  function repository(evidence: Fixture) {
    const overlay = overlayV2();
    const text = json(evidence);
    overlay.publication.evidence.hash = publicationEvidenceHash(text);
    return workspace({
      'curriculum/manifest.json': json({ schemaVersion: 1, curriculumVersion: '9.8.7' }),
      'curriculum/competencies/a.json': json(competency('a')),
      'curriculum/tracks/foundations.json': json({ id: 'foundations', title: 'Synthetic track', competencyIds: ['a'] }),
      'docs/modules/a.md': ENGLISH,
      'docs/locales/pt-BR/modules/a.md': TRANSLATED,
      [OVERLAY_PATH]: json(overlay),
      [EVIDENCE_PATH]: text,
    });
  }
  const run = (root: string, ...flags: string[]) => spawnSync(process.execPath, [cli, root, ...flags], { encoding: 'utf8' });

  it('validates synthetic gate revision 2 evidence end to end and fails it closed when a review is missing', () => {
    const accepted = run(repository(evidenceV2()), '--strict-translations');
    expect(accepted.stderr).not.toMatch(/^- \[/m);
    expect(accepted.status).toBe(0);
    expect(accepted.stdout).toContain('modules 1 publishable, 1 draft, 0 outdated, 0 missing');

    const evidence = evidenceV2();
    evidence.humanSafetyReview.results.pop();
    for (const flags of [[], ['--strict-translations']]) {
      const rejected = run(repository(evidence), ...flags);
      expect(rejected.status).toBe(1);
      expect(rejected.stderr).toContain(`[PUBLICATION_GATE_FAILED] ${EVIDENCE_PATH}`);
    }
  });
});
