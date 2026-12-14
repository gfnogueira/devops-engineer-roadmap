# ADR 0002: Foundations Beta learning architecture

Status: **Accepted for planning.** The maintainer approved the curriculum direction recorded under [Decision](#decision) as the basis for the Foundations Beta. The planned competencies are **not** part of the active curriculum: they have no competency records, no track membership, and no modules, and no consumer can see them. Each one becomes available only through a separately authorized implementation that follows the [curriculum authoring guide](../curriculum-authoring-guide.md#add-or-change-curriculum-membership).

Numbering is local to this repository, as in [ADR 0001](0001-curriculum-localization-overlays.md).

*Implementation note (added 2026-12-08, task M4-D.2).* `shell-script-automation` has been implemented as the fourth Foundations competency, as authorized separately: [module](../modules/shell-script-automation.md), competency record with `assessmentRevision` 1 and the single required prerequisite `terminal-file-operations`, fourth position in the Foundations track, and curriculum version `0.2.0` as a compatible addition. Its Linux L1 execution took place in task M4-D.3; see the [closure report](../validation/shell-script-automation-linux-l1-closure.md), which also records the independent review (M4-D.4) and the prose-only consolidation with one targeted supplementary validation (M4-D.5, 2026-12-09). The implementation resolved this record's [open editor decision](#open-decisions) and the specification's other open decisions; they are recorded in the [specification](../specifications/shell-script-automation.md#accepted-implementation-decisions). The rest of this record, including the tables below and the stabilization section, is kept as written for the planning stage. The other planned competencies remain planned, and no translation or consumer change is part of this implementation.

*Implementation note (added 2026-12-10, task M4-E.2).* `process-and-log-inspection` has been implemented locally as a candidate fifth Foundations competency, as authorized separately: [module](../modules/process-and-log-inspection.md), competency record with title "Local Processes and Logs", `assessmentRevision` 1 and the single required prerequisite `terminal-file-operations`, fifth position in the Foundations track, and curriculum version `0.3.0` as a compatible addition. `shell-script-automation` remains recommended order only. Its Linux L1 validation took place in tasks M4-E.3A to M4-E.3D (2026-12-10 to 2026-12-12), followed by an independent review (M4-E.4) and a prose-only consolidation (M4-E.5, 2026-12-13); see the [closure report](../validation/process-and-log-inspection-linux-l1-closure.md). No learner pilot has taken place. As for `shell-script-automation`, the rest of this record, including the tables below, is kept as written for the planning stage. The maintainer decisions for this competency, including the process-listing options left open under [Open decisions](#open-decisions), are recorded in the [specification](../specifications/process-and-log-inspection.md#maintainer-decisions). `network-connectivity-basics` remains planned, with `process-and-log-inspection` as its required competency. No translation or consumer change is part of this implementation.

*Implementation note (added 2026-12-14, task M4-F.2).* `network-connectivity-basics` has been implemented as the sixth Foundations competency, as authorized separately: [module](../modules/network-connectivity-basics.md), competency record with title "Network Connectivity Diagnosis", `assessmentRevision` 1 and the single required prerequisite `process-and-log-inspection`, sixth position in the Foundations track, and curriculum version `0.4.0` as a compatible addition. No other required edge was added. Its Linux validation took place in a separately authorized derived environment with Python 3 and curl (L1-NET): runtime validation in task M4-F.3 and targeted remediation with regression in task M4-F.3A, followed by an independent review (M4-F.4) and an editorial consolidation (M4-F.5), all on 2026-12-14; see the [closure report](../validation/network-connectivity-basics-linux-l1-net-closure.md). No learner pilot has taken place. The maintainer decisions for this competency, including the tool versions left open under [Open decisions](#open-decisions), are recorded in the [specification](../specifications/network-connectivity-basics.md#maintainer-decisions). As for the earlier notes, the rest of this record, including the tables below, is kept as written for the planning stage. No translation or consumer change is part of this implementation.

## Context

The active Foundations track contains three competencies, each with a complete module:

| Stable ID | Required competencies | Teaches |
| --- | --- | --- |
| `terminal-file-operations` | None | Locating, preserving, protecting, and removing files in a bounded workspace |
| `local-access-and-secrets` | `terminal-file-operations` | Ownership, permission modes, least privilege, and minimal disclosure |
| `git-change-management` | `terminal-file-operations` | Recording, inspecting, and recovering changes in a local repository; keeping secrets out of new commits |

A curriculum audit found the following:

- **Strengths.** The modules teach transferable reasoning, not command recall. Their challenges change the situation and require a justified decision. Prerequisites are minimal, and the two dependent modules are independent of each other.
- **Gap in what the modules teach.** Together they teach safe habits on a local workstation, but they do not cover running programs, logs, scripts, or network connectivity. A learner who finishes them cannot yet diagnose why a local service does not respond.
- **Unexplained helper code.** All three modules rely on shell constructs that no module teaches as a capability: conditionals, exit-status logic, variables, command substitution, and child shells. They appear as "safety helpers" that learners are told they need not memorize.
- **Size.** The Git module is about twice the length of the other two, and much of its extra length is environment isolation and cleanup scaffolding rather than assessed content.

These findings concern coverage and cognitive load, not the existing identifiers, prerequisites, or assessment contracts, which remain valid.

## Decision

### Audience

Foundations is written for learners with basic computer literacy who are beginners in infrastructure and command-line work. Developers and IT professionals who are moving into DevOps, Cloud Engineering, or Site Reliability Engineering (SRE) may use it to check skills they already have. Completion criteria and self-assessment support that use without a separate route.

Completing Foundations is educational evidence of bounded operational skills. It is not a certification and does not make anyone a professional DevOps Engineer.

### Strategy

Foundations follows a **balanced** strategy. It covers enough operational ground to prepare learners for later Cloud, SRE, and delivery topics, without moving Junior-level topics such as containers, cloud platforms, or system service management into Foundations. Every competency follows **Learn → Practice → Build → Validate** and is assessed by practical evidence, not by recall of commands. The Beta must provide operational foundations, not only workstation hygiene.

### Competency architecture

The initial architecture target is seven competencies. It is a target for this stage, not a permanent upper limit for Foundations.

| Stable ID | Working title | Status | Beta target | Required competencies |
| --- | --- | --- | --- | --- |
| `terminal-file-operations` | Safe Terminal File Operations | Available | Yes (1) | None |
| `local-access-and-secrets` | Local Access and Synthetic Secrets | Available | Yes (2) | `terminal-file-operations` |
| `git-change-management` | Local Git Change Management | Available | Yes (3) | `terminal-file-operations` |
| `shell-script-automation` | Safe Shell Script Automation | Planned | Yes (4) | `terminal-file-operations` |
| `process-and-log-inspection` | Local Processes and Logs | Planned | Yes (5) | `terminal-file-operations` |
| `network-connectivity-basics` | Network Connectivity Diagnosis | Planned | Yes (6) | `process-and-log-inspection` |
| `git-collaboration-basics` | Git Branches and Shared History | Planned | After the initial Beta | `git-change-management` |

Networking is part of the Beta target, not an optional extension. Titles of planned competencies are working titles. Their IDs are reserved for the purposes described below and become binding when first published; the existing three IDs and their contracts are unchanged.

Purpose of each planned competency:

- **`shell-script-automation`** — write, run, and verify a small POSIX shell script that validates its input, reports failure through its exit status, and can be run again without unintended damage. It turns the constructs the existing modules use as helpers into an understood capability. The [design specification](../specifications/shell-script-automation.md) describes it in detail.
- **`process-and-log-inspection`** — identify a running program by its process ID, distinguish foreground from background work and standard output from standard error, stop only a recorded learner-owned process, and find the cause of a failure in a synthetic log.
- **`network-connectivity-basics`** — diagnose a connection problem layer by layer: name resolution, address, port, and HTTP response, using a learner-owned service on the loopback interface.
- **`git-collaboration-basics`** — create and merge branches, resolve a simple conflict, and exchange commits with a local bare repository used as a remote, with no account or network access.

### Dependencies

Each mandatory dependency names a concrete educational requirement:

| Dependency | Why it is required |
| --- | --- |
| `terminal-file-operations` → `local-access-and-secrets` | Existing. Paths, quoting, and safe file removal are used throughout. |
| `terminal-file-operations` → `git-change-management` | Existing. Same reason. |
| `terminal-file-operations` → `shell-script-automation` | Scripts automate the file operations, quoting, redirection, and status checks taught there. |
| `terminal-file-operations` → `process-and-log-inspection` | The laboratory creates, reads, and removes files in a bounded workspace. |
| `process-and-log-inspection` → `network-connectivity-basics` | The laboratory starts a local service, verifies that it runs, and must stop it safely; that is the process capability. |
| `git-change-management` → `git-collaboration-basics` | Branches and remotes build on staging, commits, and history inspection. |

Recommended order, which is **not** a requirement:

- `local-access-and-secrets` before `git-change-management`, because it gives fuller background on disclosure. The Git module already introduces the minimum it needs.
- `shell-script-automation` before `process-and-log-inspection`, because the process laboratory will supply a small synthetic program written as a shell script. Reading it is helpful but not assessed.

No other mandatory dependency is introduced. In particular, networking does not require Git, access control, or scripting, and the Git modules do not require access control. A new mandatory dependency needs a stated educational requirement of the same kind as those above.

```mermaid
graph TD
  TFO["terminal-file-operations<br/>(available)"] --> LAS["local-access-and-secrets<br/>(available)"]
  TFO --> GCM["git-change-management<br/>(available)"]
  TFO --> SSA["shell-script-automation<br/>(planned, Beta)"]
  TFO --> PLI["process-and-log-inspection<br/>(planned, Beta)"]
  PLI --> NCB["network-connectivity-basics<br/>(planned, Beta)"]
  GCM --> GCB["git-collaboration-basics<br/>(planned, after Beta)"]
  LAS -. recommended order .-> GCM
  SSA -. recommended order .-> PLI
```

Text alternative: `terminal-file-operations` is the only root. Four competencies require it directly: `local-access-and-secrets`, `git-change-management`, `shell-script-automation`, and `process-and-log-inspection`. `network-connectivity-basics` requires `process-and-log-inspection`. `git-collaboration-basics` requires `git-change-management`. Dotted arrows show recommended order only. The graph has no cycles. After the root, learners can follow four independent branches in any order.

### Active curriculum boundary

The manifest, competency records, track, learning-path page, and production acceptance tests continue to describe only available content. A planned competency is added to them only when its module exists and its addition is authorized. That later change updates the suggested track order, the learning path, and neighboring Next Steps sections together. This record does not change `curriculumVersion`.

### Platform and laboratory strategy

- **Linux** is the primary reference environment and the environment for technical verification.
- Modules prefer portable POSIX shell practices where appropriate.
- **macOS** compatibility is desirable, but it is not described as verified until a module has actually been validated there.
- **Windows with WSL2** is a candidate for future support. Native Windows laboratories are outside the initial scope.

Future networking laboratories follow these design constraints. They are subject to technical validation when that module is implemented:

- A local HTTP service from the Python 3 standard library is preferred, and `curl` is preferred for HTTP diagnostics.
- Laboratory services bind to the loopback interface only.
- Completion never requires external network connectivity, cloud accounts, paid services, Docker, privileged ports, or root access.
- Host networking configuration is never modified.
- External name-resolution examples, if added later, are optional and clearly separated from the deterministic evidence required for completion.

The [authoring guide](../curriculum-authoring-guide.md#labs-with-processes-local-services-and-networking) records the corresponding authoring rules.

## Stabilization before new modules

Before any new module is implemented, a separate stabilization step reconciles the published modules with what has been verified. This record documents the finding that motivates it and the bounded plan. It does not perform the plan.

### Finding: Git cleanup checkpoint differs from the consumed revision

The Skill Tree currently consumes Producer revision `7407f497e914d338f114d3b690bb8d2c5140bfa3`. Between that revision and `fe8351255095601e0fbd9a10c94aa96a067ce71e`, one commit changed the three English modules: `7e9f2e3`. Its changes to [Local Git Change Management](../modules/git-change-management.md) are:

1. **A new checkpoint condition before the recursive removal** in [Cleanup after assessment](../modules/git-change-management.md#cleanup-after-assessment). The condition states that nothing may be mounted inside the lab. Recursive removal descends into any filesystem mounted inside the directory it removes, so it could delete content that is not lab data. If a mount is present, suspected, or cannot be ruled out, the learner stops and does not run the removal.
2. **The same limit added to the answer guidance for Q10.**
3. **A corrected verification status.** The earlier text said the challenge had been executed. The corrected text says that an earlier revision was executed with a reference solution, and that explanatory sentences added later to challenge items 1, 4, and 5 have not been executed.

Assessment:

- **Safety.** The consumed revision lacks a documented stop condition before its only recursive, forced removal. The verification helper does not detect mounts, so the protection is a checkpoint that a human reads. The likelihood is low, because the lab never creates a mount, but the impact would be deletion of non-lab data. This is a confirmed omission in the consumed text, already corrected in the Producer.
- **Assessment contract.** Learning objectives, the questions, mandatory evidence, and completion criteria are unchanged. Only a checkpoint bullet and answer guidance changed, so keeping `assessmentRevision` at `1` is consistent with the authoring guide.
- **Verification.** The added condition is prose with no new command. It is consistent with the documented behavior of recursive removal but was not executed. The cleanup procedure was last executed before this change, as described in the [validation note](../validation/git-change-management-validation-status.md).

The same commit also corrected the verification statements of [Safe Terminal File Operations](../modules/terminal-file-operations.md) and [Local Access and Synthetic Secrets](../modules/local-access-and-secrets.md). The consumed revision says their module text is unchanged since the Linux run. The current text says that the evidence applies to an earlier revision and that later editorial changes have not been re-executed. The consumed revision therefore **overstates** verification for both modules. This is a confirmed accuracy defect in the consumed text, corrected in the Producer; no command or criterion changed.

Remaining known limitations, which are not defects introduced by this difference:

- The Git cleanup verification lists a symbolic link inside the lab but does not refuse it; the following human checkpoint does.
- Most of the current Git guided laboratory has not been re-run.
- The current revisions of all three modules have not been re-executed as a whole.
- macOS has not been validated.

### Bounded stabilization plan

1. **Git cleanup re-check, Linux only, in the documented disposable environment.** Execute the current verification action and removal action, including the refusals already documented and one confirmed removal. Record the result in the existing validation note. Mount handling is a human checkpoint: the check confirms that the text and flow are followed, not that the helper detects mounts.
2. **Current Git guided laboratory re-run.** Run the current text of the guided laboratory once on the same Linux environment and record what passes, what fails, and what remains unverified.
3. **Status reconciliation.** Update the verification statements and validation notes only to describe what steps 1 and 2 actually observed.
4. **Consumer re-pin.** This is a separate, separately authorized consumer change after steps 1 to 3. Re-pinning would also change which translation drafts are present in the snapshot. That remains governed by [ADR 0001](0001-curriculum-localization-overlays.md) and does not change publication eligibility.

Out of scope for stabilization: macOS validation, re-execution of the other two modules (recommended but separate), editorial reduction of the Git module, and any change to objectives, completion criteria, or assessment revisions.

## Consequences

- **Compatibility.** Adding a planned competency later is additive. Existing IDs, prerequisites, assessment revisions, and saved learner progress are unaffected. The Skill Tree shows a new competency only after a separately authorized re-pin.
- **Verification effort.** It grows with each module. Networking and process laboratories are less deterministic than file laboratories, and the guide's added rules address this before those modules are written.
- **Localization.** Each new module is written in English first. Any translation remains a draft governed by [ADR 0001](0001-curriculum-localization-overlays.md); this record changes no localization or publication rule.

## Not authorized by this record

This record does not authorize:

- writing modules or adding competency records, track entries, or learning-path rows;
- changing schemas, validators, existing modules, assessment revisions, `curriculumVersion`, or translations;
- re-pinning, modifying, or deploying the Skill Tree;
- executing laboratories.

## Open decisions

- **Editor policy for `shell-script-automation`:** whether learners may use any plain-text editor, with verification steps, or are taught one terminal editor. See the [specification](../specifications/shell-script-automation.md#open-design-decisions).
- **Process and networking tool choices:** for example, the process-listing options and the `curl` and Python 3 versions required. These are confirmed during each module's implementation and validation.
- **Order of stabilization work:** whether re-executing the other two modules joins the stabilization step or follows it.
- **WSL2 support:** when it is evaluated, and what validation it would require.
