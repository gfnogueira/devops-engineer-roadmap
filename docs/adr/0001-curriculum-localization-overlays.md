# ADR 0001: Curriculum localization overlays

Status: **Architectural direction approved; MVP 0.4-B infrastructure implemented; module overlay contract added by [Amendment 1](#amendment-1-module-overlays).** The schema, loader, validator, hash and synthetic tests exist (see [Implementation status](#implementation-status)). Reviewed `pt-BR` overlays exist for the three Foundations competencies and the Foundations track (see the curriculum contract). *This record originally stated that no real translation existed; that was true at MVP 0.4-B and has since changed.* **No translated module exists**, and consumer integration, creating real translated modules and Markdown rendering remain **not authorized**. *A bounded publication policy for AI-assisted module translations was approved later and is recorded in [Amendment 2](#amendment-2-bounded-publication-of-ai-assisted-module-translations); its implementation contract is proposed, not implemented.* *A risk-based gate revision 2 was later formalized as governance policy in [Amendment 3](#amendment-3-risk-based-publication-gate-revision-2) and aligned with its evidence schema in its section 10; it is not implemented, and gate revision 1 remains the only supported revision.* *Implementation status update (2026-11-29, task L04-D8D): the preceding sentence describes the state when Amendment 3 was aligned. Since then the gate revision 2 evidence schema and the producer validator have been implemented, and the producer accepts gate revision 2 alongside gate revision 1; the Skill Tree consumer does not implement gate revision 2, no real translation publication is authorized, and gate revision 1 keeps its behavior. See [Amendment 3, section 11](#11-implementation-status-inline-code-differences-and-dangerous-command-signals-task-l04-d8d).* *Current status (2026-12-01, task L04-D9C-B7-A): the Skill Tree now implements gate revision 2 and historical baselines; see [Current implementation status](#current-implementation-status-task-l04-d9c-b7-a). The italic notes above describe earlier states.* *Policy update (2026-12-01, task L04-D9C-D2-A): gate revision 2 is now mandatory for `technical-gates` publication, and gate revision 1 `technical-gates` records stay readable but are never eligible; see [Amendment 5](#amendment-5-gate-revision-2-is-mandatory-for-technical-gates-publication-task-l04-d9c-d2-a). The Skill Tree has not yet adopted this policy.* *Status update (2026-12-02, task L04-D9C-F): the Skill Tree synchronized Amendment 5 locally in commit `6504e9c6ab19daf8a6f7d8b1480dac1ce4585a88`; remote integration and operational verification are pending and no real publication is authorized. The maintainer's operational policy on historical obligations across publication mechanisms and the closure of the publication engineering foundation are recorded in [Amendment 6](#amendment-6-historical-obligations-across-publication-mechanisms-and-engineering-foundation-closure-task-l04-d9c-f).*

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

## Current implementation status (task L04-D9C-B7-A)

Added 2026-12-01. The status line, the table above and the implementation notes of each amendment are historical: each describes the state when it was written, and several of them describe consumer support as missing. This section records the state at producer commit `bf2edce23c21582ba57537f3c01aded1b2da4896` plus this task, and Skill Tree commit `60c4ff0dac649d017288c781710ffc2f7bd0ee4f`. It decides nothing and authorizes nothing.

Four states are kept apart. **Implemented**: the code and contract exist in the repository. **Tested locally**: synthetic tests pass in a local checkout; no real translation, evidence or deployment is involved. **Operationally verified**: observed working in the real GitHub Actions workflow and repository settings that publish the site. **Authorized for real publication**: an explicit maintainer decision for a specific translation, recorded outside any validator.

| Element | Implemented | Tested locally | Operationally verified | Authorized for real publication |
| --- | --- | --- | --- | --- |
| Gate revision 1 (`technical-gates`, `human-review`) | Producer and consumer | Yes, both | No | No record exists |
| *Amendment 5 (task L04-D9C-D2-A): gate revision 1 `technical-gates` readable but never eligible* | *Producer only; consumer synchronization pending (task L04-D9C-D2-B)* (superseded: synchronized locally in Skill Tree `6504e9c`, see [Amendment 6, section 3](#3-current-status-of-amendment-5)) | *Producer: yes. Consumer: preview only; it still accepts such a record* (superseded: consumer yes, `6504e9c`) | *No* | *No record exists* |
| Gate revision 2 validator (Amendment 3, sections 1 to 13) | Producer (`3aae6da`, extended through `46e69e5`); consumer (Skill Tree ADR 0005, Amendment 7, `4c9cba8`) | Yes, both | No | No |
| Consumer verification reports (sections 12 and 14) | Producer validation; consumer command `npm run verify:publication` (ADR 0005, Amendment 6) | Yes, both | No | No real report exists |
| Historical findings, registers and supersession (section 13) | Producer and consumer | Yes, both | No | No register exists; TFO historical findings are not transcribed |
| Historical baselines (Amendment 4) | Producer (`46e69e5`); consumer (ADR 0005, Amendment 8, `6460da9`) | Yes, both | No | No baseline exists |
| Snapshot integrity manifest | Consumer (ADR 0005, Amendment 9) | Yes | No | Not applicable |
| Independent snapshot provenance and cross-pin baseline continuity (`verify:provenance`) | Consumer (ADR 0005, Amendment 10) and its publication workflow | Yes | No: the workflow steps exist; a real run was not observed by this task | Not applicable |
| Report reproduction (`reproduce:reports`) | Consumer (ADR 0005, Amendment 11) and its publication workflow | Yes | No | Not applicable |
| Rendered heading conformance (section 14.7) | Producer prediction and 55 vectors (`bf2edce`); consumer alignment (ADR 0005, Amendment 12, `60c4ff0`) | Yes, both | No | Not applicable |
| Shared publication conformance scenarios ([contract](../curriculum-contract.md#publication-contract-conformance)) | Producer runner and fixture (this task); consumer runner pending (task L04-D9C-B7-B) *(superseded, see the note below the table)* | Producer: yes. Consumer: preview only *(superseded)* | No | Not applicable |
| Real AI-assisted module publication (TFO pilot) | — | — | — | **No.** TFO remains a `localizationVersion` 1 `draft` with no publication record, evidence, baseline, register, report or human result |

For the consumer, "tested locally" rests on the Skill Tree's own recorded test results (its ADR 0005 amendments). This task did not rerun the consumer test suite; it only previewed the shared conformance scenarios against the consumer's snapshot validator in an isolated copy.

*Status update (task L04-D9C-D2-A, audit L04-D9C-C finding F-07): the conformance row above is outdated. The consumer runner was **implemented locally** in Skill Tree commit `865e04f56a5e4b5b30f20659586cedb7eb82f95e` (ADR 0005, Amendment 13): it copies the fixture of producer commit `fd06cf895a72b1243bb1ba15bfeda22323f87f40` byte for byte and runs its 84 scenarios through the consumer's import and snapshot paths with an independent materializer; its deployment continuity correction followed locally in `774569d164a45e88101d29cd9a6a8d464b31bc9e` (ADR 0005, Amendment 14). Both commits were **independently audited** (audit L04-D9C-C) and are **verified through synthetic tests** only. They are not **operationally verified**: nothing was observed in the real GitHub workflow, deployments or repository settings, and the consumer's latest full test suite has not been recorded as passing in a single execution. The consumer has **not yet synchronized** the Amendment 5 policy and the updated fixture (task L04-D9C-D2-B). None of this is operational readiness or publication authorization.*

*Status update (2026-12-02, task L04-D9C-F): the last two sentences of the note above are outdated. The consumer synchronized Amendment 5 and the 90-scenario fixture locally in Skill Tree commit `6504e9c6ab19daf8a6f7d8b1480dac1ce4585a88` (ADR 0005, Amendment 15), and the closure verification L04-D9C-E recorded both full test suites passing in one complete execution each. Remote integration and operational verification remain pending, and no real publication is authorized; see [Amendment 6](#amendment-6-historical-obligations-across-publication-mechanisms-and-engineering-foundation-closure-task-l04-d9c-f).*

**Remaining operational limitations.** No real gate revision 2 evidence, human safety review, register, baseline, consumer report or publication record exists. The trust boundaries inventoried under [Artifact references and trust boundaries](../curriculum-contract.md#artifact-references-and-trust-boundaries) remain and require maintainer review before any real publication. The consumer's publication workflow (independent provenance, report reproduction) and the repository settings it relies on (branch protection of `main`, the `github-pages` environment, Pages built by GitHub Actions) have not been observed in operation by this task. A snapshot that validates locally, a passing test suite or a consistent record never authorizes publication, a re-pin or a deployment; each needs its own explicit maintainer decision.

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

## Amendment 3: risk-based publication gate revision 2

Added after Amendment 2 (task L04-D7, 2026-11-29). Amendments 1 and 2, their implementation notes and gate revision 1 are kept unchanged and remain in force.

**Status of this amendment.** The maintainer approved proceeding with the gate revision 2 architecture described here, and this amendment formalizes it as **governance policy**. Gate revision 2 is **not implemented**: the schema, the producer validator, the producer tests and the Skill Tree consumer support gate revision 1 only and reject `gateRevision: 2` as unsupported. Field names given below are **proposed** and are settled only by the implementation task. This amendment authorizes no publication, no publication record, no evidence file, no human-review result, no finding disposition, no content change and no consumer change. It does not establish that the Terminal File Operations (TFO) pilot satisfies gate revision 2, or gate revision 1.

*Implementation note (added later, task L04-D8A): the evidence version 2 **schema** is now defined (`#/$defs/publicationEvidenceV2` and the strict dispatch `#/$defs/publicationEvidenceVersioned` in the localization schema) with synthetic schema tests; the [curriculum contract](../curriculum-contract.md#evidence-version-2-schema) is authoritative for its fields. The validator rules of gate revision 2 are not implemented: the producer validator still accepts evidence version 1 only and rejects `gateRevision: 2`, and the consumer is unchanged. No real version 2 evidence, human result, disposition or publication record exists.*

*Implementation note (added later, task L04-D8D, 2026-11-29): the two notes above record the state at their dates. The current state is in [section 11](#11-implementation-status-inline-code-differences-and-dangerous-command-signals-task-l04-d8d): the gate revision 2 schema and producer validator are implemented; the consumer validator is not; no publication is authorized.*

*Implementation note (added later, task L04-D8E-A, 2026-11-29): [section 12](#12-consumer-verification-reports-task-l04-d8e-a) defines the consumer verification report that the two consumer-produced mandatory checks must reference, the restricted artifact location for it, and the producer validation of that report. The consumer side is not implemented, and no publication is authorized.*

*Implementation note (added later, task L04-D8E-B, 2026-11-30): [section 13](#13-historical-findings-and-superseded-evidence-task-l04-d8e-b) adds a hash-bound historical finding register, an explicit `supersedes` reference to earlier evidence, and the producer validation of finding continuity across both. The real TFO historical findings are not transcribed or verified, the consumer side is not implemented, and no publication is authorized.*

*Implementation note (added later, task L04-D8E-C, 2026-11-30): [section 14](#14-consumer-rendered-heading-ids-and-local-producer-checkouts-task-l04-d8e-c) corrects the rendered-heading rule of section 12.4 to the lesson body the consumer actually renders (the module H1 removed, renderer slug numbering) and clarifies that a report may be produced from a local producer checkout. It changes no schema and authorizes nothing.*

*Implementation note (added later, task L04-D9C-B6-A, 2026-12-01): [section 14.7](#147-implementation-note-renderer-inline-normalization-task-l04-d9c-b6-a) predicts rendered heading IDs from the heading's rendered text (the renderer's inline normalization) instead of the producer's canonical anchor, fails closed where that is not reproduced, and adds renderer-observed heading conformance vectors. Canonical anchors are unchanged. It changes no schema and authorizes nothing.*

*Implementation note (added later, task L04-D9C-B1, 2026-11-30): [Amendment 4](#amendment-4-independent-historical-baselines-task-l04-d9c-b1) moves the decision of which historical obligations apply out of the evidence and into a producer-controlled historical baseline per module translation. Gate revision 2 publication now requires that baseline; evidence that omits `history` no longer escapes historical findings or earlier evidence that the baseline records. No real baseline exists, and no publication is authorized.*

*Alignment note (added later, task L04-D8A.1, 2026-11-29): section 10 aligns this policy and the evidence version 2 schema after the incompatibilities found when implementing the validator (task L04-D8B, phase 0). It defines objective risk tiers, separates historical finding classifications from normalized impact, adds `not-a-defect` for test-coverage limitations, replaces the computed content-change trigger with whole-file invalidation, and specifies how an AI `FAIL` is resolved. Where section 10 differs from sections 3 to 6, section 10 governs. The validator is still not implemented.*

**Scope.** `technical-gates` publication of `pt-BR` module translations (Amendment 2). The `human-review` basis, the version 1 `reviewed` path, and competency and track overlays are unchanged.

**Problem addressed.** Gate revision 1 requires a `safetySpotCheck` gate that references at least one listed safety directive and records one overall result. It does not say **which** directives a human must inspect, does not record a result per directive, does not distinguish AI recommendations from human results per directive, and allows only `fixed` for a blocking finding, even when the finding is a limitation imposed by the contract itself (for example the rule that fenced code stays untranslated). A full human check of every directive of every module is costly, while an unconstrained "at least one directive" is too weak. Gate revision 2 replaces this with an explicit, risk-based selection rule and structured, layered evidence.

### 1. Four assurance layers

Publication under gate revision 2 rests on four independent layers. Evidence records each layer separately, with its own performer, date and result, so that no layer can be read as another.

| Layer | Performed by | Establishes | Does not establish |
| --- | --- | --- | --- |
| A. Automated technical validation | Deterministic tooling in the producer and the consumer | Hash binding, structure, syntactic parity and record consistency, recomputed from the exact files | Meaning, fidelity or safety of translated prose |
| B. AI-assisted semantic and operational safety review | At least two independent AI evaluation passes | An advisory, per-directive assessment of whether each safety directive keeps its meaning | Human judgment, translation review or approval |
| C. Targeted human safety review | A named person who reads the English and Portuguese text | A human result for each directive in the human-review set (section 4) | A full translation review: it never justifies `status: reviewed`, `reviewedBy` or `reviewedAt` |
| D. Explicit maintainer publication authorization | The repository maintainer | The decision to publish exactly the assessed pair of files | Anything the evidence does not show; authority is never inferred from layers A to C |

Rules that apply to every layer:

- An AI result is never represented as a human result. A human agreeing with an AI recommendation without reading the text is not a human result.
- No layer substitutes for another. Passing layers A to C is technical eligibility; only layer D is publication authorization.
- Every layer's result is bound to the same `(sourceHash, translationHash)` pair (section 7).

### 2. Layer A: automated validation

Each check is deterministic, runs on the exact files bound by the record and reports stable diagnostics. **Mandatory** checks must pass before publication. **Advisory** checks produce signals that feed layers B and C; they never make a module publishable by themselves and never replace a mandatory check.

| Check | Class | Status at the time of this amendment |
| --- | --- | --- |
| English source hash and translation hash recomputed and equal to the record and evidence | Mandatory | Implemented (gate revision 1) |
| Unicode NFC normalization and strict UTF-8 of the translation and the evidence | Mandatory | Implemented |
| File structure: exactly one H1, identical ordered heading levels, positional mapping of objectives and completion-criteria headings | Mandatory | Implemented |
| Fenced code parity: identical ordered blocks, info strings and bytes | Mandatory | Implemented |
| Inline code parity: the ordered multiset of inline code spans per section matches, or each difference is listed and dispositioned | Mandatory | Planned; today `mechanicalParity` is a recorded claim, not recomputed by the validator |
| External URL set parity | Mandatory | Implemented |
| Relative links and cross-file anchors | Mandatory | Implemented (content stage) |
| In-page anchors resolve in the producer's line-based reader | Mandatory | Implemented |
| In-page anchors resolve against the consumer's rendered heading IDs | Mandatory before publication | Planned as a recorded, deterministic consumer build check (finding ST-02) |
| Dangerous command detection: locate state-modifying, destructive, privilege-changing and network commands (for example `rm`, `rmdir`, `mv`, `cp`, `chmod`, `chown`, `sudo`, output redirection) in fences and inline code | Advisory | Planned |
| Safety directive coverage: every inventory directive has an existing, non-blank English and Portuguese location; every directive in the human-review set has a human result; every fence or inline span flagged by dangerous command detection is associated with at least one directive or explicitly recorded as not safety-relevant | Mandatory | Partly implemented (unique IDs and non-blank lines); the rest is planned |
| Numbers, tables and list structure per section | Advisory | Recorded claim; not recomputed |
| Evidence schema validation | Mandatory | Implemented for evidence version 1; version 2 planned |
| Publication record consistency (basis, status, dates, evidence path and hash, binding) | Mandatory | Implemented for gate revision 1 |
| Producer/consumer compatibility: both sides support the gate revision, the evidence version and the shared hash test vectors | Mandatory | Implemented for gate revision 1; gate revision 2 planned |

Parity checks establish that code, commands, links and structure were carried over **syntactically**. Equal command counts, byte-identical fences and matching links do not prove that the surrounding prose tells a learner when to run, stop, answer `n` or not act. That meaning is the subject of layers B and C.

### 3. Layer B: AI-assisted review

The AI review produces one structured result per identified safety directive, for each evaluation pass:

| Field | Content |
| --- | --- |
| Directive ID | The inventory ID (for example `SD-43`) |
| English location | Path and line of the canonical English text |
| Portuguese location | Path and line of the translated text |
| Source hash, translation hash | The pair the pass assessed; must equal the evidence binding |
| Reviewer model and version | Exact model identifier and version, plus the evaluation pass |
| Review timestamp | Date and time of the pass |
| Result | `PASS`, `CLARIFICATION` or `FAIL` |
| Rationale | Why the meaning is or is not preserved |
| Relevant findings | Finding IDs connected to the directive |
| Human escalation required | `true` whenever section 4 requires it |

Independence:

- At least **two independent evaluation passes** are required, preferably from **different model families**.
- An evaluator must not be the model instance or session that generated or corrected the translation.
- When independent models or families are unavailable, the evidence states the limitation explicitly (for example two passes of the same family in separate sessions). It never claims a degree of independence that did not exist. With limited independence, every directive of the highest severity tier of the inventory joins the human-review set, in addition to the triggers of section 4.

Interpretation:

- A **disagreement** is any directive for which the passes return different results. A disagreement triggers human review even when one pass returned `PASS`.
- AI results are **advisory**. An AI `PASS` is never counted as a human `PASS`, never fills a human-review field and never resolves a finding.
- An AI result is valid only for the exact pair of files it assessed. Any change to either file invalidates every AI result for that module.

### 4. Layer C: risk-based human safety review

The **human-review set** of a module is the union of these mandatory triggers:

1. Any directive that any AI pass marked `CLARIFICATION` or `FAIL`.
2. Any directive on which independent AI passes disagree.
3. Any directive whose relevant English or Portuguese text changed after the previous accepted assessment of that module. *(Superseded as a computed, mandatory trigger by section 10.4: any change invalidates the whole evidence instead.)*
4. Any directive connected to a blocking finding that was corrected.
5. The module's **critical-risk baseline** (below).
6. With limited AI independence, every directive of the highest severity tier (section 3).

**Baseline selection policy (reusable for every module).** The baseline is a module-specific list, not a global list of IDs.

- It is selected from the module's own safety-directive inventory by the risk of the instruction, **not** by AI outcomes, and it is recorded with a rationale per directive **before** the AI passes of the assessment are known. An AI `PASS` never removes a directive from the baseline.
- Among the highest-severity directives, it covers at least each of these concerns that the module contains: an irreversible deletion or replacement; a privilege, permission or ownership change; a guard or STOP condition that gates a destructive step; the identification of a target or path on which a destructive step depends; secret handling; repository or filesystem isolation.
- It names the directives that the maintainer judges most likely to cause data loss, privilege escalation, secret exposure or execution against the wrong target if mistranslated.
- It is recorded in the evidence. Changing it for a later assessment requires a recorded rationale, and a directive is never dropped only because an earlier assessment passed.

Requirements for a human result:

- The performer reads the applicable English and Portuguese text of each directive in the set, in the exact files bound by the evidence, and records `PASS`, `FAIL` or `NEEDS_CLARIFICATION` per directive with their own notes, their handle and the date.
- The performer computes the two hashes and confirms they match the binding before recording results.
- The human safety review records `isTranslationReview: false`. It is not a translation review and is never described as one.
- The gate passes only when **every** directive in the human-review set has a human `PASS`. *(For a directive with an AI `FAIL`, a human `PASS` is necessary but not sufficient: section 10.5.)* A `FAIL` or `NEEDS_CLARIFICATION` blocks publication until it is resolved by a content change (which produces a new hash and a new assessment) or by a documented clarification that leads to a new human `PASS` on unchanged text.
- Directives outside the human-review set are covered by layers A and B only. The evidence lists them as such; they are never reported as human-inspected.

Because evidence is bound to whole files (section 7), any content change invalidates every earlier human result for the module, including results for passages that did not change, as already applied in task L04-D3. Trigger 3 makes the changed directives mandatory in the next human-review set; unchanged directives need new AI passes and enter the set only through another trigger.

### 5. Findings taxonomy

Every finding has exactly one **class**, which states where the problem is and how it can be resolved:

| Class | Location of the problem | Resolution | Blocking |
| --- | --- | --- | --- |
| Translation finding | The translated Markdown | A correction (new `translationHash`) or, for editorial impact only, documented acceptance | Blocking when its impact is a safety impact (Amendment 2, section 3) |
| Source-content finding | The canonical English module | A correction of the English source (new `sourceHash`, which invalidates the translation's evidence) or, for editorial impact only, documented acceptance | A blocking source finding blocks the translation too (Amendment 2, section 3) |
| Consumer implementation finding | The Skill Tree (for example disclosure text or rendering) | A consumer change, identified by repository and commit, verified by consumer tests or build against the snapshot that would be pinned | Blocks publication until verified in the consumer revision that would be deployed |
| Contract-imposed limitation | A rule of the localization contract (for example untranslated fenced code) that the translation cannot satisfy differently | Explicit maintainer acceptance with compensating Portuguese safety coverage (below) | Blocking until accepted under those conditions |
| Test-coverage limitation | What the assessment could not establish (for example translated prose was not executed) | Explicit disclosure in the evidence limitations; it is not evidence of a defect | Not a defect; it must remain disclosed |

Rules:

- A finding keeps its **impact** (the existing impact vocabulary of gate revision 1). Changing the class never changes the impact, and a finding is never downgraded to `editorial` to satisfy a validator.
- A blocking safety finding stays a publication blocker until it is legitimately resolved under this policy. For translation and source-content findings with a safety impact, the only resolution remains a correction (`fixed`), as in gate revision 1. *(Section 10.5 adds one bounded exception: an AI-identified finding shown to be a false positive by an investigation and a new independent assessment without `FAIL`; it is not an acceptance.)*
- A **contract-imposed limitation with a safety impact** may be accepted only when: the maintainer explicitly accepts it with a rationale; the evidence names the Portuguese prose directives that carry the safety meaning instead; each of those directives is in the human-review set and has a human `PASS`; and the limitation is disclosed in the evidence. Its impact remains a safety impact, so it is never presented as editorial.
- Historical findings are never erased. When a finding is migrated to this taxonomy it keeps its identifier, its aliases (for example ST-01 and MP-01 as parts of FA-04) and a **resolution reference**: the commit and repository of a correction, or the decision and evidence that accepted it. Identifiers are never reused.
- A consumer finding is tracked without a producer `source`/`translation` target. It records the consumer repository, the commit that addresses it and the verification performed; it does not change the translation hash.
- Every disposition records who decided it and when. An AI may prepare a disposition; it never records one on the maintainer's behalf.

### 6. Known TFO cases

The intended treatment of the current TFO cases is recorded here. Nothing below changes the current evidence, records a disposition or resolves a finding.

| Case | Current state | Intended treatment under gate revision 2 |
| --- | --- | --- |
| FA-09 (alias SF-02) | The five `STOP:` messages and the diagnostic text inside fenced code stay in English because fenced-code parity is required; the failure paths are explained in Portuguese prose. | Candidate **contract-imposed limitation**. It is not marked fixed without a real correction and its impact is not silently downgraded. Acceptance requires the conditions of section 5, including explicit maintainer acceptance and documented Portuguese coverage of each failure path by directives with a human `PASS`. |
| FA-14 / SD-16 | Translation corrected in producer commit `3d69df4` (`pt:111`); the formal disposition, its author and its date are not recorded. | Eligible for a `fixed` disposition, with the commit as resolution reference, once the maintainer records it. SD-16 stays in the human-review set (triggers 3 and 4). |
| SD-43 (potential FA-15) | English: answer `n` when uncertain. Portuguese: answer `n` when the deletion target is uncertain. This is a potential narrowing of a safety directive. | A **planned content decision**: whether the Portuguese must restore the unrestricted English condition. `FA-15` is reserved for this potential translation finding; its impact and disposition are decided by the maintainer. The translation is not modified by this amendment. SD-43 is in the human-review set (trigger 1). |
| SD-54 / FA-08 | The translation is faithful, but the English "Do not force recursive deletion" is itself ambiguous about unforced recursive deletion. | A **source-level decision** is required: keep the English as is (FA-08 then remains a translation finding for disposition, and SD-54 is judged by the human review), or correct the English source, which requires a source-content finding that references FA-08, a new `sourceHash`, a translation update and a new assessment. The English source is not modified by this amendment. SD-54 is in the human-review set (trigger 1). |
| SF-03 | The Portuguese disclosure did not literally identify English as canonical. A correction exists in consumer commit `29b4912`. | **Consumer implementation finding**, resolved by reference to that commit once verified in the consumer revision that would be deployed; it is not forced into the producer `target` field. |
| SF-04 | Neither the translated lesson nor its commands was executed. | **Test-coverage limitation**, not a translation defect. It stays disclosed (`translatedTextExecuted: false`). |
| ST-02 | Accented in-page anchors are verified only by the producer's line-based reader. | Verified preferably by a **deterministic anchor check** against the consumer's rendered heading IDs, recorded in layer A, with traceability to ST-02. |

*(Section 10.4 note: under whole-file invalidation SD-16 stays in the set through trigger 4; trigger 3 is no longer computed.)*

**TFO pilot baseline.** For TFO, the maintainer set the critical-risk baseline to SD-13, SD-20, SD-21, SD-35, SD-42, SD-44, SD-45 and SD-51. The current assessment additionally escalates SD-16 (triggers 3 and 4), SD-43 and SD-54 (trigger 1). The resulting initial human-review candidate set is these **11 directives**. It is **provisional** until the final content and the final AI assessments exist; any further trigger adds to it. These IDs apply to TFO only and are not a requirement for any other module.

**TFO state at the time of this amendment.** 41 required safety directives are inventoried; the current AI assessment recommends `PASS` for 39 and `CLARIFICATION` for SD-43 and SD-54. No directive has a human result and none is recorded as human-reviewed. 16 findings have no formal disposition. The English and Portuguese fenced code blocks are byte-identical. That assessment is not recorded as two independent evaluation passes, so layer B must be completed on the final content.

### 7. Evidence and versioning

Gate revision 2 keeps every safeguard of Amendment 2 and gate revision 1:

- English remains canonical, and AI assistance is disclosed.
- The human safety review records `isTranslationReview: false`; `technical-gates` publication keeps `status: draft`.
- The record, the evidence and every layer's results are bound to the **whole** English file and the **whole** translated file by `sourceHash` and `translationHash`. Any change to either file invalidates the record and every AI and human result automatically.
- Maintainer identity and dates are explicit for every disposition and for the publication decision; nothing is inferred, defaulted or back-filled.
- Publication fails closed: a missing, stale, inconsistent or unsupported record or evidence never makes a translation eligible.
- Technical eligibility (layers A to C) and publication authorization (layer D) stay separate.

**Directive-level binding.** Each AI and human result names a directive, its English and Portuguese locations, and the `(sourceHash, translationHash)` pair it assessed. That pair must equal the evidence binding, and the locations are checked against those exact files. No per-paragraph or per-directive approval is reusable across file versions: this revision deliberately keeps whole-file binding. Reusable paragraph-level approvals would need precise validity and invalidation rules and a separate amendment.

**Proposed evidence content** (names settled by the implementation task): a new evidence version carrying the per-directive results of each AI pass with model, version and timestamp; the recorded independence and any limitation; the baseline with its rationale; the human-review set with the trigger(s) of each member; one human result per member, with the performer, the date and the hashes the performer computed; findings with class, impact, disposition, aliases and resolution reference; and the limitations already required.

### 8. Compatibility

- **Gate revision 1 remains valid.** Its requirements are not edited, and an existing record and evidence at gate revision 1 keep their meaning.
- **Gate revision 2 is opt-in**, selected only by an explicit `gateRevision: 2` in a versioned publication record and a matching evidence version.
- *(Superseded for `technical-gates` by [Amendment 5](#amendment-5-gate-revision-2-is-mandatory-for-technical-gates-publication-task-l04-d9c-d2-a), finding F-02: the two items above left gate revision 1 as an alternative path around every control of this amendment and of Amendment 4. Gate revision 2 is now mandatory for `technical-gates` publication; a gate revision 1 `technical-gates` record stays readable and checked but is never eligible. Gate revision 1 `human-review` is unchanged.)*
- **Unknown revisions fail closed.** A gate revision or evidence version that a validator does not support is an error in the producer and a hard error in the consumer, never a fallback to another revision. This is today's behavior for `gateRevision: 2`.
- **Same semantics on both sides.** The producer and the Skill Tree implement the same requirement set for each revision, verified by shared synthetic fixtures. *(Implementation note, task L04-D9C-B7-A: the shared fixtures are the [publication contract conformance scenarios](../curriculum-contract.md#publication-contract-conformance).)*
- **Update order.** (1) this governance amendment; (2) producer schema, validator and synthetic tests for gate revision 2, with gate revision 1 unchanged; (3) consumer support, documented in a Skill Tree ADR amendment, verified against the producer revision; (4) final TFO content decisions and AI passes; (5) the human safety review; (6) finding dispositions; (7) evidence and a publication record, under separate authorization; (8) snapshot re-pin and (9) deployment, each under separate authorization. No real gate revision 2 record is committed for pinning before the consumer can validate it.

### 9. Learner-facing disclosure

The disclosure keeps four facts distinct and never merges them:

| Fact | May be stated when | Must never be stated as |
| --- | --- | --- |
| AI-assisted translation | Always, for `technical-gates` | — |
| Automated technical and security checks | The evidence passed layers A and B | A guarantee of semantic correctness |
| Targeted human safety review | The evidence contains human results for the human-review set | A full translation review, or "reviewed" or "approved" as a description of the translation |
| Full human translation review | Only for the `human-review` basis | — |

The current Skill Tree `technical-gates` notice (Skill Tree ADR 0005, Amendment 5, as revised by consumer commit `29b4912`) states AI assistance, technical and security checks and the absence of a full human translation review, and the Portuguese text identifies English as canonical. It remains truthful under gate revision 2, because it does not claim a human review. **Proposed, not authorized:** if the notice is to mention the targeted human safety review, the addition must say that selected safety-critical instructions were checked by a person against the English, and nothing more. A gate revision 2 notice needs its own maintainer decision and a separately authorized consumer change. The English `technical-gates` message does not itself call English canonical; its link label does ("Read the canonical English version"). Whether that satisfies Amendment 2, section 4 for the English text is left to the same decision.

**Not changed by this amendment:** the localization schema, the producer validator and tests, the Skill Tree, translated or English Markdown, translation metadata, the human spot-check checklist, existing findings and evidence, publication records and snapshot pins. Producer/consumer impact: none until gate revision 2 is implemented; the update order above then applies.

### 10. Alignment of the policy and the evidence schema (task L04-D8A.1)

Added 2026-11-29 on the maintainer's instruction, to resolve the incompatibilities that stopped the validator implementation (task L04-D8B, phase 0). It clarifies and, where stated, supersedes sections 3 to 6. Gate revision 1 is unchanged. Gate revision 2 is still **not implemented** in the validator or the consumer. This section authorizes no evidence, human result, disposition, publication record, content change or consumer change.

#### 10.1 Objective risk classification

Each inventory directive records two determinations, each with a rationale, and the risk tier is **derived** from them by a fixed table. A tier is never chosen on its own.

- **Worst credible outcome**: what follows if a learner acts on a mistranslated reading of the directive.
  - `unrecoverable-harm`: loss or replacement of data outside the lab or that the lesson cannot recreate; a permission, ownership or privilege change outside the lab; exposure of a real secret; or a write outside the isolated lab.
  - `recoverable-lab-state`: a wrong state confined to the lab, which the lesson's own recovery or re-creation path restores.
  - `no-state-change`: no state-modifying step depends on the directive.
- **Control**: `direct` when the directive itself permits, forbids, gates or identifies the target of a state-modifying, destructive or privilege-changing action. `indirect` when it explains behavior or gives general procedure without doing so.

| Worst credible outcome | Direct | Indirect |
| --- | --- | --- |
| `unrecoverable-harm` | `critical` | `high` |
| `recoverable-lab-state` | `high` | `standard` |
| `no-state-change` | not possible | `standard` |

- `critical` is the "highest severity tier" of sections 3 and 4 (trigger 6). `critical` and `high` differ in a reproducible way: only a directive that both guards an action **and** protects against unrecoverable harm is `critical`.
- Each directive also records its **concerns**, a subset of the six concerns of section 4. No other concern exists. A concern never makes a directive `critical` by itself. A directive with `unrecoverable-harm` must carry at least one concern, because every such outcome falls under one of them.
- **Baseline coverage.** For every concern present in the inventory, at least one baseline entry covers it, and that entry's directive has the highest tier among the directives that carry the concern. Each entry covers only concerns of its own directive. The maintainer may add further entries. The baseline is recorded before every AI result of the assessment and is never reduced because of an AI `PASS` (section 4).
- **Limits.** The determinations are human judgments against explicit definitions, recorded with rationales and open to review. The schema enforces the table, and the validator will enforce coverage and ordering. Neither can verify that a determination is correct. Directive IDs, including the TFO baseline, are module data, not part of the schema.

#### 10.2 Historical classification and normalized impact

A finding carried over from an earlier assessment keeps, **separately**:

| Element | Meaning |
| --- | --- |
| Historical classification | The label **exactly** as that assessment recorded it (for example `Blocking`, `Non-blocking`, `Editorial`, with any qualifier). It is never replaced or rewritten. |
| Historical scale | The identifier of the scale the label belongs to. On the scale `gate-revision-1-impact` the label is a gate revision 1 impact. |
| Normalized operational impact | The finding's impact in the gate revision 2 vocabulary. |
| Human normalization decision | Who mapped the historical label to that impact, and when. Only a person records it. |
| Normalization rationale | Why that impact was chosen. |

Rules: the normalized impact equals the finding's impact. On the `gate-revision-1-impact` scale it equals the historical label exactly. A historical label starting with `Blocking` can only normalize to a safety impact, never to `editorial` or `not-a-defect`. Historical labels are not treated as equivalent to impact values. A finding that was historically non-blocking may still normalize to a safety impact (for example FA-09 in section 6), which is the reverse of a silent downgrade.

#### 10.3 Test-coverage limitations

- The impact `not-a-defect` exists only for findings of class `test-coverage-limitation`, and every such finding uses it. It is rejected for translation, source-content, consumer implementation and contract-imposed findings and entries.
- A test-coverage limitation entry lists each thing that was **not verified** and discloses it. When the translated text was not executed, such an entry is mandatory.
- `not-a-defect` states that no defect is asserted. It never states that the unverified behavior is safe, and missing execution coverage is never evidence of safety.
- The finding keeps its identifier and stays in the findings list. A limitation is never recorded as a fixed defect.

#### 10.4 Content changes and evidence invalidation

- Gate revision 2 binds every result to the **whole** English file and the **whole** translated file by `sourceHash` and `translationHash`. No paragraph-level or per-directive hash exists, and no approval is reusable.
- If either file changes, the existing evidence is **invalid for the new content in its entirety**: every automated check, AI pass, baseline application, human result and disposition that depends on the content. A new assessment must be generated for the new hashes. An earlier assessment is never valid for changed content.
- This conservative invalidation **replaces** the computation of directive-level content changes in the initial implementation. Trigger 3 of section 4 is no longer a computed, mandatory trigger. The `content-changed` trigger remains available only as a reason the maintainer may add. It never makes an earlier result reusable.
- Trade-off, accepted with this section: a change that does not correct a blocking finding no longer forces human review of the changed directive by itself. The changed directive still receives fresh AI passes and joins the human-review set through any other trigger. A change that corrects a blocking finding is captured by trigger 4.

#### 10.5 AI `FAIL` handling

- AI results remain **advisory**. They are never human results and never resolve a finding by themselves.
- An AI `CLARIFICATION` and any disagreement between passes require human escalation (triggers 1 and 2).
- An AI `FAIL` **blocks publication eligibility** until it is resolved. An ordinary human `PASS` does not override it. The directive still joins the human-review set (trigger 1) and still needs a human `PASS`, but that `PASS` is not sufficient.
- A `FAIL` is resolved only by one of:
  1. **Correction.** The relevant content is corrected, which changes a hash, so entirely fresh evidence is generated (section 10.4).
  2. **Demonstrated false positive.** For unchanged files: a documented investigation bound by hash; a **new independent assessment** of the directive in one or more passes whose sessions differ from every other pass and whose evaluators did not participate in the translation; and a human decision recording the result. If any pass of the new assessment returns `FAIL`, publication remains blocked. A finding connected to the `FAIL` may be withdrawn as `false-positive` only through that resolution and only when an AI review identified it. A finding identified by a person or by automated validation can never be withdrawn this way.
- No other override exists. A maintainer decision alone never resolves an AI `FAIL`.

#### 10.6 Independence

- Effective independence is computed from the evaluator metadata of the **assessment** passes. Each assessment pass must cover every directive.
  - `strong`: at least two qualifying passes from at least two model families.
  - `limited`: qualifying passes from a single model family.
  - `insufficient`: fewer than two qualifying passes.
- A pass that repeats another pass's session, or whose evaluator participated in the translation, does not qualify and is never counted as an independent reviewer.
- Passes made for a false-positive investigation never count toward the two assessment passes.
- A claim stronger than the computed level is an error.
- **Insufficient independence blocks publication eligibility.**
- **Limited independence** adds every `critical` directive to the human-review set (trigger 6).

**Not changed by this section:** gate revision 1 and its evidence version 1, the producer validator, the Skill Tree, English or translated Markdown, translation metadata, the TFO findings and checklist, publication records and snapshot pins. Producer/consumer impact: the evidence version 2 shape changes before any consumer supports it and before any real version 2 evidence exists, so nothing deployed is affected. The update order of section 8 is unchanged.

### 11. Implementation status, inline code differences and dangerous-command signals (task L04-D8D)

Added 2026-11-29. Sections 1 to 10 and their notes are kept as written; this section records the later implementation state and the two validator rules added by task L04-D8D. It authorizes no evidence, human result, disposition, publication record, content change, consumer change, snapshot re-pin or deployment.

#### 11.0 Implementation status

| Element | Status |
| --- | --- |
| Gate revision 2 evidence schema (evidence version 2) | Implemented (tasks L04-D8A, L04-D8A.1, minimal additions in L04-D8D) |
| Gate revision 2 producer validator | Implemented (task L04-D8B, producer commit `3aae6da`; extended by L04-D8D). The producer accepts `gateRevision: 2` with evidence version 2 and the `technical-gates` basis only. |
| Gate revision 2 consumer validator (Skill Tree) | **Not implemented.** The consumer still treats `gateRevision: 2` as an unsupported revision (hard error). Until it is implemented and documented in a Skill Tree ADR amendment, no gate revision 2 record can be pinned (section 8, update order step 3). |
| Gate revision 1 | Unchanged and still supported in both repositories. |
| Real publication | **None authorized.** No real gate revision 2 evidence, human result, disposition or publication record exists, and the TFO pilot is not authorized for publication. |

Implementing a validator rule is not an approval: passing it is technical eligibility only (layers A to C), never publication authorization (layer D).

*Status update (task L04-D9C-B7-A): the consumer row describes the state at task L04-D8D. The Skill Tree has implemented gate revision 2 since its ADR 0005, Amendment 7 (task L04-D9B). See [Current implementation status](#current-implementation-status-task-l04-d9c-b7-a).*

#### 11.1 Inline code differences

The `inline-code-parity` check (section 2) previously accepted any difference once any dispositioned finding was listed on the check (finding A1 of the review of the gate revision 2 producer validator). That broad exception is withdrawn. Instead:

- The validator computes each **individual** difference per section: a span missing in the translation, an additional span, or a span reordered within its section; a span moved to another section is one missing and one additional difference. Repeated spans are distinguished by occurrence.
- Each difference has a deterministic identifier computed from the two bound files only (section, kind, a content key of the span and its occurrence). The evidence never stores the differences, only one mapping per difference.
- Every difference needs exactly one mapping, to one finding and the safety directives whose locations contain it. Missing, extra and duplicate mappings are rejected.
- The finding must be **relevant**: one of its recorded locations, or one of its safety directives, contains the difference. An unrelated finding never justifies a difference. Mapped directives must contain the difference and be referenced by the finding.
- A finding that is open, `fixed` or `false-positive` while the difference is still present, a consumer finding and a test-coverage limitation never justify a difference.
- A **command-related** difference (the span names a recognized command or a truncating redirection, even as a mention) additionally requires a finding with a safety impact, at least one mapped directive, and every mapped directive in the human-review set, where it needs a human `PASS`. An editorial finding never justifies it, and a finding reference alone is never proof of safety.

Findings may record optional `locations` (line ranges in the whole bound files) for this purpose. They are not a per-paragraph binding and carry no hash: whole-file binding (section 10.4) is unchanged.

#### 11.2 Dangerous-command detection

Detection is a versioned, deterministic detector (revision 1) over the translated Markdown. Its rules are recursive or forced deletion, file removal, directory removal, permission change, ownership change, potentially destructive overwrite, privileged operation and truncating redirection. It reads executable contexts only (shell fences, prompt lines of terminal transcripts, and inline code spans whose command has an operand) and ignores expected-output fences, other languages, heredoc bodies, comments, quoted text and prose. Each signal has a deterministic identifier.

- Detection stays **advisory**: a signal is not a violation and never makes a module publishable. A recorded advisory `signalCount` must agree with the detector.
- The mandatory `safety-directive-coverage` check now also requires that every signal is either linked to at least one existing inventory directive or classified **not safety relevant** by a person, with a dated rationale. Unmapped signals, references to signals the detector does not produce, references to nonexistent directives, duplicate mappings and invalid decisions are rejected. A not-safety-relevant decision is invalid when it is not a person's decision, has an impossible date or a date after the publication decision, or concerns a signal located inside an inventory directive.
- A signal-to-directive link proves **traceability, not semantic safety**. Whether the directive's translated prose keeps its meaning remains the subject of layers B and C.
- A new detector revision changes signal identifiers and is an explicit evidence change: the evidence names `detectorRevision`, and an unsupported revision is rejected.

**Limits.** Both rules are syntactic and line-based, using the producer's Markdown reader. The detector does not parse every shell construct (for example commands built from variables, aliases or `eval`), does not read fences in languages other than shell, and may report a quoted syntax example in inline code that has operands. These limits are disclosed, not hidden: a missed signal is a detector limitation, never evidence that a command is safe.

**Not changed by this section:** gate revision 1 and its evidence version 1, the Skill Tree, English or translated Markdown, translation metadata, the TFO findings, inventory and checklist, publication records and snapshot pins. Producer/consumer impact: evidence version 2 gains two required lists in `automatedValidation` and an optional finding field before any consumer supports gate revision 2 and before any real version 2 evidence exists, so nothing deployed is affected. The consumer implementation must reproduce both rules, including detector revision 1 and its identifiers, with shared synthetic fixtures (section 8).

### 12. Consumer verification reports (task L04-D8E-A)

Added 2026-11-29. Sections 1 to 11 are kept as written. This section closes the consumer-check evidence gap found by review task L04-D8C. Before it, `consumer-rendered-anchors` and `producer-consumer-compatibility` accepted any `consumer-check` reference with a repository, a full-length commit and a command, so `true` with a fabricated SHA satisfied them. This section authorizes no evidence, report, human result, disposition, publication record, content change, consumer change, snapshot re-pin or deployment.

#### 12.1 Decision and feasibility

Each of the two consumer-produced mandatory checks must reference a **consumer verification report**: a JSON file produced by the consumer and stored in the producer as a hash-bound artifact. The producer validator reads the report and recomputes what it can. The [curriculum contract](../curriculum-contract.md#consumer-verification-reports) is authoritative for the exact fields.

The binding runs in one direction, so it is not circular:

1. A producer commit `P` contains the English and translated Markdown with hashes `(sourceHash, translationHash)`.
2. The consumer at commit `C`, with a snapshot pinned to `P`, runs the verification command and writes the report. The report names `P`, `C`, the module, the two hashes and its observations.
3. The evidence references the report by path and raw-byte hash. The publication record references the evidence by hash.

The report never contains the evidence hash or the record. `P` is necessarily earlier than the commit that adds the report and the evidence. A report can therefore be generated without an approved record, without a human review, without a deployed site and without a pushed commit: the consumer imports from a local producer checkout at `P`. A report is only *validated* as part of a gate revision 2 record, because only a record makes it relevant.

#### 12.2 Report format

The format is report version 1, `#/$defs/consumerVerificationReport`. It contains:

- `reportVersion`, `kind` and `checkId`;
- `producer` and `consumer`, each a repository identifier and a full commit;
- `module` (`locale`, `id`), `sourceHash` and `translationHash`;
- `command` (`text`, `exitCode: 0`) and `generatedAt`;
- `supported` (the gate revisions, evidence versions and localization versions the consumer validator implements);
- `hashVectors` (the shared localization hash vectors with the consumer's results);
- `renderedHeadingIds`, for `consumer-rendered-anchors` only: the heading IDs the consumer's Markdown pipeline rendered for the translation, in document order.

The report has **no result field**. A report is an observation, and the outcome is always derived by the producer.

The repositories are fixed: the producer is `devops-engineer-roadmap` and the consumer is `devops-skill-tree`. The command is fixed per module and check: `npm run verify:publication -- --locale <locale> --module <id> --check <checkId>`. An unknown report version fails closed and is never read as another version.

#### 12.3 Restricted artifact references

A report is referenced by `{ path, hash }` and stored under `curriculum/locales/<locale>/publication/artifacts/`, where `<locale>` is the locale of the evidence. No existing convention conflicts with this location. Evidence files are `<id>.json`, so a directory named `artifacts` cannot collide with one. The evidence loader previously rejected any directory in `publication/`; it now admits `artifacts/` only.

- The path must be repository-relative and already normalized. Every segment must be lower-case letters, digits, `_`, `-` and inner dots, and the path must end in `.json`. Absolute paths, drive letters, backslashes, empty segments, `.`, `..` and hidden segments are rejected. The schema pattern and the validator apply this rule independently.
- Artifacts are read as raw bytes. Symbolic links are never followed. A file whose real path differs from its repository path is not read, and any such entry is reported.
- The hash is SHA-256 over the raw bytes. For an NFC, UTF-8 file it equals the text hash of the localization contract.
- A missing, linked, modified or misplaced artifact fails the check closed.

Private assessment files (for example `.project-evidence`) are not moved, referenced or exposed by this mechanism. The other artifact references of evidence version 2 (investigations, prior assessments, previous baselines and artifact verification references) keep their earlier meaning: they are recorded claims, and they are not resolved on disk.

#### 12.4 What the producer verifies and what must run in the consumer

| The producer verifies independently | Only the consumer can establish |
| --- | --- |
| The path and raw-byte hash of the report, and its version and schema | That the command really ran at commit `C` and exited 0 |
| The check, both repositories, the consumer commit of the reference, the module, both hashes, the command and `generatedAt` against the check | That commit `C` exists, is the revision that would be deployed, and contains the code that produced the report |
| That the English and translated files at producer commit `P` (read from the producer's Git history) hash to the bound hashes | That the consumer's snapshot really was pinned to `P` |
| The required anchor targets, recomputed from the bound translation: every in-page link target and the translated objectives and completion-criteria anchors. Each must be among `renderedHeadingIds`, whose count must equal the number of headings, with no repeats | That `renderedHeadingIds` were produced by the consumer's renderer and not computed or copied by another tool |
| That `supported` includes gate revision 2, evidence version 2 and the record's localization version | That the consumer validator actually implements those versions with the same semantics |
| Every shared hash vector: the exact set, the exact input and the expected hash recomputed with the producer's algorithm | That the consumer computed those hashes, rather than copying the expected values |

#### 12.5 Trust limitations

A report that passes producer validation is **consistent**: it is bound to the exact files and commits, it is complete, and it agrees with everything the producer can recompute. It is not **proof** that the consumer ran. Anyone who can write to the producer repository can write a consistent report without running the consumer, because every value the producer checks can be computed in the producer. Detecting a fabricated report requires re-executing the consumer command at commit `C` against the snapshot of `P` and comparing its output with the stored report, byte for byte or field by field. That re-execution is not implemented. The producer cannot reach the consumer repository and does not attempt to. *(Status update, task L04-D9C-B7-A: the consumer implements re-execution as `npm run reproduce:reports`, Skill Tree ADR 0005, Amendment 11. It establishes reproducibility, not historical execution authenticity, and the producer still does not re-execute anything.)*

Producer commit verification uses the local Git history. Without Git, or without the commit (for example in a shallow clone), the binding **fails closed**. It is never skipped. The validator does not require `P` to be an ancestor of the current branch: the hash comparison binds the content, not the history.

#### 12.6 Not publication authorization

A report is layer A evidence only. A report whose fields look successful, a recorded `pass` and a valid report together are still not sufficient: the validator must verify the report as described above. A verified report is technical eligibility for one check. It never authorizes publication, never replaces layers B to D, and never satisfies the explicit maintainer decision of section 1. No report, no AI review and no validation outcome confers authority.

#### 12.7 Compatibility

- Gate revision 1 and evidence version 1 are unchanged and never read reports.
- Evidence version 2 changes shape: the two consumer-produced checks now require a `consumer-check` reference with a `report`, and no other check may carry one. No real version 2 evidence exists and no consumer supports gate revision 2, so nothing deployed is affected. *(True when written; the consumer has supported gate revision 2 since Skill Tree ADR 0005, Amendment 7.)*
- Update order: (1) this producer contract (task L04-D8E-A); (2) the consumer command `verify:publication`, its report output and consumer support for gate revision 2, documented in a Skill Tree ADR amendment and verified against this producer revision (task L04-D8E-B); (3) a consumer re-execution procedure or tool that compares a stored report with a fresh run, if the maintainer requires it; (4) onward as in section 8.

**Not changed by this section:** the Skill Tree, English or translated Markdown, translation metadata, the TFO evidence, findings, inventory and checklist, publication records, snapshot pins and CI workflows.

### 13. Historical findings and superseded evidence (task L04-D8E-B)

Added 2026-11-30. Sections 1 to 12 are kept as written. This section closes the gap recorded in the curriculum contract as "comparing impacts with earlier evidence for the same finding IDs" being unimplemented, because the validator read one evidence file only. It authorizes no evidence, register, transcription, fidelity confirmation, human result, disposition, publication record, content change, consumer change, snapshot re-pin or deployment. The [curriculum contract](../curriculum-contract.md#historical-findings-and-superseded-evidence) is authoritative for the exact fields and diagnostics.

*Task identifier.* This producer task was assigned the identifier L04-D8E-B. Section 12.7, step (2), had earlier used the same label for the consumer work (`verify:publication` and consumer support for gate revision 2). That consumer work is unchanged by this section and remains outstanding.

#### 13.1 Feasibility and decision

Before this section, each evidence version 2 finding could already record its original `id`, its `aliases`, its `historicalClassification` (`scale` and verbatim `label`), a human `normalization` to the gate revision 2 impact, its `classHistory`, and an `origin.reference` to the earlier assessment. The contract could not represent, and the validator could not check:

- a register of **all** historical findings of a module, against which a missing finding is detectable;
- a binding of each historical finding to the source assessment it was transcribed from;
- the earlier evidence that a new evidence file replaces, and therefore any comparison with it.

`origin.reference` is a recorded claim that is not resolved on disk (section 12.3), and it keeps that meaning: it is **not** redefined. Decision:

1. Evidence version 2 gains an optional `history` object with `register` (the module's historical finding register) and `supersedes` (the evidence this evidence replaces). Both are hash-bound artifacts that the validator resolves on disk. Evidence without `history` keeps its meaning.
2. The register is a new versioned JSON artifact, `#/$defs/historicalFindingRegister` (register version 1).
3. A new cross-check, not a redefinition: when a register is present, the hash of each historical finding's `origin.reference` must equal the hash of the register source that the finding is attributed to.

The producer can validate every relationship below with repository-local artifacts, except the content of private sources (section 13.6).

#### 13.2 Historical finding register

The register transcribes the findings that earlier assessments of one module recorded. It records the module (`locale`, `id`), the classification `scales` with a description, the `sources` (each bound by hash), and one entry per finding: the original `id`, its `aliases`, the `sourceId` and the `historicalClassification` exactly as the source recorded it. It records no impact, disposition or result. It also records who prepared the transcription (a person or an AI) and a `fidelityConfirmation`.

- IDs are unique, an alias is never its own ID, and an alias never names two findings or another finding's ID. Scales and sources are declared once, and every entry names a declared scale and source.
- A source is either a repository artifact, resolved and hashed by the validator, or a private source, recorded by description and hash only.
- **The register does not prove that the transcription is faithful.** Fidelity needs a person to compare the register with its sources and record `fidelityConfirmation: confirmed` with their handle, a date and a rationale. A `pending` confirmation blocks publication. A confirmation is never an AI result and never a translation review.
- The register is immutable once referenced (its raw-byte hash is bound by the evidence) and append-only across superseding evidence.

#### 13.3 Finding continuity

For a current register, the validator requires:

- every register finding is present in the evidence under its original ID, whatever its disposition, including findings recorded as limitations;
- every historical alias is kept;
- the finding keeps `origin.type: prior-assessment`, so it is never relabeled as a new finding;
- its `historicalClassification` equals the register entry exactly, so a label or scale is never rewritten;
- no other finding uses a historical ID or alias, so a finding cannot escape its history under another identifier;
- every finding that claims a prior-assessment origin is in the register, and evidence with such findings names a register.

The schema rules of section 10.2 then apply to the verbatim label: a label starting with `Blocking` normalizes only to a safety impact.

#### 13.4 Supersession

`supersedes` names the earlier evidence, archived unchanged in the module's artifacts directory. The earlier evidence must resolve to its hash, be NFC UTF-8 JSON, be evidence version 2 (nothing is migrated from version 1) and validate against `#/$defs/publicationEvidenceV2`, for the same locale and module. Its own `supersedes` is followed iteratively, up to an explicit bound of eight files, with cycle detection by path and by hash; a longer or cyclic chain fails closed and is never truncated. Each consecutive pair is compared:

- every finding of the earlier evidence is present, whatever its disposition, and keeps its aliases;
- a recorded prior-assessment reference and historical classification are kept unchanged;
- a safety impact is never changed to `editorial` or `not-a-defect`; any other impact change needs a new human normalization decision, so an impact never changes silently;
- the earlier `classHistory` is a prefix of the later one (never truncated or rewritten), and a class change needs at least one new reclassification, recorded by a person, that starts from the earlier class;
- a `fixed` or `consumer-resolved` finding that keeps that disposition keeps its resolution reference;
- no finding reuses an earlier finding's ID or alias;
- a register is never dropped, and a later register keeps every finding, source and scale of the earlier register unchanged.

Supersession is traceability only. No result of the earlier evidence is reused: it was bound to other content (section 10.4). Whole-file binding is unchanged, and no paragraph-level evidence reuse is introduced.

#### 13.5 Artifact integrity

Historical artifacts use the resolver of section 12.3, extended rather than duplicated. The path must be repository-relative and normalized, below `curriculum/locales/<locale>/publication/artifacts/<module-id>/` for the evidence's locale and module, with the segment rules of section 12.3. Registers and superseded evidence are `.json`. A historical source is `.json` (format `json`, parseable) or `.md` (format `markdown`, strict UTF-8). Files are read as raw bytes, symbolic links and linked ancestors are never followed, and the hash is SHA-256 over the raw bytes. A missing, linked, modified, misplaced or unsupported artifact fails closed. A repository source that cannot be read never falls back to a private source.

Private assessment files (for example `.project-evidence`) are not moved, referenced by path or exposed by this mechanism. Their paths are rejected by the path rules.

#### 13.6 Limits of automated historical verification

The validator establishes consistency, not truth:

- It cannot verify that a register transcribes its sources faithfully. That rests on the human fidelity confirmation, the review of the commit that adds the register, and repository access control.
- For a **private** source, it cannot read the source. It verifies only that the findings attributed to it carry the recorded hash. Whether that source exists, has that hash and contains those findings rests on the fidelity confirmation alone. A private source therefore supports a weaker claim than a repository source. Evidence that relies on one should disclose this in `limitations.statement`; the validator does not check that text.
- It cannot verify that earlier evidence was ever valid for its own content, that a recorded person really decided anything, or that a register lists every finding that an earlier assessment recorded.

**The real TFO historical findings have not been transcribed into a register, confirmed or verified.** The TFO assessments are private project evidence. Any TFO register needs its own transcription, its own human fidelity confirmation, and a decision on whether its sources become repository artifacts or remain private.

#### 13.7 Fail-closed behavior

A missing, unsupported, malformed, foreign, linked or modified register, source or superseded evidence file, a cycle, a chain longer than the bound, a pending fidelity confirmation, and every continuity violation make the translation ineligible. None of them is a warning, and none falls back to reading the evidence without its history.

#### 13.8 Compatibility

- Gate revision 1 and evidence version 1 are unchanged. They never read registers or superseded evidence, and the version 1 schema rejects a `history` field rather than reinterpreting it.
- Evidence version 2 gains one optional field. No real version 2 evidence exists and no consumer supports gate revision 2, so nothing deployed is affected. *(True when written; the consumer has implemented these rules since Skill Tree ADR 0005, Amendment 7.)*
- The consumer must reproduce these rules, including the register schema, the module-scoped artifact paths, the supersession bound and cycle detection, with shared synthetic fixtures, before any gate revision 2 record with history is pinned (section 8). Update order: (1) this producer contract; (2) the consumer work of section 12.7, step (2), extended with these rules and documented in a Skill Tree ADR amendment; (3) a TFO register, if the maintainer requires one, with its human fidelity confirmation; (4) onward as in section 8.

**Not changed by this section:** the Skill Tree, English or translated Markdown, translation metadata, the TFO evidence, findings, inventory and checklist, the human spot-check checklist, publication records, snapshot pins and CI workflows.

### 14. Consumer-rendered heading IDs and local producer checkouts (task L04-D8E-C)

Added 2026-11-30. Sections 1 to 13 are kept as written. This section corrects one rule of section 12.4 and clarifies one point of section 12.1. It authorizes no evidence, report, human result, disposition, publication record, content change, consumer change, snapshot re-pin or deployment. The [curriculum contract](../curriculum-contract.md#consumer-verification-reports) is authoritative for the exact rule.

#### 14.1 Problem

Section 12.4 required `renderedHeadingIds` to have one entry per heading of the bound translation. The consumer never renders one of them: its Markdown guard removes the module's single H1, because the lesson page renders the competency title as its own H1. The TFO translation has 30 Markdown headings and the consumer renders 29, so a faithful report could never pass, and a report that passed would have had to list an ID the consumer does not render.

#### 14.2 Confirmed consumer behavior

Inspected at Skill Tree commit `29b4912e07c47f3e34e44cb60ab2c2436c5f6de6` and confirmed by rendering synthetic Markdown with its lesson renderer:

- The guard (`lessonGuardPlugin`) removes the level-1 heading from the Markdown tree and rejects a second H1. Heading IDs are assigned afterwards, so the removed H1 **never consumes a slug**: after `# Same`, the heading `## Same` renders as `same`, not `same-1`.
- Every other heading is rendered, in document order, with the renderer's slug: the heading text lowercased, keeping letters (accents included), combining marks, digits, `_`, `-` and spaces, each space becoming `-`, and tab characters dropped. A slug already taken by an earlier rendered heading receives the next free numeric suffix of its base slug (`## A`, `## A`, `## A-1` render as `a`, `a-1`, `a-1-1`).
- `validateLessonAnchors` checks that each competency anchor and link target is among the rendered IDs.

Subtracting one from the heading count is therefore not sufficient: the numbering of the remaining headings also changes when one of them repeats the H1 text.

#### 14.3 Decision

The producer recomputes the rendered lesson body from the bound translation: every heading except the module H1, in document order, with the renderer's slug and collision numbering. The report must list exactly those IDs, in that order. A missing, extra, reordered, repeated, empty or different ID fails the check, and so does a fabricated ID for an unlinked heading, which section 12.4 had allowed. No ID is synthesized for the removed H1. Each required anchor target (every in-page link target and the translated objectives and completion-criteria anchors) must also be rendered on the heading the producer resolves it to. A target that resolves to the H1, or that a slug collision moves to a different heading, fails. No mandatory anchor rule is weakened. A translation without exactly one H1 cannot be compared and fails closed.

The producer's own line-based anchors (curriculum contract, [Heading anchors](../curriculum-contract.md#heading-anchors)) are unchanged: they still reject a link to a repeated anchor and still generate no numeric suffix. The renderer's numbering is used only to predict the consumer's rendered IDs. If the producer's prediction ever diverges from the renderer, a faithful report fails closed. It is never accepted on the consumer's word.

#### 14.4 Local producer checkout

Section 12.1 already states that a report can be produced from a local producer checkout. This clarifies the execution contract for the consumer command, which is still not implemented *(at the time of writing; implemented since Skill Tree ADR 0005, Amendment 6)*:

- The consumer may read the producer content from a local producer checkout named by the environment variable `PUBLICATION_PRODUCER_CHECKOUT` instead of its pinned snapshot. The variable is execution context. It is not part of the command identity: the recorded command stays exactly `npm run verify:publication -- --locale <locale> --module <module-id> --check <checkId>`, and a command that includes the variable does not match.
- `producer.commit` records the commit actually read. The producer verifies that this commit contains the English and translated files with the bound hashes, as before.
- The report makes no claim that the content was imported into the published snapshot. It has no such field, and an unknown field is rejected. Producing a report requires no publication approval, no push and no snapshot re-pin.

No schema change was needed.

#### 14.5 Not publication authorization

The corrected rule changes which reports are consistent, not what a report means. A verified report is still layer A evidence for one check only (section 12.6). It does not authorize publication, does not replace layers B to D, and does not satisfy the explicit maintainer decision of section 1.

#### 14.6 Compatibility

- Gate revision 1 and evidence version 1 are unchanged and never read reports.
- Report version 1 keeps its shape. Only the producer's derived expectation for `renderedHeadingIds` changes. No real report exists, so no stored artifact is invalidated.
- The consumer command of section 12.7, step (2), must emit the IDs its renderer produced for the lesson body, without the H1, and must not add the checkout path to the command text.

**Not changed by this section:** the schema, the Skill Tree, English or translated Markdown, translation metadata, the TFO evidence, findings, inventory and checklist, publication records, snapshot pins and CI workflows.

#### 14.7 Implementation note: renderer inline normalization (task L04-D9C-B6-A)

Added 2026-12-01. Sections 14.1 to 14.6 are kept as written; this note corrects how section 14.3 predicts an ID and resolves the producer side of finding M1 of the cross-repository audit L04-D9C-A. It changes no schema, report field, gate revision or canonical anchor, and it authorizes no evidence, report, baseline, register, human result, publication record, consumer change, snapshot re-pin or deployment.

**Problem.** Section 14.2 described the renderer's slug as applying to "the heading text", and the producer took that text to be its own line-based anchor of the source text with tabs removed. The renderer slugs the heading's *rendered* text. Run against the Skill Tree's lesson renderer at commit `9ccdddd64a0091ff6fbff5b103306e34677181f7`, the producer predicted a wrong ID for underscore emphasis (`_termo_ x_y` renders as `termo-x_y`, predicted `_termo_-x_y`), double-underscore strong emphasis, code span padding (`` ` a ` `` renders as `a`), named, decimal and hexadecimal character references (`A &amp; B` renders as `a--b`, predicted `a-amp-b`), other-number and enclosed characters, and it saw no heading at all in setext headings, headings inside block quotes or list items, indented list-item headings, and lines split by a bare carriage return or U+2028/U+2029. Since the report must equal the prediction, the producer would have **accepted** a report with those wrong or missing IDs. The Skill Tree already refused such modules, because it requires its own renderer-exact prediction to equal the producer's; that protection lived on the consumer side only.

**Three IDs, kept apart.**

1. *Producer canonical anchors* (`headingAnchor`, curriculum contract, [Heading anchors](../curriculum-contract.md#heading-anchors)): unchanged. They still read the source text, keep `_` and entity names, generate no suffix, reject links to repeated anchors, and decide which heading a link or a mapped objectives or completion-criteria anchor targets.
2. *Predicted consumer-rendered IDs* (`consumerRenderedHeadings`, using `scripts/rendered-heading-text.ts`): what the renderer is expected to assign, used only to validate `renderedHeadingIds`.
3. *Actual consumer-rendered IDs*: what the Skill Tree's renderer assigns. They are the behavioral reference; neither predictor is.

**Corrected rule.** The predicted ID of each heading except the module H1 is the github-slugger slug of the heading's rendered text, numbered as in section 14.2. The rendered text is computed by a port of the Skill Tree's `src/domain/heading-text.ts` at the commit above: backslash escapes of ASCII punctuation, code spans with the one-space padding rule, the named references `&amp;` `&lt;` `&gt;` `&quot;` `&apos;` `&nbsp;` `&copy;` and every decimal and hexadecimal reference, angle-bracket autolinks, inline link text without the destination and title, and `*`/`_` emphasis and strong emphasis with the renderer's delimiter rules. The slug lowercases, keeps letters, marks, digits, `_`, `-` and spaces, drops everything else (tabs and non-breaking spaces included) and turns each space into `-`. No new dependency was added.

**Conservative rejection.** The producer never guesses. The check fails with `CONSUMER_REPORT_INVALID`, whatever the report lists, when:

- a heading uses a construct whose rendered text is not reproduced exactly: any other named character reference, `~` (strikethrough or a single tilde), a bare URL or `www.` text (also inside a link destination), an ambiguous control or format character, or a character the slugger treats differently (other numbers such as `¹` and `½`, enclosed alphanumerics, newer Unicode blocks);
- a line has a form that can add or hide a rendered heading: a setext underline under a non-blank line, an ATX heading after block quote or list markers, an ATX heading indented by four or more columns, or a bare carriage return, U+2028 or U+2029 anywhere (fenced code included).

Detection is deliberately broader than the renderer: it may also refuse a thematic break after a paragraph or an indented code line that starts with `#`. Several refused inputs are renderer-supported (for example `&atilde;` renders as `ã`); refusing them is producer policy, not a statement about the renderer. A heading with an empty rendered ID is predicted correctly but still fails, because section 14.3 rejects empty IDs. A required target whose canonical anchor differs from the rendered ID of its heading (for example `#_termo_` for `## _Termo_`) fails, as before; the diagnostic now names normalization or collision as the cause.

**Conformance vectors.** `tests/fixtures/consumer-rendered-headings.vectors.json` (`vectorsVersion` 1) holds synthetic documents with a stable kebab-case `id`, the `markdown`, the observed `renderer` result (`rendered` with the exact ordered `headingIds` of the lesson body, or `guarded` when the lesson guard rejected the document) and, for rendered documents only, the producer `policy` field `producer`: `predicts` (the prediction must equal `headingIds`) or `refuses` (the producer must fail closed). `observedWith` names the consumer repository, commit and pipeline. Invisible and combining characters are written as JSON escapes so that editor normalization cannot change a vector. The producer test suite exercises every vector without the consumer. The vectors are kept outside `curriculum/`, which the loader and the consumer's snapshot import treat as a closed set.

**Generating and updating vectors.** The expected IDs come only from executing the consumer's renderer, never from a predictor: render each `markdown` with the Skill Tree's `lessonRenderer` (the same options as its build) for a snapshot module file URL, record `metadata.headings[].slug` in order, and record a thrown `LessonMarkdownError` as `guarded`; then set `producer` from the producer's policy and confirm that every `predicts` vector matches. Run it in an isolated copy of the consumer, leaving the consumer repository unchanged. Any change to the renderer, its Markdown processor or slugger, or the lesson guard requires re-observing every vector at the new consumer commit and updating `observedWith`. A changed expectation is a behavioral change that needs review on both sides; a new vector may be added without changing `vectorsVersion`, while a changed field meaning requires a new version.

**Differential verification at this revision.** Against the renderer at the commit above, in an isolated copy: the 41 vectors; the 25 L04-D9C-A reproduction cases; the three English and three Portuguese modules at producer commit `46e69e5` (194 rendered headings, all predicted exactly, none refused); and 8,000 generated documents (4,000 single headings mixing emphasis, code, escapes, references, links, tildes, URLs, Unicode, controls and line terminators; 1,500 multi-heading documents built for slug collisions, H1 collisions included; 2,500 documents mixing block quotes, lists, indentation, fences, tables, thematic breaks and setext underlines). Of the 8,066 synthetic documents, the renderer accepted 7,368 and its guard rejected 698. Among the accepted documents the producer claimed a prediction for 3,153 and was exact for all of them (**zero incorrect predictions**), and refused 4,215 conservatively (inline constructs 1,589, line terminators 1,526, indented headings 565, container headings 399, setext underlines 136; most come from deliberately hostile generator atoms). The Skill Tree's own predictor, at the same commit, claimed a prediction and differed from its renderer for 1,979 of these documents, all involving the block forms or line terminators of point 4 below. This is evidence for the tested corpus, not a proof of equivalence for every input.

**Consumer responsibilities (task L04-D9C-B6-B).** Before any gate revision 2 record is pinned, the Skill Tree must:

1. copy `tests/fixtures/consumer-rendered-headings.vectors.json` byte for byte from a named producer commit, record that commit and the file's SHA-256, and fail its tests if the bytes differ;
2. render every vector with its real lesson pipeline and require the exact `renderer` result (IDs and order, or `guarded`); a difference means the renderer changed and the vectors must be re-observed, never edited to match a predictor;
3. require its own prediction (`predictedRenderedHeadings`) to equal `headingIds` for every `predicts` vector, and to fail closed for every `refuses` vector;
4. adopt the block-form refusals above (setext underlines, container and indented headings, bare carriage returns and U+2028/U+2029), which its structural reader does not detect today: it currently treats such documents as predictable and both predictors miss the rendered heading;
5. keep requiring that its prediction equal the producer's, which now uses the same inline normalization, and record the result in a Skill Tree ADR amendment.

Update order: (1) this producer change; (2) the consumer change of task L04-D9C-B6-B; (3) onward as in Amendment 3, section 8, and Amendment 4, section 5.

**Remaining limitations.** The producer still reads Markdown line by line; agreement with the renderer is established for the tested corpus only. Named references beyond the seven above, strikethrough, URL headings and the refused block forms are not predicted. The vectors fix the renderer's behavior at one commit; they do not detect a future renderer change until they are re-observed. A passing report still does not prove that the consumer ran (section 12.5).

**The TFO pilot is not authorized for publication.** No report, evidence, baseline or record was created by this note.

**Correction: container-scoped fences (task L04-D9C-B6-A.1, 2026-12-01).** The paragraphs above are kept as written; this correction adds one refusal. It changes no schema, report field, gate revision, canonical anchor or vector format (`vectorsVersion` stays 1), and authorizes nothing.

- *Discrepancy.* The consumer's L04-D9C-B6-B differential found that the producer at `de0cf46b634f402328c202a823e48b3f00e7cb1f` claimed to predict, and predicted incorrectly, documents with a fence marker that is indented or follows list or block quote markers: in a targeted corpus of 20,000 list, block quote and fence documents, 560 of its 17,555 claimed predictions differed from the renderer, every one with such a fence. The renderer opens that fenced block inside the list item or block quote and closes it where the container ends; the line-based reader treated a marker indented by up to three spaces as a top-level fence and ignored the others. For example `- item` then `  ` ```` ``` ```` then `## Shown` renders the heading `shown` (predicted: none), and `- item`, a blank line, `    ` ```` ``` ````, `  ## Hidden`, `    ` ```` ``` ```` renders no heading (predicted: `hidden`). The producer would have accepted a report with those IDs.
- *Conservative rejection.* `unsupportedHeadingLines` reports a new form, `container-fence`: outside fenced code, a fence marker (backtick or tilde, by the same fence rule) that does not start in column 0, whether indented by one to three spaces (it still opens a fence for the line-based reader), by four or more columns or a tab, or after block quote or list markers. `checkConsumerReport` fails with `CONSUMER_REPORT_INVALID`. This is a **policy restriction**, not a renderer limitation: several refused documents render correctly (for example a top-level fence indented by two spaces). A fence that starts in column 0 is unchanged, and so is heading-like text inside it. The detection is the Skill Tree's `unsupportedHeadingLines` (`src/domain/markdown-structure.ts`, ADR 0005, Amendment 12, consumer working tree at `9ccdddd…`), ported line for line; the canonical anchor reader (`scripts/markdown-references.ts`) is unchanged.
- *Renderer observations and vectors.* Observed with the renderer of an isolated copy of the consumer at `9ccdddd…`: 14 cases appended, 55 in total. Ten `refuses` cases (backtick and tilde fences in list items, ordered list items, block quotes, nested list and block quote contexts, a tab-indented fence, a fence after a list marker, a top-level fence indented by two spaces) and four `predicts` controls (top-level backtick and tilde fences with literal headings, a longer fence, a fence after a list, CRLF). The 41 earlier cases are unchanged.
- *Differential at this correction.* Renderer at `9ccdddd…`; the 20,000-document container corpus (regenerated with its original generator and seed), the 11,078 documents of L04-D9C-B6-B, both vector sets, and the three English and three Portuguese modules of the producer and of the pinned snapshot; 31,133 documents, 30,156 rendered. The producer at `de0cf46…` claimed 21,804 and was wrong for 564 (the 560 above, the one of L04-D9C-B6-B and three new vectors); the corrected producer claims 9,261, **all exact (zero incorrect)**, and refuses 20,895 (12,543 newly, all `container-fence`, 564 of which it formerly predicted incorrectly). Its block-form refusals and its claimed IDs equal the consumer's structural prediction for every document. This is evidence for the tested corpora, not a proof of equivalence.
- *Consumer synchronization.* The Skill Tree's port of this module (`src/domain/producer-rendered-heading-text.ts`) and its copied vectors must be replaced from the producer commit of this correction, byte for byte, and its "consumer-only" `container-fence` statements and tests updated: the refusal is now shared, so both policies refuse the same documents. Update order: (1) this producer correction; (2) the resumed consumer task L04-D9C-B6-B; (3) onward as before.

## Amendment 4: independent historical baselines (task L04-D9C-B1)

Added 2026-11-30. Amendments 1 to 3 and their notes are kept as written; where Amendment 3, section 13 says that evidence without `history` keeps its meaning, this amendment governs. It resolves blocker B2 of the cross-repository audit L04-D9C-A. It authorizes no baseline, register, transcription, fidelity confirmation, evidence, human result, disposition, publication record, content change, consumer change, snapshot re-pin or deployment. The [curriculum contract](../curriculum-contract.md#historical-baselines) is authoritative for the exact fields and diagnostics.

### 1. Problem

Section 13 made historical traceability **optional and self-declared**: the candidate evidence chose whether to name a register and whether to supersede earlier evidence. The audit showed, against both validators, that gate revision 2 evidence was accepted when it (1) omitted `history` although historical findings existed, (2) removed a finding from both a new register and the evidence, and (3) omitted `supersedes` to abandon earlier evidence. Making `history.register` mandatory would not close these gaps: evidence that writes its own register still decides what that register contains, and evidence cannot be trusted to state its own obligations.

### 2. Decision

The historical obligations of a module translation are recorded in a **historical baseline**, a producer-controlled file separate from any evidence:

1. **Location and discovery.** `curriculum/locales/<locale>/publication/baselines/<id>.json`. The validator derives the path from the publication record's locale and module. Evidence never names or references a baseline, and its schema has no field for one.
2. **Historical applicability**, one explicit state: `unknown`, `no-historical-findings` or `historical-findings`. A missing baseline and `unknown` both block gate revision 2 publication; neither is ever read as "no history". `no-historical-findings` requires no register and no fabricated finding or assessment.
3. **Register binding.** With `historical-findings`, the baseline binds the register by path and raw-byte hash and repeats its entries exactly as `requiredFindings` (ID, aliases, source and verbatim label). The evidence must name that register or an append-only extension of it, and must keep every required finding. A finding removed from a new register and from the evidence is therefore still required by the baseline.
4. **Evidence continuity.** `first-evidence`, or `supersedes` with a hash-bound reference to archived earlier evidence. The evidence must supersede exactly the required evidence, and must not supersede anything when none is required. Evidence cannot reset continuity by presenting itself as the first evidence. The supersession rules of section 13.4 (the bound of eight files, cycle detection, impact downgrade protection, class history) apply unchanged.
5. **Revisions.** A changed baseline names its archived predecessor by hash. The validator follows the chain (at most eight baselines, cycle-checked) and rejects a revision that is dated before its predecessor, withdraws historical findings, returns to `unknown`, drops or changes a required finding, resets continuity, or moves the required evidence to evidence that does not directly supersede the earlier requirement.
6. **Fail closed.** A missing, unsupported, malformed, foreign or inconsistent baseline, an unreadable bound register or required evidence, and every unmet obligation make the translation ineligible. A baseline that no record consumes is still validated on its own.

The design adds no circular hash dependency. A baseline references a register, earlier evidence and an earlier baseline; none of them references a baseline. The record references the evidence, and nothing references the record or the baseline.

### 3. Authority and trust boundary

Technical integrity and maintainer authority are separate, as in Amendment 3, section 1:

- The validator establishes **consistency**: the baseline is well formed, bound to its module, agrees with its register and its required evidence, never weakens its recorded predecessors, and the evidence meets it. It never establishes that the baseline is authoritative.
- The baseline is a **mutable repository file**. A self-declared hash, a valid schema or a `decision.decidedBy` handle is not authorization; `decidedBy` is an identity claim, like `approvedBy`. Authority rests on an explicit maintainer decision and on the review of the commit that creates or changes the baseline, and on repository access control.
- **Creation and modification rules.** A baseline is created or changed only by an explicit maintainer decision, in a commit reviewed as a governance change and separate from the evidence it enables. A change is recorded as a revision that archives the predecessor unchanged below `artifacts/<id>/`. `no-historical-findings` and `requiredFindings` are human determinations; an AI may prepare them, but never decides them.
- **Detection limits.** Deleting the baseline is detected. Rewriting it in place, replacing it with a new `initial` baseline, or rewriting it together with its archived predecessors is **not** detectable by the validator, which reads one working tree and does not consult Git history for baselines. Such a change is visible only in the commit history and its review. The validator cannot verify that `no-historical-findings` is true or that `requiredFindings` is complete.
- **Human fidelity confirmation** is unchanged: a register still needs a person's `confirmed` fidelity confirmation, and a `pending` confirmation still blocks publication. A baseline decision is not a fidelity confirmation, a translation review or a publication approval.

### 4. Consumer responsibilities (task L04-D9C-B2)

The Skill Tree at commit `4c9cba8697d669750998b23b5f00698de5c97854` declares gate revision 2 support but knows no baseline. *(Status update, task L04-D9C-B7-A: the responsibilities below were implemented in Skill Tree ADR 0005, Amendment 8, commit `6460da9`.)* Its snapshot import refuses any entry under `publication/` other than `<id>.json` evidence and `artifacts/`, so a snapshot that contains a baseline cannot be imported until the consumer is updated: that failure is closed, not silent. Before any gate revision 2 record is pinned, the consumer must:

1. import `curriculum/locales/<locale>/publication/baselines/<id>.json` as regular files only, refusing links, subdirectories and other files;
2. discover the baseline from the publication record's locale and module, never from the evidence, and treat a missing baseline and `unknown` as hard errors;
3. reproduce the baseline schema, the module binding, the exact register binding, the required-findings and register-extension rules, the `first-evidence` and `supersedes` obligations, the revision chain rules with its bound of eight and cycle detection, and standalone validation of unconsumed baselines, with the same diagnostics semantics;
4. keep every earlier rule of section 13 and gate revision 1 unchanged;
5. verify these rules with shared synthetic fixtures against this producer revision, and document them in a Skill Tree ADR amendment.

### 5. Compatibility and update order

- Gate revision 1 and evidence version 1 are unchanged and never read a baseline. *(Amendment 5: gate revision 1 `technical-gates` records are no longer eligible, so a baseline's obligations can no longer be avoided through gate revision 1.)*
- Gate revision 2 evidence keeps its shape. Gate revision 2 publication now also requires a baseline. No real gate revision 2 evidence, register or baseline exists, so no stored artifact is invalidated.
- Update order: (1) this producer contract (task L04-D9C-B1); (2) consumer support (task L04-D9C-B2), as in section 4; (3) a TFO baseline, if the maintainer requires one, with its own decision, its own register transcription and human fidelity confirmation; (4) onward as in Amendment 3, section 8.

**The real TFO historical findings have not been transcribed, reviewed or confirmed, and no TFO baseline exists.** The TFO pilot is not authorized for publication.

**Not changed by this amendment:** the Skill Tree, English or translated Markdown, translation metadata, the TFO evidence, findings, inventory and checklist, publication records, snapshot pins and CI workflows.

## Amendment 5: gate revision 2 is mandatory for `technical-gates` publication (task L04-D9C-D2-A)

Added 2026-12-01. Amendments 1 to 4 and their notes are kept as written; where they say that gate revision 2 is opt-in or that gate revision 1 keeps its meaning for `technical-gates`, this amendment governs, and those statements are annotated in place. It resolves finding F-02 of the independent audit L04-D9C-C in the producer. It authorizes no evidence, baseline, register, human result, disposition, publication record, content change, consumer change, snapshot re-pin or deployment. The [curriculum contract](../curriculum-contract.md#eligibility-decision) is authoritative for the exact rule and diagnostic.

### 1. Finding F-02

Amendment 3, section 8 made gate revision 2 **opt-in**: a record selects it with `gateRevision: 2`, and gate revision 1 "remains valid" with its meaning unchanged. Gate revision 1 `technical-gates` evidence has none of the controls added since: no historical baseline, register or supersession (Amendment 3, section 13; Amendment 4), no per-directive safety traceability or dangerous-command coverage (section 11), no independent AI passes with computed independence (section 10.6), no risk-based human-review set (section 4) and no consumer verification reports (section 12). Its human involvement is a single `safetySpotCheck` over any non-empty subset of directives.

The opt-in therefore left an alternative publication path. Reproduced independently in this task with the producer's repository validator (`validateCurriculumRepository`, the path of `npm run validate:curriculum`, development and strict mode) on synthetic repositories with a module in the same governance situation as the TFO pilot: a complete gate revision 1 `technical-gates` record was **publishable**, with no error, (a) without any baseline, (b) next to a baseline recording applicability `unknown`, (c) next to a baseline recording historical findings and earlier evidence to supersede, while its evidence kept none of them, and (d) after the publishable gate revision 2 candidate was rewritten as gate revision 1 (record set to `gateRevision: 1`, evidence replaced), with or without its baseline. The same module at gate revision 2 was refused with `HISTORICAL_BASELINE_MISSING` and `HISTORICAL_APPLICABILITY_UNKNOWN`. Every obligation Amendment 4 made mandatory could be avoided by choosing the older revision.

### 2. Inventory and compatibility obligations

No actual publication record has ever existed. Checked in this task: the producer working tree at `fd06cf895a72b1243bb1ba15bfeda22323f87f40`; the authorized producer snapshot pin `7407f497e914d338f114d3b690bb8d2c5140bfa3`; all 42 commits reachable from every local producer branch (no `localizationVersion` 2 overlay, `publication` field, `publication/` directory, evidence, baseline, register or report was ever committed under `curriculum/locales/`); and the Skill Tree at `774569d164a45e88101d29cd9a6a8d464b31bc9e`, its pinned snapshot and its history (no `publication/` path, every module overlay a `localizationVersion` 1 `draft`). The three `pt-BR` module translations are version 1 drafts without a record; competency and track overlays are version 1 and unaffected. Every gate revision 1 and gate revision 2 record in either repository is a synthetic test fixture. There is therefore **no legacy gate revision 1 `technical-gates` publication to preserve**, and no grandfathering, date cutoff, migration or exception mechanism is introduced.

### 3. Decision

1. **Gate revision 2 is mandatory for `technical-gates` publication eligibility.** A gate revision 1 `technical-gates` record never makes a translation publishable.
2. **Structural readability is kept.** The schema, the record shape and evidence version 1 are unchanged. A gate revision 1 `technical-gates` record is still loaded and is still checked under gate revision 1 (bindings, gates, findings, dates), so its other defects are reported too. Its eligibility is `publication-invalid`, an error in both modes.
3. **Diagnostic.** `UNSUPPORTED_GATE_REVISION`, the existing code for "a revision not defined for the basis" (as for gate revision 2 with `human-review`), with a message stating that the revision is no longer eligible for the basis and that the record stays readable. No new code is added, and the conformance category is the existing `publication-gate-revision`.
4. **No reinterpretation.** A gate revision 1 record is never read as gate revision 2, evidence is never migrated, and nothing is synthesized. Removing the baseline, removing gate revision 2 evidence or changing `gateRevision` from 2 to 1 never restores eligibility, because eligibility no longer depends on what the candidate omits.
5. **Unchanged.** Gate revision 2 keeps every rule of Amendments 3 and 4; unsupported revisions still fail closed without interpretation; a draft without a record stays an unpublished draft; the version 1 `reviewed` path and the `human-review` basis at gate revision 1 keep their behavior. No gate revision is added: gate revision 1 `technical-gates` is withdrawn from eligibility, not edited.

The rule is the table `PUBLICATION_ELIGIBLE_GATE_REVISIONS` in `scripts/validate-localization.ts` (`technical-gates`: 2; `human-review`: 1), separate from `SUPPORTED_GATE_REVISIONS`, which still defines what is readable.

### 4. Publication bases and gate revisions

| Combination | Structurally valid | Eligible after this amendment | Required evidence | Historical baseline | Human involvement |
| --- | --- | --- | --- | --- | --- |
| Version 1 module, `reviewed`, current (no record) | Yes | Yes (`reviewed-current`), unchanged | None | Not read | A genuine full human translation review (`reviewedBy`, `reviewedAt`) |
| Version 2, `human-review`, gate revision 1 | Yes | Yes (`published-human-review`), unchanged | Evidence version 1: `structuralValidation`, `humanTranslationReview` bound to the provenance reviewer and date | Not read | The same genuine full translation review, plus the publication decision |
| Version 2, `technical-gates`, gate revision 1 | Yes | **No** (was yes) | Evidence version 1, six gates | Not read | One spot-check and the publication decision |
| Version 2, `technical-gates`, gate revision 2 | Yes | Yes, with every rule of Amendments 3 and 4 | Evidence version 2, reports, artifacts | Required | Risk-based human-review set, human dispositions, the publication decision |
| Version 2, `human-review`, gate revision 2 | Yes | No, unchanged (`UNSUPPORTED_GATE_REVISION`) | — | — | — |
| Any other revision | Record shape valid | No, unchanged; never interpreted | — | — | — |
| Version 2 without a record | Yes | No (`draft` or `no-publication-record`), unchanged | — | — | — |

**Alternative basis analysis.** Neither remaining path can be selected by an AI-assisted candidate merely to avoid gate revision 2. A `draft` translation cannot use `human-review` (`PUBLICATION_BASIS_MISMATCH`), so switching the basis alone fails; the shared scenario `gr1-basis-switched-to-human-review` covers it. Using either human path requires recording `status: reviewed` with `reviewedBy` and `reviewedAt`, which by Amendment 2 and the curriculum contract mean a **genuine human translation review**, a stronger assurance than gate revision 2's targeted safety review. Recording them falsely is the same trust boundary as a false `approvedBy`: it is not detectable by any validator and rests on the maintainer's review of the commit and on repository access control. Closing it would require changing the human-review policy itself, for example making historical baselines apply to reviewed translations, and it would not be closed by changing gate revision 1 `human-review` alone, because the version 1 `reviewed` path needs no record at all. That is outside this amendment and is recorded as an open policy question, not changed silently. *(Decided as an operational policy, not an automated rule, in [Amendment 6, section 1](#1-decision-operational-publication-authorization-policy); the validator behavior described here is unchanged.)*

### 5. Historical baselines

A baseline is still read only by gate revision 2 records, and an unconsumed baseline is still validated on its own (Amendment 4, section 2.6). A gate revision 1 `technical-gates` record does not consume one: it is ineligible whether the baseline is absent, `unknown`, `no-historical-findings` or `historical-findings`, so no baseline state can make it eligible and no gate revision 1 evidence can satisfy or bypass a baseline.

### 6. Shared conformance scenarios

The canonical fixture keeps `conformanceVersion` 1, because no field, operation, target, category or context changed its format or meaning (see the [contract](../curriculum-contract.md#publication-contract-conformance) for the versioning rule). One existing expectation changed intentionally: `gr1-valid` from publishable to `not-publishable` with `publication-gate-revision`. Six scenarios were added: `gr1-technical-gates-applicability-unknown`, `gr1-technical-gates-historical-findings`, `gr2-history-downgraded-to-gr1` and `gr2-downgraded-to-gr1-baseline-removed` (not publishable, `publication-gate-revision`), `gr1-basis-switched-to-human-review` (not publishable, `publication-basis-mismatch`) and the positive control `gr1-human-review-valid`. The gate revision 2 positive controls `gr2-valid-strong-independence`, `ai-limited-independence-with-human-review`, `ai-fail-false-positive-resolved`, `correction-with-human-review`, `inline-code-difference-mapped`, `dangerous-signal-not-relevant-by-human`, `history-valid` and `baseline-replaced-in-place` are unchanged.

### 7. Consumer synchronization (task L04-D9C-D2-B)

**The Skill Tree does not enforce this policy yet.** At `774569d164a45e88101d29cd9a6a8d464b31bc9e` it still verifies a gate revision 1 `technical-gates` publication. A preview of the new fixture in an isolated copy of the consumer (not committed) found exactly these differences: the five Amendment 5 refusals (`gr1-valid` and the four added refusals) are accepted in both consumer contexts; its runner expects every publishable scenario to be a `technical-gates` publication that stays `draft`, so the positive `gr1-human-review-valid` (which its validator does verify, as `human-review`) is reported as a runner disagreement; and its byte, hash and count pins of the fixture fail. Every other scenario agreed in both contexts, including `gr1-basis-switched-to-human-review`. Before any `technical-gates` record is pinned, the consumer must refuse gate revision 1 `technical-gates` with its gate revision problem while keeping it readable, keep `human-review` at gate revision 1, copy the fixture from the producer commit of this amendment, and document the change in a Skill Tree ADR amendment. Update order: (1) this producer change; (2) task L04-D9C-D2-B; (3) onward as in Amendment 3, section 8, and Amendment 4, section 5. Until step (2), a consumer built from the current Skill Tree would accept a gate revision 1 `technical-gates` record that the producer refuses; no such record exists, and none may be committed for pinning.

**The TFO pilot is not authorized for publication.** No record, evidence, baseline, register, report or human result was created by this amendment.

*Status update (2026-12-02, task L04-D9C-F): section 7 describes the state before consumer synchronization. The Skill Tree synchronized this amendment locally in commit `6504e9c6ab19daf8a6f7d8b1480dac1ce4585a88` (Skill Tree ADR 0005, Amendment 15); see [Amendment 6, section 3](#3-current-status-of-amendment-5).*

## Amendment 6: historical obligations across publication mechanisms and engineering foundation closure (task L04-D9C-F)

Added 2026-12-02. Documentation only. Amendments 1 to 5 and their notes are kept as written. This amendment records a maintainer decision on the open policy question of [Amendment 5, section 4](#4-publication-bases-and-gate-revisions) and closes the publication engineering foundation. It changes no validator, schema, gate revision, evidence version, localization version, fixture, heading vector, content, translation metadata, snapshot pin or workflow, and it grants no exception, human review, finding resolution or publication approval.

### 1. Decision: operational publication authorization policy

The maintainer selected a **documented operational policy**, not a new automated eligibility rule. Every publication mechanism the contract supports structurally (version 1 `reviewed`; version 2 `human-review` at gate revision 1; version 2 `technical-gates` at gate revision 2) and the current validator behavior are preserved. The policy governs when the maintainer may authorize a publication:

1. Genuine human review remains a legitimate publication mechanism.
2. Historical obligations are independent of the publication mechanism selected.
3. Changing the localization version, publication basis, gate revision or review status does not resolve historical findings.
4. A module with known historical findings, or with an applicable historical-findings baseline, uses gate revision 2 `technical-gates` as its default authorized publication mechanism.
5. Historical applicability recorded as `unknown` must be investigated and resolved before the maintainer authorizes publication.
6. Publishing a module with known historical obligations through `human-review` or the version 1 `reviewed` path requires a separate, explicit maintainer decision.
7. Such a decision must identify the module and locale, bind the reviewed English source and translation revisions, preserve the historical finding identifiers, and document the disposition of every applicable historical finding.
8. An unresolved blocking safety finding prevents publication authorization, whatever mechanism is selected.
9. Removing or omitting a baseline does not remove known historical obligations.
10. The intended first publication mechanism for `terminal-file-operations` in `pt-BR` is gate revision 2 `technical-gates`.
11. This decision grants no exception, human review, finding resolution or publication approval.
12. **Not automatically enforced.** The validators do not enforce the additional restrictions of points 4 to 9 on `human-review` and version 1 `reviewed`: those paths still read no historical baseline (Amendment 5, section 4). Enforcement depends on maintainer review and authorization. Passing validation therefore never shows that the policy was followed.

No exception schema, artifact format, gate revision or validation mechanism is introduced. Automated publication eligibility (what the validators accept), historical obligations (what is known about a module, whether or not a baseline records it), maintainer authorization (an explicit decision outside any validator, [Approval authority](../curriculum-contract.md#approval-authority)) and actual deployment (a separately authorized consumer action) remain four distinct things.

### 2. Engineering foundation closure

The independent closure verification L04-D9C-E, at producer `ad240b1ebd7bf3975edaf8f34cdc62188d8b4e5c` and Skill Tree `6504e9c6ab19daf8a6f7d8b1480dac1ce4585a88`, reported:

- Producer: 783 tests passed in one complete execution. Consumer: 1,269 tests passed in one complete execution. Total: 2,052 automated tests across both repositories.
- 90 canonical publication scenarios; 270 canonical evaluations across the three reported contexts (`producer-repository`, `consumer-import`, `consumer-snapshot`); zero unexpected conformance divergences.
- 55 shared heading vectors.
- Four targeted mutation experiments, all detected.
- Consumer production build byte-identical.
- Zero real translated publications eligible; no real TFO publication.
- No remaining demonstrated engineering blockers.

**Independence limitation.** The session that performed L04-D9C-E also implemented the consumer synchronization D9C-D2-B. To compensate, the verification used independently written executors and an evaluator instead of relying only on the implementation's comparison logic and tests. This is not complete organizational or model independence.

**The publication engineering foundation is closed.** Closure means that no engineering blocker was demonstrated. It does not establish operational readiness, and it is not publication, re-pin or deployment authorization.

### 3. Current status of Amendment 5

| State | Status |
| --- | --- |
| Implemented locally | Producer: `ad240b1ebd7bf3975edaf8f34cdc62188d8b4e5c` on branch `l10n/foundations-ptbr-integration`. Consumer: `6504e9c6ab19daf8a6f7d8b1480dac1ce4585a88` (Skill Tree ADR 0005, Amendment 15) on its local `main` |
| Targeted closure verification | Completed (L04-D9C-E, section 2) |
| Synthetic verification | Completed: synthetic fixtures, Git histories and mocked API answers only |
| Remote integration | Pending: the producer commits are not on the public `main`, and the consumer commits are not confirmed on the remote `main` |
| Operational verification | Pending: nothing observed in the real GitHub workflow, deployments or repository settings |
| Real publication authorization | Not granted |

The statements in the [current implementation status](#current-implementation-status-task-l04-d9c-b7-a) table and note and in Amendment 5, section 7 that consumer synchronization is pending describe the state before `6504e9c`; this section supersedes them.

### 4. Remaining operational requirements

Recorded, not resolved: correct GitHub authentication and SSH identity; confirmation that the consumer repository is private; producer integration into the public `main`; consumer integration into the remote `main`; `main` branch governance; `github-pages` environment governance; deployment metadata authority; mitigation of re-runs of old workflow runs; actual GitHub deployment API behavior; deployment status retention and bootstrap conditions; an observed successful run of the current deployment workflow; and, for TFO, real historical evidence, human review and an explicit maintainer approval.

Deployment-specific limits are owned by the consumer (Skill Tree ADR 0005, Amendments 14 and 16), including F-01: a re-run of a workflow run created before the deployment-anchor correction executes the old workflow without the anchor, and is closed only operationally. A deployment whose statuses are no longer visible counts as unsuccessful, so a history in which no success is visible can permit bootstrap consideration. Bootstrap is never routine recovery from missing deployment history; any unexpected bootstrap condition after a successful deployment requires investigation and a separate maintainer decision.

**TFO remains a `localizationVersion` 1 `draft`** with no publication record, evidence, baseline, register, report or human result, and is not authorized for publication.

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
