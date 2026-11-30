import {
  publicationArtifactsPrefix, resolvePublicationArtifact, strictUtf8, type ArtifactScope,
} from './consumer-verification-report.js';
import { isSafetyImpact, type FindingV2, type PublicationEvidenceV2 } from './publication-gate-revision-2.js';

/**
 * Historical traceability of gate revision 2 evidence (ADR 0001, Amendment 3, section 13; curriculum
 * contract, "Historical findings and superseded evidence").
 *
 * Evidence version 2 may name, in `history`, a historical finding register and the evidence it
 * supersedes. Both are hash-bound artifacts in `curriculum/locales/<locale>/publication/artifacts/<id>/`,
 * read with the shared artifact resolver. This module checks that:
 *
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
 * confirmation, recorded in the register), that a private source says what the register claims, or
 * that a superseded evidence file was ever valid for its own content. No result of superseded evidence
 * is reused: it was bound to other content.
 */

/** Historical finding register versions this validator understands. Any other version fails closed. */
export const SUPPORTED_HISTORICAL_REGISTER_VERSIONS: readonly number[] = [1];

/** The longest supersession chain the validator follows. A longer chain fails closed, never truncated. */
export const MAX_SUPERSESSION_DEPTH = 8;

/** Accepted file types for each historical artifact. Registers and superseded evidence are JSON. */
const JSON_ONLY = ['.json'] as const;
const SOURCE_EXTENSIONS = { json: '.json', markdown: '.md' } as const;

interface HistoricalFinding { id: string; aliases: string[]; sourceId: string; historicalClassification: { scale: string; label: string } }
type HistoricalSource =
  | { sourceId: string; availability: 'repository'; format: 'json' | 'markdown'; artifact: { path: string; hash: string } }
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

export type PublicationHistoryIssueCode =
  | 'HISTORICAL_REGISTER_INVALID' | 'HISTORICAL_FINDING_DISCONTINUITY' | 'PRIOR_EVIDENCE_INVALID'
  | 'PUBLICATION_ARTIFACT_INVALID' | 'PUBLICATION_ARTIFACT_HASH_MISMATCH' | 'PUBLICATION_GATE_FAILED';
export interface PublicationHistoryIssue { code: PublicationHistoryIssueCode; file: string; message: string }

export interface PublicationHistoryInput {
  /** Repository-relative path of the current evidence file. */
  evidencePath: string;
  /** The current evidence, already valid against `#/$defs/publicationEvidenceV2`. */
  evidence: PublicationEvidenceV2;
  /** Publication artifact files on disk, by repository-relative path, as raw bytes. */
  artifacts: ReadonlyMap<string, Uint8Array>;
  /** Schema problems of `#/$defs/publicationEvidenceV2`, as messages. */
  evidenceSchemaProblems: (data: unknown) => string[];
  /** Schema problems of `#/$defs/historicalFindingRegister`, as messages. */
  registerSchemaProblems: (data: unknown) => string[];
}

export interface PublicationHistoryResult {
  issues: PublicationHistoryIssue[];
  /** Dates recorded by the current register, for the caller's calendar and `approvedAt` checks. */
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

export function checkPublicationHistory(input: PublicationHistoryInput): PublicationHistoryResult {
  const { evidence: e, evidencePath: at, artifacts } = input;
  const issues: PublicationHistoryIssue[] = [];
  const dates: [string, string][] = [];
  const report = (code: PublicationHistoryIssueCode, message: string, file = at): void => {
    issues.push({ code, file, message: `${file}: ${message}` });
  };
  const discontinuity = (message: string): void => report('HISTORICAL_FINDING_DISCONTINUITY', message);
  const scope: ArtifactScope = { moduleId: e.id };
  const moduleDirectory = `${publicationArtifactsPrefix(e.locale)}${e.id}/`;

  /**
   * Resolve a hash-bound JSON artifact (register or superseded evidence) and decode it as strict,
   * NFC UTF-8 JSON. Undefined, with a diagnostic, when anything fails.
   */
  const loadJson = (label: string, reference: { path: string; hash: string }, invalidCode: PublicationHistoryIssueCode): unknown => {
    const resolved = resolvePublicationArtifact(reference, e.locale, { ...scope, extensions: JSON_ONLY }, artifacts);
    switch (resolved.status) {
      case 'path-not-allowed':
        report('PUBLICATION_ARTIFACT_INVALID', `${label} "${reference.path}" ${resolved.problem}. Historical artifacts must be regular .json files under ${moduleDirectory}.`);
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
    const text = strictUtf8(resolved.bytes, false);
    if (text === undefined || text !== text.normalize('NFC')) {
      report(invalidCode, `${label} ${reference.path} is not NFC-normalized UTF-8 text.`, reference.path);
      return undefined;
    }
    try {
      return JSON.parse(text);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      report(invalidCode, `${label} ${reference.path} is not valid JSON.`, reference.path);
      return undefined;
    }
  };

  /** Load and check one register; `current` also resolves its sources and requires the fidelity confirmation. */
  const loadRegister = (label: string, reference: { path: string; hash: string }, current: boolean): HistoricalFindingRegister | undefined => {
    const data = loadJson(label, reference, 'HISTORICAL_REGISTER_INVALID');
    if (data === undefined) return undefined;
    const file = reference.path;
    const invalid = (message: string): void => report('HISTORICAL_REGISTER_INVALID', `${label} ${message}`, file);
    const version = typeof data === 'object' && data !== null ? (data as { registerVersion?: unknown }).registerVersion : undefined;
    if (!SUPPORTED_HISTORICAL_REGISTER_VERSIONS.includes(version as number)) {
      invalid(`has registerVersion ${JSON.stringify(version)}, which is not supported (supported: ${SUPPORTED_HISTORICAL_REGISTER_VERSIONS.join(', ')}). It was not interpreted further.`);
      return undefined;
    }
    const problems = input.registerSchemaProblems(data);
    if (problems.length > 0) {
      for (const problem of problems) invalid(`${problem}. Satisfy #/$defs/historicalFindingRegister in curriculum/schema/localization.schema.json.`);
      return undefined;
    }
    const register = data as HistoricalFindingRegister;
    let valid = true;
    const fail = (message: string): void => { valid = false; invalid(message); };
    if (register.module.locale !== e.locale || register.module.id !== e.id) {
      fail(`covers module ${register.module.locale}/${register.module.id}, not ${e.locale}/${e.id}.`);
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
    const owner = new Map<string, string>();
    for (const finding of register.findings) {
      if (owner.has(finding.id)) fail(`lists finding ID ${finding.id} more than once, or also as an alias of ${owner.get(finding.id)}. Historical identifiers are unique.`);
      owner.set(finding.id, finding.id);
    }
    for (const finding of register.findings) {
      for (const alias of finding.aliases) {
        const holder = owner.get(alias);
        if (alias === finding.id) fail(`lists ${alias} as an alias of itself.`);
        else if (holder !== undefined && holder !== finding.id) fail(`makes ${alias} an alias of ${finding.id}, but ${alias} already names ${holder}. An ambiguous alias cannot identify one historical finding.`);
        owner.set(alias, finding.id);
      }
      if (!scales.has(finding.historicalClassification.scale)) fail(`classifies ${finding.id} on the undeclared scale "${finding.historicalClassification.scale}".`);
      if (!sources.has(finding.sourceId)) fail(`attributes ${finding.id} to the undeclared source "${finding.sourceId}".`);
    }
    if (current) {
      for (const source of register.sources) {
        if (source.availability === 'private') continue;
        const where = `${label} source "${source.sourceId}"`;
        const resolved = resolvePublicationArtifact(source.artifact, e.locale, { ...scope, extensions: [SOURCE_EXTENSIONS[source.format]] }, artifacts);
        if (resolved.status === 'path-not-allowed') {
          valid = false;
          report('PUBLICATION_ARTIFACT_INVALID', `${where} "${source.artifact.path}" ${resolved.problem}. A ${source.format} historical source must be a regular ${SOURCE_EXTENSIONS[source.format]} file under ${moduleDirectory}.`, file);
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
        dates.push([`${label} fidelityConfirmation confirmedAt`, confirmation.confirmedAt]);
      }
    }
    return valid ? register : undefined;
  };

  /**
   * Findings of `later` against the register: every historical finding keeps its original ID, its
   * aliases, a prior-assessment origin and its label verbatim, and no other finding uses its identifiers.
   */
  const checkRegisterContinuity = (register: HistoricalFindingRegister, findings: readonly FindingV2[]): void => {
    const byId = new Map(findings.map((finding) => [finding.id, finding]));
    const historical = new Map<string, string>();
    for (const entry of register.findings) for (const id of [entry.id, ...entry.aliases]) historical.set(id, entry.id);
    const sources = new Map(register.sources.map((source) => [source.sourceId, source]));
    for (const entry of register.findings) {
      const label = `"${entry.historicalClassification.label}" on ${entry.historicalClassification.scale}`;
      const finding = byId.get(entry.id);
      if (finding === undefined) {
        const holder = findings.find(({ aliases }) => aliases.includes(entry.id));
        discontinuity(`historical finding ${entry.id} (${label}) is missing from the findings list${holder === undefined ? '' : `; it appears only as an alias of ${holder.id}`}. A historical finding keeps its original ID and stays listed whatever its disposition.`);
        continue;
      }
      for (const alias of entry.aliases) {
        if (!finding.aliases.includes(alias)) discontinuity(`finding ${entry.id} drops its historical alias ${alias}. Historical aliases stay stable.`);
      }
      if (finding.origin.type !== 'prior-assessment') {
        discontinuity(`historical finding ${entry.id} is recorded with origin "this-assessment". A historical finding is never relabeled as a new finding.`);
        continue;
      }
      const recorded = finding.origin.historicalClassification;
      if (recorded.scale !== entry.historicalClassification.scale || recorded.label !== entry.historicalClassification.label) {
        discontinuity(`finding ${entry.id} records the historical classification "${recorded.label}" on ${recorded.scale}, but the register records ${label}. A historical label is kept verbatim and never rewritten.`);
      }
      const source = sources.get(entry.sourceId);
      if (source !== undefined && finding.origin.reference.hash !== sourceHash(source)) {
        discontinuity(`finding ${entry.id} names a prior assessment hashed ${finding.origin.reference.hash}, but the register attributes it to source "${entry.sourceId}" (${sourceHash(source)}).`);
      }
    }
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

  /** A later register keeps every entry, source and scale of an earlier one unchanged. */
  const checkRegisterGrowth = (earlier: HistoricalFindingRegister, later: HistoricalFindingRegister, where: string): void => {
    const pairs: [string, { key: string; value: unknown }[], { key: string; value: unknown }[]][] = [
      ['finding', earlier.findings.map((value) => ({ key: value.id, value })), later.findings.map((value) => ({ key: value.id, value }))],
      ['source', earlier.sources.map((value) => ({ key: value.sourceId, value })), later.sources.map((value) => ({ key: value.sourceId, value }))],
      ['scale', earlier.scales.map((value) => ({ key: value.id, value })), later.scales.map((value) => ({ key: value.id, value }))],
    ];
    for (const [kind, before, after] of pairs) {
      const next = new Map(after.map(({ key, value }) => [key, value]));
      for (const { key, value } of before) {
        if (!next.has(key)) discontinuity(`the historical finding register drops ${kind} ${key} of the register of ${where}. A register only grows.`);
        else if (!same(next.get(key), value)) discontinuity(`the historical finding register changes ${kind} ${key} of the register of ${where}. Historical entries are immutable.`);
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

  // 1. The current register, and continuity of the current findings with it.
  const registerReference = e.history?.register;
  const currentRegister = registerReference === undefined ? undefined : loadRegister('history.register', registerReference, true);
  if (currentRegister !== undefined) {
    checkRegisterContinuity(currentRegister, e.findings);
  } else if (registerReference === undefined) {
    const historical = e.findings.filter(({ origin }) => origin.type === 'prior-assessment').map(({ id }) => id);
    if (historical.length > 0) {
      discontinuity(`findings ${historical.join(', ')} claim historical classifications from prior assessments, but history.register names no historical finding register. Historical findings are validated only against a hash-bound register.`);
    }
  }

  // 2. The supersession chain: iterative, bounded and cycle-checked.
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
    const label = `the evidence superseded by ${later.where}`;
    const data = loadJson(label, reference, 'PRIOR_EVIDENCE_INVALID');
    if (data === undefined) break;
    const version = typeof data === 'object' && data !== null ? (data as { evidenceVersion?: unknown }).evidenceVersion : undefined;
    if (version !== 2) {
      priorInvalid(`${label} ${reference.path} has evidenceVersion ${JSON.stringify(version)}. Only evidence version 2 can be superseded with historical traceability; nothing is migrated from another version.`, reference.path);
      break;
    }
    const problems = input.evidenceSchemaProblems(data);
    if (problems.length > 0) {
      for (const problem of problems) priorInvalid(`${label} ${reference.path}: ${problem}. Satisfy #/$defs/publicationEvidenceV2.`, reference.path);
      break;
    }
    const earlier = data as PublicationEvidenceV2;
    if (earlier.locale !== e.locale || earlier.id !== e.id) {
      priorInvalid(`${label} ${reference.path} covers ${earlier.locale}/${earlier.id}, not ${e.locale}/${e.id}.`, reference.path);
      break;
    }
    const earlierRegisterReference = earlier.history?.register;
    let earlierRegister: HistoricalFindingRegister | undefined;
    if (earlierRegisterReference !== undefined) {
      if (later.evidence.history?.register === undefined) {
        discontinuity(`${later.where} names no historical finding register, but the evidence it supersedes (${reference.path}) does. A register is never dropped.`);
      } else if (!same(earlierRegisterReference, later.evidence.history.register)) {
        earlierRegister = loadRegister(`the register of ${reference.path}`, earlierRegisterReference, false);
        if (earlierRegister !== undefined && later.register !== undefined) checkRegisterGrowth(earlierRegister, later.register, reference.path);
        else if (earlierRegister === undefined) priorInvalid(`the historical finding register of ${reference.path} cannot be read or is invalid, so register continuity cannot be established.`);
      } else {
        earlierRegister = later.register;
      }
    }
    checkSupersession(later.evidence, earlier, reference.path);
    later = { evidence: earlier, register: earlierRegister, where: reference.path };
  }
  return { issues, dates };
}
