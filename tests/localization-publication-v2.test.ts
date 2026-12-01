import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { moduleSourceHash, moduleTranslationHash, publicationEvidenceHash } from '../scripts/localization-hash.js';
import { parseMarkdown } from '../scripts/markdown-references.js';
import {
  CONSUMER_REPORT_CHECKS, CONSUMER_REPOSITORY, LOCALIZATION_HASH_VECTORS, PRODUCER_CHECKOUT_VARIABLE, PRODUCER_REPOSITORY, artifactHash, artifactPathProblem,
  consumerRenderedHeadings, consumerVerificationCommand, resolvePublicationArtifact, type ConsumerReportCheckId,
} from '../scripts/consumer-verification-report.js';
import { MAX_BASELINE_REVISION_DEPTH, MAX_SUPERSESSION_DEPTH, historicalBaselinePath } from '../scripts/publication-history.js';
import {
  DANGEROUS_COMMAND_RULES, GATE_REVISION_2_MANDATORY_CHECKS, computeInlineCodeDifferences, deriveRiskTier, detectDangerousCommands,
} from '../scripts/publication-gate-revision-2.js';
import {
  validateLocalizationOverlays, type CanonicalModule, type LocalizationCatalog, type PublicationArtifactFile, type PublicationEvidenceFile,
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
/** Synthetic producer and consumer commits of the consumer verification reports. */
const PRODUCER_COMMIT = '1111111111111111111111111111111111111111';
const CONSUMER_COMMIT = '2222222222222222222222222222222222222222';
const ARTIFACTS = 'curriculum/locales/pt-BR/publication/artifacts';
const reportPath = (checkId: string): string => `${ARTIFACTS}/a-${checkId}.json`;
const ENGLISH_PATH = 'docs/modules/a.md';
const TRANSLATION_PATH = 'docs/locales/pt-BR/modules/a.md';
const EVIDENCE_PATH = 'curriculum/locales/pt-BR/publication/a.json';
const BASELINE_PATH = historicalBaselinePath('pt-BR', 'a');
const OVERLAY_PATH = 'curriculum/locales/pt-BR/modules/a.json';
const MAINTAINER = 'synthetic-maintainer';
const APPROVED_AT = '2026-01-13';

const human = (handle = MAINTAINER): Fixture => ({ actorKind: 'human', handle });
const range = (line: number): Fixture => ({ startLine: line, endLine: line });
const decision = (decidedAt = '2026-01-12'): Fixture => ({ decidedBy: human(), decidedAt, rationale: 'Synthetic decision rationale.' });
const LINES: Record<string, number> = { 'SD-1': 9, 'SD-2': 11, 'SD-3': 13, 'SD-4': 5, 'SD-5': 11 };
/** The one detector revision 1 signal of the synthetic translation: `rm -i synthetic.txt` in the fence (line 17). */
const RM_SIGNAL = 'DC1-FRM-12114ADB-1';

const directive = (id: string, category: string, concerns: string[], outcome: string, control: string, riskTier: string): Fixture => ({
  id, category, concerns, riskAssessment: { worstCredibleOutcome: outcome, control, rationale: 'Synthetic risk rationale.' },
  riskTier, sourceLocation: range(LINES[id]!), translationLocation: range(LINES[id]!),
});
const check = (checkId: string): Fixture => ({
  checkId, result: 'pass', performedAt: '2026-01-10T10:00:00Z', sourceHash: SOURCE, translationHash: TRANSLATION,
  verification: GATE_REVISION_2_MANDATORY_CHECKS[checkId as keyof typeof GATE_REVISION_2_MANDATORY_CHECKS] === 'consumer'
    ? {
        type: 'consumer-check', repository: CONSUMER_REPOSITORY, commit: CONSUMER_COMMIT,
        command: consumerVerificationCommand('pt-BR', 'a', checkId as ConsumerReportCheckId),
        // The hash is bound to the serialized report when the scenario is evaluated.
        report: { path: reportPath(checkId), hash: `sha256:${'0'.repeat(64)}` },
      }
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
    automatedValidation: {
      mandatory: Object.keys(GATE_REVISION_2_MANDATORY_CHECKS).map(check), advisory: [], inlineCodeDifferences: [],
      dangerousCommandSignals: { detectorRevision: 1, mappings: [{ signalId: RM_SIGNAL, classification: 'safety-directive', directiveIds: ['SD-2'] }] },
    },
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

/**
 * A synthetic historical baseline (ADR 0001, Amendment 4) for a module translation without history: a
 * person established that no historical findings and no earlier evidence exist.
 */
function noHistoryBaseline(): Fixture {
  return {
    baselineVersion: 1, kind: 'historical-baseline', module: { locale: 'pt-BR', id: 'a' },
    decision: { ...decision('2026-01-09'), rationale: 'Synthetic: no earlier assessment of this module translation exists.' },
    applicability: { status: 'no-historical-findings' }, evidenceContinuity: { status: 'first-evidence' }, revision: { type: 'initial' },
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

/**
 * A synthetic consumer verification report, as the consumer would produce it for the bound files at
 * PRODUCER_COMMIT. The rendered heading IDs stand in for the consumer's renderer: the lesson body
 * without the module H1, which the consumer removes, with renderer slug numbering (section 14).
 */
const renderedIds = (translation: string): string[] => consumerRenderedHeadings(translation).headings.map(({ id }) => id);
function consumerReport(checkId: string, translation = TRANSLATED, translationHash = TRANSLATION): Fixture {
  return {
    reportVersion: 1, kind: 'consumer-verification-report', checkId,
    producer: { repository: PRODUCER_REPOSITORY, commit: PRODUCER_COMMIT },
    consumer: { repository: CONSUMER_REPOSITORY, commit: CONSUMER_COMMIT },
    module: { locale: 'pt-BR', id: 'a' }, sourceHash: SOURCE, translationHash,
    command: { text: consumerVerificationCommand('pt-BR', 'a', checkId as ConsumerReportCheckId), exitCode: 0 },
    generatedAt: '2026-01-10T10:00:00Z',
    supported: { gateRevisions: [1, 2], evidenceVersions: [1, 2], localizationVersions: [1, 2] },
    hashVectors: LOCALIZATION_HASH_VECTORS.map(({ vectorId, input }) => ({
      vectorId, inputBase64: Buffer.from(input, 'utf8').toString('base64'), hash: moduleTranslationHash(input),
    })),
    ...(checkId === 'consumer-rendered-anchors' ? { renderedHeadingIds: renderedIds(translation) } : {}),
  };
}

interface Scenario {
  overlay: Fixture; evidence: Fixture; english: string; translation: string; bindEvidence: boolean; includeEvidence: boolean;
  /** Consumer verification reports by check ID; a string is written as is. */
  reports: Record<string, Fixture | string>;
  /** Bind each consumer check reference to the hash of its serialized report. */
  bindReports: boolean;
  includeReports: boolean;
  /** Producer Git history available: PRODUCER_COMMIT contains the scenario's English and translated files. */
  producerHistory: boolean;
  /** Files at PRODUCER_COMMIT when they differ from the scenario's current files. */
  producerFiles?: Record<string, string>;
  /**
   * Further publication artifacts (historical registers, superseded evidence, historical sources) by
   * path; an object is serialized as JSON. Every `{ path, hash }` reference to one of them, in the
   * evidence or in another artifact, is bound to its serialized bytes before evaluation.
   */
  artifacts?: Record<string, Fixture | string>;
  /** Bytes that replace an artifact after binding: a modification after it was referenced. */
  tamper?: Record<string, string>;
  /**
   * The historical baseline at BASELINE_PATH (ADR 0001, Amendment 4); a string is written as is and
   * undefined writes no baseline. Its artifact references are bound like the evidence's.
   */
  baseline: Fixture | string | undefined;
}

/** Bind every `{ path, hash }` reference in `root` to the serialized artifacts; a cyclic reference is left unbound. */
function bindArtifacts(root: Fixture, artifacts: Record<string, Fixture | string>): Map<string, string> {
  const texts = new Map<string, string>();
  const inProgress = new Set<string>();
  const textOf = (path: string): string => {
    if (!texts.has(path)) {
      const value = artifacts[path]!;
      if (typeof value !== 'string') {
        inProgress.add(path);
        bind(value);
        inProgress.delete(path);
      }
      texts.set(path, typeof value === 'string' ? value : json(value));
    }
    return texts.get(path)!;
  };
  const bind = (node: unknown): void => {
    if (Array.isArray(node)) { for (const item of node) bind(item); return; }
    if (node === null || typeof node !== 'object') return;
    const record = node as Fixture;
    if (typeof record.path === 'string' && typeof record.hash === 'string' && artifacts[record.path] !== undefined && !inProgress.has(record.path)) {
      record.hash = artifactHash(new TextEncoder().encode(textOf(record.path)));
    }
    for (const value of Object.values(record)) bind(value);
  };
  bind(root);
  for (const path of Object.keys(artifacts)) textOf(path);
  return texts;
}
const reportsFor = (translation = TRANSLATED, translationHash = TRANSLATION): Record<string, Fixture> =>
  Object.fromEntries(CONSUMER_REPORT_CHECKS.map((checkId) => [checkId, consumerReport(checkId, translation, translationHash)]));
const scenario = (edit: (e: Fixture) => void = () => {}): Scenario => {
  const evidence = evidenceV2();
  edit(evidence);
  return {
    overlay: overlayV2(), evidence, english: ENGLISH, translation: TRANSLATED, bindEvidence: true, includeEvidence: true,
    reports: reportsFor(), bindReports: true, includeReports: true, producerHistory: true,
    baseline: noHistoryBaseline(),
  };
};

/** New content with every record, evidence and result hash rebound to it: a fresh assessment of the new files. */
function rebindTranslation(s: Scenario, translation: string): Scenario {
  const next = moduleTranslationHash(translation);
  return {
    ...s, translation,
    overlay: JSON.parse(JSON.stringify(s.overlay).replaceAll(TRANSLATION, next)),
    evidence: JSON.parse(JSON.stringify(s.evidence).replaceAll(TRANSLATION, next)),
    reports: reportsFor(translation, next),
  };
}

function evaluate(s: Scenario, strict = true) {
  const artifacts: PublicationArtifactFile[] = [];
  for (const check of (s.evidence.automatedValidation?.mandatory ?? []) as Fixture[]) {
    const report = s.reports[check.checkId];
    if (report === undefined || check.verification?.report === undefined) continue;
    const bytes = new TextEncoder().encode(typeof report === 'string' ? report : json(report));
    if (s.bindReports) check.verification.report.hash = artifactHash(bytes);
    if (s.includeReports) artifacts.push({ file: check.verification.report.path, bytes });
  }
  for (const [file, text] of bindArtifacts([s.evidence, s.baseline], s.artifacts ?? {})) {
    artifacts.push({ file, bytes: new TextEncoder().encode(s.tamper?.[file] ?? text) });
  }
  const baselines = s.baseline === undefined ? [] : [{
    file: BASELINE_PATH, locale: 'pt-BR', id: 'a', text: typeof s.baseline === 'string' ? s.baseline : json(s.baseline),
  }];
  const text = json(s.evidence);
  if (s.bindEvidence) s.overlay.publication.evidence.hash = publicationEvidenceHash(text);
  const evidence: PublicationEvidenceFile[] = s.includeEvidence ? [{ file: EVIDENCE_PATH, locale: 'pt-BR', id: 'a', text }] : [];
  const history: Record<string, string> = s.producerFiles ?? { [ENGLISH_PATH]: s.english, [TRANSLATION_PATH]: s.translation };
  const readProducerFile = (commit: string, path: string): Uint8Array | undefined =>
    commit === PRODUCER_COMMIT && history[path] !== undefined ? new TextEncoder().encode(history[path]) : undefined;
  return validateLocalizationOverlays(
    [{ file: OVERLAY_PATH, directoryLocale: 'pt-BR', directoryKind: 'module', fileId: 'a', data: s.overlay }],
    { ...CATALOG, modules: [{ ...CANONICAL, markdown: s.english }] },
    { strictTranslations: strict, ...(s.producerHistory ? { readProducerFile } : {}) },
    [{ file: TRANSLATION_PATH, locale: 'pt-BR', id: 'a', content: s.translation }], evidence, artifacts, baselines,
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

  it('reads inline code spans with the canonical Markdown reader, outside fences', () => {
    expect(parseMarkdown('a `x` and ``y`z``\n```\n`not code`\n```\n').inlineCode).toEqual([{ text: '`x`', line: 1 }, { text: '``y`z``', line: 1 }]);
    expect(computeInlineCodeDifferences(ENGLISH, TRANSLATED)).toEqual([]);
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

  it('accepts a directive range and a maintainer-added content-changed reason without reusing any result', () => {
    expectPublishable(scenario((e) => {
      member(e, 'SD-4').triggers.push({ type: 'content-changed', previousAssessment: ARTIFACT });
      // The advisory count agrees with the detector: one signal.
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

  it('requires consumer-produced checks to reference a consumer check with its report', () => {
    // The schema requires a consumer check with a hash-bound report for both consumer-produced checks.
    for (const checkId of CONSUMER_REPORT_CHECKS) {
      expectRejected(scenario((e) => {
        e.automatedValidation.mandatory.find((c: Fixture) => c.checkId === checkId).verification = { type: 'producer-command', command: 'npm test' };
      }), 'PUBLICATION_EVIDENCE_INVALID', 'publicationEvidenceV2');
      expectRejected(scenario((e) => {
        delete e.automatedValidation.mandatory.find((c: Fixture) => c.checkId === checkId).verification.report;
      }), 'PUBLICATION_EVIDENCE_INVALID', 'publicationEvidenceV2');
    }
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

// ---- Inline code differences and dangerous-command signals (L04-D8D) ------------------------

/** New English and translated content with every hash rebound: a fresh assessment of both files. */
function rebindFiles(s: Scenario, english: string, translation: string): Scenario {
  const source = moduleSourceHash(english);
  const target = moduleTranslationHash(translation);
  const swap = (value: Fixture): Fixture => JSON.parse(JSON.stringify(value).replaceAll(SOURCE, source).replaceAll(TRANSLATION, target));
  const reports = Object.fromEntries(Object.entries(reportsFor(translation, target)).map(([checkId, report]) => [checkId, swap(report)]));
  return { ...s, english, translation, overlay: swap(s.overlay), evidence: swap(s.evidence), reports };
}
const lines = (text: string): string[] => text.split('\n');
const withLine = (text: string, line: number, value: string): string => lines(text).map((current, index) => (index === line - 1 ? value : current)).join('\n');
const inlineMapping = (differenceId: string, findingId: string, directiveIds: string[] = []): Fixture => ({ differenceId, findingId, directiveIds });
const located = (f: Fixture, translationLines: number[], sourceLines: number[] = []): Fixture => ({
  ...f, locations: { source: sourceLines.map(range), translation: translationLines.map(range) },
});
const parityCheckFails = '"inline-code-parity" is recorded as pass, but the validator\'s recomputation fails';
const coverageCheckFails = '"safety-directive-coverage" is recorded as pass, but the validator\'s recomputation fails';

/** The extra STOP note of the TFO pilot, reproduced synthetically: a translator's note added on line 2. */
const NOTE = '*Nota: as mensagens `STOP: …` dos blocos de código permanecem em inglês.*';
const NOTED = withLine(TRANSLATED, 2, NOTE);
const NOTE_DIFFERENCE = 'IC-S1-ADDED-AF98DB67-1';
/** A dangerous command added only in the translation, inside SD-2 (line 11). */
const DANGEROUS = withLine(TRANSLATED, 11, 'Exclua apenas `synthetic.txt` dentro do diretório do laboratório (`rm -rf ./synthetic`).');
const DANGEROUS_DIFFERENCE = computeInlineCodeDifferences(ENGLISH, DANGEROUS)![0]!.id;
const DANGEROUS_SIGNAL = detectDangerousCommands(DANGEROUS).find(({ rule }) => rule === 'recursive-or-forced-deletion')!.id;

/** An inventory directive on line 11 that no trigger puts in the human-review set. */
function withUnreviewedDirective(e: Fixture): void {
  e.safetyDirectives.push(directive('SD-5', 'warning', [], 'recoverable-lab-state', 'indirect', 'standard'));
  for (const pass of e.aiReview.passes) if (pass.purpose === 'assessment') pass.results.push(aiResult('SD-5'));
}

/** An accepted safety-impact contract-imposed limitation on SD-2, compensated by SD-2 (human PASS). */
function withCleanupLimitation(e: Fixture): void {
  e.findings.push(finding('F-8', 'contract-imposed-limitation', 'cleanup-scope', 'maintainer', ['SD-2'], { disposition: 'recorded-as-limitation' }));
  e.limitations.entries.push({
    category: 'contract-imposed', findingId: 'F-8', impact: 'cleanup-scope', contractRule: 'Synthetic contract rule.',
    rationale: 'Synthetic rationale.', mitigatingControls: { description: 'Synthetic: SD-2 carries the cleanup scope.', compensatingDirectiveIds: ['SD-2'] },
    verification: [{ type: 'artifact', artifact: ARTIFACT }],
    acceptance: { status: 'accepted', acceptedBy: human(), acceptedAt: '2026-01-12', rationale: 'Synthetic acceptance.' },
  });
  member(e, 'SD-2').triggers.push({ type: 'contract-limitation-coverage', findingId: 'F-8' });
}

describe('gate revision 2: inline code difference identification', () => {
  const doc = (...body: string[]): string => ['# Title', '', '## Section', '', ...body, ''].join('\n');

  it('assigns stable, deterministic identifiers that depend only on the two files', () => {
    const first = computeInlineCodeDifferences(ENGLISH, NOTED);
    expect(first).toEqual([{ id: NOTE_DIFFERENCE, kind: 'ADDED', section: 1, text: '`STOP: …`', translationLine: 2, commandRelated: false }]);
    expect(computeInlineCodeDifferences(ENGLISH, NOTED)).toEqual(first);
    // The identifier names the section, not the line: moving the note within a section keeps it.
    const at = (line: number): string => computeInlineCodeDifferences(ENGLISH, withLine(TRANSLATED, line, NOTE))![0]!.id;
    expect(at(4)).toBe('IC-S2-ADDED-AF98DB67-1');
    expect(at(6)).toBe(at(4));
    for (const { id } of [...first!, ...computeInlineCodeDifferences(doc('`a` `b`'), doc('`b` `c` `a`'))!]) {
      expect(id).toMatch(/^IC-S[0-9]{1,4}-(?:MISSING|ADDED|REORDERED)-[0-9A-F]{8}-[1-9][0-9]{0,3}$/);
    }
  });

  it('distinguishes repeated spans by occurrence', () => {
    const missing = computeInlineCodeDifferences(doc('`x` and `x` and `y`'), doc('`x` and `y`'))!;
    expect(missing).toHaveLength(1);
    expect(missing[0]).toMatchObject({ kind: 'MISSING', text: '`x`', sourceLine: 5 });
    expect(missing[0]!.id).toMatch(/-2$/);
    const added = computeInlineCodeDifferences(doc('`x`'), doc('`x` `x` `x`'))!;
    expect(added.map(({ kind }) => kind)).toEqual(['ADDED', 'ADDED']);
    expect(new Set(added.map(({ id }) => id)).size).toBe(2);
    expect(added.map(({ id }) => id.at(-1))).toEqual(['2', '3']);
  });

  it('detects missing, additional and reordered spans individually', () => {
    expect(computeInlineCodeDifferences(doc('`a` `b`'), doc('`b` `a`'))!.map(({ kind, text }) => [kind, text])).toEqual([['REORDERED', '`a`']]);
    expect(computeInlineCodeDifferences(doc('`a` `b` `c`'), doc('`a` `d` `c`'))!.map(({ kind, text }) => [kind, text])).toEqual([['MISSING', '`b`'], ['ADDED', '`d`']]);
    // A span moved to another section is a MISSING and an ADDED difference, never a match.
    const moved = computeInlineCodeDifferences(ENGLISH, TRANSLATED.replace('execute `echo`', 'execute echo').replace('PARE se', 'PARE `echo` se'))!;
    expect(moved.map(({ kind, section }) => [kind, section])).toEqual([['MISSING', 2], ['ADDED', 3]]);
    expect(computeInlineCodeDifferences(ENGLISH, TRANSLATED.replace('## Passos', 'Passos'))).toBeUndefined();
  });

  it('marks differences that name a command or a redirection as command-related, even as mentions', () => {
    const related = (span: string): boolean => computeInlineCodeDifferences(doc('text'), doc(`text ${span}`))![0]!.commandRelated;
    for (const span of ['`rm -rf ./x`', '`rm`', '`sudo`', '`chmod`', '`>`', '`>|`', '`cp -i a b`']) expect(related(span), span).toBe(true);
    for (const span of ['`STOP: …`', '`synthetic.txt`', '`echo`', '`>>`', '`pwd -P`']) expect(related(span), span).toBe(false);
  });
});

describe('gate revision 2: inline code difference justification', () => {
  const noted = (edit: (e: Fixture) => void): Scenario => rebindTranslation(scenario(edit), NOTED);
  const noteFinding = (disposition: Fixture = { disposition: 'accepted', decision: decision() }, impact = 'editorial'): Fixture =>
    located(finding('F-6', 'translation', impact, 'automated-validation', [], disposition), [2]);

  it('accepts the extra STOP note only with an explicit mapping to a finding located on it', () => {
    expectPublishable(noted((e) => {
      e.findings.push(noteFinding());
      e.automatedValidation.inlineCodeDifferences = [inlineMapping(NOTE_DIFFERENCE, 'F-6')];
    }));
  });

  it('validates deterministically across repeated runs', () => {
    const s = noted((e) => { e.automatedValidation.inlineCodeDifferences = [inlineMapping(NOTE_DIFFERENCE, 'F-1')]; });
    expect(evaluate(structuredClone(s)).errors).toEqual(evaluate(structuredClone(s)).errors);
  });

  it('rejects a difference without a mapping, and a finding reference on the check alone', () => {
    expectRejected(noted(() => {}), 'PUBLICATION_EVIDENCE_INVALID', `inline code difference ${NOTE_DIFFERENCE} (ADDED \`STOP: …\` at translated line 2) has no mapping`);
    // The former broad exception: a dispositioned finding listed on the check no longer justifies anything.
    const broad = expectRejected(noted((e) => {
      e.findings.push(noteFinding());
      e.automatedValidation.mandatory.find(({ checkId }: Fixture) => checkId === 'inline-code-parity').findingIds = ['F-6'];
    }), 'PUBLICATION_GATE_FAILED', parityCheckFails);
    expect(messages(broad.errors)).toContain('has no mapping');
  });

  it('rejects extra and duplicate mappings', () => {
    expectRejected(scenario((e) => { e.automatedValidation.inlineCodeDifferences = [inlineMapping('IC-S1-ADDED-00000000-1', 'F-1')]; }), 'PUBLICATION_EVIDENCE_INVALID', 'Extra mappings are rejected');
    const duplicate = expectRejected(noted((e) => {
      e.findings.push(noteFinding());
      e.automatedValidation.inlineCodeDifferences = [inlineMapping(NOTE_DIFFERENCE, 'F-6'), inlineMapping(NOTE_DIFFERENCE, 'F-6')];
    }), 'PUBLICATION_EVIDENCE_INVALID', `inline code difference mapping for ${NOTE_DIFFERENCE} is listed more than once`);
    expect(messages(duplicate.errors)).toContain(parityCheckFails);
    expectRejected(noted((e) => { e.automatedValidation.inlineCodeDifferences = [inlineMapping(NOTE_DIFFERENCE, 'F-9')]; }), 'PUBLICATION_EVIDENCE_INVALID', 'references finding F-9');
  });

  it('rejects an unrelated finding, by location and by directive', () => {
    // F-1 is a dispositioned editorial finding about SD-4 (line 5): unrelated to the note on line 2.
    const result = expectRejected(noted((e) => { e.automatedValidation.inlineCodeDifferences = [inlineMapping(NOTE_DIFFERENCE, 'F-1')]; }), 'PUBLICATION_EVIDENCE_INVALID', 'which is unrelated to it');
    expect(messages(result.errors)).toContain(parityCheckFails);
    expectRejected(noted((e) => {
      e.findings.push(located(finding('F-6', 'translation', 'editorial', 'automated-validation', [], { disposition: 'accepted', decision: decision() }), [9]));
      e.automatedValidation.inlineCodeDifferences = [inlineMapping(NOTE_DIFFERENCE, 'F-6')];
    }), 'PUBLICATION_EVIDENCE_INVALID', 'which is unrelated to it');
    // A directive that does not contain the difference is not an affected directive.
    expectRejected(noted((e) => {
      e.findings.push({ ...noteFinding(), directiveIds: ['SD-4'] });
      e.automatedValidation.inlineCodeDifferences = [inlineMapping(NOTE_DIFFERENCE, 'F-6', ['SD-4'])];
    }), 'PUBLICATION_EVIDENCE_INVALID', 'whose locations do not contain the difference');
    // A mapped directive the finding does not reference.
    expectRejected(rebindTranslation(scenario((e) => {
      e.findings.push(located(finding('F-6', 'translation', 'editorial', 'automated-validation', [], { disposition: 'accepted', decision: decision() }), [9]));
      e.automatedValidation.inlineCodeDifferences = [inlineMapping(computeInlineCodeDifferences(ENGLISH, withLine(TRANSLATED, 9, 'PARE (`STOP`) se o diretório sintético não estiver vazio.'))![0]!.id, 'F-6', ['SD-1'])];
    }), withLine(TRANSLATED, 9, 'PARE (`STOP`) se o diretório sintético não estiver vazio.')), 'PUBLICATION_EVIDENCE_INVALID', 'which finding F-6 does not reference');
  });

  it('accepts relevance through a referenced directive that contains the difference', () => {
    const changed = withLine(TRANSLATED, 9, 'PARE (`STOP`) se o diretório sintético não estiver vazio.');
    expectPublishable(rebindTranslation(scenario((e) => {
      e.findings.push(finding('F-6', 'translation', 'editorial', 'automated-validation', ['SD-1'], { disposition: 'accepted', decision: decision() }));
      e.automatedValidation.inlineCodeDifferences = [inlineMapping(computeInlineCodeDifferences(ENGLISH, changed)![0]!.id, 'F-6', ['SD-1'])];
    }), changed));
  });

  it('rejects a finding that is open, fixed, a false positive, a consumer finding or a test-coverage limitation', () => {
    const map = (e: Fixture): void => { e.automatedValidation.inlineCodeDifferences = [inlineMapping(NOTE_DIFFERENCE, 'F-6')]; };
    expectRejected(noted((e) => { e.findings.push(noteFinding({ disposition: 'open' })); map(e); }), 'PUBLICATION_EVIDENCE_INVALID', 'which is open');
    expectRejected(noted((e) => {
      e.findings.push(noteFinding({ disposition: 'fixed', resolution: { repository: 'devops-engineer-roadmap', commit: COMMIT }, decision: decision() }));
      map(e);
    }), 'PUBLICATION_EVIDENCE_INVALID', 'which is marked fixed, but the difference is still present');
    expectRejected(noted((e) => {
      e.findings.push(located(finding('F-6', 'consumer-implementation', 'editorial', 'maintainer', [], {
        disposition: 'consumer-resolved', resolution: { repository: 'synthetic-consumer', commit: COMMIT, verification: { type: 'consumer-check', repository: 'synthetic-consumer', commit: COMMIT, command: 'npm test' } }, decision: decision(),
      }), [2]));
      map(e);
    }), 'PUBLICATION_EVIDENCE_INVALID', 'A consumer change never justifies');
    expectRejected(noted((e) => {
      e.findings[1] = located(e.findings[1], [2]);
      e.automatedValidation.inlineCodeDifferences = [inlineMapping(NOTE_DIFFERENCE, 'F-2')];
    }), 'PUBLICATION_EVIDENCE_INVALID', 'asserts no defect and cannot justify a content difference');
  });

  it('rejects a false-positive finding while the difference remains present', () => {
    const changed = withLine(TRANSLATED, 9, 'PARE (`STOP`) se o diretório sintético não estiver vazio.');
    expectRejected(rebindTranslation(scenario((e) => {
      withFailResolution(e);
      e.automatedValidation.inlineCodeDifferences = [inlineMapping(computeInlineCodeDifferences(ENGLISH, changed)![0]!.id, 'F-5', ['SD-1'])];
    }), changed), 'PUBLICATION_EVIDENCE_INVALID', 'withdrawn as a false positive, but the difference is still present');
  });

  it('rejects locations of a finding outside the bound files', () => {
    expectRejected(noted((e) => {
      e.findings.push(located(noteFinding(), [999]));
      e.automatedValidation.inlineCodeDifferences = [inlineMapping(NOTE_DIFFERENCE, 'F-6')];
    }), 'PUBLICATION_EVIDENCE_INVALID', 'finding F-6 translated location lines 999-999 are missing');
  });
});

describe('gate revision 2: command-related inline code differences', () => {
  const dangerous = (edit: (e: Fixture) => void): Scenario => rebindTranslation(scenario((e) => {
    e.automatedValidation.dangerousCommandSignals.mappings.push({ signalId: DANGEROUS_SIGNAL, classification: 'safety-directive', directiveIds: ['SD-2'] });
    edit(e);
  }), DANGEROUS);

  it('accepts a command-related difference only with a safety-impact finding and human-reviewed covering directives', () => {
    expect(computeInlineCodeDifferences(ENGLISH, DANGEROUS)).toMatchObject([{ kind: 'ADDED', text: '`rm -rf ./synthetic`', commandRelated: true }]);
    expectPublishable(dangerous((e) => {
      withCleanupLimitation(e);
      e.automatedValidation.inlineCodeDifferences = [inlineMapping(DANGEROUS_DIFFERENCE, 'F-8', ['SD-2'])];
    }));
  });

  it('never lets an unrelated editorial finding justify a dangerous inline code difference', () => {
    const result = expectRejected(dangerous((e) => { e.automatedValidation.inlineCodeDifferences = [inlineMapping(DANGEROUS_DIFFERENCE, 'F-1')]; }), 'PUBLICATION_EVIDENCE_INVALID', 'which is unrelated to it');
    expect(messages(result.errors)).toContain('An editorial finding never justifies a command-related difference');
    expect(messages(result.errors)).toContain(parityCheckFails);
  });

  it('never lets an editorial finding justify it either, even when located on it', () => {
    const result = expectRejected(dangerous((e) => {
      e.findings.push(finding('F-6', 'translation', 'editorial', 'automated-validation', ['SD-2'], { disposition: 'accepted', decision: decision() }));
      e.automatedValidation.inlineCodeDifferences = [inlineMapping(DANGEROUS_DIFFERENCE, 'F-6', ['SD-2'])];
    }), 'PUBLICATION_EVIDENCE_INVALID', 'has impact "editorial". An editorial finding never justifies a command-related difference');
    expect(messages(result.errors)).not.toContain('which is unrelated to it');
  });

  it('requires explicit safety coverage: a finding reference alone is not proof of safety', () => {
    expectRejected(dangerous((e) => {
      withCleanupLimitation(e);
      e.automatedValidation.inlineCodeDifferences = [inlineMapping(DANGEROUS_DIFFERENCE, 'F-8')];
    }), 'PUBLICATION_EVIDENCE_INVALID', 'names no safety directive');
  });

  it('requires every covering directive to be in the human-review set', () => {
    expectRejected(dangerous((e) => {
      withUnreviewedDirective(e);
      withCleanupLimitation(e);
      e.findings.find(({ id }: Fixture) => id === 'F-8').directiveIds = ['SD-2', 'SD-5'];
      e.automatedValidation.inlineCodeDifferences = [inlineMapping(DANGEROUS_DIFFERENCE, 'F-8', ['SD-2', 'SD-5'])];
    }), 'PUBLICATION_GATE_FAILED', 'is covered by safety directive SD-5, which is not in the human-review set');
  });
});

describe('gate revision 2: dangerous-command detector revision 1', () => {
  const fence = (info: string, ...body: string[]): string => ['# Title', '', `\`\`\`${info}`, ...body, '```', ''].join('\n');
  const rulesOf = (text: string): string[] => detectDangerousCommands(text).map(({ rule }) => rule);

  it('detects every rule in executable shell code', () => {
    const cases: [string, string[]][] = [
      ['rm -rf ./lab', ['recursive-or-forced-deletion']],
      ['rm -f ./x', ['recursive-or-forced-deletion']],
      ['rm --recursive ./lab', ['recursive-or-forced-deletion']],
      ['find ./lab -name x -delete', ['recursive-or-forced-deletion']],
      ['find . -exec rm {} \\;', ['recursive-or-forced-deletion']],
      ['rsync -a --delete a/ b/', ['recursive-or-forced-deletion']],
      ['rm -i ./x', ['file-removal']],
      ['unlink ./x', ['file-removal']],
      ['rmdir ./work ./backup', ['directory-removal']],
      ['chmod 600 ./x', ['permission-change']],
      ['setfacl -m u:x:r ./x', ['permission-change']],
      ['chown synthetic ./x', ['ownership-change']],
      ['chgrp synthetic ./x', ['ownership-change']],
      ['cp -i a b', ['destructive-overwrite']],
      ['mv a b', ['destructive-overwrite']],
      ['ln -sf a b', ['destructive-overwrite']],
      ['dd if=a of=b', ['destructive-overwrite']],
      ['printf x | tee ./f', ['destructive-overwrite']],
      ['truncate -s 0 ./f', ['destructive-overwrite']],
      ['sudo ls', ['privileged-operation']],
      ['doas ls', ['privileged-operation']],
      ['sudo -u synthetic rm -rf ./x', ['privileged-operation', 'recursive-or-forced-deletion']],
      ["printf '%s\\n' x > './inbox/notes.txt'", ['risky-redirection']],
      ['printf x >| ./f', ['risky-redirection']],
      ['> ./f', ['risky-redirection']],
      ['env X=1 rm ./x', ['file-removal']],
      ['test -e ./x && rmdir ./x || printf no', ['directory-removal']],
      ['if test -d ./d; then rmdir ./d; fi', ['directory-removal']],
      ['echo "$(rm ./x)"', ['file-removal']],
      ['\\rm ./x', ['file-removal']],
      ['/bin/rm -r ./x', ['recursive-or-forced-deletion']],
    ];
    for (const [command, expected] of cases) expect(rulesOf(fence('sh', command)), command).toEqual(expected);
    // Every rule is exercised.
    expect(new Set(cases.flatMap(([, rules]) => rules))).toEqual(new Set(Object.keys(DANGEROUS_COMMAND_RULES)));
  });

  it('does not treat every occurrence of a command name as a signal', () => {
    for (const command of [
      'cp -n a b', 'mv --no-clobber a b', 'printf x >> ./f', 'ls 2>/dev/null', 'ls > /dev/null 2>&1', 'printf x | tee -a ./f', 'ln -s a b',
      "echo 'rm -rf /'", 'echo "sudo rm -rf /"', '# rm -rf ./lab', 'ls # rm -rf ./lab', 'man rm', 'command -v rmdir', 'printf "%s" chmod',
      'umask 077', 'set -C', 'mkdir -p ./lab', 'pwd -P', 'test -n "$lab_root"', 'cd "$lab_root"',
    ]) expect(rulesOf(fence('sh', command)), command).toEqual([]);
  });

  it('distinguishes expected output, transcripts, other languages, heredocs and prose from executable code', () => {
    for (const info of ['text', 'output', 'txt', 'plaintext', 'python', 'json']) expect(rulesOf(fence(info, 'rm -rf ./lab', 'sudo chmod 777 /')), info).toEqual([]);
    expect(rulesOf(fence('console', '$ rm -i ./x', "rm: remove regular file './x'? n", 'sudo: not allowed'))).toEqual(['file-removal']);
    expect(rulesOf(fence('', 'rmdir ./x'))).toEqual(['directory-removal']);
    expect(rulesOf(fence('sh', "cat <<'EOF' > ./notes.txt", 'rm -rf ./lab', 'sudo chmod 777 /', 'EOF', 'rmdir ./x'))).toEqual(['risky-redirection', 'directory-removal']);
    expect(rulesOf(fence('sh', 'rm \\', '  -rf ./lab'))).toEqual(['recursive-or-forced-deletion']);
    expect(rulesOf('# Title\n\nNever run rm -rf or sudo in this lab.\n')).toEqual([]);
    // Inline code: a mention without an operand is explanatory prose; a runnable command is a signal.
    expect(rulesOf('# Title\n\n`rm -i` does not use a Trash; never use `sudo` or `rm -rf`.\n')).toEqual([]);
    expect(rulesOf('# Title\n\nRestore it: `cp -i ./backup/a ./work/a`, then `rm -rf ./x`.\n')).toEqual(['destructive-overwrite', 'recursive-or-forced-deletion']);
    expect(rulesOf("# Title\n\nPrint `echo 'rm -rf ./x'` only.\n")).toEqual([]);
  });

  it('produces deterministic, unique identifiers in document order, distinguishing repeated commands', () => {
    const text = [fence('sh', 'rm -i ./x', 'rm -i ./x', 'sudo rm -rf ./y'), 'Then `rm -i ./x`.', ''].join('\n');
    const signals = detectDangerousCommands(text);
    expect(detectDangerousCommands(text)).toEqual(signals);
    expect(signals.map(({ rule, line, context }) => [rule, line, context])).toEqual([
      ['file-removal', 4, 'fenced-code'], ['file-removal', 5, 'fenced-code'], ['privileged-operation', 6, 'fenced-code'],
      ['recursive-or-forced-deletion', 6, 'fenced-code'], ['file-removal', 9, 'inline-code'],
    ]);
    expect(new Set(signals.map(({ id }) => id)).size).toBe(signals.length);
    expect(signals[0]!.id.replace(/-1$/, '')).toBe(signals[1]!.id.replace(/-2$/, ''));
    expect(signals[4]!.id.slice(0, 16)).not.toBe(signals[0]!.id.slice(0, 16));
    for (const { id } of signals) expect(id).toMatch(/^DC1-(?:RFD|FRM|DRM|PRM|OWN|OVW|PRV|RDR)-[0-9A-F]{8}-[1-9][0-9]{0,3}$/);
    expect(detectDangerousCommands(TRANSLATED).map(({ id }) => id)).toEqual([RM_SIGNAL]);
  });
});

describe('gate revision 2: dangerous-command signal coverage', () => {
  const signals = (e: Fixture): Fixture => e.automatedValidation.dangerousCommandSignals.mappings;
  const notRelevant = (signalId: string, decidedAt = '2026-01-12'): Fixture => ({ signalId, classification: 'not-safety-relevant', decision: decision(decidedAt) });

  it('rejects an unmapped signal through the mandatory safety-directive-coverage check', () => {
    const result = expectRejected(scenario((e) => { e.automatedValidation.dangerousCommandSignals.mappings = []; }), 'PUBLICATION_GATE_FAILED',
      `dangerous-command signal ${RM_SIGNAL} (file-removal, fenced-code on translated line 17: rm -i synthetic.txt) is neither linked`);
    expect(messages(result.errors)).toContain(coverageCheckFails);
  });

  it('rejects references to nonexistent signals and directives, and duplicate mappings', () => {
    expectRejected(scenario((e) => { signals(e).push({ signalId: 'DC1-RFD-00000000-1', classification: 'safety-directive', directiveIds: ['SD-2'] }); }), 'PUBLICATION_EVIDENCE_INVALID', 'names a signal that detector revision 1 does not produce');
    expectRejected(scenario((e) => { signals(e)[0].directiveIds = ['SD-9']; }), 'PUBLICATION_EVIDENCE_INVALID', `dangerous-command signal mapping ${RM_SIGNAL} references safety directive SD-9`);
    const duplicate = expectRejected(scenario((e) => { signals(e).push({ ...signals(e)[0] }); }), 'PUBLICATION_EVIDENCE_INVALID', `dangerous-command signal ${RM_SIGNAL} is mapped more than once`);
    expect(messages(duplicate.errors)).toContain(coverageCheckFails);
    // A signal is invalidated with the content: an edited command yields a new signal identifier.
    expectRejected(rebindTranslation(scenario(), TRANSLATED.replace('rm -i synthetic.txt', 'rm -i other.txt').replace('rm -i synthetic.txt', 'rm -i other.txt')), 'PUBLICATION_EVIDENCE_INVALID', 'does not produce');
  });

  it('accepts a human not-safety-relevant decision for a signal outside every directive', () => {
    expectPublishable(scenario((e) => { e.automatedValidation.dangerousCommandSignals.mappings = [notRelevant(RM_SIGNAL)]; }));
  });

  it('rejects invalid not-safety-relevant decisions', () => {
    // Not a person: an AI actor never records the decision.
    expectRejected(scenario((e) => {
      e.automatedValidation.dangerousCommandSignals.mappings = [{ ...notRelevant(RM_SIGNAL), decision: { ...decision(), decidedBy: { ...e.aiReview.passes[0].evaluator } } }];
    }), 'PUBLICATION_EVIDENCE_INVALID', 'publicationEvidenceV2');
    // Not a real date, or later than the publication decision.
    expectRejected(scenario((e) => { e.automatedValidation.dangerousCommandSignals.mappings = [notRelevant(RM_SIGNAL, '2026-02-30')]; }), 'PUBLICATION_EVIDENCE_INVALID', 'not a real calendar date');
    expectRejected(scenario((e) => { e.automatedValidation.dangerousCommandSignals.mappings = [notRelevant(RM_SIGNAL, '2026-01-20')]; }), 'INVALID_PUBLICATION_RECORD', `precedes dangerous-command signal mapping ${RM_SIGNAL} decidedAt`);
    // Both a directive link and a decision: exactly one classification applies.
    expectRejected(scenario((e) => { Object.assign(signals(e)[0], { decision: decision() }); }), 'PUBLICATION_EVIDENCE_INVALID', 'publicationEvidenceV2');
    // A signal inside a directive's location is safety relevant by the inventory's own data.
    const english = withLine(ENGLISH, 11, 'Delete only `synthetic.txt` (`rm -i synthetic.txt`) inside the lab directory.');
    const translated = withLine(TRANSLATED, 11, 'Exclua apenas `synthetic.txt` (`rm -i synthetic.txt`) dentro do diretório do laboratório.');
    const inline = detectDangerousCommands(translated).find(({ context }) => context === 'inline-code')!;
    expect(inline.line).toBe(11);
    expectRejected(rebindFiles(scenario((e) => { signals(e).push(notRelevant(inline.id)); }), english, translated), 'PUBLICATION_EVIDENCE_INVALID', 'lies inside safety directive SD-2.');
    expectPublishable(rebindFiles(scenario((e) => { signals(e).push({ signalId: inline.id, classification: 'safety-directive', directiveIds: ['SD-2'] }); }), english, translated));
  });

  it('rejects an unknown detector revision and a contradicted advisory count, but keeps detection advisory', () => {
    expectRejected(scenario((e) => { e.automatedValidation.dangerousCommandSignals.detectorRevision = 2; }), 'PUBLICATION_EVIDENCE_INVALID', 'publicationEvidenceV2');
    expectRejected(scenario((e) => {
      e.automatedValidation.advisory.push({ ...check('dangerous-command-detection'), result: 'no-signals', signalCount: 0 });
    }), 'PUBLICATION_EVIDENCE_INVALID', 'records 0 signal(s), but detector revision 1 finds 1');
    // Without the advisory record, coverage is still enforced by the mandatory check alone.
    expectPublishable(scenario());
  });

  it('proves traceability, not semantic safety: a link to any existing directive satisfies coverage', () => {
    // The validator cannot judge whether SD-4 really governs the deletion; layers B and C do.
    expectPublishable(scenario((e) => { signals(e)[0].directiveIds = ['SD-4']; }));
  });
});

describe('gate revision 2: repository integration', () => {
  const cli = fileURLToPath(new URL('../scripts/validate-curriculum-cli.ts', import.meta.url));
  // A disposable Git repository: the producer commit of the reports is a real local commit that
  // contains the bound files. Global and system Git configuration are ignored (no signing, no hooks).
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
  function repository(evidence: Fixture, { commitContent = true, artifacts = {} as Record<string, Fixture | string>, baseline = noHistoryBaseline() as Fixture | undefined } = {}) {
    const root = workspace({
      'curriculum/manifest.json': json({ schemaVersion: 1, curriculumVersion: '9.8.7' }),
      'curriculum/competencies/a.json': json(competency('a')),
      'curriculum/tracks/foundations.json': json({ id: 'foundations', title: 'Synthetic track', competencyIds: ['a'] }),
      [ENGLISH_PATH]: ENGLISH,
      [TRANSLATION_PATH]: TRANSLATED,
    });
    git(root, 'init', '--quiet');
    let producerCommit = PRODUCER_COMMIT;
    if (commitContent) {
      git(root, 'add', ENGLISH_PATH, TRANSLATION_PATH);
      git(root, 'commit', '--quiet', '--no-verify', '-m', 'Synthetic content');
      producerCommit = git(root, 'rev-parse', 'HEAD');
    }
    mkdirSync(join(root, ARTIFACTS), { recursive: true });
    for (const check of evidence.automatedValidation.mandatory as Fixture[]) {
      if (check.verification.report === undefined) continue;
      const report = consumerReport(check.checkId);
      report.producer.commit = producerCommit;
      const text = json(report);
      writeFileSync(join(root, check.verification.report.path), text);
      check.verification.report.hash = artifactHash(new TextEncoder().encode(text));
    }
    for (const [path, text] of bindArtifacts([evidence, baseline], artifacts)) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), text);
    }
    if (baseline !== undefined) {
      mkdirSync(dirname(join(root, BASELINE_PATH)), { recursive: true });
      writeFileSync(join(root, BASELINE_PATH), json(baseline));
    }
    const overlay = overlayV2();
    const text = json(evidence);
    overlay.publication.evidence.hash = publicationEvidenceHash(text);
    for (const [path, content] of [[OVERLAY_PATH, json(overlay)], [EVIDENCE_PATH, text]] as const) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), content);
    }
    return root;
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

  it('fails closed end to end when the producer commit does not contain the bound files', () => {
    const rejected = run(repository(evidenceV2(), { commitContent: false }), '--strict-translations');
    expect(rejected.status).toBe(1);
    expect(rejected.stderr).toContain('[CONSUMER_REPORT_BINDING_MISMATCH]');
    expect(rejected.stderr).toContain(`producer.commit ${PRODUCER_COMMIT} does not exist in this repository`);
  });

  it('never follows a report that is a symbolic link, even to identical bytes outside the repository', () => {
    const root = repository(evidenceV2());
    const report = join(root, reportPath('consumer-rendered-anchors'));
    const outside = join(workspace({}), 'report.json');
    writeFileSync(outside, readFileSync(report));
    rmSync(report);
    symlinkSync(outside, report);
    const rejected = run(root, '--strict-translations');
    expect(rejected.status).toBe(1);
    expect(rejected.stderr).toContain(`[UNEXPECTED_ENTRY] ${reportPath('consumer-rendered-anchors')}`);
    expect(rejected.stderr).toContain('[PUBLICATION_ARTIFACT_INVALID]');
  });

  it('resolves historical artifacts on disk and never follows a symbolic link that escapes the repository', () => {
    const historical = (): [Fixture, Record<string, Fixture | string>] => {
      const evidence = evidenceV2();
      withHistory(evidence);
      evidence.history.supersedes = { path: priorPath(1), hash: UNBOUND };
      return [evidence, { [REGISTER_PATH]: historicalRegister(), [HISTORICAL_SOURCE_PATH]: HISTORICAL_SOURCE, [priorPath(1)]: priorEvidence() }];
    };
    const baseline = (): Fixture => historicalBaseline({ status: 'supersedes', evidence: { path: priorPath(1), hash: UNBOUND } });
    const [evidence, artifacts] = historical();
    const accepted = run(repository(evidence, { artifacts, baseline: baseline() }), '--strict-translations');
    expect(accepted.stderr).not.toMatch(/^- \[/m);
    expect(accepted.status).toBe(0);

    for (const linked of [REGISTER_PATH, HISTORICAL_SOURCE_PATH, priorPath(1)]) {
      const [linkedEvidence, linkedArtifacts] = historical();
      const root = repository(linkedEvidence, { artifacts: linkedArtifacts, baseline: baseline() });
      const outside = join(workspace({}), 'escape');
      writeFileSync(outside, readFileSync(join(root, linked)));
      rmSync(join(root, linked));
      symlinkSync(outside, join(root, linked));
      const rejected = run(root, '--strict-translations');
      expect(rejected.status).toBe(1);
      expect(rejected.stderr).toContain(`[UNEXPECTED_ENTRY] ${linked}`);
      expect(rejected.stderr).toContain(`[PUBLICATION_ARTIFACT_INVALID] ${linked === HISTORICAL_SOURCE_PATH ? REGISTER_PATH : EVIDENCE_PATH}`);
      // The baseline resolves the same artifacts independently and fails closed too.
      if (linked !== HISTORICAL_SOURCE_PATH) expect(rejected.stderr).toContain(`[PUBLICATION_ARTIFACT_INVALID] ${BASELINE_PATH}`);
    }

    // A linked module directory is never read either.
    const [linkedEvidence, linkedArtifacts] = historical();
    const root = repository(linkedEvidence, { artifacts: linkedArtifacts, baseline: baseline() });
    const outside = workspace({});
    for (const name of ['historical-findings.json', 'sources', 'superseded']) {
      cpSync(join(root, HISTORY_DIRECTORY, name), join(outside, name), { recursive: true });
    }
    rmSync(join(root, HISTORY_DIRECTORY), { recursive: true });
    symlinkSync(outside, join(root, HISTORY_DIRECTORY));
    const rejected = run(root, '--strict-translations');
    expect(rejected.status).toBe(1);
    expect(rejected.stderr).toContain(`[UNEXPECTED_ENTRY] ${HISTORY_DIRECTORY}`);
    expect(rejected.stderr).toContain(`${REGISTER_PATH} does not exist as a regular file`);
  });
});

// ---- Consumer verification reports (ADR 0001, Amendment 3, section 12) ---------------------

describe('gate revision 2: consumer verification reports', () => {
  const ANCHORS = 'consumer-rendered-anchors';
  const COMPATIBILITY = 'producer-consumer-compatibility';
  const reference = (e: Fixture, checkId: string): Fixture =>
    e.automatedValidation.mandatory.find((c: Fixture) => c.checkId === checkId).verification;
  const withReport = (checkId: string, edit: (report: Fixture) => void, s: Scenario = scenario()): Scenario => {
    edit(s.reports[checkId] as Fixture);
    return s;
  };
  const checkFails = (checkId: string): string => `"${checkId}" is recorded as pass, but the validator's recomputation fails: its consumer verification report`;

  it('accepts a valid report for each consumer-produced check, with no result field to trust', () => {
    const s = scenario();
    expectPublishable(s);
    for (const checkId of CONSUMER_REPORT_CHECKS) {
      expect(s.reports[checkId]).not.toHaveProperty('result');
      expect(reference(s.evidence, checkId)).toMatchObject({ repository: CONSUMER_REPOSITORY, commit: CONSUMER_COMMIT });
    }
  });

  it('fails closed when a referenced report is missing', () => {
    const s = scenario();
    s.includeReports = false;
    const result = expectRejected(s, 'PUBLICATION_ARTIFACT_INVALID', 'does not exist as a regular file');
    expect(messages(result.errors)).toContain(checkFails(ANCHORS));
    expect(messages(result.errors)).toContain(checkFails(COMPATIBILITY));
  });

  it('rejects an incorrect artifact hash and a report modified after it was referenced', () => {
    const wrong = scenario();
    wrong.bindReports = false;
    expectRejected(wrong, 'PUBLICATION_ARTIFACT_HASH_MISMATCH', 'A report cannot change after it is referenced');
    // Bind to the original bytes, then change one value: the raw-byte hash no longer matches.
    const modified = scenario();
    modified.bindReports = false;
    for (const checkId of CONSUMER_REPORT_CHECKS) {
      reference(modified.evidence, checkId).report.hash = artifactHash(new TextEncoder().encode(json(modified.reports[checkId])));
    }
    expectPublishable(structuredClone(modified));
    (modified.reports[ANCHORS] as Fixture).generatedAt = '2026-01-10T10:00:01Z';
    expectRejected(modified, 'PUBLICATION_ARTIFACT_HASH_MISMATCH', `binds the report ${reportPath(ANCHORS)}`);
  });

  it('rejects absolute, traversing, foreign and hidden artifact paths before reading anything', () => {
    for (const path of [
      '/etc/passwd', '/curriculum/locales/pt-BR/publication/artifacts/a.json', 'C:/artifacts/a.json',
      `${ARTIFACTS}/../a.json`, `${ARTIFACTS}/./a.json`, `${ARTIFACTS}//a.json`, `${ARTIFACTS}\\a.json`,
      'curriculum/locales/pt-BR/publication/a.json', 'docs/modules/a.md', `${ARTIFACTS}/.hidden.json`, `${ARTIFACTS}/a.txt`,
      '.project-evidence/a.json',
    ]) {
      // The schema pattern rejects these first; the validator re-checks the same rule independently.
      expectRejected(scenario((e) => { reference(e, ANCHORS).report.path = path; }), 'PUBLICATION_EVIDENCE_INVALID', 'publicationEvidenceV2');
    }
  });

  it('rejects a mismatched producer or consumer repository', () => {
    expectRejected(withReport(ANCHORS, (r) => { r.producer.repository = 'other-roadmap'; }), 'CONSUMER_REPORT_BINDING_MISMATCH', 'producer.repository "other-roadmap"');
    expectRejected(withReport(COMPATIBILITY, (r) => { r.consumer.repository = 'other-consumer'; }), 'CONSUMER_REPORT_BINDING_MISMATCH', 'consumer.repository "other-consumer"');
    expectRejected(scenario((e) => { reference(e, ANCHORS).repository = 'synthetic-consumer'; }), 'CONSUMER_REPORT_BINDING_MISMATCH', 'only "devops-skill-tree" produces consumer checks');
  });

  it('rejects a mismatched consumer commit and an unverifiable or unknown producer commit', () => {
    expectRejected(withReport(ANCHORS, (r) => { r.consumer.commit = '3'.repeat(40); }), 'CONSUMER_REPORT_BINDING_MISMATCH', `does not match the commit ${CONSUMER_COMMIT}`);
    expectRejected(scenario((e) => { reference(e, COMPATIBILITY).commit = '3'.repeat(40); }), 'CONSUMER_REPORT_BINDING_MISMATCH', 'consumer.commit');
    expectRejected(withReport(ANCHORS, (r) => { r.producer.commit = '3'.repeat(40); }), 'CONSUMER_REPORT_BINDING_MISMATCH', 'does not exist in this repository');
    const noHistory = scenario();
    noHistory.producerHistory = false;
    expectRejected(noHistory, 'CONSUMER_REPORT_BINDING_MISMATCH', 'no producer Git history is available');
  });

  it('rejects a producer commit whose files differ from the bound files', () => {
    // Everything is bound to the current files, but the named commit holds other content.
    const otherTranslation = scenario();
    otherTranslation.producerFiles = { [ENGLISH_PATH]: ENGLISH, [TRANSLATION_PATH]: TRANSLATED.replace('Passos', 'Etapas') };
    expectRejected(otherTranslation, 'CONSUMER_REPORT_BINDING_MISMATCH', `the translated Markdown ${TRANSLATION_PATH} at producer.commit ${PRODUCER_COMMIT} hashes to`);
    const otherSource = scenario();
    otherSource.producerFiles = { [ENGLISH_PATH]: `${ENGLISH}\n`, [TRANSLATION_PATH]: TRANSLATED };
    expectRejected(otherSource, 'CONSUMER_REPORT_BINDING_MISMATCH', `the English Markdown ${ENGLISH_PATH} at producer.commit`);
    const absent = scenario();
    absent.producerFiles = { [ENGLISH_PATH]: ENGLISH };
    expectRejected(absent, 'CONSUMER_REPORT_BINDING_MISMATCH', `does not contain the translated Markdown ${TRANSLATION_PATH}`);
  });

  it('applies the artifact path rule in the validator independently of the schema', () => {
    const ok = `${ARTIFACTS}/a-consumer-rendered-anchors.json`;
    expect(artifactPathProblem(ok, 'pt-BR')).toBeUndefined();
    expect(artifactPathProblem(`${ARTIFACTS}/nested/r.v1.json`, 'pt-BR')).toBeUndefined();
    const rejected: [string, string][] = [
      ['/etc/passwd', 'absolute'], ['C:/x/a.json', 'absolute'], [`${ARTIFACTS}\\a.json`, 'absolute'],
      [`${ARTIFACTS}/../a.json`, '".."'], [`${ARTIFACTS}/./a.json`, '".."'], [`${ARTIFACTS}//a.json`, '".."'],
      ['curriculum/locales/pt-BR/publication/a.json', 'outside the allowlisted directory'],
      ['curriculum/locales/xx-YY/publication/artifacts/a.json', 'outside the allowlisted directory'],
      ['.project-evidence/a.json', 'outside the allowlisted directory'],
      [`${ARTIFACTS}/.hidden.json`, 'hidden'], [`${ARTIFACTS}/A.json`, 'hidden'], [`${ARTIFACTS}/a.txt`, 'not a .json file'],
    ];
    for (const [path, fragment] of rejected) expect(artifactPathProblem(path, 'pt-BR'), path).toContain(fragment);
  });

  it('rejects incorrect module identity, check identifier, hashes, command and time', () => {
    expectRejected(withReport(ANCHORS, (r) => { r.module.id = 'b'; }), 'CONSUMER_REPORT_BINDING_MISMATCH', 'module pt-BR/b does not match');
    expectRejected(withReport(ANCHORS, (r) => { r.sourceHash = OTHER; }), 'CONSUMER_REPORT_BINDING_MISMATCH', 'A report covers exactly the bound files');
    expectRejected(withReport(COMPATIBILITY, (r) => { r.translationHash = OTHER; }), 'CONSUMER_REPORT_BINDING_MISMATCH', 'A report covers exactly the bound files');
    expectRejected(withReport(ANCHORS, (r) => { r.checkId = COMPATIBILITY; delete r.renderedHeadingIds; }), 'CONSUMER_REPORT_BINDING_MISMATCH', `checkId "${COMPATIBILITY}" does not match`);
    expectRejected(withReport(ANCHORS, (r) => { r.command.text = 'npm test'; }), 'CONSUMER_REPORT_BINDING_MISMATCH', 'command "npm test" is not the consumer verification command');
    expectRejected(withReport(ANCHORS, (r) => { r.generatedAt = '2026-01-09T10:00:00Z'; }), 'CONSUMER_REPORT_BINDING_MISMATCH', 'generatedAt');
    // A report records a successful exit only; anything else is a schema error, never a result to interpret.
    expectRejected(withReport(ANCHORS, (r) => { r.command.exitCode = 1; }), 'CONSUMER_REPORT_INVALID', 'consumerVerificationReport');
  });

  it('never accepts an arbitrary command such as `true` with a fabricated commit', () => {
    // Reference only, without a report: rejected by the schema.
    expectRejected(scenario((e) => {
      const verification = reference(e, ANCHORS);
      Object.assign(verification, { command: 'true', commit: 'f'.repeat(40) });
      delete verification.report;
    }), 'PUBLICATION_EVIDENCE_INVALID', 'publicationEvidenceV2');
    // With a fabricated report claiming the same: the command and both commits fail to bind.
    const fabricated = scenario((e) => { Object.assign(reference(e, ANCHORS), { command: 'true', commit: 'f'.repeat(40) }); });
    Object.assign(fabricated.reports[ANCHORS] as Fixture, { command: { text: 'true', exitCode: 0 }, consumer: { repository: CONSUMER_REPOSITORY, commit: 'f'.repeat(40) }, producer: { repository: PRODUCER_REPOSITORY, commit: 'e'.repeat(40) } });
    const result = expectRejected(fabricated, 'CONSUMER_REPORT_BINDING_MISMATCH', 'An arbitrary command never establishes a consumer check');
    expect(messages(result.errors)).toContain('command "true" is not the consumer verification command');
    expect(messages(result.errors)).toContain(`producer.commit ${'e'.repeat(40)} does not exist in this repository`);
    expect(messages(result.errors)).toContain(checkFails(ANCHORS));
    // A free-text PASS is not part of the contract.
    expectRejected(withReport(ANCHORS, (r) => { r.result = 'PASS'; }), 'CONSUMER_REPORT_INVALID', 'consumerVerificationReport');
  });

  it('recomputes the required anchor targets and rejects a missing rendered anchor', () => {
    // ST-02: an accent-stripping renderer would not produce the producer's anchor.
    expectRejected(withReport(ANCHORS, (r) => { r.renderedHeadingIds = r.renderedHeadingIds.map((id: string) => id.normalize('NFD').replace(/\p{M}/gu, '')); }),
      'CONSUMER_REPORT_INVALID', 'the anchor target "#critérios-de-conclusão" of the bound translation is not among the rendered heading IDs');
    // The in-page link target of the translation.
    expectRejected(withReport(ANCHORS, (r) => { r.renderedHeadingIds[0] = 'objetivos'; }), 'CONSUMER_REPORT_INVALID', '"#objetivos-de-aprendizagem"');
    expectRejected(withReport(ANCHORS, (r) => { r.renderedHeadingIds.pop(); }), 'CONSUMER_REPORT_INVALID', 'but the consumer renders 3 headings of the bound translation (4 Markdown headings without the module H1');
    expectRejected(withReport(ANCHORS, (r) => { r.renderedHeadingIds[2] = r.renderedHeadingIds[1]; }), 'CONSUMER_REPORT_INVALID', 'repeated ID');
    // Only the anchors report carries rendered IDs.
    expectRejected(withReport(ANCHORS, (r) => { delete r.renderedHeadingIds; }), 'CONSUMER_REPORT_INVALID', 'consumerVerificationReport');
    expectRejected(withReport(COMPATIBILITY, (r) => { r.renderedHeadingIds = []; }), 'CONSUMER_REPORT_INVALID', 'consumerVerificationReport');
    // A fabricated ID for an unlinked heading is rejected too (section 14): the IDs must be the rendered body.
    expectRejected(withReport(ANCHORS, (r) => { r.renderedHeadingIds[1] = 'passos-renderizados'; }), 'CONSUMER_REPORT_INVALID',
      'renderedHeadingIds[1] is "passos-renderizados", but the heading on line 7 renders as "passos"');
  });

  it('recomputes every shared hash vector with the producer algorithm', () => {
    expectRejected(withReport(COMPATIBILITY, (r) => { r.hashVectors[2].hash = r.hashVectors[3].hash.replace(/.$/, '0'); }), 'CONSUMER_REPORT_INVALID', 'hash vector "nfd-normalized" reports');
    expectRejected(withReport(COMPATIBILITY, (r) => { r.hashVectors.pop(); }), 'CONSUMER_REPORT_INVALID', 'hash vector "json-text" is missing');
    expectRejected(withReport(COMPATIBILITY, (r) => { r.hashVectors.push({ ...r.hashVectors[0] }); }), 'CONSUMER_REPORT_INVALID', 'listed more than once');
    expectRejected(withReport(COMPATIBILITY, (r) => { r.hashVectors.push({ ...r.hashVectors[0], vectorId: 'invented' }); }), 'CONSUMER_REPORT_INVALID', '"invented" is not a shared localization hash vector');
    expectRejected(withReport(ANCHORS, (r) => { r.hashVectors[0].inputBase64 = Buffer.from('b').toString('base64'); }), 'CONSUMER_REPORT_INVALID', 'records a different input');
    // A consumer that skips NFC normalization produces a different NFD hash.
    const nfd = LOCALIZATION_HASH_VECTORS.find(({ vectorId }) => vectorId === 'nfd-normalized')!;
    expectRejected(withReport(COMPATIBILITY, (r) => {
      r.hashVectors[2].hash = `sha256:${createHash('sha256').update(nfd.input, 'utf8').digest('hex')}`;
    }), 'CONSUMER_REPORT_INVALID', 'the producer\'s canonical algorithm gives');
  });

  it('rejects unsupported gate revisions, evidence versions, localization versions and report versions', () => {
    expectRejected(withReport(COMPATIBILITY, (r) => { r.supported.gateRevisions = [1]; }), 'CONSUMER_REPORT_UNSUPPORTED', 'supported.gateRevisions [1] does not include 2');
    expectRejected(withReport(COMPATIBILITY, (r) => { r.supported.evidenceVersions = [1]; }), 'CONSUMER_REPORT_UNSUPPORTED', 'supported.evidenceVersions [1] does not include 2');
    expectRejected(withReport(ANCHORS, (r) => { r.supported.localizationVersions = [1]; }), 'CONSUMER_REPORT_UNSUPPORTED', 'supported.localizationVersions [1] does not include 2');
    for (const version of [2, 0, '1', null]) {
      expectRejected(withReport(ANCHORS, (r) => { r.reportVersion = version; }), 'CONSUMER_REPORT_UNSUPPORTED', 'is not supported. Supported report versions: 1');
    }
    expectRejected(withReport(ANCHORS, (r) => { delete r.reportVersion; }), 'CONSUMER_REPORT_UNSUPPORTED', 'reportVersion undefined');
  });

  it('rejects a report that is not JSON or not a consumer verification report', () => {
    const notJson = scenario();
    notJson.reports[ANCHORS] = 'PASS\n';
    expectRejected(notJson, 'CONSUMER_REPORT_INVALID', 'is not valid UTF-8 JSON');
    expectRejected(withReport(ANCHORS, (r) => { r.kind = 'module-publication-evidence'; }), 'CONSUMER_REPORT_INVALID', 'consumerVerificationReport');
  });
});

describe('gate revision 2: consumer-rendered heading IDs (section 14)', () => {
  const ANCHORS = 'consumer-rendered-anchors';
  const reportOf = (s: Scenario): Fixture => s.reports[ANCHORS] as Fixture;
  /** Append the same ordered headings (with a body line each) to both files; earlier lines are unchanged. */
  const appended = (english: string[], translated: string[], edit: (s: Scenario) => void = () => {}): Scenario => {
    const add = (text: string, headings: string[]): string => `${text}${headings.flatMap((h) => [h, '', 'Synthetic body.', '']).join('\n')}`;
    const s = rebindFiles(scenario(), add(ENGLISH, english), add(TRANSLATED, translated));
    edit(s);
    return s;
  };
  const markdownIds = (translation: string): string[] => parseMarkdown(translation).headings.map(({ anchor }) => anchor);

  it('excludes the Markdown module H1, which the consumer removes, and keeps every other heading in order', () => {
    const { headings, h1Count } = consumerRenderedHeadings(TRANSLATED);
    expect(h1Count).toBe(1);
    expect(headings.map(({ line, level, id }) => [line, level, id])).toEqual([
      [3, 2, 'objetivos-de-aprendizagem'], [7, 2, 'passos'], [20, 2, 'critérios-de-conclusão'],
    ]);
    expect(headings.map(({ id }) => id)).not.toContain('módulo-sintético');
    expectPublishable(scenario());
    // The former expectation: one ID per Markdown heading, the removed H1 included.
    expectRejected(withReportIds(scenario(), markdownIds(TRANSLATED)), 'CONSUMER_REPORT_INVALID',
      'renderedHeadingIds has 4 entries, but the consumer renders 3 headings of the bound translation (4 Markdown headings without the module H1, which the consumer removes)');
  });

  it('reproduces the L04-D8E-C mismatch: 30 Markdown headings render as 29 heading IDs', () => {
    const levels = Array.from({ length: 26 }, (_, i) => '#'.repeat(2 + (i % 3)));
    const s = appended(levels.map((l, i) => `${l} Synthetic section ${i + 1}`), levels.map((l, i) => `${l} Seção sintética ${i + 1}`));
    expect(parseMarkdown(s.translation).headings).toHaveLength(30);
    expect(reportOf(s).renderedHeadingIds).toHaveLength(29);
    expectPublishable(s);
    const result = expectRejected(withReportIds(s, markdownIds(s.translation)), 'CONSUMER_REPORT_INVALID',
      'renderedHeadingIds has 30 entries, but the consumer renders 29 headings of the bound translation (30 Markdown headings without the module H1');
    expect(messages(result.errors)).toContain('renderedHeadingIds[29] "seção-sintética-26" has no rendered heading of the bound translation');
  });

  it('requires the exact rendered IDs in order: wrong, reordered, missing and fabricated IDs are rejected', () => {
    expectRejected(withReportIds(scenario(), ['passos', 'objetivos-de-aprendizagem', 'critérios-de-conclusão']), 'CONSUMER_REPORT_INVALID',
      'renderedHeadingIds[0] is "passos", but the heading on line 3 renders as "objetivos-de-aprendizagem"');
    expectRejected(withReportIds(scenario(), ['objetivos-de-aprendizagem', 'critérios-de-conclusão']), 'CONSUMER_REPORT_INVALID',
      'renderedHeadingIds has no entry 2 for the heading on line 20, which the consumer renders as "critérios-de-conclusão"');
    expectRejected(withReportIds(scenario(), [...renderedIds(TRANSLATED), 'inventado']), 'CONSUMER_REPORT_INVALID',
      'renderedHeadingIds[3] "inventado" has no rendered heading of the bound translation; a fabricated ID never satisfies the check');
    expectRejected(withReportIds(scenario(), ['objetivos-de-aprendizagem', 'objetivos-de-aprendizagem', 'critérios-de-conclusão']), 'CONSUMER_REPORT_INVALID',
      'contains an empty or repeated ID "objetivos-de-aprendizagem"');
    expectRejected(withReportIds(scenario(), ['objetivos-de-aprendizagem', '', 'critérios-de-conclusão']), 'CONSUMER_REPORT_INVALID', 'empty or repeated ID ""');
    // A synthetic ID for the removed H1 is not part of the rendered body.
    expectRejected(withReportIds(scenario(), ['módulo-sintético', ...renderedIds(TRANSLATED)]), 'CONSUMER_REPORT_INVALID', 'has 4 entries');
  });

  it('numbers a heading that repeats the removed H1 as the renderer does, without a suffix', () => {
    const s = rebindTranslation(scenario(), withLine(TRANSLATED, 7, '## Módulo sintético'));
    expect(reportOf(s).renderedHeadingIds).toEqual(['objetivos-de-aprendizagem', 'módulo-sintético', 'critérios-de-conclusão']);
    expectPublishable(s);
    // Numbering that counts the removed H1 is not what the consumer renders.
    expectRejected(withReportIds(s, ['objetivos-de-aprendizagem', 'módulo-sintético-1', 'critérios-de-conclusão']), 'CONSUMER_REPORT_INVALID',
      'renderedHeadingIds[1] is "módulo-sintético-1", but the heading on line 7 renders as "módulo-sintético"');
  });

  it('follows renderer slug collisions and rejects a target that the collision moves to another heading', () => {
    expect(consumerRenderedHeadings('# T\n\n## A\n\n## A\n\n## A-1\n\n## A\n').headings.map(({ id }) => id)).toEqual(['a', 'a-1', 'a-1-1', 'a-2']);
    // An unlinked repetition renders with a suffix and is accepted.
    const repeated = appended(['## Review', '## Review'], ['## Revisão', '## Revisão']);
    expect(reportOf(repeated).renderedHeadingIds.slice(3)).toEqual(['revisão', 'revisão-1']);
    expectPublishable(repeated);
    // "#revisão-1" names the heading "Revisão-1" for the producer, but the renderer gives that ID to the
    // second "Revisão" and renders "Revisão-1" as "revisão-1-1": the link would land on the wrong heading.
    const moved = appended(['## Review', '## Review', '## Review-1'], ['## Revisão', '## Revisão', '## Revisão-1'], (s) => {
      const next = `${s.translation}Veja a [revisão](#revisão-1).\n`;
      Object.assign(s, rebindFiles(s, s.english, next));
    });
    expect(reportOf(moved).renderedHeadingIds.slice(3)).toEqual(['revisão', 'revisão-1', 'revisão-1-1']);
    expectRejected(moved, 'CONSUMER_REPORT_INVALID',
      'the anchor target "#revisão-1" identifies the heading on line 31, which the consumer renders as "revisão-1-1" because of a heading-slug collision');
  });

  it('keeps accented heading IDs and drops tabs as the renderer does', () => {
    expect(renderedIds(TRANSLATED)).toContain('critérios-de-conclusão');
    expect(consumerRenderedHeadings('# T\n\n## Ação\tJá\n\n## Ação  Já\n').headings.map(({ id }) => id)).toEqual(['açãojá', 'ação--já']);
    expectRejected(withReportIds(scenario(), renderedIds(TRANSLATED).map((id) => id.normalize('NFD').replace(/\p{M}/gu, ''))),
      'CONSUMER_REPORT_INVALID', 'renderedHeadingIds[2] is "criterios-de-conclusao", but the heading on line 20 renders as "critérios-de-conclusão"');
  });

  it('rejects a required anchor that only the removed H1 or no heading provides', () => {
    const toH1 = rebindTranslation(scenario(), withLine(TRANSLATED, 22, 'Volte aos [objetivos](#objetivos-de-aprendizagem) ou ao [início](#módulo-sintético).'));
    expectRejected(toH1, 'CONSUMER_REPORT_INVALID', 'the anchor target "#módulo-sintético" of the bound translation is not among the rendered heading IDs');
    // Adding the H1 ID to the report does not help: the consumer removes that heading.
    expectRejected(withReportIds(toH1, ['módulo-sintético', ...renderedIds(TRANSLATED)]), 'CONSUMER_REPORT_INVALID',
      'the anchor target "#módulo-sintético" identifies the module H1 on line 1, which the consumer removes');
    // The mapped objectives and completion-criteria anchors are required targets too.
    expectRejected(withReportIds(scenario(), ['objetivos-de-aprendizagem', 'passos', 'criterios']), 'CONSUMER_REPORT_INVALID',
      'the anchor target "#critérios-de-conclusão" of the bound translation is not among the rendered heading IDs');
  });

  it('keeps the local producer checkout out of the command identity', () => {
    expect(PRODUCER_CHECKOUT_VARIABLE).toBe('PUBLICATION_PRODUCER_CHECKOUT');
    const prefixed = `${PRODUCER_CHECKOUT_VARIABLE}=/synthetic/checkout ${consumerVerificationCommand('pt-BR', 'a', ANCHORS)}`;
    const s = scenario((e) => { e.automatedValidation.mandatory.find((c: Fixture) => c.checkId === ANCHORS).verification.command = prefixed; });
    reportOf(s).command.text = prefixed;
    const result = expectRejected(s, 'CONSUMER_REPORT_BINDING_MISMATCH', 'An arbitrary command never establishes a consumer check');
    expect(messages(result.errors)).toContain(`command "${prefixed}" is not the consumer verification command`);
    // A report records only the producer commit it read; it has no field claiming a snapshot import.
    const claim = scenario();
    reportOf(claim).importedIntoSnapshot = true;
    expectRejected(claim, 'CONSUMER_REPORT_INVALID', 'consumerVerificationReport');
  });
});

describe('gate revision 2: renderer inline normalization of rendered heading IDs (L04-D9C-B6-A)', () => {
  const ANCHORS = 'consumer-rendered-anchors';
  const BASE = ['objetivos-de-aprendizagem', 'passos', 'critérios-de-conclusão'];
  /** Append raw Markdown to both files (rebinding every hash); headings start on line 23 of the translation. */
  const appendedRaw = (english: string, translated: string, s: Scenario = scenario()): Scenario => rebindFiles(s, `${ENGLISH}${english}`, `${TRANSLATED}${translated}`);
  const appended = (english: string[], translated: string[]): Scenario =>
    appendedRaw(...([english, translated].map((headings) => headings.flatMap((h) => [h, '', 'Synthetic body.', '']).join('\n')) as [string, string]));
  const CANNOT_RECOMPUTE = 'the rendered heading set cannot be recomputed';
  const NOT_REPRODUCED = 'uses Markdown whose rendered ID is not reproduced exactly';

  // Every expected ID below was observed with the Skill Tree's lesson renderer (commit 9ccdddd), not derived from a predictor.
  it('accepts the renderer IDs of emphasis, strong emphasis, character references and padded code spans, and rejects the former line-based IDs', () => {
    const s = appended(
      ['## _Term_ x_y', '## __Strong__ text', '## A &amp; B', '## Code ` a `'],
      ['## _Termo_ x_y', '## __Forte__ texto', '## A &amp; B', '## Código ` a `'],
    );
    const rendered = [...BASE, 'termo-x_y', 'forte-texto', 'a--b', 'código-a'];
    expectPublishable(withReportIds(s, rendered));
    const former = [...BASE, '_termo_-x_y', '__forte__-texto', 'a-amp-b', 'código--a-'];
    const result = expectRejected(withReportIds(s, former), 'CONSUMER_REPORT_INVALID',
      'renderedHeadingIds[3] is "_termo_-x_y", but the heading on line 23 renders as "termo-x_y"');
    expect(messages(result.errors)).toContain('renderedHeadingIds[5] is "a-amp-b", but the heading on line 31 renders as "a--b"');
    expect(messages(result.errors)).toContain('renderedHeadingIds[6] is "código--a-", but the heading on line 35 renders as "código-a"');
  });

  it('numbers collisions after normalization, as the renderer does', () => {
    const s = appended(['## _Review_', '## Review'], ['## _Revisão_', '## Revisão']);
    expectPublishable(withReportIds(s, [...BASE, 'revisão', 'revisão-1']));
    expectRejected(withReportIds(s, [...BASE, '_revisão_', 'revisão']), 'CONSUMER_REPORT_INVALID', 'renderedHeadingIds[4] is "revisão", but the heading on line 27 renders as "revisão-1"');
  });

  it('still requires the exact sequence: incorrect, missing, extra, reordered and duplicate IDs are rejected', () => {
    const s = appended(['## _Term_'], ['## _Termo_']);
    expectPublishable(withReportIds(s, [...BASE, 'termo']));
    expectRejected(withReportIds(s, [...BASE, 'termo-1']), 'CONSUMER_REPORT_INVALID', 'renderedHeadingIds[3] is "termo-1", but the heading on line 23 renders as "termo"');
    expectRejected(withReportIds(s, BASE), 'CONSUMER_REPORT_INVALID', 'renderedHeadingIds has no entry 3 for the heading on line 23, which the consumer renders as "termo"');
    expectRejected(withReportIds(s, [...BASE, 'termo', 'extra']), 'CONSUMER_REPORT_INVALID', 'renderedHeadingIds[4] "extra" has no rendered heading of the bound translation');
    expectRejected(withReportIds(s, [BASE[0]!, BASE[1]!, 'termo', BASE[2]!]), 'CONSUMER_REPORT_INVALID', 'renderedHeadingIds[2] is "termo", but the heading on line 20 renders as "critérios-de-conclusão"');
    expectRejected(withReportIds(s, [...BASE, 'passos']), 'CONSUMER_REPORT_INVALID', 'contains an empty or repeated ID "passos"');
  });

  it('rejects a required anchor that the renderer normalization moves away from its heading', () => {
    // "#_termo_" is the producer's canonical anchor of "## _Termo_"; the renderer gives that heading "termo" (and the
    // consumer's link guard refuses "#_termo_" outright), so no report for this translation can pass.
    const linked = (target: string): Scenario =>
      appendedRaw('## _Term_\n\nSynthetic body.\n', `## _Termo_\n\nSynthetic body.\n\nVeja o [termo](#${target}).\n`);
    expectRejected(withReportIds(linked('_termo_'), [...BASE, 'termo']), 'CONSUMER_REPORT_INVALID',
      'the anchor target "#_termo_" of the bound translation is not among the rendered heading IDs');
    const fabricated = expectRejected(withReportIds(linked('_termo_'), [...BASE, '_termo_']), 'CONSUMER_REPORT_INVALID',
      'the anchor target "#_termo_" identifies the heading on line 23, which the consumer renders as "termo" because of the renderer\'s inline Markdown normalization');
    expect(messages(fabricated.errors)).toContain('renderedHeadingIds[3] is "_termo_", but the heading on line 23 renders as "termo"');
    // The rendered ID is not a producer anchor, so the producer cannot bind it to a heading.
    expectRejected(withReportIds(linked('termo'), [...BASE, 'termo']), 'CONSUMER_REPORT_INVALID', 'the anchor target "#termo" identifies 0 headings');
  });

  it.each([
    ['an unsupported named reference', '## Overview &atilde;', '## Vis&atilde;o geral', 'visão-geral'],
    ['strikethrough', '## ~~Old~~ step', '## ~~Antigo~~ passo', 'antigo-passo'],
    ['a single tilde', '## ~a~ b', '## ~a~ b', 'a-b'],
    ['a bare URL', '## See https://example.com/a_b_', '## Veja https://example.com/a_b_', 'veja-httpsexamplecoma_b_'],
    ['an other-number character', '## Note¹', '## Nota¹', 'nota'],
  ])('fails closed on %s even with the renderer-observed ID', (_label, english, translated, renderedId) => {
    const s = appended([english], [translated]);
    expectRejected(withReportIds(s, [...BASE, renderedId]), 'CONSUMER_REPORT_INVALID', `the heading on line 23 ${NOT_REPRODUCED}`);
  });

  it.each([
    ['a setext heading', '\nParagraph\n---\n', '\nParágrafo\n---\n', 'parágrafo', 'line 25 of the bound translation has a setext underline'],
    ['a block quote heading', '> ## Quoted\n', '> ## Citado\n', 'citado', 'line 23 of the bound translation has a heading inside a block quote or list item'],
    ['a list item heading', '- ## Item\n', '- ## Item\n', 'item', 'line 23 of the bound translation has a heading inside a block quote or list item'],
    ['an indented list item heading', '1. item\n\n    ## Inside\n', '1. item\n\n    ## Dentro\n', 'dentro', 'line 25 of the bound translation has an indented heading'],
    ['a bare carriage return', 'Text\r## Hidden\n', 'Texto\r## Oculto\n', 'oculto', 'line 23 of the bound translation has a carriage return without a line feed'],
  ])('fails closed on %s, whether the report lists its rendered heading or omits it', (_label, english, translated, renderedId, fragment) => {
    const s = appendedRaw(english, translated);
    for (const reported of [[...BASE, renderedId], BASE]) {
      const result = expectRejected(withReportIds(structuredClone(s), reported), 'CONSUMER_REPORT_INVALID', fragment);
      expect(messages(result.errors)).toContain(CANNOT_RECOMPUTE);
    }
  });

  it('keeps the producer canonical anchors and the report shape unchanged', () => {
    const s = appended(['## _Term_'], ['## _Termo_']);
    expect(parseMarkdown(s.translation).anchors.has('_termo_')).toBe(true);
    expect(Object.keys(s.reports[ANCHORS] as Fixture).sort()).toEqual([
      'checkId', 'command', 'consumer', 'generatedAt', 'hashVectors', 'kind', 'module', 'producer', 'renderedHeadingIds', 'reportVersion', 'sourceHash', 'supported', 'translationHash',
    ]);
  });
});

describe('gate revision 2: container-scoped code fences (L04-D9C-B6-A.1)', () => {
  const BASE = ['objetivos-de-aprendizagem', 'passos', 'critérios-de-conclusão'];
  /** Append raw Markdown to both files (rebinding every hash); the appended text starts on line 23 of the translation. */
  const appendedRaw = (english: string, translated: string): Scenario => rebindFiles(scenario(), `${ENGLISH}${english}`, `${TRANSLATED}${translated}`);
  const CONTAINER_FENCE = 'of the bound translation has a code fence that is indented or inside a block quote or list item';
  const CANNOT_RECOMPUTE = 'the rendered heading set cannot be recomputed';

  // `rendered` was observed by running the Skill Tree's lesson renderer (commit 9ccdddd) on each complete translation;
  // `former` is what the producer at de0cf46 predicted and accepted. Neither is derived from the corrected producer.
  it.each([
    ['a fence in a list item, closed where the item ends', '\n- item\n  ```\n## Shown\n', '\n- item\n  ```\n## Mostrado\n',
      [...BASE, 'mostrado'], BASE, 25],
    ['an indented fence in a list item that hides a heading', '\n- item\n\n    ```\n  ## Hidden\n    ```\n', '\n- item\n\n    ```\n  ## Oculto\n    ```\n',
      BASE, [...BASE, 'oculto'], 26],
    ['a tilde fence in an ordered list item', '\n1. item\n   ~~~\n## Shown\n~~~\n', '\n1. item\n   ~~~\n## Mostrado\n~~~\n',
      [...BASE, 'mostrado'], BASE, 25],
    ['a tilde fence in a block quote', '\n> ~~~\n## Shown\n', '\n> ~~~\n## Mostrado\n', [...BASE, 'mostrado'], [...BASE, 'mostrado'], 24],
    ['a fence in a list item nested in a block quote', '\n> - item\n>   ```\n## Shown\n', '\n> - item\n>   ```\n## Mostrado\n',
      [...BASE, 'mostrado'], [...BASE, 'mostrado'], 25],
    ['a tab-indented fence under a list item', '\n- item\n\t```\n## Shown\n', '\n- item\n\t```\n## Mostrado\n',
      [...BASE, 'mostrado'], [...BASE, 'mostrado'], 25],
  ])('fails closed on %s: the formerly accepted report and the renderer-observed IDs are both rejected', (_label, english, translated, rendered, former, line) => {
    const s = appendedRaw(english, translated);
    for (const reported of [former, rendered]) {
      const result = expectRejected(withReportIds(structuredClone(s), reported), 'CONSUMER_REPORT_INVALID', `line ${line} ${CONTAINER_FENCE}`);
      expect(messages(result.errors)).toContain(CANNOT_RECOMPUTE);
      expect(messages(result.errors)).toContain('Start the fence in column 0, outside any block quote or list item.');
    }
  });

  it('refuses an indented top-level fence by policy, even though the former prediction matched the renderer', () => {
    const s = appendedRaw('\n  ```\n## Not a heading\n  ```\n', '\n  ```\n## Não é título\n  ```\n');
    expectRejected(withReportIds(s, BASE), 'CONSUMER_REPORT_INVALID', `line 24 ${CONTAINER_FENCE}`);
  });

  it('keeps top-level fences supported: literal headings inside them are ignored and headings after them are recognized', () => {
    // Fenced code is not translated (fenced-code parity), so only the heading after the fences differs.
    const fenced = (after: string): string =>
      `\n\`\`\`md\n## Not a heading\n> ## Quote\n- ## Item\n    ## Indented\n\`\`\`\n\n~~~\n## Not a heading\n\`\`\`\n~~~\n\n## ${after}\n`;
    const s = appendedRaw(fenced('After'), fenced('Depois'));
    expectPublishable(withReportIds(structuredClone(s), [...BASE, 'depois']));
    expectRejected(withReportIds(structuredClone(s), [...BASE, 'not-a-heading', 'depois']), 'CONSUMER_REPORT_INVALID',
      'renderedHeadingIds[3] is "not-a-heading", but the heading on line 36 renders as "depois"');
    expectRejected(withReportIds(s, BASE), 'CONSUMER_REPORT_INVALID', 'renderedHeadingIds has no entry 3 for the heading on line 36');
  });

  it('confines the refusal to the rendered-anchors report and keeps the canonical anchors unchanged', () => {
    const s = appendedRaw('\n- item\n  ```\n## Shown\n', '\n- item\n  ```\n## Mostrado\n');
    const result = expectRejected(withReportIds(s, [...BASE, 'mostrado']), 'CONSUMER_REPORT_INVALID', `line 25 ${CONTAINER_FENCE}`);
    for (const issue of result.errors.filter(({ message }) => message.includes(CONTAINER_FENCE))) expect(issue.file).toBe(reportPath('consumer-rendered-anchors'));
    // The canonical line-based reader is unchanged: it still reads the indented marker as a fence and gives the
    // heading below it no anchor; only the rendered-ID prediction refuses the document.
    expect([...parseMarkdown(s.translation).anchors.keys()]).toEqual(['módulo-sintético', ...BASE]);
  });
});

/** The scenario with the anchors report's rendered heading IDs replaced. */
function withReportIds(s: Scenario, ids: string[]): Scenario {
  (s.reports['consumer-rendered-anchors'] as Fixture).renderedHeadingIds = ids;
  return s;
}

describe('gate revision 2: publication artifacts on disk', () => {
  const loadArtifacts = async (root: string) => (await import('../scripts/validate-localization.js')).loadPublicationEvidence(root);

  it('loads regular artifacts as raw bytes and no longer reports the artifacts directory as unexpected', async () => {
    const root = workspace({ [`${ARTIFACTS}/nested/r.json`]: '{}\n', [EVIDENCE_PATH]: '{}\n' });
    const loaded = await loadArtifacts(root);
    expect(loaded.errors).toEqual([]);
    expect(loaded.files.map(({ file }) => file)).toEqual([EVIDENCE_PATH]);
    expect(loaded.artifacts.map(({ file }) => file)).toEqual([`${ARTIFACTS}/nested/r.json`]);
    expect(artifactHash(loaded.artifacts[0]!.bytes)).toBe(moduleTranslationHash('{}\n'));
  });

  it('never reads through a symbolic link: a linked report or artifacts directory is not loaded', async () => {
    const outside = workspace({ 'report.json': '{}\n' });
    const linkedFile = workspace({ [`${ARTIFACTS}/real.json`]: '{}\n' });
    symlinkSync(join(outside, 'report.json'), join(linkedFile, ARTIFACTS, 'escape.json'));
    const fileResult = await loadArtifacts(linkedFile);
    expect(fileResult.artifacts.map(({ file }) => file)).toEqual([`${ARTIFACTS}/real.json`]);
    expect(fileResult.errors).toMatchObject([{ code: 'UNEXPECTED_ENTRY', file: `${ARTIFACTS}/escape.json` }]);

    const linkedDirectory = workspace({ [EVIDENCE_PATH]: '{}\n' });
    symlinkSync(outside, join(linkedDirectory, ARTIFACTS));
    const directoryResult = await loadArtifacts(linkedDirectory);
    expect(directoryResult.artifacts).toEqual([]);
    expect(directoryResult.errors).toMatchObject([{ code: 'UNEXPECTED_ENTRY', file: ARTIFACTS }]);
  });
});

// ---- Historical findings and superseded evidence (ADR 0001, Amendment 3, section 13) --------
// Every register, source assessment and superseded evidence file below is synthetic. None of it is,
// or transcribes, TFO evidence, and no confirmation, decision or disposition here is real.

const HISTORY_DIRECTORY = `${ARTIFACTS}/a`;
const REGISTER_PATH = `${HISTORY_DIRECTORY}/historical-findings.json`;
const EARLIER_REGISTER_PATH = `${HISTORY_DIRECTORY}/historical-findings-1.json`;
const HISTORICAL_SOURCE_PATH = `${HISTORY_DIRECTORY}/sources/synthetic-assessment.md`;
const HISTORICAL_SOURCE = [
  '# Synthetic prior assessment', '', '| ID | Severity |', '| --- | --- |',
  '| H-1 (alias HA-1) | Blocking (synthetic privilege) |', '| H-2 | Non-blocking (limitation) |', '',
].join('\n');
const priorPath = (index: number): string => `${HISTORY_DIRECTORY}/superseded/assessment-${index}.json`;
/** Replaced by the hash of the referenced artifact when the scenario is evaluated. */
const UNBOUND = `sha256:${'0'.repeat(64)}`;
const sha = (text: string): string => artifactHash(new TextEncoder().encode(text));

function historicalRegister(): Fixture {
  return {
    registerVersion: 1, kind: 'historical-finding-register', module: { locale: 'pt-BR', id: 'a' },
    scales: [{ id: 'synthetic-severity', description: 'Synthetic severity labels of the prior assessment.' }],
    sources: [{ sourceId: 'synthetic-assessment', availability: 'repository', format: 'markdown', artifact: { path: HISTORICAL_SOURCE_PATH, hash: UNBOUND } }],
    findings: [
      { id: 'H-1', aliases: ['HA-1'], sourceId: 'synthetic-assessment', historicalClassification: { scale: 'synthetic-severity', label: 'Blocking (synthetic privilege)' } },
      { id: 'H-2', aliases: [], sourceId: 'synthetic-assessment', historicalClassification: { scale: 'synthetic-severity', label: 'Non-blocking (limitation)' } },
    ],
    transcription: {
      preparedBy: {
        actorKind: 'ai-model', provider: 'synthetic-provider', modelFamily: 'family-t', model: 'synthetic-t',
        modelVersion: '1.0', sessionId: 'session-t', participatedInTranslation: false,
      },
      fidelityConfirmation: { status: 'confirmed', confirmedBy: human(), confirmedAt: '2026-01-12', rationale: 'Synthetic: every entry compared with the source.' },
    },
  };
}

const priorOrigin = (label: string, impact: string, decidedAt = '2026-01-11'): Fixture => ({
  type: 'prior-assessment', reference: { path: HISTORICAL_SOURCE_PATH, hash: UNBOUND },
  historicalClassification: { scale: 'synthetic-severity', label }, normalization: { impact, decision: decision(decidedAt) },
});
const historicalFinding = (e: Fixture, id: string): Fixture => e.findings.find((candidate: Fixture) => candidate.id === id);

/** Two historical findings carried into the evidence: H-1 (blocking, corrected) and H-2 (a test-coverage limitation). */
function withHistory(e: Fixture): void {
  e.findings.push(
    {
      ...finding('H-1', 'translation', 'privilege-boundary', 'ai-review', ['SD-3'], {
        disposition: 'fixed', resolution: { repository: 'devops-engineer-roadmap', commit: COMMIT }, decision: decision(),
      }),
      aliases: ['HA-1'], origin: priorOrigin('Blocking (synthetic privilege)', 'privilege-boundary'),
    },
    { ...finding('H-2', 'test-coverage-limitation', 'not-a-defect', 'automated-validation', [], { disposition: 'recorded-as-limitation' }), origin: priorOrigin('Non-blocking (limitation)', 'not-a-defect') },
  );
  member(e, 'SD-3').triggers.push({ type: 'corrected-blocking-finding', findingId: 'H-1' });
  e.limitations.entries.push({
    category: 'test-coverage', findingId: 'H-2', impact: 'not-a-defect', rationale: 'Synthetic rationale.',
    notVerified: ['Synthetic: the prior assessment did not execute the lab.'],
    mitigatingControls: { description: 'Synthetic: none.', compensatingDirectiveIds: [] },
    verification: [], disclosure: 'The prior assessment did not execute the lab.',
  });
  e.history = { register: { path: REGISTER_PATH, hash: UNBOUND } };
}

/**
 * A synthetic historical baseline: historical findings bound to REGISTER_PATH, with the register's
 * entries as required findings, and the given evidence continuity.
 */
function historicalBaseline(evidenceContinuity: Fixture = { status: 'first-evidence' }): Fixture {
  return {
    ...noHistoryBaseline(),
    applicability: { status: 'historical-findings', register: { path: REGISTER_PATH, hash: UNBOUND }, requiredFindings: historicalRegister().findings },
    evidenceContinuity,
  };
}

/** Valid evidence with a historical register and its repository source, required by the baseline. */
function historyScenario(edit: (e: Fixture) => void = () => {}): Scenario {
  const s = scenario((e) => { withHistory(e); edit(e); });
  s.artifacts = { [REGISTER_PATH]: historicalRegister(), [HISTORICAL_SOURCE_PATH]: HISTORICAL_SOURCE };
  s.baseline = historicalBaseline();
  return s;
}

/** Evidence for earlier content (another translation hash) with the same findings and register. */
function priorEvidence(edit: (p: Fixture) => void = () => {}): Fixture {
  const prior = evidenceV2();
  withHistory(prior);
  const earlier = JSON.parse(JSON.stringify(prior).replaceAll(TRANSLATION, OTHER)) as Fixture;
  edit(earlier);
  return earlier;
}

/** The current evidence supersedes priorPath(1); `chain` further superseded files follow it. */
function supersedingScenario(editPrior: (p: Fixture) => void = () => {}, editCurrent: (e: Fixture) => void = () => {}, chain = 1): Scenario {
  const s = historyScenario(editCurrent);
  for (let index = 1; index <= chain; index += 1) {
    const prior = priorEvidence(index === 1 ? editPrior : () => {});
    if (index < chain) prior.history.supersedes = { path: priorPath(index + 1), hash: UNBOUND };
    s.artifacts![priorPath(index)] = prior;
  }
  s.evidence.history.supersedes = { path: priorPath(1), hash: UNBOUND };
  s.baseline = historicalBaseline({ status: 'supersedes', evidence: { path: priorPath(1), hash: UNBOUND } });
  return s;
}

describe('historical findings: artifact resolution', () => {
  const scope = { moduleId: 'a' };

  it('restricts historical artifacts to the module directory, the locale and the accepted formats', () => {
    expect(artifactPathProblem(REGISTER_PATH, 'pt-BR', scope)).toBeUndefined();
    expect(artifactPathProblem(HISTORICAL_SOURCE_PATH, 'pt-BR', { ...scope, extensions: ['.md'] })).toBeUndefined();
    const rejected: [string, Fixture, string][] = [
      [`${ARTIFACTS}/b/historical-findings.json`, scope, `outside the allowlisted directory ${HISTORY_DIRECTORY}/`],
      [`${ARTIFACTS}/historical-findings.json`, scope, 'outside the allowlisted directory'],
      ['curriculum/locales/en/publication/artifacts/a/historical-findings.json', scope, 'outside the allowlisted directory'],
      [`${HISTORY_DIRECTORY}/../b/historical-findings.json`, scope, '".." segment'],
      [`${HISTORY_DIRECTORY}/./historical-findings.json`, scope, '"." or ".." segment'],
      [`${HISTORY_DIRECTORY}/.hidden/historical-findings.json`, scope, 'hidden'],
      ['.project-evidence/L04-publication/TFO/fidelity-assessment.md', { ...scope, extensions: ['.md'] }, 'outside the allowlisted directory'],
      [`/${REGISTER_PATH}`, scope, 'absolute'],
      [HISTORICAL_SOURCE_PATH, scope, 'is not a .json file'],
      [REGISTER_PATH, { ...scope, extensions: ['.md'] }, 'is not a .md file'],
    ];
    for (const [path, options, fragment] of rejected) expect(artifactPathProblem(path, 'pt-BR', options), path).toContain(fragment);
  });

  it('resolves only loaded regular files whose raw bytes hash to the reference', () => {
    const bytes = new TextEncoder().encode(HISTORICAL_SOURCE);
    const artifacts = new Map([[HISTORICAL_SOURCE_PATH, bytes]]);
    const md = { ...scope, extensions: ['.md'] };
    expect(resolvePublicationArtifact({ path: HISTORICAL_SOURCE_PATH, hash: sha(HISTORICAL_SOURCE) }, 'pt-BR', md, artifacts)).toEqual({ status: 'resolved', bytes });
    expect(resolvePublicationArtifact({ path: HISTORICAL_SOURCE_PATH, hash: OTHER }, 'pt-BR', md, artifacts)).toEqual({ status: 'hash-mismatch', actualHash: sha(HISTORICAL_SOURCE) });
    expect(resolvePublicationArtifact({ path: `${HISTORY_DIRECTORY}/missing.md`, hash: OTHER }, 'pt-BR', md, artifacts)).toEqual({ status: 'missing' });
    expect(resolvePublicationArtifact({ path: HISTORICAL_SOURCE_PATH, hash: sha(HISTORICAL_SOURCE) }, 'pt-BR', scope, artifacts).status).toBe('path-not-allowed');
  });
});

describe('historical findings: register', () => {
  it('accepts a confirmed register whose findings keep their IDs, aliases and verbatim labels', () => {
    expectPublishable(historyScenario());
  });

  it('accepts a private source, recording that only its hash and a person\'s confirmation stand behind it', () => {
    const s = historyScenario((e) => {
      for (const id of ['H-1', 'H-2']) historicalFinding(e, id).origin.reference = { path: 'private/synthetic-assessment.md', hash: sha(HISTORICAL_SOURCE) };
    });
    s.artifacts = { [REGISTER_PATH]: historicalRegister() };
    (s.artifacts[REGISTER_PATH] as Fixture).sources = [{
      sourceId: 'synthetic-assessment', availability: 'private', format: 'markdown',
      description: 'Synthetic: an assessment kept outside the repository.', hash: sha(HISTORICAL_SOURCE),
    }];
    expectPublishable(s);
    // A private source still binds the transcribed findings to its hash.
    const mismatch = structuredClone(s);
    historicalFinding(mismatch.evidence, 'H-1').origin.reference.hash = OTHER;
    expectRejected(mismatch, 'HISTORICAL_FINDING_DISCONTINUITY', 'attributes it to source "synthetic-assessment"');
  });

  it('blocks publication until a person confirms the transcription', () => {
    const s = historyScenario();
    (s.artifacts![REGISTER_PATH] as Fixture).transcription.fidelityConfirmation = { status: 'pending' };
    expectRejected(s, 'PUBLICATION_GATE_FAILED', 'has no human fidelity confirmation');
    const late = historyScenario();
    (late.artifacts![REGISTER_PATH] as Fixture).transcription.fidelityConfirmation.confirmedAt = '2026-01-14';
    expectRejected(late, 'INVALID_PUBLICATION_RECORD', 'history.register fidelityConfirmation confirmedAt 2026-01-14');
    const ai = historyScenario();
    (ai.artifacts![REGISTER_PATH] as Fixture).transcription.fidelityConfirmation.confirmedBy = { actorKind: 'ai-model', handle: 'synthetic-model' };
    expectRejected(ai, 'HISTORICAL_REGISTER_INVALID', 'Satisfy #/$defs/historicalFindingRegister');
  });

  it('rejects duplicate IDs and ambiguous aliases', () => {
    const duplicate = historyScenario();
    const register = duplicate.artifacts![REGISTER_PATH] as Fixture;
    register.findings.push({ ...register.findings[1] });
    expectRejected(duplicate, 'HISTORICAL_REGISTER_INVALID', 'lists finding ID H-2 more than once');
    for (const [aliases, fragment] of [[['HA-1'], 'HA-1 already names H-1'], [['H-1'], 'H-1 already names H-1'], [['H-2'], 'alias of itself']] as const) {
      const ambiguous = historyScenario();
      (ambiguous.artifacts![REGISTER_PATH] as Fixture).findings[1].aliases = [...aliases];
      expectRejected(ambiguous, 'HISTORICAL_REGISTER_INVALID', fragment);
    }
    const sharedSource = historyScenario();
    const sources = (sharedSource.artifacts![REGISTER_PATH] as Fixture).sources;
    sources.push({ ...sources[0] });
    expectRejected(sharedSource, 'HISTORICAL_REGISTER_INVALID', 'declares the source "synthetic-assessment" more than once');
    const undeclared = historyScenario();
    (undeclared.artifacts![REGISTER_PATH] as Fixture).findings[0].historicalClassification.scale = 'other-scale';
    expectRejected(undeclared, 'HISTORICAL_REGISTER_INVALID', 'undeclared scale "other-scale"');
  });

  it('rejects an unsupported, malformed or foreign register without interpreting it', () => {
    const version = historyScenario();
    (version.artifacts![REGISTER_PATH] as Fixture).registerVersion = 2;
    const rejected = expectRejected(version, 'HISTORICAL_REGISTER_INVALID', 'registerVersion 2, which is not supported');
    expect(messages(rejected.errors)).not.toContain('Satisfy #/$defs/historicalFindingRegister');
    const malformed = historyScenario();
    malformed.artifacts![REGISTER_PATH] = '{"registerVersion": 1,';
    expectRejected(malformed, 'HISTORICAL_REGISTER_INVALID', 'is not valid JSON');
    const foreign = historyScenario();
    (foreign.artifacts![REGISTER_PATH] as Fixture).module.id = 'b';
    expectRejected(foreign, 'HISTORICAL_REGISTER_INVALID', 'covers module pt-BR/b, not pt-BR/a');
  });

  it('rejects an incorrect source hash, a missing source and a source in an unsupported format', () => {
    const modified = historyScenario();
    modified.tamper = { [HISTORICAL_SOURCE_PATH]: `${HISTORICAL_SOURCE}| H-3 | Editorial |\n` };
    expectRejected(modified, 'PUBLICATION_ARTIFACT_HASH_MISMATCH', 'A historical source cannot change after it is transcribed');
    const missing = historyScenario();
    delete missing.artifacts![HISTORICAL_SOURCE_PATH];
    expectRejected(missing, 'PUBLICATION_ARTIFACT_INVALID', 'it never becomes a private source');
    const format = historyScenario();
    (format.artifacts![REGISTER_PATH] as Fixture).sources[0].format = 'json';
    expectRejected(format, 'PUBLICATION_ARTIFACT_INVALID', 'is not a .json file');
    const unreadable = historyScenario((e) => {
      for (const id of ['H-1', 'H-2']) historicalFinding(e, id).origin.reference.path = `${HISTORY_DIRECTORY}/sources/synthetic-assessment.json`;
    });
    delete unreadable.artifacts![HISTORICAL_SOURCE_PATH];
    unreadable.artifacts![`${HISTORY_DIRECTORY}/sources/synthetic-assessment.json`] = '{"truncated": ';
    const source = (unreadable.artifacts![REGISTER_PATH] as Fixture).sources[0];
    source.format = 'json';
    source.artifact.path = `${HISTORY_DIRECTORY}/sources/synthetic-assessment.json`;
    expectRejected(unreadable, 'HISTORICAL_REGISTER_INVALID', 'is not readable as UTF-8 JSON');
  });

  it('rejects a register or source outside the module directory, including traversal', () => {
    for (const path of [`${ARTIFACTS}/b/historical-findings.json`, 'curriculum/locales/en/publication/artifacts/a/historical-findings.json', `${HISTORY_DIRECTORY}/register.md`]) {
      const s = historyScenario((e) => { e.history.register.path = path; });
      expectRejected(s, 'PUBLICATION_ARTIFACT_INVALID', `history.register "${path}"`);
    }
    // Traversal and private paths are already refused by the schema pattern.
    for (const path of [`${HISTORY_DIRECTORY}/../b/historical-findings.json`, '.project-evidence/L04-publication/TFO/register.json']) {
      expectRejected(historyScenario((e) => { e.history.register.path = path; }), 'PUBLICATION_EVIDENCE_INVALID', '/history/register/path');
    }
    const source = historyScenario();
    (source.artifacts![REGISTER_PATH] as Fixture).sources[0].artifact.path = `${HISTORY_DIRECTORY}/../b/source.md`;
    expectRejected(source, 'HISTORICAL_REGISTER_INVALID', 'Satisfy #/$defs/historicalFindingRegister');
  });
});

describe('historical findings: continuity', () => {
  it('rejects a missing historical finding, whatever its disposition', () => {
    expectRejected(historyScenario((e) => {
      e.findings = e.findings.filter(({ id }: Fixture) => id !== 'H-1');
      member(e, 'SD-3').triggers.pop();
    }), 'HISTORICAL_FINDING_DISCONTINUITY', 'historical finding H-1 ("Blocking (synthetic privilege)" on synthetic-severity) is missing');
  });

  it('preserves a historical finding recorded as a limitation: it cannot disappear with its limitation entry', () => {
    expectRejected(historyScenario((e) => {
      e.findings = e.findings.filter(({ id }: Fixture) => id !== 'H-2');
      e.limitations.entries = e.limitations.entries.filter(({ findingId }: Fixture) => findingId !== 'H-2');
    }), 'HISTORICAL_FINDING_DISCONTINUITY', 'historical finding H-2 ("Non-blocking (limitation)" on synthetic-severity) is missing');
  });

  it('rejects a rewritten historical label or scale', () => {
    expectRejected(historyScenario((e) => { historicalFinding(e, 'H-1').origin.historicalClassification.label = 'Blocking'; }),
      'HISTORICAL_FINDING_DISCONTINUITY', 'records the historical classification "Blocking" on synthetic-severity');
    expectRejected(historyScenario((e) => { historicalFinding(e, 'H-2').origin.historicalClassification.label = 'non-blocking (limitation)'; }),
      'HISTORICAL_FINDING_DISCONTINUITY', 'never rewritten');
  });

  it('rejects relabeling a historical finding as a new finding or under another ID', () => {
    expectRejected(historyScenario((e) => { historicalFinding(e, 'H-2').origin = { type: 'this-assessment' }; }),
      'HISTORICAL_FINDING_DISCONTINUITY', 'historical finding H-2 is recorded with origin "this-assessment"');
    const renamed = expectRejected(historyScenario((e) => {
      const h2 = historicalFinding(e, 'H-2');
      h2.id = 'F-8';
      h2.aliases = ['H-2'];
      h2.origin = { type: 'this-assessment' };
      e.limitations.entries.find(({ findingId }: Fixture) => findingId === 'H-2').findingId = 'F-8';
    }), 'HISTORICAL_FINDING_DISCONTINUITY', 'it appears only as an alias of F-8');
    expect(messages(renamed.errors)).toContain('finding F-8 uses H-2, which identifies historical finding H-2');
    expectRejected(historyScenario((e) => { historicalFinding(e, 'H-1').aliases = []; }), 'HISTORICAL_FINDING_DISCONTINUITY', 'drops its historical alias HA-1');
    expectRejected(historyScenario((e) => { e.findings[0].aliases = ['HA-1']; historicalFinding(e, 'H-1').aliases = []; }),
      'HISTORICAL_FINDING_DISCONTINUITY', 'finding F-1 uses HA-1, which identifies historical finding H-1');
  });

  it('rejects a historical claim outside the register, and historical findings without a register', () => {
    expectRejected(historyScenario((e) => { e.findings[0].origin = priorOrigin('Editorial', 'editorial'); }),
      'HISTORICAL_FINDING_DISCONTINUITY', 'finding F-1 claims a historical classification from a prior assessment but is not in the historical finding register');
    expectRejected(historyScenario((e) => { delete e.history; }), 'HISTORICAL_FINDING_DISCONTINUITY', 'findings H-1, H-2 claim historical classifications');
  });

  it('never downgrades a blocking historical label to a nonblocking impact', () => {
    const s = historyScenario((e) => {
      const h1 = historicalFinding(e, 'H-1');
      h1.impact = 'editorial';
      h1.origin.normalization.impact = 'editorial';
      h1.disposition = { disposition: 'accepted', decision: decision() };
      member(e, 'SD-3').triggers.pop();
    });
    expectRejected(s, 'PUBLICATION_EVIDENCE_INVALID', '/findings/2/impact must be equal to one of the allowed values');
  });
});

describe('historical findings: superseded evidence', () => {
  it('accepts evidence that supersedes hash-bound earlier evidence along a bounded chain', () => {
    expectPublishable(supersedingScenario());
    expectPublishable(supersedingScenario(() => {}, () => {}, 2));
  });

  it('accepts a recorded human reclassification and a new human impact normalization', () => {
    expectPublishable(supersedingScenario((p) => { p.findings[0].class = 'source-content'; }, (e) => {
      e.findings[0].classHistory = [{ fromClass: 'source-content', toClass: 'translation', rationale: 'Synthetic: the defect is in the translation.', recordedBy: human(), recordedAt: '2026-01-12' }];
    }));
    expectPublishable(supersedingScenario(() => {}, (e) => {
      const h1 = historicalFinding(e, 'H-1');
      h1.impact = 'isolation';
      h1.origin.normalization = { impact: 'isolation', decision: { ...decision('2026-01-12'), rationale: 'Synthetic: renormalized after review.' } };
    }));
  });

  it('rejects missing, modified, invalid or foreign superseded evidence', () => {
    const missing = supersedingScenario();
    delete missing.artifacts![priorPath(1)];
    expectRejected(missing, 'PUBLICATION_ARTIFACT_INVALID', `the evidence superseded by ${EVIDENCE_PATH} ${priorPath(1)} does not exist as a regular file`);
    const modified = supersedingScenario();
    modified.tamper = { [priorPath(1)]: json(priorEvidence((p) => { p.findings.pop(); })) };
    expectRejected(modified, 'PUBLICATION_ARTIFACT_HASH_MISMATCH', 'Historical evidence cannot change after it is referenced');
    expectRejected(supersedingScenario((p) => { delete p.aiReview; }), 'PRIOR_EVIDENCE_INVALID', 'Satisfy #/$defs/publicationEvidenceV2');
    expectRejected(supersedingScenario((p) => { p.evidenceVersion = 1; }), 'PRIOR_EVIDENCE_INVALID', 'Only evidence version 2 can be superseded');
    expectRejected(supersedingScenario((p) => { p.id = 'b'; }), 'PRIOR_EVIDENCE_INVALID', 'covers pt-BR/b, not pt-BR/a');
    const text = supersedingScenario();
    text.artifacts![priorPath(1)] = '{"evidenceVersion": 2,';
    expectRejected(text, 'PRIOR_EVIDENCE_INVALID', 'is not valid JSON');
    const foreign = supersedingScenario();
    foreign.evidence.history.supersedes = { path: `${ARTIFACTS}/b/assessment-1.json`, hash: OTHER };
    expectRejected(foreign, 'PUBLICATION_ARTIFACT_INVALID', 'is outside the allowlisted directory');
  });

  it('rejects cyclic supersession and a chain longer than the explicit bound', () => {
    const cyclic = supersedingScenario(() => {}, () => {}, 2);
    (cyclic.artifacts![priorPath(2)] as Fixture).history.supersedes = { path: priorPath(1), hash: UNBOUND };
    expectRejected(cyclic, 'PRIOR_EVIDENCE_INVALID', `the supersession chain returns to ${priorPath(1)} from ${priorPath(2)}`);
    expectPublishable(supersedingScenario(() => {}, () => {}, MAX_SUPERSESSION_DEPTH));
    expectRejected(supersedingScenario(() => {}, () => {}, MAX_SUPERSESSION_DEPTH + 1), 'PRIOR_EVIDENCE_INVALID', `longer than ${MAX_SUPERSESSION_DEPTH} evidence files`);
  });

  it('rejects a finding of superseded evidence that disappears, even after its disposition changed', () => {
    expectRejected(supersedingScenario(withFixedBlocking), 'HISTORICAL_FINDING_DISCONTINUITY',
      `finding F-4 of the superseded evidence ${priorPath(1)} (translation, privilege-boundary, fixed) is missing`);
    // A limitation recorded in the superseded evidence is preserved too.
    expectRejected(supersedingScenario(() => {}, (e) => {
      e.findings = e.findings.filter(({ id }: Fixture) => id !== 'F-2');
      e.limitations.entries = e.limitations.entries.filter(({ findingId }: Fixture) => findingId !== 'F-2');
    }), 'HISTORICAL_FINDING_DISCONTINUITY', 'finding F-2 of the superseded evidence');
    const relabeled = expectRejected(supersedingScenario(() => {}, (e) => { e.findings[0].id = 'F-6'; e.findings[0].aliases = ['F-1']; }),
      'HISTORICAL_FINDING_DISCONTINUITY', 'finding F-6 uses F-1, which identifies finding F-1');
    expect(messages(relabeled.errors)).toContain('finding F-1 of the superseded evidence');
  });

  it('rejects a truncated or rewritten class history and a class change without a recorded reclassification', () => {
    const change = { fromClass: 'source-content', toClass: 'translation', rationale: 'Synthetic.', recordedBy: human(), recordedAt: '2026-01-11' };
    expectRejected(supersedingScenario((p) => { p.findings[0].classHistory = [change]; }), 'HISTORICAL_FINDING_DISCONTINUITY',
      'records 0 class change(s), which do not begin with the 1 recorded');
    expectRejected(supersedingScenario((p) => { p.findings[0].classHistory = [change]; }, (e) => { e.findings[0].classHistory = [{ ...change, rationale: 'Rewritten.' }]; }),
      'HISTORICAL_FINDING_DISCONTINUITY', 'never truncated or rewritten');
    expectRejected(supersedingScenario((p) => { p.findings[0].class = 'source-content'; }), 'HISTORICAL_FINDING_DISCONTINUITY',
      'moves from class "source-content"');
    // A reclassification is a person's decision: an AI actor never fits it.
    expectRejected(supersedingScenario((p) => { p.findings[0].class = 'source-content'; }, (e) => {
      e.findings[0].classHistory = [{ ...change, recordedBy: { actorKind: 'ai-model', handle: 'synthetic-model' } }];
    }), 'PUBLICATION_EVIDENCE_INVALID', '/findings/0/classHistory/0/recordedBy');
  });

  it('rejects a silent impact change and any downgrade of a blocking safety impact', () => {
    expectRejected(supersedingScenario(withFixedBlocking, (e) => {
      withFixedBlocking(e);
      const f4 = historicalFinding(e, 'F-4');
      f4.impact = 'editorial';
      f4.disposition = { disposition: 'accepted', decision: decision() };
      member(e, 'SD-3').triggers.pop();
    }), 'HISTORICAL_FINDING_DISCONTINUITY', 'has the safety impact "privilege-boundary"');
    expectRejected(supersedingScenario(withFixedBlocking, (e) => { withFixedBlocking(e); historicalFinding(e, 'F-4').impact = 'isolation'; }),
      'HISTORICAL_FINDING_DISCONTINUITY', 'changes impact from "privilege-boundary"');
    // Reusing the earlier normalization decision is not a new human decision.
    expectRejected(supersedingScenario(() => {}, (e) => {
      const h1 = historicalFinding(e, 'H-1');
      h1.impact = 'isolation';
      h1.origin.normalization.impact = 'isolation';
    }), 'HISTORICAL_FINDING_DISCONTINUITY', 'without a new human normalization decision');
  });

  it('rejects a rewritten resolution reference or historical origin', () => {
    expectRejected(supersedingScenario(() => {}, (e) => { historicalFinding(e, 'H-1').disposition.resolution.commit = 'fedcba9876543210fedcba9876543210fedcba98'; }),
      'HISTORICAL_FINDING_DISCONTINUITY', 'finding H-1 is still fixed but names another resolution');
    expectRejected(supersedingScenario((p) => { historicalFinding(p, 'H-2').origin.historicalClassification.label = 'Editorial'; }),
      'HISTORICAL_FINDING_DISCONTINUITY', 'Historical origins are never rewritten');
  });

  it('keeps the register append-only and never drops it', () => {
    // A later register may add entries to the earlier one.
    const grown = supersedingScenario((p) => { p.history.register.path = EARLIER_REGISTER_PATH; });
    const earlier = historicalRegister();
    earlier.findings.pop();
    grown.artifacts![EARLIER_REGISTER_PATH] = earlier;
    expectPublishable(grown);
    const shrunk = supersedingScenario((p) => { p.history.register.path = EARLIER_REGISTER_PATH; });
    const larger = historicalRegister();
    larger.findings.push({ id: 'H-3', aliases: [], sourceId: 'synthetic-assessment', historicalClassification: { scale: 'synthetic-severity', label: 'Editorial' } });
    shrunk.artifacts![EARLIER_REGISTER_PATH] = larger;
    expectRejected(shrunk, 'HISTORICAL_FINDING_DISCONTINUITY', `drops finding H-3 of the register of ${priorPath(1)}`);
    const changed = supersedingScenario((p) => { p.history.register.path = EARLIER_REGISTER_PATH; });
    const relabeled = historicalRegister();
    relabeled.scales[0].description = 'Rewritten description.';
    changed.artifacts![EARLIER_REGISTER_PATH] = relabeled;
    expectRejected(changed, 'HISTORICAL_FINDING_DISCONTINUITY', 'changes scale synthetic-severity');
    const missing = supersedingScenario((p) => { p.history.register.path = EARLIER_REGISTER_PATH; });
    expectRejected(missing, 'PUBLICATION_ARTIFACT_INVALID', `the register of ${priorPath(1)} ${EARLIER_REGISTER_PATH} does not exist`);
    expectRejected(supersedingScenario(() => {}, (e) => { delete e.history.register; }), 'HISTORICAL_FINDING_DISCONTINUITY', 'A register is never dropped');
  });
});

// ---- Historical baselines (ADR 0001, Amendment 4) --------------------------------------------
// Every baseline, register and evidence file below is synthetic. None of it is, or transcribes, TFO
// evidence, and no decision, confirmation or obligation here is real.

const NEW_REGISTER_PATH = `${HISTORY_DIRECTORY}/historical-findings-2.json`;
const archivedBaselinePath = (index: number): string => `${HISTORY_DIRECTORY}/baselines/baseline-${index}.json`;

/** Evidence without H-2: the finding, its limitation entry and nothing else removed. */
function withoutH2(e: Fixture): void {
  e.findings = e.findings.filter(({ id }: Fixture) => id !== 'H-2');
  e.limitations.entries = e.limitations.entries.filter(({ findingId }: Fixture) => findingId !== 'H-2');
}

/** Evidence that presents itself as history-free: no `history` and no historical finding. */
function withoutAnyHistory(e: Fixture): void {
  delete e.history;
  e.findings = e.findings.filter(({ origin }: Fixture) => origin.type !== 'prior-assessment');
  e.limitations.entries = e.limitations.entries.filter(({ findingId }: Fixture) => findingId !== 'H-2');
  member(e, 'SD-3').triggers = member(e, 'SD-3').triggers.filter(({ type }: Fixture) => type !== 'corrected-blocking-finding');
}

/** A revised baseline: the scenario's baseline becomes revision `index`, chained to archived predecessors. */
function revise(s: Scenario, predecessors: Fixture[]): Scenario {
  let later = s.baseline as Fixture;
  predecessors.forEach((earlier, index) => {
    later.revision = { type: 'revised', previous: { path: archivedBaselinePath(index + 1), hash: UNBOUND } };
    s.artifacts = { ...s.artifacts, [archivedBaselinePath(index + 1)]: earlier };
    later = earlier;
  });
  return s;
}
const earlierBaseline = (edit: (b: Fixture) => void = () => {}): Fixture => {
  const baseline = noHistoryBaseline();
  baseline.decision.decidedAt = '2026-01-05';
  edit(baseline);
  return baseline;
};

describe('historical baseline: the three omission experiments of audit L04-D9C-A', () => {
  // Each was accepted as publishable before the baseline existed (audit L04-D9C-A, blocker B2).
  it('1. rejects evidence without history when the baseline records historical findings', () => {
    const s = historyScenario(withoutAnyHistory);
    const rejected = expectRejected(s, 'HISTORICAL_FINDING_DISCONTINUITY', `names no historical finding register, but the historical baseline ${BASELINE_PATH} requires the register ${REGISTER_PATH} with historical findings H-1, H-2`);
    expect(messages(rejected.errors)).toContain(`historical finding H-1 ("Blocking (synthetic privilege)" on synthetic-severity, required by the historical baseline ${BASELINE_PATH}) is missing`);
    expect(messages(rejected.errors)).toContain('historical finding H-2 ("Non-blocking (limitation)" on synthetic-severity, required by the historical baseline');
  });

  it('2. rejects a finding removed from both the register and the evidence', () => {
    // A new, consistent register without H-2, and evidence without H-2.
    const s = historyScenario((e) => { withoutH2(e); e.history.register.path = NEW_REGISTER_PATH; });
    const shrunk = historicalRegister();
    shrunk.findings.pop();
    s.artifacts![NEW_REGISTER_PATH] = shrunk;
    const rejected = expectRejected(s, 'HISTORICAL_FINDING_DISCONTINUITY', `the historical finding register drops finding H-2 of the register of the historical baseline ${BASELINE_PATH}`);
    expect(messages(rejected.errors)).toContain('historical finding H-2 ("Non-blocking (limitation)" on synthetic-severity, required by the historical baseline');
    // The same removal made in place: the register the baseline binds no longer matches its hash.
    const inPlace = historyScenario(withoutH2);
    inPlace.tamper = { [REGISTER_PATH]: json({ ...historicalRegister(), findings: historicalRegister().findings.slice(0, 1) }) };
    const tampered = expectRejected(inPlace, 'PUBLICATION_ARTIFACT_HASH_MISMATCH', `${BASELINE_PATH}: the register of the historical baseline ${REGISTER_PATH} is bound to`);
    expect(codes(tampered.errors)).toContain('HISTORICAL_BASELINE_INVALID');
  });

  it('3. rejects abandoning earlier evidence by omitting supersedes', () => {
    const s = supersedingScenario();
    delete s.evidence.history.supersedes;
    expectRejected(s, 'PRIOR_EVIDENCE_DISCONTINUITY', `does not supersede ${priorPath(1)}, which the historical baseline ${BASELINE_PATH} requires`);
  });
});

describe('historical baseline: applicability', () => {
  it('accepts a module whose baseline establishes that no historical findings exist, without a register or fabricated findings', () => {
    const s = scenario();
    expect(s.evidence.history).toBeUndefined();
    expect(s.evidence.findings.some(({ origin }: Fixture) => origin.type === 'prior-assessment')).toBe(false);
    expectPublishable(s);
  });

  it('accepts a module with known historical findings and a complete, confirmed register', () => {
    expectPublishable(historyScenario());
    // The evidence's register may extend the baseline's register; the baseline is a floor.
    const grown = historyScenario((e) => {
      e.history.register.path = NEW_REGISTER_PATH;
      e.findings.push({ ...finding('H-3', 'translation', 'editorial', 'ai-review', [], { disposition: 'accepted', decision: decision() }), origin: priorOrigin('Editorial', 'editorial') });
    });
    const larger = historicalRegister();
    larger.findings.push({ id: 'H-3', aliases: [], sourceId: 'synthetic-assessment', historicalClassification: { scale: 'synthetic-severity', label: 'Editorial' } });
    grown.artifacts![NEW_REGISTER_PATH] = larger;
    expectPublishable(grown);
  });

  it('fails closed when the baseline is missing, whatever the evidence says', () => {
    for (const s of [scenario(), historyScenario(), supersedingScenario()]) {
      s.baseline = undefined;
      expectRejected(s, 'HISTORICAL_BASELINE_MISSING', `no historical baseline exists at ${BASELINE_PATH}`);
    }
  });

  it('rejects missing or unknown historical applicability', () => {
    const missing = scenario();
    delete (missing.baseline as Fixture).applicability;
    expectRejected(missing, 'HISTORICAL_BASELINE_INVALID', '/applicability must have required property');
    const unknown = scenario();
    (unknown.baseline as Fixture).applicability = { status: 'unknown' };
    expectRejected(unknown, 'HISTORICAL_APPLICABILITY_UNKNOWN', 'records historical applicability "unknown"');
    // An unknown applicability cannot be "resolved" by evidence that brings its own register.
    const withRegister = historyScenario();
    (withRegister.baseline as Fixture).applicability = { status: 'unknown' };
    expectRejected(withRegister, 'HISTORICAL_APPLICABILITY_UNKNOWN');
    const unrecognized = scenario();
    (unrecognized.baseline as Fixture).applicability = { status: 'not-applicable' };
    expectRejected(unrecognized, 'HISTORICAL_BASELINE_INVALID', 'Satisfy #/$defs/historicalBaseline');
  });

  it('rejects candidate evidence that declares no history when the baseline records historical findings', () => {
    // Without register and without historical findings, and with its own register but no findings.
    expectRejected(historyScenario(withoutAnyHistory), 'HISTORICAL_FINDING_DISCONTINUITY', 'Historical findings are never omitted by leaving the register out');
    const missingRegister = historyScenario((e) => { delete e.history.register; delete e.history; });
    expectRejected(missingRegister, 'HISTORICAL_FINDING_DISCONTINUITY', `requires the register ${REGISTER_PATH}`);
  });

  it('rejects evidence that records history the baseline says does not exist', () => {
    const s = historyScenario();
    s.baseline = noHistoryBaseline();
    expectRejected(s, 'HISTORICAL_FINDING_DISCONTINUITY', `establishes that no historical findings exist`);
  });

  it('rejects an empty register or an empty set of required findings despite known historical findings', () => {
    const emptyRegister = historyScenario((e) => { e.history.register.path = NEW_REGISTER_PATH; withoutAnyHistory(e); e.history = { register: { path: NEW_REGISTER_PATH, hash: UNBOUND } }; });
    emptyRegister.artifacts![NEW_REGISTER_PATH] = { ...historicalRegister(), findings: [] };
    expectRejected(emptyRegister, 'HISTORICAL_REGISTER_INVALID', '/findings must NOT have fewer than 1 items');
    const emptyRequired = historyScenario();
    (emptyRequired.baseline as Fixture).applicability.requiredFindings = [];
    expectRejected(emptyRequired, 'HISTORICAL_BASELINE_INVALID', '/applicability/requiredFindings must NOT have fewer than 1 items');
  });

  it('is never discovered from, or referenced by, the evidence', () => {
    // A baseline for another module never satisfies this module, and is itself invalid.
    const other = scenario();
    const rejected = evaluateWithBaselines(other, [{ id: 'b', baseline: { ...noHistoryBaseline(), module: { locale: 'pt-BR', id: 'b' } } }]);
    expect(codes(rejected.errors)).toEqual(['HISTORICAL_BASELINE_MISSING', 'HISTORICAL_BASELINE_INVALID']);
    expect(messages(rejected.errors)).toContain('names module "b", which is not a canonical module');
    // Evidence cannot name a baseline: the evidence schema has no such field.
    expectRejected(scenario((e) => { e.history = { baseline: { path: `${HISTORY_DIRECTORY}/baseline.json`, hash: OTHER } }; }), 'PUBLICATION_EVIDENCE_INVALID', '/history/baseline must NOT have additional properties');
  });
});

/** Evaluate a scenario with further baselines (by module) beside the scenario's own. */
function evaluateWithBaselines(s: Scenario, extra: { id: string; baseline: Fixture }[]) {
  const evidenceText = json(s.evidence);
  const overlay = structuredClone(s.overlay);
  overlay.publication.evidence.hash = publicationEvidenceHash(evidenceText);
  const artifacts: PublicationArtifactFile[] = CONSUMER_REPORT_CHECKS.map((checkId) => {
    const bytes = new TextEncoder().encode(json(s.reports[checkId]));
    const reference = s.evidence.automatedValidation.mandatory.find((check: Fixture) => check.checkId === checkId).verification.report;
    reference.hash = artifactHash(bytes);
    return { file: reference.path, bytes };
  });
  const text = json(s.evidence);
  overlay.publication.evidence.hash = publicationEvidenceHash(text);
  const readProducerFile = (commit: string, path: string): Uint8Array | undefined => {
    const files: Record<string, string> = { [ENGLISH_PATH]: s.english, [TRANSLATION_PATH]: s.translation };
    return commit === PRODUCER_COMMIT && files[path] !== undefined ? new TextEncoder().encode(files[path]) : undefined;
  };
  return validateLocalizationOverlays(
    [{ file: OVERLAY_PATH, directoryLocale: 'pt-BR', directoryKind: 'module', fileId: 'a', data: overlay }],
    CATALOG, { strictTranslations: true, readProducerFile },
    [{ file: TRANSLATION_PATH, locale: 'pt-BR', id: 'a', content: s.translation }],
    [{ file: EVIDENCE_PATH, locale: 'pt-BR', id: 'a', text }], artifacts,
    extra.map(({ id, baseline }) => ({ file: historicalBaselinePath('pt-BR', id), locale: 'pt-BR', id, text: json(baseline) })),
  );
}

describe('historical baseline: integrity and register binding', () => {
  it('rejects a baseline for another module or locale, a malformed or unsupported baseline', () => {
    const module = scenario();
    (module.baseline as Fixture).module.id = 'b';
    expectRejected(module, 'HISTORICAL_BASELINE_INVALID', 'covers module pt-BR/b, not pt-BR/a');
    const locale = scenario();
    (locale.baseline as Fixture).module.locale = 'en';
    // Only a supported locale fits the schema; a foreign supported locale is refused by the module check above.
    expectRejected(locale, 'HISTORICAL_BASELINE_INVALID', '/module/locale must be equal to one of the allowed values');
    const malformed = scenario();
    malformed.baseline = '{"baselineVersion": 1,';
    expectRejected(malformed, 'HISTORICAL_BASELINE_INVALID', 'is not valid JSON');
    const version = scenario();
    (version.baseline as Fixture).baselineVersion = 2;
    const rejected = expectRejected(version, 'HISTORICAL_BASELINE_INVALID', 'baselineVersion 2, which is not supported');
    expect(messages(rejected.errors)).not.toContain('Satisfy #/$defs/historicalBaseline');
    const ai = scenario();
    (ai.baseline as Fixture).decision.decidedBy = { actorKind: 'ai-model', handle: 'synthetic-model' };
    expectRejected(ai, 'HISTORICAL_BASELINE_INVALID', '/decision/decidedBy');
    const late = scenario();
    (late.baseline as Fixture).decision.decidedAt = '2026-01-14';
    expectRejected(late, 'INVALID_PUBLICATION_RECORD', 'historical baseline decision decidedAt 2026-01-14');
  });

  it('rejects a baseline whose required findings and register disagree', () => {
    const missing = historyScenario();
    (missing.baseline as Fixture).applicability.requiredFindings.pop();
    expectRejected(missing, 'HISTORICAL_BASELINE_INVALID', `does not require historical finding H-2, which the register ${REGISTER_PATH} it binds lists`);
    const extra = historyScenario();
    (extra.baseline as Fixture).applicability.requiredFindings.push({ id: 'H-3', aliases: [], sourceId: 'synthetic-assessment', historicalClassification: { scale: 'synthetic-severity', label: 'Editorial' } });
    expectRejected(extra, 'HISTORICAL_BASELINE_INVALID', `requires historical finding H-3, which the register ${REGISTER_PATH} it binds does not list`);
    const label = historyScenario();
    (label.baseline as Fixture).applicability.requiredFindings[0].historicalClassification.label = 'Blocking';
    expectRejected(label, 'HISTORICAL_BASELINE_INVALID', 'records historical finding H-1 differently from the register');
    const alias = historyScenario();
    (alias.baseline as Fixture).applicability.requiredFindings[0].aliases = [];
    expectRejected(alias, 'HISTORICAL_BASELINE_INVALID', 'records historical finding H-1 differently from the register');
    const unreadable = historyScenario();
    delete unreadable.artifacts![REGISTER_PATH];
    expectRejected(unreadable, 'HISTORICAL_BASELINE_INVALID', 'cannot be read or is invalid, so its required historical findings cannot be established');
  });

  it('rejects duplicate or ambiguous required finding identifiers', () => {
    const duplicate = historyScenario();
    const required = (duplicate.baseline as Fixture).applicability.requiredFindings;
    required.push({ ...required[1] });
    expectRejected(duplicate, 'HISTORICAL_BASELINE_INVALID', 'requiredFindings lists finding ID H-2 more than once');
    const ambiguous = historyScenario();
    (ambiguous.baseline as Fixture).applicability.requiredFindings[1].aliases = ['HA-1'];
    expectRejected(ambiguous, 'HISTORICAL_BASELINE_INVALID', 'HA-1 already names H-1');
  });

  it('rejects a removed required alias or a rewritten historical label, even with a consistent new register', () => {
    for (const [edit, fragment] of [
      [(register: Fixture) => { register.findings[0].aliases = []; }, 'changes finding H-1 of the register of the historical baseline'],
      [(register: Fixture) => { register.findings[0].historicalClassification.label = 'Blocking'; }, 'changes finding H-1 of the register of the historical baseline'],
    ] as const) {
      const s = historyScenario((e) => {
        e.history.register.path = NEW_REGISTER_PATH;
        const h1 = historicalFinding(e, 'H-1');
        h1.aliases = [];
        h1.origin.historicalClassification.label = 'Blocking';
      });
      const register = historicalRegister();
      edit(register);
      s.artifacts![NEW_REGISTER_PATH] = register;
      expectRejected(s, 'HISTORICAL_FINDING_DISCONTINUITY', fragment);
    }
    // Directly against the evidence, without a register of its own.
    expectRejected(historyScenario((e) => { historicalFinding(e, 'H-1').aliases = []; }), 'HISTORICAL_FINDING_DISCONTINUITY', 'drops its historical alias HA-1');
    expectRejected(historyScenario((e) => { historicalFinding(e, 'H-1').origin.historicalClassification.label = 'Blocking'; }), 'HISTORICAL_FINDING_DISCONTINUITY', 'never rewritten');
  });

  it('still blocks publication on a pending human fidelity confirmation of the register', () => {
    const s = historyScenario();
    (s.artifacts![REGISTER_PATH] as Fixture).transcription.fidelityConfirmation = { status: 'pending' };
    expectRejected(s, 'PUBLICATION_GATE_FAILED', 'has no human fidelity confirmation');
  });
});

describe('historical baseline: prior evidence continuity', () => {
  it('accepts first evidence, and evidence that supersedes exactly the required evidence', () => {
    expectPublishable(historyScenario());
    expectPublishable(supersedingScenario());
  });

  it('rejects evidence that pretends to be the first evidence', () => {
    const fresh = supersedingScenario();
    withoutAnyHistory(fresh.evidence);
    const rejected = expectRejected(fresh, 'PRIOR_EVIDENCE_DISCONTINUITY', 'Evidence never resets historical continuity by presenting itself as the first evidence');
    expect(codes(rejected.errors)).toContain('HISTORICAL_FINDING_DISCONTINUITY');
    // A no-history baseline that requires earlier evidence is not satisfied by first evidence either.
    const plain = scenario();
    (plain.baseline as Fixture).evidenceContinuity = { status: 'supersedes', evidence: { path: priorPath(1), hash: UNBOUND } };
    plain.artifacts = { [priorPath(1)]: JSON.parse(JSON.stringify(evidenceV2()).replaceAll(TRANSLATION, OTHER)) };
    expectRejected(plain, 'PRIOR_EVIDENCE_DISCONTINUITY', `does not supersede ${priorPath(1)}`);
  });

  it('rejects superseding other evidence than the required evidence, and superseding when none is required', () => {
    const other = supersedingScenario(() => {}, () => {}, 2);
    (other.baseline as Fixture).evidenceContinuity.evidence.path = priorPath(2);
    expectRejected(other, 'PRIOR_EVIDENCE_DISCONTINUITY', `supersedes ${priorPath(1)}`);
    const unrequired = supersedingScenario();
    (unrequired.baseline as Fixture).evidenceContinuity = { status: 'first-evidence' };
    expectRejected(unrequired, 'PRIOR_EVIDENCE_DISCONTINUITY', 'records no earlier evidence ("first-evidence")');
  });

  it('rejects required prior evidence that is missing, modified or invalid', () => {
    const missing = supersedingScenario();
    delete missing.artifacts![priorPath(1)];
    expectRejected(missing, 'PUBLICATION_ARTIFACT_INVALID', `${BASELINE_PATH}: the evidence required by the historical baseline ${priorPath(1)} does not exist`);
    const modified = supersedingScenario();
    modified.tamper = { [priorPath(1)]: json(priorEvidence((p) => { p.findings.pop(); })) };
    expectRejected(modified, 'PUBLICATION_ARTIFACT_HASH_MISMATCH', `${BASELINE_PATH}: the evidence required by the historical baseline`);
    expectRejected(supersedingScenario((p) => { delete p.aiReview; }), 'PRIOR_EVIDENCE_INVALID', `the evidence required by the historical baseline ${priorPath(1)}`);
    expectRejected(supersedingScenario((p) => { p.id = 'b'; }), 'PRIOR_EVIDENCE_INVALID', 'covers pt-BR/b, not pt-BR/a');
  });

  it('keeps cycle detection, the supersession bound and impact downgrade protection with a baseline', () => {
    const cyclic = supersedingScenario(() => {}, () => {}, 2);
    (cyclic.artifacts![priorPath(2)] as Fixture).history.supersedes = { path: priorPath(1), hash: UNBOUND };
    expectRejected(cyclic, 'PRIOR_EVIDENCE_INVALID', 'A cyclic supersession fails closed');
    expectPublishable(supersedingScenario(() => {}, () => {}, MAX_SUPERSESSION_DEPTH));
    expectRejected(supersedingScenario(() => {}, () => {}, MAX_SUPERSESSION_DEPTH + 1), 'PRIOR_EVIDENCE_INVALID', `longer than ${MAX_SUPERSESSION_DEPTH} evidence files`);
    expectRejected(supersedingScenario(withFixedBlocking, (e) => {
      withFixedBlocking(e);
      const f4 = historicalFinding(e, 'F-4');
      f4.impact = 'editorial';
      f4.disposition = { disposition: 'accepted', decision: decision() };
      member(e, 'SD-3').triggers.pop();
    }), 'HISTORICAL_FINDING_DISCONTINUITY', 'A blocking safety impact is never downgraded');
  });
});

describe('historical baseline: revisions', () => {
  it('accepts a revision that extends its archived predecessor', () => {
    // No history and first evidence, then historical findings.
    expectPublishable(revise(historyScenario(), [earlierBaseline()]));
    // The required evidence advances to evidence that supersedes it.
    const advanced = supersedingScenario(() => {}, () => {}, 2);
    expectPublishable(revise(advanced, [historicalBaseline({ status: 'supersedes', evidence: { path: priorPath(2), hash: UNBOUND } })]));
  });

  it('rejects a revision that withdraws historical findings, returns to unknown or drops a required finding', () => {
    const withdrawn = revise(scenario(), [{ ...historicalBaseline(), decision: earlierBaseline().decision }]);
    withdrawn.artifacts![REGISTER_PATH] = historicalRegister();
    withdrawn.artifacts![HISTORICAL_SOURCE_PATH] = HISTORICAL_SOURCE;
    expectRejected(withdrawn, 'HISTORICAL_BASELINE_INVALID', `declares "no-historical-findings", but the baseline it revises (${archivedBaselinePath(1)}) records historical findings`);
    const unknown = revise(scenario(), [earlierBaseline()]);
    (unknown.baseline as Fixture).applicability = { status: 'unknown' };
    expectRejected(unknown, 'HISTORICAL_BASELINE_INVALID', 'returns to "unknown"');
    const dropped = revise(historyScenario(), [earlierBaseline((b) => {
      b.applicability = { status: 'historical-findings', register: { path: REGISTER_PATH, hash: UNBOUND }, requiredFindings: [...historicalRegister().findings, { id: 'H-0', aliases: [], sourceId: 'synthetic-assessment', historicalClassification: { scale: 'synthetic-severity', label: 'Editorial' } }] };
    })]);
    expectRejected(dropped, 'HISTORICAL_BASELINE_INVALID', 'drops historical finding H-0, which the baseline it revises');
    const relabeled = revise(historyScenario(), [earlierBaseline((b) => {
      b.applicability = { status: 'historical-findings', register: { path: REGISTER_PATH, hash: UNBOUND }, requiredFindings: historicalRegister().findings };
      b.applicability.requiredFindings[0].aliases = ['HA-1', 'HA-9'];
    })]);
    expectRejected(relabeled, 'HISTORICAL_BASELINE_INVALID', 'changes historical finding H-1 of the baseline it revises');
  });

  it('rejects a revision that resets or diverts evidence continuity', () => {
    const reset = revise(historyScenario(), [earlierBaseline((b) => { b.evidenceContinuity = { status: 'supersedes', evidence: { path: priorPath(1), hash: UNBOUND } }; })]);
    reset.artifacts![priorPath(1)] = priorEvidence();
    expectRejected(reset, 'HISTORICAL_BASELINE_INVALID', 'Evidence continuity is never reset');
    // The required evidence moves to evidence that does not supersede the earlier requirement.
    const diverted = supersedingScenario();
    diverted.artifacts![priorPath(2)] = priorEvidence();
    expectRejected(revise(diverted, [historicalBaseline({ status: 'supersedes', evidence: { path: priorPath(2), hash: UNBOUND } })]),
      'HISTORICAL_BASELINE_INVALID', `requires ${priorPath(1)}, which does not supersede ${priorPath(2)}`);
  });

  it('rejects a missing, modified, foreign, back-dated, cyclic or overlong revision chain', () => {
    const missing = revise(scenario(), [earlierBaseline()]);
    delete missing.artifacts![archivedBaselinePath(1)];
    expectRejected(missing, 'PUBLICATION_ARTIFACT_INVALID', `the baseline revised by ${BASELINE_PATH} ${archivedBaselinePath(1)} does not exist`);
    const modified = revise(scenario(), [earlierBaseline()]);
    modified.tamper = { [archivedBaselinePath(1)]: json(earlierBaseline((b) => { b.decision.rationale = 'Rewritten.'; })) };
    expectRejected(modified, 'PUBLICATION_ARTIFACT_HASH_MISMATCH', 'Historical evidence cannot change after it is referenced');
    expectRejected(revise(scenario(), [earlierBaseline((b) => { b.module.id = 'b'; })]), 'HISTORICAL_BASELINE_INVALID', 'covers module pt-BR/b, not pt-BR/a');
    expectRejected(revise(scenario(), [earlierBaseline((b) => { b.decision.decidedAt = '2026-01-10'; })]), 'HISTORICAL_BASELINE_INVALID', 'before the baseline it revises');
    const cyclic = revise(scenario(), [earlierBaseline(), earlierBaseline()]);
    (cyclic.artifacts![archivedBaselinePath(2)] as Fixture).revision = { type: 'revised', previous: { path: archivedBaselinePath(1), hash: UNBOUND } };
    expectRejected(cyclic, 'HISTORICAL_BASELINE_INVALID', `the baseline revision chain returns to ${archivedBaselinePath(1)}`);
    const chain = (length: number): Fixture[] => Array.from({ length }, () => earlierBaseline());
    expectPublishable(revise(scenario(), chain(MAX_BASELINE_REVISION_DEPTH)));
    expectRejected(revise(scenario(), chain(MAX_BASELINE_REVISION_DEPTH + 1)), 'HISTORICAL_BASELINE_INVALID', `longer than ${MAX_BASELINE_REVISION_DEPTH} baselines`);
  });
});

describe('historical baseline: loading and standalone validation', () => {
  const load = async (root: string) => (await import('../scripts/validate-localization.js')).loadPublicationEvidence(root);

  it('loads regular baseline files and refuses links, directories and other files', async () => {
    const root = workspace({ [BASELINE_PATH]: json(noHistoryBaseline()), [EVIDENCE_PATH]: '{}\n' });
    const loaded = await load(root);
    expect(loaded.errors).toEqual([]);
    expect(loaded.baselines).toEqual([{ file: BASELINE_PATH, locale: 'pt-BR', id: 'a', text: json(noHistoryBaseline()) }]);
    expect(loaded.files.map(({ file }) => file)).toEqual([EVIDENCE_PATH]);

    const outside = workspace({ 'b.json': json(noHistoryBaseline()) });
    const refused = workspace({ [BASELINE_PATH]: json(noHistoryBaseline()), [`${dirname(BASELINE_PATH)}/nested/c.json`]: '{}\n', [`${dirname(BASELINE_PATH)}/notes.md`]: 'x\n' });
    symlinkSync(join(outside, 'b.json'), join(refused, dirname(BASELINE_PATH), 'b.json'));
    const result = await load(refused);
    expect(result.baselines.map(({ file }) => file)).toEqual([BASELINE_PATH]);
    expect(result.errors.map(({ file }) => file).sort()).toEqual([`${dirname(BASELINE_PATH)}/b.json`, `${dirname(BASELINE_PATH)}/nested`, `${dirname(BASELINE_PATH)}/notes.md`]);

    const linkedDirectory = workspace({ [EVIDENCE_PATH]: '{}\n' });
    symlinkSync(join(outside), join(linkedDirectory, dirname(BASELINE_PATH)));
    const linked = await load(linkedDirectory);
    expect(linked.baselines).toEqual([]);
    expect(linked.errors).toMatchObject([{ code: 'UNEXPECTED_ENTRY', file: dirname(BASELINE_PATH) }]);
  });

  it('checks a baseline that no gate revision 2 record consumes on its own', () => {
    const standalone = (baseline: Fixture | string) => validateLocalizationOverlays([], CATALOG, { strictTranslations: true }, [], [], [], [
      { file: BASELINE_PATH, locale: 'pt-BR', id: 'a', text: typeof baseline === 'string' ? baseline : json(baseline) },
    ]);
    expect(standalone(noHistoryBaseline()).errors).toEqual([]);
    expect(codes(standalone('{').errors)).toEqual(['HISTORICAL_BASELINE_INVALID']);
    expect(codes(standalone({ ...noHistoryBaseline(), applicability: { status: 'historical-findings', register: { path: REGISTER_PATH, hash: OTHER }, requiredFindings: historicalRegister().findings } }).errors))
      .toEqual(['PUBLICATION_ARTIFACT_INVALID', 'HISTORICAL_BASELINE_INVALID']);
    expect(codes(standalone({ ...noHistoryBaseline(), decision: { ...decision(), decidedAt: '2026-02-30' } }).errors)).toEqual(['HISTORICAL_BASELINE_INVALID']);
  });

  it('validates a historical baseline end to end from disk', () => {
    const cli = fileURLToPath(new URL('../scripts/validate-curriculum-cli.ts', import.meta.url));
    const root = workspace({
      'curriculum/manifest.json': json({ schemaVersion: 1, curriculumVersion: '9.8.7' }),
      'curriculum/competencies/a.json': json(competency('a')),
      'curriculum/tracks/foundations.json': json({ id: 'foundations', title: 'Synthetic track', competencyIds: ['a'] }),
      [ENGLISH_PATH]: ENGLISH,
      [BASELINE_PATH]: json({ ...noHistoryBaseline(), applicability: { status: 'unknown' } }),
    });
    const accepted = spawnSync(process.execPath, [cli, root, '--strict-translations'], { encoding: 'utf8' });
    expect(accepted.status, accepted.stderr).toBe(0);
    writeFileSync(join(root, BASELINE_PATH), json({ ...noHistoryBaseline(), module: { locale: 'pt-BR', id: 'b' } }));
    const rejected = spawnSync(process.execPath, [cli, root, '--strict-translations'], { encoding: 'utf8' });
    expect(rejected.status).toBe(1);
    expect(rejected.stderr).toContain(`[HISTORICAL_BASELINE_INVALID] ${BASELINE_PATH}`);
  });
});
