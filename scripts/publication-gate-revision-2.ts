import { parseMarkdown } from './markdown-references.js';
import type { LocalizationIssueCode } from './validate-localization.js';

/**
 * Gate revision 2 rules for module publication evidence version 2 (ADR 0001, Amendment 3, as
 * aligned by its section 10; curriculum contract, "Evidence version 2 schema").
 *
 * The caller has already checked the record, the evidence file hash and the evidence schema
 * (`#/$defs/publicationEvidenceV2`). This module checks what the schema cannot express:
 * identifiers, references, locations, ordering, recomputed checks, AI independence, the risk
 * baseline, the mandatory human-review set, findings, limitations and AI FAIL resolutions.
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
type Impact =
  | 'command-meaning' | 'stop-condition' | 'privilege-boundary' | 'secret-handling' | 'cleanup-scope'
  | 'isolation' | 'other-safety' | 'editorial' | 'not-a-defect';
type FindingClass =
  | 'translation' | 'source-content' | 'consumer-implementation' | 'contract-imposed-limitation' | 'test-coverage-limitation';

interface LineRange { startLine: number; endLine: number }
interface HumanActor { actorKind: 'human'; handle: string }
interface HumanDecision { decidedBy: HumanActor; decidedAt: string; rationale: string }
interface ArtifactReference { path: string; hash: string }
type VerificationReference =
  | { type: 'producer-command'; command: string }
  | { type: 'consumer-check'; repository: string; commit: string; command: string }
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

interface FindingV2 {
  id: string;
  aliases: string[];
  class: FindingClass;
  impact: Impact;
  summary: string;
  identifiedBy: 'automated-validation' | 'ai-review' | 'human-safety-review' | 'maintainer';
  directiveIds: string[];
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
  automatedValidation: { mandatory: AutomatedCheck[]; advisory: (AutomatedCheck & { signalCount: number })[] };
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
 * - `consumer`: produced outside the producer; it must reference a consumer check at a full commit.
 *   The validator cannot rerun it and treats the reference as a checkable claim only.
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

const isSafetyImpact = (impact: Impact): boolean => impact !== 'editorial' && impact !== 'not-a-defect';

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
  const checkRange = (where: string, label: string, range: LineRange, lines: readonly string[] | undefined): void => {
    if (range.startLine > range.endLine) {
      coverage('PUBLICATION_EVIDENCE_INVALID', `${where} ${label} range starts on line ${range.startLine} after it ends on line ${range.endLine}.`);
      return;
    }
    if (!checkLocations || lines === undefined) return;
    const blank = (line: number): boolean => (lines[line - 1] ?? '').trim() === '';
    if (range.endLine > lines.length || blank(range.startLine) || blank(range.endLine)) {
      coverage('PUBLICATION_EVIDENCE_INVALID', `${where} ${label} lines ${range.startLine}-${range.endLine} are missing or start or end on a blank line of the bound file.`);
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

  // 12. Layer A: every mandatory check present and passing; recomputed checks must agree.
  for (const check of [...e.automatedValidation.mandatory, ...e.automatedValidation.advisory]) {
    const where = `automated check ${check.checkId}`;
    bound(where, check);
    needFindings(where, check.findingIds);
    timestamp(`${where} performedAt`, check.performedAt);
  }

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

  const inline = input.translatedContent === undefined ? undefined : inlineCodeDifferences(input.englishMarkdown, input.translatedContent);
  const recomputation = (checkId: MandatoryCheckId, check: AutomatedCheck): string | undefined => {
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
      case 'inline-code-parity': {
        if (inline === undefined) return 'the translated Markdown could not be read';
        if (inline.length === 0) return undefined;
        const resolved = check.findingIds.length > 0
          && check.findingIds.every((id) => findings.has(id) && findings.get(id)!.disposition.disposition !== 'open');
        return resolved ? undefined
          : `inline code spans differ in ${inline.length} section(s) (${inline.slice(0, 3).join('; ')}) and the differences are not linked to dispositioned findings`;
      }
      case 'safety-directive-coverage':
        return coverageFailed ? 'the inventory, its locations or the human-review set are incomplete or inconsistent (see the other errors)' : undefined;
      case 'evidence-schema':
        return undefined;
      case 'publication-record-consistency':
        return recordConsistent ? undefined : 'the publication record is inconsistent (see the other errors)';
      case 'relative-links-and-anchors': case 'consumer-rendered-anchors': case 'producer-consumer-compatibility':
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
    const failure = recomputation(checkId, check);
    if (failure !== undefined) {
      gateFailed(`the mandatory check "${checkId}" is recorded as pass, but the validator's recomputation fails: ${failure}. A recorded pass is a claim, not proof.`);
    }
  }

  return { issues, independence, requiredHumanReview: [...required.keys()].sort() };
}

/**
 * Inline code parity per section: the ordered inline code spans of each section of the English and
 * translated Markdown, with sections delimited by headings (the heading line belongs to its section).
 * Returns one description per differing section; empty when they match. Parity is syntactic only: it
 * never shows that the prose around a command keeps its meaning.
 */
export function inlineCodeDifferences(english: string, translated: string): string[] {
  const source = parseMarkdown(english);
  const target = parseMarkdown(translated);
  if (source.headings.length !== target.headings.length) return ['the heading structure differs, so sections cannot be paired'];
  const sections = (document: ReturnType<typeof parseMarkdown>): string[][] => {
    const result: string[][] = Array.from({ length: document.headings.length + 1 }, () => []);
    for (const span of document.inlineCode) {
      const index = document.headings.filter(({ line }) => line <= span.line).length;
      result[index]!.push(span.text);
    }
    return result;
  };
  const a = sections(source);
  const b = sections(target);
  const differences: string[] = [];
  for (const [index, spans] of a.entries()) {
    if (JSON.stringify(spans) !== JSON.stringify(b[index])) {
      const heading = index === 0 ? 'before the first heading' : `English heading line ${source.headings[index - 1]!.line}`;
      differences.push(`section ${index} (${heading}): ${spans.length} span(s) in English, ${b[index]!.length} in the translation`);
    }
  }
  return differences;
}
