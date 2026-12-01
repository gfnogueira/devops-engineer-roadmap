import { createHash } from 'node:crypto';
import { posix } from 'node:path';
import { textHash } from './localization-hash.js';
import { parseMarkdown } from './markdown-references.js';
import { renderedHeadingText, renderedSlug, unsupportedHeadingLines, type UnsupportedHeadingLine } from './rendered-heading-text.js';

/**
 * Consumer verification reports and restricted artifact references for gate revision 2 (ADR 0001,
 * Amendment 3, section 12; curriculum contract, "Consumer verification reports").
 *
 * The two consumer-produced mandatory checks (`consumer-rendered-anchors`,
 * `producer-consumer-compatibility`) must reference a report stored in the producer at
 * `curriculum/locales/<locale>/publication/artifacts/` and bound by the SHA-256 of its raw bytes.
 * This module reads that report and verifies everything the producer can establish without running
 * the consumer: the artifact path and hash, the report version, the repositories and commits, the
 * module identity, the whole-file hashes (also against the files at the named producer commit), the
 * command, the declared version support, the hash vectors, the rendered heading IDs of the lesson
 * body (the module H1 excluded, section 14; predicted with the renderer's inline normalization of
 * scripts/rendered-heading-text.ts, failing closed where it is not reproduced) and the rendered anchor
 * targets.
 *
 * It never establishes that the consumer really ran, that the consumer commit exists or contains
 * what the report claims, or that the rendered heading IDs and hashes were computed by the consumer
 * rather than copied. A report carries no result field: its outcome is always derived here.
 */

/** Repository identifiers the report must name (the two independent products of the workspace). */
export const PRODUCER_REPOSITORY = 'devops-engineer-roadmap';
export const CONSUMER_REPOSITORY = 'devops-skill-tree';

/** Report versions this validator understands. Any other version fails closed. */
export const SUPPORTED_CONSUMER_REPORT_VERSIONS: readonly number[] = [1];

/** The mandatory checks that are produced by the consumer and established through a report. */
export const CONSUMER_REPORT_CHECKS = ['consumer-rendered-anchors', 'producer-consumer-compatibility'] as const;
export type ConsumerReportCheckId = typeof CONSUMER_REPORT_CHECKS[number];

/** Directory, under `curriculum/locales/<locale>/publication/`, that holds hash-bound publication artifacts. */
export const PUBLICATION_ARTIFACTS_DIRECTORY = 'artifacts';
export const publicationArtifactsPrefix = (locale: string): string =>
  `curriculum/locales/${locale}/publication/${PUBLICATION_ARTIFACTS_DIRECTORY}/`;

/** Consumer environment variable naming a local producer checkout to verify instead of the pinned snapshot (section 14.4). */
export const PRODUCER_CHECKOUT_VARIABLE = 'PUBLICATION_PRODUCER_CHECKOUT';

/**
 * The one consumer verification command a report may record, fixed by module and check. An
 * arbitrary command (for example `true`) never satisfies the contract. The producer content it
 * reads is execution context, not command identity: by default the consumer's pinned snapshot, or a
 * local producer checkout named by the environment variable {@link PRODUCER_CHECKOUT_VARIABLE}
 * (section 14.4). Neither appears in the command text; the report's `producer.commit` names the
 * commit actually read, and the producer verifies the bound files at that commit.
 */
export const consumerVerificationCommand = (locale: string, id: string, checkId: ConsumerReportCheckId): string =>
  `npm run verify:publication -- --locale ${locale} --module ${id} --check ${checkId}`;

/**
 * Shared hash test vectors of the localization contract (the whole-text hash of
 * scripts/localization-hash.ts). A report must contain exactly these vectors; the producer
 * recomputes every expected hash with its own canonical algorithm.
 */
export const LOCALIZATION_HASH_VECTORS: readonly { vectorId: string; input: string }[] = [
  { vectorId: 'ascii', input: 'a' },
  { vectorId: 'crlf-significant', input: 'a\r\nb\r\n' },
  { vectorId: 'nfd-normalized', input: 'Café' },
  { vectorId: 'nfc-input', input: 'Café' },
  { vectorId: 'byte-order-mark-significant', input: '﻿a' },
  { vectorId: 'portuguese-markdown', input: '# Módulo\n\nVolte aos [objetivos](#objetivos-de-aprendizagem).\n' },
  { vectorId: 'json-text', input: '{\n  "a": 1\n}\n' },
];

/** `sha256:` and 64 lower-case hexadecimal digits over the exact bytes of an artifact file. */
export const artifactHash = (bytes: Uint8Array): string => `sha256:${createHash('sha256').update(bytes).digest('hex')}`;

const SEGMENT = /^[a-z0-9][a-z0-9_-]*(?:\.[a-z0-9_-]+)*$/;

/**
 * Where an artifact reference may point. `moduleId` restricts it to the module's own directory
 * `artifacts/<moduleId>/` (historical registers, superseded evidence and historical sources);
 * `extensions` lists the accepted file types (default `.json`, the consumer verification report).
 */
export interface ArtifactScope { moduleId?: string; extensions?: readonly string[] }

/**
 * Why `path` is not an acceptable artifact path for evidence of `locale`, or undefined. Accepted:
 * a repository-relative, already normalized path below the locale's artifacts directory (and, with
 * `scope.moduleId`, below its module directory) whose every segment is lower-case letters, digits,
 * `_`, `-` and inner dots, ending in an accepted extension (`.json` unless `scope.extensions` says
 * otherwise). Absolute paths, drive letters, backslashes, empty, `.`, `..` and hidden segments are
 * rejected. Symbolic links are excluded by the loader, which never reads through one.
 */
export function artifactPathProblem(path: string, locale: string, scope: ArtifactScope = {}): string | undefined {
  if (path.startsWith('/') || /^[A-Za-z]:/.test(path) || path.includes('\\')) return 'is absolute or not a forward-slash repository-relative path';
  if (path.split('/').some((segment) => segment === '..' || segment === '.' || segment === '')) return 'contains an empty, "." or ".." segment';
  if (posix.normalize(path) !== path) return 'is not normalized';
  const prefix = `${publicationArtifactsPrefix(locale)}${scope.moduleId === undefined ? '' : `${scope.moduleId}/`}`;
  if (!path.startsWith(prefix)) return `is outside the allowlisted directory ${prefix}`;
  const rest = path.slice(prefix.length).split('/');
  if (!rest.every((segment) => SEGMENT.test(segment))) return 'has a segment that is hidden or uses characters other than a-z, 0-9, "_", "-" and inner dots';
  const extensions = scope.extensions ?? ['.json'];
  if (!extensions.some((extension) => path.endsWith(extension))) return `is not a ${extensions.join(' or ')} file`;
  return undefined;
}

/** The outcome of resolving one hash-bound artifact reference against the artifacts found on disk. */
export type ArtifactResolution =
  | { status: 'resolved'; bytes: Uint8Array }
  | { status: 'path-not-allowed'; problem: string }
  | { status: 'missing' }
  | { status: 'hash-mismatch'; actualHash: string };

/**
 * Resolve a `{ path, hash }` artifact reference: the path must satisfy {@link artifactPathProblem}
 * for the scope, the file must have been loaded as a regular file (the loader never reads through a
 * symbolic link or a linked ancestor), and its raw bytes must hash to `hash`. Every artifact kind
 * uses this one resolver; callers only word the diagnostics.
 */
export function resolvePublicationArtifact(
  reference: { path: string; hash: string }, locale: string, scope: ArtifactScope, artifacts: ReadonlyMap<string, Uint8Array>,
): ArtifactResolution {
  const problem = artifactPathProblem(reference.path, locale, scope);
  if (problem !== undefined) return { status: 'path-not-allowed', problem };
  const bytes = artifacts.get(reference.path);
  if (bytes === undefined) return { status: 'missing' };
  const actualHash = artifactHash(bytes);
  return actualHash === reference.hash ? { status: 'resolved', bytes } : { status: 'hash-mismatch', actualHash };
}

/** Strict UTF-8 decoding; a leading byte-order mark is kept unless `ignoreBOM`. Undefined when the bytes are not UTF-8. */
export const strictUtf8 = (bytes: Uint8Array, ignoreBOM: boolean): string | undefined => {
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM }).decode(bytes);
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    return undefined;
  }
};

/** Reads a file at a producer commit; undefined when the commit or the path does not exist. */
export type ProducerFileReader = (commit: string, path: string) => Uint8Array | undefined;

export interface ConsumerReportIssue {
  code:
    | 'PUBLICATION_ARTIFACT_INVALID' | 'PUBLICATION_ARTIFACT_HASH_MISMATCH'
    | 'CONSUMER_REPORT_INVALID' | 'CONSUMER_REPORT_BINDING_MISMATCH' | 'CONSUMER_REPORT_UNSUPPORTED';
  file: string;
  message: string;
}

export interface ConsumerReportInput {
  checkId: ConsumerReportCheckId;
  /** The evidence file that holds the reference, for messages. */
  evidencePath: string;
  reference: { repository: string; commit: string; command: string; report: { path: string; hash: string } };
  /** `performedAt` of the mandatory check; the report's `generatedAt` must equal it. */
  performedAt: string;
  locale: string;
  id: string;
  sourceHash: string;
  translationHash: string;
  gateRevision: number;
  evidenceVersion: number;
  localizationVersion: number;
  /** Repository-relative paths of the bound English and translated Markdown. */
  englishPath: string;
  translationPath: string;
  /** The translation as structural checks read it, or undefined when it could not be read. */
  translatedContent: string | undefined;
  /** The translated anchors of the objectives and completion-criteria headings, when the mapping holds. */
  headingMapping: { objectivesAnchor: string; completionCriteriaAnchor: string } | undefined;
  /** Every artifact file found on disk, by repository-relative path, as raw bytes. */
  artifacts: ReadonlyMap<string, Uint8Array>;
  /** Git access to the producer history; undefined when none is available (fails closed). */
  readProducerFile: ProducerFileReader | undefined;
  /** Schema problems of `#/$defs/consumerVerificationReport`, as messages. */
  reportSchemaProblems: (data: unknown) => string[];
}

interface ConsumerVerificationReport {
  reportVersion: number;
  checkId: ConsumerReportCheckId;
  producer: { repository: string; commit: string };
  consumer: { repository: string; commit: string };
  module: { locale: string; id: string };
  sourceHash: string;
  translationHash: string;
  command: { text: string; exitCode: 0 };
  generatedAt: string;
  supported: { gateRevisions: number[]; evidenceVersions: number[]; localizationVersions: number[] };
  hashVectors: { vectorId: string; inputBase64: string; hash: string }[];
  renderedHeadingIds?: string[];
}

/** One heading of the lesson body as the consumer renders it (ADR 0001, Amendment 3, section 14). */
export interface ConsumerRenderedHeading {
  /** 1-based line of the heading in the bound translation. */
  line: number;
  level: number;
  text: string;
  /** The heading ID the consumer's renderer assigns: base slug plus `-1`, `-2`, ... on a collision. */
  id: string;
  /**
   * False when the renderer's text for this heading is not reproduced exactly (see
   * scripts/rendered-heading-text.ts). Its `id` is then not a prediction, and the check fails closed.
   */
  predictable: boolean;
}

/**
 * The headings of the consumer-rendered lesson body, recomputed from the bound translation, the
 * number of level-1 headings in it, and the lines whose block form the line-based reader cannot
 * predict. The consumer removes the module's single Markdown H1 before heading IDs are assigned (its
 * page renders the competency title instead), so the H1 is excluded and never consumes a slug. Every
 * other ATX heading is kept in document order. IDs follow the renderer, not the producer's canonical
 * anchors: the base slug is {@link renderedSlug} of the heading's rendered text
 * ({@link renderedHeadingText}: emphasis, code spans, escapes, supported character references and link
 * destinations resolved; tabs dropped), and a slug already taken by an earlier rendered heading
 * receives the next free numeric suffix of its base slug. Nothing is synthesized for the removed H1.
 * A heading whose rendered text is not reproduced exactly is marked unpredictable, and a document
 * with an `unsupported` line may render headings this reader does not see; callers fail closed on both.
 */
export function consumerRenderedHeadings(translated: string): {
  headings: ConsumerRenderedHeading[]; h1Count: number; unsupported: UnsupportedHeadingLine[];
} {
  const all = parseMarkdown(translated).headings;
  const occurrences = new Map<string, number>();
  const headings = all.filter(({ level }) => level !== 1).map(({ line, level, text }) => {
    const rendered = renderedHeadingText(text);
    const base = renderedSlug(rendered.text);
    let id = base;
    while (occurrences.has(id)) {
      occurrences.set(base, occurrences.get(base)! + 1);
      id = `${base}-${occurrences.get(base)!}`;
    }
    occurrences.set(id, 0);
    return { line, level, text, id, predictable: rendered.predictable };
  });
  return { headings, h1Count: all.length - headings.length, unsupported: unsupportedHeadingLines(translated) };
}

/**
 * The anchor targets that the consumer's rendered heading IDs must contain, recomputed from the
 * bound translation: every in-page link target and the translated objectives and completion-criteria
 * anchors. Sorted and distinct.
 */
export function requiredAnchorTargets(translated: string, mapping: ConsumerReportInput['headingMapping']): string[] {
  const targets = new Set<string>();
  for (const { target } of parseMarkdown(translated).links) if (target.startsWith('#')) targets.add(target.slice(1));
  if (mapping !== undefined) {
    targets.add(mapping.objectivesAnchor);
    targets.add(mapping.completionCriteriaAnchor);
  }
  return [...targets].sort();
}

/** Verify one consumer verification report referenced by a consumer-produced mandatory check. */
export function checkConsumerReport(input: ConsumerReportInput): ConsumerReportIssue[] {
  const { reference, checkId, evidencePath: at } = input;
  const issues: ConsumerReportIssue[] = [];
  const reportPath = reference.report.path;
  const where = `the mandatory check "${checkId}"`;
  const add = (code: ConsumerReportIssue['code'], file: string, message: string): void => {
    issues.push({ code, file, message: `${file}: ${message}` });
  };
  const mismatch = (message: string): void => add('CONSUMER_REPORT_BINDING_MISMATCH', reportPath, message);
  const invalid = (message: string): void => add('CONSUMER_REPORT_INVALID', reportPath, message);
  const unsupported = (message: string): void => add('CONSUMER_REPORT_UNSUPPORTED', reportPath, message);

  // 1. The reference itself: repository, command, and a restricted, hash-bound artifact.
  if (reference.repository !== CONSUMER_REPOSITORY) {
    add('CONSUMER_REPORT_BINDING_MISMATCH', at, `${where} references the consumer repository "${reference.repository}"; only "${CONSUMER_REPOSITORY}" produces consumer checks.`);
  }
  const expectedCommand = consumerVerificationCommand(input.locale, input.id, checkId);
  if (reference.command !== expectedCommand) {
    add('CONSUMER_REPORT_BINDING_MISMATCH', at, `${where} records the command "${reference.command}", not the consumer verification command "${expectedCommand}". An arbitrary command never establishes a consumer check.`);
  }
  const resolved = resolvePublicationArtifact(reference.report, input.locale, {}, input.artifacts);
  switch (resolved.status) {
    case 'path-not-allowed':
      add('PUBLICATION_ARTIFACT_INVALID', at, `${where} references the report "${reportPath}", which ${resolved.problem}. Reports must be regular files under ${publicationArtifactsPrefix(input.locale)}.`);
      return issues;
    case 'missing':
      add('PUBLICATION_ARTIFACT_INVALID', at, `${where} references the report ${reportPath}, which does not exist as a regular file (symbolic links are never read). A missing report fails the check.`);
      return issues;
    case 'hash-mismatch':
      add('PUBLICATION_ARTIFACT_HASH_MISMATCH', at, `${where} binds the report ${reportPath} to ${reference.report.hash}, but its bytes hash to ${resolved.actualHash}. A report cannot change after it is referenced.`);
      return issues;
    case 'resolved':
      break;
  }
  const { bytes } = resolved;

  // 2. The report: strict UTF-8 JSON, a supported version, the schema.
  const text = strictUtf8(bytes, false);
  let data: unknown;
  try {
    if (text === undefined) throw new SyntaxError('not UTF-8');
    data = JSON.parse(text);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    invalid('is not valid UTF-8 JSON.');
    return issues;
  }
  const version = typeof data === 'object' && data !== null ? (data as { reportVersion?: unknown }).reportVersion : undefined;
  if (!SUPPORTED_CONSUMER_REPORT_VERSIONS.includes(version as number)) {
    unsupported(`reportVersion ${JSON.stringify(version)} is not supported. Supported report versions: ${SUPPORTED_CONSUMER_REPORT_VERSIONS.join(', ')}. It was not interpreted further.`);
    return issues;
  }
  const problems = input.reportSchemaProblems(data);
  if (problems.length > 0) {
    for (const problem of problems) invalid(`${problem}. Satisfy #/$defs/consumerVerificationReport in curriculum/schema/localization.schema.json.`);
    return issues;
  }
  const report = data as ConsumerVerificationReport;

  // 3. Bindings: check, repositories, commits, module, hashes, command, time.
  if (report.checkId !== checkId) mismatch(`checkId "${report.checkId}" does not match ${where} that references it.`);
  if (report.producer.repository !== PRODUCER_REPOSITORY) mismatch(`producer.repository "${report.producer.repository}" is not "${PRODUCER_REPOSITORY}".`);
  if (report.consumer.repository !== CONSUMER_REPOSITORY) mismatch(`consumer.repository "${report.consumer.repository}" is not "${CONSUMER_REPOSITORY}".`);
  if (report.consumer.commit !== reference.commit) mismatch(`consumer.commit ${report.consumer.commit} does not match the commit ${reference.commit} of ${where}.`);
  if (report.module.locale !== input.locale || report.module.id !== input.id) {
    mismatch(`module ${report.module.locale}/${report.module.id} does not match the evidence (${input.locale}/${input.id}).`);
  }
  if (report.sourceHash !== input.sourceHash || report.translationHash !== input.translationHash) {
    mismatch(`is bound to (${report.sourceHash}, ${report.translationHash}), not to the evidence binding (${input.sourceHash}, ${input.translationHash}). A report covers exactly the bound files.`);
  }
  if (report.command.text !== expectedCommand) mismatch(`command "${report.command.text}" is not the consumer verification command "${expectedCommand}".`);
  if (report.generatedAt !== input.performedAt) mismatch(`generatedAt ${report.generatedAt} does not equal performedAt ${input.performedAt} of ${where}.`);

  // 4. The producer commit: the bound files must exist there with exactly the bound hashes.
  if (input.readProducerFile === undefined) {
    mismatch(`producer.commit ${report.producer.commit} cannot be verified because no producer Git history is available. The binding fails closed.`);
  } else {
    for (const [label, path, expected] of [['English', input.englishPath, input.sourceHash], ['translated', input.translationPath, input.translationHash]] as const) {
      const content = input.readProducerFile(report.producer.commit, path);
      const decoded = content === undefined ? undefined : strictUtf8(content, true);
      if (decoded === undefined) {
        mismatch(`producer.commit ${report.producer.commit} does not exist in this repository or does not contain the ${label} Markdown ${path} as UTF-8 text.`);
      } else if (textHash(decoded) !== expected) {
        mismatch(`the ${label} Markdown ${path} at producer.commit ${report.producer.commit} hashes to ${textHash(decoded)}, not to the bound ${expected}. The consumer checked other content.`);
      }
    }
  }

  // 5. Declared support (a claim, checked for completeness only).
  const supports: [string, number[], number][] = [
    ['gateRevisions', report.supported.gateRevisions, input.gateRevision],
    ['evidenceVersions', report.supported.evidenceVersions, input.evidenceVersion],
    ['localizationVersions', report.supported.localizationVersions, input.localizationVersion],
  ];
  for (const [field, values, required] of supports) {
    if (!values.includes(required)) unsupported(`supported.${field} [${values.join(', ')}] does not include ${required}, which this publication requires.`);
  }

  // 6. Hash vectors: exactly the shared set, each recomputed with the producer's algorithm.
  const reported = new Map<string, ConsumerVerificationReport['hashVectors'][number]>();
  for (const vector of report.hashVectors) {
    if (reported.has(vector.vectorId)) invalid(`hash vector "${vector.vectorId}" is listed more than once.`);
    reported.set(vector.vectorId, vector);
  }
  const known = new Set(LOCALIZATION_HASH_VECTORS.map(({ vectorId }) => vectorId));
  for (const vectorId of reported.keys()) if (!known.has(vectorId)) invalid(`hash vector "${vectorId}" is not a shared localization hash vector.`);
  for (const { vectorId, input: vectorInput } of LOCALIZATION_HASH_VECTORS) {
    const vector = reported.get(vectorId);
    if (vector === undefined) {
      invalid(`hash vector "${vectorId}" is missing; every shared vector must be verified.`);
      continue;
    }
    if (vector.inputBase64 !== Buffer.from(vectorInput, 'utf8').toString('base64')) invalid(`hash vector "${vectorId}" records a different input than the shared vector.`);
    const expected = textHash(vectorInput);
    if (vector.hash !== expected) invalid(`hash vector "${vectorId}" reports ${vector.hash}; the producer's canonical algorithm gives ${expected}.`);
  }

  // 7. Rendered anchors (section 14): the IDs must be exactly the consumer-rendered lesson body, the
  // module H1 excluded, and every required target must identify the heading it targets.
  if (checkId === 'consumer-rendered-anchors') {
    const rendered = report.renderedHeadingIds ?? [];
    if (input.translatedContent === undefined) {
      invalid('the bound translation could not be read, so the required anchor targets cannot be recomputed.');
    } else {
      const { headings: expected, h1Count, unsupported } = consumerRenderedHeadings(input.translatedContent);
      const markdownHeadings = expected.length + h1Count;
      if (h1Count !== 1) {
        invalid(`the bound translation has ${h1Count} level-1 headings; the consumer removes exactly one module H1, so the rendered headings cannot be recomputed.`);
      }
      // Fail closed where the renderer's output is not predicted exactly: never guess an ID.
      const forms: Record<UnsupportedHeadingLine['form'], string> = {
        'line-terminator': 'a carriage return without a line feed, or a Unicode line or paragraph separator, where the renderer may start a new line',
        'setext-underline': 'a setext underline, which can make the line above it a heading',
        'container-heading': 'a heading inside a block quote or list item',
        'indented-heading': 'an indented heading, which is a heading inside a list item and code elsewhere',
        'container-fence': 'a code fence that is indented or inside a block quote or list item, which the renderer may close where that container ends (refused by policy)',
      };
      for (const { line, form } of unsupported) {
        invalid(`line ${line} of the bound translation has ${forms[form]}; the rendered heading set cannot be recomputed. ${form === 'container-fence' ? 'Start the fence in column 0, outside any block quote or list item.' : 'Use a top-level ATX heading or plain text.'}`);
      }
      for (const heading of expected) {
        if (!heading.predictable) {
          invalid(`the heading on line ${heading.line} uses Markdown whose rendered ID is not reproduced exactly (an unsupported character reference, strikethrough or tilde, a bare URL, a control character, or a character the renderer's slugger treats differently), so its rendered ID cannot be recomputed. Use plain heading text.`);
        }
      }
      if (rendered.length !== expected.length) {
        invalid(`renderedHeadingIds has ${rendered.length} entries, but the consumer renders ${expected.length} headings of the bound translation (${markdownHeadings} Markdown headings without the module H1, which the consumer removes).`);
      }
      const seen = new Set<string>();
      for (const headingId of rendered) {
        if (headingId === '' || seen.has(headingId)) invalid(`renderedHeadingIds contains an empty or repeated ID "${headingId}"; rendered IDs are unique.`);
        seen.add(headingId);
      }
      for (let index = 0; index < Math.max(rendered.length, expected.length); index += 1) {
        const actual = rendered[index];
        const heading = expected[index];
        if (heading === undefined) {
          invalid(`renderedHeadingIds[${index}] "${actual}" has no rendered heading of the bound translation; a fabricated ID never satisfies the check.`);
        } else if (actual === undefined) {
          invalid(`renderedHeadingIds has no entry ${index} for the heading on line ${heading.line}${heading.predictable ? `, which the consumer renders as "${heading.id}"` : ''}.`);
        } else if (heading.predictable && actual !== heading.id) {
          invalid(`renderedHeadingIds[${index}] is "${actual}", but the heading on line ${heading.line} renders as "${heading.id}".`);
        }
      }
      if (input.headingMapping === undefined) invalid('the objectives and completion-criteria headings could not be mapped, so their anchors cannot be verified.');
      const anchors = parseMarkdown(input.translatedContent).anchors;
      const byLine = new Map(expected.map((heading) => [heading.line, heading]));
      for (const target of requiredAnchorTargets(input.translatedContent, input.headingMapping)) {
        if (!seen.has(target)) {
          invalid(`the anchor target "#${target}" of the bound translation is not among the rendered heading IDs.`);
          continue;
        }
        // The producer resolves a target to one heading by its line-based anchor; the consumer must
        // render that same heading with that ID, or the link would land elsewhere or nowhere.
        const lines = anchors.get(target) ?? [];
        if (lines.length !== 1) {
          invalid(`the anchor target "#${target}" identifies ${lines.length} headings of the bound translation, so its rendered heading cannot be determined.`);
          continue;
        }
        const heading = byLine.get(lines[0]!);
        if (heading === undefined) {
          invalid(`the anchor target "#${target}" identifies the module H1 on line ${lines[0]}, which the consumer removes; no rendered heading has that ID.`);
        } else if (!heading.predictable) {
          invalid(`the anchor target "#${target}" identifies the heading on line ${lines[0]}, whose rendered ID cannot be recomputed.`);
        } else if (heading.id !== target) {
          const collision = renderedSlug(renderedHeadingText(heading.text).text) === target;
          invalid(`the anchor target "#${target}" identifies the heading on line ${lines[0]}, which the consumer renders as "${heading.id}" because of ${collision ? 'a heading-slug collision' : 'the renderer\'s inline Markdown normalization'}.`);
        }
      }
    }
  }
  return issues;
}
