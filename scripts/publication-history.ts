import {
  publicationArtifactsPrefix, resolvePublicationArtifact, strictUtf8, type ArtifactScope,
} from './consumer-verification-report.js';
import { isSafetyImpact, type FindingV2, type PublicationEvidenceV2 } from './publication-gate-revision-2.js';

/**
 * Historical traceability of gate revision 2 evidence (ADR 0001, Amendment 3, section 13, and
 * Amendment 4; curriculum contract, "Historical findings and superseded evidence" and "Historical
 * baselines").
 *
 * The historical obligations of a module translation are established by its **historical baseline**,
 * a producer-controlled file at `curriculum/locales/<locale>/publication/baselines/<id>.json` that the
 * validator discovers from the publication record. Evidence never references the baseline and cannot
 * establish or erase its own obligations. The baseline states whether historical findings exist
 * (`unknown` blocks publication), binds the register that transcribes them and repeats its entries,
 * names the earlier evidence the next evidence must supersede, and chains each revision to its
 * archived predecessor, which it may extend but never weaken.
 *
 * Evidence version 2 may name, in `history`, a historical finding register and the evidence it
 * supersedes. Both are hash-bound artifacts in `curriculum/locales/<locale>/publication/artifacts/<id>/`,
 * read with the shared artifact resolver. This module checks that:
 *
 * - the baseline is well formed, bound to its module, consistent with its register and its prior
 *   evidence, and never weaker than the baseline it revises;
 * - the evidence names the register and the superseded evidence the baseline requires, and keeps every
 *   historical finding the baseline requires;
 * - the register is well formed: unique IDs, unambiguous aliases, declared scales and sources, and
 *   repository sources that resolve to their hashes in a supported format;
 * - every historical finding stays represented under its original ID, with its aliases and its
 *   classification label verbatim, and is never relabeled as a new finding;
 * - against each superseded evidence file, along an explicitly bounded, cycle-checked chain, no
 *   finding disappears, no alias is dropped, the class history only grows, a class change carries a
 *   recorded human reclassification, an impact never changes silently and a safety impact is never
 *   downgraded, a resolution reference is never rewritten, and the register only grows.
 *
 * It never establishes that the register transcribes its sources faithfully (that needs a person's
 * confirmation, recorded in the register), that a private source says what the register claims, that
 * a superseded evidence file was ever valid for its own content, or that the baseline itself was not
 * deleted or rewritten: the baseline is a mutable repository file, and its authority rests on the
 * maintainer's review of the commit that changes it, never on its content. No result of superseded
 * evidence is reused: it was bound to other content.
 */

/** Historical finding register versions this validator understands. Any other version fails closed. */
export const SUPPORTED_HISTORICAL_REGISTER_VERSIONS: readonly number[] = [1];

/** Historical baseline versions this validator understands. Any other version fails closed. */
export const SUPPORTED_HISTORICAL_BASELINE_VERSIONS: readonly number[] = [1];

/** The longest supersession chain the validator follows. A longer chain fails closed, never truncated. */
export const MAX_SUPERSESSION_DEPTH = 8;

/** The longest chain of archived baseline revisions the validator follows. A longer chain fails closed. */
export const MAX_BASELINE_REVISION_DEPTH = 8;

/** `curriculum/locales/<locale>/publication/baselines/<id>.json`: the historical baseline of one module translation. */
export const HISTORICAL_BASELINES_DIRECTORY = 'baselines';
export const historicalBaselinePath = (locale: string, id: string): string =>
  `curriculum/locales/${locale}/publication/${HISTORICAL_BASELINES_DIRECTORY}/${id}.json`;

/** Accepted file types for each historical artifact. Registers, baselines and superseded evidence are JSON. */
const JSON_ONLY = ['.json'] as const;
const SOURCE_EXTENSIONS = { json: '.json', markdown: '.md' } as const;

interface ArtifactReference { path: string; hash: string }
interface HistoricalFinding { id: string; aliases: string[]; sourceId: string; historicalClassification: { scale: string; label: string } }
type HistoricalSource =
  | { sourceId: string; availability: 'repository'; format: 'json' | 'markdown'; artifact: ArtifactReference }
  | { sourceId: string; availability: 'private'; format: 'json' | 'markdown'; description: string; hash: string };
interface HistoricalFindingRegister {
  registerVersion: 1;
  kind: 'historical-finding-register';
  module: { locale: string; id: string };
  scales: { id: string; description: string }[];
  sources: HistoricalSource[];
  findings: HistoricalFinding[];
  transcription: {
    preparedBy: unknown;
    fidelityConfirmation: { status: 'pending' } | { status: 'confirmed'; confirmedBy: { handle: string }; confirmedAt: string; rationale: string };
  };
}

/** Historical baseline version 1 (`#/$defs/historicalBaseline`). */
export interface HistoricalBaseline {
  baselineVersion: 1;
  kind: 'historical-baseline';
  module: { locale: string; id: string };
  decision: { decidedBy: { handle: string }; decidedAt: string; rationale: string };
  applicability:
    | { status: 'unknown' }
    | { status: 'no-historical-findings' }
    | { status: 'historical-findings'; register: ArtifactReference; requiredFindings: HistoricalFinding[] };
  evidenceContinuity: { status: 'first-evidence' } | { status: 'supersedes'; evidence: ArtifactReference };
  revision: { type: 'initial' } | { type: 'revised'; previous: ArtifactReference };
}

export type PublicationHistoryIssueCode =
  | 'HISTORICAL_REGISTER_INVALID' | 'HISTORICAL_FINDING_DISCONTINUITY' | 'PRIOR_EVIDENCE_INVALID'
  | 'HISTORICAL_BASELINE_MISSING' | 'HISTORICAL_BASELINE_INVALID' | 'HISTORICAL_APPLICABILITY_UNKNOWN'
  | 'PRIOR_EVIDENCE_DISCONTINUITY'
  | 'PUBLICATION_ARTIFACT_INVALID' | 'PUBLICATION_ARTIFACT_HASH_MISMATCH' | 'PUBLICATION_GATE_FAILED';
export interface PublicationHistoryIssue { code: PublicationHistoryIssueCode; file: string; message: string }

/** A historical baseline file as found on disk: exact text, or null when its bytes are not UTF-8. */
export interface HistoricalBaselineFile { file: string; text: string | null }

interface SchemaChecks {
  /** Schema problems of `#/$defs/publicationEvidenceV2`, as messages. */
  evidenceSchemaProblems: (data: unknown) => string[];
  /** Schema problems of `#/$defs/historicalFindingRegister`, as messages. */
  registerSchemaProblems: (data: unknown) => string[];
  /** Schema problems of `#/$defs/historicalBaseline`, as messages. */
  baselineSchemaProblems: (data: unknown) => string[];
}

export interface PublicationHistoryInput extends SchemaChecks {
  /** Repository-relative path of the current evidence file. */
  evidencePath: string;
  /** The current evidence, already valid against `#/$defs/publicationEvidenceV2`. */
  evidence: PublicationEvidenceV2;
  /** The module of the publication record, which locates the historical baseline. */
  module: { locale: string; id: string };
  /**
   * The historical baseline found at `historicalBaselinePath(module.locale, module.id)`, discovered by
   * the caller from the publication record; undefined when no such file exists.
   */
  baseline: HistoricalBaselineFile | undefined;
  /** Publication artifact files on disk, by repository-relative path, as raw bytes. */
  artifacts: ReadonlyMap<string, Uint8Array>;
}

export interface PublicationHistoryResult {
  issues: PublicationHistoryIssue[];
  /** Dates recorded by the current register and baseline, for the caller's calendar and `approvedAt` checks. */
  dates: [string, string][];
}

/** JSON text with object keys sorted, so equal values compare equal whatever their key order in the file. */
const canonical = (value: unknown): string => JSON.stringify(value, (_key, item: unknown) => (
  item !== null && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(Object.entries(item as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
    : item
));
const same = (a: unknown, b: unknown): boolean => canonical(a) === canonical(b);

const sourceHash = (source: HistoricalSource): string => (source.availability === 'repository' ? source.artifact.hash : source.hash);

// ---- Shared loading of hash-bound historical artifacts ----------------------------------------

type Report = (code: PublicationHistoryIssueCode, message: string, file?: string) => void;

/** The module whose artifacts are read, where diagnostics go, and the dates the current files record. */
interface HistoryContext extends SchemaChecks {
  locale: string;
  moduleId: string;
  artifacts: ReadonlyMap<string, Uint8Array>;
  report: Report;
  dates: [string, string][];
}

const moduleDirectory = (context: HistoryContext): string => `${publicationArtifactsPrefix(context.locale)}${context.moduleId}/`;

/**
 * Resolve a hash-bound JSON artifact (register, baseline or superseded evidence) and decode it as
 * strict, NFC UTF-8 JSON. Undefined, with a diagnostic, when anything fails.
 */
function loadJson(context: HistoryContext, label: string, reference: ArtifactReference, invalidCode: PublicationHistoryIssueCode): unknown {
  const { report } = context;
  const resolved = resolvePublicationArtifact(reference, context.locale, { moduleId: context.moduleId, extensions: JSON_ONLY }, context.artifacts);
  switch (resolved.status) {
    case 'path-not-allowed':
      report('PUBLICATION_ARTIFACT_INVALID', `${label} "${reference.path}" ${resolved.problem}. Historical artifacts must be regular .json files under ${moduleDirectory(context)}.`);
      return undefined;
    case 'missing':
      report('PUBLICATION_ARTIFACT_INVALID', `${label} ${reference.path} does not exist as a regular file (symbolic links are never read). Missing historical evidence fails closed.`);
      return undefined;
    case 'hash-mismatch':
      report('PUBLICATION_ARTIFACT_HASH_MISMATCH', `${label} ${reference.path} is bound to ${reference.hash}, but its bytes hash to ${resolved.actualHash}. Historical evidence cannot change after it is referenced.`);
      return undefined;
    case 'resolved':
      break;
  }
  return parseJsonText(context, label, reference.path, strictUtf8(resolved.bytes, false), invalidCode);
}

/** Parse NFC UTF-8 JSON text (undefined text: not UTF-8). Undefined, with a diagnostic, when it is not. */
function parseJsonText(context: HistoryContext, label: string, file: string, text: string | undefined | null, invalidCode: PublicationHistoryIssueCode): unknown {
  if (text === undefined || text === null || text !== text.normalize('NFC')) {
    context.report(invalidCode, `${label} ${file} is not NFC-normalized UTF-8 text.`, file);
    return undefined;
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    context.report(invalidCode, `${label} ${file} is not valid JSON.`, file);
    return undefined;
  }
}

/** Load and check one register; `current` also resolves its sources and requires the fidelity confirmation. */
function loadRegister(context: HistoryContext, label: string, reference: ArtifactReference, current: boolean): HistoricalFindingRegister | undefined {
  const { report } = context;
  const data = loadJson(context, label, reference, 'HISTORICAL_REGISTER_INVALID');
  if (data === undefined) return undefined;
  const file = reference.path;
  const invalid = (message: string): void => report('HISTORICAL_REGISTER_INVALID', `${label} ${message}`, file);
  const version = typeof data === 'object' && data !== null ? (data as { registerVersion?: unknown }).registerVersion : undefined;
  if (!SUPPORTED_HISTORICAL_REGISTER_VERSIONS.includes(version as number)) {
    invalid(`has registerVersion ${JSON.stringify(version)}, which is not supported (supported: ${SUPPORTED_HISTORICAL_REGISTER_VERSIONS.join(', ')}). It was not interpreted further.`);
    return undefined;
  }
  const problems = context.registerSchemaProblems(data);
  if (problems.length > 0) {
    for (const problem of problems) invalid(`${problem}. Satisfy #/$defs/historicalFindingRegister in curriculum/schema/localization.schema.json.`);
    return undefined;
  }
  const register = data as HistoricalFindingRegister;
  let valid = true;
  const fail = (message: string): void => { valid = false; invalid(message); };
  if (register.module.locale !== context.locale || register.module.id !== context.moduleId) {
    fail(`covers module ${register.module.locale}/${register.module.id}, not ${context.locale}/${context.moduleId}.`);
  }
  const scales = new Set<string>();
  for (const { id } of register.scales) {
    if (scales.has(id)) fail(`declares the classification scale "${id}" more than once.`);
    scales.add(id);
  }
  const sources = new Map<string, HistoricalSource>();
  for (const source of register.sources) {
    if (sources.has(source.sourceId)) fail(`declares the source "${source.sourceId}" more than once.`);
    sources.set(source.sourceId, source);
  }
  // Every ID and alias names exactly one historical finding.
  for (const message of identifierProblems(register.findings)) fail(message);
  for (const finding of register.findings) {
    if (!scales.has(finding.historicalClassification.scale)) fail(`classifies ${finding.id} on the undeclared scale "${finding.historicalClassification.scale}".`);
    if (!sources.has(finding.sourceId)) fail(`attributes ${finding.id} to the undeclared source "${finding.sourceId}".`);
  }
  if (current) {
    for (const source of register.sources) {
      if (source.availability === 'private') continue;
      const where = `${label} source "${source.sourceId}"`;
      const resolved = resolvePublicationArtifact(source.artifact, context.locale, { moduleId: context.moduleId, extensions: [SOURCE_EXTENSIONS[source.format]] }, context.artifacts);
      if (resolved.status === 'path-not-allowed') {
        valid = false;
        report('PUBLICATION_ARTIFACT_INVALID', `${where} "${source.artifact.path}" ${resolved.problem}. A ${source.format} historical source must be a regular ${SOURCE_EXTENSIONS[source.format]} file under ${moduleDirectory(context)}.`, file);
      } else if (resolved.status === 'missing') {
        valid = false;
        report('PUBLICATION_ARTIFACT_INVALID', `${where} ${source.artifact.path} does not exist as a regular file (symbolic links are never read). A repository source that cannot be read fails closed; it never becomes a private source.`, file);
      } else if (resolved.status === 'hash-mismatch') {
        valid = false;
        report('PUBLICATION_ARTIFACT_HASH_MISMATCH', `${where} ${source.artifact.path} is bound to ${source.artifact.hash}, but its bytes hash to ${resolved.actualHash}. A historical source cannot change after it is transcribed.`, file);
      } else {
        const text = strictUtf8(resolved.bytes, false);
        let readable = text !== undefined;
        if (readable && source.format === 'json') {
          try {
            JSON.parse(text!);
          } catch (error) {
            if (!(error instanceof SyntaxError)) throw error;
            readable = false;
          }
        }
        if (!readable) fail(`source "${source.sourceId}" ${source.artifact.path} is not readable as ${source.format === 'json' ? 'UTF-8 JSON' : 'UTF-8 Markdown'}.`);
      }
    }
    const confirmation = register.transcription.fidelityConfirmation;
    if (confirmation.status === 'pending') {
      report('PUBLICATION_GATE_FAILED', `${label} ${file} has no human fidelity confirmation. The register does not prove that it transcribes its sources faithfully; a person must confirm it before publication.`);
    } else {
      context.dates.push([`${label} fidelityConfirmation confirmedAt`, confirmation.confirmedAt]);
    }
  }
  return valid ? register : undefined;
}

/** Duplicate IDs and ambiguous aliases among historical finding entries, as messages. */
function identifierProblems(findings: readonly HistoricalFinding[]): string[] {
  const problems: string[] = [];
  const owner = new Map<string, string>();
  for (const finding of findings) {
    if (owner.has(finding.id)) problems.push(`lists finding ID ${finding.id} more than once, or also as an alias of ${owner.get(finding.id)}. Historical identifiers are unique.`);
    owner.set(finding.id, finding.id);
  }
  for (const finding of findings) {
    for (const alias of finding.aliases) {
      const holder = owner.get(alias);
      if (alias === finding.id) problems.push(`lists ${alias} as an alias of itself.`);
      else if (holder !== undefined && holder !== finding.id) problems.push(`makes ${alias} an alias of ${finding.id}, but ${alias} already names ${holder}. An ambiguous alias cannot identify one historical finding.`);
      owner.set(alias, finding.id);
    }
  }
  return problems;
}

/**
 * Load superseded or required earlier evidence: version 2, valid against the schema, for the same
 * module. Nothing is migrated from another version. Undefined, with a diagnostic, otherwise.
 */
function loadPriorEvidence(context: HistoryContext, label: string, reference: ArtifactReference): PublicationEvidenceV2 | undefined {
  const priorInvalid = (message: string): void => context.report('PRIOR_EVIDENCE_INVALID', message, reference.path);
  const data = loadJson(context, label, reference, 'PRIOR_EVIDENCE_INVALID');
  if (data === undefined) return undefined;
  const version = typeof data === 'object' && data !== null ? (data as { evidenceVersion?: unknown }).evidenceVersion : undefined;
  if (version !== 2) {
    priorInvalid(`${label} ${reference.path} has evidenceVersion ${JSON.stringify(version)}. Only evidence version 2 can be superseded with historical traceability; nothing is migrated from another version.`);
    return undefined;
  }
  const problems = context.evidenceSchemaProblems(data);
  if (problems.length > 0) {
    for (const problem of problems) priorInvalid(`${label} ${reference.path}: ${problem}. Satisfy #/$defs/publicationEvidenceV2.`);
    return undefined;
  }
  const earlier = data as PublicationEvidenceV2;
  if (earlier.locale !== context.locale || earlier.id !== context.moduleId) {
    priorInvalid(`${label} ${reference.path} covers ${earlier.locale}/${earlier.id}, not ${context.locale}/${context.moduleId}.`);
    return undefined;
  }
  return earlier;
}

/** A later register keeps every entry, source and scale of an earlier one unchanged; messages for each violation. */
function registerGrowthProblems(earlier: HistoricalFindingRegister, later: HistoricalFindingRegister, where: string): string[] {
  const problems: string[] = [];
  const pairs: [string, { key: string; value: unknown }[], { key: string; value: unknown }[]][] = [
    ['finding', earlier.findings.map((value) => ({ key: value.id, value })), later.findings.map((value) => ({ key: value.id, value }))],
    ['source', earlier.sources.map((value) => ({ key: value.sourceId, value })), later.sources.map((value) => ({ key: value.sourceId, value }))],
    ['scale', earlier.scales.map((value) => ({ key: value.id, value })), later.scales.map((value) => ({ key: value.id, value }))],
  ];
  for (const [kind, before, after] of pairs) {
    const next = new Map(after.map(({ key, value }) => [key, value]));
    for (const { key, value } of before) {
      if (!next.has(key)) problems.push(`the historical finding register drops ${kind} ${key} of ${where}. A register only grows.`);
      else if (!same(next.get(key), value)) problems.push(`the historical finding register changes ${kind} ${key} of ${where}. Historical entries are immutable.`);
    }
  }
  return problems;
}

/**
 * Each historical entry is present in `findings` under its original ID, keeps its aliases, a
 * prior-assessment origin and its label verbatim and, when `sources` is given, names the hash of the
 * source it is attributed to.
 */
function entryContinuityProblems(entries: readonly HistoricalFinding[], findings: readonly FindingV2[], sources: ReadonlyMap<string, HistoricalSource> | undefined, basis: string): string[] {
  const problems: string[] = [];
  const byId = new Map(findings.map((finding) => [finding.id, finding]));
  for (const entry of entries) {
    const label = `"${entry.historicalClassification.label}" on ${entry.historicalClassification.scale}`;
    const finding = byId.get(entry.id);
    if (finding === undefined) {
      const holder = findings.find(({ aliases }) => aliases.includes(entry.id));
      problems.push(`historical finding ${entry.id} (${label}${basis}) is missing from the findings list${holder === undefined ? '' : `; it appears only as an alias of ${holder.id}`}. A historical finding keeps its original ID and stays listed whatever its disposition.`);
      continue;
    }
    for (const alias of entry.aliases) {
      if (!finding.aliases.includes(alias)) problems.push(`finding ${entry.id} drops its historical alias ${alias}. Historical aliases stay stable.`);
    }
    if (finding.origin.type !== 'prior-assessment') {
      problems.push(`historical finding ${entry.id} is recorded with origin "this-assessment". A historical finding is never relabeled as a new finding.`);
      continue;
    }
    const recorded = finding.origin.historicalClassification;
    if (recorded.scale !== entry.historicalClassification.scale || recorded.label !== entry.historicalClassification.label) {
      problems.push(`finding ${entry.id} records the historical classification "${recorded.label}" on ${recorded.scale}, but the register records ${label}. A historical label is kept verbatim and never rewritten.`);
    }
    const source = sources?.get(entry.sourceId);
    if (source !== undefined && finding.origin.reference.hash !== sourceHash(source)) {
      problems.push(`finding ${entry.id} names a prior assessment hashed ${finding.origin.reference.hash}, but the register attributes it to source "${entry.sourceId}" (${sourceHash(source)}).`);
    }
  }
  return problems;
}

// ---- Historical baseline --------------------------------------------------------------------

export interface HistoricalBaselineInput extends SchemaChecks, HistoricalBaselineFile {
  /** The locale and module the baseline path names. */
  locale: string;
  id: string;
  artifacts: ReadonlyMap<string, Uint8Array>;
}

export interface HistoricalBaselineResult {
  /** The baseline, when every check passed; undefined otherwise (with issues). */
  baseline: HistoricalBaseline | undefined;
  /** The register the baseline binds, when it has historical findings and the baseline is valid. */
  register: HistoricalFindingRegister | undefined;
  issues: PublicationHistoryIssue[];
  dates: [string, string][];
}

/**
 * Check one historical baseline on its own, independently of any evidence: version, schema, module
 * binding, the register binding and its exact required findings, the required prior evidence, and
 * every archived revision along a bounded, cycle-checked chain, each of which the later baseline may
 * extend but never weaken. Consistency only: a valid baseline is not proof that a person decided it.
 */
export function checkHistoricalBaseline(input: HistoricalBaselineInput): HistoricalBaselineResult {
  const issues: PublicationHistoryIssue[] = [];
  const dates: [string, string][] = [];
  const report: Report = (code, message, file = input.file) => { issues.push({ code, file, message: `${file}: ${message}` }); };
  const context: HistoryContext = {
    locale: input.locale, moduleId: input.id, artifacts: input.artifacts, report, dates,
    evidenceSchemaProblems: input.evidenceSchemaProblems, registerSchemaProblems: input.registerSchemaProblems,
    baselineSchemaProblems: input.baselineSchemaProblems,
  };
  let valid = true;
  const invalid = (message: string, file = input.file): void => { valid = false; report('HISTORICAL_BASELINE_INVALID', message, file); };

  /** Version, schema and module of a decoded baseline. */
  const interpret = (label: string, file: string, data: unknown): HistoricalBaseline | undefined => {
    if (data === undefined) return undefined;
    const version = typeof data === 'object' && data !== null ? (data as { baselineVersion?: unknown }).baselineVersion : undefined;
    if (!SUPPORTED_HISTORICAL_BASELINE_VERSIONS.includes(version as number)) {
      invalid(`${label} ${file} has baselineVersion ${JSON.stringify(version)}, which is not supported (supported: ${SUPPORTED_HISTORICAL_BASELINE_VERSIONS.join(', ')}). It was not interpreted further.`, file);
      return undefined;
    }
    const problems = input.baselineSchemaProblems(data);
    if (problems.length > 0) {
      for (const problem of problems) invalid(`${label} ${file}: ${problem}. Satisfy #/$defs/historicalBaseline in curriculum/schema/localization.schema.json.`, file);
      return undefined;
    }
    const baseline = data as HistoricalBaseline;
    if (baseline.module.locale !== input.locale || baseline.module.id !== input.id) {
      invalid(`${label} ${file} covers module ${baseline.module.locale}/${baseline.module.id}, not ${input.locale}/${input.id}. A baseline is bound to the module its path names.`, file);
      return undefined;
    }
    if (baseline.applicability.status === 'historical-findings') {
      const duplicates = identifierProblems(baseline.applicability.requiredFindings);
      for (const problem of duplicates) invalid(`${label} ${file} requiredFindings ${problem}`, file);
      if (duplicates.length > 0) return undefined;
    }
    return baseline;
  };

  const current = interpret('the historical baseline', input.file, parseJsonText(context, 'the historical baseline', input.file, input.text, 'HISTORICAL_BASELINE_INVALID'));
  if (current === undefined) return { baseline: undefined, register: undefined, issues, dates: [] };
  if (issues.length > 0) valid = false;
  dates.push(['historical baseline decision decidedAt', current.decision.decidedAt]);

  // The register binding: the bound register lists exactly the required findings, verbatim.
  let register: HistoricalFindingRegister | undefined;
  if (current.applicability.status === 'historical-findings') {
    const { register: reference, requiredFindings } = current.applicability;
    register = loadRegister(context, 'the register of the historical baseline', reference, false);
    if (register === undefined) {
      invalid(`the historical finding register ${reference.path} that the baseline binds cannot be read or is invalid, so its required historical findings cannot be established.`);
    } else {
      const bound = new Map(register.findings.map((entry) => [entry.id, entry]));
      const required = new Map(requiredFindings.map((entry) => [entry.id, entry]));
      for (const entry of requiredFindings) {
        const recorded = bound.get(entry.id);
        if (recorded === undefined) invalid(`requires historical finding ${entry.id}, which the register ${reference.path} it binds does not list. The baseline and its register must agree exactly.`);
        else if (!same(recorded, entry)) invalid(`records historical finding ${entry.id} differently from the register ${reference.path} it binds (ID, aliases, source and classification label must be identical).`);
      }
      for (const entry of register.findings) {
        if (!required.has(entry.id)) invalid(`does not require historical finding ${entry.id}, which the register ${reference.path} it binds lists. The baseline and its register must agree exactly.`);
      }
    }
  }

  // The required prior evidence resolves and is evidence of this module.
  const priorCache = new Map<string, PublicationEvidenceV2 | undefined>();
  const prior = (label: string, reference: ArtifactReference): PublicationEvidenceV2 | undefined => {
    const key = `${reference.path}\n${reference.hash}`;
    if (!priorCache.has(key)) priorCache.set(key, loadPriorEvidence(context, label, reference));
    return priorCache.get(key);
  };
  if (current.evidenceContinuity.status === 'supersedes' && prior('the evidence required by the historical baseline', current.evidenceContinuity.evidence) === undefined) {
    valid = false;
  }

  // Archived revisions: each later baseline extends, and never weakens, the one it revises.
  const visitedPaths = new Set<string>([input.file]);
  const visitedHashes = new Set<string>();
  let later: { baseline: HistoricalBaseline; file: string } = { baseline: current, file: input.file };
  for (let depth = 1; ; depth += 1) {
    const { revision } = later.baseline;
    if (revision.type === 'initial') break;
    const reference = revision.previous;
    if (depth > MAX_BASELINE_REVISION_DEPTH) {
      invalid(`the baseline revision chain is longer than ${MAX_BASELINE_REVISION_DEPTH} baselines at ${later.file}. A longer chain is never truncated; it fails closed.`);
      break;
    }
    if (visitedPaths.has(reference.path) || visitedHashes.has(reference.hash)) {
      invalid(`the baseline revision chain returns to ${reference.path} from ${later.file}. A cyclic baseline revision fails closed.`);
      break;
    }
    visitedPaths.add(reference.path);
    visitedHashes.add(reference.hash);
    const label = `the baseline revised by ${later.file}`;
    const data = loadJson(context, label, reference, 'HISTORICAL_BASELINE_INVALID');
    const earlier = data === undefined ? undefined : interpret(label, reference.path, data);
    if (earlier === undefined) {
      valid = false;
      break;
    }
    const weakens = (message: string): void => invalid(`${later.file === input.file ? 'the historical baseline' : `the archived baseline ${later.file}`} ${message} A revised baseline may extend, but never weaken, the baseline it revises.`);
    const was = earlier.applicability;
    const is = later.baseline.applicability;
    if (later.baseline.decision.decidedAt < earlier.decision.decidedAt) {
      weakens(`is decided on ${later.baseline.decision.decidedAt}, before the baseline it revises (${reference.path}, ${earlier.decision.decidedAt}).`);
    }
    if (was.status === 'historical-findings' && is.status !== 'historical-findings') {
      weakens(`declares "${is.status}", but the baseline it revises (${reference.path}) records historical findings.`);
    } else if (was.status === 'no-historical-findings' && is.status === 'unknown') {
      weakens(`returns to "unknown", but the baseline it revises (${reference.path}) established that no historical findings exist.`);
    }
    if (was.status === 'historical-findings' && is.status === 'historical-findings') {
      const next = new Map(is.requiredFindings.map((entry) => [entry.id, entry]));
      for (const entry of was.requiredFindings) {
        const kept = next.get(entry.id);
        if (kept === undefined) weakens(`drops historical finding ${entry.id}, which the baseline it revises (${reference.path}) requires.`);
        else if (!same(kept, entry)) weakens(`changes historical finding ${entry.id} of the baseline it revises (${reference.path}); its ID, aliases, source and label stay verbatim.`);
      }
    }
    const before = earlier.evidenceContinuity;
    const after = later.baseline.evidenceContinuity;
    if (before.status === 'supersedes') {
      if (after.status === 'first-evidence') {
        weakens(`records "first-evidence", but the baseline it revises (${reference.path}) requires earlier evidence ${before.evidence.path}. Evidence continuity is never reset.`);
      } else if (!same(after.evidence, before.evidence)) {
        const successor = prior(`the evidence required by ${later.file}`, after.evidence);
        if (successor !== undefined && !same(successor.history?.supersedes, before.evidence)) {
          weakens(`requires ${after.evidence.path}, which does not supersede ${before.evidence.path} that the baseline it revises (${reference.path}) requires. The required evidence only advances to evidence that supersedes it.`);
        } else if (successor === undefined) {
          valid = false;
        }
      }
    }
    later = { baseline: earlier, file: reference.path };
  }
  return { baseline: valid ? current : undefined, register: valid ? register : undefined, issues, dates };
}

// ---- Evidence history -------------------------------------------------------------------------

export function checkPublicationHistory(input: PublicationHistoryInput): PublicationHistoryResult {
  const { evidence: e, evidencePath: at, artifacts } = input;
  const issues: PublicationHistoryIssue[] = [];
  const dates: [string, string][] = [];
  const report: Report = (code, message, file = at) => {
    issues.push({ code, file, message: `${file}: ${message}` });
  };
  const discontinuity = (message: string): void => report('HISTORICAL_FINDING_DISCONTINUITY', message);
  const context: HistoryContext = {
    locale: e.locale, moduleId: e.id, artifacts, report, dates,
    evidenceSchemaProblems: input.evidenceSchemaProblems, registerSchemaProblems: input.registerSchemaProblems,
    baselineSchemaProblems: input.baselineSchemaProblems,
  };

  /**
   * Findings of `later` against the register: every historical finding keeps its original ID, its
   * aliases, a prior-assessment origin and its label verbatim, and no other finding uses its identifiers.
   */
  const checkRegisterContinuity = (register: HistoricalFindingRegister, findings: readonly FindingV2[]): void => {
    const historical = new Map<string, string>();
    for (const entry of register.findings) for (const id of [entry.id, ...entry.aliases]) historical.set(id, entry.id);
    const sources = new Map(register.sources.map((source) => [source.sourceId, source]));
    for (const problem of entryContinuityProblems(register.findings, findings, sources, '')) discontinuity(problem);
    for (const finding of findings) {
      for (const id of [finding.id, ...finding.aliases]) {
        const owner = historical.get(id);
        if (owner !== undefined && owner !== finding.id) {
          discontinuity(`finding ${finding.id} uses ${id}, which identifies historical finding ${owner}. Historical identifiers are never reassigned to another finding.`);
        }
      }
      if (finding.origin.type === 'prior-assessment' && historical.get(finding.id) !== finding.id) {
        discontinuity(`finding ${finding.id} claims a historical classification from a prior assessment but is not in the historical finding register.`);
      }
    }
  };

  /** Findings of `later` against the evidence it supersedes. */
  const checkSupersession = (later: PublicationEvidenceV2, earlier: PublicationEvidenceV2, where: string): void => {
    const byId = new Map(later.findings.map((finding) => [finding.id, finding]));
    const earlierOwner = new Map<string, string>();
    for (const finding of earlier.findings) for (const id of [finding.id, ...finding.aliases]) earlierOwner.set(id, finding.id);
    for (const before of earlier.findings) {
      const after = byId.get(before.id);
      const name = `finding ${before.id} of the superseded evidence ${where}`;
      if (after === undefined) {
        discontinuity(`${name} (${before.class}, ${before.impact}, ${before.disposition.disposition}) is missing. A finding never disappears because evidence is superseded or its disposition changed.`);
        continue;
      }
      for (const alias of before.aliases) {
        if (!after.aliases.includes(alias)) discontinuity(`finding ${before.id} drops the alias ${alias} that ${where} records.`);
      }
      if (before.origin.type === 'prior-assessment' && (after.origin.type !== 'prior-assessment'
        || !same(after.origin.reference, before.origin.reference) || !same(after.origin.historicalClassification, before.origin.historicalClassification))) {
        discontinuity(`finding ${before.id} no longer records the prior-assessment reference and historical classification that ${where} records. Historical origins are never rewritten.`);
      }
      // Impact: a safety impact is never downgraded; any other change needs a new human normalization.
      if (isSafetyImpact(before.impact) && !isSafetyImpact(after.impact)) {
        discontinuity(`finding ${before.id} has the safety impact "${before.impact}" in ${where} and "${after.impact}" now. A blocking safety impact is never downgraded.`);
      } else if (after.impact !== before.impact) {
        const renormalized = after.origin.type === 'prior-assessment'
          && !(before.origin.type === 'prior-assessment' && same(after.origin.normalization.decision, before.origin.normalization.decision));
        if (!renormalized) {
          discontinuity(`finding ${before.id} changes impact from "${before.impact}" in ${where} to "${after.impact}" without a new human normalization decision. An impact never changes silently.`);
        }
      }
      // Class history: the earlier history is a prefix, and any later reclassification starts from the earlier class.
      const prefix = after.classHistory.slice(0, before.classHistory.length);
      if (after.classHistory.length < before.classHistory.length || !same(prefix, before.classHistory)) {
        discontinuity(`finding ${before.id} records ${after.classHistory.length} class change(s), which do not begin with the ${before.classHistory.length} recorded in ${where}. Class history is never truncated or rewritten.`);
      } else {
        const added = after.classHistory.slice(before.classHistory.length);
        if (after.class !== before.class && added.length === 0) {
          discontinuity(`finding ${before.id} moves from class "${before.class}" in ${where} to "${after.class}" without a recorded reclassification. A class change needs a class history entry recorded by a person.`);
        } else if (added.length > 0 && added[0]!.fromClass !== before.class) {
          discontinuity(`finding ${before.id} records a reclassification from "${added[0]!.fromClass}", but its class in ${where} is "${before.class}".`);
        }
      }
      // A resolution reference is never rewritten while the disposition stays the same.
      if ('resolution' in before.disposition && after.disposition.disposition === before.disposition.disposition
        && 'resolution' in after.disposition && !same(after.disposition.resolution, before.disposition.resolution)) {
        discontinuity(`finding ${before.id} is still ${before.disposition.disposition} but names another resolution than ${where}. A resolution reference is never rewritten.`);
      }
    }
    for (const finding of later.findings) {
      for (const id of [finding.id, ...finding.aliases]) {
        const owner = earlierOwner.get(id);
        if (owner !== undefined && owner !== finding.id) {
          discontinuity(`finding ${finding.id} uses ${id}, which identifies finding ${owner} in ${where}. A finding is never relabeled to escape its history.`);
        }
      }
    }
  };

  // 0. The historical baseline: the module's obligations, established independently of this evidence.
  const baselinePath = historicalBaselinePath(input.module.locale, input.module.id);
  let baseline: HistoricalBaseline | undefined;
  let baselineRegister: HistoricalFindingRegister | undefined;
  if (input.baseline === undefined) {
    report('HISTORICAL_BASELINE_MISSING', `no historical baseline exists at ${baselinePath}, so whether this module translation has historical findings or earlier evidence is unknown. Gate revision 2 publication fails closed: historical obligations are established by the producer-controlled baseline, never by the evidence itself, and a missing baseline never means "no history".`);
  } else {
    const checked = checkHistoricalBaseline({
      ...input.baseline, locale: input.module.locale, id: input.module.id, artifacts,
      evidenceSchemaProblems: input.evidenceSchemaProblems, registerSchemaProblems: input.registerSchemaProblems,
      baselineSchemaProblems: input.baselineSchemaProblems,
    });
    issues.push(...checked.issues);
    dates.push(...checked.dates);
    baseline = checked.baseline;
    baselineRegister = checked.register;
  }

  // 1. The current register, and continuity of the current findings with it.
  const registerReference = e.history?.register;
  const currentRegister = registerReference === undefined ? undefined : loadRegister(context, 'history.register', registerReference, true);
  if (currentRegister !== undefined) {
    checkRegisterContinuity(currentRegister, e.findings);
  } else if (registerReference === undefined) {
    const historical = e.findings.filter(({ origin }) => origin.type === 'prior-assessment').map(({ id }) => id);
    if (historical.length > 0) {
      discontinuity(`findings ${historical.join(', ')} claim historical classifications from prior assessments, but history.register names no historical finding register. Historical findings are validated only against a hash-bound register.`);
    }
  }

  // 2. The obligations of the baseline: applicability, the required register and findings, and prior evidence.
  if (baseline !== undefined) {
    const where = input.baseline!.file;
    const { applicability, evidenceContinuity } = baseline;
    if (applicability.status === 'unknown') {
      report('HISTORICAL_APPLICABILITY_UNKNOWN', `the historical baseline ${where} records historical applicability "unknown". Gate revision 2 publication is blocked until a person establishes whether historical findings exist; the evidence cannot settle it.`);
    } else if (applicability.status === 'no-historical-findings') {
      if (registerReference !== undefined) {
        discontinuity(`names the historical finding register ${registerReference.path}, but the historical baseline ${where} establishes that no historical findings exist. Revise the baseline before evidence records historical findings.`);
      }
    } else {
      const ids = applicability.requiredFindings.map(({ id }) => id).join(', ');
      if (registerReference === undefined) {
        discontinuity(`names no historical finding register, but the historical baseline ${where} requires the register ${applicability.register.path} with historical findings ${ids}. Historical findings are never omitted by leaving the register out.`);
      } else if (!same(registerReference, applicability.register) && currentRegister !== undefined && baselineRegister !== undefined) {
        for (const problem of registerGrowthProblems(baselineRegister, currentRegister, `the register of the historical baseline ${where}`)) discontinuity(problem);
      }
      // Unless the evidence names exactly the baseline's register and it was read, check the required findings directly.
      if (!(currentRegister !== undefined && registerReference !== undefined && same(registerReference, applicability.register))) {
        for (const problem of entryContinuityProblems(applicability.requiredFindings, e.findings, undefined, `, required by the historical baseline ${where}`)) discontinuity(problem);
      }
    }
    const supersedes = e.history?.supersedes;
    const priorDiscontinuity = (message: string): void => report('PRIOR_EVIDENCE_DISCONTINUITY', message);
    if (evidenceContinuity.status === 'first-evidence') {
      if (supersedes !== undefined) {
        priorDiscontinuity(`supersedes ${supersedes.path}, but the historical baseline ${where} records no earlier evidence ("first-evidence"). Revise the baseline to require that evidence before superseding it.`);
      }
    } else if (supersedes === undefined) {
      priorDiscontinuity(`does not supersede ${evidenceContinuity.evidence.path}, which the historical baseline ${where} requires. Evidence never resets historical continuity by presenting itself as the first evidence.`);
    } else if (!same(supersedes, evidenceContinuity.evidence)) {
      priorDiscontinuity(`supersedes ${supersedes.path} (${supersedes.hash}), but the historical baseline ${where} requires ${evidenceContinuity.evidence.path} (${evidenceContinuity.evidence.hash}).`);
    }
  }

  // 3. The supersession chain: iterative, bounded and cycle-checked.
  const priorInvalid = (message: string, file = at): void => report('PRIOR_EVIDENCE_INVALID', message, file);
  const visitedPaths = new Set<string>([at]);
  const visitedHashes = new Set<string>();
  let later: { evidence: PublicationEvidenceV2; register: HistoricalFindingRegister | undefined; where: string } = {
    evidence: e, register: currentRegister, where: at,
  };
  for (let depth = 1; ; depth += 1) {
    const reference = later.evidence.history?.supersedes;
    if (reference === undefined) break;
    if (depth > MAX_SUPERSESSION_DEPTH) {
      priorInvalid(`the supersession chain is longer than ${MAX_SUPERSESSION_DEPTH} evidence files at ${later.where}. A longer chain is never truncated; it fails closed.`);
      break;
    }
    if (visitedPaths.has(reference.path) || visitedHashes.has(reference.hash)) {
      priorInvalid(`the supersession chain returns to ${reference.path} from ${later.where}. A cyclic supersession fails closed.`);
      break;
    }
    visitedPaths.add(reference.path);
    visitedHashes.add(reference.hash);
    const earlier = loadPriorEvidence(context, `the evidence superseded by ${later.where}`, reference);
    if (earlier === undefined) break;
    const earlierRegisterReference = earlier.history?.register;
    let earlierRegister: HistoricalFindingRegister | undefined;
    if (earlierRegisterReference !== undefined) {
      if (later.evidence.history?.register === undefined) {
        discontinuity(`${later.where} names no historical finding register, but the evidence it supersedes (${reference.path}) does. A register is never dropped.`);
      } else if (!same(earlierRegisterReference, later.evidence.history.register)) {
        earlierRegister = loadRegister(context, `the register of ${reference.path}`, earlierRegisterReference, false);
        if (earlierRegister !== undefined && later.register !== undefined) {
          for (const problem of registerGrowthProblems(earlierRegister, later.register, `the register of ${reference.path}`)) discontinuity(problem);
        } else if (earlierRegister === undefined) priorInvalid(`the historical finding register of ${reference.path} cannot be read or is invalid, so register continuity cannot be established.`);
      } else {
        earlierRegister = later.register;
      }
    }
    checkSupersession(later.evidence, earlier, reference.path);
    later = { evidence: earlier, register: earlierRegister, where: reference.path };
  }
  return { issues, dates };
}
