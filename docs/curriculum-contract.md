# Curriculum contract and validation

The Roadmap owns the canonical curriculum. C01 validates JSON structure; C02 adds identifier, reference, and prerequisite-graph validation for the complete catalog. C06 adds the production manifest and Foundations track, an in-memory catalog loader, content-reference validation for Markdown paths, anchors, and internal links, and one command that applies all of these to the real curriculum. Nothing here synchronizes repositories, renders content, fetches external URLs, or evaluates learner progress. The C01 and C02 APIs and the schema remain unchanged.

## Localization overlays

The structural contract below is English-only and stays at `schemaVersion` 1; `curriculum.schema.json` and the canonical records are unchanged. Translations are separate overlays with their own schema and version, described in [ADR 0001](adr/0001-curriculum-localization-overlays.md) and under [Localization overlay contract](#localization-overlay-contract). The infrastructure (schema, loader, validator, hash and tests) is implemented; the first reviewed `pt-BR` overlays (three competencies and the Foundations track) are included. Module overlays (complete translated Markdown modules) are supported by the contract as an additive extension of `localizationVersion` 1; six machine-assisted `pt-BR` draft module overlays (one per Foundations module) now exist, together with three draft competency overlays for the three newer competencies; all remain `draft`, none is reviewed or publishable, and English stays canonical. `localizationVersion` 2 adds an optional, hash-bound [publication record](#module-publication-records-localizationversion-2) for module overlays (ADR 0001, Amendment 2); the producer-side schema, validator and synthetic tests are implemented, but **no real publication record or evidence exists and no real translation has been approved for publication**. The Skill Tree consumer also implements `localizationVersion` 2 and gate revisions 1 and 2; [ADR 0001, Current implementation status](adr/0001-curriculum-localization-overlays.md#current-implementation-status-task-l04-d9c-b7-a) summarizes what is implemented, tested locally, operationally verified and authorized in both repositories.

## Run the checks

Use Node.js 24.x and npm 11.x. The recorded package manager is npm 11.3.0. From this repository:

```sh
npm ci
npm test
npm run typecheck
npm run validate:curriculum
```

`npm test` runs Vitest once. `npm run typecheck` checks TypeScript without generating compiled files. `npm run validate:curriculum` validates the actual production curriculum, as described under [Repository validation command](#repository-validation-command). Dependencies are exact in `package.json`, with transitive versions and integrity hashes in `package-lock.json`. Installation requires registry access or a populated npm cache; the tests themselves require no network access or sibling repository.

The initial verification used Node.js 24.2.0 and npm 11.3.0. It used a previously populated npm cache because live registry access was unavailable. Direct dependency metadata, engine requirements, upstream repository URLs, and cached package integrity were checked before installation. This is not a claim of a live vulnerability audit or verification of every upstream release signature.

| Development dependency | Exact version | Purpose |
| --- | --- | --- |
| Ajv | 8.20.0 | Compile the local Draft 2020-12 schema and validate input |
| Vitest | 5.1.0 | Run structural and semantic contract tests in Node |
| TypeScript | 6.0.3 | Check the validation utility and tests in strict mode |
| @types/node | 24.13.2 | Supply Node.js API types for the toolchain |

Vite is a required peer of Vitest and is resolved through the lockfile. No browser runner, UI framework, schema conversion library, or additional format plugin is installed directly. The root package is marked private to prevent accidental npm publication; this does not decide repository visibility or licensing.

## Canonical schema and document shape

[The schema](../curriculum/schema/curriculum.schema.json) uses JSON Schema Draft 2020-12. It contains reusable `$defs` for identifiers, text, manifest, content references, competencies, and tracks. It is the single structural specification; the TypeScript utility does not maintain a second field model.

The structural catalog has exactly three required top-level properties:

```json
{
  "manifest": {
    "schemaVersion": 1,
    "curriculumVersion": "0.1.0"
  },
  "competencies": [],
  "tracks": []
}
```

An empty catalog is structurally valid. It is not a complete learning product. A declared track must contain at least one competency ID. The three-competency delivery requirement is a product acceptance criterion, not a schema restriction.

The authoring layout uses a manifest, one JSON file per competency, and one JSON file per track under `curriculum/manifest.json`, `curriculum/competencies/`, and `curriculum/tracks/`. Production content currently includes [terminal file operations](modules/terminal-file-operations.md), [local access and secrets](modules/local-access-and-secrets.md), [Git change management](modules/git-change-management.md), [shell script automation](modules/shell-script-automation.md), [local processes and logs](modules/process-and-log-inspection.md), and [network connectivity diagnosis](modules/network-connectivity-basics.md), with their respective [terminal metadata](../curriculum/competencies/terminal-file-operations.json), [access metadata](../curriculum/competencies/local-access-and-secrets.json), [Git metadata](../curriculum/competencies/git-change-management.json), [scripting metadata](../curriculum/competencies/shell-script-automation.json), [process metadata](../curriculum/competencies/process-and-log-inspection.json), and [network metadata](../curriculum/competencies/network-connectivity-basics.json). The production [manifest](../curriculum/manifest.json) declares curriculum version `0.4.9`, and the [Foundations track](../curriculum/tracks/foundations.json) lists the six competencies; the [Foundations learning path](learning-paths/foundations.md) is its human-readable navigation page. The aggregate catalog is built in memory, as described under [Production catalog and aggregation](#production-catalog-and-aggregation). The [authoring guide](curriculum-authoring-guide.md) explains content conventions and checks for these records; the existing test fixtures remain synthetic. Each module's verification status records which laboratory execution has taken place.

### Manifest

| Required field | Rule |
| --- | --- |
| `schemaVersion` | Integer equal to `1`; other values are unsupported |
| `curriculumVersion` | Three nonnegative integers separated by dots, without leading zeros: `MAJOR.MINOR.PATCH` |

Prerelease/build suffixes are outside the initial curriculum release format. The release policy is patch for editorial fixes, minor for compatible additions, and major for incompatible curriculum changes. A change to accepted structural rules requires an explicit schema-version review; consumers must not assume a new version is supported. These rules apply even during the initial `0.x` editions.

The validator checks version structure, not whether a particular editorial change deserves a release increment. A future importer records `sourceRevision` from the actual checkout outside the author-maintained manifest. Progress `storageVersion` belongs to the application and is not part of this schema.

### Competency

| Required field | Rule |
| --- | --- |
| `id` | Stable lowercase kebab-case identifier, starting with a letter; subsequent segments may contain lowercase ASCII letters and digits |
| `title` | Nonempty text containing at least one non-whitespace character |
| `summary` | Nonempty text containing at least one non-whitespace character; short discovery description, not a duplicate lesson |
| `level` | `foundations`, `junior`, `mid-level`, `senior`, or `specialist` |
| `assessmentRevision` | Integer greater than or equal to `1` |
| `prerequisites` | Array of identifiers; an empty array describes a root |
| `content` | Markdown reference object described below |

Identifiers remain stable when titles change. Levels describe educational scope, not professional certification. Prerequisites use AND semantics: a learner must satisfy every required prerequisite. This validator only checks the array and identifier syntax; it does not implement that progression behavior.

Increment `assessmentRevision` when objectives, required evidence, or mandatory prerequisites change. Editorial changes alone do not require an assessment revision. This policy is documented here, but comparison with previous revisions and progress reconciliation are not implemented.

### Content reference

| Required field | Rule |
| --- | --- |
| `path` | Relative `.md` path under `docs/modules/`; lowercase kebab-case directory and filename segments, optionally nested |
| `objectivesAnchor` | Identifier syntax, without a leading `#` |
| `completionCriteriaAnchor` | Identifier syntax, without a leading `#` |

For example, `docs/modules/fixture-root.md` and `docs/modules/example/fixture-root.md` have valid syntax. Absolute paths, `..` segments, backslashes, URL schemes, encoded path segments, and trailing newlines do not. Syntax checks do not prove filesystem containment, symlink safety, file existence, or anchor existence. [Content-reference validation](#content-reference-validation) establishes those for this repository; a consumer must still perform its own checks on whatever copy it imports.

Learning objectives, laboratories, challenges, assessments, and evidence criteria remain canonical Markdown. References do not duplicate their prose in metadata or UI components. The fixtures deliberately reference nonexistent synthetic module paths.

### Track

| Required field | Rule |
| --- | --- |
| `id` | Same stable identifier syntax as competencies |
| `title` | Nonempty, non-whitespace-only text |
| `competencyIds` | Nonempty array of identifiers |

Track files own membership. Competency records do not repeat a `tracks` field. A competency may be reused across tracks without creating another educational definition. Track ordering does not introduce prerequisites: `competencyIds` order is a suggested learning order that consumers may present, and only `prerequisites` restrict progression.

Unknown properties are rejected at every object boundary: catalog, manifest, competency, content reference, and track. No input is trimmed, coerced, defaulted, or stripped of extra fields.

## Structural validation API and diagnostics

`validateCurriculum(input: unknown)` in [the utility](../scripts/validate-curriculum.ts) accepts already parsed JSON. It returns either:

```json
{ "valid": true, "errors": [] }
```

or a result such as:

```json
{
  "valid": false,
  "errors": [
    {
      "path": "/competencies/0/title",
      "keyword": "required",
      "message": "must have required property 'title'"
    }
  ]
}
```

Paths use JSON Pointer; an empty path denotes the document root. Missing and extra properties are included in the diagnostic path. Property names are escaped correctly. Diagnostics include the violated rule and a message, not the entire input or its values. One invalid field may violate more than one structural rule.

The function compiles the trusted local schema once and copies diagnostics into each result so later calls do not replace earlier errors. It does not fetch remote schemas or accept an input-supplied schema. JSON parsing and file discovery are caller responsibilities. A malformed trusted schema fails during module initialization instead of silently accepting data.

## Fixtures and test boundaries

[The valid fixture](../tests/fixtures/curriculum.valid.json) contains a synthetic root, a synthetic dependent, and one synthetic path. These are not learning modules or an approval of production competency scope.

[The negative cases](../tests/fixtures/curriculum.invalid.json) each describe one set/remove operation against a fresh copy of the valid fixture, with an expected diagnostic path and keyword. This avoids repeating full catalogs or introducing unrelated faults into one case. Tests assert rejection for the intended reason and verify that validation leaves the input unchanged.

Other tests cover all five levels, an empty catalog, non-object input, escaped diagnostic paths, and diagnostics retained across calls.

The structural API deliberately accepts structurally valid records even when their relationships are invalid. Call the semantic entry point below when checking a full catalog. Neither entry point establishes pedagogical quality, checks real files/anchors, implements synchronization, or awards learner completion.

## Semantic validation API and diagnostics

`validateCurriculumSemantics(input: unknown)` in [the semantic validator](../scripts/validate-curriculum-semantics.ts) first calls the unchanged structural validator. If structure is invalid, it returns `{ valid: false, stage: "structural", errors }` with the original C01 diagnostics and does not traverse the graph.

For a structurally valid catalog it checks every competency and track, including competencies absent from all learning paths. There is no selected-track parameter and no dependency on the frontend, DOM, browser storage, or a sibling repository. The internal TypeScript relation projection is used only after schema validation; it does not replace the canonical contract.

On success it returns `{ valid: true, errors: [] }`. Semantic failures return `{ valid: false, stage: "semantic", errors }`. Every semantic issue contains:

- `code`: a stable machine-readable identifier listed below.
- `entityType`: `competency` or `track`.
- `entityId`: the affected competency or track ID.
- `referenceId`: the repeated ID, missing target, self-reference, or target of a cycle-closing edge.
- `path`: a JSON Pointer to the affected field or reference.
- `message`: an English explanation with a corrective action, without lesson text or full curriculum objects.

Duplicate issues also include `relatedPath` pointing to the first occurrence. Cycle issues include `cycle`, a closed path with its first ID repeated at the end.

| Code | Rejected condition |
| --- | --- |
| `DUPLICATE_COMPETENCY_ID` | A competency ID occurs more than once |
| `DUPLICATE_TRACK_ID` | A track ID occurs more than once |
| `DUPLICATE_PREREQUISITE` | The same prerequisite is repeated within one competency |
| `DUPLICATE_TRACK_MEMBERSHIP` | The same competency is repeated within one track |
| `UNKNOWN_PREREQUISITE` | A prerequisite ID does not exist in the competency catalog |
| `UNKNOWN_TRACK_COMPETENCY` | A track member ID does not exist in the competency catalog |
| `SELF_PREREQUISITE` | A competency requires itself; `cycle` is `[id, id]` |
| `DEPENDENCY_CYCLE` | A chain of prerequisites leads back to an active ancestor |

Competency IDs and track IDs have separate uniqueness scopes. Reusing a competency in several tracks is valid; repeating it within one track is not. Shared prerequisites, diamonds, and cross-track dependencies are valid. A prerequisite does not need membership in the current track, or in any track. An empty catalog remains valid for both validators.

### Cycle paths and incomplete references

Cycle paths follow stored dependency direction: each competency requires the next. This is the reverse of the prerequisite-to-dependent arrows normally used in teaching diagrams. For `a` requiring `b` and `b` requiring `a`, the diagnostic is:

```json
{
  "code": "DEPENDENCY_CYCLE",
  "entityType": "competency",
  "entityId": "b",
  "referenceId": "a",
  "path": "/competencies/1/prerequisites/0",
  "cycle": ["a", "b", "a"],
  "message": "Prerequisite cycle detected: a -> b -> a. Remove or revise a prerequisite in this cycle."
}
```

Duplicate identifiers and references are diagnosed before cycle traversal. Duplicate competency definitions are never silently overwritten or selected as authoritative. Ambiguous competency IDs and edges targeting them are omitted from cycle traversal; unknown references are also omitted after being reported. Repeated edges are traversed once. Self-edges receive their dedicated diagnostic and are not reported a second time as a general cycle.

The catalog still fails validation for those errors, and independent unambiguous components are checked for cycles in the same call. Fix ambiguous IDs and missing references and rerun validation to obtain complete diagnostics for the corrected graph.

Cycle detection uses iterative depth-first traversal across all components. It reports a complete witness for each encountered edge to an active ancestor, without including acyclic prefixes or claiming to enumerate every possible simple cycle. It uses linear graph traversal work plus the cost of constructing the reported cycle paths, and does not depend on the JavaScript recursion limit.

### Determinism and tests

Results are deterministic for the same ordered input. Diagnostic order is competency ID duplicates, track ID duplicates, prerequisite issues, track membership issues, then cycle witnesses. Within these stages, catalog/reference order determines traversal and output order. Reordering arrays can change diagnostic paths and the chosen cycle witness; it cannot turn an invalid graph into a valid graph.

The validators do not mutate the input or retain semantic traversal state between calls. [Semantic tests](../tests/semantics.test.ts) build fresh synthetic catalogs independently for each case. They cover roots, chains, diamonds, shared prerequisites and membership, cross-track relationships, each error code, disconnected cycles, cycles beyond an already completed branch, structural short-circuiting, stable diagnostics, and a 12,000-node chain and closing cycle. The C01 fixtures and tests are preserved unchanged.

No new dependency is required for C02. Educational review and progress reconciliation remain separate future work.

## Production catalog and aggregation

Authors maintain separate files; the schema validates one aggregate object. `loadCurriculum(rootDir)` in [the loader](../scripts/load-curriculum.ts) builds that aggregate in memory. No `catalog.json` or other generated aggregate is written or committed, so there is no second copy to drift from its sources.

| Source | Aggregate property | Rule |
| --- | --- | --- |
| `curriculum/manifest.json` | `manifest` | Required regular file |
| `curriculum/competencies/<id>.json` | `competencies` | One record per file, ordered by ID |
| `curriculum/tracks/<id>.json` | `tracks` | One record per file, ordered by ID |

The aggregation contract for any consumer that reproduces it:

- **Inputs.** Only the three locations above are read. `curriculum/` itself, and both record directories, must be real directories; the manifest and every record must be regular files. Each is checked without following symbolic links, starting with `curriculum/`, before anything beneath it is listed or read. A symbolic link at any of these positions is rejected, whether it points inside or outside the repository, so loading cannot be redirected to other content. The record directories may contain only regular `.json` files directly inside them: no subdirectories, symbolic links, or other files. `rootDir` is the caller's chosen starting point and is used as given.
- **Identity.** A record's `id` must equal its file name without `.json`. Combined with the directory listing, this makes a duplicate ID impossible to author as two files, while the semantic validator still rejects duplicates in any aggregate it is given.
- **Order.** Records are sorted by ID using code-unit string comparison, independent of locale and of the order in which the filesystem lists entries. Arrays inside a record, such as `prerequisites` and `competencyIds`, keep their authored order. JSON Pointers in later diagnostics therefore refer to stable positions.
- **Content.** Each record is the parsed JSON value, unchanged. Nothing is trimmed, defaulted, merged, or derived, and no field such as a source revision or timestamp is added. The same files always produce an equal aggregate.
- **Validation.** The loader does not apply the schema. Its `catalog` is untrusted until the structural and semantic validators accept it.

On success the loader returns `{ ok: true, catalog, sources }`. `sources` lists the repository-relative file of each record, index-aligned with `catalog`, so `/competencies/1/title` can be traced to a file. Otherwise it returns `{ ok: false, errors }`, where each error has a `code`, a repository-relative `file`, and a `message`. If `curriculum/` is missing or is not a real directory, that single error is returned and nothing else is inspected. Otherwise independent problems are collected in one call, in a fixed order: the manifest, then competencies, then tracks. Within a record directory, unexpected entries come first, sorted by name; they are never read. The remaining regular `.json` files are still parsed, and their `INVALID_JSON` and `FILE_ID_MISMATCH` errors follow, sorted by the ID taken from the file name. A missing or invalid record directory produces one error for that directory.

| Code | Rejected condition |
| --- | --- |
| `MISSING_PATH` | `curriculum/`, the manifest, or one of the two record directories does not exist |
| `UNEXPECTED_ENTRY` | `curriculum/` or a record directory is not a real directory, the manifest is not a regular file, or a directory entry is not a regular `.json` file; this includes symbolic links |
| `INVALID_JSON` | A file cannot be parsed as JSON; the message does not repeat file content |
| `FILE_ID_MISMATCH` | A record's string `id` differs from its file name |

Unreadable files and other operating-system failures are not converted into diagnostics; they raise the original error.

A consumer that pins a Roadmap revision can apply the same rules to its own checkout and must validate the result against its reviewed copy of the schema. The loader in this repository is producer tooling, not an interface that consumers execute.

## Content-reference validation

`validateContentReferences(catalog, rootDir)` in [the content validator](../scripts/validate-content-references.ts) checks that references resolve to real content inside the repository. It expects a catalog that has already passed structural validation, reads files only, and never accesses the network.

It checks, in this order:

1. **Competency content.** Each `content.path` must be a normalized relative path under `docs/modules/` that names a regular file, and both `objectivesAnchor` and `completionCriteriaAnchor` must each match exactly one heading in that file. Two competencies may not share one path.
2. **Internal links.** Every inline link and image in every Markdown file under `docs/`, at any depth, must resolve to a regular file inside the repository. If the target is a Markdown file and the link has a fragment, the fragment must match exactly one heading in the target. A link consisting only of `#fragment` refers to its own file.
3. **Orphaned modules.** Every Markdown file under `docs/modules/` must be the content path of a competency.

Path rules apply equally to metadata paths and link targets:

- Each path segment must match a directory entry exactly, including letter case, so a result does not depend on a case-insensitive filesystem.
- No segment may be a symbolic link. Together with rejecting absolute paths and paths that climb above the repository root, this means a reference cannot reach a file outside the repository.
- Targets are compared literally. Percent-encoding and query strings are not interpreted, and backslashes are rejected.
- `http:`, `https:`, and `mailto:` targets are external. They are counted and never fetched; whether an external resource exists or is still accurate is a matter for [source verification](curriculum-authoring-guide.md#verify-and-attribute-resources), not automated validation. Any other URL scheme, and protocol-relative `//` targets, are rejected.
- A fragment on a target that is not a Markdown file is not checked.

Only Markdown under `docs/` is scanned. Files elsewhere, including repository-root files, are not inspected and cannot make validation fail.

### Heading anchors

Anchors come from [a deliberately small Markdown reader](../scripts/markdown-references.ts). It implements only what this curriculum needs and does **not** claim compatibility with GitHub or any other renderer. The rendering and anchor policy for integrated content is a separate, undecided architectural matter; consumers must not treat this algorithm as that decision.

- Headings are ATX headings: one to six `#` characters, a space, then text. Optional closing `#` characters are ignored.
- The anchor is the heading text, trimmed and lowercased, keeping only letters, combining marks, digits, `_`, `-`, and spaces, with each space or tab then replaced by `-`. Inline links contribute their text only. Runs are not collapsed: `Copy & verify` produces `copy--verify`, and `1. Establish the boundary` produces `1-establish-the-boundary`.
- Repeated headings produce the same anchor. No numeric suffix such as `-1` is generated. An unreferenced repetition is allowed; a reference to a repeated anchor is rejected as ambiguous, because different renderers would resolve it differently.
- Lines inside fenced code blocks, opened by three or more backticks or tildes, are neither headings nor links. Following CommonMark, a line of backticks whose remaining text contains another backtick, such as ```` ```code``` ````, does not open a fence; it is ordinary text, and the headings and links after it are checked. A tilde fence may carry any info text. A fence closes on a line holding only a marker of the same character that is at least as long. Inline code spans are not searched for links.
- A fenced code block that is never closed is rejected as `UNCLOSED_FENCE`, reported at its opening line. Markdown renderers accept such a block and treat the rest of the file as code; this validator refuses it because the headings and links after that line would otherwise go unchecked without notice.

### Known limitations of the Markdown reader

The reader works line by line and is not a Markdown parser. The cases below were confirmed against the implementation. They are grouped by consequence, because an unsupported construct that produces an error is safer than one that hides a problem.

**Reported as a failure although a renderer may accept it (false positives).** These are safe, and the remedy is to use the supported form:

| Construct | Behavior here |
| --- | --- |
| Setext heading (text underlined with `===` or `---`) | Not a heading; a reference to its anchor is `MISSING_ANCHOR` |
| Heading inside a block quote or list item (`> ## Title`, `- ## Title`) | Not a heading; a reference to its anchor is `MISSING_ANCHOR` |
| Raw HTML anchor (`<a id="x">`, `<a name="x">`) | Not an anchor; a reference to it is `MISSING_ANCHOR` |
| Example link in an indented code block (four or more leading spaces) | Indented code is not recognized; the link is checked like prose |
| Example link in an HTML comment | Comments are not recognized; the link is checked like prose |
| Fence indented four or more spaces, for instance inside a nested list | Not recognized as a fence; links inside it are checked like prose |
| Unclosed fenced code block | Always `UNCLOSED_FENCE` |
| Percent-encoded target or target with a query string | Compared literally; normally `MISSING_FILE` |

**Not checked, so a broken reference can pass (false negatives).** Avoid these forms in curriculum documents:

| Construct | Behavior here |
| --- | --- |
| Reference-style link (`[text][label]` with `[label]: target`) | Neither the use nor the definition is checked |
| Autolink (`<https://example.invalid>`) and bare URL | Not checked; these are external in any case |
| Raw HTML link or image (`<a href>`, `<img src>`) | Not checked |
| Link whose text or target wraps onto another line | Not checked |
| Image nested in a link (`[![alt](image.png)](target.md)`) | The outer target is checked; the inner image path is not |
| Fragment on a target that is not a Markdown file | Not checked |
| Anything in a Markdown file outside `docs/` | Not scanned |

**Anchors that can differ from a renderer's (either direction).** The anchor rule uses the heading's source text, not its rendered text, so a heading with markup can produce an anchor that no renderer generates. A link written for this validator may then not work when rendered, and a link that works when rendered may be reported as `MISSING_ANCHOR`:

| Heading content | Anchor here |
| --- | --- |
| Emphasis written with underscores (`_term_`) | Underscores are kept: `_term_` |
| Emphasis written with asterisks, or inline code | Markers are dropped, matching the visible text |
| Character entity (`A &amp; B`) | The entity name is kept as letters: `a-amp-b` |
| Inline HTML (`<code>x</code>`) | Tag names are kept as letters: `codexcode` |
| Repeated heading text | One shared anchor, never a `-1` suffix |

Use plain text, asterisk emphasis, or inline code in any heading that is linked or named in metadata. The curriculum's current documents use none of the constructs in the second and third groups in a way that affects a checked reference; that statement is a review observation, not something the validator enforces.

### Content diagnostics

The function returns `{ valid: true, errors: [], summary }`, where `summary` counts the Markdown files and the internal and external links seen, or `{ valid: false, errors }`. Every issue has a stable `code`, the failing `reference`, and a `message`. Issues from metadata carry `path`, a JSON Pointer into the catalog. Issues from a document carry `file` and, for links, a 1-based `line`.

| Code | Rejected condition |
| --- | --- |
| `UNSAFE_PATH` | A content path outside `docs/modules/` or not normalized; a link that is absolute, uses backslashes, uses an unsupported URL scheme, or resolves above the repository root |
| `SYMLINK_NOT_ALLOWED` | A referenced path, one of its parent directories, or an entry found under `docs/` is a symbolic link |
| `MISSING_FILE` | The target does not exist, differs only in letter case, or the link target is empty |
| `NOT_A_FILE` | The target exists but is a directory or special file |
| `MISSING_ANCHOR` | No heading in the target produces the anchor |
| `AMBIGUOUS_ANCHOR` | More than one heading in the target produces the anchor |
| `UNCLOSED_FENCE` | A Markdown file under `docs/` opens a fenced code block and never closes it; `line` is the opening line |
| `DUPLICATE_CONTENT_PATH` | A competency uses the content path of an earlier competency |
| `ORPHANED_MODULE` | A Markdown file under `docs/modules/` is not referenced by any competency |

Diagnostics are ordered: competency issues in catalog order; then, for each Markdown file in path order, its unclosed fence if any followed by its link issues in line order; then orphaned modules by path. Directory listings are sorted before use, so the order does not depend on the filesystem. A file that fails a path check is not read.

## Repository validation command

```sh
npm run validate:curriculum
```

This runs [the command-line entry point](../scripts/validate-curriculum-cli.ts) with Node.js directly, using its built-in TypeScript type stripping; no build step or additional dependency is involved. It validates the curriculum in the repository that contains the script, regardless of the current directory, by calling `validateCurriculumRepository` in [the repository validator](../scripts/validate-curriculum-repository.ts). That function reuses the existing validators without reimplementing them:

| Stage | Performed by | A failure reports |
| --- | --- | --- |
| `load` | `loadCurriculum` | Loader issues |
| `structural` | `validateCurriculum`, through the semantic entry point | Schema issues |
| `semantic` | `validateCurriculumSemantics` | Graph and reference issues |
| `content` | `validateContentReferences` and the production acceptance rule below | Content and acceptance issues together |

Before any validator is imported, the entry point runs `loadCurriculum` and then `checkSchemaSource(rootDir)` from the loader. This order matters because the structural validator reads and compiles the schema as soon as it is imported. A missing `curriculum/`, or a symbolic link in its place, is therefore reported as a `load` diagnostic, and neither the schema nor any record is read through the link. `checkSchemaSource` then requires `curriculum/schema/` to be a real directory and `curriculum.schema.json` to be a regular file containing JSON, checking each level without following symbolic links, and reports `MISSING_PATH`, `UNEXPECTED_ENTRY`, or `INVALID_JSON`. If the validators still cannot be imported, typically because the JSON is not a schema Ajv accepts, the command reports `VALIDATOR_INIT_FAILED` with the underlying message. All of these are printed in the `load` stage format with status `1` and no stack trace.

This ordering belongs to the command. The structural validator itself is unchanged: code that imports it directly still reads the schema during module initialization and fails there if the schema is unusable.

A failing stage stops later stages, because each stage relies on the guarantees of the one before. On success the command prints the curriculum version, the competency IDs, each track with its members, and the number of files and links checked, and exits with status `0`. On failure it prints the stage and one line per issue with its code, catalog location, source file, and message to standard error, and exits with status `1`. An unexpected operating-system error ends the process with a stack trace and a nonzero status.

The entry point accepts one optional argument, a repository root to validate with the same rules: `node scripts/validate-curriculum-cli.ts <directory>`. `npm run validate:curriculum` passes none and always validates this repository. The argument exists so that [the command's own tests](../tests/curriculum-cli.test.ts) can exercise failures on disposable synthetic repositories without touching production files.

### Node.js module hook and its stability

The validators import one another using `.js` specifiers, which TypeScript and Vitest resolve to the `.ts` sources but Node's type stripping does not. The entry point registers a process-local module resolution hook, [`module.registerHooks`](https://nodejs.org/download/release/v24.2.0/docs/api/module.html#moduleregisterhooksoptions), that maps relative `./name.js` imports made from files in `scripts/` to `./name.ts`. It writes no files and changes no validator.

Both features this depends on are experimental in the approved Node.js 24 toolchain. `module.registerHooks` is documented by Node.js as an experimental API that may change, and type stripping prints an experimental-feature warning on some Node.js 24 releases, including the one used here. That warning goes to standard error and is not a validation result; rely on the printed result and the exit status.

The command and its tests were validated with **Node.js 24.2.0** and npm 11.3.0 on 2026-11-13. Other Node.js 24 releases are expected to work but were not run. If a Node.js update changes or removes the hook API, the command fails at startup with an import error instead of reporting a false success, and `npm test` detects it because the tests run the command as a child process. The planned response in that case is to consider importing the `.ts` files by their real names, which Node resolves natively and which removes the hook; that requires editing the import lines of the existing validators and the TypeScript configuration, so it is deferred until it is needed or separately approved.

### Production acceptance rules

Some requirements describe this curriculum's current scope, not every valid catalog, so they are not part of the schema or the semantic validator:

- **Prerequisite closure of Foundations.** The `foundations` track must exist and must contain every prerequisite of each of its members. `validatePrerequisiteClosure(catalog, trackIds)` reports `REQUIRED_TRACK_MISSING` or `PREREQUISITE_OUTSIDE_TRACK`. The command applies it only to the track IDs in `PREREQUISITE_CLOSED_TRACK_IDS`. In general a prerequisite may still live outside a track, and future tracks are not bound by this rule unless they are added to that list deliberately.
- **Approved membership.** [The production acceptance tests](../tests/production-curriculum.test.ts) state the exact approved competency IDs, prerequisites, assessment revisions, track, and suggested order. Expanding the curriculum therefore requires a deliberate edit to those expectations; this is enforced by `npm test`, not by the command.

### Tests for C06

Synthetic tests create disposable repositories in the system temporary directory and remove them afterwards; they use no production lesson and no network. They cover [loading](../tests/load-curriculum.test.ts), [Markdown anchors and links](../tests/markdown-references.test.ts) including punctuation, whitespace, case, repeated and numeric headings, and fenced code, [content references](../tests/content-references.test.ts) including unsafe paths and symbolic links, and [stage ordering and prerequisite closure](../tests/curriculum-repository.test.ts). Regression tests cover a symbolic link in place of `curriculum/`, unclosed fenced code blocks, and backtick lines that are not valid opening fences. Start-up tests install a copy of the scripts in a disposable repository and confirm that a missing or symbolic-link `curriculum/`, including one that leads to an invalid schema, and a missing, linked, or invalid schema file each produce one coded diagnostic, a nonzero status, and no stack trace. [Command tests](../tests/curriculum-cli.test.ts) run the entry point as a child process against invalid synthetic repositories and check, for each stage, a status of `1`, the stable codes and source files on standard error, and the absence of any success output. The production acceptance tests read the real curriculum and also run the command as a child process.

No new dependency is required for C06. Passing these checks does not establish educational quality, the availability or accuracy of external resources, or that any laboratory has been executed.

## Localization overlay contract

Implemented in MVP 0.4-B. The overlay contract is versioned independently (`localizationVersion`) from `schemaVersion` and `curriculumVersion`. Version `1` covers competency, track and module overlays; version `2` is defined for module overlays only and is described under [Module publication records](#module-publication-records-localizationversion-2). Both versions are validated by the same schema file, whose `$id` is unchanged. Nothing here changes how the English curriculum is validated; the localization stage runs only after every canonical stage has passed, and only when `curriculum/locales/` exists.

### Layout and schema

```text
curriculum/schema/localization.schema.json
curriculum/locales/<locale>/competencies/<competency-id>.json
curriculum/locales/<locale>/tracks/<track-id>.json
curriculum/locales/<locale>/modules/<competency-id>.json
curriculum/locales/<locale>/publication/<competency-id>.json   (version 2 publication evidence)
docs/locales/<locale>/modules/<competency-id>.md
```

The only supported locale directory is `pt-BR`. One file holds one overlay, and the file name must equal the overlay `id`. [The schema](../curriculum/schema/localization.schema.json) rejects unknown properties at every object boundary, so an overlay can never carry `prerequisites`, `level`, `assessmentRevision`, `content`, `competencyIds`, progress or any other graph or assessment field.

Competency overlay (track overlays are identical except `kind` is `track` and there is no `summary`):

```json
{
  "localizationVersion": 1,
  "kind": "competency",
  "locale": "pt-BR",
  "id": "<competency-id>",
  "title": "…",
  "summary": "…",
  "status": "draft",
  "provenance": {
    "sourceHash": "sha256:<64 lowercase hex digits>",
    "method": "human",
    "translatedBy": "<role or account identifier>"
  }
}
```

Module overlay (added to `localizationVersion` 1 without changing the existing kinds):

```json
{
  "localizationVersion": 1,
  "kind": "module",
  "locale": "pt-BR",
  "id": "<competency-id>",
  "status": "draft",
  "provenance": {
    "sourceHash": "sha256:<64 lowercase hex digits>",
    "method": "machine-assisted",
    "translatedBy": "<role or account identifier>"
  }
}
```

A module overlay carries no title, summary or path: the translated Markdown file `docs/locales/<locale>/modules/<competency-id>.md` holds all text, and its H1 is the translated title. The translated module is associated with the canonical English module through the **competency ID** (the file name and `id` of both files), never through a stored path; the canonical path is always read from the competency's `content.path`. Module review status and provenance are independent of the competency overlay: a translated title and summary can be `reviewed` while the module is still `draft`, and the reverse. Status and provenance rules are the ones in the table below. A machine-generated translation stays `draft` until a genuine human review is recorded; never invent a reviewer or review date.

| Field | Rule |
| --- | --- |
| `status` | `draft` or `reviewed`. `outdated` is never stored; it is derived from the hash. |
| `provenance.method` | `human` or `machine-assisted`. |
| `provenance.reviewedBy`, `reviewedAt` | Required when `status` is `reviewed` (date as `YYYY-MM-DD`) and forbidden when `draft`. The validator checks that they are present, not that a review really happened; values must come from a real review and must never be back-filled. |
| `provenance.reviewedBy` convention | Use a stable, verifiable reviewer identifier, such as the reviewer's GitHub handle (for example `gfnogueira`), without a leading `@`. Do not use display names, e-mail addresses or other personal data. Do not invent historical reviews: record only reviews that actually took place, on the date they took place. |

### Source hash

The hash records the English metadata a translation was made from. It is computed over metadata fields, never over file bytes, so reformatting a JSON record does not make a translation stale. Both functions live in [the hash module](../scripts/localization-hash.ts).

```text
competency: "sha256:" + hex( SHA-256( UTF-8( JSON.stringify({ title: NFC(title), summary: NFC(summary) }) ) ) )
track:      "sha256:" + hex( SHA-256( UTF-8( JSON.stringify({ title: NFC(title) }) ) ) )
```

The property order is fixed exactly as written. `NFC` is `String.prototype.normalize('NFC')`. There is no trimming, case folding or whitespace collapsing, so any wording change is detected. A track has a single translatable canonical field (`title`); its `id` is the overlay key and its `competencyIds` are graph membership, so neither is hashed and reordering or editing a track's members does not stale a title translation. Changing this algorithm is a contract change.

The **module** hash is different in kind: it is computed over the whole canonical English Markdown file.

```text
module: "sha256:" + hex( SHA-256( UTF-8( NFC(canonical English Markdown text) ) ) )
```

Nothing else is normalized: line endings, trailing whitespace and a byte-order mark are significant, so any edit to the English module (including prose, objectives, links and code) makes its translation stale. A `reviewed` module translation therefore must be re-reviewed after every English edit. The canonical path is `content.path` of the competency with the same ID. The function is `moduleSourceHash` in [the hash module](../scripts/localization-hash.ts).

Test vectors (from [the tests](../tests/localization.test.ts) and [the module tests](../tests/localization-modules.test.ts); module tests use synthetic Markdown only, never a production module hash):

| Input | Hash |
| --- | --- |
| competency `Synthetic capability` / `Synthetic test record.` | `sha256:2153f5132c27fba5b095aa4454a8fef909f72e856435ee942ddfeab488c65c7c` |
| competency `Café` / `Maçã — é` (precomposed or decomposed input) | `sha256:fd648b69a8d720711d791384631d522caf9f93d3c1efc18bb796a61702837a79` |
| track `Synthetic track` | `sha256:32c795e9af69c09b5e0167dbf6b1c376770b4c1a542a85f32cd77745f88571c1` |
| track `Foundations` | `sha256:dbba71772c7a701403a4fa8acce084cec8cf3c707e7377485e50730a76100d00` |
| module text `a` (the one-character string; the hash is of the text, not of a file) | `sha256:ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb` |

### Validation and modes

`validateLocalization` in [the localization validator](../scripts/validate-localization.ts) loads and checks overlays; `validateCurriculumRepository` runs it as the `localization` stage after `content`. Issues have stable codes.

| Code | When |
| --- | --- |
| `UNEXPECTED_ENTRY` | A stray file or directory, or a symbolic link, where only locale directories, `competencies/`, `modules/`, `tracks/`, `<id>.json` files (or, under `docs/locales/<locale>/`, `modules/<id>.md` files) are allowed. Nothing is read through it. |
| `UNSUPPORTED_LOCALE` | A directory under `curriculum/locales/` or `docs/locales/` that is not a supported locale. |
| `INVALID_JSON` | A file that does not parse; the parser message is not echoed. |
| `UNSUPPORTED_LOCALIZATION_VERSION` | `localizationVersion` is present and not `1` or `2`, or is `2` on a competency or track overlay; the file is not interpreted further. |
| `SCHEMA_VIOLATION` | Any structural error, including forbidden fields. |
| `LOCALE_MISMATCH`, `KIND_MISMATCH`, `FILE_ID_MISMATCH` | The overlay disagrees with its directory or file name. |
| `UNKNOWN_ID` | The competency, track or module does not exist. Overlays cannot create entities. |
| `NOT_NFC` | Any string value, or any translated Markdown file, is not NFC normalized. |
| `INVALID_MARKDOWN_ENCODING` | A translated Markdown file is not valid UTF-8. |
| `MISSING_TRANSLATED_MARKDOWN` | A module overlay without its `docs/locales/<locale>/modules/<id>.md`. |
| `ORPHANED_TRANSLATED_MARKDOWN` | A translated Markdown file without a module overlay. |
| `HEADING_STRUCTURE_MISMATCH` | The translation does not have exactly one H1, or its ordered heading levels differ from the English module. |
| `FENCED_CODE_MISMATCH` | The ordered fenced code blocks (info string and exact content) differ, or a fence is not closed. |
| `EXTERNAL_URL_MISMATCH` | The set of external `http`, `https` and `mailto` URLs differs. |
| `INVALID_INTERNAL_ANCHOR` | An in-page `#anchor` link of the translation matches no heading or more than one. |
| `HEADING_MAPPING_INVALID` | The learning-objectives or completion-criteria heading cannot be mapped by position. |
| `DUPLICATE_OVERLAY` | Two overlays for the same locale, kind and ID. |
| `STALE_TRANSLATION` (warning) | `sourceHash` differs from the current English hash. |
| `OUTDATED_REVIEWED_TRANSLATION` (error, strict only) | A `reviewed` overlay whose hash is stale. |
| `DRAFT_NOT_PUBLISHABLE` (warning, strict only) | A `draft` overlay without a publication record: valid, but a consumer must show English. |

Version 2 publication codes are listed under [Module publication records](#module-publication-records-localizationversion-2).

For competency, track and version 1 module overlays a translation is **publishable** only when it is `reviewed` and its hash matches. A version 2 module is publishable only through a valid, current publication record (see below). Missing translations are never an error in either mode; they are only counted as coverage.

| Condition | Development (default) | Strict (`--strict-translations`) |
| --- | --- | --- |
| Invalid JSON, schema, locale, ID, path, NFC, duplicate | error | error |
| `reviewed`, stale hash | warning | **error** |
| `draft`, stale hash | warning | warning |
| `draft`, current hash | accepted | accepted, reported as not publishable |
| Missing translation | accepted | accepted |

### Module structure checks

Structural parity is checked for every module overlay whose hash is **current**, whatever its status. A stale translation is reported only as `STALE_TRANSLATION` (or `OUTDATED_REVIEWED_TRANSLATION` in strict mode) because parity against changed English text would be meaningless. Missing and orphaned Markdown files, unsupported locales and non-NFC text are reported regardless. The checks use the same line-based reader as the content stage ([markdown-references](../scripts/markdown-references.ts)); no renderer-specific anchor algorithm is introduced.

- **Headings:** exactly one H1, and the same ordered sequence of heading levels as the English module. Headings inside fenced code are ignored.
- **Fenced code:** the same ordered blocks, with identical info string and byte-identical content. Fenced code, including comments, is **not translated in this initial contract**. This is a provisional technical safety constraint, not a permanent editorial rule; the validator does not parse executable code in any language.
- **External URLs:** the same set of `http`, `https` and `mailto` destinations (link targets and bare URLs outside fences).
- **Internal links:** `#anchor` links must match exactly one heading of the translation. Relative file links and cross-file anchors in `docs/locales/**` are checked by the existing content stage, which scans every Markdown file under `docs/`. Because translated files sit deeper than their English counterparts, relative links to other documents need extra `../` segments.
- **Positional heading mapping:** translated headings have different anchors, so the competency's `objectivesAnchor` and `completionCriteriaAnchor` are mapped by position. Each anchor must identify exactly one English heading, the translated heading at the same position in the ordered heading list is its counterpart, and that counterpart must produce a non-empty anchor that is unique within the translation. The two mapped headings must differ. (`compareModuleStructure` returns the resulting mapping for a future consumer.)

This mapping is a **structural contract**: it states which translated heading corresponds to which English heading, using the validator's own anchor reader. It is **not** a guarantee of the heading IDs that Astro or any other renderer will generate. Slug rules for translated headings (accents, repeated headings, punctuation) can differ between renderers, so a future rendering integration must verify or generate its own anchors and must not assume the anchors returned here.

### Module publication records (`localizationVersion` 2)

Implements the producer side of [ADR 0001, Amendment 2](adr/0001-curriculum-localization-overlays.md#amendment-2-bounded-publication-of-ai-assisted-module-translations). Field names, basis values, the contract version, the gate revision and the evidence location below are the implemented contract. **No real module translation has a publication record or evidence; none is approved.** Competency and track overlays, and every version 1 overlay, keep the rules above unchanged.

#### Overlay shape

```json
{
  "localizationVersion": 2,
  "kind": "module",
  "locale": "pt-BR",
  "id": "<competency-id>",
  "status": "draft",
  "provenance": {
    "sourceHash": "sha256:<English module hash>",
    "method": "machine-assisted",
    "translatedBy": "<role or account identifier>"
  },
  "publication": {
    "basis": "technical-gates",
    "sourceHash": "sha256:<English module hash>",
    "translationHash": "sha256:<translated Markdown hash>",
    "gateRevision": 1,
    "evidence": {
      "path": "curriculum/locales/pt-BR/publication/<competency-id>.json",
      "hash": "sha256:<evidence file hash>"
    },
    "approvedBy": "<maintainer account handle>",
    "approvedAt": "YYYY-MM-DD"
  }
}
```

The example shows the gate revision 1 shape of the record. *Since [ADR 0001, Amendment 5](adr/0001-curriculum-localization-overlays.md#amendment-5-gate-revision-2-is-mandatory-for-technical-gates-publication-task-l04-d9c-d2-a), a `technical-gates` record at gate revision 1 is still schema-valid and readable but never publishable; `technical-gates` publication requires gate revision 2 (see [Eligibility decision](#eligibility-decision)).*

`publication` is optional. All seven fields are required when it is present and unknown fields are rejected. `status` and `provenance` keep their version 1 meaning: `status: reviewed`, `reviewedBy` and `reviewedAt` record a genuine human translation review only.

| Field | Meaning and rule |
| --- | --- |
| `basis` | `human-review` (the translation has a genuine human review; requires `status: reviewed`) or `technical-gates` (AI-assisted publication under the gates of Amendment 2; requires `status: draft`). A reviewed translation cannot use `technical-gates`, and a draft cannot use `human-review`. |
| `sourceHash` | The English module hash that was assessed. Must equal `provenance.sourceHash` and the hash recomputed from the current English Markdown. |
| `translationHash` | The hash of the exact translated Markdown that was assessed, recomputed from `docs/locales/<locale>/modules/<id>.md`. |
| `gateRevision` | The requirement set the evidence satisfies. Only revision `1` is supported. A revision is never edited: changing requirements adds a revision. *(Updated: revisions `1` and `2` are supported (readable); since [ADR 0001, Amendment 5](adr/0001-curriculum-localization-overlays.md#amendment-5-gate-revision-2-is-mandatory-for-technical-gates-publication-task-l04-d9c-d2-a) only revision `2` is eligible for `technical-gates` and only revision `1` for `human-review`.)* |
| `evidence.path` | Must be exactly `curriculum/locales/<locale>/publication/<id>.json`. |
| `evidence.hash` | The hash of the evidence file as it was when the decision was made. |
| `approvedBy` | Account handle (for example a GitHub handle, without `@`) of the person who made the **publication decision**. It is not a translation reviewer and is recorded independently of the spot-check performer. Display names and e-mail addresses are rejected. It is an **identity claim, not proof of authorization** (see [Approval authority](#approval-authority)). |
| `approvedAt` | `YYYY-MM-DD` of that decision; must be a real calendar date and not earlier than any date in the evidence. |

Values are recorded only for decisions that actually took place, on the date they took place. The validator never infers, defaults or synthesizes an identity, date or hash.

#### Hashes and invalidation

All three hashes use the module source algorithm and the shared function `textHash` in [the hash module](../scripts/localization-hash.ts) (`moduleSourceHash`, `moduleTranslationHash`, `publicationEvidenceHash`):

```text
"sha256:" + hex( SHA-256( UTF-8( NFC(whole file text) ) ) )
```

Files are decoded as strict UTF-8 and hashed exactly as decoded, including a leading byte-order mark. Line endings, trailing whitespace and a byte-order mark are significant, so adding or removing a mark after approval makes the record stale. (Version 1 structural parity checks keep their original reading of translated Markdown, with a leading mark removed; only the version 2 hash covers it.) The translated Markdown and the evidence must already be NFC (otherwise `NOT_NFC` or `PUBLICATION_EVIDENCE_INVALID`), so normalization never changes what is hashed for an accepted file. The result does not depend on the platform, file system or Git line-ending settings beyond the bytes checked out.

- Any edit to the English module changes its hash: `PUBLICATION_SOURCE_STALE`.
- Any edit to the translated Markdown changes its hash: `PUBLICATION_TRANSLATION_STALE`.
- Any edit to the evidence after the decision: `PUBLICATION_EVIDENCE_HASH_MISMATCH`.
- Updating the record hashes alone does not re-approve anything: the evidence still records the old hashes (`PUBLICATION_EVIDENCE_BINDING_MISMATCH`), and rewriting the evidence changes its hash. Re-publication requires new evidence and a new, real decision.

A stale source or translation hash is a warning in development and an **error** with `--strict-translations`, like a stale `reviewed` translation. A stale evidence hash is an error in both modes. In every mode a stale record yields `publishable: false` (`publication-stale` or `publication-invalid`) and the module falls back to English: development severity only affects the exit status, never eligibility.

#### Evidence file

Evidence is versioned with the content it covers, at `curriculum/locales/<locale>/publication/<competency-id>.json`, and validated by `#/$defs/publicationEvidence` in [the localization schema](../curriculum/schema/localization.schema.json). It is structured data, not prose: each gate records a `result` (`pass` or `fail`) and a `performedAt` date.

```json
{
  "evidenceVersion": 1,
  "kind": "module-publication-evidence",
  "locale": "pt-BR",
  "id": "<competency-id>",
  "basis": "technical-gates",
  "gateRevision": 1,
  "sourceHash": "sha256:…",
  "translationHash": "sha256:…",
  "gates": {
    "structuralValidation": { "result": "pass", "performedAt": "YYYY-MM-DD", "command": "npm run validate:curriculum -- --strict-translations", "errorCount": 0 },
    "mechanicalParity": { "result": "pass", "performedAt": "YYYY-MM-DD", "checks": ["inline-code", "numbers", "tables", "lists", "links"] },
    "safetyDirectiveCoverage": { "result": "pass", "performedAt": "YYYY-MM-DD", "directives": [
      { "id": "SD-1", "category": "stop-condition", "sourceLine": 42, "translationLine": 42 }
    ] },
    "fidelityAssessment": { "result": "pass", "performedAt": "YYYY-MM-DD", "assessor": "<model or session identifier>", "independence": "different-model" },
    "securityAssessment": { "result": "pass", "performedAt": "YYYY-MM-DD", "assessor": "<model or session identifier>" },
    "safetySpotCheck": { "result": "pass", "performedAt": "YYYY-MM-DD", "performedBy": "<spot-check performer handle>", "directiveIds": ["SD-1"], "isTranslationReview": false }
  },
  "limitations": {
    "semanticCorrectnessProven": false,
    "humanTranslationReview": false,
    "translatedTextExecuted": false,
    "statement": "<what was not established>"
  },
  "findings": [
    { "id": "F-1", "gate": "fidelityAssessment", "target": "translation", "impact": "editorial", "disposition": "accepted", "rationale": "…", "decidedBy": "<maintainer handle>", "decidedAt": "YYYY-MM-DD" }
  ]
}
```

Gate revision 1 requires (the `technical-gates` row is still applied to read and check a gate revision 1 record, but since [ADR 0001, Amendment 5](adr/0001-curriculum-localization-overlays.md#amendment-5-gate-revision-2-is-mandatory-for-technical-gates-publication-task-l04-d9c-d2-a) it no longer makes a translation publishable):

| Basis | Required gates | Forbidden gates |
| --- | --- | --- |
| `technical-gates` | `structuralValidation`, `mechanicalParity`, `safetyDirectiveCoverage`, `fidelityAssessment`, `securityAssessment`, `safetySpotCheck` | `humanTranslationReview` |
| `human-review` | `structuralValidation`, `humanTranslationReview` (its `reviewedBy` and `performedAt` must equal `provenance.reviewedBy` and `reviewedAt`) | none |

The validator also checks, for evidence referenced by a record:

- `locale`, `id`, `basis`, `gateRevision`, `sourceHash` and `translationHash` equal the record (`PUBLICATION_EVIDENCE_BINDING_MISMATCH`).
- Every required gate is present with `result: pass`, and `structuralValidation.errorCount` is `0` (`PUBLICATION_GATE_FAILED`).
- `limitations.semanticCorrectnessProven` is always `false`; `limitations.humanTranslationReview` is `true` only for `human-review` (`PUBLICATION_BASIS_MISMATCH`). The spot-check always has `isTranslationReview: false`, names its own `performedBy` handle, and references listed safety directives; directive IDs are unique and, for current content, point to non-blank lines of the English and translated files.
- Findings: `impact` is one of `command-meaning`, `stop-condition`, `privilege-boundary`, `secret-handling`, `cleanup-scope`, `isolation`, `other-safety` (all **blocking**) or `editorial` (nonblocking). Any `open` finding, and any blocking finding with `disposition: accepted`, blocks publication (`UNRESOLVED_PUBLICATION_FINDING`): a blocking finding can only be `fixed`. Closed findings require `rationale`, `decidedBy` and `decidedAt`. Findings against the English source (`target: source`) block in the same way.
- All dates are real calendar dates and none is later than `approvedAt`.

Evidence must not contain credentials, tokens, private infrastructure details or personal data beyond account handles. Security findings are summarized ("SF-n fixed"), never described in exploitable detail. An evidence file that no record references is reported as `ORPHANED_PUBLICATION_EVIDENCE` (warning), is not interpreted and grants nothing; this keeps evidence available after unpublishing. Existing private project evidence is never copied into the repository automatically.

#### Eligibility decision

| Overlay | Result |
| --- | --- |
| Competency or track (version 1) | Unchanged: publishable only when `reviewed` and current. |
| Module, version 1, `reviewed` and current | Publishable (`reviewed-current`), unchanged; no publication record is required or allowed. |
| Module, version 1, `draft` | Not publishable (`draft`). |
| Module, version 2, no `publication` | Not publishable: `draft`, or `no-publication-record` for `reviewed` (`PUBLICATION_RECORD_ABSENT`, strict warning). |
| Module, version 2, valid and current `publication` at an eligible gate revision | Publishable: `published-technical-gates` (gate revision 2) or `published-human-review` (gate revision 1). |
| Module, version 2, `technical-gates` at gate revision 1 | Not publishable (`publication-invalid`, or `publication-stale` when a content hash is also stale): `UNSUPPORTED_GATE_REVISION`, an error in both modes. The record and its evidence are still read and checked under gate revision 1, so their other defects are reported too, but nothing makes them eligible. Whatever the historical baseline records (absent, `unknown`, `no-historical-findings` or `historical-findings`) is irrelevant to this outcome. |
| Module, version 2, English or translation changed | Not publishable (`publication-stale`). |
| Module, version 2, record, evidence, gates or findings invalid | Not publishable (`publication-invalid`); an error in both modes. |
| `publication` under version 1 or without a version, malformed record, unsupported version | Error; the overlay is not interpreted and never falls back to a version 1 reading. |

**Structural readability versus eligibility** ([ADR 0001, Amendment 5](adr/0001-curriculum-localization-overlays.md#amendment-5-gate-revision-2-is-mandatory-for-technical-gates-publication-task-l04-d9c-d2-a), finding F-02 of audit L04-D9C-C). `SUPPORTED_GATE_REVISIONS` defines which revision and basis combinations are readable (revision 1 for both bases, revision 2 for `technical-gates`); `PUBLICATION_ELIGIBLE_GATE_REVISIONS` defines which can be publishable (`technical-gates`: 2; `human-review`: 1). Before Amendment 5, gate revision 2 was opt-in, and a gate revision 1 `technical-gates` record was publishable without a historical baseline, safety traceability, independent AI passes, a risk-based human review or consumer reports, even when a baseline recorded `unknown` applicability or historical findings, and even after a gate revision 2 candidate was rewritten as gate revision 1. A record is never reinterpreted as another revision and no evidence is migrated, so omitting a baseline, removing gate revision 2 evidence or changing `gateRevision` from 2 to 1 never restores eligibility. No actual publication record has ever existed in either repository, so no legacy record is affected. Switching an AI-assisted draft to `human-review` fails with `PUBLICATION_BASIS_MISMATCH`; the human paths require a genuine human translation review recorded in `status: reviewed`, `reviewedBy` and `reviewedAt`, a recorded claim with the same trust boundary as `approvedBy` (the ADR records this as an open policy question).

`validateLocalizationOverlays` and `validateLocalization` return these decisions as `eligibility` (one entry per overlay that passed the schema and file checks). Coverage counts keep their shape: a `technical-gates` publication is counted as `draft` (its review status) **and** `publishable`.

| Code | Severity | When |
| --- | --- | --- |
| `INVALID_PUBLICATION_RECORD` | error | The record is malformed or incomplete, its `sourceHash` differs from `provenance.sourceHash`, its evidence path is not the expected one, or `approvedAt` is not a real date or precedes the evidence. |
| `PUBLICATION_BASIS_MISMATCH` | error | Basis and `status` disagree, or the evidence implies a human translation review for `technical-gates`. |
| `UNSUPPORTED_GATE_REVISION` | error | `gateRevision` is not a supported revision, is not defined for the basis, or is no longer eligible for the basis (gate revision 1 with `technical-gates`, ADR 0001, Amendment 5). Only the first two stop interpretation. |
| `PUBLICATION_SOURCE_STALE`, `PUBLICATION_TRANSLATION_STALE` | warning; error in strict | A recorded hash no longer matches the current file. |
| `PUBLICATION_EVIDENCE_MISSING` | error | The evidence file does not exist. |
| `PUBLICATION_EVIDENCE_INVALID` | error | The evidence is not UTF-8, NFC, JSON or schema-valid, or its IDs, references, lines or dates are inconsistent. |
| `PUBLICATION_EVIDENCE_HASH_MISMATCH` | error | The evidence changed after the decision. |
| `PUBLICATION_EVIDENCE_BINDING_MISMATCH` | error | The evidence covers different content, basis, revision or reviewer. |
| `PUBLICATION_GATE_FAILED` | error | A required gate is missing or did not pass. |
| `UNRESOLVED_PUBLICATION_FINDING` | error | An open finding, or an accepted blocking finding. |
| `PUBLICATION_RECORD_ABSENT` | warning, strict only | A version 2 `reviewed` module without a publication record. |
| `ORPHANED_PUBLICATION_EVIDENCE` | warning | Evidence that no publication record references. |
| `PUBLICATION_ARTIFACT_INVALID` | error | Gate revision 2: a referenced artifact path is not allowed (including the wrong module directory or file format), or the artifact is missing or not a regular file. |
| `PUBLICATION_ARTIFACT_HASH_MISMATCH` | error | Gate revision 2: an artifact's raw bytes do not match the referenced hash. |
| `CONSUMER_REPORT_INVALID` | error | Gate revision 2: a consumer verification report is not JSON or schema-valid, or its rendered anchors or hash vectors fail recomputation. |
| `CONSUMER_REPORT_BINDING_MISMATCH` | error | Gate revision 2: a report or its reference names another check, repository, commit, module, hash, command or time, or the producer commit does not contain the bound files. |
| `CONSUMER_REPORT_UNSUPPORTED` | error | Gate revision 2: an unknown report version, or declared consumer support that lacks a required gate revision, evidence version or localization version. |
| `HISTORICAL_REGISTER_INVALID` | error | Gate revision 2: a historical finding register is not NFC UTF-8 JSON, has an unsupported version, is not schema-valid, covers another module, repeats an ID, scale or source, has an ambiguous alias, names an undeclared scale or source, or has an unreadable repository source. |
| `HISTORICAL_FINDING_DISCONTINUITY` | error | Gate revision 2: a historical or superseded finding is missing, relabeled, loses an alias, has a rewritten label, origin, class history or resolution reference, changes class without a recorded reclassification, changes impact silently or loses a safety impact; a register is missing, dropped or not append-only; or the evidence omits the register or a historical finding its historical baseline requires, or names a register the baseline excludes. |
| `PRIOR_EVIDENCE_INVALID` | error | Gate revision 2: superseded evidence is not NFC UTF-8 JSON, not evidence version 2, not schema-valid or for another module, its register cannot be read, or the supersession chain is cyclic or longer than the bound. |
| `HISTORICAL_BASELINE_MISSING` | error | Gate revision 2: no historical baseline exists for the record's locale and module, so historical applicability is unknown. |
| `HISTORICAL_BASELINE_INVALID` | error | Gate revision 2: a historical baseline is not NFC UTF-8 JSON, has an unsupported version, is not schema-valid, covers another module or a non-canonical module, disagrees with the register it binds, cannot read its register, or weakens, back-dates or cycles through its revision chain, or that chain is longer than the bound. Reported for unconsumed baselines too. |
| `HISTORICAL_APPLICABILITY_UNKNOWN` | error | Gate revision 2: the historical baseline records applicability `unknown`. |
| `PRIOR_EVIDENCE_DISCONTINUITY` | error | Gate revision 2: the evidence omits the `supersedes` the baseline requires, supersedes other evidence, or supersedes evidence when the baseline records `first-evidence`. |

#### Responsibilities and limits of the checks

- **Approval is a human act outside the validator.** Only the maintainer's explicit decision, recorded with real values, creates a publication record. Passing tests or validation never creates, implies or substitutes for that decision, and nothing in this repository writes a record automatically.
- **A publication record is not a translation review.** `technical-gates` publication leaves `status: draft`; the safety spot-check is targeted and does not justify `status: reviewed`, `reviewedBy` or `reviewedAt`.
- **Spot-check performer and approver are separate identities.** `gates.safetySpotCheck.performedBy` (in the evidence) and `publication.approvedBy` (in the record) are each required and recorded explicitly. They may name the same person or different people; neither is inferred, defaulted or copied from the other. The performer is bound to the decision by the evidence hash, and the approver by the record that carries that hash: changing either after the decision requires a new decision.
- **What is verified:** shape, completeness, internal consistency, dates, the binding of record, evidence, English and translation by recomputed hashes, required gates per basis, and finding dispositions.
- **What is not verified:** that the translation is semantically faithful; that any person or model actually performed a recorded gate, review, spot-check or decision; that an `approvedBy` handle belongs to an authorized maintainer (see [Approval authority](#approval-authority)); that `independence` is true; that dates are not in the future; or that commands in the translation were executed. These rest on repository access control, review of the commit that adds a record, and the honesty of the recorded evidence.
- **Schema identifier:** the localization schema keeps `$id` `urn:devops-engineer-roadmap:localization:1`. The overlay version is carried by `localizationVersion`, and the schema remains backward compatible with every version 1 overlay. The Skill Tree consumer accepts the schema only when `$id` equals that value and otherwise ignores **all** overlays, so changing it would silently remove reviewed competency and track translations from the consumer; it changes only together with a coordinated consumer update.
- **Consumers:** the Skill Tree must recompute the hashes itself and must not treat the presence of a record as sufficient. Version 2 overlays and the `publication/` directory are rejected by a consumer that understands only version 1, so consumer support must ship before any real record is committed for pinning.

#### Approval authority

`approvedBy` records **who claims** to have made the publication decision. It is not proof that the person was authorized, and the validator cannot establish authorization: a handle in a file can be written by anyone who can propose a change.

- **Initial pilot:** only an explicit decision by the repository maintainer may authorize a publication. The decision is made and recorded by the maintainer, outside the validator; a record is accepted into the repository only through a change the maintainer makes or approves. Nothing in this repository creates, infers or completes a record.
- **No approver allowlist exists at gate revision 1.** A deterministic allowlist was evaluated and not introduced: no maintainer identity is recorded in the repository today, and choosing the authorized handles, how they are changed and whether anyone besides the maintainer may approve are open policy decisions (ADR 0001, Amendment 2). An allowlist stored in the repository would also be editable in the same change that adds a record, so it would add no guarantee beyond repository access control. Introducing one requires a maintainer decision and a new gate revision; no role-management system is planned.
- **Historical obligations across mechanisms (operational policy, [ADR 0001, Amendment 6](adr/0001-curriculum-localization-overlays.md#1-decision-operational-publication-authorization-policy)).** Historical obligations do not depend on the publication mechanism, and changing the localization version, basis, gate revision or review status, or removing a baseline, does not resolve them. A module with known historical findings or an applicable historical-findings baseline uses gate revision 2 `technical-gates` by default; `unknown` applicability is resolved before authorization; publishing such a module through `human-review` or version 1 `reviewed` needs a separate explicit maintainer decision that names the module and locale, binds the reviewed source and translation revisions, keeps the historical finding identifiers and records the disposition of each applicable finding; an unresolved blocking safety finding prevents authorization on every path. **The validators do not enforce these restrictions** on `human-review` and version 1 `reviewed`, which still read no baseline; they are applied by the maintainer when authorizing.

#### Gate revision 2

[ADR 0001, Amendment 3](adr/0001-curriculum-localization-overlays.md#amendment-3-risk-based-publication-gate-revision-2) defines gate revision 2 as governance policy for the `technical-gates` basis. The ADR is authoritative for the policy; its section 10 (task L04-D8A.1) aligns the policy with the schema, and its [section 11](adr/0001-curriculum-localization-overlays.md#11-implementation-status-inline-code-differences-and-dangerous-command-signals-task-l04-d8d) records the implementation status.

**Status (2026-11-29, task L04-D8D).** The evidence version 2 schema and the producer validator are implemented: the producer accepts `gateRevision: 2` with evidence version 2 and basis `technical-gates`, and keeps gate revision 1 unchanged. Any other revision is rejected with `UNSUPPORTED_GATE_REVISION`. The Skill Tree consumer does **not** implement gate revision 2 and treats it as an unsupported revision (a hard error), so no gate revision 2 record can be pinned. No real publication record or evidence exists at either revision, and no translation publication is authorized. *Earlier versions of this section stated that gate revision 2 was not implemented; that was true before tasks L04-D8B and L04-D8D.* *Status update (task L04-D9C-B7-A): the sentence about the Skill Tree describes the state at task L04-D8D. The consumer has implemented gate revision 2 since its ADR 0005, Amendment 7 (task L04-D9B), with historical baselines (Amendment 8), and both repositories run the shared [conformance scenarios](#publication-contract-conformance). No real publication record or evidence exists, and no publication is authorized.*

Summary of the policy:

- **Four assurance layers**, recorded separately: automated technical validation, AI-assisted per-directive review, targeted human safety review, and the maintainer's publication authorization. An AI result is never a human result, and no layer substitutes for authorization.
- **Two independent AI evaluation passes** with structured results per safety directive (`PASS`, `CLARIFICATION` or `FAIL`), preferably from different model families and never from the instance that produced the translation. Limited independence is disclosed and widens human review; insufficient independence blocks eligibility. AI results are advisory, but an AI `FAIL` blocks eligibility until the content is corrected or a documented false positive is confirmed by a new independent assessment; a human `PASS` alone never overrides it.
- **A risk-based human-review set**: every AI `CLARIFICATION` or `FAIL`, every disagreement between passes, every directive connected to a corrected blocking finding, every `critical` directive under limited independence, and a module-specific critical-risk baseline chosen before AI results are known. The baseline covers every concern in the inventory and is drawn from objective risk tiers (`critical`, `high`, `standard`) derived from recorded determinations. Directive-level content changes are not computed: any file change invalidates the whole evidence. Each member needs a human `PASS` based on reading the English and Portuguese text; the review records `isTranslationReview: false`.
- **A findings taxonomy** (translation, source-content, consumer implementation, contract-imposed limitation, test-coverage limitation) that keeps identifiers, aliases, the historical classification verbatim, the human-normalized impact and a resolution reference. `not-a-defect` is reserved for test-coverage limitations. A safety impact is never downgraded to `editorial`; a contract-imposed limitation with a safety impact can be accepted only with documented, human-checked Portuguese safety coverage.
- **Whole-file hash binding**, unchanged: every AI and human result is bound to the same `(sourceHash, translationHash)` as the record and is invalidated by any change to either file. No reusable paragraph-level approval exists.
- **Compatibility:** gate revision 1 stays valid and unchanged; gate revision 2 is opt-in through `gateRevision: 2` and a new evidence version; unknown revisions fail closed; producer support ships first, then consumer support, before any real gate revision 2 record is committed for pinning. *(Superseded for `technical-gates` by [ADR 0001, Amendment 5](adr/0001-curriculum-localization-overlays.md#amendment-5-gate-revision-2-is-mandatory-for-technical-gates-publication-task-l04-d9c-d2-a): gate revision 2 is mandatory for `technical-gates` publication, and gate revision 1 `technical-gates` records stay readable but are never eligible. The consumer has not synchronized this yet.)* *(Status update, task L04-D9C-F: the consumer synchronized it locally in Skill Tree commit `6504e9c6ab19daf8a6f7d8b1480dac1ce4585a88`, ADR 0005, Amendment 15; remote integration and operational verification are pending.)*

Differences between gate revision 1 and gate revision 2 (status as of task L04-D8D, with the two consumer cells updated by task L04-D9C-B7-A):

| Gate revision 1 | Gate revision 2 |
| --- | --- |
| `GATE_REQUIREMENTS` and the consumer's requirement table define revision `1` | The producer and the consumer implement revision `2`. Their requirement sets must stay identical before any gate revision 2 record is pinned; the shared [conformance scenarios](#publication-contract-conformance) check that they reach the same decisions |
| `evidenceVersion` is the constant `1` | Evidence version 2, defined in the schema (see [Evidence version 2 schema](#evidence-version-2-schema)) and accepted by the producer validator |
| `fidelityAssessment` has one assessor, one overall result and `independence` `different-model` or `separate-session` | At least two passes with per-directive results, model and version, timestamp, rationale, related findings, escalation flag and a disagreement check |
| `safetySpotCheck` accepts any non-empty subset of listed directives with one overall result | One human result per directive of the human-review set, a recorded baseline with rationale, the trigger of each member, and a coverage check that the set is complete |
| A finding's `target` is `source` or `translation`; a blocking finding can only be `fixed` | A finding class, aliases and a resolution reference; consumer findings without a producer target; acceptance of a contract-imposed limitation only under the conditions of the ADR |
| `mechanicalParity` (for example inline code) is a recorded claim | Inline code parity recomputed by the validator, with each difference mapped to a relevant finding (implemented in the producer) |
| In-page anchors are checked with the line-based reader only | A deterministic check against the consumer's rendered heading IDs, through a hash-bound consumer verification report that the producer validates (see [Consumer verification reports](#consumer-verification-reports)); the consumer command `npm run verify:publication` produces it |
| No dangerous command detection | Advisory detection (detector revision 1) whose signals the mandatory safety-directive coverage check requires to be traced (implemented in the producer) |

#### Evidence version 2 schema

The shape of gate revision 2 evidence is defined in [the localization schema](../curriculum/schema/localization.schema.json) and covered by synthetic schema tests (`tests/localization-evidence-v2.test.ts`). The producer validator validates a gate revision 2 record's evidence with `#/$defs/publicationEvidenceV2` and then applies the validator rules below (synthetic tests in `tests/localization-publication-v2.test.ts`); a gate revision 1 record's evidence is still validated with `#/$defs/publicationEvidence`. No real version 2 evidence exists. *(Updated by task L04-D9C-B7-A: this section first said that the consumer does not accept version 2 evidence; it has since Skill Tree ADR 0005, Amendment 7.)*

| Definition | Role |
| --- | --- |
| `publicationEvidence` | Evidence version 1, **unchanged**. Existing version 1 evidence keeps its meaning. |
| `publicationEvidenceV2` | Evidence version 2: `evidenceVersion: 2`, `gateRevision: 2`, `basis: technical-gates` only. |
| `publicationEvidenceVersioned` | Strict dispatch on `evidenceVersion`: `1` is read only as version 1 and only with `gateRevision: 1`; `2` only as version 2; any other value, or none, is rejected. Nothing is inferred or migrated between versions. |

Version 2 top-level fields, all required except `history`, unknown fields rejected at every object boundary:

| Field | Content |
| --- | --- |
| `locale`, `id`, `sourceHash`, `translationHash` | The whole-file binding, as in version 1. Every check and every AI and human result repeats `sourceHash` and `translationHash`; the validator will require each to equal this binding. There is no paragraph-level or per-directive evidence reuse. |
| `safetyDirectives` | The module's own inventory: `id`, `category` (version 1 enum), `concerns` (a possibly empty subset of the six concerns of the ADR), `riskAssessment` (`worstCredibleOutcome` `unrecoverable-harm`, `recoverable-lab-state` or `no-state-change`; `control` `direct` or `indirect`; `rationale`), `riskTier` and line ranges in the English and translated files. The schema derives the tier from the table in ADR 0001, Amendment 3, section 10.1: `critical` = unrecoverable harm and direct; `high` = unrecoverable harm and indirect, or recoverable lab state and direct; `standard` = everything else. A `no-state-change` directive is always `indirect`, and an `unrecoverable-harm` directive has at least one concern. A concern alone never makes a directive `critical`. Paths are not stored because the binding names the files. No directive ID is fixed by the schema, and no per-directive content hash exists. |
| `automatedValidation` | Layer A. `mandatory` checks (`result` `pass` or `fail`) and `advisory` checks (`result` `no-signals` or `signals`, with a matching `signalCount`) are separate lists with disjoint `checkId` enums, so an advisory check can never count as a mandatory pass. Each check records `performedAt`, both hashes, a `verification` reference (`producer-command`, `consumer-check` at a full commit, or a hash-bound `artifact`) and related `findingIds`. **A recorded `pass` is a claim, not proof that the check ran**; the validator recomputes every check it implements. Two required lists hold human-maintained mappings (see [Inline code differences and dangerous-command signals](#inline-code-differences-and-dangerous-command-signals)): `inlineCodeDifferences` (`differenceId`, `findingId`, `directiveIds`) and `dangerousCommandSignals` (`detectorRevision: 1` and `mappings`, each a `signalId` with `classification` `safety-directive` and at least one `directiveIds` entry, or `not-safety-relevant` with a human `decision`). Differences and signals are recomputed, never stored. |
| `aiReview` | Layer B. At least two `passes` with `purpose: assessment` (passes with `purpose: false-positive-reassessment` never count toward them); each names an `evaluator` (`actorKind: ai-model`, `provider`, `modelFamily`, `model`, `modelVersion`, `sessionId`, `participatedInTranslation`) and one result per directive: `directiveId`, `reviewedAt` (UTC timestamp), hashes, locations, `result` (`PASS`, `CLARIFICATION` or `FAIL`), `rationale`, `findingIds`, `humanEscalationRequired`. `independence.claimedLevel` is `strong`, `limited` or `insufficient`; `limited` and `insufficient` require a `limitationStatement`. `failResolutions` (possibly empty) records each false-positive resolution of an AI `FAIL`: `id`, `directiveId`, `failedPassIds`, a hash-bound `investigation`, at least one `reassessmentPassIds` entry, the connected `findingIds` and a human `decision`. No override field exists. |
| `humanSafetyReview` | Layer C. `isTranslationReview: false`; the `criticalRiskBaseline` (recorded by a person, with a timestamp, a rationale per directive, the concerns the entry covers (at least one), and `initial` or `revised` with the previous baseline and a rationale); the `reviewSet` with at least one typed trigger per member; and `results`, one per directive, by a `humanActor` (`actorKind: human`, account handle), with `reviewedOn`, `inspected: source-and-translation`, hashes, locations, `result` (`PASS`, `FAIL` or `NEEDS_CLARIFICATION`; a rationale is required unless `PASS`) and `findingIds`. An empty `results` list states honestly that no human result exists. |
| `findings` | The complete audit trail. Each finding has its original `id`, `aliases`, optional `locations` (`source` and `translation` line ranges in the whole bound files, without hashes, used to show its relevance to an inline code difference), a `class` (`translation`, `source-content`, `consumer-implementation`, `contract-imposed-limitation`, `test-coverage-limitation`), the normalized `impact` (the version 1 vocabulary plus `not-a-defect`, which is allowed only for, and required by, `test-coverage-limitation`), `origin` (`this-assessment`, or `prior-assessment` with a hash-bound reference, the `historicalClassification` (`scale` and verbatim `label`) and a human `normalization` (`impact` and a `decision` with rationale)), an attributed `classHistory` that changes the class only, and a `disposition`. The normalized impact equals `impact`. On the scale `gate-revision-1-impact` it also equals the label. A label starting with `Blocking` normalizes only to a safety impact. |
| `history` | Optional. `register` (the module's historical finding register) and `supersedes` (the evidence this evidence replaces), each a hash-bound artifact resolved on disk. See [Historical findings and superseded evidence](#historical-findings-and-superseded-evidence). |
| `limitations` | The version 1 statements (`semanticCorrectnessProven: false`, `humanTranslationReview: false`, `translatedTextExecuted`, `statement`) plus `entries`: one per limitation finding, naming its `findingId`, `impact`, `rationale`, `mitigatingControls` (description and compensating directive IDs) and `verification`. A `contract-imposed` entry also has the `contractRule`, at least one verification reference and an `acceptance` that is `pending` or `accepted` by a `humanActor` with date and rationale; with a safety impact it needs at least one compensating directive. A `test-coverage` entry has impact `not-a-defect`, a non-empty `notVerified` list, a `disclosure` and no acceptance; `translatedTextExecuted: false` requires such an entry. `not-a-defect` never states that the unverified behavior is safe. |

Dispositions are tied to the class by the schema:

| Class | Allowed dispositions |
| --- | --- |
| `translation`, `source-content` with a safety impact | `open`, `fixed` (producer commit and human decision), `false-positive` |
| `translation`, `source-content` with `editorial` impact | `open`, `fixed`, `accepted` (human decision), `false-positive` |
| `consumer-implementation` | `open`, `consumer-resolved` (consumer repository, full commit, `consumer-check` verification and human decision) |
| `contract-imposed-limitation`, `test-coverage-limitation` | `open`, `recorded-as-limitation` (decided by the limitation entry; the finding stays in `findings`) |

`false-positive` names an `aiFailResolution` (`failResolutionId`) and a human decision, and is allowed only when `identifiedBy` is `ai-review`. A finding identified by a person or by automated validation can never be withdrawn as a false positive. Every decision, acceptance, reclassification, normalization and baseline names a `humanActor`; an `aiActor` never fits those fields, and an AI result never fits a human result. The evidence has no publication authorization field: layer D stays in the publication record (`approvedBy`, `approvedAt`), and an evidence file that adds one is rejected.

**Effective independence (validator rule, implemented in the producer).** The validator does not trust `claimedLevel`. It computes the effective level from the evaluator metadata of the `assessment` passes that cover every inventory directive: **insufficient** when fewer than two such passes exist, when two passes share a `sessionId`, or when any pass has `participatedInTranslation: true`; **strong** when the qualifying passes come from at least two different `modelFamily` values; otherwise **limited**. A claim stronger than the computed level is an error; the effective level is the lower of the two. Insufficient blocks publication eligibility, and limited adds every `critical` directive to the required human-review set (trigger 6). Repeated sessions and translation-participating evaluators never count as independent reviewers.

**Whole-file invalidation and AI `FAIL` (policy of ADR 0001, Amendment 3, sections 10.4 and 10.5).** Any change to either bound file invalidates the whole evidence, and a new assessment is required for the new hashes. Directive-level content changes are not computed: `content-changed` is an optional reason the maintainer may add, never a computed requirement, and never a way to reuse an earlier result. An AI `FAIL` in an assessment pass blocks eligibility unless one of two things happens. Either the content is corrected (new hashes, new evidence), or an `aiFailResolution` shows a false positive: reassessment passes in sessions distinct from every other pass, by evaluators that did not participate in the translation, none of which returns `FAIL`, followed by the human decision. A human `PASS` on that directive is still required, but it is never sufficient on its own.

**Other validator rules the schema cannot express (implemented in the producer, task L04-D8B, except where noted):** unique directive, finding, pass, check and FAIL-resolution IDs; baseline coverage of every concern present in the inventory by an entry whose directive has the highest tier carrying that concern, with each entry's concerns a subset of its directive's concerns; every `FAIL` of an assessment pass covered by a resolution, or blocking; each resolution's failed passes returning `FAIL` and its reassessment passes covering the directive without `FAIL`, recorded after the failed passes, in new sessions and not before the decision date; every `false-positive` finding named by its resolution; every referenced directive and finding exists; every assessment pass covers every directive; locations equal the inventory, lie within the bound files and are non-blank with `startLine <= endLine`; all hashes equal the binding and the files; the required mandatory check set for gate revision 2 is present and passing; the computed human-review set (triggers 1, 2, 4, 5 and 6 and compensating directives; trigger 3 is replaced by whole-file invalidation) is contained in `reviewSet`, each recorded trigger is true, and every member has exactly one human `PASS`; `humanEscalationRequired` is consistent; the baseline was recorded before every AI result; dates are real and not later than `approvedAt`; each limitation entry matches exactly one finding of a limitation class with the same impact and the right category; the `classHistory` chain ends at the current class; and an `open` finding, a `pending` acceptance or a non-`PASS` human result blocks publication. Comparing findings, impacts and class histories with earlier evidence is implemented through `history.supersedes` (task L04-D8E-B; see [Historical findings and superseded evidence](#historical-findings-and-superseded-evidence)). *Earlier versions of this paragraph stated that it was not implemented because the validator read one evidence file only; that was true before task L04-D8E-B, and remains true for evidence without `history`.*

#### Inline code differences and dangerous-command signals

Added by task L04-D8D ([ADR 0001, Amendment 3, section 11](adr/0001-curriculum-localization-overlays.md#11-implementation-status-inline-code-differences-and-dangerous-command-signals-task-l04-d8d)). Both rules are producer validator rules for gate revision 2 only; gate revision 1 is unchanged.

**Inline code differences** (`inline-code-parity`, recomputed). Sections are delimited by headings and paired by position; when the heading counts differ the check fails. In each section the validator compares the ordered inline code spans with a longest common subsequence and reports each unmatched span individually: `MISSING` (English only), `ADDED` (translation only) or `REORDERED` (unmatched on both sides of the section with the same text). A span moved to another section is a `MISSING` and an `ADDED` difference. Each difference has the identifier `IC-S<section>-<kind>-<key>-<occurrence>`, where `<section>` is the heading index (0 before the first heading), `<key>` is the first eight upper-case hexadecimal digits of the SHA-256 of the NFC span text and `<occurrence>` counts the section's spans with that key on the English side (`MISSING`, `REORDERED`) or the translated side (`ADDED`). It depends only on the two files. A difference is **command-related** when the span names a recognized command (including `sudo` or `rm` alone) or a truncating redirection.

The check passes only when every difference has exactly one mapping and every mapping is valid:

| Rule | Rejected with |
| --- | --- |
| A difference has no mapping; a mapping names a difference the files do not contain; a difference is mapped twice; the finding does not exist | `PUBLICATION_EVIDENCE_INVALID`, and the recomputed check fails (`PUBLICATION_GATE_FAILED`) |
| The finding is unrelated: neither its `locations` nor its directives contain the difference's English line (`MISSING`, `REORDERED`) or translated line (`ADDED`, `REORDERED`) | as above |
| A mapped directive does not contain the difference, or the finding does not reference it | as above |
| The finding is `open`, `fixed` or `false-positive` (the difference is still present), `consumer-resolved`, or a test-coverage limitation | as above |
| A command-related difference is mapped to a finding without a safety impact, or with no directive | as above |
| A command-related difference names a directive outside the human-review set | `PUBLICATION_GATE_FAILED` through `safety-directive-coverage`; every member also needs a human `PASS` |

A finding listed in the check's `findingIds` no longer justifies any difference. A mapping is traceability; it is not proof that the difference is safe.

**Dangerous-command signals** (detector revision 1, advisory). The detector reads the translated Markdown. Executable contexts: fences whose info word is `sh`, `bash`, `shell`, `zsh`, `dash`, `ksh`, `posix` or empty; the `$ ` prompt lines of `console`, `shell-session` and `terminal` fences; and inline code spans whose command has an operand or a redirection (so `` `rm -i` `` in prose is a mention, `` `rm -i ./x` `` a signal). Not executable: `text`, `txt`, `output`, `plaintext`, `plain` and `log` fences, transcript lines without a prompt, fences in other languages, heredoc bodies, comments, quoted text (except command substitutions inside double quotes) and prose. Lines ending with a backslash are joined. The command is found after reserved words, variable assignments and the wrappers `sudo`, `doas`, `pkexec`, `run0`, `env`, `command`, `builtin`, `exec`, `nohup`, `nice`, `xargs` and `timeout`.

| Rule (code) | Detected |
| --- | --- |
| `recursive-or-forced-deletion` (`RFD`) | `rm` with `-r`, `-R`, `-f`, `--recursive` or `--force`; `find` with `-delete` or executing a removal command; `rsync --delete…` or `--remove-source-files` |
| `file-removal` (`FRM`) | any other `rm`; `unlink`; `shred` |
| `directory-removal` (`DRM`) | `rmdir` |
| `permission-change` (`PRM`) | `chmod`, `setfacl`, `chacl` |
| `ownership-change` (`OWN`) | `chown`, `chgrp` |
| `destructive-overwrite` (`OVW`) | `cp` and `mv` without `-n`, `--no-clobber` or `--update=none`; `install`; `truncate`; `ln -f`; `dd of=`; `tee` without `-a`; `rsync` without deletion |
| `privileged-operation` (`PRV`) | `sudo`, `doas`, `su`, `pkexec`, `run0` |
| `risky-redirection` (`RDR`) | `>` or `>|` to a file other than `/dev/null`, `/dev/stdout`, `/dev/stderr` or `/dev/tty`; not `>>` or descriptor duplication such as `2>&1` |

Each signal has the identifier `DC1-<code>-<key>-<occurrence>`, where `<key>` is taken from the context (`fenced-code` or `inline-code`) and the whitespace-normalized command line and `<occurrence>` counts equal code and key pairs in document order. One command can produce several signals (for example `sudo rm -rf` produces `PRV` and `RFD`).

The mandatory `safety-directive-coverage` check fails unless every signal has exactly one mapping. A mapping to a signal the detector does not produce, to a nonexistent directive, a duplicate mapping, or a `not-safety-relevant` decision that is not a person's, has an impossible date or a date after `approvedAt`, or concerns a signal on a line inside an inventory directive's translated location, is rejected (`PUBLICATION_EVIDENCE_INVALID`). An unmapped signal is `PUBLICATION_GATE_FAILED`. A recorded advisory `dangerous-command-detection` count that differs from the detector is `PUBLICATION_EVIDENCE_INVALID`; without that advisory record the coverage rule still applies. A link to a directive proves traceability, not semantic safety, and an unsupported `detectorRevision` is a schema error.

Known limits: the detector is line-based and syntactic. It does not resolve variables, aliases, functions or `eval`, does not read non-shell fences, and may report a syntax example in inline code that has an operand. A missed signal is a detector limitation, never evidence that a command is safe.

#### Consumer verification reports

Added by task L04-D8E-A ([ADR 0001, Amendment 3, section 12](adr/0001-curriculum-localization-overlays.md#12-consumer-verification-reports-task-l04-d8e-a)). These are gate revision 2 rules only; gate revision 1 is unchanged. The producer validates reports. *(Updated by task L04-D9C-B7-A: this paragraph first said that the consumer command was not implemented. The Skill Tree implements `npm run verify:publication` since its ADR 0005, Amendment 6.)* No real report exists.

**Reference.** The mandatory checks `consumer-rendered-anchors` and `producer-consumer-compatibility` must use `#/$defs/consumerReportCheckReference`:

```json
{
  "type": "consumer-check",
  "repository": "devops-skill-tree",
  "commit": "<consumer commit, 40 hex>",
  "command": "npm run verify:publication -- --locale pt-BR --module <id> --check <checkId>",
  "report": { "path": "curriculum/locales/pt-BR/publication/artifacts/<file>.json", "hash": "sha256:…" }
}
```

Every other mandatory check, and every advisory check, uses the general `verificationReference`, which cannot carry a `report`. A `consumer-check` without a report never establishes a check. The `consumer-check` reference of a `consumer-resolved` finding disposition is unchanged.

**Artifact location and hash** (`#/$defs/publicationArtifactReference`). A report is stored below `curriculum/locales/<locale>/publication/artifacts/`, using the locale of the evidence.

- **Allowed paths.** The path is repository-relative and normalized. Its segments use `a-z`, `0-9`, `_`, `-` and inner dots, and it ends in `.json`.
- **Rejected paths.** Absolute paths, drive letters, backslashes, empty segments, `.`, `..`, hidden segments and paths outside that directory.
- **Reading.** The loader reads artifacts recursively as raw bytes. It never follows a symbolic link, and it never reads a file whose real path differs from its repository path. Such entries are reported as `UNEXPECTED_ENTRY`.
- **Hash.** `hash` is `sha256:` followed by the SHA-256 of the raw bytes. For an NFC UTF-8 file it equals the text hash above.
- **Failure.** A missing, linked, modified or misplaced report fails the check closed.

Other artifact references of evidence version 2 are recorded claims, as before, and are not resolved on disk, except the historical artifacts of `history` (see [Historical findings and superseded evidence](#historical-findings-and-superseded-evidence)).

**Report** (`#/$defs/consumerVerificationReport`, report version 1). Unknown fields are rejected at every level, and there is **no result field**.

| Field | Content and producer check |
| --- | --- |
| `reportVersion`, `kind` | `1` and `consumer-verification-report`. Any other version is `CONSUMER_REPORT_UNSUPPORTED` and is not read further. |
| `checkId` | Must equal the check that references the report. |
| `producer` | `repository` must be `devops-engineer-roadmap`. At `commit`, read from the producer's Git history, the English module (`content.path`) and `docs/locales/<locale>/modules/<id>.md` must exist and hash to the bound hashes. Without Git history or the commit, the check fails closed. |
| `consumer` | `repository` must be `devops-skill-tree`, and `commit` must equal the reference commit. The producer cannot verify that the commit exists. |
| `module`, `sourceHash`, `translationHash` | Must equal the evidence binding. |
| `command` | `text` must equal the fixed command for the module and check (as must the reference `command`). `exitCode` is `0`. |
| `generatedAt` | Must equal the check's `performedAt`. |
| `supported` | Must include gate revision 2, evidence version 2 and the record's `localizationVersion`. Otherwise `CONSUMER_REPORT_UNSUPPORTED`. |
| `hashVectors` | Exactly the shared vectors `ascii`, `crlf-significant`, `nfd-normalized`, `nfc-input`, `byte-order-mark-significant`, `portuguese-markdown` and `json-text` (`LOCALIZATION_HASH_VECTORS`). Each has `inputBase64` (base64 of the UTF-8 input, so non-NFC input survives) and `hash`. The producer recomputes each hash with its own algorithm. |
| `renderedHeadingIds` | `consumer-rendered-anchors` only, forbidden otherwise. These are the heading IDs of the lesson body the consumer renders for the translation, in document order: every heading except the module H1, which the consumer removes (see **Rendered heading IDs** below). They must equal the producer's recomputation exactly, with no empty, repeated, missing, extra or reordered ID. Every required anchor target, recomputed from the bound translation, must be present and must be the ID of the heading it targets: every in-page link target and the translated objectives and completion-criteria anchors. |

**Rendered heading IDs** (task L04-D8E-C, [ADR 0001, Amendment 3, section 14](adr/0001-curriculum-localization-overlays.md#14-consumer-rendered-heading-ids-and-local-producer-checkouts-task-l04-d8e-c)). This replaces the earlier rule of one ID per Markdown heading, which no faithful report could meet: the Skill Tree removes the module's single H1, because its page renders the competency title, so the TFO translation's 30 Markdown headings render as 29 IDs. The producer recomputes the rendered body with `consumerRenderedHeadings` in [scripts/consumer-verification-report.ts](../scripts/consumer-verification-report.ts):

- **Excluded.** The level-1 heading. The consumer removes it before IDs are assigned, so it never consumes a slug, and no ID is synthesized for it. A translation that does not have exactly one H1 fails closed.
- **Included.** Every other ATX heading, in document order, at its own level.
- **ID** (corrected by task L04-D9C-B6-A, [ADR 0001, Amendment 3, section 14.7](adr/0001-curriculum-localization-overlays.md#147-implementation-note-renderer-inline-normalization-task-l04-d9c-b6-a)). The base slug is computed from the heading's **rendered** text, not from its [heading anchor](#heading-anchors): [scripts/rendered-heading-text.ts](../scripts/rendered-heading-text.ts) resolves backslash escapes, code spans (with the one-space padding rule), the references `&amp;` `&lt;` `&gt;` `&quot;` `&apos;` `&nbsp;` `&copy;` and every numeric reference, autolinks, inline link text and `*`/`_` emphasis and strong emphasis as the renderer does. The text is lowercased, every character except letters, marks, digits, `_`, `-` and spaces is dropped (tabs and non-breaking spaces included), and each space becomes `-`. A base slug already used by an earlier rendered heading receives the next free suffix `-1`, `-2`, …, as the renderer assigns it: `## A`, `## A`, `## A-1` render as `a`, `a-1`, `a-1-1`, and `## Same` after `# Same` renders as `same`. Accented letters are kept. `## _Termo_ x_y` renders as `termo-x_y` and `## A &amp; B` as `a--b`, although their heading anchors are `_termo_-x_y` and `a-amp-b`.
- **Not predicted: fail closed.** The check fails with `CONSUMER_REPORT_INVALID`, whatever the report lists, when a heading uses another named character reference, `~`, a bare or `www.` URL (also in a link destination), an ambiguous control or format character, or a character the renderer's slugger treats differently (such as `¹`, `½` or `Ⓐ`); or when a line outside fenced code is a setext underline under a non-blank line, an ATX heading after block quote or list markers, or an ATX heading indented by four or more columns, or a code fence marker that does not start in column 0 (indented, or after block quote or list markers; task L04-D9C-B6-A.1); or when any line contains a bare carriage return, U+2028 or U+2029. Some of these inputs render correctly in the consumer; refusing them is producer policy.
- **Comparison.** Position by position, as exact strings. A mismatch names the index, the heading line and the expected ID. Missing, extra (fabricated), reordered, repeated and empty IDs are rejected.
- **Targets.** Each required target is resolved to one heading with the producer's line-based anchors, as for every other anchor check. The consumer must render that heading with exactly the target ID. A target that resolves to the removed H1, or that a slug collision or the renderer's inline normalization moves to another ID (for example `#_termo_` for `## _Termo_`, which renders as `termo`), is rejected. Use plain text, asterisk emphasis or inline code in a linked heading.
- **Conformance vectors.** [tests/fixtures/consumer-rendered-headings.vectors.json](../tests/fixtures/consumer-rendered-headings.vectors.json) records, for synthetic documents, the heading IDs observed by running the consumer's renderer and whether the producer predicts or refuses each document. The producer tests exercise every vector; the consumer is to reuse the same bytes (ADR 0001, Amendment 3, section 14.7).

The producer's own heading anchors are unchanged and still generate no numeric suffix. The renderer numbering only predicts the consumer's output; if the prediction diverges from the renderer, a faithful report fails closed rather than being accepted. This changes which reports are consistent, not what a consistent report means: it is still never publication authorization.

**Local producer checkout** (section 14.4). The consumer command may read the producer content from a local checkout named by the environment variable `PUBLICATION_PRODUCER_CHECKOUT` (`PRODUCER_CHECKOUT_VARIABLE`) instead of its pinned snapshot. The variable is execution context, not command identity: the recorded `command` stays exactly `npm run verify:publication -- --locale <locale> --module <module-id> --check <checkId>`, so a command text that includes the variable is rejected. `producer.commit` records the commit actually read, and that commit must contain the files with the bound hashes. The report has no field claiming an import into the published snapshot (an unknown field is rejected), and producing it requires no publication approval, push or re-pin. No schema change was needed.

**Trust limits.** A report that passes is consistent with the bound files, the named producer commit and everything the producer can recompute. It does **not** prove that the consumer ran: every value the producer checks can also be computed without the consumer. Proof needs a re-execution of the command at the consumer commit, compared with the stored report. The producer cannot perform it. The consumer implements it as `npm run reproduce:reports` (Skill Tree ADR 0005, Amendment 11), which establishes that a report is reproducible, not that or when the original execution happened; its execution in the real publication workflow has not been verified by this repository. A recorded `pass`, a report that looks successful and a valid report are never publication authorization.

#### Historical findings and superseded evidence

Added by task L04-D8E-B ([ADR 0001, Amendment 3, section 13](adr/0001-curriculum-localization-overlays.md#13-historical-findings-and-superseded-evidence-task-l04-d8e-b)). Gate revision 2 only; gate revision 1 and evidence version 1 never read these artifacts. **No real register or superseded evidence exists, and the TFO historical findings have not been transcribed or verified.**

Evidence version 2 may carry an optional `history`:

```json
"history": {
  "register": { "path": "curriculum/locales/pt-BR/publication/artifacts/<id>/historical-findings.json", "hash": "sha256:…" },
  "supersedes": { "path": "curriculum/locales/pt-BR/publication/artifacts/<id>/superseded/<file>.json", "hash": "sha256:…" }
}
```

At least one of the two is present. Both use `#/$defs/historicalArtifactReference`.

**Artifact location and integrity.** Historical artifacts are resolved by the same resolver as consumer verification reports (`resolvePublicationArtifact`), with a module scope:

- The path is below `curriculum/locales/<locale>/publication/artifacts/<id>/`, for the locale and module of the evidence, with the segment rules of [Consumer verification reports](#consumer-verification-reports). Another locale, another module, traversal, hidden segments and absolute paths are rejected, by the schema pattern first and by the validator independently.
- Registers and superseded evidence are `.json`. A repository historical source is `.json` with `format: json` (it must parse) or `.md` with `format: markdown` (it must be strict UTF-8). Any other extension or a mismatch is `PUBLICATION_ARTIFACT_INVALID`.
- Files are read as raw bytes and never through a symbolic link or a linked directory. The hash is SHA-256 over the raw bytes. Missing or linked is `PUBLICATION_ARTIFACT_INVALID`, and modified is `PUBLICATION_ARTIFACT_HASH_MISMATCH`.
- Registers and superseded evidence must also be NFC UTF-8 JSON.

**Historical finding register** (`#/$defs/historicalFindingRegister`, register version 1). Unknown fields are rejected at every level.

| Field | Content and validator check |
| --- | --- |
| `registerVersion`, `kind` | `1` and `historical-finding-register`. Any other version is `HISTORICAL_REGISTER_INVALID` and is not read further. |
| `module` | `locale` and `id`; must equal the evidence. |
| `scales` | `{ id, description }` per classification scale; IDs are unique. |
| `sources` | `{ sourceId, availability: repository, format, artifact }` or `{ sourceId, availability: private, format, description, hash }`. IDs are unique. A repository source must resolve to its hash. A private source is never read. |
| `findings` | `{ id, aliases, sourceId, historicalClassification }`. IDs are unique; an alias is never its own ID, another finding's ID or another finding's alias; `scale` and `sourceId` are declared. No impact, disposition or result is stored. |
| `transcription` | `preparedBy` (a `humanActor` or an `aiActor`) and `fidelityConfirmation`: `pending`, which blocks publication (`PUBLICATION_GATE_FAILED`), or `confirmed` by a `humanActor` with `confirmedAt` (a real date, not after `approvedAt`) and a `rationale`. |

The register is a transcription. **Passing validation does not show that it is faithful to its sources**; only the recorded human fidelity confirmation states that, and the validator cannot verify that the person compared anything.

**Continuity with the register** (`HISTORICAL_FINDING_DISCONTINUITY`):

- every register finding is in `findings` under its original `id`, whatever its disposition, including findings recorded as limitations;
- it keeps every historical alias;
- its `origin.type` is `prior-assessment`; `this-assessment` would relabel it as a new finding;
- its `origin.historicalClassification` equals the register entry exactly, so the label and scale are verbatim;
- its `origin.reference.hash` equals the hash of the register source the entry names. `origin.reference` keeps its meaning as a recorded claim; this is an added consistency check;
- no other finding uses a historical ID or alias as its ID or alias;
- every finding with a `prior-assessment` origin is in the register, and evidence with such a finding must name a register.

**Supersession** (`PRIOR_EVIDENCE_INVALID` for the chain, `HISTORICAL_FINDING_DISCONTINUITY` for its content). The superseded file must be evidence version 2 (nothing is migrated from version 1), schema-valid and for the same locale and module. Its own `supersedes` is followed iteratively, for at most `MAX_SUPERSESSION_DEPTH` (8) files, and a path or hash visited twice is a cycle. A longer or cyclic chain fails closed and is never truncated. For each pair, later against earlier:

| Element | Rule |
| --- | --- |
| Finding IDs | Every earlier finding is present, whatever its disposition. No later finding uses an earlier finding's ID or alias as its own. |
| Aliases | Every earlier alias is kept. |
| Origin | A `prior-assessment` reference and historical classification are kept unchanged. |
| Impact | A safety impact never becomes `editorial` or `not-a-defect`. Any other change needs a new human normalization decision (`origin.normalization.decision` differs from the earlier one). A finding without a normalization cannot change its impact. |
| Class history | The earlier `classHistory` is a prefix of the later one. New entries start from the earlier class, and a class change needs at least one new entry. Each entry is recorded by a `humanActor` (schema). |
| Disposition | A `fixed` or `consumer-resolved` finding that keeps that disposition keeps its `resolution`. A disposition may change; the finding never disappears because of it. |
| Register | A register is never dropped. A later register keeps every finding, source and scale of the earlier register unchanged, and may add entries. |

No result of superseded evidence is reused, and nothing is recomputed against its content, which no longer exists in the current files. There is no paragraph-level evidence reuse.

**Limits.** The producer verifies paths, hashes, versions, schemas, identities and the continuity rules above. It cannot verify that a transcription is faithful, that a private source exists or contains what the register claims (only that the attributed findings carry its recorded hash), that superseded evidence was valid for its own content, that a register lists every finding an earlier assessment recorded, or that any recorded person acted. Those rest on the human fidelity confirmation, review of the commit that adds the artifacts, and repository access control. Private assessment files such as `.project-evidence` are never read, copied or referenced by path.

*Since task L04-D9C-B1, the evidence no longer decides which of these obligations apply: the module's historical baseline does ([Historical baselines](#historical-baselines)). Leaving `history`, `history.register` or `history.supersedes` out never removes an obligation that the baseline records.*

#### Historical baselines

Added by task L04-D9C-B1 ([ADR 0001, Amendment 4](adr/0001-curriculum-localization-overlays.md#amendment-4-independent-historical-baselines-task-l04-d9c-b1)) to close blocker B2 of audit L04-D9C-A: without it, gate revision 2 evidence could omit `history` while historical findings existed, remove a finding from both a new register and the evidence, or omit `supersedes`, and still be publishable. Gate revision 2 only. **No real baseline exists, and no TFO baseline, register or evidence has been created.**

**Location and discovery.** One file per module translation, `curriculum/locales/<locale>/publication/baselines/<id>.json` (`historicalBaselinePath`). The validator derives the path from the **publication record's** locale and module. Evidence never names a baseline; `history` accepts only `register` and `supersedes`, so a `history.baseline` field is a schema error. The loader reads only regular `<id>.json` files in `baselines/`; a symbolic link, a subdirectory or another file is `UNEXPECTED_ENTRY` and is not read.

**Shape** (`#/$defs/historicalBaseline`, baseline version 1). Unknown fields are rejected at every level.

| Field | Content and validator check |
| --- | --- |
| `baselineVersion`, `kind` | `1` and `historical-baseline`. Any other version is `HISTORICAL_BASELINE_INVALID` and is not read further. |
| `module` | `locale` and `id`; must equal the locale and module of the path. |
| `decision` | A `humanDecision`: `decidedBy` (a `humanActor`), `decidedAt` (a real date, not after `approvedAt`) and a `rationale`. |
| `applicability` | Exactly one state, below. |
| `evidenceContinuity` | `{ status: first-evidence }`, or `{ status: supersedes, evidence }` with a `historicalArtifactReference` to the archived earlier evidence. |
| `revision` | `{ type: initial }`, or `{ type: revised, previous }` with a `historicalArtifactReference` to the archived earlier baseline. |

**Historical applicability.** Missing and unknown never mean "no history".

| State | Meaning | Gate revision 2 outcome |
| --- | --- | --- |
| No baseline file | Applicability is unknown | `HISTORICAL_BASELINE_MISSING`; not publishable |
| Baseline without `applicability`, or another status | Malformed | `HISTORICAL_BASELINE_INVALID`; not publishable |
| `unknown` | A person has not yet established whether historical findings exist | `HISTORICAL_APPLICABILITY_UNKNOWN`; not publishable, whatever the evidence records |
| `no-historical-findings` | A person established that no earlier assessment recorded a finding | No register and no historical finding is required. Evidence that names a register is rejected until the baseline is revised. |
| `historical-findings` | Earlier assessments recorded findings | `register` (a `historicalArtifactReference`) and `requiredFindings` (at least one `historicalFindingEntry`) are mandatory |

**Register binding** (`historical-findings`). The bound register must resolve to its hash, be a valid register for the module, and list **exactly** the `requiredFindings`: the same IDs, each entry identical in `aliases`, `sourceId` and `historicalClassification`. A missing, extra or different entry, a duplicate ID or an ambiguous alias among `requiredFindings`, and an unreadable register are `HISTORICAL_BASELINE_INVALID`. The fidelity confirmation of the register is required as before when the evidence names it (`PUBLICATION_GATE_FAILED` while `pending`).

**Obligations of the evidence** (`HISTORICAL_FINDING_DISCONTINUITY` unless stated):

- With `historical-findings`, the evidence must name a register. It is the baseline's register (same path and hash) or a register that keeps every finding, source and scale of the baseline's register unchanged and may add entries. Every required finding is present in `findings` with its ID, aliases, `prior-assessment` origin and verbatim label, checked against the evidence's register and, when the evidence names another register or none, directly against `requiredFindings`.
- With `no-historical-findings`, the evidence names no register.
- With `first-evidence`, the evidence supersedes nothing (`PRIOR_EVIDENCE_DISCONTINUITY`).
- With `supersedes`, the evidence's `history.supersedes` equals the required reference, path and hash (`PRIOR_EVIDENCE_DISCONTINUITY` when it is missing or different). The required evidence must itself resolve and be schema-valid evidence version 2 for the module (`PRIOR_EVIDENCE_INVALID`). The supersession rules above then apply unchanged, including the bound, cycle detection, impact downgrade protection and class history.

**Revisions** (`HISTORICAL_BASELINE_INVALID`). A revised baseline names its archived predecessor, which must resolve to its hash below `artifacts/<id>/`, be a valid baseline for the same module, and is checked in turn, for at most `MAX_BASELINE_REVISION_DEPTH` (8) baselines with cycle detection by path and hash. For each pair, the later baseline:

- is not decided before the earlier one;
- keeps `historical-findings` once recorded, and never returns to `unknown` after `no-historical-findings`;
- keeps every earlier required finding unchanged and may add findings;
- keeps the earlier required evidence, or requires evidence whose own `history.supersedes` is exactly the earlier required evidence. Continuity is never reset to `first-evidence`.

**Standalone validation.** A baseline that no gate revision 2 record consumes is still checked on its own (version, schema, module, register binding, required evidence, revisions). A baseline whose module is not a canonical module is `HISTORICAL_BASELINE_INVALID`. Gate revision 1 records never read a baseline and are unaffected by its content. *(Since ADR 0001, Amendment 5, a gate revision 1 `technical-gates` record is never eligible, whatever the baseline records or whether one exists; gate revision 1 can no longer avoid a baseline's obligations.)*

**No circular binding.** A baseline references a register, earlier evidence and an earlier baseline. None of those references a baseline, and evidence never references one. The record references the evidence by hash, and nothing references the record.

**Trust boundary and limits.** The validator checks that a baseline is consistent and that the evidence meets it. It cannot establish that the baseline is authoritative:

- The baseline is a mutable repository file. Its authority rests on the maintainer's review of the commit that creates or changes it, and on repository access control, never on its content, its hash or its passing validation. `decision.decidedBy` is an identity claim, like `approvedBy`.
- Deleting the baseline is detected (`HISTORICAL_BASELINE_MISSING`). Rewriting it in place, replacing it with a new `initial` baseline, or rewriting it together with its archived predecessors is **not** detectable by the validator, which reads one working tree and no Git history for baselines. Such a change is visible only in the commit history and its review. A commit that changes a baseline is a governance change and must be reviewed as one, separately from the evidence it enables.
- `no-historical-findings` and `requiredFindings` are human determinations. The validator cannot verify that no earlier assessment exists or that the required findings are complete.

#### Publication contract conformance

Added by task L04-D9C-B7-A. [tests/fixtures/publication-conformance.v1.json](../tests/fixtures/publication-conformance.v1.json) (`conformanceVersion` 1) is a compact, versioned set of declarative scenarios that both repositories run against their own validators. It changes no schema, validator, gate revision or anchor rule, and it is not evidence of any real translation: every module, hash, person, model session, finding and decision in it is synthetic, and the module ID is `synthetic-module`. It consolidates the security-relevant scenarios of earlier differential work (audit L04-D9C-A, consumer tasks L04-D9B and L04-D9C-B2) into permanent tests. The producer runner is `tests/publication-conformance.test.ts`.

**Expectations come from the contract.** Each scenario names the `rule` (ADR section or contract table) its expectation is derived from, an `area`, a `fixture`, a `description` and a deterministic list of `ops`. `expect` gives the eligibility `decision` (`publishable` or `not-publishable`) and the diagnostic `categories` that must be reported; other diagnostics may also appear. A scenario may give a different expectation for a named validation context in `contexts`, with the `basis` for the difference, and may record a `trustBoundary` or the `source` of an earlier differential case. A validator that disagrees with a scenario is a finding to investigate, never a reason to edit the expectation to match it.

**Format.**

| Element | Meaning |
| --- | --- |
| `documents` | Named synthetic files: the English and translated Markdown (text), records, evidence, baselines, reports, register and historical source. Content hashes are written as the tokens `{{sourceHash}}` and `{{translationHash}}`, the report producer commit as `{{producerCommit}}`, and every bound reference hash as `sha256:000…0`. |
| `fixtures` | `gr1` (gate revision 1, `technical-gates`), `gr2` (gate revision 2, strong independence, baseline without historical findings), `gr2-false-positive` and `gr2-history`. The last two `extend` `gr2` with their own `ops`; each fixture is publishable on its own. *(Since ADR 0001, Amendment 5, `gr1` is structurally valid but not publishable; `gr1-human-review-valid` derives the publishable gate revision 1 `human-review` case from it.)* |
| Targets | `english`, `translation`, `overlay`, `evidence`, `baseline`, `report:<checkId>` and `artifact:<repository path>`. Each maps to one repository path. |
| `ops` | `set` (a JSON pointer, or the whole file when the pointer is absent), `remove` (a JSON pointer, or the whole file), `append` (to an array), `copy` (from a target or `document:<name>`) and `replace` (text, exactly one occurrence). An op with `stage: "after-binding"` models a change made after the file was referenced. `after-binding` is the only stage; any other value, and any stage on a fixture's own `ops` (which always run before binding), is a fixture error and the operation is never skipped. |
| `unbound`, `contentBinding`, `producerCommit` | Exceptions to binding: targets whose references keep their written hash; `original` to bind the content tokens to the unmodified Markdown (a stale publication); `absent` or `other-translation` for the producer commit of the reports. |
| `categories` | Contract-level diagnostic categories. Each lists the producer codes it covers; the consumer's publication problem codes use the category names. `publication-stale` is a fallback, not a defective record. |
| `contexts`, `executedContexts` | The five validation contexts below, and the three that scenarios are executed in. |
| `headingVectors` | The path, version, case count and SHA-256 of the existing [heading conformance vectors](#consumer-verification-reports). They are referenced, not repeated; the producer test fails if their bytes change. |
| `materialization` | The exact steps every runner follows, also listed below. |

**Materialization.** (1) Start from the fixture's documents (an extending fixture first applies its own ops), then apply the scenario's ops without a stage, in order. (2) Replace each JSON string equal to a token: the content tokens with the hash of the current English or translated Markdown (with `contentBinding: original`, of the unmodified documents), and `{{producerCommit}}` with the producer commit; a runner without producer Git history uses forty `1` characters. (3) Bind every JSON object with string `path` and `hash` members, in any file, whose `path` names the evidence, a report or an artifact of the scenario: its hash becomes `sha256:` and the SHA-256 of that file's serialized bytes, unless the target is listed in `unbound`. A file is serialized after its own references are bound; a cycle is a fixture error. (4) Apply the `after-binding` ops and serialize the changed files again without rebinding. A string document is written as is; any other document as `JSON.stringify(value, null, 2)` and a line feed, in UTF-8. A `{{…}}` token that remains in any written file (an unknown token, a token inside a longer string, or a token in Markdown) is a fixture error. By default the producer commit contains exactly the final English and translated Markdown; `absent` means no such commit exists, and `other-translation` means the committed translation ends with the extra line `Conteúdo diferente.`.

**Producer execution.** The runner writes each scenario as a synthetic producer repository (manifest, one competency, a track, the Markdown, the overlay, evidence, baseline and artifacts), commits the English and translated Markdown with Git under fixed identities and dates, and runs `validateCurriculumRepository`, the path of `npm run validate:curriculum`, in development and strict mode. Nothing is mocked: the real loaders, schema, publication validators, artifact resolver and `git cat-file` reader run. A category is required as an error in both modes, except `publication-stale`, which is a warning in development and an error in strict mode. The fixture tests also check its own shape, that it contains no real module ID or real TFO hash, and that every area has rejected scenarios.

**Validation contexts.** Identical applicable inputs must lead to the same eligibility decision in every executed context. Diagnostics may differ where the contract defines different checks:

| Context | Executed by the scenarios | What it can establish |
| --- | --- | --- |
| `producer-repository` | Producer tests | Everything in this contract, with the producer commit of each report read from local Git history. Without that commit the report fails closed. |
| `consumer-import` | Consumer tests (task L04-D9C-B7-B; implemented locally in Skill Tree `865e04f`) | The same decisions, with the producer commit read from the producer repository being imported. |
| `consumer-snapshot` | Consumer tests (task L04-D9C-B7-B; implemented locally in Skill Tree `865e04f`) | Validation of an imported snapshot without producer Git history (`validate:snapshot`, build). It cannot read a report's producer commit, so it accepts the two `report-producer-commit-*` scenarios. That acceptance is not verification of Git objects it cannot see and is not authorization to deploy. |
| `independent-provenance` | No (documented) | The consumer's `verify:provenance` (Skill Tree ADR 0005, Amendment 10): re-import of the authorized pin from the canonical repository, and baseline continuity between the previous and the candidate pin. It is the only context that detects `baseline-replaced-in-place`, which every working-tree validator accepts (ADR 0001, Amendment 4, section 3). |
| `report-reproduction` | No (documented) | The consumer's `reproduce:reports` (Skill Tree ADR 0005, Amendment 11): the stored report equals a fresh run of the recorded command at the recorded consumer commit, except `generatedAt`. It establishes reproducibility, never that or when the original execution happened. |

A weaker context never substitutes for a stronger one. In particular, an accepted snapshot is not independent provenance, and passing any context is not publication authorization.

**Consumer synchronization (task L04-D9C-B7-B).** The Skill Tree must not read the producer working tree in its unit tests and must not depend on this repository at run time. It must:

1. Copy `tests/fixtures/publication-conformance.v1.json` byte for byte from the producer commit that introduced this section (task L04-D9C-B7-A), record that commit, the byte length (114,967 bytes) and the SHA-256 `a2c95f52b8b9fe8084756f870d71edb68559730ef2b6c21f17a0b7f571131f05`, and fail its tests if the copied bytes differ. Copy `tests/fixtures/consumer-rendered-headings.vectors.json` from the same commit; its SHA-256 must equal `headingVectors.sha256`.
2. Implement the materialization steps above independently, with its own hash functions, and require `conformanceVersion` 1, 84 scenarios and unique IDs. An unknown op, target, category, context or version fails the test; it is never skipped.
3. Run every scenario in `consumer-import` (through its real import path with a producer Git repository whose commit it creates) and in `consumer-snapshot` (through `validateSnapshot` without producer history). The module ID `synthetic-module` must be a canonical module of the synthetic snapshot; it must not be replaced by a real module.
4. Require the decision of `contexts[<context>]` when present, otherwise of `expect`, and every listed category among the reported problem codes. A stale publication is the `publication-stale` category: a valid snapshot whose module publication state is stale and falls back to English. A publishable scenario must yield a verified `technical-gates` publication that keeps `status: draft`.
5. Report every disagreement with a minimal scenario instead of changing an expectation, weakening a validator, or excluding a scenario.
6. Correct its documentation where it describes the producer as lacking a permanent conformance suite, and record the copied commit and hash in a Skill Tree ADR amendment.

A preview of these scenarios against the Skill Tree's snapshot validator at `60c4ff0dac649d017288c781710ffc2f7bd0ee4f`, run in an isolated copy and not committed to either repository, matched every expected decision and category in both consumer contexts (168 evaluations). That preview used the validator's producer-file reader rather than the full importer, so step 3 still has to be done.

*Status (task L04-D9C-D2-A, finding F-07 of audit L04-D9C-C): the paragraph above and the steps before it describe task L04-D9C-B7-A. The consumer runner is no longer pending. It was implemented locally in Skill Tree commit `865e04f56a5e4b5b30f20659586cedb7eb82f95e` (ADR 0005, Amendment 13), with its own materializer, from the fixture of producer commit `fd06cf895a72b1243bb1ba15bfeda22323f87f40` (114,967 bytes, SHA-256 `a2c95f52…1f05`, 84 scenarios); the deployment continuity correction followed locally in `774569d164a45e88101d29cd9a6a8d464b31bc9e` (ADR 0005, Amendment 14). Both were independently audited (audit L04-D9C-C) and are verified through synthetic tests only. Operational verification on GitHub (workflow runs, deployments, repository settings) is pending, and the consumer's latest full suite has not been recorded as passing in a single execution. The consumer has not yet synchronized the fixture changes below (task L04-D9C-D2-B).*

*Status update (task L04-D9C-F, see [ADR 0001, Amendment 6](adr/0001-curriculum-localization-overlays.md#amendment-6-historical-obligations-across-publication-mechanisms-and-engineering-foundation-closure-task-l04-d9c-f)): the last two sentences above are outdated. The consumer synchronized the fixture changes below (121,409 bytes, SHA-256 `957ad0fa…657a`, 90 scenarios) locally in Skill Tree commit `6504e9c6ab19daf8a6f7d8b1480dac1ce4585a88` (ADR 0005, Amendment 15). The closure verification L04-D9C-E recorded each repository's full suite passing in one complete execution (783 producer and 1,269 consumer tests) and 270 canonical evaluations across `producer-repository`, `consumer-import` and `consumer-snapshot` with no unexpected divergence. Synthetic verification only: remote integration and operational verification on GitHub are pending.*

**Fixture versioning.** `conformanceVersion` changes only when the format or meaning of an existing element changes (a field, operation, stage, target, token, category, context or materialization step). Adding scenarios, or changing an expectation because the contract changed, keeps the version; such a change is detected by the byte and SHA-256 pin of each runner and is listed below with its reason. A consumer that copied an earlier version of the file keeps running the earlier expectations until it re-copies.

**Changes by task L04-D9C-D2-A** ([ADR 0001, Amendment 5](adr/0001-curriculum-localization-overlays.md#amendment-5-gate-revision-2-is-mandatory-for-technical-gates-publication-task-l04-d9c-d2-a)). `conformanceVersion` stays 1 (no element changed its format or meaning). The file is now 121,409 bytes with SHA-256 `957ad0fa7aa44dcb5b10794c2b892212c498cf66482066654b5f1cb1016a657a`: 90 scenarios, 9 publishable and 81 not publishable (before: 114,967 bytes, `a2c95f52b8b9fe8084756f870d71edb68559730ef2b6c21f17a0b7f571131f05`, 84 scenarios, 9 and 75). No scenario ID was removed or renamed and the heading vectors are unchanged.

| Scenario | Change | Expectation |
| --- | --- | --- |
| `gr1-valid` | Existing; expectation changed by the policy (rule and description updated) | Was publishable; now not publishable, `publication-gate-revision` |
| `gr1-technical-gates-applicability-unknown` | Added | Not publishable, `publication-gate-revision` |
| `gr1-technical-gates-historical-findings` | Added | Not publishable, `publication-gate-revision` |
| `gr2-history-downgraded-to-gr1` | Added | Not publishable, `publication-gate-revision` |
| `gr2-downgraded-to-gr1-baseline-removed` | Added | Not publishable, `publication-gate-revision` |
| `gr1-basis-switched-to-human-review` | Added | Not publishable, `publication-basis-mismatch` |
| `gr1-human-review-valid` | Added | Publishable, basis `human-review`, status `reviewed` |

The other `gr1` scenarios (`basis-status-mismatch`, `stale-english`, `record-source-hash-differs-from-provenance`, `gr1-gate-missing`, `gr1-open-finding`) and `gr1-record-with-gr2-evidence` keep their expectations: they were already not publishable, and their own categories are still required and reported; the producer now also reports `UNSUPPORTED_GATE_REVISION` for them, which the format allows. For the consumer synchronization (task L04-D9C-D2-B), steps 1, 2 and 4 above change as follows: copy the file from the producer commit of task L04-D9C-D2-A and pin the new byte length, SHA-256 and 90 scenarios; and a publishable scenario yields a verified publication of the basis its overlay records (`technical-gates` keeping `status: draft`, or `human-review` with `status: reviewed`), never one of another basis.

#### Artifact references and trust boundaries

Task L04-D9C-B7-A inventoried every reference whose content, provenance or execution the validators do not establish independently (finding M3 of audit L04-D9C-A). None of them defeats a check the contract declares mandatory and verified; each is a documented trust boundary, and the operational review in the last column is required before any real publication. No private historical evidence was read or copied for this inventory.

| Reference | What the validators verify | What stays a recorded assertion | Hash over accessible bytes | Private by design | Responsible review | Classification |
| --- | --- | --- | --- | --- | --- | --- |
| `publication.evidence` | Fixed path; raw-byte hash; schema; binding to the record | — | Yes | No | Maintainer, as part of the approval | Verified |
| `approvedBy`, `approvedAt` | Presence, handle shape, real date, not before the evidence | That the named person decided and was authorized ([Approval authority](#approval-authority)) | No | No | Maintainer decision; review of the commit adding the record | Documented trust boundary; real publication needs the explicit maintainer decision |
| Human safety review results and `criticalRiskBaseline` (`recordedBy`, `recordedAt`) | Human actor, dates, hash and location binding, review-set completeness, PASS per member | That a person read both texts and recorded the result honestly | No | No | Maintainer, with the named reviewer | Documented trust boundary |
| `criticalRiskBaseline.revision.previous` | Shape | The earlier baseline it names (not resolved on disk) | No | May be | Maintainer | Documented trust boundary; future improvement: resolve it like historical artifacts |
| AI pass `evaluator` metadata | Effective independence computed from it; separation from the translation | Provider, model, version, session and non-participation | No | Session records may be private | Maintainer, against retained session records | Documented trust boundary |
| `aiFailResolution.investigation.artifact` | Shape; the reassessment passes, their independence and order, and the human decision are enforced | The investigation's content (not resolved on disk) | No | May be | Maintainer, before the decision | Documented trust boundary (section 12.3 of ADR 0001, Amendment 3); future improvement: an optional resolved artifact |
| `fixed` resolution (`repository`, `commit`) | Shape; the current files are bound by hash and fully reassessed | That the commit exists and made the correction | No | No | Maintainer | Documented trust boundary; future improvement: check the commit in producer history |
| `consumer-resolved` resolution and its `consumer-check` | Shape; resolution and verification name the same repository; human decision | That the consumer commit exists and the check ran | No | No | Maintainer, against the consumer repository | Documented trust boundary (section 12, unchanged for dispositions); future improvement: a hash-bound consumer report |
| Limitation `verification` references and `contractRule` | Shape; impact and class consistency; human acceptance; human PASS on compensating directives | The referenced artifacts, commands and checks | No | May be | Maintainer, when accepting the limitation | Documented trust boundary |
| `content-changed.previousAssessment` | Shape; never makes an earlier result reusable | The earlier assessment | No | May be | Maintainer | Documented trust boundary (informational only) |
| `findingOrigin.reference` | Shape; with a register, equal to the hash of the attributed register source | The prior assessment's content when its source is private | Only through a repository source | May be | Maintainer, with the fidelity confirmation | Documented trust boundary |
| `history.register` and repository historical sources | Restricted path, raw-byte hash, schema, module, continuity; a person's confirmed fidelity confirmation is required | That the transcription is faithful and complete | Yes | No | The person confirming fidelity; maintainer | Documented trust boundary |
| Private historical sources | The recorded hash equals the origin hash of the findings attributed to it | That the source exists, has that hash and contains those findings | No | Yes | The person confirming fidelity | Documented trust boundary; the evidence should disclose reliance on it (not validated) |
| `history.supersedes` and the baseline's required evidence and archived predecessors | Restricted path, raw-byte hash, schema, module, chain bound and cycles, continuity rules | That earlier evidence was ever valid for its own content | Yes | No | Maintainer | Documented trust boundary |
| Historical baseline | Location derived from the record, schema, module, register agreement, obligations of the evidence, revision chain | Its authority, the truth of `no-historical-findings`, completeness of `requiredFindings`; an in-place rewrite or replacement in one working tree | Yes (its references) | No | Maintainer decision in a separately reviewed governance commit; the consumer's `verify:provenance` checks continuity between authorized pins | Documented trust boundary |
| Consumer verification reports | Restricted path, raw-byte hash, schema, bindings, command identity, producer commit content from Git, recomputed anchors and hash vectors | That the consumer ran the command, and when | Yes | No | Consumer `reproduce:reports` in the publication workflow (reproducibility); maintainer | Documented trust boundary; operational verification of the workflow is pending |
| `producer-command` verification of mandatory checks | The check itself is recomputed by the validator or established by the repository validation stage | The recorded command text | Not applicable | No | — | Verified by recomputation |
| Gate revision 1 evidence gates (assessors, spot-check performer, mechanical parity) | Shape, required gates per basis, dates, bindings | Every assessment and its result | No | May be | Maintainer | Documented trust boundary (gate revision 1, unchanged); since ADR 0001, Amendment 5 they never make a `technical-gates` translation publishable |
| `status: reviewed`, `reviewedBy`, `reviewedAt` (version 1 `reviewed` path and `human-review` basis) | Shape, handle, real date; for `human-review`, equal to the evidence's `humanTranslationReview` | That a genuine full human translation review took place | No | No | Maintainer, reviewing the commit | Documented trust boundary; the only remaining publication paths that do not read a historical baseline (open policy question, ADR 0001, Amendment 5, section 4; decided as a non-automated operational policy in ADR 0001, Amendment 6) |

### Commands

```sh
npm run validate:curriculum
npm run validate:curriculum -- --strict-translations
```

Warnings go to standard error and do not change the exit status; errors fail the command at the `localization` stage with status `1`. When `curriculum/locales/` or `docs/locales/` exists, the success output adds a coverage line per locale (publishable, draft, outdated and missing counts for competencies, tracks and modules). An unknown option is rejected. Without either directory the command and its result are identical to before. Module coverage counts every competency module as translatable, so `missing` equals the number of modules without an overlay.

Not implemented in this repository: reviewed or published translated modules (the six `pt-BR` module overlays are unreviewed version 1 drafts with no publication record), `curriculumVersion` policy for overlays, and translation of code comments. Snapshot import, consumer support for `localizationVersion` 2 and Markdown rendering are consumer behavior, implemented in the Skill Tree (its ADR 0005); this repository defines only the producer contract, including the [rendered heading prediction](#consumer-verification-reports) used to validate consumer reports. *(Updated by task L04-D9C-B7-A; this sentence previously listed those consumer capabilities as not implemented.)* Competency and track hashes cover title and summary only, so a module edit does not make a competency overlay stale; module overlays have their own hash over the whole English Markdown.

## Tool references

- [Ajv JSON Schema dialect support](https://ajv.js.org/json-schema.html)
- [Ajv validation options](https://ajv.js.org/options.html)
- [Vitest setup and runtime requirements](https://vitest.dev/guide/)
- [Node.js releases](https://nodejs.org/en/about/previous-releases)
