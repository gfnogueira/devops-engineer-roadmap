# ADR 0001: Curriculum localization overlays

Status: **Architectural direction approved; MVP 0.4-B infrastructure implemented; module overlay contract added by [Amendment 1](#amendment-1-module-overlays).** The schema, loader, validator, hash and synthetic tests exist (see [Implementation status](#implementation-status)). Reviewed `pt-BR` overlays exist for the three Foundations competencies and the Foundations track (see the curriculum contract). *This record originally stated that no real translation existed; that was true at MVP 0.4-B and has since changed.* **No translated module exists**, and consumer integration, creating real translated modules and Markdown rendering remain **not authorized**. *A bounded publication policy for AI-assisted module translations was approved later and is recorded in [Amendment 2](#amendment-2-bounded-publication-of-ai-assisted-module-translations); its implementation contract is proposed, not implemented.*

Numbering is local to this repository. Workspace-level records (for example the curriculum-contract ADR-0002 in the architecture register) are numbered independently.

## Status vocabulary

| Term | Meaning in this record |
| --- | --- |
| Approved for planning | The maintainer accepted the direction as the basis for MVP 0.4 planning. It fixes principles, not field names or algorithms. |
| Proposed detail | A concrete shape suggested here so planning can start. It is not approved and may change in MVP 0.4-B. |
| Not authorized | No schema, overlay, validator, importer, UI or content change may be made from this record alone. |
| Not validated | No experiment, prototype or test has been run against this design. |

No historical approval is claimed beyond the direction listed under [Decision](#decision). Earlier records (Skill Tree ADR 0004) say curriculum text is English only; that remains the **implemented** behavior until a later task changes it.

## Implementation status

MVP 0.4-B was authorized and implemented. Where this record's *Proposed detail* sections differ, the [curriculum contract](../curriculum-contract.md#localization-overlay-contract) describes the implemented behavior and is authoritative:

| Topic | Proposed here | Implemented |
| --- | --- | --- |
| Layout | `curriculum/localization/…` | `curriculum/schema/localization.schema.json` and `curriculum/locales/<locale>/{competencies,tracks}/<id>.json` |
| Stored status | `draft`, `reviewed`, `outdated` | `draft`, `reviewed` only; `outdated` is derived from the hash |
| Hash input | Sorted-key canonical JSON (RFC 8785 style) | `JSON.stringify({title, summary})` in that fixed order, NFC, SHA-256 over UTF-8; tracks hash `{title}` |
| Review metadata | Under `provenance` | Under `provenance`; required for `reviewed`, forbidden for `draft` |
| Overlay version | Unspecified | `localizationVersion: 1` in every overlay |
| Draft in release mode | Allowed, shown as English | Allowed (no failure), reported as `DRAFT_NOT_PUBLISHABLE` |

Not implemented and still unauthorized (as of MVP 0.4-B; see [Amendment 1](#amendment-1-module-overlays) for the later change to module support): snapshot export, consumer import and display, translated module bodies, module digests, Markdown rendering and anchor policy, and any decision on `curriculumVersion` for overlays. Reviewed `pt-BR` competency and track overlays were added after MVP 0.4-B and are no longer absent.

## Amendment 1: module overlays

Added after the original decision. The original text below is kept unchanged except for the status line and the implementation-status note above; where it says module translation is future work, this amendment describes the later, additive design. The [curriculum contract](../curriculum-contract.md#localization-overlay-contract) is authoritative for exact fields and rules.

**Decision (additive, within `localizationVersion` 1):**

1. A new overlay `kind` named `module` is added to `localization.schema.json`. Existing `competency` and `track` overlays are unchanged and remain valid; the schema `$id`, `schemaVersion` and `curriculumVersion` are unchanged.
2. A module overlay stores only status and provenance, at `curriculum/locales/<locale>/modules/<competency-id>.json`. The translated Markdown is stored at `docs/locales/<locale>/modules/<competency-id>.md`. English `docs/modules/*.md` paths and contents are untouched.
3. The translation is associated with the canonical module through the competency ID. Overlays do not store canonical paths; the path is read from the competency's `content.path`.
4. `provenance.sourceHash` is SHA-256 over the NFC-normalized UTF-8 text of the whole canonical English Markdown file. This resolves, for modules, the "module digests" item that was deferred, and it keeps the existing convention: freshness is derived, `outdated` is never stored, and a `reviewed` module that is stale is a warning in development and an error with `--strict-translations`.
5. Module review is independent of competency title/summary review. A machine-generated translation stays `draft` until a genuine human review is recorded.
6. For a current translation the validator requires exactly one H1, identical ordered heading levels, identical ordered fenced code blocks, the same set of external URLs, valid in-page anchors, and an unambiguous positional mapping of the learning-objectives and completion-criteria headings. Anchors still come from the existing line-based reader; no renderer-specific algorithm is introduced, which means renderer parity remains an open requirement for any future rendering.
7. Fenced code, including comments, stays untranslated. This is a **provisional technical safety constraint** that avoids language-specific parsing of executable code, not a permanent editorial rule; relaxing it needs a future amendment.

**Not changed by this amendment:** real translated modules are not created, the two modules with pending reconciliation work are not translated, no consumer behavior or Skill Tree decision is altered, and the Skill Tree repository and its ADRs are unaffected. Producer/consumer impact: a consumer that understands only competency and track overlays is unaffected until module overlays are published in a snapshot; it must then be updated before it reads them.

## Amendment 2: bounded publication of AI-assisted module translations

Added after Amendment 1. The decisions above are kept unchanged and remain readable as the record of what was decided at the time.

**Status of this amendment.** The publication **policy** ("Model B-bounded") was approved by the maintainer on 2026-11-27 (task L04-B0, based on the assessment L04-A). The **implementation contract** described below (record fields, gate revision, evidence location, contract version) is a **proposed implementation contract**: it is not approved in detail and is **not implemented**. No schema, validator, overlay, translated Markdown or consumer behavior changes because of this amendment. Until the contract is implemented in both repositories, the existing rules apply unchanged: only `status: reviewed` with a current source hash is publishable, and all three Foundations module translations remain `draft` and not publishable.

*Implementation note (added later, task L04-C1): the producer side of this contract is now implemented as `localizationVersion` 2 in the Roadmap (schema, hash, validator and synthetic tests); the [curriculum contract](../curriculum-contract.md#module-publication-records-localizationversion-2) is authoritative for the implemented fields, gate revision 1 and the evidence location. Consumer support is not implemented, no real publication record or evidence exists, and no translation has been approved; the three Foundations module translations remain `draft` and unpublished.*

*Maintainer decisions (added later, task L04-C1.1): the safety spot-check performer and the publication approver are recorded as separate, explicit identities and need not be the same person; `approvedBy` is an identity claim, not proof of authorization, and for the initial pilot only an explicit decision by the repository maintainer authorizes a publication. No approver allowlist exists at gate revision 1. See the [curriculum contract](../curriculum-contract.md#approval-authority).*

**Scope.** `pt-BR` **module** translations only (`kind: module`). Competency and track overlays are unchanged and keep the original rules.

### Policy

AI-assisted module translations may become eligible for publication **without a full human translation review**, but only after the explicit technical, security, provenance and publication-approval requirements below are satisfied.

Mandatory distinctions:

1. `status: reviewed` means a **genuine human translation review**, as before. It is never set, and `reviewedBy`/`reviewedAt` are never filled, to make an AI-assisted translation publishable.
2. `status: draft` does not imply publication approval, and does not prevent it under this amendment.
3. Publication approval is recorded **separately** from translation review status, in a publication record.
4. AI-assisted publication is never presented, in data, documentation or learner-facing text, as a human translation review.
5. Passing automated tests or validation is not sufficient to authorize publication. Validation establishes consistency, not semantic correctness.

### What this amendment supersedes

Decision 8 ("Only reviewed, current translations are shown to learners"), the [Review status](#review-status) and [Fallback policy](#fallback-policy) statements that only reviewed and current translations are shown ("Showing machine-translated or unreviewed text to learners is not permitted by this policy"), Amendment 1 item 5 and the curriculum contract statement that a translation is publishable only when `reviewed` are superseded **only** for module translations that satisfy every requirement of this amendment, and only once the contract is implemented. For everything else they remain in force.

The original **human-reviewed publication path remains valid**: a module translation with `status: reviewed` (real `reviewedBy`/`reviewedAt`) and a current source hash keeps its existing eligibility. Whether that path will additionally require a publication record and a translation hash is an outstanding decision (see below); until then it is unchanged.

### 1. Publication record

A publication record, separate from `status` and from the review fields of `provenance`, identifies:

| Element | Meaning |
| --- | --- |
| Publication basis | Why publication is allowed: AI-assisted publication under these gates, or human translation review. |
| Canonical English `sourceHash` | The module source hash (Amendment 1, item 4) of the English Markdown that was assessed. |
| Portuguese `translationHash` | SHA-256 of the NFC-normalized UTF-8 text of the whole translated Markdown that was assessed (same algorithm as the source hash). |
| Gate revision | The revision of the requirement set (sections 2 and 3) the evidence satisfies. |
| Evidence reference | The evidence record covering exactly this `(sourceHash, translationHash)` pair. |
| Approving maintainer | Stable identifier of the maintainer who made the **publication decision** (not a translation review). |
| Approval date | `YYYY-MM-DD` of that decision. |

Approval binds to the exact English and Portuguese content. **Any change to either file invalidates the existing approval**: the record no longer matches and the translation falls back to English. Re-publication requires new evidence and a new decision; updating hashes alone is never permitted. A stale or inconsistent record is an error in release (strict) validation, not a silent pass. Values are recorded only for decisions that actually took place, on the date they took place; nothing is back-filled.

### 2. Publication evidence

Evidence for one `(sourceHash, translationHash)` pair must include:

1. Structural validation (the existing strict producer validation, with 0 errors).
2. Mechanical parity checks beyond structure (for example inline code, numbers, tables, lists and links per section).
3. A safety-directive inventory pairing every English STOP condition, warning, privilege rule, secret-handling rule and cleanup boundary with its translated text.
4. An independent AI fidelity review (a different model or at least a session separate from the translation), with a findings register.
5. A focused security review of the safety-directive inventory and of state-modifying or destructive commands.
6. An explicit disposition of every finding: fixed (which produces a new `translationHash`) or accepted as nonblocking with rationale.
7. A clear statement of validation limitations, including that semantic correctness is not proven, that no human translation review took place and that the translated text was not executed.

The maintainer must perform a **targeted human spot-check of the safety-critical translated instructions** and record it in the evidence. This spot-check is **not equivalent to a full human translation review**: it does not justify `status: reviewed`, `reviewedBy` or `reviewedAt`, and it must not be described as a review of the translation.

Public evidence summarizes security findings without exposing sensitive vulnerability details (workspace security rule).

### 3. Blocking findings

Publication is blocked while any finding remains unresolved that affects:

- command meaning (including expected output and the conditions under which a command is run);
- STOP conditions;
- privilege boundaries;
- secret handling;
- cleanup scope;
- repository or filesystem isolation;
- any other high-impact safety instruction.

A blocking finding against the English source also blocks publication of its translation. Nonblocking editorial findings (wording, terminology, style) require documented acceptance by the maintainer.

### 4. User-facing disclosure

A published AI-assisted translation without human translation review must display an explicit notice in Portuguese and in English. The notice must identify AI assistance, state that the translation has not been reviewed by a human translator, identify English as canonical and avoid suggesting that automated validation guarantees semantic correctness. It must never say "reviewed" or "approved" for this basis. Proposed wording (subject to maintainer decision):

- English: "Translated into Brazilian Portuguese with AI assistance. This translation has not been reviewed by a human translator. The English version is canonical."
- Portuguese: "Traduzido para o português do Brasil com auxílio de IA. Esta tradução não foi revisada por um tradutor humano. A versão em inglês é a canônica."

Consumer messages that equate "shown in Portuguese" with "reviewed" must be reworded before the first AI-assisted publication. The consumer-side rules are recorded in the Skill Tree ADR 0005, Amendment 4.

### 5. Compatibility and rollout

- **Contract versioning.** The publication record changes the localization contract. Because every schema object rejects unknown properties, a silent additive field would make an older consumer reject the snapshot. A new contract version (for example `localizationVersion` 2 or a new schema `$id`) is the recommended approach; the choice is an outstanding decision.
- **Backward compatibility.** Existing version 1 overlays (competencies, tracks and modules) remain valid, keep their meaning and are not rewritten. IDs, prerequisites, `assessmentRevision` and progress never depend on locale or publication.
- **Producer first.** Schema, hash and validator support are developed in the Roadmap first, tested with synthetic fixtures only, without changing any real overlay.
- **Consumer before data.** The Skill Tree must support the new contract (eligibility, hash recomputation, basis-driven disclosure, reworded messages, tests) before any real publication record is introduced in a Roadmap commit intended for pinning.
- **Pilot.** Terminal File Operations (TFO) is the first pilot. Local Access and Secrets (LAS) and Git Change Management (GCM) follow only after the pilot has been published and observed, each with its own evidence and decision.
- **English fallback.** When the publication record is absent, stale (either hash differs) or invalid, the module falls back explicitly to English, as for missing, `draft` or `outdated` translations today.
- **Unpublishing.** Remove the publication record in a producer commit, then repin and redeploy the consumer; the translated Markdown and its `draft` status remain. Record the reason, date and finding reference in the evidence.
- **Rollback.** In an emergency, revert the consumer to the previous snapshot pin and redeploy; no producer change is needed first. Because only eligible translations get localized routes, unpublishing removes `/pt-BR/lessons/<id>/` and previously shared links stop working unless the consumer adds fallback routes.

### Outstanding decisions (not settled by this amendment)

Exact field names and location of the publication record; basis values; contract version strategy; whether the human-reviewed path also requires a publication record and `translationHash`; evidence location (public repository versus private) and its format; gate revision numbering; final disclosure wording; who besides the maintainer may approve; and authorization to implement producer and consumer support.

**Not changed by this amendment:** schemas, validators, translation metadata, translated Markdown, publication eligibility logic, the Skill Tree application and its snapshot pin. Producer/consumer impact: none until the contract is implemented; the update order above then applies.

## Context

- The Roadmap owns canonical curriculum content. Curriculum records are validated by `curriculum/schema/curriculum.schema.json` (`schemaVersion` 1), which rejects unknown properties at every object boundary. See the [curriculum contract](../curriculum-contract.md).
- The Skill Tree MVP 0.3 consumes a pinned, validated snapshot and offers a `pt-BR`/`en` interface, but shows curriculum text in English only.
- The maintainer works in Brazilian Portuguese. Learners benefit from translated titles, summaries and, later, modules, provided translations never weaken the canonical meaning or assessments.
- An independent discovery concluded that adding locale fields to the strict schema would force a breaking change on every consumer and mix translation churn with curriculum meaning.

## Decision

Approved for planning:

1. English is the canonical curriculum language.
2. Brazilian Portuguese (`pt-BR`) is the first supported translation.
3. Translations live in **separate localization overlays** indexed by the stable competency and track IDs.
4. A dedicated `localization.schema.json` carries its own versioned contract.
5. `curriculum.schema.json` stays at `schemaVersion` 1 and is not modified.
6. Competency IDs, prerequisites, `assessmentRevision` and learner progress do not depend on locale.
7. Existing English Markdown paths and contents are preserved.
8. Only reviewed, current translations are shown to learners; everything else falls back explicitly to English.
9. Translation freshness is checked during validation.
10. The Skill Tree consumes only pinned, validated curriculum snapshots and has no runtime dependency on the private Roadmap repository.

*Decision 8 is superseded only for module translations that satisfy [Amendment 2](#amendment-2-bounded-publication-of-ai-assisted-module-translations), once that contract is implemented; it otherwise remains in force.*

Not approved: field names, directory names, hash algorithm details, overlay granularity, how translated module bodies are stored, and any Markdown rendering. Sections below marked *Proposed detail* are starting points for MVP 0.4-B.

## Localization overlay contract

Approved principle: an overlay adds translated text for entities that already exist in the curriculum. It cannot create, rename, remove or restructure them.

- An overlay is addressed by `(locale, entity kind, stable ID)`. IDs are the same as in the canonical records.
- An overlay may carry only translatable text (initially competency `title` and `summary`, and track `title`) and translation metadata. It must not contain `id` redefinitions, `level`, `prerequisites`, `assessmentRevision`, track membership or content paths.
- Unknown properties are rejected, as in the curriculum schema.
- The overlay contract has its own version, independent of `schemaVersion` and `curriculumVersion`.
- Overlays for an ID that does not exist in the curriculum are errors, not warnings.

*Original proposal* (superseded by the implemented shape in the curriculum contract):

```json
{
  "id": "git-change-management",
  "title": "…",
  "summary": "…",
  "provenance": {
    "sourceHash": "sha256:…",
    "method": "human | machine-assisted",
    "translatedBy": "…",
    "reviewedBy": "…",
    "reviewedAt": "…"
  },
  "status": "draft | reviewed | outdated"
}
```

`reviewedBy` and `reviewedAt` appear only when `status` is `reviewed`. Values must come from a real review; none may be fabricated or back-filled for existing text.

## Schema compatibility

- `curriculum.schema.json` and its `schemaVersion` 1 are unchanged. A consumer that understands only schema 1 continues to work with or without overlays.
- `localization.schema.json` is new and versioned separately. Unsupported overlay versions are reported, never guessed.
- `curriculumVersion` is **not** changed by this ADR. Whether adding overlays changes it (a producer decision) is deferred to implementation.
- Overlay data is validated at the boundary with its own schema plus cross-checks against the curriculum (IDs exist, hash matches); TypeScript types are not validation.

## File organization

Approved: English Markdown modules keep their paths and contents. Overlays are stored separately from the canonical curriculum records.

*Original proposal* (the implemented layout is in [Implementation status](#implementation-status)): a new directory outside `curriculum/competencies/` and `curriculum/tracks/`, grouped by locale, for example:

```text
curriculum/localization/localization.schema.json
curriculum/localization/pt-BR/competencies/<competency-id>.json
curriculum/localization/pt-BR/tracks/<track-id>.json
```

Per-entity files keep review diffs small and avoid merge conflicts between translators; a single file per locale is the alternative. Translated module bodies were future scope when this was written; Amendment 1 stores them under `docs/locales/<locale>/modules/<id>.md`, never replacing `docs/modules/<name>.md`.

## Translation provenance

Approved principle: every translation records which English source it was made from, so freshness can be computed instead of assumed.

*Original proposal* (the implemented algorithm is in the curriculum contract):

- The source is the English `title` and `summary` of the entity at translation time. Provenance stores a hash of a **deterministic canonical representation**.
- Canonical representation: apply Unicode NFC to `title` and `summary`; serialize `{"summary": …, "title": …}` as JSON with sorted keys and no insignificant whitespace (RFC 8785 style, UTF-8); hash with SHA-256. No trimming, case folding or whitespace collapsing, so any wording change is detected.
- The algorithm is versioned by the overlay contract, so changing it is a contract change.
- Provenance also records the translation method (human or machine-assisted) and who translated it, using stable role or account identifiers rather than personal data beyond what is necessary.

## Review status

States: `draft`, `reviewed`, `outdated`.

- `draft`: translated, not reviewed. Never shown to learners.
- `reviewed`: a fluent reviewer approved this text against the recorded source hash.
- `outdated`: the English source changed after the translation. This may be **derived** (recorded hash differs from the current canonical hash) rather than only stored; the validator must derive it and not trust a stored `reviewed` claim.
- A translation is **current** only when its status is `reviewed` **and** its source hash equals the current English hash.
- Editing translated text after review returns it to `draft`.

## Fallback policy

- Learners see a translation only when it is reviewed and current.
- A missing, `draft` or `outdated` translation falls back to the English canonical text. The fallback is **explicit**: the consumer knows it fell back and can say so, rather than silently mixing languages.
- Fallback applies per entity and per field set; it never changes IDs, prerequisites, eligibility or progress.
- Showing machine-translated or unreviewed text to learners is not permitted by this policy.

*See [Amendment 2](#amendment-2-bounded-publication-of-ai-assisted-module-translations) for the bounded exception for module translations; this section otherwise remains in force.*

## Validation policy

Producer-side, deterministic and with stable error codes, following the existing validators.

- Always an error: overlay for an unknown ID, duplicate overlay, unknown property, forbidden field (for example `assessmentRevision`), invalid locale, unsupported overlay version, malformed hash, `reviewed` without review metadata.
- Freshness: recompute the English hash and compare.
  - **Development mode:** stale or `outdated` translations are reported as **warnings**.
  - **Release mode:** a translation claimed as current (`reviewed`) whose source hash is stale is **rejected**. A translation that is honestly marked `outdated` or `draft` is allowed and is shown as English.
- Missing translations are not errors in either mode; they are coverage information.
- Unicode text is NFC-normalized before comparison; non-NFC input is reported.
- Anchors: any anchor the overlay stores or references is normalized to NFC. The current anchor reader only keeps letters, combining marks, digits, `_`, `-` and spaces, and is explicitly not renderer-compatible. Stable anchor handling (normalization, collisions between translated headings, renderer parity) is a requirement for **future** Markdown rendering and is not solved here.
- When translating educational modules (future), technical commands, code blocks, expected outputs and safety directives must be preserved exactly; only prose is translated. Validation of this is future work.

## Assessment revision invariants

- `assessmentRevision` lives only in canonical competency records and changes only under the existing policy (objectives, acceptance evidence or required prerequisites change).
- A translation-only edit must **never** change `assessmentRevision`, prerequisites or any canonical field.
- An English title or summary edit makes translations stale but does not by itself change `assessmentRevision`, consistent with the existing editorial-change policy.
- Learner progress is keyed by competency ID and `assessmentRevision` and is independent of locale; switching language never creates, removes or reconciles progress.

## Producer-consumer integration

- The Roadmap produces curriculum records and, later, overlays plus validation. The Skill Tree consumes only a **pinned, validated snapshot** and never fetches a floating branch at runtime.
- There is no runtime dependency on the private Roadmap repository.
- Overlays enter the consumer only through the existing snapshot import path (Skill Tree ADR 0001) after the consumer validates them against a locally reviewed `localization.schema.json`.
- Update order when implemented: producer schema and validator first, then overlays, then a reviewed producer revision to pin, then the consumer importer and UI. The consumer must keep working with snapshots that contain no overlays.
- Cross-repository coupling requires this contract and the integration choice to be accepted before implementation, as required by the workspace instructions.
- Out of scope for MVP 0.4-B: Markdown rendering and module-digest integration.

## Migration strategy

1. No migration of existing data is needed: English records, paths and progress are untouched.
2. MVP 0.4-B (needs its own authorization): define `localization.schema.json`, the canonical hash, the validator and tests with synthetic fixtures. No real translation yet.
3. Later: first reviewed `pt-BR` overlays for the three Foundations competencies and the track, then consumer import and display.
4. Module translation and rendering are separate decisions.

## Risks and limitations

- Review capacity: reviewed translations require a fluent reviewer; stale overlays will fall back to English often.
- Hash sensitivity: any English whitespace or punctuation change marks translations stale; this is intentional but adds churn.
- Competency and track hashes cover only title and summary; changes to module bodies or objectives are not detected by them. (Amendment 1 adds a separate whole-document hash for module overlays.)
- The anchor algorithm and rendering policy are undecided; translated headings may produce unstable anchors.
- Mixed-language UI is possible during partial coverage; the consumer must communicate fallbacks.
- Overlay storage layout and granularity are proposed, not decided.
- The existing Skill Tree ADR 0004 and README state that curriculum text is not translated; they describe current behavior and become outdated only when implementation is authorized.
- Nothing here has been prototyped, so feasibility of the hash and validator behavior is untested.

## Remaining decisions before implementation

- Authorization to start MVP 0.4-B.
- Overlay file layout and granularity; exact provenance fields and locale code form.
- Whether `curriculumVersion` changes when overlays are added.
- Who reviews `pt-BR` and what counts as an acceptable review record.
- Snapshot update policy and which Roadmap revision to pin.
