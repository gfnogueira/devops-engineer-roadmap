import { spawnSync } from 'node:child_process';
import { lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { Ajv2020 } from 'ajv/dist/2020.js';
import type { ValidateFunction } from 'ajv/dist/2020.js';
import {
  competencySourceHash, moduleSourceHash, moduleTranslationHash, publicationEvidenceHash, trackSourceHash,
} from './localization-hash.js';
import {
  PUBLICATION_ARTIFACTS_DIRECTORY, type ProducerFileReader,
} from './consumer-verification-report.js';
import { parseMarkdown, type MarkdownDocument } from './markdown-references.js';
import { checkGateRevision2, isCalendarDate, type PublicationEvidenceV2 } from './publication-gate-revision-2.js';
import {
  HISTORICAL_BASELINES_DIRECTORY, checkHistoricalBaseline, historicalBaselinePath,
} from './publication-history.js';

/** Locale directory names under `curriculum/locales/` accepted by the localization contract. */
export const SUPPORTED_LOCALES: readonly string[] = ['pt-BR'];
export const LOCALES_DIRECTORY = 'curriculum/locales';

export const DOCUMENT_LOCALES_DIRECTORY = 'docs/locales';
const MODULE_ROOT = 'docs/modules/';

export type OverlayKind = 'competency' | 'track' | 'module';
const KIND_DIRECTORIES: Record<OverlayKind, string> = {
  competency: 'competencies', track: 'tracks', module: 'modules',
};
/** `curriculum/locales/<locale>/publication/<id>.json`: module publication evidence, not an overlay. */
export const PUBLICATION_DIRECTORY = 'publication';

/** Localization contract versions this validator understands. Version 2 is defined for module overlays only. */
export const SUPPORTED_LOCALIZATION_VERSIONS: readonly number[] = [1, 2];

export type PublicationBasis = 'human-review' | 'technical-gates';
export type EvidenceGate =
  | 'structuralValidation' | 'mechanicalParity' | 'safetyDirectiveCoverage' | 'fidelityAssessment'
  | 'securityAssessment' | 'safetySpotCheck' | 'humanTranslationReview';

/**
 * The gates each publication basis requires, per gate revision. A gate revision is a fixed
 * requirement set: changing what a basis requires means adding a revision, never editing one.
 * `forbidden` gates must be absent so that one basis cannot borrow the meaning of another.
 * The revision 1 `technical-gates` row is kept so that such records stay readable and checked; it no
 * longer makes a translation publishable (see {@link PUBLICATION_ELIGIBLE_GATE_REVISIONS}).
 */
export const GATE_REQUIREMENTS: Readonly<Record<number, Readonly<Record<PublicationBasis, {
  required: readonly EvidenceGate[]; forbidden: readonly EvidenceGate[];
}>>>> = {
  1: {
    'technical-gates': {
      required: ['structuralValidation', 'mechanicalParity', 'safetyDirectiveCoverage', 'fidelityAssessment', 'securityAssessment', 'safetySpotCheck'],
      forbidden: ['humanTranslationReview'],
    },
    'human-review': { required: ['structuralValidation', 'humanTranslationReview'], forbidden: [] },
  },
};

/**
 * Every supported gate revision, the only evidence version it accepts and the bases it is defined
 * for. Revision 1 keeps its gate table above unchanged. Revision 2 (ADR 0001, Amendment 3) applies
 * to `technical-gates` only, with evidence version 2; its rules are in publication-gate-revision-2.ts.
 * Any other revision, a basis a revision does not define and a mismatched evidence version are
 * rejected; a revision never falls back to another one.
 */
export const SUPPORTED_GATE_REVISIONS: Readonly<Record<number, { evidenceVersion: number; bases: readonly PublicationBasis[] }>> = {
  1: { evidenceVersion: 1, bases: ['technical-gates', 'human-review'] },
  2: { evidenceVersion: 2, bases: ['technical-gates'] },
};

/**
 * The gate revisions that can still make each basis publishable (ADR 0001, Amendment 5, finding F-02).
 * Structural support and publication eligibility are separate: a gate revision 1 `technical-gates`
 * record stays readable, and it and its evidence are still checked under gate revision 1, but it is
 * never eligible, because gate revision 1 has no historical baseline, safety traceability, independent
 * AI assessment, risk-based human review or consumer report. Revision 2 is mandatory for
 * `technical-gates`. A record is never reinterpreted as another revision.
 */
export const PUBLICATION_ELIGIBLE_GATE_REVISIONS: Readonly<Record<PublicationBasis, readonly number[]>> = {
  'technical-gates': [2],
  'human-review': [1],
};

export type LocalizationIssueCode =
  | 'UNEXPECTED_ENTRY'
  | 'UNSUPPORTED_LOCALE'
  | 'INVALID_JSON'
  | 'UNSUPPORTED_LOCALIZATION_VERSION'
  | 'SCHEMA_VIOLATION'
  | 'LOCALE_MISMATCH'
  | 'KIND_MISMATCH'
  | 'FILE_ID_MISMATCH'
  | 'UNKNOWN_ID'
  | 'NOT_NFC'
  | 'DUPLICATE_OVERLAY'
  | 'STALE_TRANSLATION'
  | 'OUTDATED_REVIEWED_TRANSLATION'
  | 'DRAFT_NOT_PUBLISHABLE'
  | 'INVALID_MARKDOWN_ENCODING'
  | 'MISSING_TRANSLATED_MARKDOWN'
  | 'ORPHANED_TRANSLATED_MARKDOWN'
  | 'HEADING_STRUCTURE_MISMATCH'
  | 'FENCED_CODE_MISMATCH'
  | 'EXTERNAL_URL_MISMATCH'
  | 'INVALID_INTERNAL_ANCHOR'
  | 'HEADING_MAPPING_INVALID'
  // Localization contract version 2: module publication records and their evidence.
  | 'INVALID_PUBLICATION_RECORD'
  | 'PUBLICATION_BASIS_MISMATCH'
  | 'UNSUPPORTED_GATE_REVISION'
  | 'PUBLICATION_SOURCE_STALE'
  | 'PUBLICATION_TRANSLATION_STALE'
  | 'PUBLICATION_EVIDENCE_MISSING'
  | 'PUBLICATION_EVIDENCE_INVALID'
  | 'PUBLICATION_EVIDENCE_HASH_MISMATCH'
  | 'PUBLICATION_EVIDENCE_BINDING_MISMATCH'
  | 'PUBLICATION_GATE_FAILED'
  | 'UNRESOLVED_PUBLICATION_FINDING'
  | 'PUBLICATION_RECORD_ABSENT'
  | 'ORPHANED_PUBLICATION_EVIDENCE'
  | 'PUBLICATION_ARTIFACT_INVALID'
  | 'PUBLICATION_ARTIFACT_HASH_MISMATCH'
  | 'CONSUMER_REPORT_INVALID'
  | 'CONSUMER_REPORT_BINDING_MISMATCH'
  | 'CONSUMER_REPORT_UNSUPPORTED'
  | 'HISTORICAL_REGISTER_INVALID'
  | 'HISTORICAL_FINDING_DISCONTINUITY'
  | 'PRIOR_EVIDENCE_INVALID'
  // Historical baselines (ADR 0001, Amendment 4).
  | 'HISTORICAL_BASELINE_MISSING'
  | 'HISTORICAL_BASELINE_INVALID'
  | 'HISTORICAL_APPLICABILITY_UNKNOWN'
  | 'PRIOR_EVIDENCE_DISCONTINUITY';

export interface LocalizationIssue {
  code: LocalizationIssueCode;
  severity: 'error' | 'warning';
  /** Repository-relative path, using forward slashes. */
  file: string;
  message: string;
}

/** One overlay file as found on disk, before any validation of its content. */
export interface OverlayFile {
  file: string;
  /** Locale taken from the directory name, kind from `competencies/`, `tracks/` or `modules/`. */
  directoryLocale: string;
  directoryKind: OverlayKind;
  /** File name without `.json`. */
  fileId: string;
  data: unknown;
}

export interface LocalizationOptions {
  /** Release mode: reviewed translations whose source hash is stale are errors. */
  strictTranslations?: boolean;
  /**
   * Reads a file at a producer commit, to verify the producer commit of a gate revision 2 consumer
   * verification report. {@link validateLocalization} uses the repository's Git history; without a
   * reader that binding fails closed.
   */
  readProducerFile?: ProducerFileReader;
}

export interface LocalizationSummary {
  mode: 'development' | 'strict';
  locales: {
    locale: string;
    competencies: OverlayCounts & { missing: number };
    tracks: OverlayCounts & { missing: number };
    modules: OverlayCounts & { missing: number };
  }[];
}

export interface OverlayCounts {
  total: number;
  /** Reviewed and current: the only translations a consumer may show. */
  publishable: number;
  draft: number;
  /** Source hash differs from the current English metadata (derived, never stored). */
  outdated: number;
}

/**
 * Why an overlay is or is not publishable. Only overlays that passed the schema and the
 * locale, kind, file-name, NFC, ID and duplicate checks are listed; every other overlay is
 * invalid and never publishable.
 */
export type EligibilityReason =
  /** Version 1 rule (all competency and track overlays, version 1 modules): `reviewed` and current. */
  | 'reviewed-current'
  /** Version 2 module with a valid, current publication record of that basis. */
  | 'published-human-review'
  | 'published-technical-gates'
  /** `draft` without a publication record: intentionally unpublished. */
  | 'draft'
  /** Version 2 `reviewed` module without a publication record. */
  | 'no-publication-record'
  /** The English source changed; no current publication applies. */
  | 'outdated'
  /** A publication record exists but its source or translation hash no longer matches. */
  | 'publication-stale'
  /** A publication record exists but it, its evidence or its gates are invalid. */
  | 'publication-invalid';

export interface OverlayEligibility {
  file: string;
  kind: OverlayKind;
  locale: string;
  id: string;
  localizationVersion: number;
  publishable: boolean;
  reason: EligibilityReason;
  /** Present only for a publishable version 2 module. A publication basis is never a translation review unless it is `human-review`. */
  basis?: PublicationBasis;
}

export interface LocalizationResult {
  errors: LocalizationIssue[];
  warnings: LocalizationIssue[];
  summary: LocalizationSummary;
  eligibility: OverlayEligibility[];
}

/** The canonical metadata that overlays are checked against. */
export interface LocalizationCatalog {
  competencies: {
    id: string; title: string; summary: string;
    /** Canonical module location; used by {@link validateLocalization} to read the English Markdown. */
    content?: { path: string; objectivesAnchor: string; completionCriteriaAnchor: string };
  }[];
  tracks: { id: string; title: string }[];
  /** Canonical English modules, keyed by competency ID. Absent when no module source is available. */
  modules?: CanonicalModule[];
}

export interface CanonicalModule {
  /** Competency ID. */
  id: string;
  /** Repository-relative path of the English Markdown, used only in messages. */
  path: string;
  markdown: string;
  objectivesAnchor: string;
  completionCriteriaAnchor: string;
}

/** One publication evidence file as found on disk: `curriculum/locales/<locale>/publication/<id>.json`. */
export interface PublicationEvidenceFile {
  file: string;
  locale: string;
  /** File name without `.json`: the competency ID. */
  id: string;
  /** Exact file text (strict UTF-8, byte-order mark kept), or `null` when the bytes are not valid UTF-8. */
  text: string | null;
}

/**
 * One historical baseline as found on disk: `curriculum/locales/<locale>/publication/baselines/<id>.json`
 * (ADR 0001, Amendment 4). It is discovered from a publication record's locale and module, never from
 * evidence.
 */
export interface PublicationBaselineFile {
  file: string;
  locale: string;
  /** File name without `.json`: the module ID. */
  id: string;
  /** Exact file text (strict UTF-8), or `null` when the bytes are not valid UTF-8. */
  text: string | null;
}

/**
 * One publication artifact as found on disk: a regular file below
 * `curriculum/locales/<locale>/publication/artifacts/`, read as raw bytes and never through a symbolic link.
 */
export interface PublicationArtifactFile {
  file: string;
  bytes: Uint8Array;
}

/** One translated Markdown file as found on disk: `docs/locales/<locale>/modules/<id>.md`. */
export interface TranslatedMarkdown {
  file: string;
  locale: string;
  /** File name without `.md`: the competency ID. */
  id: string;
  /**
   * The text as version 1 has always read it: strict UTF-8 with a leading byte-order mark removed.
   * Structural parity checks use this text for every overlay version.
   */
  content: string;
  /**
   * True when the file starts with a byte-order mark that `content` omits. The version 2 translation
   * hash covers the exact file text, so the mark is part of what a publication record approves.
   */
  byteOrderMark?: boolean;
}

/** The exact decoded text of a translated module, including a byte-order mark when the file has one. */
export const exactTranslatedText = ({ content, byteOrderMark }: Pick<TranslatedMarkdown, 'content' | 'byteOrderMark'>): string =>
  byteOrderMark === true ? `\uFEFF${content}` : content;

// ---- Schema ------------------------------------------------------------------------------

const schema = JSON.parse(
  readFileSync(new URL('../curriculum/schema/localization.schema.json', import.meta.url), 'utf8'),
);
const ajv = new Ajv2020({
  strict: true, allErrors: true, coerceTypes: false, useDefaults: false,
  removeAdditional: false, ownProperties: true,
});
ajv.addSchema(schema);
const schemaId = schema.$id as string;
const validators: Record<OverlayKind, ValidateFunction> = {
  competency: ajv.getSchema(`${schemaId}#/$defs/competencyOverlay`)!,
  track: ajv.getSchema(`${schemaId}#/$defs/trackOverlay`)!,
  module: ajv.getSchema(`${schemaId}#/$defs/moduleOverlay`)!,
};
const moduleV2Validator = ajv.getSchema(`${schemaId}#/$defs/moduleOverlayV2`)!;
const evidenceValidator = ajv.getSchema(`${schemaId}#/$defs/publicationEvidence`)!;
const evidenceV2Validator = ajv.getSchema(`${schemaId}#/$defs/publicationEvidenceV2`)!;
const consumerReportValidator = ajv.getSchema(`${schemaId}#/$defs/consumerVerificationReport`)!;
const historicalRegisterValidator = ajv.getSchema(`${schemaId}#/$defs/historicalFindingRegister`)!;
const historicalBaselineValidator = ajv.getSchema(`${schemaId}#/$defs/historicalBaseline`)!;
const historySchemas = {
  evidenceSchemaProblems: (prior: unknown) => ajvProblems(evidenceV2Validator, prior).map(({ message }) => message),
  registerSchemaProblems: (register: unknown) => ajvProblems(historicalRegisterValidator, register).map(({ message }) => message),
  baselineSchemaProblems: (baseline: unknown) => ajvProblems(historicalBaselineValidator, baseline).map(({ message }) => message),
};

interface SchemaProblem { path: string; message: string }

function ajvProblems(validate: ValidateFunction, data: unknown): SchemaProblem[] {
  if (validate(data)) return [];
  return (validate.errors ?? []).map((error) => {
    const property: unknown = error.keyword === 'required'
      ? error.params.missingProperty
      : error.keyword === 'additionalProperties' ? error.params.additionalProperty : undefined;
    const path = `${error.instancePath}${typeof property === 'string' ? `/${property}` : ''}`;
    return { path, message: `${path} ${error.message ?? 'is invalid'} [${error.keyword}]`.trim() };
  });
}

function schemaProblems(data: unknown, version: unknown): SchemaProblem[] {
  const kind = typeof data === 'object' && data !== null ? (data as { kind?: unknown }).kind : undefined;
  if (kind !== 'competency' && kind !== 'track' && kind !== 'module') {
    return [{ path: '/kind', message: '"kind" must be "competency", "track" or "module"; no other property was checked' }];
  }
  return ajvProblems(kind === 'module' && version === 2 ? moduleV2Validator : validators[kind], data);
}

// ---- Loading -----------------------------------------------------------------------------

const compareText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

function entryKind(path: string): 'file' | 'directory' | 'other' | undefined {
  const stats = lstatSync(path, { throwIfNoEntry: false });
  if (stats === undefined) return undefined;
  return stats.isFile() ? 'file' : stats.isDirectory() ? 'directory' : 'other';
}

export interface LoadedOverlays {
  /** False when `curriculum/locales` does not exist: localization is simply absent. */
  present: boolean;
  overlays: OverlayFile[];
  errors: LocalizationIssue[];
}

/**
 * Read every overlay under `curriculum/locales/<locale>/{competencies,modules,tracks}/<id>.json`.
 * Nothing is followed through symbolic links, validated, or written. Unsupported locale
 * directories and stray entries are reported and never read. A `publication/` directory holds
 * evidence, not overlays; it is read by {@link loadPublicationEvidence}.
 */
export function loadLocalizationOverlays(rootDir: string): LoadedOverlays {
  const errors: LocalizationIssue[] = [];
  const overlays: OverlayFile[] = [];
  const unexpected = (file: string, expectation: string): void => {
    errors.push({
      code: 'UNEXPECTED_ENTRY', severity: 'error', file,
      message: `${file} is not allowed here. ${expectation}`,
    });
  };

  const rootKind = entryKind(join(rootDir, LOCALES_DIRECTORY));
  if (rootKind === undefined) return { present: false, overlays, errors };
  if (rootKind !== 'directory') {
    unexpected(LOCALES_DIRECTORY, `${LOCALES_DIRECTORY} must be a real directory, not a file or symbolic link. Nothing was read through it.`);
    return { present: true, overlays, errors };
  }

  for (const locale of readdirSync(join(rootDir, LOCALES_DIRECTORY)).sort(compareText)) {
    const localeDirectory = `${LOCALES_DIRECTORY}/${locale}`;
    if (entryKind(join(rootDir, localeDirectory)) !== 'directory') {
      unexpected(localeDirectory, `${LOCALES_DIRECTORY} may contain only locale directories.`);
      continue;
    }
    if (!SUPPORTED_LOCALES.includes(locale)) {
      errors.push({
        code: 'UNSUPPORTED_LOCALE', severity: 'error', file: localeDirectory,
        message: `"${locale}" is not a supported locale. Supported locales: ${SUPPORTED_LOCALES.join(', ')}.`,
      });
      continue;
    }
    const containers = readdirSync(join(rootDir, localeDirectory)).sort(compareText);
    for (const container of containers) {
      const directory = `${localeDirectory}/${container}`;
      const kind = (Object.keys(KIND_DIRECTORIES) as OverlayKind[])
        .find((candidate) => KIND_DIRECTORIES[candidate] === container);
      const isDirectory = entryKind(join(rootDir, directory)) === 'directory';
      if (container === PUBLICATION_DIRECTORY && isDirectory) continue;
      if (kind === undefined || !isDirectory) {
        unexpected(directory, `${localeDirectory} may contain only the directories "competencies", "modules", "publication" and "tracks".`);
        continue;
      }
      for (const name of readdirSync(join(rootDir, directory)).sort(compareText)) {
        const file = `${directory}/${name}`;
        if (!name.endsWith('.json') || entryKind(join(rootDir, file)) !== 'file') {
          unexpected(file, `${directory} may contain only regular <id>.json files.`);
          continue;
        }
        let data: unknown;
        try {
          data = JSON.parse(readFileSync(join(rootDir, file), 'utf8'));
        } catch (error) {
          if (!(error instanceof SyntaxError)) throw error;
          // The parser message can quote file content, so it is deliberately not repeated.
          errors.push({
            code: 'INVALID_JSON', severity: 'error', file,
            message: `${file} is not valid JSON. Correct its syntax; a JSON-aware editor will locate the error.`,
          });
          continue;
        }
        overlays.push({
          file, directoryLocale: locale, directoryKind: kind,
          fileId: name.slice(0, -'.json'.length), data,
        });
      }
    }
  }
  return { present: true, overlays, errors };
}

export interface LoadedPublicationEvidence {
  files: PublicationEvidenceFile[];
  /** Regular files below `publication/artifacts/`, as raw bytes. */
  artifacts: PublicationArtifactFile[];
  /** Regular `<id>.json` files in `publication/baselines/`, as exact text. */
  baselines: PublicationBaselineFile[];
  errors: LocalizationIssue[];
}

/**
 * Read every evidence file under `curriculum/locales/<locale>/publication/<id>.json` as exact text.
 * Only supported locale directories are visited (the overlay loader reports the others). Nothing is
 * followed through symbolic links, parsed, or written here; parsing happens only for evidence that a
 * publication record references.
 */
export function loadPublicationEvidence(rootDir: string): LoadedPublicationEvidence {
  const errors: LocalizationIssue[] = [];
  const files: PublicationEvidenceFile[] = [];
  const artifacts: PublicationArtifactFile[] = [];
  const baselines: PublicationBaselineFile[] = [];
  if (entryKind(join(rootDir, LOCALES_DIRECTORY)) !== 'directory') return { files, artifacts, baselines, errors };
  const realRoot = realpathSync(rootDir);
  // Artifacts are read as raw bytes, recursively, without following any symbolic link. A file whose
  // real path differs from its repository path (a linked ancestor) is never read.
  const readArtifacts = (directory: string): void => {
    for (const name of readdirSync(join(rootDir, directory)).sort(compareText)) {
      const file = `${directory}/${name}`;
      const kind = entryKind(join(rootDir, file));
      if (kind === 'directory') {
        readArtifacts(file);
      } else if (kind === 'file' && realpathSync(join(rootDir, file)) === join(realRoot, file)) {
        artifacts.push({ file, bytes: new Uint8Array(readFileSync(join(rootDir, file))) });
      } else {
        errors.push({
          code: 'UNEXPECTED_ENTRY', severity: 'error', file,
          message: `${file} is not allowed here. ${directory} may contain only regular files and directories; symbolic links are never read.`,
        });
      }
    }
  };
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  for (const locale of readdirSync(join(rootDir, LOCALES_DIRECTORY)).sort(compareText)) {
    const directory = `${LOCALES_DIRECTORY}/${locale}/${PUBLICATION_DIRECTORY}`;
    if (!SUPPORTED_LOCALES.includes(locale) || entryKind(join(rootDir, LOCALES_DIRECTORY, locale)) !== 'directory'
      || entryKind(join(rootDir, directory)) !== 'directory') continue;
    for (const name of readdirSync(join(rootDir, directory)).sort(compareText)) {
      const file = `${directory}/${name}`;
      if (name === PUBLICATION_ARTIFACTS_DIRECTORY && entryKind(join(rootDir, file)) === 'directory') {
        readArtifacts(file);
        continue;
      }
      if (name === HISTORICAL_BASELINES_DIRECTORY && entryKind(join(rootDir, file)) === 'directory') {
        // Historical baselines: regular <id>.json files only, read as exact text, never through a link.
        for (const baselineName of readdirSync(join(rootDir, file)).sort(compareText)) {
          const baselineFile = `${file}/${baselineName}`;
          if (!baselineName.endsWith('.json') || entryKind(join(rootDir, baselineFile)) !== 'file') {
            errors.push({
              code: 'UNEXPECTED_ENTRY', severity: 'error', file: baselineFile,
              message: `${baselineFile} is not allowed here. ${file} may contain only regular <id>.json historical baseline files; symbolic links are never read.`,
            });
            continue;
          }
          let baselineText: string | null;
          try {
            baselineText = decoder.decode(readFileSync(join(rootDir, baselineFile)));
          } catch (error) {
            if (!(error instanceof TypeError)) throw error;
            baselineText = null;
          }
          baselines.push({ file: baselineFile, locale, id: baselineName.slice(0, -'.json'.length), text: baselineText });
        }
        continue;
      }
      if (!name.endsWith('.json') || entryKind(join(rootDir, file)) !== 'file') {
        errors.push({
          code: 'UNEXPECTED_ENTRY', severity: 'error', file,
          message: `${file} is not allowed here. ${directory} may contain only regular <id>.json evidence files and the ${PUBLICATION_ARTIFACTS_DIRECTORY}/ and ${HISTORICAL_BASELINES_DIRECTORY}/ directories.`,
        });
        continue;
      }
      let text: string | null;
      try {
        text = decoder.decode(readFileSync(join(rootDir, file)));
      } catch (error) {
        if (!(error instanceof TypeError)) throw error;
        text = null;
      }
      files.push({ file, locale, id: name.slice(0, -'.json'.length), text });
    }
  }
  return { files, artifacts, baselines, errors };
}

/**
 * Reads files at a commit of the Git repository that contains `rootDir`, without a shell. Only a
 * full 40-character commit and a normalized relative path are accepted; anything that Git cannot
 * resolve (an unknown commit, a missing path, no repository, no Git) is undefined, so the caller
 * fails closed.
 */
export function gitProducerFileReader(rootDir: string): ProducerFileReader {
  return (commit, path) => {
    if (!/^[0-9a-f]{40}$/.test(commit) || path.startsWith('/') || path.split('/').some((part) => part === '' || part === '.' || part === '..')) return undefined;
    const result = spawnSync('git', ['-C', rootDir, 'cat-file', 'blob', `${commit}^{commit}:./${path}`], {
      maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
    });
    return result.error === undefined && result.status === 0 ? new Uint8Array(result.stdout) : undefined;
  };
}

export interface LoadedTranslatedMarkdown {
  /** False when `docs/locales` does not exist. */
  present: boolean;
  files: TranslatedMarkdown[];
  errors: LocalizationIssue[];
}

/**
 * Read every translated module under `docs/locales/<locale>/modules/<id>.md`. Nothing is followed
 * through symbolic links. Unsupported locale directories and stray entries are reported and never read.
 * The text is decoded as strict UTF-8. `content` keeps the version 1 reading (a leading byte-order mark
 * removed); `byteOrderMark` records whether one was present, so the version 2 translation hash can cover
 * the exact bytes on disk, as the English source hash does.
 */
export function loadTranslatedMarkdown(rootDir: string): LoadedTranslatedMarkdown {
  const errors: LocalizationIssue[] = [];
  const files: TranslatedMarkdown[] = [];
  const unexpected = (file: string, expectation: string): void => {
    errors.push({
      code: 'UNEXPECTED_ENTRY', severity: 'error', file,
      message: `${file} is not allowed here. ${expectation}`,
    });
  };
  const rootKind = entryKind(join(rootDir, DOCUMENT_LOCALES_DIRECTORY));
  if (rootKind === undefined) return { present: false, files, errors };
  if (rootKind !== 'directory') {
    unexpected(DOCUMENT_LOCALES_DIRECTORY, `${DOCUMENT_LOCALES_DIRECTORY} must be a real directory, not a file or symbolic link. Nothing was read through it.`);
    return { present: true, files, errors };
  }
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  for (const locale of readdirSync(join(rootDir, DOCUMENT_LOCALES_DIRECTORY)).sort(compareText)) {
    const localeDirectory = `${DOCUMENT_LOCALES_DIRECTORY}/${locale}`;
    if (entryKind(join(rootDir, localeDirectory)) !== 'directory') {
      unexpected(localeDirectory, `${DOCUMENT_LOCALES_DIRECTORY} may contain only locale directories.`);
      continue;
    }
    if (!SUPPORTED_LOCALES.includes(locale)) {
      errors.push({
        code: 'UNSUPPORTED_LOCALE', severity: 'error', file: localeDirectory,
        message: `"${locale}" is not a supported locale. Supported locales: ${SUPPORTED_LOCALES.join(', ')}.`,
      });
      continue;
    }
    for (const container of readdirSync(join(rootDir, localeDirectory)).sort(compareText)) {
      const directory = `${localeDirectory}/${container}`;
      if (container !== 'modules' || entryKind(join(rootDir, directory)) !== 'directory') {
        unexpected(directory, `${localeDirectory} may contain only the directory "modules".`);
        continue;
      }
      for (const name of readdirSync(join(rootDir, directory)).sort(compareText)) {
        const file = `${directory}/${name}`;
        if (!name.endsWith('.md') || entryKind(join(rootDir, file)) !== 'file') {
          unexpected(file, `${directory} may contain only regular <id>.md files.`);
          continue;
        }
        let exact: string;
        try {
          exact = decoder.decode(readFileSync(join(rootDir, file)));
        } catch (error) {
          if (!(error instanceof TypeError)) throw error;
          errors.push({
            code: 'INVALID_MARKDOWN_ENCODING', severity: 'error', file,
            message: `${file} is not valid UTF-8. Re-save it as UTF-8 text.`,
          });
          continue;
        }
        const byteOrderMark = exact.startsWith('\uFEFF');
        files.push({
          file, locale, id: name.slice(0, -'.md'.length),
          content: byteOrderMark ? exact.slice(1) : exact, ...(byteOrderMark ? { byteOrderMark } : {}),
        });
      }
    }
  }
  return { present: true, files, errors };
}

/** Read the English Markdown of every competency whose content path is a safe regular file. */
function canonicalModules(rootDir: string, competencies: LocalizationCatalog['competencies']): CanonicalModule[] {
  const modules: CanonicalModule[] = [];
  for (const { id, content } of competencies) {
    if (content === undefined) continue;
    const { path } = content;
    const segments = path.split('/');
    if (!path.startsWith(MODULE_ROOT) || !path.endsWith('.md') || segments.some((part) => part === '' || part === '.' || part === '..' || part.includes('\\'))) continue;
    let current = '';
    let regular = true;
    for (const [index, segment] of segments.entries()) {
      current = current === '' ? segment : `${current}/${segment}`;
      const kind = entryKind(join(rootDir, current));
      if (kind !== (index === segments.length - 1 ? 'file' : 'directory')) { regular = false; break; }
    }
    if (!regular) continue;
    modules.push({
      id, path, markdown: readFileSync(join(rootDir, path), 'utf8'),
      objectivesAnchor: content.objectivesAnchor, completionCriteriaAnchor: content.completionCriteriaAnchor,
    });
  }
  return modules;
}

// ---- Module structure --------------------------------------------------------------------

export interface HeadingMapping {
  /** Anchor of the translated heading that occupies the position of the English objectives heading. */
  objectivesAnchor: string;
  /** Anchor of the translated heading that occupies the position of the English completion-criteria heading. */
  completionCriteriaAnchor: string;
}

/**
 * Parity problems between canonical English Markdown and its translation, as `[code, message]`.
 * The mapping of the learning-objectives and completion-criteria headings is positional: the
 * English heading is located by its canonical anchor (it must be unique) and the translated
 * heading at the same position in the ordered heading list is its counterpart. The anchors of
 * the translation come from the same `headingAnchor` algorithm used everywhere else.
 */
export function compareModuleStructure(
  canonical: CanonicalModule, translated: TranslatedMarkdown,
): { problems: [LocalizationIssueCode, string][]; mapping?: HeadingMapping } {
  const problems: [LocalizationIssueCode, string][] = [];
  const english = parseMarkdown(canonical.markdown);
  const local = parseMarkdown(translated.content);
  const file = translated.file;

  for (const [label, document, name] of [['English', english, canonical.path], ['translated', local, file]] as const) {
    if (document.unclosedFence !== undefined) {
      problems.push(['FENCED_CODE_MISMATCH', `${file}: the ${label} document ${name} opens a fenced code block on line ${document.unclosedFence} that is never closed, so it cannot be compared.`]);
    }
  }
  if (problems.length > 0) return { problems };

  const h1 = local.headings.filter(({ level }) => level === 1).length;
  if (h1 !== 1) {
    problems.push(['HEADING_STRUCTURE_MISMATCH', `${file} has ${h1} level-1 headings; a module needs exactly one.`]);
  }
  const levels = (document: MarkdownDocument): string => document.headings.map(({ level }) => level).join(',');
  let structureMatches = true;
  if (levels(english) !== levels(local)) {
    structureMatches = false;
    const index = english.headings.findIndex(({ level }, position) => local.headings[position]?.level !== level);
    const position = index === -1 ? Math.min(english.headings.length, local.headings.length) : index;
    const expected = english.headings[position];
    const actual = local.headings[position];
    problems.push(['HEADING_STRUCTURE_MISMATCH',
      `${file} must have the same ordered heading levels as ${canonical.path} (${english.headings.length} headings, found ${local.headings.length}). `
      + `First difference at heading ${position + 1}: expected ${expected === undefined ? 'no heading' : `level ${expected.level} (English line ${expected.line})`}, `
      + `found ${actual === undefined ? 'no heading' : `level ${actual.level} on line ${actual.line}`}.`]);
  }

  const sameFences = english.fences.length === local.fences.length
    && english.fences.every((fence, index) => fence.info === local.fences[index]!.info && fence.body === local.fences[index]!.body);
  if (!sameFences) {
    const index = english.fences.findIndex((fence, position) =>
      fence.info !== local.fences[position]?.info || fence.body !== local.fences[position]?.body);
    const position = index === -1 ? Math.min(english.fences.length, local.fences.length) : index;
    problems.push(['FENCED_CODE_MISMATCH',
      `${file} must contain the same ordered fenced code blocks as ${canonical.path}, unchanged, including comments `
      + `(${english.fences.length} blocks, found ${local.fences.length}). First difference at block ${position + 1}.`]);
  }

  const missing = english.externalUrls.filter((url) => !local.externalUrls.includes(url));
  const extra = local.externalUrls.filter((url) => !english.externalUrls.includes(url));
  if (missing.length > 0 || extra.length > 0) {
    const list = (urls: string[]): string => (urls.length === 0 ? 'none' : urls.join(', '));
    problems.push(['EXTERNAL_URL_MISMATCH',
      `${file} must reference the same set of external URLs as ${canonical.path}. Missing: ${list(missing)}. Unexpected: ${list(extra)}.`]);
  }

  for (const { target, line } of local.links) {
    if (!target.startsWith('#')) continue;
    const lines = local.anchors.get(target.slice(1)) ?? [];
    if (lines.length !== 1) {
      problems.push(['INVALID_INTERNAL_ANCHOR',
        `${file}:${line} links to "${target}", which ${lines.length === 0 ? 'matches no heading' : `matches ${lines.length} headings (lines ${lines.join(', ')})`} in the translation.`]);
    }
  }

  if (!structureMatches) return { problems };
  const positions: number[] = [];
  const anchors: string[] = [];
  for (const [label, anchor] of [['objectivesAnchor', canonical.objectivesAnchor], ['completionCriteriaAnchor', canonical.completionCriteriaAnchor]] as const) {
    const lines = english.anchors.get(anchor) ?? [];
    const position = lines.length === 1 ? english.headings.findIndex(({ line }) => line === lines[0]) : -1;
    if (position === -1) {
      problems.push(['HEADING_MAPPING_INVALID',
        `${canonical.path} ${label} "${anchor}" must identify exactly one English heading to be mapped by position; it identifies ${lines.length}.`]);
      continue;
    }
    const counterpart = local.headings[position]!;
    if (counterpart.anchor === '' || (local.anchors.get(counterpart.anchor) ?? []).length !== 1) {
      problems.push(['HEADING_MAPPING_INVALID',
        `${file}:${counterpart.line} is the translation of the ${label} heading (heading ${position + 1}) but its text does not produce a unique anchor. Give it distinct, non-empty text.`]);
      continue;
    }
    positions.push(position);
    anchors.push(counterpart.anchor);
  }
  if (positions.length === 2 && positions[0] === positions[1]) {
    problems.push(['HEADING_MAPPING_INVALID',
      `${canonical.path} objectivesAnchor and completionCriteriaAnchor identify the same heading, so the positional mapping is ambiguous.`]);
    return { problems };
  }
  return positions.length === 2 && problems.length === 0
    ? { problems, mapping: { objectivesAnchor: anchors[0]!, completionCriteriaAnchor: anchors[1]! } }
    : { problems };
}

// ---- Validation --------------------------------------------------------------------------

interface PublicationRecord {
  basis: PublicationBasis;
  sourceHash: string;
  translationHash: string;
  gateRevision: number;
  evidence: { path: string; hash: string };
  approvedBy: string;
  approvedAt: string;
}

interface ParsedOverlay {
  localizationVersion: 1 | 2;
  kind: OverlayKind;
  locale: string;
  id: string;
  title?: string;
  summary?: string;
  status: 'draft' | 'reviewed';
  provenance: { sourceHash: string; reviewedBy?: string; reviewedAt?: string };
  /** Version 2 module overlays only. */
  publication?: PublicationRecord;
}

interface Gate { result: 'pass' | 'fail'; performedAt: string; [field: string]: unknown }
interface PublicationEvidence {
  locale: string;
  id: string;
  basis: PublicationBasis;
  gateRevision: number;
  sourceHash: string;
  translationHash: string;
  gates: Partial<Record<EvidenceGate, Gate>>;
  limitations: { semanticCorrectnessProven: false; humanTranslationReview: boolean; translatedTextExecuted: boolean };
  findings: { id: string; gate: EvidenceGate; target: string; impact: string; disposition: 'open' | 'fixed' | 'accepted'; decidedAt?: string }[];
}

function nonNfcStrings(value: unknown, path = ''): string[] {
  if (typeof value === 'string') return value === value.normalize('NFC') ? [] : [path || '/'];
  if (Array.isArray(value)) return value.flatMap((item, index) => nonNfcStrings(item, `${path}/${index}`));
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value).flatMap(([key, item]) => nonNfcStrings(item, `${path}/${key}`));
  }
  return [];
}

const emptyCounts = (): OverlayCounts => ({ total: 0, publishable: 0, draft: 0, outdated: 0 });

/** Repository-relative location of the evidence for one module publication. */
export const publicationEvidencePath = (locale: string, id: string): string =>
  `${LOCALES_DIRECTORY}/${locale}/${PUBLICATION_DIRECTORY}/${id}.json`;

type Report = (code: LocalizationIssueCode, file: string, message: string) => void;

interface PublicationContext {
  file: string;
  overlay: ParsedOverlay;
  record: PublicationRecord;
  english: CanonicalModule;
  /**
   * Exact current translated Markdown (byte-order mark included), or undefined when it is missing or
   * not NFC (already reported).
   */
  translation: string | undefined;
  /** The translated Markdown as loaded, for gate revision 2 recomputation. */
  translated: TranslatedMarkdown | undefined;
  /** Codes `compareModuleStructure` reported for the current files; undefined when it did not run. */
  structureCodes: ReadonlySet<LocalizationIssueCode> | undefined;
  /** The positional heading mapping `compareModuleStructure` found; undefined when it did not run or failed. */
  headingMapping: HeadingMapping | undefined;
  evidence: ReadonlyMap<string, PublicationEvidenceFile>;
  artifacts: ReadonlyMap<string, Uint8Array>;
  /** Historical baselines by repository path; a gate revision 2 record adds its module's path to `consumedBaselines`. */
  baselines: ReadonlyMap<string, PublicationBaselineFile>;
  consumedBaselines: Set<string>;
  readProducerFile: ProducerFileReader | undefined;
  error: Report;
  /** Error in strict mode, warning in development: used for content that changed after approval. */
  stale: Report;
}

/**
 * Check one version 2 publication record. Returns true only when every requirement holds.
 * Nothing here can establish that a person really approved, reviewed or spot-checked anything,
 * or that the translation is semantically faithful: it checks that the recorded decision is
 * complete, internally consistent and bound to the exact current content and evidence.
 */
function checkPublication(context: PublicationContext): { valid: boolean; stale: boolean } {
  const { file, overlay, record, english, translation, error, stale } = context;
  let valid = true;
  const fail = (code: LocalizationIssueCode, message: string, where = file): void => { valid = false; error(code, where, message); };

  // The record itself.
  if (!isCalendarDate(record.approvedAt)) {
    fail('INVALID_PUBLICATION_RECORD', `${file}: publication.approvedAt "${record.approvedAt}" is not a real calendar date.`);
  }
  if (record.sourceHash !== overlay.provenance.sourceHash) {
    fail('INVALID_PUBLICATION_RECORD', `${file}: publication.sourceHash must equal provenance.sourceHash; an approval cannot cover a different English source than the translation was made from.`);
  }
  const expectedBasis: PublicationBasis = overlay.status === 'reviewed' ? 'human-review' : 'technical-gates';
  if (record.basis !== expectedBasis) {
    fail('PUBLICATION_BASIS_MISMATCH', record.basis === 'human-review'
      ? `${file}: publication.basis "human-review" requires status "reviewed" with a genuine human translation review. An AI-assisted or unreviewed translation must use "technical-gates" and stay "draft".`
      : `${file}: publication.basis "technical-gates" applies only to a "draft" translation. A genuinely human-reviewed translation must be published with basis "human-review".`);
  }
  const revision = SUPPORTED_GATE_REVISIONS[record.gateRevision];
  const requirements = GATE_REQUIREMENTS[record.gateRevision];
  if (revision === undefined) {
    fail('UNSUPPORTED_GATE_REVISION', `${file}: publication.gateRevision ${record.gateRevision} is not supported. Supported gate revisions: ${Object.keys(SUPPORTED_GATE_REVISIONS).join(', ')}.`);
  } else if (!revision.bases.includes(record.basis)) {
    fail('UNSUPPORTED_GATE_REVISION', `${file}: publication.gateRevision ${record.gateRevision} is defined only for basis ${revision.bases.map((basis) => `"${basis}"`).join(', ')}, not for "${record.basis}".`);
  } else if (!PUBLICATION_ELIGIBLE_GATE_REVISIONS[record.basis].includes(record.gateRevision)) {
    // Readable but not eligible (ADR 0001, Amendment 5): the record and its evidence are still checked
    // below under their own revision, so every other defect is reported too, but nothing makes it publishable.
    fail('UNSUPPORTED_GATE_REVISION', `${file}: publication.gateRevision ${record.gateRevision} is no longer eligible for basis "${record.basis}"; publication requires gate revision ${PUBLICATION_ELIGIBLE_GATE_REVISIONS[record.basis].join(', ')} (ADR 0001, Amendment 5). The record stays readable and is checked under gate revision ${record.gateRevision}, but it never makes the translation publishable and is never read as another revision.`);
  }
  const recordConsistent = valid;

  // Binding to the current content. Approval never survives an edit of either file.
  let isStale = false;
  const englishHash = moduleSourceHash(english.markdown);
  if (record.sourceHash !== englishHash) {
    isStale = true;
    stale('PUBLICATION_SOURCE_STALE', file, `${file}: publication.sourceHash no longer matches the current English Markdown ${english.path} (now ${englishHash}). The approval is void; re-run every gate and record a new decision. Never update the hash alone.`);
  }
  const translationHash = translation === undefined ? undefined : moduleTranslationHash(translation);
  if (translationHash !== undefined && record.translationHash !== translationHash) {
    isStale = true;
    stale('PUBLICATION_TRANSLATION_STALE', file, `${file}: publication.translationHash no longer matches the translated Markdown (now ${translationHash}). The approval is void; re-run every gate and record a new decision. Never update the hash alone.`);
  }
  if (translationHash === undefined) valid = false;
  // An unsupported revision is never interpreted under another revision's rules.
  if (revision === undefined || !revision.bases.includes(record.basis)) return { valid: false, stale: isStale };

  // The evidence.
  const expectedPath = publicationEvidencePath(overlay.locale, overlay.id);
  if (record.evidence.path !== expectedPath) {
    fail('INVALID_PUBLICATION_RECORD', `${file}: publication.evidence.path must be ${expectedPath}.`);
    return { valid: false, stale: isStale };
  }
  const evidenceFile = context.evidence.get(expectedPath);
  if (evidenceFile === undefined) {
    fail('PUBLICATION_EVIDENCE_MISSING', `${file}: the evidence file ${expectedPath} does not exist. A publication record without its evidence is never eligible.`);
    return { valid: false, stale: isStale };
  }
  const invalidEvidence = (message: string): { valid: false; stale: boolean } => {
    fail('PUBLICATION_EVIDENCE_INVALID', `${expectedPath}: ${message}`, expectedPath);
    return { valid: false, stale: isStale };
  };
  if (evidenceFile.text === null) return invalidEvidence('is not valid UTF-8.');
  if (evidenceFile.text !== evidenceFile.text.normalize('NFC')) return invalidEvidence('is not Unicode NFC normalized.');
  const evidenceHash = publicationEvidenceHash(evidenceFile.text);
  if (evidenceHash !== record.evidence.hash) {
    fail('PUBLICATION_EVIDENCE_HASH_MISMATCH', `${file}: publication.evidence.hash does not match ${expectedPath} (now ${evidenceHash}). Evidence cannot change after a decision; record a new decision for new evidence.`);
    return { valid: false, stale: isStale };
  }
  let data: unknown;
  try {
    data = JSON.parse(evidenceFile.text);
  } catch (parseError) {
    if (!(parseError instanceof SyntaxError)) throw parseError;
    return invalidEvidence('is not valid JSON.');
  }
  if (record.gateRevision === 2) {
    const evidenceVersion = typeof data === 'object' && data !== null ? (data as { evidenceVersion?: unknown }).evidenceVersion : undefined;
    if (evidenceVersion !== revision.evidenceVersion) {
      fail('PUBLICATION_EVIDENCE_BINDING_MISMATCH', `${expectedPath}: evidenceVersion ${JSON.stringify(evidenceVersion)} does not match publication.gateRevision 2, which requires evidence version ${revision.evidenceVersion}. Evidence is never read as, or migrated from, another version.`, expectedPath);
      return { valid: false, stale: isStale };
    }
    const problemsV2 = ajvProblems(evidenceV2Validator, data);
    if (problemsV2.length > 0) {
      for (const { message } of problemsV2) fail('PUBLICATION_EVIDENCE_INVALID', `${expectedPath}: ${message}. Satisfy #/$defs/publicationEvidenceV2 in curriculum/schema/localization.schema.json.`, expectedPath);
      return { valid: false, stale: isStale };
    }
    // The historical baseline is discovered from the record's locale and module, never from the evidence.
    const baselinePath = historicalBaselinePath(overlay.locale, overlay.id);
    const baselineFile = context.baselines.get(baselinePath);
    context.consumedBaselines.add(baselinePath);
    const checked = checkGateRevision2({
      evidencePath: expectedPath, recordFile: file, evidence: data as PublicationEvidenceV2,
      baseline: baselineFile === undefined ? undefined : { file: baselineFile.file, text: baselineFile.text },
      baselineSchemaProblems: historySchemas.baselineSchemaProblems,
      record: { ...record, locale: overlay.locale, id: overlay.id }, recordConsistent, stale: isStale,
      englishMarkdown: english.markdown, translationText: translation, translatedContent: context.translated?.content,
      structureCodes: context.structureCodes, localizationVersion: overlay.localizationVersion,
      englishPath: english.path, translationPath: `${DOCUMENT_LOCALES_DIRECTORY}/${overlay.locale}/modules/${overlay.id}.md`,
      headingMapping: context.headingMapping, artifacts: context.artifacts, readProducerFile: context.readProducerFile,
      reportSchemaProblems: (report) => ajvProblems(consumerReportValidator, report).map(({ message }) => message),
      evidenceSchemaProblems: historySchemas.evidenceSchemaProblems,
      registerSchemaProblems: historySchemas.registerSchemaProblems,
    });
    for (const issue of checked.issues) fail(issue.code, issue.message, issue.file);
    return { valid, stale: isStale };
  }
  const problems = ajvProblems(evidenceValidator, data);
  if (problems.length > 0) {
    for (const { message } of problems) fail('PUBLICATION_EVIDENCE_INVALID', `${expectedPath}: ${message}. Satisfy #/$defs/publicationEvidence in curriculum/schema/localization.schema.json.`, expectedPath);
    return { valid: false, stale: isStale };
  }
  const evidence = data as PublicationEvidence;

  const binding: [string, unknown, unknown][] = [
    ['locale', evidence.locale, overlay.locale], ['id', evidence.id, overlay.id], ['basis', evidence.basis, record.basis],
    ['gateRevision', evidence.gateRevision, record.gateRevision], ['sourceHash', evidence.sourceHash, record.sourceHash],
    ['translationHash', evidence.translationHash, record.translationHash],
  ];
  for (const [field, actual, expected] of binding) {
    if (actual !== expected) {
      fail('PUBLICATION_EVIDENCE_BINDING_MISMATCH', `${expectedPath}: ${field} ${JSON.stringify(actual)} does not match the publication record (${JSON.stringify(expected)}). Evidence must cover exactly the approved content.`, expectedPath);
    }
  }

  // Gates required by the basis at this gate revision.
  const { gates } = evidence;
  if (requirements !== undefined) {
    const rule = requirements[record.basis];
    for (const gate of rule.required) {
      const recorded = gates[gate];
      if (recorded === undefined) fail('PUBLICATION_GATE_FAILED', `${expectedPath}: the "${gate}" gate is required for basis "${record.basis}" at gate revision ${record.gateRevision} and is missing.`, expectedPath);
      else if (recorded.result !== 'pass') fail('PUBLICATION_GATE_FAILED', `${expectedPath}: the "${gate}" gate did not pass.`, expectedPath);
    }
    for (const gate of rule.forbidden) {
      if (gates[gate] !== undefined) fail('PUBLICATION_BASIS_MISMATCH', `${expectedPath}: the "${gate}" gate must not appear for basis "${record.basis}". A technical-gates publication never records or implies a human translation review.`, expectedPath);
    }
  }
  if (gates.structuralValidation !== undefined && gates.structuralValidation.errorCount !== 0) {
    fail('PUBLICATION_GATE_FAILED', `${expectedPath}: structuralValidation must report 0 errors.`, expectedPath);
  }
  if (evidence.limitations.humanTranslationReview !== (record.basis === 'human-review')) {
    fail('PUBLICATION_BASIS_MISMATCH', `${expectedPath}: limitations.humanTranslationReview must be ${record.basis === 'human-review'} for basis "${record.basis}".`, expectedPath);
  }
  const review = gates.humanTranslationReview;
  if (record.basis === 'human-review' && review !== undefined
    && (review.reviewedBy !== overlay.provenance.reviewedBy || review.performedAt !== overlay.provenance.reviewedAt)) {
    fail('PUBLICATION_EVIDENCE_BINDING_MISMATCH', `${expectedPath}: humanTranslationReview must name the same reviewer and date as provenance.reviewedBy and provenance.reviewedAt.`, expectedPath);
  }
  // The spot-check performer (evidence) and the approver (record) are separate, explicit identities.
  // Neither is inferred from the other, and they may be the same person or different people.
  const spotCheck = gates.safetySpotCheck;

  // Safety directives: unique IDs, spot-check references, and lines that exist in the approved files.
  const directives = (gates.safetyDirectiveCoverage?.directives ?? []) as { id: string; sourceLine: number; translationLine: number }[];
  const directiveIds = new Set<string>();
  for (const { id } of directives) {
    if (directiveIds.has(id)) fail('PUBLICATION_EVIDENCE_INVALID', `${expectedPath}: safety directive ${id} is listed more than once.`, expectedPath);
    directiveIds.add(id);
  }
  for (const id of (spotCheck?.directiveIds ?? []) as string[]) {
    if (!directiveIds.has(id)) fail('PUBLICATION_EVIDENCE_INVALID', `${expectedPath}: safetySpotCheck references ${id}, which is not a listed safety directive.`, expectedPath);
  }
  if (!isStale && translation !== undefined) {
    const englishLines = english.markdown.split('\n');
    const translatedLines = translation.split('\n');
    const blank = (lines: string[], line: number): boolean => (lines[line - 1] ?? '').trim() === '';
    for (const { id, sourceLine, translationLine } of directives) {
      if (blank(englishLines, sourceLine) || blank(translatedLines, translationLine)) {
        fail('PUBLICATION_EVIDENCE_INVALID', `${expectedPath}: safety directive ${id} points to an empty or missing line (English ${sourceLine}, translation ${translationLine}).`, expectedPath);
      }
    }
  }

  // Dates: real, and none after the publication decision.
  const dates: [string, string][] = Object.entries(gates).map(([gate, recorded]) => [`gates.${gate}.performedAt`, recorded.performedAt]);
  for (const finding of evidence.findings) if (finding.decidedAt !== undefined) dates.push([`finding ${finding.id} decidedAt`, finding.decidedAt]);
  for (const [label, date] of dates) {
    if (!isCalendarDate(date)) fail('PUBLICATION_EVIDENCE_INVALID', `${expectedPath}: ${label} "${date}" is not a real calendar date.`, expectedPath);
    else if (date > record.approvedAt) fail('INVALID_PUBLICATION_RECORD', `${file}: publication.approvedAt ${record.approvedAt} precedes ${label} ${date} in the evidence; a decision cannot rely on later evidence.`);
  }

  // Findings: every one dispositioned; blocking (non-editorial) ones can only be fixed.
  const findingIds = new Set<string>();
  for (const finding of evidence.findings) {
    if (findingIds.has(finding.id)) fail('PUBLICATION_EVIDENCE_INVALID', `${expectedPath}: finding ${finding.id} is listed more than once.`, expectedPath);
    findingIds.add(finding.id);
    const blocking = finding.impact !== 'editorial';
    if (finding.disposition === 'open') {
      fail('UNRESOLVED_PUBLICATION_FINDING', `${expectedPath}: ${blocking ? 'blocking' : 'nonblocking'} finding ${finding.id} (${finding.impact}, ${finding.target}) is open. Every finding needs a maintainer disposition before publication.`, expectedPath);
    } else if (blocking && finding.disposition === 'accepted') {
      fail('UNRESOLVED_PUBLICATION_FINDING', `${expectedPath}: blocking finding ${finding.id} (${finding.impact}, ${finding.target}) was accepted. A finding that affects ${finding.impact} can only be fixed, never accepted.`, expectedPath);
    }
  }
  return { valid, stale: isStale };
}

/**
 * Validate loaded overlays against the canonical catalog. Pure: it reads nothing. Missing
 * translations are never reported as problems; they only appear in the coverage summary.
 */
export function validateLocalizationOverlays(
  overlays: readonly OverlayFile[], catalog: LocalizationCatalog, options: LocalizationOptions = {},
  translatedMarkdown: readonly TranslatedMarkdown[] = [], publicationEvidence: readonly PublicationEvidenceFile[] = [],
  publicationArtifacts: readonly PublicationArtifactFile[] = [], historicalBaselines: readonly PublicationBaselineFile[] = [],
): LocalizationResult {
  const strict = options.strictTranslations === true;
  const errors: LocalizationIssue[] = [];
  const warnings: LocalizationIssue[] = [];
  const eligibility: OverlayEligibility[] = [];
  const error = (code: LocalizationIssueCode, file: string, message: string): void => {
    errors.push({ code, severity: 'error', file, message });
  };
  const warning = (code: LocalizationIssueCode, file: string, message: string): void => {
    warnings.push({ code, severity: 'warning', file, message });
  };
  const stale: Report = strict ? error : warning;

  const competencies = new Map(catalog.competencies.map((record) => [record.id, record]));
  const tracks = new Map(catalog.tracks.map((record) => [record.id, record]));
  const modules = new Map((catalog.modules ?? []).map((record) => [record.id, record]));
  const translations = new Map(translatedMarkdown.map((record) => [`${record.locale}/${record.id}`, record]));
  const evidence = new Map(publicationEvidence.map((record) => [record.file, record]));
  const artifacts = new Map(publicationArtifacts.map(({ file, bytes }) => [file, bytes]));
  const baselines = new Map(historicalBaselines.map((record) => [record.file, record]));
  const consumedBaselines = new Set<string>();
  const referencedEvidence = new Set<string>();
  const seen = new Map<string, string>();
  const counts = new Map<string, { competency: OverlayCounts; track: OverlayCounts; module: OverlayCounts }>();
  const countsFor = (locale: string) => {
    let entry = counts.get(locale);
    if (entry === undefined) counts.set(locale, entry = { competency: emptyCounts(), track: emptyCounts(), module: emptyCounts() });
    return entry;
  };
  for (const locale of SUPPORTED_LOCALES) countsFor(locale);

  for (const overlay of overlays) {
    const { file, data } = overlay;
    const errorsBefore = errors.length;
    const record = typeof data === 'object' && data !== null ? data as { localizationVersion?: unknown; kind?: unknown } : {};
    const version = record.localizationVersion;
    if (version !== undefined && !SUPPORTED_LOCALIZATION_VERSIONS.includes(version as number)) {
      error('UNSUPPORTED_LOCALIZATION_VERSION', file,
        `${file} declares an unsupported localizationVersion; only versions ${SUPPORTED_LOCALIZATION_VERSIONS.join(' and ')} are understood. It was not interpreted further.`);
      continue;
    }
    if (version === 2 && (record.kind === 'competency' || record.kind === 'track')) {
      error('UNSUPPORTED_LOCALIZATION_VERSION', file,
        `${file} declares localizationVersion 2, which is defined only for module overlays. Competency and track overlays use version 1. It was not interpreted further.`);
      continue;
    }
    const problems = schemaProblems(data, version);
    if (problems.length > 0) {
      for (const { path, message } of problems) {
        if (path === '/publication' && version !== 2) {
          error('SCHEMA_VIOLATION', file, `${file}: a publication record requires localizationVersion 2; it is never read as part of a version 1 overlay. ${message}.`);
        } else if (path.startsWith('/publication')) {
          error('INVALID_PUBLICATION_RECORD', file, `${file}: ${message}. A publication record must be complete; nothing in it is inferred.`);
        } else {
          error('SCHEMA_VIOLATION', file, `${file}: ${message}. Remove forbidden fields and satisfy curriculum/schema/localization.schema.json.`);
        }
      }
      continue;
    }
    const parsed = data as ParsedOverlay;
    let consistent = true;

    if (parsed.locale !== overlay.directoryLocale) {
      consistent = false;
      error('LOCALE_MISMATCH', file, `${file} declares locale "${parsed.locale}" but is stored under "${overlay.directoryLocale}". Make them agree.`);
    }
    if (parsed.kind !== overlay.directoryKind) {
      consistent = false;
      error('KIND_MISMATCH', file, `${file} declares kind "${parsed.kind}" but is stored in the "${KIND_DIRECTORIES[overlay.directoryKind]}" directory. Move it to "${KIND_DIRECTORIES[parsed.kind]}".`);
    }
    if (parsed.id !== overlay.fileId) {
      consistent = false;
      error('FILE_ID_MISMATCH', file, `${file} declares id "${parsed.id}" that differs from its file name. A record for "${parsed.id}" belongs in a file named ${parsed.id}.json.`);
    }
    for (const path of nonNfcStrings(data)) {
      consistent = false;
      error('NOT_NFC', file, `${file}: the value at ${path} is not Unicode NFC normalized. Re-save the text in NFC form.`);
    }

    const competencySource = parsed.kind === 'competency' ? competencies.get(parsed.id) : undefined;
    const trackSource = parsed.kind === 'track' ? tracks.get(parsed.id) : undefined;
    const moduleSource = parsed.kind === 'module' ? modules.get(parsed.id) : undefined;
    if (competencySource === undefined && trackSource === undefined && moduleSource === undefined) {
      error('UNKNOWN_ID', file, `${file} translates ${parsed.kind} "${parsed.id}", which does not exist in the curriculum${parsed.kind === 'module' ? ' (or whose canonical module could not be read)' : ''}. Overlays cannot create entities.`);
      continue;
    }

    const key = `${parsed.locale}/${parsed.kind}/${parsed.id}`;
    const previous = seen.get(key);
    if (previous !== undefined) {
      error('DUPLICATE_OVERLAY', file, `${file} duplicates the overlay in ${previous} for ${parsed.kind} "${parsed.id}" in ${parsed.locale}. Keep exactly one.`);
      continue;
    }
    seen.set(key, file);
    if (parsed.publication !== undefined) referencedEvidence.add(parsed.publication.evidence.path);
    if (!consistent) continue;

    const expected = competencySource !== undefined
      ? competencySourceHash(competencySource.title, competencySource.summary)
      : moduleSource !== undefined
        ? moduleSourceHash(moduleSource.markdown)
        : trackSourceHash(trackSource!.title);
    const outdated = parsed.provenance.sourceHash !== expected;
    // Version 2 is defined only for modules; every other overlay keeps the version 1 rule.
    const publicationContract = parsed.localizationVersion === 2;
    const tally = countsFor(parsed.locale)[parsed.kind];
    tally.total += 1;
    if (parsed.status === 'draft') tally.draft += 1;
    if (outdated) tally.outdated += 1;

    if (outdated) {
      const detail = `${file}: provenance.sourceHash does not match the current English ${parsed.kind === 'module' ? 'Markdown' : 'metadata'} of ${parsed.kind} "${parsed.id}" (expected ${expected}).`;
      if (strict && parsed.status === 'reviewed') {
        error('OUTDATED_REVIEWED_TRANSLATION', file, `${detail} A reviewed translation must be current for release. Re-translate and re-review it, or return it to draft.`);
      } else {
        warning('STALE_TRANSLATION', file, `${detail} It is outdated and falls back to English.`);
      }
    }
    if (strict && parsed.status === 'draft' && parsed.publication === undefined) {
      warning('DRAFT_NOT_PUBLISHABLE', file, `${file} is a draft and is not publishable; consumers must show English.`);
    }
    if (strict && publicationContract && parsed.status === 'reviewed' && parsed.publication === undefined) {
      warning('PUBLICATION_RECORD_ABSENT', file, `${file} is a localizationVersion 2 module without a publication record and is not publishable; consumers must show English.`);
    }

    let currentTranslation: string | undefined;
    let currentTranslated: TranslatedMarkdown | undefined;
    let structureCodes: Set<LocalizationIssueCode> | undefined;
    let headingMapping: HeadingMapping | undefined;
    if (moduleSource !== undefined) {
      const translated = translations.get(`${parsed.locale}/${parsed.id}`);
      const expectedFile = `${DOCUMENT_LOCALES_DIRECTORY}/${parsed.locale}/modules/${parsed.id}.md`;
      if (translated === undefined) {
        error('MISSING_TRANSLATED_MARKDOWN', file, `${file} has no translated Markdown. Add ${expectedFile} or remove the overlay.`);
      } else if (translated.content !== translated.content.normalize('NFC')) {
        error('NOT_NFC', translated.file, `${translated.file} is not Unicode NFC normalized. Re-save the text in NFC form.`);
      } else {
        currentTranslation = exactTranslatedText(translated);
        currentTranslated = translated;
        if (!outdated) {
          // Parity is meaningful only against the English text the translation was made from.
          const { problems: structure, mapping } = compareModuleStructure(moduleSource, translated);
          structureCodes = new Set(structure.map(([code]) => code));
          headingMapping = mapping;
          for (const [code, message] of structure) error(code, translated.file, message);
        }
      }
    }

    let entry: Pick<OverlayEligibility, 'publishable' | 'reason' | 'basis'>;
    if (!publicationContract) {
      entry = parsed.status === 'reviewed' && !outdated
        ? { publishable: true, reason: 'reviewed-current' }
        : { publishable: false, reason: outdated ? 'outdated' : 'draft' };
    } else if (parsed.publication === undefined) {
      entry = { publishable: false, reason: outdated ? 'outdated' : parsed.status === 'draft' ? 'draft' : 'no-publication-record' };
    } else {
      const checked = checkPublication({
        file, overlay: parsed, record: parsed.publication, english: moduleSource!, translation: currentTranslation,
        translated: currentTranslated, structureCodes, headingMapping, evidence, artifacts, baselines, consumedBaselines,
        readProducerFile: options.readProducerFile, error, stale,
      });
      const clean = checked.valid && errors.length === errorsBefore;
      entry = checked.stale
        ? { publishable: false, reason: 'publication-stale' }
        : clean
          ? { publishable: true, reason: parsed.publication.basis === 'human-review' ? 'published-human-review' : 'published-technical-gates', basis: parsed.publication.basis }
          : { publishable: false, reason: 'publication-invalid' };
    }
    if (entry.publishable) tally.publishable += 1;
    eligibility.push({
      file, kind: parsed.kind, locale: parsed.locale, id: parsed.id, localizationVersion: parsed.localizationVersion, ...entry,
    });
  }

  const overlaidModules = new Set(overlays.filter(({ directoryKind }) => directoryKind === 'module')
    .map(({ directoryLocale, fileId }) => `${directoryLocale}/${fileId}`));
  for (const record of translatedMarkdown) {
    if (!overlaidModules.has(`${record.locale}/${record.id}`)) {
      error('ORPHANED_TRANSLATED_MARKDOWN', record.file,
        `${record.file} has no overlay. Add curriculum/locales/${record.locale}/modules/${record.id}.json or remove the file.`);
    }
  }
  for (const record of publicationEvidence) {
    if (!referencedEvidence.has(record.file)) {
      warning('ORPHANED_PUBLICATION_EVIDENCE', record.file,
        `${record.file} is not referenced by any publication record. It grants nothing and was not interpreted.`);
    }
  }
  // A baseline that no gate revision 2 record consumed is still checked on its own: a malformed,
  // inconsistent or foreign baseline is never left lying in the repository unnoticed.
  for (const record of historicalBaselines) {
    if (consumedBaselines.has(record.file)) continue;
    if (!modules.has(record.id)) {
      error('HISTORICAL_BASELINE_INVALID', record.file, `${record.file}: names module "${record.id}", which is not a canonical module. A historical baseline belongs to an existing module translation.`);
      continue;
    }
    const checked = checkHistoricalBaseline({ ...record, artifacts, ...historySchemas });
    for (const issue of checked.issues) error(issue.code, issue.file, issue.message);
    for (const [label, date] of checked.dates) {
      if (!isCalendarDate(date)) error('HISTORICAL_BASELINE_INVALID', record.file, `${record.file}: ${label} "${date}" is not a real calendar date.`);
    }
  }

  const summary: LocalizationSummary = {
    mode: strict ? 'strict' : 'development',
    locales: [...counts.entries()].sort(([a], [b]) => compareText(a, b)).map(([locale, entry]) => ({
      locale,
      competencies: { ...entry.competency, missing: catalog.competencies.length - entry.competency.total },
      tracks: { ...entry.track, missing: catalog.tracks.length - entry.track.total },
      modules: { ...entry.module, missing: modules.size - entry.module.total },
    })),
  };
  return { errors, warnings, summary, eligibility };
}

/** Load and validate every overlay under `rootDir`. `present` is false when there are none to check. */
export function validateLocalization(
  rootDir: string, catalog: LocalizationCatalog, options: LocalizationOptions = {},
): LocalizationResult & { present: boolean } {
  const loaded = loadLocalizationOverlays(rootDir);
  const markdown = loadTranslatedMarkdown(rootDir);
  const evidence = loadPublicationEvidence(rootDir);
  const withModules: LocalizationCatalog = {
    ...catalog, modules: catalog.modules ?? canonicalModules(rootDir, catalog.competencies),
  };
  const result = validateLocalizationOverlays(
    loaded.overlays, withModules, { readProducerFile: gitProducerFileReader(rootDir), ...options },
    markdown.files, evidence.files, evidence.artifacts, evidence.baselines,
  );
  return {
    ...result, errors: [...loaded.errors, ...evidence.errors, ...markdown.errors, ...result.errors],
    present: loaded.present || markdown.present,
  };
}
