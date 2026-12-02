import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { moduleSourceHash, moduleTranslationHash } from '../../scripts/localization-hash.js';

// Materialization of the publication contract conformance scenarios
// (tests/fixtures/publication-conformance.v1.json; curriculum contract, "Publication contract
// conformance"). This file turns one declarative scenario into the exact file contents to write; it
// validates nothing itself. The steps are those the contract defines, so that the consumer can
// reproduce them independently: (1) apply the scenario's before-binding operations, (2) resolve the
// tokens, (3) bind every hash reference to the serialized bytes of the file it names, (4) apply the
// after-binding operations without rebinding. Malformed fixture input is a fixture error, never skipped:
// an operation stage other than `after-binding` (or a stage on a fixture's own operations, which always
// run before binding) and a `{{…}}` token left in any written file both throw.

/* eslint-disable @typescript-eslint/no-explicit-any */
type Json = any;

export const CONFORMANCE_FIXTURE = new URL('../fixtures/publication-conformance.v1.json', import.meta.url);

export type Decision = 'publishable' | 'not-publishable';
export interface Expectation { decision: Decision; categories: string[]; basis?: string }
export interface Operation {
  op: 'set' | 'remove' | 'append' | 'copy' | 'replace';
  target: string;
  pointer?: string;
  value?: Json;
  from?: string;
  to?: string;
  stage?: 'after-binding';
}
export interface Scenario {
  id: string;
  area: string;
  rule: string;
  fixture: string;
  description: string;
  ops: Operation[];
  expect: Expectation;
  contexts?: Record<string, Expectation>;
  unbound?: string[];
  contentBinding?: 'original';
  producerCommit?: 'absent' | 'other-translation';
  trustBoundary?: string;
  source?: string;
}
/**
 * A base fixture names its documents; an extending fixture applies `ops` (before binding) to the files
 * of the fixture it extends and inherits its report paths.
 */
export interface FixtureDefinition {
  extends?: string;
  description?: string;
  ops?: Operation[];
  gateRevision?: number;
  overlay?: string;
  evidence?: string;
  baseline?: string;
  reports?: Record<string, { path: string; document: string }>;
  artifacts?: Record<string, string>;
}
export interface Conformance {
  conformanceVersion: number;
  module: {
    locale: string;
    id: string;
    competency: Json;
    paths: { english: string; translation: string; overlay: string; evidence: string; baseline: string };
  };
  contexts: Record<string, { executedBy: string; description: string }>;
  executedContexts: string[];
  headingVectors: { path: string; vectorsVersion: number; cases: number; sha256: string };
  categories: Record<string, { producerCodes: string[]; description: string; fallback?: boolean }>;
  documents: Record<string, Json>;
  fixtures: Record<string, FixtureDefinition>;
  scenarios: Scenario[];
}

export const loadConformance = (): { bytes: Buffer; data: Conformance } => {
  const bytes = readFileSync(CONFORMANCE_FIXTURE);
  return { bytes, data: JSON.parse(bytes.toString('utf8')) as Conformance };
};

/** A runner without producer Git history resolves `{{producerCommit}}` to this value. */
export const NO_HISTORY_PRODUCER_COMMIT = '1'.repeat(40);
/** The line a runner appends to the translation it commits for `producerCommit: other-translation`. */
export const OTHER_TRANSLATION_SUFFIX = 'Conteúdo diferente.\n';

/** Operation stages the materialization defines; an operation without a stage runs before binding. */
export const OPERATION_STAGES: readonly string[] = ['after-binding'];
/** A template token; none may remain in a written file once the tokens of step 2 are resolved. */
const TOKEN = /\{\{[^}]*\}\}/;

export const serialize = (value: Json): string => (typeof value === 'string' ? value : `${JSON.stringify(value, null, 2)}\n`);
export const bytesHash = (text: string): string => `sha256:${createHash('sha256').update(Buffer.from(text, 'utf8')).digest('hex')}`;
const clone = <T>(value: T): T => structuredClone(value);

function parsePointer(pointer: string): string[] {
  if (!pointer.startsWith('/')) throw new Error(`Invalid JSON pointer "${pointer}".`);
  return pointer.slice(1).split('/').map((part) => part.replaceAll('~1', '/').replaceAll('~0', '~'));
}
function parentOf(root: Json, pointer: string): { parent: Json; key: string } {
  const parts = parsePointer(pointer);
  const key = parts.pop()!;
  let parent = root;
  for (const part of parts) {
    if (parent === null || typeof parent !== 'object' || !(part in parent)) throw new Error(`JSON pointer ${pointer} does not resolve.`);
    parent = parent[part];
  }
  if (parent === null || typeof parent !== 'object') throw new Error(`JSON pointer ${pointer} does not resolve.`);
  return { parent, key };
}

/** The definition that declares a fixture's documents: the fixture itself, or the base it extends. */
export function baseFixture(c: Conformance, name: string): FixtureDefinition {
  const f = c.fixtures[name];
  if (f === undefined) throw new Error(`Unknown fixture ${name}.`);
  return f.extends === undefined ? f : baseFixture(c, f.extends);
}

/** The fixture's files before binding, keyed by target (`english`, `evidence`, `report:<checkId>`, `artifact:<path>`…). */
function initialTargets(c: Conformance, name: string): Map<string, Json> {
  const f = c.fixtures[name];
  if (f === undefined) throw new Error(`Unknown fixture ${name}.`);
  if (f.extends !== undefined) {
    const targets = initialTargets(c, f.extends);
    for (const [index, op] of (f.ops ?? []).entries()) {
      if (op.stage !== undefined) throw new Error(`Fixture ${name} operation ${index}: fixture operations run before binding and have no stage (found ${JSON.stringify(op.stage)}).`);
      apply(targets, c, op);
    }
    return targets;
  }
  const doc = (name: string): Json => {
    if (!(name in c.documents)) throw new Error(`Unknown document ${name}.`);
    return clone(c.documents[name]);
  };
  const targets = new Map<string, Json>([
    ['english', doc('english')], ['translation', doc('translation')], ['overlay', doc(f.overlay!)], ['evidence', doc(f.evidence!)],
  ]);
  if (f.baseline !== undefined) targets.set('baseline', doc(f.baseline));
  for (const [checkId, { document }] of Object.entries(f.reports ?? {})) targets.set(`report:${checkId}`, doc(document));
  for (const [path, document] of Object.entries(f.artifacts ?? {})) targets.set(`artifact:${path}`, doc(document));
  return targets;
}

function apply(targets: Map<string, Json>, c: Conformance, op: Operation): void {
  const current = targets.get(op.target);
  switch (op.op) {
    case 'set':
      if (op.pointer === undefined || op.pointer === '') { targets.set(op.target, clone(op.value)); return; }
      if (current === undefined) throw new Error(`set: no target ${op.target}.`);
      { const { parent, key } = parentOf(current, op.pointer); parent[key] = clone(op.value); }
      return;
    case 'remove':
      if (op.pointer === undefined) { if (!targets.delete(op.target)) throw new Error(`remove: no target ${op.target}.`); return; }
      if (current === undefined) throw new Error(`remove: no target ${op.target}.`);
      {
        const { parent, key } = parentOf(current, op.pointer);
        if (!(key in parent)) throw new Error(`remove: ${op.pointer} does not exist in ${op.target}.`);
        if (Array.isArray(parent)) parent.splice(Number(key), 1); else delete parent[key];
      }
      return;
    case 'append': {
      if (current === undefined) throw new Error(`append: no target ${op.target}.`);
      const { parent, key } = parentOf(current, op.pointer!);
      if (!Array.isArray(parent[key])) throw new Error(`append: ${op.pointer} is not an array in ${op.target}.`);
      parent[key].push(clone(op.value));
      return;
    }
    case 'copy': {
      const source = op.from!.startsWith('document:') ? c.documents[op.from!.slice('document:'.length)] : targets.get(op.from!);
      if (source === undefined) throw new Error(`copy: no source ${op.from}.`);
      targets.set(op.target, clone(source));
      return;
    }
    case 'replace': {
      if (typeof current !== 'string') throw new Error(`replace: ${op.target} is not a text file.`);
      const occurrences = current.split(op.from!).length - 1;
      if (occurrences !== 1) throw new Error(`replace: "${op.from}" occurs ${occurrences} times in ${op.target}; exactly one is required.`);
      targets.set(op.target, current.replace(op.from!, () => op.to!));
      return;
    }
    default:
      throw new Error(`Unknown operation ${(op as Operation).op}.`);
  }
}

function replaceTokens(node: Json, tokens: Record<string, string>): Json {
  if (typeof node === 'string') return tokens[node] ?? node;
  if (Array.isArray(node)) return node.map((item) => replaceTokens(item, tokens));
  if (node !== null && typeof node === 'object') return Object.fromEntries(Object.entries(node).map(([key, value]) => [key, replaceTokens(value, tokens)]));
  return node;
}

export interface ScenarioFiles {
  /** Repository path to exact file text; a path absent from the map is not written. */
  files: Map<string, string>;
  english: string;
  translation: string;
}

export interface Prepared {
  /** Final English and translated Markdown: the Git commit of the producer content is made from these. */
  english: string;
  translation: string;
  /** Finish the scenario once the producer commit is known. */
  finish(producerCommit: string): ScenarioFiles;
}

/** Steps 1 and 2 of the materialization; `finish` performs token resolution, binding and step 4. */
export function prepareScenario(c: Conformance, s: Scenario): Prepared {
  if (c.fixtures[s.fixture] === undefined) throw new Error(`Scenario ${s.id} names unknown fixture ${s.fixture}.`);
  // Every stage is checked before any operation runs: an operation with an unknown stage is never skipped.
  for (const [index, op] of s.ops.entries()) {
    if (op.stage !== undefined && !OPERATION_STAGES.includes(op.stage)) {
      throw new Error(`Scenario ${s.id} operation ${index}: unknown stage ${JSON.stringify(op.stage)}.`);
    }
  }
  const targets = initialTargets(c, s.fixture);
  for (const op of s.ops.filter(({ stage }) => stage === undefined)) apply(targets, c, op);
  const english = targets.get('english') as string;
  const translation = targets.get('translation') as string;
  if (typeof english !== 'string' || typeof translation !== 'string') throw new Error(`Scenario ${s.id} removes the English or translated Markdown.`);
  return {
    english, translation,
    finish(producerCommit) {
      const original = s.contentBinding === 'original';
      const tokens = {
        '{{sourceHash}}': moduleSourceHash(original ? c.documents.english : english),
        '{{translationHash}}': moduleTranslationHash(original ? c.documents.translation : translation),
        '{{producerCommit}}': producerCommit,
      };
      for (const [target, value] of targets) if (typeof value !== 'string') targets.set(target, replaceTokens(value, tokens));

      const pathOf = (target: string): string | undefined => {
        if (target === 'evidence') return c.module.paths.evidence;
        if (target.startsWith('artifact:')) return target.slice('artifact:'.length);
        if (target.startsWith('report:')) return baseFixture(c, s.fixture).reports?.[target.slice('report:'.length)]?.path;
        return undefined;
      };
      const bindable = new Map<string, string>();
      for (const target of targets.keys()) {
        const path = pathOf(target);
        if (path !== undefined) bindable.set(path, target);
      }
      const unbound = new Set(s.unbound ?? []);
      const texts = new Map<string, string>();
      const inProgress = new Set<string>();
      const textOf = (target: string): string => {
        if (!texts.has(target)) {
          if (inProgress.has(target)) throw new Error(`Scenario ${s.id}: cyclic hash reference through ${target}.`);
          inProgress.add(target);
          bind(targets.get(target));
          inProgress.delete(target);
          texts.set(target, serialize(targets.get(target)));
        }
        return texts.get(target)!;
      };
      function bind(node: Json): void {
        if (Array.isArray(node)) { for (const item of node) bind(item); return; }
        if (node === null || typeof node !== 'object') return;
        const target = typeof node.path === 'string' && typeof node.hash === 'string' ? bindable.get(node.path) : undefined;
        if (target !== undefined && !unbound.has(target)) node.hash = bytesHash(textOf(target));
        for (const value of Object.values(node)) bind(value);
      }
      for (const target of targets.keys()) textOf(target);

      for (const op of s.ops.filter(({ stage }) => stage === 'after-binding')) {
        apply(targets, c, op);
        texts.set(op.target, serialize(targets.get(op.target)));
      }

      const files = new Map<string, string>();
      const fixed: Record<string, string> = {
        english: c.module.paths.english, translation: c.module.paths.translation, overlay: c.module.paths.overlay, baseline: c.module.paths.baseline,
      };
      for (const target of targets.keys()) {
        const path = fixed[target] ?? pathOf(target);
        if (path === undefined) throw new Error(`Scenario ${s.id}: unknown target ${target}.`);
        const text = texts.get(target)!;
        const token = TOKEN.exec(text);
        if (token !== null) throw new Error(`Scenario ${s.id}: unresolved token ${token[0]} in ${target}.`);
        files.set(path, text);
      }
      return { files, english, translation };
    },
  };
}
