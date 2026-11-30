import { readFileSync } from 'node:fs';
import { Ajv2020 } from 'ajv/dist/2020.js';
import type { ValidateFunction } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';

// Schema-only tests for publication evidence version 2 (gate revision 2, ADR 0001 Amendment 3).
// Every value is synthetic: no real module, hash, model session, reviewer or decision is used.
// These tests check shape; cross-references and recomputation are validator rules, tested in
// tests/localization-publication-v2.test.ts.
// Includes the L04-D8A.1 alignment: objective risk tiers, historical classification with human
// normalization, not-a-defect for test-coverage limitations, whole-file binding and AI FAIL resolution.
/* eslint-disable @typescript-eslint/no-explicit-any */
type Fixture = Record<string, any>;

const schema = JSON.parse(
  readFileSync(new URL('../curriculum/schema/localization.schema.json', import.meta.url), 'utf8'),
) as { $id: string };
// Same options as the producer validator, so the definitions compile under strict mode.
const ajv = new Ajv2020({
  strict: true, allErrors: true, coerceTypes: false, useDefaults: false, removeAdditional: false, ownProperties: true,
});
ajv.addSchema(schema);
const compile = (name: string): ValidateFunction => {
  const validate = ajv.getSchema(`${schema.$id}#/$defs/${name}`);
  if (validate === undefined) throw new Error(`Missing schema definition ${name}`);
  return validate;
};
const versioned = compile('publicationEvidenceVersioned');
const v1 = compile('publicationEvidence');
const v2 = compile('publicationEvidenceV2');

const SOURCE = `sha256:${'a'.repeat(64)}`;
const TRANSLATION = `sha256:${'b'.repeat(64)}`;
const ARTIFACT = { path: 'synthetic/assessment.md', hash: `sha256:${'c'.repeat(64)}` };
const COMMIT = '0123456789abcdef0123456789abcdef01234567';
const REPORT_REFERENCE = { path: 'curriculum/locales/pt-BR/publication/artifacts/a-consumer-rendered-anchors.json', hash: `sha256:${'d'.repeat(64)}` };
const human = (handle = 'synthetic-maintainer'): Fixture => ({ actorKind: 'human', handle });
const range = (line: number): Fixture => ({ startLine: line, endLine: line });

function evidenceV1(): Fixture {
  return {
    evidenceVersion: 1, kind: 'module-publication-evidence', locale: 'pt-BR', id: 'a', basis: 'technical-gates', gateRevision: 1,
    sourceHash: SOURCE, translationHash: TRANSLATION,
    gates: {
      structuralValidation: { result: 'pass', performedAt: '2026-01-10', command: 'npm run validate:curriculum -- --strict-translations', errorCount: 0 },
      mechanicalParity: { result: 'pass', performedAt: '2026-01-10', checks: ['inline-code', 'links'] },
      safetyDirectiveCoverage: { result: 'pass', performedAt: '2026-01-10', directives: [{ id: 'SD-1', category: 'stop-condition', sourceLine: 9, translationLine: 9 }] },
      fidelityAssessment: { result: 'pass', performedAt: '2026-01-11', assessor: 'synthetic-model-b', independence: 'different-model' },
      securityAssessment: { result: 'pass', performedAt: '2026-01-11', assessor: 'synthetic-model-c' },
      safetySpotCheck: { result: 'pass', performedAt: '2026-01-12', performedBy: 'synthetic-maintainer', directiveIds: ['SD-1'], isTranslationReview: false },
    },
    limitations: { semanticCorrectnessProven: false, humanTranslationReview: false, translatedTextExecuted: false, statement: 'Synthetic statement.' },
    findings: [{
      id: 'F-1', gate: 'fidelityAssessment', target: 'translation', impact: 'editorial', disposition: 'accepted',
      rationale: 'Synthetic wording preference.', decidedBy: 'synthetic-maintainer', decidedAt: '2026-01-12',
    }],
  };
}

const check = (checkId: string, result = 'pass'): Fixture => ({
  checkId, result, performedAt: '2026-01-10T10:00:00Z', sourceHash: SOURCE, translationHash: TRANSLATION,
  verification: { type: 'producer-command', command: 'npm run validate:curriculum -- --strict-translations' }, findingIds: [],
});

const aiResult = (directiveId: string, result: string, line: number, findingIds: string[] = []): Fixture => ({
  directiveId, reviewedAt: '2026-01-11T09:00:00Z', sourceHash: SOURCE, translationHash: TRANSLATION,
  sourceLocation: range(line), translationLocation: range(line), result,
  rationale: 'Synthetic rationale.', findingIds, humanEscalationRequired: result !== 'PASS',
});

const aiPass = (passId: string, modelFamily: string, sessionId: string, results: Fixture[], purpose = 'assessment'): Fixture => ({
  passId,
  purpose,
  evaluator: {
    actorKind: 'ai-model', provider: 'synthetic-provider', modelFamily, model: `synthetic-${modelFamily}`,
    modelVersion: '1.0', sessionId, participatedInTranslation: false,
  },
  results,
});

const humanResult = (directiveId: string, line: number, result = 'PASS'): Fixture => ({
  directiveId, reviewer: human('synthetic-reviewer'), reviewedOn: '2026-01-12', inspected: 'source-and-translation',
  sourceHash: SOURCE, translationHash: TRANSLATION, sourceLocation: range(line), translationLocation: range(line),
  result, findingIds: [],
});

const decision = (): Fixture => ({ decidedBy: human(), decidedAt: '2026-01-12', rationale: 'Synthetic decision rationale.' });
const risk = (worstCredibleOutcome: string, control: string): Fixture => ({ worstCredibleOutcome, control, rationale: 'Synthetic risk rationale.' });
const priorOrigin = (scale: string, label: string, impact: string): Fixture => ({
  type: 'prior-assessment', reference: ARTIFACT, historicalClassification: { scale, label }, normalization: { impact, decision: decision() },
});

/** A complete, schema-valid version 2 evidence record covering every structure at least once. */
function evidenceV2(): Fixture {
  return {
    evidenceVersion: 2, kind: 'module-publication-evidence', locale: 'pt-BR', id: 'a', basis: 'technical-gates', gateRevision: 2,
    sourceHash: SOURCE, translationHash: TRANSLATION,
    safetyDirectives: [
      {
        id: 'SD-1', category: 'stop-condition', concerns: ['destructive-step-guard'], riskAssessment: risk('unrecoverable-harm', 'direct'),
        riskTier: 'critical', sourceLocation: range(9), translationLocation: range(9),
      },
      {
        id: 'SD-2', category: 'cleanup-boundary', concerns: [], riskAssessment: risk('recoverable-lab-state', 'indirect'),
        riskTier: 'standard', sourceLocation: { startLine: 12, endLine: 13 }, translationLocation: { startLine: 12, endLine: 13 },
      },
    ],
    automatedValidation: {
      mandatory: [
        check('source-translation-hash-binding'),
        { ...check('consumer-rendered-anchors'), verification: { type: 'consumer-check', repository: 'synthetic-consumer', commit: COMMIT, command: 'npm run build', report: REPORT_REFERENCE } },
      ],
      advisory: [
        { ...check('dangerous-command-detection', 'signals'), signalCount: 2, verification: { type: 'artifact', artifact: ARTIFACT } },
        { ...check('numbers-tables-lists', 'no-signals'), signalCount: 0 },
      ],
      inlineCodeDifferences: [{ differenceId: 'IC-S2-ADDED-AF98DB67-1', findingId: 'F-2', directiveIds: [] }],
      dangerousCommandSignals: {
        detectorRevision: 1,
        mappings: [
          { signalId: 'DC1-RFD-0A1B2C3D-1', classification: 'safety-directive', directiveIds: ['SD-1'] },
          { signalId: 'DC1-RDR-0A1B2C3D-2', classification: 'not-safety-relevant', decision: decision() },
        ],
      },
    },
    aiReview: {
      passes: [
        aiPass('pass-1', 'family-a', 'session-1', [aiResult('SD-1', 'PASS', 9), aiResult('SD-2', 'CLARIFICATION', 12, ['F-2'])]),
        aiPass('pass-2', 'family-b', 'session-2', [aiResult('SD-1', 'PASS', 9), aiResult('SD-2', 'PASS', 12)]),
      ],
      independence: { claimedLevel: 'strong', rationale: 'Synthetic: two model families in separate sessions.' },
      failResolutions: [],
    },
    humanSafetyReview: {
      isTranslationReview: false,
      criticalRiskBaseline: {
        recordedBy: human(), recordedAt: '2026-01-10T08:00:00Z', revision: { type: 'initial' },
        directives: [{ directiveId: 'SD-1', concerns: ['destructive-step-guard'], rationale: 'Synthetic: guards a deletion.' }],
      },
      reviewSet: [
        { directiveId: 'SD-1', triggers: [{ type: 'critical-risk-baseline' }, { type: 'contract-limitation-coverage', findingId: 'F-3' }] },
        { directiveId: 'SD-2', triggers: [{ type: 'ai-clarification-or-fail' }, { type: 'ai-disagreement' }, { type: 'corrected-blocking-finding', findingId: 'F-1' }, { type: 'content-changed', previousAssessment: ARTIFACT }] },
      ],
      results: [humanResult('SD-1', 9), { ...humanResult('SD-2', 12, 'NEEDS_CLARIFICATION'), rationale: 'Synthetic: scope unclear.' }],
    },
    findings: [
      {
        id: 'F-1', aliases: ['ST-1', 'MP-1'], class: 'translation', impact: 'cleanup-scope', summary: 'Synthetic narrowed cleanup scope.',
        identifiedBy: 'ai-review', directiveIds: ['SD-2'],
        origin: priorOrigin('gate-revision-1-impact', 'cleanup-scope', 'cleanup-scope'), classHistory: [],
        disposition: { disposition: 'fixed', resolution: { repository: 'devops-engineer-roadmap', commit: COMMIT }, decision: decision() },
      },
      {
        id: 'F-2', aliases: [], class: 'translation', impact: 'editorial', summary: 'Synthetic wording.', identifiedBy: 'ai-review',
        directiveIds: [], locations: { source: [], translation: [range(13)] },
        origin: { type: 'this-assessment' }, classHistory: [], disposition: { disposition: 'accepted', decision: decision() },
      },
      {
        id: 'F-3', aliases: ['SF-9'], class: 'contract-imposed-limitation', impact: 'stop-condition', summary: 'Synthetic: fenced messages stay in English.',
        identifiedBy: 'maintainer', directiveIds: ['SD-1'], origin: priorOrigin('synthetic-severity', 'Non-blocking (contract-mandated)', 'stop-condition'),
        classHistory: [{ fromClass: 'translation', toClass: 'contract-imposed-limitation', rationale: 'Synthetic: the contract forbids translating fences.', recordedBy: human(), recordedAt: '2026-01-11' }],
        disposition: { disposition: 'recorded-as-limitation' },
      },
      {
        id: 'F-4', aliases: [], class: 'consumer-implementation', impact: 'other-safety', summary: 'Synthetic disclosure wording.', identifiedBy: 'maintainer',
        directiveIds: [], origin: { type: 'this-assessment' }, classHistory: [],
        disposition: {
          disposition: 'consumer-resolved', decision: decision(),
          resolution: { repository: 'synthetic-consumer', commit: COMMIT, verification: { type: 'consumer-check', repository: 'synthetic-consumer', commit: COMMIT, command: 'npm test' } },
        },
      },
      {
        id: 'F-5', aliases: [], class: 'test-coverage-limitation', impact: 'not-a-defect', summary: 'Synthetic: translated text not executed.',
        identifiedBy: 'automated-validation', directiveIds: [], origin: { type: 'this-assessment' }, classHistory: [],
        disposition: { disposition: 'recorded-as-limitation' },
      },
      {
        id: 'F-6', aliases: [], class: 'source-content', impact: 'isolation', summary: 'Synthetic ambiguous English directive.',
        identifiedBy: 'human-safety-review', directiveIds: ['SD-2'], origin: { type: 'this-assessment' }, classHistory: [],
        disposition: { disposition: 'open' },
      },
    ],
    limitations: {
      semanticCorrectnessProven: false, humanTranslationReview: false, translatedTextExecuted: false,
      statement: 'Synthetic: semantic correctness is not proven and the translated text was not executed.',
      entries: [
        {
          category: 'contract-imposed', findingId: 'F-3', impact: 'stop-condition', contractRule: 'Fenced code stays untranslated (Amendment 1, item 7).',
          rationale: 'Synthetic rationale.', mitigatingControls: { description: 'Translated prose explains each failure path.', compensatingDirectiveIds: ['SD-1'] },
          verification: [{ type: 'artifact', artifact: ARTIFACT }],
          acceptance: { status: 'accepted', acceptedBy: human(), acceptedAt: '2026-01-12', rationale: 'Synthetic acceptance.' },
        },
        {
          category: 'test-coverage', findingId: 'F-5', impact: 'not-a-defect', rationale: 'Synthetic rationale.',
          notVerified: ['Synthetic: the translated commands were not run.'],
          mitigatingControls: { description: 'Synthetic: English lesson executed separately.', compensatingDirectiveIds: [] },
          verification: [], disclosure: 'The translated text was not executed.',
        },
      ],
    },
  };
}

const errorsOf = (validate: ValidateFunction, data: unknown): string[] =>
  validate(data) ? [] : (validate.errors ?? []).map((e) => `${e.instancePath} ${e.keyword}`);

function expectValid(data: unknown, validate = versioned): void {
  expect(errorsOf(validate, data)).toEqual([]);
}
function expectInvalid(data: unknown, path?: string, validate = versioned): void {
  const errors = errorsOf(validate, data);
  expect(errors.length).toBeGreaterThan(0);
  if (path !== undefined) expect(errors.some((e) => e.startsWith(`${path} `))).toBe(true);
}
function mutate(edit: (e: Fixture) => void, base: () => Fixture = evidenceV2): Fixture {
  const data = structuredClone(base());
  edit(data);
  return data;
}

describe('evidence version dispatch', () => {
  it('compiles every schema definition under strict options, as producer and consumer compile it', () => {
    const definitions = Object.keys((schema as unknown as { $defs: Record<string, unknown> }).$defs);
    expect(definitions).toEqual(expect.arrayContaining(['publicationEvidence', 'publicationEvidenceV2', 'publicationEvidenceVersioned']));
    for (const name of definitions) expect(() => compile(name)).not.toThrow();
    expect(() => new Ajv2020({ allErrors: true, strict: true }).compile(schema)).not.toThrow();
  });

  it('accepts existing evidence version 1 unchanged through both the version 1 and the dispatching definition', () => {
    const data = evidenceV1();
    const before = structuredClone(data);
    expectValid(data, v1);
    expectValid(data);
    expect(data).toEqual(before);
  });

  it('accepts a complete evidence version 2 record', () => {
    expectValid(evidenceV2(), v2);
    expectValid(evidenceV2());
  });

  it('rejects unsupported, missing or non-integer evidence versions', () => {
    for (const version of [0, 3, 99, '2', 2.5, null]) expectInvalid(mutate((e) => { e.evidenceVersion = version; }), '/evidenceVersion');
    expectInvalid(mutate((e) => { delete e.evidenceVersion; }));
  });

  it('never migrates implicitly: each version is read only with its own shape and gate revision', () => {
    expectInvalid(mutate((e) => { e.evidenceVersion = 2; }, evidenceV1));
    expectInvalid(mutate((e) => { e.evidenceVersion = 1; }));
    expectInvalid(mutate((e) => { e.gateRevision = 2; }, evidenceV1), '/gateRevision');
    expectInvalid(mutate((e) => { e.gateRevision = 1; }), '/gateRevision');
    expectInvalid(mutate((e) => { e.basis = 'human-review'; }), '/basis');
  });

  it('keeps the version 1 definition exactly as before: it rejects version 2 evidence', () => {
    expectInvalid(evidenceV2(), '', v1);
  });
});

describe('evidence version 2: required fields and unknown properties', () => {
  const requiredTopLevel = [
    'evidenceVersion', 'kind', 'locale', 'id', 'basis', 'gateRevision', 'sourceHash', 'translationHash',
    'safetyDirectives', 'automatedValidation', 'aiReview', 'humanSafetyReview', 'findings', 'limitations',
  ];
  it.each(requiredTopLevel)('rejects evidence without %s', (field) => {
    expectInvalid(mutate((e) => { delete e[field]; }), undefined, v2);
  });

  it('rejects missing nested fields', () => {
    expectInvalid(mutate((e) => { delete e.automatedValidation.mandatory[0].verification; }), '/automatedValidation/mandatory/0');
    expectInvalid(mutate((e) => { delete e.aiReview.passes[0].results[0].sourceHash; }), '/aiReview/passes/0/results/0');
    expectInvalid(mutate((e) => { delete e.aiReview.passes[0].results[0].rationale; }), '/aiReview/passes/0/results/0');
    expectInvalid(mutate((e) => { delete e.humanSafetyReview.results[0].translationHash; }), '/humanSafetyReview/results/0');
    expectInvalid(mutate((e) => { delete e.humanSafetyReview.criticalRiskBaseline.revision; }), '/humanSafetyReview/criticalRiskBaseline');
    expectInvalid(mutate((e) => { delete e.findings[0].aliases; }), '/findings/0');
    expectInvalid(mutate((e) => { delete e.findings[0].origin; }), '/findings/0');
    expectInvalid(mutate((e) => { delete e.safetyDirectives[0].riskTier; }), '/safetyDirectives/0');
  });

  it('rejects unknown properties at every object boundary', () => {
    const cases: [string, (e: Fixture) => void][] = [
      ['', (e) => { e.extra = true; }],
      ['/automatedValidation', (e) => { e.automatedValidation.extra = []; }],
      ['/automatedValidation/mandatory/0', (e) => { e.automatedValidation.mandatory[0].extra = 1; }],
      ['/aiReview/passes/0/evaluator', (e) => { e.aiReview.passes[0].evaluator.extra = 'x'; }],
      ['/aiReview/passes/0/results/0', (e) => { e.aiReview.passes[0].results[0].extra = 'x'; }],
      ['/humanSafetyReview', (e) => { e.humanSafetyReview.extra = 'x'; }],
      ['/humanSafetyReview/results/0', (e) => { e.humanSafetyReview.results[0].extra = 'x'; }],
      ['/findings/0', (e) => { e.findings[0].extra = 'x'; }],
      ['/findings/0/disposition', (e) => { e.findings[0].disposition.extra = 'x'; }],
      ['/limitations', (e) => { e.limitations.extra = 'x'; }],
      ['/limitations/entries/0', (e) => { e.limitations.entries[0].extra = 'x'; }],
    ];
    for (const [path, edit] of cases) expectInvalid(mutate(edit), path);
  });

  it('rejects abbreviated commits, non-UTC timestamps and malformed hashes', () => {
    expectInvalid(mutate((e) => { e.findings[0].disposition.resolution.commit = '3d69df4'; }), '/findings/0/disposition/resolution/commit');
    expectInvalid(mutate((e) => { e.aiReview.passes[0].results[0].reviewedAt = '2026-01-11T09:00:00+01:00'; }), '/aiReview/passes/0/results/0/reviewedAt');
    expectInvalid(mutate((e) => { e.automatedValidation.mandatory[0].sourceHash = 'sha256:short'; }), '/automatedValidation/mandatory/0/sourceHash');
  });
});

describe('evidence version 2: automated validation', () => {
  it('keeps mandatory and advisory checks separate', () => {
    expectInvalid(mutate((e) => { e.automatedValidation.mandatory.push(check('dangerous-command-detection')); }), '/automatedValidation/mandatory/2/checkId');
    expectInvalid(mutate((e) => { e.automatedValidation.advisory.push({ ...check('fenced-code-parity', 'no-signals'), signalCount: 0 }); }), '/automatedValidation/advisory/2/checkId');
  });

  it('gives advisory checks no pass result, and ties the signal count to the result', () => {
    expectInvalid(mutate((e) => { e.automatedValidation.advisory[1].result = 'pass'; }), '/automatedValidation/advisory/1/result');
    expectInvalid(mutate((e) => { e.automatedValidation.advisory[1].signalCount = 3; }), '/automatedValidation/advisory/1/signalCount');
    expectInvalid(mutate((e) => { e.automatedValidation.advisory[0].signalCount = 0; }), '/automatedValidation/advisory/0/signalCount');
  });

  it('rejects an unknown check identifier or result', () => {
    expectInvalid(mutate((e) => { e.automatedValidation.mandatory[0].checkId = 'trust-me'; }), '/automatedValidation/mandatory/0/checkId');
    expectInvalid(mutate((e) => { e.automatedValidation.mandatory[0].result = 'PASS'; }), '/automatedValidation/mandatory/0/result');
    expectInvalid(mutate((e) => { e.automatedValidation.mandatory = []; }), '/automatedValidation/mandatory');
  });
});

describe('evidence version 2: AI review', () => {
  it('rejects an invalid directive result', () => {
    for (const result of ['pass', 'NEEDS_CLARIFICATION', 'UNKNOWN', '']) {
      expectInvalid(mutate((e) => { e.aiReview.passes[0].results[0].result = result; }), '/aiReview/passes/0/results/0/result');
    }
  });

  it('requires at least two evaluation passes', () => {
    expectInvalid(mutate((e) => { e.aiReview.passes.pop(); }), '/aiReview/passes');
  });

  it.each(['provider', 'modelFamily', 'model', 'modelVersion', 'sessionId', 'participatedInTranslation'])(
    'rejects an evaluator without independence metadata field %s', (field) => {
      expectInvalid(mutate((e) => { delete e.aiReview.passes[1].evaluator[field]; }), '/aiReview/passes/1/evaluator');
    },
  );

  it('requires a limitation statement for limited or insufficient independence and rejects unknown levels', () => {
    expectInvalid(mutate((e) => { e.aiReview.independence = { claimedLevel: 'limited', rationale: 'Same family.' }; }), '/aiReview/independence');
    expectInvalid(mutate((e) => { e.aiReview.independence = { claimedLevel: 'insufficient', rationale: 'One session.' }; }), '/aiReview/independence');
    expectInvalid(mutate((e) => { e.aiReview.independence = { claimedLevel: 'total', rationale: 'x' }; }), '/aiReview/independence');
    expectInvalid(mutate((e) => { delete e.aiReview.independence; }), '/aiReview');
    expectValid(mutate((e) => { e.aiReview.independence = { claimedLevel: 'limited', rationale: 'Same family, separate sessions.', limitationStatement: 'Synthetic limitation.' }; }));
  });

  it('never accepts an AI evaluator as a human or a human as an AI evaluator', () => {
    expectInvalid(mutate((e) => { e.aiReview.passes[0].evaluator = human(); }), '/aiReview/passes/0/evaluator');
    expectInvalid(mutate((e) => { e.aiReview.passes[0].evaluator.actorKind = 'human'; }), '/aiReview/passes/0/evaluator/actorKind');
  });
});

describe('evidence version 2: human safety review', () => {
  const aiAsHuman = (): Fixture => ({ ...evidenceV2().aiReview.passes[0].evaluator });

  it('rejects AI review represented as human review', () => {
    expectInvalid(mutate((e) => { e.humanSafetyReview.results[0].reviewer = aiAsHuman(); }), '/humanSafetyReview/results/0/reviewer');
    expectInvalid(mutate((e) => { e.humanSafetyReview.results[0].reviewer.actorKind = 'ai-model'; }), '/humanSafetyReview/results/0/reviewer/actorKind');
    expectInvalid(mutate((e) => { e.humanSafetyReview.results[0].result = 'CLARIFICATION'; }), '/humanSafetyReview/results/0/result');
    expectInvalid(mutate((e) => { e.humanSafetyReview.results[0].model = 'synthetic-family-a'; }), '/humanSafetyReview/results/0');
    expectInvalid(mutate((e) => { e.humanSafetyReview.results.push(aiResult('SD-1', 'PASS', 9)); }), '/humanSafetyReview/results/2');
    expectInvalid(mutate((e) => { e.humanSafetyReview.criticalRiskBaseline.recordedBy = aiAsHuman(); }), '/humanSafetyReview/criticalRiskBaseline/recordedBy');
  });

  it('is never a translation review and records inspection of both texts', () => {
    expectInvalid(mutate((e) => { e.humanSafetyReview.isTranslationReview = true; }), '/humanSafetyReview/isTranslationReview');
    expectInvalid(mutate((e) => { e.humanSafetyReview.results[0].inspected = 'translation'; }), '/humanSafetyReview/results/0/inspected');
    expectInvalid(mutate((e) => { e.humanSafetyReview.results[0].reviewer = { actorKind: 'human', handle: 'Synthetic Person <x@example.com>' }; }), '/humanSafetyReview/results/0/reviewer/handle');
  });

  it('requires a rationale for every non-PASS human result', () => {
    expectInvalid(mutate((e) => { delete e.humanSafetyReview.results[1].rationale; }), '/humanSafetyReview/results/1');
    expectInvalid(mutate((e) => { e.humanSafetyReview.results[0].result = 'FAIL'; }), '/humanSafetyReview/results/0');
  });

  it('allows evidence that honestly records no human result yet', () => {
    expectValid(mutate((e) => { e.humanSafetyReview.results = []; }));
  });

  it('requires a trigger for every review-set member and rejects unknown triggers', () => {
    expectInvalid(mutate((e) => { e.humanSafetyReview.reviewSet[0].triggers = []; }), '/humanSafetyReview/reviewSet/0/triggers');
    expectInvalid(mutate((e) => { e.humanSafetyReview.reviewSet[0].triggers = [{ type: 'ai-pass' }]; }), '/humanSafetyReview/reviewSet/0/triggers/0');
    expectInvalid(mutate((e) => { e.humanSafetyReview.reviewSet[1].triggers = [{ type: 'content-changed' }]; }), '/humanSafetyReview/reviewSet/1/triggers/0');
    expectInvalid(mutate((e) => { e.humanSafetyReview.reviewSet[1].triggers = [{ type: 'corrected-blocking-finding' }]; }), '/humanSafetyReview/reviewSet/1/triggers/0');
  });

  it('requires a rationale for a revised baseline', () => {
    expectInvalid(mutate((e) => { e.humanSafetyReview.criticalRiskBaseline.revision = { type: 'revised', previous: ARTIFACT }; }), '/humanSafetyReview/criticalRiskBaseline/revision');
    expectValid(mutate((e) => { e.humanSafetyReview.criticalRiskBaseline.revision = { type: 'revised', previous: ARTIFACT, rationale: 'Synthetic.' }; }));
  });
});

describe('evidence version 2: findings', () => {
  it('rejects an invalid finding class or impact', () => {
    for (const value of ['editorial', 'source', 'security', '']) expectInvalid(mutate((e) => { e.findings[1].class = value; }), '/findings/1/class');
    expectInvalid(mutate((e) => { e.findings[1].impact = 'cosmetic'; }), '/findings/1/impact');
  });

  it('never changes a carried-over impact silently: the impact equals its human normalization', () => {
    expectInvalid(mutate((e) => { e.findings[0].impact = 'editorial'; }), '/findings/0/impact');
    expectInvalid(mutate((e) => { e.findings[0].impact = 'isolation'; }), '/findings/0/impact');
    expectInvalid(mutate((e) => { e.findings[2].impact = 'editorial'; }), '/findings/2/impact');
  });

  it('allows only fixed for a translation or source-content finding with a safety impact', () => {
    expectInvalid(mutate((e) => { e.findings[0].disposition = { disposition: 'accepted', decision: decision() }; }), '/findings/0/disposition/disposition');
    expectInvalid(mutate((e) => { e.findings[5].disposition = { disposition: 'accepted', decision: decision() }; }), '/findings/5/disposition/disposition');
    expectInvalid(mutate((e) => { e.findings[5].disposition = { disposition: 'recorded-as-limitation' }; }), '/findings/5/disposition/disposition');
  });

  it('matches dispositions to the finding class', () => {
    expectInvalid(mutate((e) => { e.findings[3].disposition = evidenceV2().findings[0].disposition; }), '/findings/3/disposition/disposition');
    expectInvalid(mutate((e) => { e.findings[2].disposition = evidenceV2().findings[0].disposition; }), '/findings/2/disposition/disposition');
    expectInvalid(mutate((e) => { e.findings[4].disposition = { disposition: 'accepted', decision: decision() }; }), '/findings/4/disposition/disposition');
    expectInvalid(mutate((e) => { e.findings[1].disposition = { disposition: 'recorded-as-limitation' }; }), '/findings/1/disposition/disposition');
  });

  it('requires a human decision and a resolution reference for closed findings', () => {
    expectInvalid(mutate((e) => { delete e.findings[0].disposition.decision; }), '/findings/0/disposition');
    expectInvalid(mutate((e) => { delete e.findings[0].disposition.resolution; }), '/findings/0/disposition');
    expectInvalid(mutate((e) => { e.findings[1].disposition.decision.decidedBy = aiPass('p', 'f', 's', []).evaluator; }), '/findings/1/disposition/decision/decidedBy');
    expectInvalid(mutate((e) => { e.findings[3].disposition.resolution.verification = { type: 'producer-command', command: 'npm test' }; }), '/findings/3/disposition/resolution/verification');
    expectInvalid(mutate((e) => { e.findings[0].disposition = { disposition: 'open', decision: decision() }; }), '/findings/0/disposition');
  });

  it('records reclassification as an attributed human change', () => {
    expectInvalid(mutate((e) => { delete e.findings[2].classHistory[0].recordedBy; }), '/findings/2/classHistory/0');
    expectInvalid(mutate((e) => { e.findings[2].classHistory[0].impact = 'editorial'; }), '/findings/2/classHistory/0');
  });
});

describe('evidence version 2: limitations', () => {
  it('rejects an invalid limitation structure', () => {
    expectInvalid(mutate((e) => { e.limitations.entries[0].category = 'contract'; }), '/limitations/entries/0');
    expectInvalid(mutate((e) => { delete e.limitations.entries[0].findingId; }), '/limitations/entries/0');
    expectInvalid(mutate((e) => { delete e.limitations.entries[0].contractRule; }), '/limitations/entries/0');
    expectInvalid(mutate((e) => { e.limitations.entries[0].verification = []; }), '/limitations/entries/0');
    expectInvalid(mutate((e) => { e.limitations.entries[1].acceptance = { status: 'pending' }; }), '/limitations/entries/1');
    expectInvalid(mutate((e) => { delete e.limitations.entries[1].disclosure; }), '/limitations/entries/1');
  });

  it('requires compensating directives for a safety-impact contract-imposed limitation', () => {
    expectInvalid(mutate((e) => { e.limitations.entries[0].mitigatingControls.compensatingDirectiveIds = []; }), '/limitations/entries/0');
  });

  it('requires complete human acceptance fields and never accepts AI acceptance', () => {
    for (const field of ['acceptedBy', 'acceptedAt', 'rationale']) {
      expectInvalid(mutate((e) => { delete e.limitations.entries[0].acceptance[field]; }), '/limitations/entries/0');
    }
    expectInvalid(mutate((e) => { e.limitations.entries[0].acceptance.acceptedBy = aiPass('p', 'f', 's', []).evaluator; }), '/limitations/entries/0');
    expectValid(mutate((e) => { e.limitations.entries[0].acceptance = { status: 'pending' }; }));
  });

  it('keeps the gate revision 1 limitation statements and never claims a human translation review', () => {
    expectInvalid(mutate((e) => { e.limitations.semanticCorrectnessProven = true; }), '/limitations/semanticCorrectnessProven');
    expectInvalid(mutate((e) => { e.limitations.humanTranslationReview = true; }), '/limitations/humanTranslationReview');
    expectInvalid(mutate((e) => { delete e.limitations.entries; }), '/limitations');
  });
});

describe('evidence version 2: publication authorization stays in the record', () => {
  it('rejects authorization or eligibility fields in the evidence', () => {
    for (const field of ['approvedBy', 'approvedAt', 'publicationAuthorization', 'technicallyEligible']) {
      expectInvalid(mutate((e) => { e[field] = field === 'approvedAt' ? '2026-01-13' : 'synthetic-maintainer'; }), '');
    }
  });
});

describe('evidence version 2: objective risk classification', () => {
  it('requires concerns and a recorded risk assessment on every directive', () => {
    expectInvalid(mutate((e) => { delete e.safetyDirectives[0].concerns; }), '/safetyDirectives/0');
    expectInvalid(mutate((e) => { delete e.safetyDirectives[0].riskAssessment; }), '/safetyDirectives/0');
    for (const field of ['worstCredibleOutcome', 'control', 'rationale']) {
      expectInvalid(mutate((e) => { delete e.safetyDirectives[0].riskAssessment[field]; }), '/safetyDirectives/0/riskAssessment');
    }
  });

  it('allows an empty concerns list for a directive that carries none of the six concerns', () => {
    const data = evidenceV2();
    expect(data.safetyDirectives[1].concerns).toEqual([]);
    expectValid(data);
  });

  it('accepts only the six governance concerns, without duplicates', () => {
    for (const concern of ['data-loss', 'Secret-handling', 'network', '']) {
      expectInvalid(mutate((e) => { e.safetyDirectives[0].concerns = [concern]; }), '/safetyDirectives/0/concerns/0');
      expectInvalid(mutate((e) => { e.humanSafetyReview.criticalRiskBaseline.directives[0].concerns = [concern]; }), '/humanSafetyReview/criticalRiskBaseline/directives/0/concerns/0');
    }
    expectInvalid(mutate((e) => { e.safetyDirectives[0].concerns = ['isolation', 'isolation']; }), '/safetyDirectives/0/concerns');
    expectInvalid(mutate((e) => { e.humanSafetyReview.criticalRiskBaseline.directives[0].concerns = []; }), '/humanSafetyReview/criticalRiskBaseline/directives/0/concerns');
  });

  const table: [string, string, string][] = [
    ['unrecoverable-harm', 'direct', 'critical'],
    ['unrecoverable-harm', 'indirect', 'high'],
    ['recoverable-lab-state', 'direct', 'high'],
    ['recoverable-lab-state', 'indirect', 'standard'],
    ['no-state-change', 'indirect', 'standard'],
  ];
  it.each(table)('derives the tier from the determinations: %s + %s = %s, and rejects every other tier', (outcome, control, tier) => {
    const set = (riskTier: string) => mutate((e) => {
      Object.assign(e.safetyDirectives[0], { concerns: ['isolation'], riskAssessment: risk(outcome, control), riskTier });
    });
    expectValid(set(tier));
    for (const other of ['critical', 'high', 'standard'].filter((t) => t !== tier)) expectInvalid(set(other), '/safetyDirectives/0/riskTier');
  });

  it('never makes a directive critical only because it carries a concern', () => {
    const allConcerns = ['irreversible-deletion-or-replacement', 'privilege-permission-or-ownership', 'destructive-step-guard',
      'destructive-target-identification', 'secret-handling', 'isolation'];
    const data = (riskTier: string) => mutate((e) => {
      Object.assign(e.safetyDirectives[0], { concerns: allConcerns, riskAssessment: risk('recoverable-lab-state', 'direct'), riskTier });
    });
    expectInvalid(data('critical'), '/safetyDirectives/0/riskTier');
    expectValid(data('high'));
  });

  it('rejects inconsistent determinations and unknown values', () => {
    expectInvalid(mutate((e) => { e.safetyDirectives[0].concerns = []; }), '/safetyDirectives/0/concerns');
    expectInvalid(mutate((e) => { Object.assign(e.safetyDirectives[1], { riskAssessment: risk('no-state-change', 'direct') }); }), '/safetyDirectives/1/riskAssessment/control');
    expectInvalid(mutate((e) => { e.safetyDirectives[0].riskAssessment.worstCredibleOutcome = 'catastrophic'; }), '/safetyDirectives/0/riskAssessment/worstCredibleOutcome');
    expectInvalid(mutate((e) => { e.safetyDirectives[0].riskAssessment.control = 'partial'; }), '/safetyDirectives/0/riskAssessment/control');
    expectInvalid(mutate((e) => { e.safetyDirectives[0].riskTier = 'medium'; }), '/safetyDirectives/0/riskTier');
  });
});

describe('evidence version 2: historical classification and normalization', () => {
  it.each(['Blocking', 'Non-blocking', 'Editorial', 'Non-blocking (limitation)', 'Blocking class (privilege; AI classification)'])(
    'keeps the historical label %s verbatim and separate from the normalized impact', (label) => {
      const data = mutate((e) => { e.findings[2].origin = priorOrigin('synthetic-severity', label, 'stop-condition'); });
      expectValid(data);
      expect(data.findings[2].origin.historicalClassification.label).toBe(label);
      expect(data.findings[2].impact).toBe('stop-condition');
    },
  );

  it('requires the scale, the label and a human normalization decision with a rationale', () => {
    for (const field of ['scale', 'label']) {
      expectInvalid(mutate((e) => { delete e.findings[2].origin.historicalClassification[field]; }), '/findings/2/origin');
    }
    expectInvalid(mutate((e) => { delete e.findings[2].origin.normalization; }), '/findings/2/origin');
    expectInvalid(mutate((e) => { delete e.findings[2].origin.normalization.decision; }), '/findings/2/origin');
    expectInvalid(mutate((e) => { delete e.findings[2].origin.normalization.decision.rationale; }), '/findings/2/origin');
    expectInvalid(mutate((e) => { e.findings[2].origin.normalization.decision.decidedBy = aiPass('p', 'f', 's', []).evaluator; }), '/findings/2/origin');
    expectInvalid(mutate((e) => { e.findings[2].origin.historicalClassification.scale = 'Synthetic Severity'; }), '/findings/2/origin');
  });

  it('no longer accepts the conflated originalImpact field', () => {
    expectInvalid(mutate((e) => { e.findings[0].origin = { type: 'prior-assessment', reference: ARTIFACT, originalImpact: 'cleanup-scope' }; }), '/findings/0/origin');
    expectInvalid(mutate((e) => { e.findings[0].origin.originalImpact = 'cleanup-scope'; }), '/findings/0/origin');
  });

  it('rejects a normalized impact that differs from the finding impact', () => {
    expectInvalid(mutate((e) => { e.findings[2].origin.normalization.impact = 'isolation'; }), '/findings/2/impact');
  });

  it('never normalizes a historical Blocking label to editorial or not-a-defect', () => {
    for (const label of ['Blocking', 'blocking', 'Blocking (contract classification; no safety weakening)']) {
      expectInvalid(mutate((e) => {
        Object.assign(e.findings[1], { origin: priorOrigin('synthetic-severity', label, 'editorial') });
      }), '/findings/1/impact');
    }
    expectInvalid(mutate((e) => {
      Object.assign(e.findings[4], { origin: priorOrigin('synthetic-severity', 'Blocking', 'not-a-defect') });
    }), '/findings/4/impact');
    expectValid(mutate((e) => { Object.assign(e.findings[1], { origin: priorOrigin('synthetic-severity', 'Non-blocking', 'editorial') }); }));
  });

  it('on the gate revision 1 impact scale, keeps the impact exactly equal to the historical label', () => {
    expectInvalid(mutate((e) => { e.findings[0].origin = priorOrigin('gate-revision-1-impact', 'cleanup-scope', 'editorial'); e.findings[0].impact = 'editorial'; }), '/findings/0/impact');
    expectInvalid(mutate((e) => { e.findings[0].origin.historicalClassification.label = 'Blocking'; }), '/findings/0/origin/historicalClassification/label');
  });
});

describe('evidence version 2: test-coverage limitations and not-a-defect', () => {
  it('requires not-a-defect for a test-coverage limitation finding and entry', () => {
    for (const impact of ['editorial', 'other-safety']) {
      expectInvalid(mutate((e) => { e.findings[4].impact = impact; }), '/findings/4/impact');
      expectInvalid(mutate((e) => { e.limitations.entries[1].impact = impact; }), '/limitations/entries/1');
    }
  });

  it('rejects not-a-defect for every other class and for contract-imposed entries', () => {
    for (const index of [0, 1, 2, 3, 5]) expectInvalid(mutate((e) => { e.findings[index].impact = 'not-a-defect'; }), `/findings/${index}/impact`);
    expectInvalid(mutate((e) => { e.limitations.entries[0].impact = 'not-a-defect'; }), '/limitations/entries/0');
    expectInvalid(mutate((e) => { e.findings[0].impact = 'not-a-defect'; }, evidenceV1), '/findings/0/impact', v1);
  });

  it('requires a disclosure of what was not verified', () => {
    expectInvalid(mutate((e) => { delete e.limitations.entries[1].notVerified; }), '/limitations/entries/1');
    expectInvalid(mutate((e) => { e.limitations.entries[1].notVerified = []; }), '/limitations/entries/1');
    expectInvalid(mutate((e) => { e.limitations.entries[1].notVerified = [' ']; }), '/limitations/entries/1');
    expectInvalid(mutate((e) => { delete e.limitations.entries[1].disclosure; }), '/limitations/entries/1');
  });

  it('never leaves unexecuted translated text implicit', () => {
    expectInvalid(mutate((e) => { e.limitations.entries.pop(); }), '/limitations/entries');
    expectValid(mutate((e) => { e.limitations.entries.pop(); e.limitations.translatedTextExecuted = true; }));
  });

  it('keeps the limitation finding and its identifier in the audit trail', () => {
    expectInvalid(mutate((e) => { e.findings[4].disposition = { disposition: 'fixed', resolution: { repository: 'devops-engineer-roadmap', commit: COMMIT }, decision: decision() }; }), '/findings/4/disposition/disposition');
    expectInvalid(mutate((e) => { e.findings[4].id = 'not-an-id'; }), '/findings/4/id');
  });
});

/** A FAIL in an assessment pass, resolved as a false positive by an investigation and a new independent assessment. */
function evidenceWithFailResolution(): Fixture {
  return mutate((e) => {
    e.aiReview.passes[0].results[0] = aiResult('SD-1', 'FAIL', 9, ['F-7']);
    e.aiReview.passes.push(aiPass('pass-3', 'family-c', 'session-3', [{ ...aiResult('SD-1', 'PASS', 9), reviewedAt: '2026-01-11T15:00:00Z' }], 'false-positive-reassessment'));
    e.aiReview.failResolutions = [{
      id: 'FR-1', directiveId: 'SD-1', failedPassIds: ['pass-1'],
      investigation: { summary: 'Synthetic: the reported narrowing is not present in the bound text.', artifact: ARTIFACT },
      reassessmentPassIds: ['pass-3'], findingIds: ['F-7'], decision: decision(),
    }];
    e.findings.push({
      id: 'F-7', aliases: [], class: 'translation', impact: 'stop-condition', summary: 'Synthetic AI-reported narrowing.', identifiedBy: 'ai-review',
      directiveIds: ['SD-1'], origin: { type: 'this-assessment' }, classHistory: [],
      disposition: { disposition: 'false-positive', failResolutionId: 'FR-1', decision: decision() },
    });
  });
}

describe('evidence version 2: AI FAIL representation', () => {
  it('represents an unresolved AI FAIL honestly, with no resolution', () => {
    expectValid(mutate((e) => { e.aiReview.passes[0].results[0] = aiResult('SD-1', 'FAIL', 9); }));
  });

  it('accepts a false-positive resolution only with an investigation, a new independent assessment and a human decision', () => {
    expectValid(evidenceWithFailResolution());
    const resolution = '/aiReview/failResolutions/0';
    for (const field of ['failedPassIds', 'investigation', 'reassessmentPassIds', 'decision', 'directiveId', 'findingIds']) {
      expectInvalid(mutate((e) => { delete e.aiReview.failResolutions[0][field]; }, evidenceWithFailResolution), resolution);
    }
    expectInvalid(mutate((e) => { e.aiReview.failResolutions[0].reassessmentPassIds = []; }, evidenceWithFailResolution), `${resolution}/reassessmentPassIds`);
    expectInvalid(mutate((e) => { e.aiReview.failResolutions[0].failedPassIds = []; }, evidenceWithFailResolution), `${resolution}/failedPassIds`);
    expectInvalid(mutate((e) => { delete e.aiReview.failResolutions[0].investigation.artifact; }, evidenceWithFailResolution), `${resolution}/investigation`);
    expectInvalid(mutate((e) => { e.aiReview.failResolutions[0].decision.decidedBy = aiPass('p', 'f', 's', []).evaluator; }, evidenceWithFailResolution), `${resolution}/decision/decidedBy`);
  });

  it('offers no unrestricted override', () => {
    expectInvalid(mutate((e) => { e.aiReview.failResolutions[0].override = true; }, evidenceWithFailResolution), '/aiReview/failResolutions/0');
    expectInvalid(mutate((e) => { e.aiReview.overrides = []; }, evidenceWithFailResolution), '/aiReview');
    expectInvalid(mutate((e) => { e.findings[6].disposition = { disposition: 'accepted', decision: decision() }; }, evidenceWithFailResolution), '/findings/6/disposition/disposition');
    expectInvalid(mutate((e) => { e.findings[6].disposition = { disposition: 'overridden', decision: decision() }; }, evidenceWithFailResolution), '/findings/6/disposition');
  });

  it('allows false-positive only for AI-identified translation or source-content findings, with a named resolution', () => {
    for (const identifiedBy of ['human-safety-review', 'maintainer', 'automated-validation']) {
      expectInvalid(mutate((e) => { e.findings[6].identifiedBy = identifiedBy; }, evidenceWithFailResolution), '/findings/6/identifiedBy');
    }
    expectInvalid(mutate((e) => { delete e.findings[6].disposition.failResolutionId; }, evidenceWithFailResolution), '/findings/6/disposition');
    expectInvalid(mutate((e) => { e.findings[3].disposition = { disposition: 'false-positive', failResolutionId: 'FR-1', decision: decision() }; }, evidenceWithFailResolution), '/findings/3/disposition/disposition');
    expectInvalid(mutate((e) => { e.findings[4].disposition = { disposition: 'false-positive', failResolutionId: 'FR-1', decision: decision() }; }, evidenceWithFailResolution), '/findings/4/disposition/disposition');
  });

  it('requires two assessment passes; reassessment passes never count toward them', () => {
    expectInvalid(mutate((e) => { e.aiReview.passes[1].purpose = 'false-positive-reassessment'; }, evidenceWithFailResolution), '/aiReview/passes');
    expectInvalid(mutate((e) => { delete e.aiReview.passes[0].purpose; }), '/aiReview/passes/0');
    expectInvalid(mutate((e) => { e.aiReview.passes[0].purpose = 'override'; }), '/aiReview/passes/0/purpose');
    expectInvalid(mutate((e) => { delete e.aiReview.failResolutions; }), '/aiReview');
  });
});

describe('evidence version 2: full-file hash binding', () => {
  it('rejects paragraph-level or per-directive content hashes and reusable approvals', () => {
    expectInvalid(mutate((e) => { e.safetyDirectives[0].sourceTextHash = SOURCE; }), '/safetyDirectives/0');
    expectInvalid(mutate((e) => { e.safetyDirectives[0].riskAssessment.paragraphHash = SOURCE; }), '/safetyDirectives/0/riskAssessment');
    expectInvalid(mutate((e) => { e.humanSafetyReview.results[0].paragraphHash = TRANSLATION; }), '/humanSafetyReview/results/0');
    expectInvalid(mutate((e) => { e.humanSafetyReview.results[0].reusedFrom = ARTIFACT; }), '/humanSafetyReview/results/0');
    expectInvalid(mutate((e) => { e.aiReview.passes[0].results[0].validForHashes = [SOURCE]; }), '/aiReview/passes/0/results/0');
  });

  it('binds every result to whole-file hashes', () => {
    expectInvalid(mutate((e) => { delete e.aiReview.passes[0].results[0].translationHash; }), '/aiReview/passes/0/results/0');
    expectInvalid(mutate((e) => { delete e.humanSafetyReview.results[0].sourceHash; }), '/humanSafetyReview/results/0');
    expectInvalid(mutate((e) => { delete e.automatedValidation.mandatory[0].translationHash; }), '/automatedValidation/mandatory/0');
  });
});

describe('evidence version 2: unknown properties in the aligned structures', () => {
  it('rejects unknown properties in risk, history, normalization and FAIL resolution objects', () => {
    const cases: [string, (e: Fixture) => void][] = [
      ['/safetyDirectives/0/riskAssessment', (e) => { e.safetyDirectives[0].riskAssessment.extra = 'x'; }],
      ['/findings/0/origin', (e) => { e.findings[0].origin.historicalClassification.extra = 'x'; }],
      ['/findings/0/origin', (e) => { e.findings[0].origin.normalization.extra = 'x'; }],
      ['/aiReview/failResolutions/0', (e) => { e.aiReview.failResolutions[0].extra = 'x'; }],
      ['/aiReview/failResolutions/0/investigation', (e) => { e.aiReview.failResolutions[0].investigation.extra = 'x'; }],
      ['/findings/6/disposition', (e) => { e.findings[6].disposition.extra = 'x'; }],
      ['/limitations/entries/1', (e) => { e.limitations.entries[1].extra = 'x'; }],
    ];
    for (const [path, edit] of cases) expectInvalid(mutate(edit, evidenceWithFailResolution), path);
  });
});

describe('evidence version 2: inline code differences and dangerous-command signals (L04-D8D)', () => {
  it('requires both mapping lists, which may be empty', () => {
    expectInvalid(mutate((e) => { delete e.automatedValidation.inlineCodeDifferences; }), '/automatedValidation', v2);
    expectInvalid(mutate((e) => { delete e.automatedValidation.dangerousCommandSignals; }), '/automatedValidation', v2);
    expectValid(mutate((e) => { e.automatedValidation.inlineCodeDifferences = []; e.automatedValidation.dangerousCommandSignals.mappings = []; }));
  });

  it('accepts only deterministic difference and signal identifiers', () => {
    for (const id of ['IC-S0-MISSING-0A1B2C3D-1', 'IC-S12-REORDERED-FFFFFFFF-9999']) {
      expectValid(mutate((e) => { e.automatedValidation.inlineCodeDifferences[0].differenceId = id; }));
    }
    for (const id of ['F-2', 'IC-S1-ADDED-af98db67-1', 'IC-S1-CHANGED-AF98DB67-1', 'IC-S1-ADDED-AF98DB67-0', 'IC-S1-ADDED-AF98DB6-1', 'IC-S1-ADDED-AF98DB67-1\n']) {
      expectInvalid(mutate((e) => { e.automatedValidation.inlineCodeDifferences[0].differenceId = id; }), '/automatedValidation/inlineCodeDifferences/0/differenceId');
    }
    for (const id of ['DC1-XYZ-0A1B2C3D-1', 'DC2-RFD-0A1B2C3D-1', 'DC1-RFD-0A1B2C3D', 'SD-1']) {
      expectInvalid(mutate((e) => { e.automatedValidation.dangerousCommandSignals.mappings[0].signalId = id; }), '/automatedValidation/dangerousCommandSignals/mappings/0');
    }
  });

  it('requires a finding and a directive list for every inline code difference mapping', () => {
    expectInvalid(mutate((e) => { delete e.automatedValidation.inlineCodeDifferences[0].findingId; }), '/automatedValidation/inlineCodeDifferences/0');
    expectInvalid(mutate((e) => { delete e.automatedValidation.inlineCodeDifferences[0].directiveIds; }), '/automatedValidation/inlineCodeDifferences/0');
    expectInvalid(mutate((e) => { e.automatedValidation.inlineCodeDifferences[0].directiveIds = ['SD-1', 'SD-1']; }), '/automatedValidation/inlineCodeDifferences/0/directiveIds');
    expectInvalid(mutate((e) => { e.automatedValidation.inlineCodeDifferences[0].accepted = true; }), '/automatedValidation/inlineCodeDifferences/0');
  });

  it('accepts only detector revision 1', () => {
    for (const revision of [0, 2, '1', 1.5]) {
      expectInvalid(mutate((e) => { e.automatedValidation.dangerousCommandSignals.detectorRevision = revision; }), '/automatedValidation/dangerousCommandSignals/detectorRevision');
    }
    expectInvalid(mutate((e) => { e.automatedValidation.dangerousCommandSignals.signals = []; }), '/automatedValidation/dangerousCommandSignals');
  });

  it('classifies each signal exactly one way: linked to directives, or not safety relevant by a person', () => {
    const at = '/automatedValidation/dangerousCommandSignals/mappings/0';
    expectInvalid(mutate((e) => { e.automatedValidation.dangerousCommandSignals.mappings[0].directiveIds = []; }), at);
    expectInvalid(mutate((e) => { e.automatedValidation.dangerousCommandSignals.mappings[0].decision = decision(); }), at);
    expectInvalid(mutate((e) => { e.automatedValidation.dangerousCommandSignals.mappings[0].classification = 'unknown'; }), at);
    const notRelevant = '/automatedValidation/dangerousCommandSignals/mappings/1';
    expectInvalid(mutate((e) => { delete e.automatedValidation.dangerousCommandSignals.mappings[1].decision; }), notRelevant);
    expectInvalid(mutate((e) => { e.automatedValidation.dangerousCommandSignals.mappings[1].decision.decidedBy = { ...evidenceV2().aiReview.passes[0].evaluator }; }), notRelevant);
    expectInvalid(mutate((e) => { delete e.automatedValidation.dangerousCommandSignals.mappings[1].decision.rationale; }), notRelevant);
  });

  it('accepts optional finding locations as whole-file line ranges without hashes', () => {
    expectValid(mutate((e) => { delete e.findings[1].locations; }));
    expectInvalid(mutate((e) => { delete e.findings[1].locations.source; }), '/findings/1/locations');
    expectInvalid(mutate((e) => { e.findings[1].locations.translationHash = TRANSLATION; }), '/findings/1/locations');
    expectInvalid(mutate((e) => { e.findings[1].locations.translation = [{ startLine: 0, endLine: 1 }]; }), '/findings/1/locations/translation/0/startLine');
  });
});

describe('gate revision 1 compatibility after the alignment', () => {
  it('leaves the version 1 directive and finding shapes unchanged', () => {
    expectInvalid(mutate((e) => { e.gates.safetyDirectiveCoverage.directives[0].concerns = ['isolation']; }, evidenceV1), '/gates/safetyDirectiveCoverage/directives/0', v1);
    expectInvalid(mutate((e) => { e.findings[0].historicalClassification = { scale: 'x', label: 'Blocking' }; }, evidenceV1), '/findings/0', v1);
    expectValid(evidenceV1(), v1);
  });

  it('adds no inline code mapping, signal mapping or finding location to version 1', () => {
    expectInvalid(mutate((e) => { e.gates.mechanicalParity.inlineCodeDifferences = []; }, evidenceV1), '/gates/mechanicalParity', v1);
    expectInvalid(mutate((e) => { e.dangerousCommandSignals = { detectorRevision: 1, mappings: [] }; }, evidenceV1), '', v1);
    expectInvalid(mutate((e) => { e.findings[0].locations = { source: [], translation: [] }; }, evidenceV1), '/findings/0', v1);
  });
});

describe('consumer verification reports and restricted artifact references (schema)', () => {
  const report = compile('consumerVerificationReport');
  const artifactReference = compile('publicationArtifactReference');
  const base = (checkId = 'consumer-rendered-anchors'): Fixture => ({
    reportVersion: 1, kind: 'consumer-verification-report', checkId,
    producer: { repository: 'devops-engineer-roadmap', commit: COMMIT },
    consumer: { repository: 'devops-skill-tree', commit: COMMIT },
    module: { locale: 'pt-BR', id: 'a' }, sourceHash: SOURCE, translationHash: TRANSLATION,
    command: { text: `npm run verify:publication -- --locale pt-BR --module a --check ${checkId}`, exitCode: 0 },
    generatedAt: '2026-01-10T10:00:00Z',
    supported: { gateRevisions: [1, 2], evidenceVersions: [1, 2], localizationVersions: [1, 2] },
    hashVectors: [{ vectorId: 'ascii', inputBase64: 'YQ==', hash: SOURCE }],
    ...(checkId === 'consumer-rendered-anchors' ? { renderedHeadingIds: ['a'] } : {}),
  });
  const edited = (edit: (r: Fixture) => void, checkId?: string): Fixture => { const r = base(checkId); edit(r); return r; };

  it('accepts a complete report for each consumer-produced check', () => {
    expectValid(base(), report);
    expectValid(base('producer-consumer-compatibility'), report);
  });

  it('has no result field and rejects unknown properties, versions and kinds', () => {
    expectInvalid(edited((r) => { r.result = 'PASS'; }), '', report);
    expectInvalid(edited((r) => { r.producer.branch = 'main'; }), '/producer', report);
    for (const version of [0, 2, '1']) expectInvalid(edited((r) => { r.reportVersion = version; }), '/reportVersion', report);
    expectInvalid(edited((r) => { r.kind = 'module-publication-evidence'; }), '/kind', report);
    expectInvalid(edited((r) => { r.checkId = 'inline-code-parity'; }), '/checkId', report);
  });

  it('requires full commits, a successful exit, well-formed vectors and support lists', () => {
    expectInvalid(edited((r) => { r.producer.commit = 'abc1234'; }), '/producer/commit', report);
    expectInvalid(edited((r) => { r.command.exitCode = 1; }), '/command/exitCode', report);
    expectInvalid(edited((r) => { r.hashVectors[0].inputBase64 = 'not base64!'; }), '/hashVectors/0/inputBase64', report);
    expectInvalid(edited((r) => { r.hashVectors = []; }), '/hashVectors', report);
    expectInvalid(edited((r) => { r.supported.gateRevisions = []; }), '/supported/gateRevisions', report);
    expectInvalid(edited((r) => { delete r.supported.localizationVersions; }), '/supported', report);
  });

  it('requires rendered heading IDs for the anchors check only', () => {
    expectInvalid(edited((r) => { delete r.renderedHeadingIds; }), '', report);
    expectInvalid(edited((r) => { r.renderedHeadingIds = []; }, 'producer-consumer-compatibility'), '', report);
  });

  it('restricts artifact references to normalized paths under the locale artifacts directory', () => {
    const ok = { path: 'curriculum/locales/pt-BR/publication/artifacts/a-report.json', hash: SOURCE };
    expectValid(ok, artifactReference);
    for (const path of [
      '/etc/passwd', 'curriculum/locales/pt-BR/publication/artifacts/../a.json', 'curriculum/locales/pt-BR/publication/artifacts/.hidden.json',
      'curriculum/locales/pt-BR/publication/artifacts/a.md', 'curriculum/locales/pt-BR/publication/a.json', 'curriculum\\locales\\a.json',
      'curriculum/locales/pt-BR/publication/artifacts//a.json', '.project-evidence/a.json',
    ]) expectInvalid({ ...ok, path }, '/path', artifactReference);
    expectInvalid({ ...ok, hash: 'sha256:abc' }, '/hash', artifactReference);
  });

  it('requires a hash-bound report for the consumer-produced mandatory checks only', () => {
    const consumerCheck = (checkId: string, verification: Fixture): Fixture => mutate((e) => {
      e.automatedValidation.mandatory = [{ ...check(checkId), verification }];
    });
    const plain = { type: 'consumer-check', repository: 'devops-skill-tree', commit: COMMIT, command: 'npm test' };
    for (const checkId of ['consumer-rendered-anchors', 'producer-consumer-compatibility']) {
      expectValid(consumerCheck(checkId, { ...plain, report: REPORT_REFERENCE }), v2);
      expectInvalid(consumerCheck(checkId, plain), '/automatedValidation/mandatory/0/verification', v2);
      expectInvalid(consumerCheck(checkId, { type: 'producer-command', command: 'true' }), '/automatedValidation/mandatory/0/verification', v2);
    }
    // Other checks cannot carry an unverified report reference.
    expectInvalid(consumerCheck('markdown-structure', { ...plain, report: REPORT_REFERENCE }), '/automatedValidation/mandatory/0/verification', v2);
    expectValid(consumerCheck('markdown-structure', plain), v2);
  });
});
