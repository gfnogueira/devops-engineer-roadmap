import { createHash } from 'node:crypto';
import {
  CONSUMER_REPORT_CHECKS, checkConsumerReport, type ConsumerReportCheckId, type ProducerFileReader,
} from './consumer-verification-report.js';
import { parseMarkdown } from './markdown-references.js';
import { checkPublicationHistory, type HistoricalBaselineFile } from './publication-history.js';
import type { LocalizationIssueCode } from './validate-localization.js';

/**
 * Gate revision 2 rules for module publication evidence version 2 (ADR 0001, Amendment 3, as
 * aligned by its section 10; curriculum contract, "Evidence version 2 schema").
 *
 * The caller has already checked the record, the evidence file hash and the evidence schema
 * (`#/$defs/publicationEvidenceV2`). This module checks what the schema cannot express:
 * identifiers, references, locations, ordering, recomputed checks, AI independence, the risk
 * baseline, the mandatory human-review set, findings, limitations, AI FAIL resolutions, individual
 * inline code differences and dangerous-command signals (detector revision 1).
 *
 * It never establishes that a person or model really performed what the evidence records, that a
 * human risk judgment is correct, or that the translation is semantically faithful. It checks that
 * the recorded evidence is complete, consistent, bound to the exact files and sufficient under the
 * policy, and it fails closed on anything else.
 */

/** True for a `YYYY-MM-DD` string that names a real calendar date. */
export function isCalendarDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// ---- Evidence version 2 shape (validated by the schema before these rules run) -------------

type Concern =
  | 'irreversible-deletion-or-replacement' | 'privilege-permission-or-ownership' | 'destructive-step-guard'
  | 'destructive-target-identification' | 'secret-handling' | 'isolation';
type RiskTier = 'critical' | 'high' | 'standard';
export type Impact =
  | 'command-meaning' | 'stop-condition' | 'privilege-boundary' | 'secret-handling' | 'cleanup-scope'
  | 'isolation' | 'other-safety' | 'editorial' | 'not-a-defect';
export type FindingClass =
  | 'translation' | 'source-content' | 'consumer-implementation' | 'contract-imposed-limitation' | 'test-coverage-limitation';

interface LineRange { startLine: number; endLine: number }
interface HumanActor { actorKind: 'human'; handle: string }
interface HumanDecision { decidedBy: HumanActor; decidedAt: string; rationale: string }
interface ArtifactReference { path: string; hash: string }
type VerificationReference =
  | { type: 'producer-command'; command: string }
  | { type: 'consumer-check'; repository: string; commit: string; command: string; report?: ArtifactReference }
  | { type: 'artifact'; artifact: ArtifactReference };

interface SafetyDirectiveV2 {
  id: string;
  category: string;
  concerns: Concern[];
  riskAssessment: { worstCredibleOutcome: 'unrecoverable-harm' | 'recoverable-lab-state' | 'no-state-change'; control: 'direct' | 'indirect'; rationale: string };
  riskTier: RiskTier;
  sourceLocation: LineRange;
  translationLocation: LineRange;
}

interface AutomatedCheck {
  checkId: string;
  result: string;
  performedAt: string;
  sourceHash: string;
  translationHash: string;
  verification: VerificationReference;
  findingIds: string[];
}

/** An accepted inline code difference: the finding that justifies it and the directives that contain it. */
interface InlineCodeDifferenceMapping { differenceId: string; findingId: string; directiveIds: string[] }

/** One detected signal: linked to safety directives, or classified not safety relevant by a person. */
type DangerousCommandSignalMapping =
  | { signalId: string; classification: 'safety-directive'; directiveIds: string[] }
  | { signalId: string; classification: 'not-safety-relevant'; decision: HumanDecision };

interface AiDirectiveResult {
  directiveId: string;
  reviewedAt: string;
  sourceHash: string;
  translationHash: string;
  sourceLocation: LineRange;
  translationLocation: LineRange;
  result: 'PASS' | 'CLARIFICATION' | 'FAIL';
  rationale: string;
  findingIds: string[];
  humanEscalationRequired: boolean;
}

interface AiPass {
  passId: string;
  purpose: 'assessment' | 'false-positive-reassessment';
  evaluator: {
    actorKind: 'ai-model'; provider: string; modelFamily: string; model: string; modelVersion: string;
    sessionId: string; participatedInTranslation: boolean;
  };
  results: AiDirectiveResult[];
}

interface FailResolution {
  id: string;
  directiveId: string;
  failedPassIds: string[];
  investigation: { summary: string; artifact: ArtifactReference };
  reassessmentPassIds: string[];
  findingIds: string[];
  decision: HumanDecision;
}

type ReviewTrigger =
  | { type: 'ai-clarification-or-fail' | 'ai-disagreement' | 'critical-risk-baseline' | 'limited-independence' }
  | { type: 'content-changed'; previousAssessment: ArtifactReference }
  | { type: 'corrected-blocking-finding' | 'contract-limitation-coverage'; findingId: string };

interface HumanDirectiveResult {
  directiveId: string;
  reviewer: HumanActor;
  reviewedOn: string;
  inspected: 'source-and-translation';
  sourceHash: string;
  translationHash: string;
  sourceLocation: LineRange;
  translationLocation: LineRange;
  result: 'PASS' | 'FAIL' | 'NEEDS_CLARIFICATION';
  rationale?: string;
  findingIds: string[];
}

type FindingDisposition =
  | { disposition: 'open' | 'recorded-as-limitation' }
  | { disposition: 'fixed'; resolution: { repository: string; commit: string }; decision: HumanDecision }
  | { disposition: 'accepted'; decision: HumanDecision }
  | { disposition: 'false-positive'; failResolutionId: string; decision: HumanDecision }
  | { disposition: 'consumer-resolved'; resolution: { repository: string; commit: string; verification: { repository: string; commit: string } }; decision: HumanDecision };

export interface FindingV2 {
  id: string;
  aliases: string[];
  class: FindingClass;
  impact: Impact;
  summary: string;
  identifiedBy: 'automated-validation' | 'ai-review' | 'human-safety-review' | 'maintainer';
  directiveIds: string[];
  /** Where the finding applies in the bound files; used to establish its relevance to an inline code difference. */
  locations?: { source: LineRange[]; translation: LineRange[] };
  origin: { type: 'this-assessment' } | {
    type: 'prior-assessment'; reference: ArtifactReference;
    historicalClassification: { scale: string; label: string };
    normalization: { impact: Impact; decision: HumanDecision };
  };
  classHistory: { fromClass: FindingClass; toClass: FindingClass; rationale: string; recordedBy: HumanActor; recordedAt: string }[];
  disposition: FindingDisposition;
}

interface MitigatingControls { description: string; compensatingDirectiveIds: string[] }
type LimitationEntry =
  | {
      category: 'contract-imposed'; findingId: string; impact: Impact; contractRule: string; rationale: string;
      mitigatingControls: MitigatingControls; verification: VerificationReference[];
      acceptance: { status: 'pending' } | { status: 'accepted'; acceptedBy: HumanActor; acceptedAt: string; rationale: string };
    }
  | {
      category: 'test-coverage'; findingId: string; impact: 'not-a-defect'; rationale: string; notVerified: string[];
      mitigatingControls: MitigatingControls; verification: VerificationReference[]; disclosure: string;
    };

export interface PublicationEvidenceV2 {
  evidenceVersion: 2;
  kind: 'module-publication-evidence';
  locale: string;
  id: string;
  basis: 'technical-gates';
  gateRevision: 2;
  sourceHash: string;
  translationHash: string;
  safetyDirectives: SafetyDirectiveV2[];
  automatedValidation: {
    mandatory: AutomatedCheck[];
    advisory: (AutomatedCheck & { signalCount: number })[];
    inlineCodeDifferences: InlineCodeDifferenceMapping[];
    dangerousCommandSignals: { detectorRevision: 1; mappings: DangerousCommandSignalMapping[] };
  };
  aiReview: {
    passes: AiPass[];
    independence: { claimedLevel: IndependenceLevel; rationale: string; limitationStatement?: string };
    failResolutions: FailResolution[];
  };
  humanSafetyReview: {
    isTranslationReview: false;
    criticalRiskBaseline: {
      recordedBy: HumanActor; recordedAt: string;
      directives: { directiveId: string; concerns: Concern[]; rationale: string }[];
      revision: { type: 'initial' } | { type: 'revised'; previous: ArtifactReference; rationale: string };
    };
    reviewSet: { directiveId: string; triggers: ReviewTrigger[] }[];
    results: HumanDirectiveResult[];
  };
  findings: FindingV2[];
  limitations: {
    semanticCorrectnessProven: false; humanTranslationReview: false; translatedTextExecuted: boolean; statement: string;
    entries: LimitationEntry[];
  };
  /** Historical traceability (ADR 0001, Amendment 3, section 13): checked by publication-history.ts. */
  history?: { register?: ArtifactReference; supersedes?: ArtifactReference };
}

// ---- Policy tables --------------------------------------------------------------------------

export type IndependenceLevel = 'strong' | 'limited' | 'insufficient';
const INDEPENDENCE_RANK: Record<IndependenceLevel, number> = { insufficient: 0, limited: 1, strong: 2 };

/**
 * How the validator establishes each mandatory layer A check of gate revision 2 (ADR 0001,
 * Amendment 3, section 2). A recorded `pass` is never enough on its own:
 *
 * - `recomputed`: the validator recomputes the check from the exact bound files and evidence; a
 *   recorded `pass` that the recomputation contradicts is rejected.
 * - `repository-stage`: reproduced by the producer's repository validation (the content stage, which
 *   must pass before the localization stage runs), not by the localization function itself.
 * - `consumer`: produced outside the producer; it must reference a consumer check at a full commit
 *   and the hash-bound consumer verification report it produced (consumer-verification-report.ts).
 *   The validator cannot rerun the consumer; it verifies the report's bindings and recomputes the
 *   anchor targets, the declared version support and the hash vectors, and fails the check otherwise.
 *
 * Advisory checks (`dangerous-command-detection`, `numbers-tables-lists`) are never mandatory,
 * never count as a mandatory pass and never make a module publishable.
 */
export const GATE_REVISION_2_MANDATORY_CHECKS = {
  'source-translation-hash-binding': 'recomputed',
  'unicode-nfc-utf8': 'recomputed',
  'markdown-structure': 'recomputed',
  'fenced-code-parity': 'recomputed',
  'inline-code-parity': 'recomputed',
  'external-url-parity': 'recomputed',
  'relative-links-and-anchors': 'repository-stage',
  'producer-in-page-anchors': 'recomputed',
  'consumer-rendered-anchors': 'consumer',
  'safety-directive-coverage': 'recomputed',
  'evidence-schema': 'recomputed',
  'publication-record-consistency': 'recomputed',
  'producer-consumer-compatibility': 'consumer',
} as const satisfies Record<string, 'recomputed' | 'repository-stage' | 'consumer'>;
type MandatoryCheckId = keyof typeof GATE_REVISION_2_MANDATORY_CHECKS;

/** Structure codes from `compareModuleStructure` and the mandatory check each one fails. */
const STRUCTURE_CHECKS: Readonly<Partial<Record<LocalizationIssueCode, MandatoryCheckId>>> = {
  HEADING_STRUCTURE_MISMATCH: 'markdown-structure',
  HEADING_MAPPING_INVALID: 'markdown-structure',
  FENCED_CODE_MISMATCH: 'fenced-code-parity',
  EXTERNAL_URL_MISMATCH: 'external-url-parity',
  INVALID_INTERNAL_ANCHOR: 'producer-in-page-anchors',
};

/** The fixed risk-tier table of ADR 0001, Amendment 3, section 10.1. `undefined` is the impossible cell. */
export function deriveRiskTier(outcome: SafetyDirectiveV2['riskAssessment']['worstCredibleOutcome'], control: 'direct' | 'indirect'): RiskTier | undefined {
  if (outcome === 'unrecoverable-harm') return control === 'direct' ? 'critical' : 'high';
  if (outcome === 'recoverable-lab-state') return control === 'direct' ? 'high' : 'standard';
  return control === 'indirect' ? 'standard' : undefined;
}
const TIER_RANK: Record<RiskTier, number> = { standard: 0, high: 1, critical: 2 };

export const isSafetyImpact = (impact: Impact): boolean => impact !== 'editorial' && impact !== 'not-a-defect';

// ---- Entry point ----------------------------------------------------------------------------

export interface GateRevision2Input {
  /** Repository-relative path of the evidence file. */
  evidencePath: string;
  /** Repository-relative path of the overlay that holds the publication record. */
  recordFile: string;
  evidence: PublicationEvidenceV2;
  /** The publication record fields the evidence must be bound to. */
  record: { locale: string; id: string; basis: string; gateRevision: number; sourceHash: string; translationHash: string; approvedAt: string };
  /** True when no record-level problem (date, basis, revision, provenance binding) was found by the caller. */
  recordConsistent: boolean;
  /** True when a recorded source or translation hash no longer matches the current files. */
  stale: boolean;
  englishMarkdown: string;
  /** Exact current translation text, or undefined when it is missing or not NFC. */
  translationText: string | undefined;
  /** The translation as structural checks read it (leading byte-order mark removed). */
  translatedContent: string | undefined;
  /** Codes reported by `compareModuleStructure` for the current files, or undefined when it did not run. */
  structureCodes: ReadonlySet<LocalizationIssueCode> | undefined;
  /** `localizationVersion` of the overlay that holds the record. */
  localizationVersion: number;
  /** Repository-relative paths of the bound English and translated Markdown. */
  englishPath: string;
  translationPath: string;
  /** Translated objectives and completion-criteria anchors from `compareModuleStructure`, when it mapped them. */
  headingMapping: { objectivesAnchor: string; completionCriteriaAnchor: string } | undefined;
  /** Publication artifact files on disk, by repository-relative path, as raw bytes. */
  artifacts: ReadonlyMap<string, Uint8Array>;
  /** Git access to the producer history; undefined when none is available. */
  readProducerFile: ProducerFileReader | undefined;
  /** Schema problems of a consumer verification report, as messages. */
  reportSchemaProblems: (data: unknown) => string[];
  /** Schema problems of superseded evidence (`#/$defs/publicationEvidenceV2`), as messages. */
  evidenceSchemaProblems: (data: unknown) => string[];
  /** Schema problems of a historical finding register, as messages. */
  registerSchemaProblems: (data: unknown) => string[];
  /**
   * The historical baseline of the record's module, discovered by the caller at its fixed path from the
   * publication record (never from the evidence); undefined when no such file exists.
   */
  baseline: HistoricalBaselineFile | undefined;
  /** Schema problems of a historical baseline, as messages. */
  baselineSchemaProblems: (data: unknown) => string[];
}

export interface GateRevision2Issue { code: LocalizationIssueCode; file: string; message: string }

export interface GateRevision2Result {
  issues: GateRevision2Issue[];
  /** The effective AI independence: the lower of the computed and the claimed level. */
  independence: IndependenceLevel;
  /** The computed mandatory human-review set, sorted. */
  requiredHumanReview: string[];
}

export function checkGateRevision2(input: GateRevision2Input): GateRevision2Result {
  const { evidence: e, evidencePath: at, record } = input;
  const issues: GateRevision2Issue[] = [];
  const report = (code: LocalizationIssueCode, message: string, file = at): void => {
    issues.push({ code, file, message: `${file}: ${message}` });
  };
  const invalid = (message: string): void => report('PUBLICATION_EVIDENCE_INVALID', message);
  const mismatch = (message: string): void => report('PUBLICATION_EVIDENCE_BINDING_MISMATCH', message);
  const gateFailed = (message: string): void => report('PUBLICATION_GATE_FAILED', message);
  // Layer A "safety-directive-coverage" is recomputed from the inventory, locations and layer C.
  let coverageFailed = false;
  const coverage = (code: LocalizationIssueCode, message: string): void => { coverageFailed = true; report(code, message); };

  // 1. Whole-file binding of the evidence to the record.
  const bindingFields: [string, unknown, unknown][] = [
    ['locale', e.locale, record.locale], ['id', e.id, record.id], ['basis', e.basis, record.basis],
    ['gateRevision', e.gateRevision, record.gateRevision], ['sourceHash', e.sourceHash, record.sourceHash],
    ['translationHash', e.translationHash, record.translationHash],
  ];
  let bindingHolds = true;
  for (const [field, actual, expected] of bindingFields) {
    if (actual !== expected) {
      bindingHolds = false;
      mismatch(`${field} ${JSON.stringify(actual)} does not match the publication record (${JSON.stringify(expected)}). Evidence must cover exactly the approved content.`);
    }
  }
  const bound = (where: string, item: { sourceHash: string; translationHash: string }): void => {
    if (item.sourceHash !== e.sourceHash || item.translationHash !== e.translationHash) {
      bindingHolds = false;
      mismatch(`${where} is bound to (${item.sourceHash}, ${item.translationHash}), not to the evidence binding (${e.sourceHash}, ${e.translationHash}). Every result covers the whole bound files; no result is reusable for other content.`);
    }
  };

  // 2. Identifiers are unique; finding identifiers and aliases are never reused.
  const unique = (label: string, ids: readonly string[]): void => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) invalid(`${label} ${id} is listed more than once.`);
      seen.add(id);
    }
  };
  const directives = new Map(e.safetyDirectives.map((directive) => [directive.id, directive]));
  const findings = new Map(e.findings.map((finding) => [finding.id, finding]));
  const passes = new Map(e.aiReview.passes.map((pass) => [pass.passId, pass]));
  const resolutions = new Map(e.aiReview.failResolutions.map((resolution) => [resolution.id, resolution]));
  unique('safety directive', e.safetyDirectives.map(({ id }) => id));
  unique('finding', e.findings.map(({ id }) => id));
  unique('AI pass', e.aiReview.passes.map(({ passId }) => passId));
  unique('mandatory check', e.automatedValidation.mandatory.map(({ checkId }) => checkId));
  unique('advisory check', e.automatedValidation.advisory.map(({ checkId }) => checkId));
  unique('FAIL resolution', e.aiReview.failResolutions.map(({ id }) => id));
  unique('human-review set member', e.humanSafetyReview.reviewSet.map(({ directiveId }) => directiveId));
  unique('critical-risk baseline entry for', e.humanSafetyReview.criticalRiskBaseline.directives.map(({ directiveId }) => directiveId));
  unique('human result for', e.humanSafetyReview.results.map(({ directiveId }) => directiveId));
  unique('limitation entry for finding', e.limitations.entries.map(({ findingId }) => findingId));
  const aliases = new Set<string>();
  for (const finding of e.findings) {
    for (const alias of finding.aliases) {
      if (findings.has(alias) || aliases.has(alias)) invalid(`finding ${finding.id} alias ${alias} reuses an identifier of another finding or alias. Identifiers are never reused.`);
      aliases.add(alias);
    }
  }
  const needDirective = (where: string, id: string): boolean => {
    if (directives.has(id)) return true;
    coverage('PUBLICATION_EVIDENCE_INVALID', `${where} references safety directive ${id}, which is not in the safety-directive inventory.`);
    return false;
  };
  const needFindings = (where: string, ids: readonly string[]): void => {
    for (const id of ids) if (!findings.has(id)) invalid(`${where} references finding ${id}, which is not in the findings list.`);
  };

  // 3. Locations: valid ranges inside the bound files, on non-blank lines, equal to the inventory.
  const englishLines = input.englishMarkdown.split('\n');
  const translationLines = input.translationText?.split('\n');
  const checkLocations = !input.stale && translationLines !== undefined;
  const checkRange = (where: string, label: string, range: LineRange, lines: readonly string[] | undefined, fail = (message: string): void => coverage('PUBLICATION_EVIDENCE_INVALID', message)): void => {
    if (range.startLine > range.endLine) {
      fail(`${where} ${label} range starts on line ${range.startLine} after it ends on line ${range.endLine}.`);
      return;
    }
    if (!checkLocations || lines === undefined) return;
    const blank = (line: number): boolean => (lines[line - 1] ?? '').trim() === '';
    if (range.endLine > lines.length || blank(range.startLine) || blank(range.endLine)) {
      fail(`${where} ${label} lines ${range.startLine}-${range.endLine} are missing or start or end on a blank line of the bound file.`);
    }
  };
  const sameRange = (a: LineRange, b: LineRange): boolean => a.startLine === b.startLine && a.endLine === b.endLine;
  const matchesInventory = (where: string, directiveId: string, source: LineRange, translation: LineRange): void => {
    const directive = directives.get(directiveId);
    if (directive !== undefined && (!sameRange(source, directive.sourceLocation) || !sameRange(translation, directive.translationLocation))) {
      coverage('PUBLICATION_EVIDENCE_INVALID', `${where} locations differ from the inventory locations of ${directiveId}.`);
    }
  };

  // 4. The risk inventory: the tier is derived from the two recorded determinations.
  for (const directive of e.safetyDirectives) {
    const where = `safety directive ${directive.id}`;
    checkRange(where, 'English', directive.sourceLocation, englishLines);
    checkRange(where, 'translated', directive.translationLocation, translationLines);
    const { worstCredibleOutcome, control } = directive.riskAssessment;
    const tier = deriveRiskTier(worstCredibleOutcome, control);
    if (tier === undefined || tier !== directive.riskTier) {
      invalid(`${where} records riskTier "${directive.riskTier}", but the fixed table (ADR 0001, Amendment 3, section 10.1) derives ${tier === undefined ? 'no tier' : `"${tier}"`} from ${worstCredibleOutcome} and ${control}.`);
    }
    if (worstCredibleOutcome === 'unrecoverable-harm' && directive.concerns.length === 0) {
      invalid(`${where} has an unrecoverable-harm outcome but carries no concern.`);
    }
  }

  // 5. Dates: real, and none after the publication decision.
  const dates: [string, string][] = [];
  // Timestamps contribute their UTC date; every date is checked once, at the end.
  const timestamp = (label: string, value: string): void => { dates.push([label, value.slice(0, 10)]); };

  // 6. Layer B: AI passes, coverage, hash binding and effective independence.
  const inventoryIds = [...directives.keys()];
  const sessionUse = new Map<string, number>();
  for (const pass of e.aiReview.passes) sessionUse.set(pass.evaluator.sessionId, (sessionUse.get(pass.evaluator.sessionId) ?? 0) + 1);
  const assessments = e.aiReview.passes.filter(({ purpose }) => purpose === 'assessment');
  const reassessments = e.aiReview.passes.filter(({ purpose }) => purpose === 'false-positive-reassessment');
  const completeAssessments = new Set<string>();
  for (const pass of e.aiReview.passes) {
    const where = `AI pass ${pass.passId}`;
    unique(`${where} result for`, pass.results.map(({ directiveId }) => directiveId));
    for (const result of pass.results) {
      const resultWhere = `${where} result for ${result.directiveId}`;
      bound(resultWhere, result);
      if (needDirective(resultWhere, result.directiveId)) matchesInventory(resultWhere, result.directiveId, result.sourceLocation, result.translationLocation);
      needFindings(resultWhere, result.findingIds);
      timestamp(`${resultWhere} reviewedAt`, result.reviewedAt);
    }
    if (pass.purpose === 'assessment') {
      const covered = new Set(pass.results.map(({ directiveId }) => directiveId));
      const missing = inventoryIds.filter((id) => !covered.has(id));
      if (missing.length > 0) {
        coverage('PUBLICATION_EVIDENCE_INVALID', `${where} is an assessment pass but has no result for ${missing.join(', ')}. Every assessment pass must assess every inventory directive.`);
      } else if (pass.results.length === inventoryIds.length) {
        completeAssessments.add(pass.passId);
      }
    }
  }
  const sharedSessions = e.aiReview.passes.filter(({ evaluator }) => (sessionUse.get(evaluator.sessionId) ?? 0) > 1);
  const translating = assessments.filter(({ evaluator }) => evaluator.participatedInTranslation);
  const qualifying = assessments.filter((pass) => completeAssessments.has(pass.passId)
    && !pass.evaluator.participatedInTranslation && (sessionUse.get(pass.evaluator.sessionId) ?? 0) === 1);
  const families = new Set(qualifying.map(({ evaluator }) => evaluator.modelFamily));
  const computedIndependence: IndependenceLevel = sharedSessions.length > 0 || translating.length > 0 || qualifying.length < 2
    ? 'insufficient' : families.size >= 2 ? 'strong' : 'limited';
  const claimed = e.aiReview.independence.claimedLevel;
  if (INDEPENDENCE_RANK[claimed] > INDEPENDENCE_RANK[computedIndependence]) {
    invalid(`aiReview.independence claims "${claimed}", but the evaluator metadata supports only "${computedIndependence}". A claim stronger than the computed level is never accepted.`);
  }
  const independence: IndependenceLevel = INDEPENDENCE_RANK[claimed] < INDEPENDENCE_RANK[computedIndependence] ? claimed : computedIndependence;
  if (independence === 'insufficient') {
    const reasons = [
      ...(qualifying.length < 2 ? [`${qualifying.length} qualifying assessment pass(es), at least 2 required`] : []),
      ...(sharedSessions.length > 0 ? [`passes ${sharedSessions.map(({ passId }) => passId).join(', ')} share a session`] : []),
      ...(translating.length > 0 ? [`passes ${translating.map(({ passId }) => passId).join(', ')} were made by an evaluator that participated in the translation`] : []),
      ...(computedIndependence !== 'insufficient' ? ['the evidence itself claims insufficient independence'] : []),
    ];
    gateFailed(`AI independence is insufficient (${reasons.join('; ')}). Insufficient independence blocks publication eligibility.`);
  }

  // Trigger inputs from AI results.
  const nonPass = new Set<string>();
  for (const pass of e.aiReview.passes) for (const { directiveId, result } of pass.results) if (result !== 'PASS') nonPass.add(directiveId);
  const disagreement = new Set<string>();
  for (const id of inventoryIds) {
    const results = new Set(assessments.flatMap(({ results: list }) => list.filter(({ directiveId }) => directiveId === id).map(({ result }) => result)));
    if (results.size > 1) disagreement.add(id);
  }

  // 7. The critical-risk baseline: recorded before every AI result and covering every concern.
  const baseline = e.humanSafetyReview.criticalRiskBaseline;
  timestamp('criticalRiskBaseline.recordedAt', baseline.recordedAt);
  const earliestAi = e.aiReview.passes.flatMap(({ results }) => results.map(({ reviewedAt }) => reviewedAt)).sort()[0];
  if (earliestAi !== undefined && baseline.recordedAt >= earliestAi) {
    invalid(`criticalRiskBaseline.recordedAt ${baseline.recordedAt} is not before the first AI result (${earliestAi}). The baseline is chosen by risk before any AI result is known.`);
  }
  const baselineIds = new Set<string>();
  for (const entry of baseline.directives) {
    const where = `criticalRiskBaseline entry ${entry.directiveId}`;
    if (!needDirective(where, entry.directiveId)) continue;
    baselineIds.add(entry.directiveId);
    const own = directives.get(entry.directiveId)!.concerns;
    const foreign = entry.concerns.filter((concern) => !own.includes(concern));
    if (foreign.length > 0) invalid(`${where} covers ${foreign.join(', ')}, which ${entry.directiveId} does not carry. An entry covers only its own directive's concerns.`);
  }
  const concernsPresent = [...new Set(e.safetyDirectives.flatMap(({ concerns }) => concerns))].sort();
  for (const concern of concernsPresent) {
    const highest = Math.max(...e.safetyDirectives.filter(({ concerns }) => concerns.includes(concern)).map(({ riskTier }) => TIER_RANK[riskTier]));
    const covered = baseline.directives.some(({ directiveId, concerns }) => concerns.includes(concern)
      && directives.get(directiveId)?.concerns.includes(concern) === true && TIER_RANK[directives.get(directiveId)!.riskTier] === highest);
    if (!covered) {
      const tier = (Object.keys(TIER_RANK) as RiskTier[]).find((name) => TIER_RANK[name] === highest)!;
      coverage('PUBLICATION_GATE_FAILED', `the critical-risk baseline does not cover concern "${concern}" with a directive of the highest tier that carries it ("${tier}"). The baseline must cover every concern present in the inventory.`);
    }
  }

  // 8. Findings: references, history, dispositions and decisions.
  const correctedBlocking = new Map<string, string[]>();
  for (const finding of e.findings) {
    const where = `finding ${finding.id}`;
    for (const id of finding.directiveIds) needDirective(where, id);
    for (const location of finding.locations?.source ?? []) checkRange(where, 'English location', location, englishLines, invalid);
    for (const location of finding.locations?.translation ?? []) checkRange(where, 'translated location', location, translationLines, invalid);
    const history = finding.classHistory;
    for (const [index, change] of history.entries()) {
      timestamp(`${where} classHistory ${index + 1} recordedAt`, change.recordedAt);
      const next = history[index + 1];
      if (change.fromClass === change.toClass) invalid(`${where} classHistory entry ${index + 1} does not change the class.`);
      if (next !== undefined && next.fromClass !== change.toClass) invalid(`${where} classHistory entry ${index + 2} starts from "${next.fromClass}", not from "${change.toClass}".`);
    }
    const last = history[history.length - 1];
    if (last !== undefined && last.toClass !== finding.class) invalid(`${where} classHistory ends at "${last.toClass}", not at the current class "${finding.class}".`);
    if (finding.origin.type === 'prior-assessment') timestamp(`${where} normalization decidedAt`, finding.origin.normalization.decision.decidedAt);
    const { disposition } = finding;
    if ('decision' in disposition) timestamp(`${where} decidedAt`, disposition.decision.decidedAt);
    switch (disposition.disposition) {
      case 'open':
        report('UNRESOLVED_PUBLICATION_FINDING', `${isSafetyImpact(finding.impact) ? 'blocking' : 'nonblocking'} finding ${finding.id} (${finding.class}, ${finding.impact}) is open. Every finding needs a human disposition before publication; an unresolved blocking finding is never accepted.`);
        break;
      case 'fixed':
        if (isSafetyImpact(finding.impact)) {
          if (finding.directiveIds.length === 0) invalid(`${where} is a corrected blocking finding but names no safety directive, so its human-review trigger cannot be applied.`);
          correctedBlocking.set(finding.id, finding.directiveIds);
        }
        break;
      case 'recorded-as-limitation': {
        const entries = e.limitations.entries.filter(({ findingId }) => findingId === finding.id);
        if (entries.length !== 1) invalid(`${where} is recorded as a limitation but has ${entries.length} limitation entries. A finding never disappears into a limitation.`);
        break;
      }
      case 'false-positive': {
        const resolution = resolutions.get(disposition.failResolutionId);
        if (resolution === undefined) invalid(`${where} is withdrawn as a false positive through ${disposition.failResolutionId}, which is not a recorded FAIL resolution.`);
        else if (!resolution.findingIds.includes(finding.id) || !finding.directiveIds.includes(resolution.directiveId)) {
          invalid(`${where} is withdrawn through ${resolution.id}, but that resolution does not name it or concerns a directive the finding does not reference.`);
        }
        break;
      }
      case 'consumer-resolved':
        if (disposition.resolution.verification.repository !== disposition.resolution.repository) {
          invalid(`${where} is resolved in ${disposition.resolution.repository} but verified in ${disposition.resolution.verification.repository}.`);
        }
        break;
      case 'accepted':
        break;
    }
  }

  // 9. Limitations: each one is a finding of its class, with the same impact and human acceptance.
  const compensation = new Map<string, string[]>();
  const LIMITATION_CLASS = { 'contract-imposed': 'contract-imposed-limitation', 'test-coverage': 'test-coverage-limitation' } as const;
  for (const entry of e.limitations.entries) {
    const where = `limitation entry for ${entry.findingId}`;
    const finding = findings.get(entry.findingId);
    for (const id of entry.mitigatingControls.compensatingDirectiveIds) needDirective(where, id);
    if (finding === undefined) {
      invalid(`${where} names a finding that is not in the findings list. A limitation never replaces its finding.`);
      continue;
    }
    if (finding.class !== LIMITATION_CLASS[entry.category]) invalid(`${where} is a ${entry.category} entry, but ${finding.id} has class "${finding.class}".`);
    if (finding.impact !== entry.impact) invalid(`${where} records impact "${entry.impact}", but ${finding.id} has impact "${finding.impact}". A limitation never changes the impact.`);
    if (entry.category === 'contract-imposed') {
      compensation.set(finding.id, entry.mitigatingControls.compensatingDirectiveIds);
      if (entry.acceptance.status === 'pending') {
        report('UNRESOLVED_PUBLICATION_FINDING', `contract-imposed limitation ${finding.id} (${entry.impact}) has no human acceptance. ${isSafetyImpact(entry.impact) ? 'A safety-relevant limitation is accepted only explicitly, with human-checked compensating directives.' : 'Acceptance is required before publication.'}`);
      } else {
        timestamp(`${where} acceptedAt`, entry.acceptance.acceptedAt);
      }
    }
    // A test-coverage entry discloses what was not verified. It asserts no defect, proves nothing
    // safe, and neither adds nor removes any requirement.
  }

  // 10. The mandatory human-review set (ADR 0001, Amendment 3, sections 4 and 10.4 to 10.6).
  const required = new Map<string, Set<string>>();
  const requireReview = (id: string, reason: string): void => {
    if (!directives.has(id)) return;
    let reasons = required.get(id);
    if (reasons === undefined) required.set(id, reasons = new Set());
    reasons.add(reason);
  };
  for (const id of nonPass) requireReview(id, 'ai-clarification-or-fail');
  for (const id of disagreement) requireReview(id, 'ai-disagreement');
  for (const [findingId, ids] of correctedBlocking) for (const id of ids) requireReview(id, `corrected-blocking-finding:${findingId}`);
  for (const id of baselineIds) requireReview(id, 'critical-risk-baseline');
  if (independence === 'limited') {
    for (const directive of e.safetyDirectives) if (directive.riskTier === 'critical') requireReview(directive.id, 'limited-independence');
  }
  for (const [findingId, ids] of compensation) for (const id of ids) requireReview(id, `contract-limitation-coverage:${findingId}`);

  const triggerKey = (trigger: ReviewTrigger): string => ('findingId' in trigger ? `${trigger.type}:${trigger.findingId}` : trigger.type);
  const members = new Map(e.humanSafetyReview.reviewSet.map((member) => [member.directiveId, member]));
  for (const member of e.humanSafetyReview.reviewSet) {
    const where = `human-review set member ${member.directiveId}`;
    if (!needDirective(where, member.directiveId)) continue;
    const reasons = required.get(member.directiveId) ?? new Set<string>();
    const keys = member.triggers.map(triggerKey);
    unique(`${where} trigger`, keys);
    for (const trigger of member.triggers) {
      if ('findingId' in trigger) needFindings(where, [trigger.findingId]);
      const key = triggerKey(trigger);
      // content-changed is only a reason the maintainer may add; it is never computed or required.
      if (trigger.type !== 'content-changed' && !reasons.has(key)) {
        coverage('PUBLICATION_EVIDENCE_INVALID', `${where} records trigger "${key}", which does not hold for the evidence.`);
      }
    }
    for (const reason of reasons) {
      if (!keys.includes(reason)) coverage('PUBLICATION_EVIDENCE_INVALID', `${where} omits the trigger "${reason}" that applies to it.`);
    }
  }
  for (const [id, reasons] of required) {
    if (!members.has(id)) {
      coverage('PUBLICATION_GATE_FAILED', `safety directive ${id} must be in the human-review set (${[...reasons].join(', ')}) and is missing.`);
    }
  }

  // Layer C results: one human PASS for every member, by a person who read both texts.
  const humanResults = new Map(e.humanSafetyReview.results.map((result) => [result.directiveId, result]));
  for (const result of e.humanSafetyReview.results) {
    const where = `human result for ${result.directiveId}`;
    if (!members.has(result.directiveId)) {
      coverage('PUBLICATION_EVIDENCE_INVALID', `${where} is outside the human-review set. Directives outside the set are never reported as human-inspected.`);
    }
    bound(where, result);
    matchesInventory(where, result.directiveId, result.sourceLocation, result.translationLocation);
    needFindings(where, result.findingIds);
    timestamp(`${where} reviewedOn`, result.reviewedOn);
  }
  for (const id of new Set([...members.keys(), ...required.keys()])) {
    const result = humanResults.get(id);
    if (result === undefined) {
      coverage('PUBLICATION_GATE_FAILED', `safety directive ${id} is in the human-review set but has no human result. A missing human review blocks publication; an AI result never counts as one.`);
    } else if (result.result !== 'PASS') {
      coverage('PUBLICATION_GATE_FAILED', `the human result for ${id} is ${result.result}. Every directive in the human-review set needs a human PASS.`);
    }
  }

  // AI escalation flags: required for a non-PASS or disagreement, and never dropped from the set.
  for (const pass of e.aiReview.passes) {
    for (const result of pass.results) {
      const where = `AI pass ${pass.passId} result for ${result.directiveId}`;
      if ((result.result !== 'PASS' || disagreement.has(result.directiveId)) && !result.humanEscalationRequired) {
        invalid(`${where} is ${result.result}${disagreement.has(result.directiveId) ? ' on a directive where the passes disagree' : ''} but does not set humanEscalationRequired.`);
      }
      if (result.humanEscalationRequired && !members.has(result.directiveId)) {
        coverage('PUBLICATION_GATE_FAILED', `${where} requires human escalation, but ${result.directiveId} is not in the human-review set.`);
      }
    }
  }

  // 11. AI FAIL: blocks until resolved by a demonstrated false positive (or by new content and new evidence).
  const referencedReassessments = new Set<string>();
  for (const resolution of e.aiReview.failResolutions) {
    const where = `FAIL resolution ${resolution.id}`;
    needDirective(where, resolution.directiveId);
    needFindings(where, resolution.findingIds);
    timestamp(`${where} decidedAt`, resolution.decision.decidedAt);
    const failedTimes: string[] = [];
    for (const passId of resolution.failedPassIds) {
      const pass = passes.get(passId);
      const failed = pass?.results.find(({ directiveId }) => directiveId === resolution.directiveId);
      if (pass === undefined || pass.purpose !== 'assessment' || failed?.result !== 'FAIL') {
        invalid(`${where} names ${passId} as a failed pass, but it is not an assessment pass that returned FAIL for ${resolution.directiveId}.`);
      } else {
        failedTimes.push(failed.reviewedAt);
      }
    }
    const latestFailure = failedTimes.sort().at(-1);
    for (const passId of resolution.reassessmentPassIds) {
      referencedReassessments.add(passId);
      const pass = passes.get(passId);
      const reassessed = pass?.results.find(({ directiveId }) => directiveId === resolution.directiveId);
      if (pass === undefined || pass.purpose !== 'false-positive-reassessment' || reassessed === undefined) {
        invalid(`${where} names ${passId} as a reassessment pass, but it is not a false-positive-reassessment pass that assesses ${resolution.directiveId}.`);
        continue;
      }
      if (pass.evaluator.participatedInTranslation || (sessionUse.get(pass.evaluator.sessionId) ?? 0) > 1) {
        invalid(`${where} reassessment pass ${passId} is not a new independent assessment: its session repeats another pass or its evaluator participated in the translation.`);
      }
      if (latestFailure !== undefined && reassessed.reviewedAt <= latestFailure) {
        invalid(`${where} reassessment pass ${passId} (${reassessed.reviewedAt}) is not recorded after the failed pass (${latestFailure}).`);
      }
      if (resolution.decision.decidedAt < reassessed.reviewedAt.slice(0, 10)) {
        invalid(`${where} records its human decision on ${resolution.decision.decidedAt}, before reassessment pass ${passId} (${reassessed.reviewedAt}).`);
      }
    }
  }
  for (const pass of reassessments) {
    if (!referencedReassessments.has(pass.passId)) {
      invalid(`AI pass ${pass.passId} is a false-positive reassessment that no FAIL resolution names. Reassessment passes exist only for a recorded FAIL investigation.`);
    }
    for (const result of pass.results) {
      if (result.result === 'FAIL') gateFailed(`reassessment pass ${pass.passId} returns FAIL for ${result.directiveId}. A FAIL in a new assessment keeps publication blocked.`);
    }
  }
  for (const pass of assessments) {
    for (const result of pass.results) {
      if (result.result !== 'FAIL') continue;
      const resolved = e.aiReview.failResolutions.some(({ directiveId, failedPassIds }) => directiveId === result.directiveId && failedPassIds.includes(pass.passId));
      if (!resolved) {
        gateFailed(`AI pass ${pass.passId} returns FAIL for ${result.directiveId} and the FAIL is unresolved. A human PASS never overrides an AI FAIL: correct the content (new hashes and entirely new evidence) or record a false-positive resolution with an investigation, a new independent assessment without FAIL and a human decision.`);
      }
    }
  }

  // 12. Inline code differences: each one individually justified (ADR 0001, Amendment 3, section 11.1).
  const within = (range: LineRange, line: number | undefined): boolean => line !== undefined && range.startLine <= line && line <= range.endLine;
  const directiveContains = (directive: SafetyDirectiveV2, difference: InlineCodeDifference): boolean =>
    within(directive.sourceLocation, difference.sourceLine) || within(directive.translationLocation, difference.translationLine);
  const differencePlace = (difference: InlineCodeDifference): string => [
    ...(difference.sourceLine === undefined ? [] : [`English line ${difference.sourceLine}`]),
    ...(difference.translationLine === undefined ? [] : [`translated line ${difference.translationLine}`]),
  ].join(' and ');
  const differences = input.translatedContent === undefined ? undefined : computeInlineCodeDifferences(input.englishMarkdown, input.translatedContent);
  let inlineFailed = false;
  const inlineInvalid = (message: string): void => { inlineFailed = true; invalid(message); };
  const commandCoverage: { differenceId: string; directiveId: string }[] = [];
  const mappings = e.automatedValidation.inlineCodeDifferences;
  unique('inline code difference mapping for', mappings.map(({ differenceId }) => differenceId));
  if (new Set(mappings.map(({ differenceId }) => differenceId)).size !== mappings.length) inlineFailed = true;
  if (differences !== undefined) {
    const byId = new Map(differences.map((difference) => [difference.id, difference]));
    const mapped = new Set(mappings.map(({ differenceId }) => differenceId));
    for (const difference of differences) {
      if (!mapped.has(difference.id)) {
        inlineInvalid(`inline code difference ${difference.id} (${difference.kind} ${difference.text} at ${differencePlace(difference)}) has no mapping. Every difference needs its own mapping to a relevant finding.`);
      }
    }
    for (const mapping of mappings) {
      const where = `inline code difference mapping ${mapping.differenceId}`;
      const difference = byId.get(mapping.differenceId);
      if (difference === undefined) {
        inlineInvalid(`${where} names a difference that the bound files do not contain. Extra mappings are rejected.`);
        continue;
      }
      const finding = findings.get(mapping.findingId);
      if (finding === undefined) {
        inlineInvalid(`${where} references finding ${mapping.findingId}, which is not in the findings list.`);
        continue;
      }
      for (const id of mapping.directiveIds) {
        if (!needDirective(where, id)) {
          inlineFailed = true;
          continue;
        }
        if (!directiveContains(directives.get(id)!, difference)) {
          inlineInvalid(`${where} names safety directive ${id}, whose locations do not contain the difference (${differencePlace(difference)}).`);
        }
        if (!finding.directiveIds.includes(id)) inlineInvalid(`${where} names safety directive ${id}, which finding ${finding.id} does not reference.`);
      }
      const locatedByFinding = (finding.locations?.source ?? []).some((range) => within(range, difference.sourceLine))
        || (finding.locations?.translation ?? []).some((range) => within(range, difference.translationLine));
      const locatedByDirective = finding.directiveIds.some((id) => directives.has(id) && directiveContains(directives.get(id)!, difference));
      if (!locatedByFinding && !locatedByDirective) {
        inlineInvalid(`${where} is justified by finding ${finding.id}, which is unrelated to it: neither the finding's locations nor its safety directives contain ${differencePlace(difference)}. An unrelated finding never justifies a difference.`);
      }
      switch (finding.disposition.disposition) {
        case 'open':
          inlineInvalid(`${where} is justified by finding ${finding.id}, which is open. An undecided finding never justifies a difference.`);
          break;
        case 'fixed':
          inlineInvalid(`${where} is justified by finding ${finding.id}, which is marked fixed, but the difference is still present in the bound files.`);
          break;
        case 'false-positive':
          inlineInvalid(`${where} is justified by finding ${finding.id}, which is withdrawn as a false positive, but the difference is still present in the bound files.`);
          break;
        case 'consumer-resolved':
          inlineInvalid(`${where} is justified by consumer finding ${finding.id}. A consumer change never justifies a difference in the producer files.`);
          break;
        case 'accepted': case 'recorded-as-limitation':
          if (finding.class === 'test-coverage-limitation') {
            inlineInvalid(`${where} is justified by test-coverage limitation ${finding.id}, which asserts no defect and cannot justify a content difference.`);
          }
          break;
      }
      if (difference.commandRelated) {
        if (!isSafetyImpact(finding.impact)) {
          inlineInvalid(`${where} is command-related (${difference.text}), but finding ${finding.id} has impact "${finding.impact}". An editorial finding never justifies a command-related difference.`);
        }
        if (mapping.directiveIds.length === 0) {
          inlineInvalid(`${where} is command-related (${difference.text}) and names no safety directive. A command-related difference needs explicit safety coverage by the directives that contain it; a finding reference alone is not proof of safety.`);
        }
        for (const directiveId of mapping.directiveIds) commandCoverage.push({ differenceId: mapping.differenceId, directiveId });
      }
    }
  }
  // Safety coverage of a command-related difference: each covering directive is human-reviewed. The
  // human PASS itself is required for every member above; it shows traceability, not semantic safety.
  for (const { differenceId, directiveId } of commandCoverage) {
    if (directives.has(directiveId) && !members.has(directiveId)) {
      coverage('PUBLICATION_GATE_FAILED', `command-related inline code difference ${differenceId} is covered by safety directive ${directiveId}, which is not in the human-review set. Explicit safety coverage of a command-related difference requires a human PASS on each covering directive.`);
    }
  }

  // 13. Dangerous-command signals (detector revision 1): every signal is traceable (section 11.2).
  const signalMappings = e.automatedValidation.dangerousCommandSignals.mappings;
  const signals = input.translatedContent === undefined ? undefined : detectDangerousCommands(input.translatedContent);
  const signalIds = new Set<string>();
  for (const mapping of signalMappings) {
    if (signalIds.has(mapping.signalId)) coverage('PUBLICATION_EVIDENCE_INVALID', `dangerous-command signal ${mapping.signalId} is mapped more than once.`);
    signalIds.add(mapping.signalId);
  }
  if (signals === undefined) {
    coverage('PUBLICATION_GATE_FAILED', 'dangerous-command signals could not be computed because the translated Markdown could not be read.');
  } else {
    const byId = new Map(signals.map((signal) => [signal.id, signal]));
    if (byId.size !== signals.length) coverage('PUBLICATION_EVIDENCE_INVALID', 'the dangerous-command detector produced duplicate signal identifiers.');
    for (const mapping of signalMappings) {
      const where = `dangerous-command signal mapping ${mapping.signalId}`;
      const signal = byId.get(mapping.signalId);
      if (signal === undefined) {
        coverage('PUBLICATION_EVIDENCE_INVALID', `${where} names a signal that detector revision ${DANGEROUS_COMMAND_DETECTOR_REVISION} does not produce for the bound translation.`);
        continue;
      }
      if (mapping.classification === 'safety-directive') {
        for (const id of mapping.directiveIds) needDirective(where, id);
        continue;
      }
      timestamp(`${where} decidedAt`, mapping.decision.decidedAt);
      const containing = e.safetyDirectives.filter(({ translationLocation }) => within(translationLocation, signal.line)).map(({ id }) => id);
      if (containing.length > 0) {
        coverage('PUBLICATION_EVIDENCE_INVALID', `${where} is classified not safety relevant, but translated line ${signal.line} lies inside safety directive ${containing.join(', ')}. The inventory itself makes it safety relevant.`);
      }
    }
    for (const signal of signals) {
      if (!signalIds.has(signal.id)) {
        coverage('PUBLICATION_GATE_FAILED', `dangerous-command signal ${signal.id} (${signal.rule}, ${signal.context} on translated line ${signal.line}: ${signal.command}) is neither linked to a safety directive nor classified not safety relevant by a person.`);
      }
    }
    // The advisory check stays advisory, but a recorded count must agree with the detector.
    for (const advisory of e.automatedValidation.advisory) {
      if (advisory.checkId === 'dangerous-command-detection' && advisory.signalCount !== signals.length) {
        invalid(`the advisory check "dangerous-command-detection" records ${advisory.signalCount} signal(s), but detector revision ${DANGEROUS_COMMAND_DETECTOR_REVISION} finds ${signals.length} in the bound translation.`);
      }
    }
  }

  // 14. Layer A: every mandatory check present and passing; recomputed checks must agree.
  for (const check of [...e.automatedValidation.mandatory, ...e.automatedValidation.advisory]) {
    const where = `automated check ${check.checkId}`;
    bound(where, check);
    needFindings(where, check.findingIds);
    timestamp(`${where} performedAt`, check.performedAt);
  }

  // 15. Historical baseline, historical findings and superseded evidence (ADR 0001, Amendment 3,
  // section 13, and Amendment 4).
  const history = checkPublicationHistory({
    evidencePath: at, evidence: e, artifacts: input.artifacts, module: { locale: record.locale, id: record.id },
    baseline: input.baseline, baselineSchemaProblems: input.baselineSchemaProblems,
    evidenceSchemaProblems: input.evidenceSchemaProblems, registerSchemaProblems: input.registerSchemaProblems,
  });
  for (const issue of history.issues) issues.push(issue);
  dates.push(...history.dates);

  // Dates are checked before the record-consistency recomputation, which depends on them.
  let lateEvidence = false;
  for (const [label, date] of dates) {
    if (!isCalendarDate(date)) invalid(`${label} "${date}" is not a real calendar date.`);
    else if (date > record.approvedAt) {
      lateEvidence = true;
      report('INVALID_PUBLICATION_RECORD', `publication.approvedAt ${record.approvedAt} precedes ${label} ${date} in the evidence; a decision cannot rely on later evidence.`, input.recordFile);
    }
  }
  const recordConsistent = input.recordConsistent && !lateEvidence;

  // Consumer-produced checks: the referenced consumer verification report must verify.
  const consumerFailures = new Map<MandatoryCheckId, string>();
  for (const checkId of CONSUMER_REPORT_CHECKS) {
    const check = e.automatedValidation.mandatory.find((candidate) => candidate.checkId === checkId);
    if (check === undefined || check.result !== 'pass' || check.verification.type !== 'consumer-check') continue;
    const { report: reportReference } = check.verification;
    if (reportReference === undefined) {
      invalid(`the mandatory check "${checkId}" references no consumer verification report. A consumer check without its hash-bound report never establishes the check.`);
      consumerFailures.set(checkId, 'no consumer verification report is referenced');
      continue;
    }
    const reportIssues = checkConsumerReport({
      checkId: checkId as ConsumerReportCheckId, evidencePath: at,
      reference: { ...check.verification, report: reportReference }, performedAt: check.performedAt,
      locale: e.locale, id: e.id, sourceHash: e.sourceHash, translationHash: e.translationHash,
      gateRevision: e.gateRevision, evidenceVersion: e.evidenceVersion, localizationVersion: input.localizationVersion,
      englishPath: input.englishPath, translationPath: input.translationPath, translatedContent: input.translatedContent,
      headingMapping: input.headingMapping, artifacts: input.artifacts, readProducerFile: input.readProducerFile,
      reportSchemaProblems: input.reportSchemaProblems,
    });
    for (const issue of reportIssues) issues.push(issue);
    if (reportIssues.length > 0) consumerFailures.set(checkId, `its consumer verification report ${reportReference.path} does not verify (see the other errors)`);
  }

  const recomputation = (checkId: MandatoryCheckId): string | undefined => {
    const structureFailure = (): string | undefined => {
      if (input.structureCodes === undefined) return 'the structural comparison could not run on the current files';
      const failing = [...input.structureCodes].filter((code) => STRUCTURE_CHECKS[code] === checkId);
      return failing.length === 0 ? undefined : `the current files fail it (${failing.join(', ')})`;
    };
    switch (checkId) {
      case 'source-translation-hash-binding':
        return input.stale || input.translationText === undefined || !bindingHolds ? 'the recomputed hashes do not equal the record and every evidence binding' : undefined;
      case 'unicode-nfc-utf8':
        return input.translationText === undefined ? 'the translated Markdown is missing or not NFC' : undefined;
      case 'markdown-structure': case 'fenced-code-parity': case 'external-url-parity': case 'producer-in-page-anchors':
        return structureFailure();
      case 'inline-code-parity':
        if (input.translatedContent === undefined) return 'the translated Markdown could not be read';
        if (differences === undefined) return 'the heading structure differs, so sections cannot be paired';
        return inlineFailed ? `${differences.length} inline code difference(s) are not each mapped to a relevant, valid finding (see the other errors)` : undefined;
      case 'safety-directive-coverage':
        return coverageFailed ? 'the inventory, its locations or the human-review set are incomplete or inconsistent (see the other errors)' : undefined;
      case 'evidence-schema':
        return undefined;
      case 'publication-record-consistency':
        return recordConsistent ? undefined : 'the publication record is inconsistent (see the other errors)';
      case 'consumer-rendered-anchors': case 'producer-consumer-compatibility':
        return consumerFailures.get(checkId);
      case 'relative-links-and-anchors':
        return undefined;
    }
  };
  const recorded = new Map(e.automatedValidation.mandatory.map((check) => [check.checkId, check]));
  for (const checkId of Object.keys(GATE_REVISION_2_MANDATORY_CHECKS) as MandatoryCheckId[]) {
    const check = recorded.get(checkId);
    if (check === undefined) {
      gateFailed(`the mandatory check "${checkId}" is missing. Every gate revision 2 mandatory check must be recorded and pass; an advisory check never replaces one.`);
      continue;
    }
    if (check.result !== 'pass') {
      gateFailed(`the mandatory check "${checkId}" did not pass.`);
      continue;
    }
    const kind = GATE_REVISION_2_MANDATORY_CHECKS[checkId];
    if (kind === 'consumer' && check.verification.type !== 'consumer-check') {
      invalid(`the mandatory check "${checkId}" is produced by the consumer and must reference a consumer check at a full commit; a "${check.verification.type}" reference cannot establish it.`);
    } else if (kind === 'repository-stage' && check.verification.type !== 'producer-command') {
      invalid(`the mandatory check "${checkId}" is reproduced by the producer repository validation and must reference a producer command.`);
    }
    const failure = recomputation(checkId);
    if (failure !== undefined) {
      gateFailed(`the mandatory check "${checkId}" is recorded as pass, but the validator's recomputation fails: ${failure}. A recorded pass is a claim, not proof.`);
    }
  }

  return { issues, independence, requiredHumanReview: [...required.keys()].sort() };
}

/** Eight upper-case hexadecimal digits of the SHA-256 of the NFC text: a content key, not a security hash. */
const contentKey = (text: string): string => createHash('sha256').update(text.normalize('NFC'), 'utf8').digest('hex').slice(0, 8).toUpperCase();

/**
 * Assigns 1-based occurrence numbers per key in input order, so equal keys (repeated content, or the
 * practically impossible collision of two content keys) still receive distinct identifiers.
 */
function occurrences(keys: readonly string[]): number[] {
  const seen = new Map<string, number>();
  return keys.map((key) => {
    const next = (seen.get(key) ?? 0) + 1;
    seen.set(key, next);
    return next;
  });
}

// ---- Inline code differences ----------------------------------------------------------------

export type InlineCodeDifferenceKind = 'MISSING' | 'ADDED' | 'REORDERED';

/**
 * One inline code span that differs between the English and translated Markdown of a section.
 * MISSING: in English only. ADDED: in the translation only. REORDERED: in both, at a different
 * position of the same section. A span moved to another section is MISSING in one and ADDED in the
 * other, because parity is checked per section.
 */
export interface InlineCodeDifference {
  /**
   * `IC-S<section>-<kind>-<content key>-<occurrence>`. The section is the heading index (0 before the
   * first heading); the occurrence counts the spans of that section with the same content key on the
   * English side (MISSING, REORDERED) or the translated side (ADDED). The identifier depends only on
   * the two files, never on the order or content of the evidence.
   */
  id: string;
  kind: InlineCodeDifferenceKind;
  section: number;
  /** The span exactly as written, backtick delimiters included. */
  text: string;
  /** 1-based English line, for MISSING and REORDERED. */
  sourceLine?: number;
  /** 1-based translated line, for ADDED and REORDERED. */
  translationLine?: number;
  /** True when the dangerous-command detector recognizes a command or redirection in the span, even as a mention. */
  commandRelated: boolean;
}

/** Pairs of equal items of a longest common subsequence, with a fixed tie-break, so the result is deterministic. */
function commonSubsequence(a: readonly string[], b: readonly string[]): [number, number][] {
  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i]![j] = a[i] === b[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
    }
  }
  const pairs: [number, number][] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      pairs.push([i, j]);
      i += 1;
      j += 1;
    } else if (table[i + 1]![j]! >= table[i]![j + 1]!) {
      i += 1;
    } else {
      j += 1;
    }
  }
  return pairs;
}

/** Inline code content without its backtick delimiters, with one CommonMark padding space removed. */
function inlineCodeContent(span: string): string {
  const content = span.replace(/^`+/, '').replace(/`+$/, '');
  return /^ .*\S.* $/.test(content) ? content.slice(1, -1) : content;
}

/**
 * Inline code parity per section (sections are delimited by headings; the heading line belongs to
 * its section). Returns every individual difference, or `undefined` when the heading counts differ
 * and sections cannot be paired. Repeated, missing, additional and reordered spans are identified
 * individually. Parity is syntactic only: it never shows that the prose around a command keeps its
 * meaning.
 */
export function computeInlineCodeDifferences(english: string, translated: string): InlineCodeDifference[] | undefined {
  const source = parseMarkdown(english);
  const target = parseMarkdown(translated);
  if (source.headings.length !== target.headings.length) return undefined;
  const sections = (document: ReturnType<typeof parseMarkdown>): { text: string; line: number }[][] => {
    const result: { text: string; line: number }[][] = Array.from({ length: document.headings.length + 1 }, () => []);
    for (const span of document.inlineCode) {
      result[document.headings.filter(({ line }) => line <= span.line).length]!.push(span);
    }
    return result;
  };
  const englishSections = sections(source);
  const translatedSections = sections(target);
  const differences: InlineCodeDifference[] = [];
  for (const [section, englishSpans] of englishSections.entries()) {
    const translatedSpans = translatedSections[section]!;
    const englishOccurrence = occurrences(englishSpans.map(({ text }) => contentKey(text)));
    const translatedOccurrence = occurrences(translatedSpans.map(({ text }) => contentKey(text)));
    const pairs = commonSubsequence(englishSpans.map(({ text }) => text), translatedSpans.map(({ text }) => text));
    const matchedEnglish = new Set(pairs.map(([i]) => i));
    const matchedTranslated = new Set(pairs.map(([, j]) => j));
    const added = translatedSpans.map((_, j) => j).filter((j) => !matchedTranslated.has(j));
    const make = (kind: InlineCodeDifferenceKind, text: string, occurrence: number, lines: Pick<InlineCodeDifference, 'sourceLine' | 'translationLine'>): InlineCodeDifference => ({
      id: `IC-S${section}-${kind}-${contentKey(text)}-${occurrence}`, kind, section, text, ...lines,
      commandRelated: analyzeShellText(inlineCodeContent(text), 'mention').length > 0,
    });
    for (const [i, span] of englishSpans.entries()) {
      if (matchedEnglish.has(i)) continue;
      // The same span unmatched on both sides of one section was moved: one REORDERED difference.
      const moved = added.findIndex((j) => translatedSpans[j]!.text === span.text);
      if (moved >= 0) {
        const [j] = added.splice(moved, 1);
        differences.push(make('REORDERED', span.text, englishOccurrence[i]!, { sourceLine: span.line, translationLine: translatedSpans[j!]!.line }));
      } else {
        differences.push(make('MISSING', span.text, englishOccurrence[i]!, { sourceLine: span.line }));
      }
    }
    for (const j of added) {
      differences.push(make('ADDED', translatedSpans[j]!.text, translatedOccurrence[j]!, { translationLine: translatedSpans[j]!.line }));
    }
  }
  return differences;
}

// ---- Dangerous-command detection (detector revision 1) --------------------------------------

/** The detector revision that the evidence's `dangerousCommandSignals.detectorRevision` must name. */
export const DANGEROUS_COMMAND_DETECTOR_REVISION = 1;

/** Detector revision 1 rules and the code each contributes to a signal identifier. */
export const DANGEROUS_COMMAND_RULES = {
  'recursive-or-forced-deletion': 'RFD',
  'file-removal': 'FRM',
  'directory-removal': 'DRM',
  'permission-change': 'PRM',
  'ownership-change': 'OWN',
  'destructive-overwrite': 'OVW',
  'privileged-operation': 'PRV',
  'risky-redirection': 'RDR',
} as const;
export type DangerousCommandRule = keyof typeof DANGEROUS_COMMAND_RULES;

/**
 * One potentially dangerous operation in an executable context of the translated Markdown. A signal
 * is advisory: it is neither a violation nor a proof of danger, and mapping it to a directive proves
 * traceability only, never that the surrounding prose is safe.
 */
export interface DangerousCommandSignal {
  /**
   * `DC1-<rule code>-<content key>-<occurrence>`: `DC1` is detector revision 1; the content key is
   * taken from the context and the whitespace-normalized command text; the occurrence counts equal
   * rule and key pairs in document order.
   */
  id: string;
  rule: DangerousCommandRule;
  context: 'fenced-code' | 'inline-code';
  /** 1-based line of the translated Markdown. */
  line: number;
  /** The command text, whitespace-normalized. */
  command: string;
}

/** Fence info words read as shell scripts. An unlabeled fence is read as shell: unknown content is never assumed safe. */
const SHELL_FENCES = new Set(['', 'sh', 'bash', 'shell', 'zsh', 'dash', 'ksh', 'posix']);
/** Fence info words of expected output, never executed. */
const OUTPUT_FENCES = new Set(['text', 'txt', 'output', 'plaintext', 'plain', 'log']);
/** Fence info words of terminal transcripts: only lines starting with a `$ ` prompt are commands. */
const SESSION_FENCES = new Set(['console', 'shell-session', 'terminal']);
const RESERVED_PREFIXES = new Set(['if', 'then', 'else', 'elif', 'do', 'while', 'until', '!', '{', 'time']);
const NOT_A_COMMAND = new Set(['for', 'case', 'in', 'fi', 'done', 'esac', 'select', 'function', '}']);
const PRIVILEGE_COMMANDS = new Set(['sudo', 'doas', 'su', 'pkexec', 'run0']);
const HARMLESS_TARGETS = new Set(['/dev/null', '/dev/stdout', '/dev/stderr', '/dev/tty']);
const REMOVAL_COMMANDS = new Set(['rm', 'rmdir', 'unlink', 'shred']);

/**
 * Masks quoted text with `_` so that a quoted example (`echo 'rm -rf x'`) never reads as a command,
 * while a command substitution inside double quotes (`"$(rm x)"`) is still read; drops a trailing
 * comment. Every kept character stays at its column, so a position in the mask is a position in the text.
 */
function maskShell(text: string): string {
  let out = '';
  let quote: "'" | '"' | undefined;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i]!;
    if (quote === "'") {
      if (c === "'") quote = undefined;
      out += c === "'" ? c : '_';
      continue;
    }
    if (c === '\\' && i + 1 < text.length) {
      // Unquoted, an escaped letter or digit stays itself (`\rm` still runs rm); any other escaped
      // character, and every escape inside double quotes, is literal text.
      out += quote === undefined && /[A-Za-z0-9]/.test(text[i + 1]!) ? ` ${text[i + 1]!}` : '__';
      i += 1;
      continue;
    }
    if (quote === '"') {
      if (c === '"') {
        quote = undefined;
        out += c;
      } else if (c === '$' && text[i + 1] === '(') {
        let depth = 0;
        let end = i + 1;
        for (; end < text.length; end += 1) {
          if (text[end] === '(') depth += 1;
          if (text[end] === ')' && --depth === 0) break;
        }
        out += `$(${maskShell(text.slice(i + 2, end))})`;
        i = end;
      } else {
        out += '_';
      }
      continue;
    }
    if (c === "'" || c === '"') {
      quote = c;
      out += c;
    } else if (c === '#' && (i === 0 || /[\s;&|()]/.test(text[i - 1]!))) {
      break;
    } else {
      out += c;
    }
  }
  return out;
}

const REDIRECTION = /(?:[0-9]+|&)?(>>|>\||>)(&?)[ \t]*([^\s<>;&|()]*)/g;

/**
 * The detector rules that one logical shell line triggers. `mode` is `executable` for script code,
 * `inline` for an inline code span (a span is executable only when its command has an operand, so
 * `` `rm -i` `` in prose is a mention, not a signal), and `mention` for the command-relatedness of
 * an inline difference (any recognized command or redirection counts).
 */
function analyzeShellText(text: string, mode: 'executable' | 'inline' | 'mention'): DangerousCommandRule[] {
  const rules: DangerousCommandRule[] = [];
  const masked = maskShell(text);
  for (const segment of masked.split(/&&|\|\||(?<!>)\|(?!\|)|(?<![<>])&(?![>&])|[;()`\n]/)) {
    // Truncating output redirection (`>`, or `>|`, which also overrides noclobber) to a file. Appending
    // (`>>`), descriptor duplication (`2>&1`) and harmless devices (`/dev/null`) are not signals. As a
    // mention, the operator alone counts.
    let redirected = false;
    const words = segment.replace(REDIRECTION, (_match, operator: string, duplicate: string, targetWord: string) => {
      const truncating = operator !== '>>' && duplicate === '';
      if (truncating && (mode === 'mention' || (targetWord !== '' && !HARMLESS_TARGETS.has(targetWord)))) redirected = true;
      return ' ';
    }).split(/\s+/).filter((word) => word !== '');
    let index = 0;
    const skipOptions = (withArgument: ReadonlySet<string>): void => {
      while (index < words.length && words[index]!.startsWith('-') && words[index] !== '--') {
        index += withArgument.has(words[index]!) ? 2 : 1;
      }
      if (words[index] === '--') index += 1;
    };
    while (index < words.length && RESERVED_PREFIXES.has(words[index]!)) index += 1;
    if (index < words.length && NOT_A_COMMAND.has(words[index]!)) continue;
    while (index < words.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(words[index]!)) index += 1;
    const found: DangerousCommandRule[] = [];
    // Wrappers run the command that follows them.
    for (;;) {
      const word = words[index]?.split('/').pop();
      if (word === undefined) break;
      if (PRIVILEGE_COMMANDS.has(word)) {
        found.push('privileged-operation');
        index += 1;
        if (word === 'su') break;
        skipOptions(new Set(['-u', '-g', '-U', '-C', '-D', '-R', '-h', '-p', '-r', '-t']));
      } else if (word === 'env') {
        index += 1;
        skipOptions(new Set(['-u', '-C', '-S']));
        while (index < words.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(words[index]!)) index += 1;
      } else if (word === 'command' || word === 'builtin') {
        if (words[index + 1] === '-v' || words[index + 1] === '-V') {
          index = words.length;
          break;
        }
        index += 1;
      } else if (['exec', 'nohup', 'nice', 'xargs', 'timeout'].includes(word)) {
        index += 1;
        skipOptions(new Set(['-n', '-I', '-P', '-L', '-d', '-E', '-s', '-a', '-k', '-c']));
        if (word === 'timeout' && index < words.length) index += 1;
      } else {
        break;
      }
    }
    const command = words[index]?.split('/').pop();
    const args = words.slice(index + 1);
    const end = args.indexOf('--');
    const flags = (end < 0 ? args : args.slice(0, end)).filter((word) => word.startsWith('-') && word !== '-');
    const short = (letters: string): boolean => flags.some((flag) => /^-[A-Za-z]+$/.test(flag) && [...flag.slice(1)].some((letter) => letters.includes(letter)));
    const long = (...names: string[]): boolean => flags.some((flag) => names.some((name) => flag === name || flag.startsWith(`${name}=`)));
    switch (command) {
      case 'rm':
        found.push(short('rRf') || long('--recursive', '--force') ? 'recursive-or-forced-deletion' : 'file-removal');
        break;
      case 'unlink': case 'shred':
        found.push('file-removal');
        break;
      case 'rmdir':
        found.push('directory-removal');
        break;
      case 'find': {
        const executes = args.some((word, at) => ['-exec', '-execdir', '-ok', '-okdir'].includes(word) && REMOVAL_COMMANDS.has(args[at + 1]?.split('/').pop() ?? ''));
        if (args.includes('-delete') || executes) found.push('recursive-or-forced-deletion');
        break;
      }
      case 'rsync':
        found.push(flags.some((flag) => flag.startsWith('--delete') || flag === '--remove-source-files') ? 'recursive-or-forced-deletion' : 'destructive-overwrite');
        break;
      case 'chmod': case 'setfacl': case 'chacl':
        found.push('permission-change');
        break;
      case 'chown': case 'chgrp':
        found.push('ownership-change');
        break;
      case 'cp': case 'mv':
        if (!short('n') && !long('--no-clobber') && !flags.includes('--update=none')) found.push('destructive-overwrite');
        break;
      case 'install': case 'truncate':
        found.push('destructive-overwrite');
        break;
      case 'ln':
        if (short('f') || long('--force')) found.push('destructive-overwrite');
        break;
      case 'dd':
        if (args.some((word) => word.startsWith('of='))) found.push('destructive-overwrite');
        break;
      case 'tee':
        if (!short('a') && !long('--append')) found.push('destructive-overwrite');
        break;
    }
    if (redirected) found.push('risky-redirection');
    // An inline span is a runnable command only when the command has an operand; a bare name or a
    // name with options only is a mention in explanatory prose.
    if (mode === 'inline' && !redirected && !args.some((word) => !word.startsWith('-'))) continue;
    rules.push(...found);
  }
  return rules;
}

/**
 * Dangerous-command detection, revision 1, over the translated Markdown: the text a learner reads and
 * runs. Fenced code is byte-identical to English (a mandatory check) and inline code differences are
 * tracked separately, so the translated side covers both files.
 *
 * Executable contexts: shell fences (`sh`, `bash`, `shell`, `zsh`, `dash`, `ksh`, `posix` or no info
 * string), and the `$ ` prompt lines of terminal transcripts (`console`, `shell-session`, `terminal`);
 * inline code spans whose command has an operand. Not executable: expected-output fences (`text`,
 * `txt`, `output`, `plaintext`, `plain`, `log`), transcript lines without a prompt, fences in other
 * languages, heredoc bodies, comments, quoted text and prose. The result is deterministic for the
 * same text, and identifiers are unique by construction.
 */
export function detectDangerousCommands(translated: string): DangerousCommandSignal[] {
  const document = parseMarkdown(translated);
  const found: Omit<DangerousCommandSignal, 'id'>[] = [];
  const add = (context: DangerousCommandSignal['context'], line: number, text: string, mode: 'executable' | 'inline'): void => {
    const command = text.replace(/\s+/g, ' ').trim();
    for (const rule of analyzeShellText(text, mode)) found.push({ rule, context, line, command });
  };
  // Fences and inline spans are visited in document order, so identifiers follow the document.
  const events: { line: number; visit: () => void }[] = [];
  for (const fence of document.fences) {
    const info = (fence.info.split(/\s+/)[0] ?? '').toLowerCase();
    if (OUTPUT_FENCES.has(info) || (!SHELL_FENCES.has(info) && !SESSION_FENCES.has(info))) continue;
    events.push({
      line: fence.line,
      visit: () => {
        const lines = fence.body.split('\n');
        let heredoc: { delimiter: string } | undefined;
        for (let index = 0; index < lines.length; index += 1) {
          const line = fence.line + 1 + index;
          let text = lines[index]!;
          if (heredoc !== undefined) {
            if (text.trim() === heredoc.delimiter) heredoc = undefined;
            continue;
          }
          if (SESSION_FENCES.has(info)) {
            const prompt = /^\s*\$ (.*)$/.exec(text);
            if (prompt === null) continue;
            text = prompt[1]!;
          }
          // A trailing backslash continues the command on the next line.
          while (/(?<!\\)(?:\\\\)*\\$/.test(text) && index + 1 < lines.length) {
            index += 1;
            text = `${text.slice(0, -1)} ${lines[index]!}`;
          }
          add('fenced-code', line, text, 'executable');
          // A heredoc body is data, not commands: skip it up to its delimiter. The operator is found
          // outside quotes in the mask, and the delimiter is read from the text at the same column.
          const at = maskShell(text).search(/(?<!<)<<(?!<)/);
          const start = at < 0 ? null : /^<<-?[ \t]*(['"]?)([A-Za-z_][A-Za-z0-9_]*)\1/.exec(text.slice(at));
          if (start !== null) heredoc = { delimiter: start[2]! };
        }
      },
    });
  }
  for (const span of document.inlineCode) events.push({ line: span.line, visit: () => add('inline-code', span.line, inlineCodeContent(span.text), 'inline') });
  for (const event of events.sort((a, b) => a.line - b.line)) event.visit();
  const keys = found.map(({ rule, context, command }) => `${DANGEROUS_COMMAND_RULES[rule]}-${contentKey(`${context}\n${command}`)}`);
  const numbers = occurrences(keys);
  return found.map((signal, index) => ({ id: `DC1-${keys[index]}-${numbers[index]}`, ...signal }));
}
