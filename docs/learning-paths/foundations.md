# Foundations Learning Path

This page is the starting point for the Foundations level of the DevOps Engineer Roadmap. It connects the six modules that currently exist, shows what each one requires, and suggests an order for working through them. The lessons themselves live in the linked modules; nothing here replaces them.

**Track:** `foundations` · **Level:** Foundations · **Modules:** 6

**Verification status:** the modules have received documentation, safety, and automated reference review. Technical validation on real systems covers Linux, in one documented disposable reference environment: for each of the six modules, the guided lab was run in its documented order, the challenge was solved with a reference solution rather than by a learner, and selected safety checks were run, with documented limitations. Commands were sent by a script; no learner has been observed working through a module, and learner understanding has not been assessed. On macOS, Safe Terminal File Operations ([report](../validation/terminal-file-operations-macos-validation.md)), Local Access and Synthetic Secrets ([report](../validation/local-access-and-secrets-macos-validation.md)), Local Git Change Management ([report](../validation/git-change-management-macos-validation.md)), Safe Shell Script Automation ([report](../validation/shell-script-automation-macos-validation.md)), Local Processes and Logs ([report](../validation/process-and-log-inspection-macos-validation.md)), and Network Connectivity Diagnosis ([report](../validation/network-connectivity-basics-macos-validation.md)) have been run, by a script on one Mac, without a container and with fewer checks than on Linux. Native Windows and WSL are not supported in this beta. Remaining gaps include behavior as an administrator (root) in Local Access and Synthetic Secrets, a filesystem mounted inside the Git lab, real text editors in Safe Shell Script Automation, and, in Local Processes and Logs, a real terminal closure, a command that `ps` shortens on a narrow terminal, and, on Linux, Bash as the lab shell. Network Connectivity Diagnosis was run with Python 3.12 and curl 8.5.0 on Linux, and with Python 3.9 and curl 8.7.1 on the Mac; other versions and a real terminal closure were not tested. Details: [Safe Terminal File Operations](../validation/terminal-file-operations-linux-l1-closure.md), [Local Access and Synthetic Secrets](../validation/local-access-and-secrets-linux-l1-closure.md), [Local Git Change Management](../validation/git-change-management-validation-status.md), [Safe Shell Script Automation](../validation/shell-script-automation-linux-l1-closure.md), [Local Processes and Logs](../validation/process-and-log-inspection-linux-l1-closure.md), [Network Connectivity Diagnosis](../validation/network-connectivity-basics-linux-l1-net-closure.md). Do not treat the curriculum as fully validated. Each module states its verification status in its Overview; read it before you rely on an expected output.

## Who this path is for

Start here if you are new to working in a terminal, or if you want to check that your basic habits are safe before moving on. You need a Linux or macOS computer, an ordinary user account, and a personal directory you are allowed to write to. No cloud account, paid service, administrator access, or real credential is required. Every module needs a POSIX shell and standard utilities. The Git module also needs Git 2.32.0 or later, the shell script module a plain-text editor, and the network module Python 3 and curl. No module installs or upgrades anything: a lab that finds a required tool missing tells you to stop, and installing it is your own decision, made outside the lab. Each module lists its own tools and environment assumptions under Prerequisites, and the [course guide](../course-guide.md#tools-each-module-uses) summarizes them.

Foundations describes the scope of the learning, not a job title. Finishing these modules is evidence you assess yourself against written criteria; it is not a certification.

## Modules in suggested order

| Order | Module | Competency ID | Requires | Go to |
| --- | --- | --- | --- | --- |
| 1 | [Safe Terminal File Operations](../modules/terminal-file-operations.md) | `terminal-file-operations` | Nothing; start here | [Objectives](../modules/terminal-file-operations.md#learning-objectives) · [Completion criteria](../modules/terminal-file-operations.md#completion-criteria) |
| 2 | [Local Access and Synthetic Secrets](../modules/local-access-and-secrets.md) | `local-access-and-secrets` | `terminal-file-operations` | [Objectives](../modules/local-access-and-secrets.md#learning-objectives) · [Completion criteria](../modules/local-access-and-secrets.md#completion-criteria) |
| 3 | [Local Git Change Management](../modules/git-change-management.md) | `git-change-management` | `terminal-file-operations` | [Objectives](../modules/git-change-management.md#learning-objectives) · [Completion criteria](../modules/git-change-management.md#completion-criteria) |
| 4 | [Safe Shell Script Automation](../modules/shell-script-automation.md) | `shell-script-automation` | `terminal-file-operations` | [Objectives](../modules/shell-script-automation.md#learning-objectives) · [Completion criteria](../modules/shell-script-automation.md#completion-criteria) |
| 5 | [Local Processes and Logs](../modules/process-and-log-inspection.md) | `process-and-log-inspection` | `terminal-file-operations` | [Objectives](../modules/process-and-log-inspection.md#learning-objectives) · [Completion criteria](../modules/process-and-log-inspection.md#completion-criteria) |
| 6 | [Network Connectivity Diagnosis](../modules/network-connectivity-basics.md) | `network-connectivity-basics` | `process-and-log-inspection` | [Objectives](../modules/network-connectivity-basics.md#learning-objectives) · [Completion criteria](../modules/network-connectivity-basics.md#completion-criteria) |

In brief:

1. **Safe Terminal File Operations** — work inside a bounded local workspace: find your location, preserve and organize files, diagnose a path mistake, and verify cleanup.
2. **Local Access and Synthetic Secrets** — read ownership and permissions, apply least privilege, recover access, and decide what belongs in a report you share.
3. **Local Git Change Management** — record, inspect, and recover changes in a disposable local repository, and keep a synthetic secret out of new commits.
4. **Safe Shell Script Automation** — write and test a small POSIX shell script that validates its input, reports failure through its exit status, refuses to overwrite existing work, and can be run again safely.
5. **Local Processes and Logs** — identify a program you started, tell current log evidence from historical records, decide whether stopping it is justified, and verify the result without acting on processes you cannot identify.
6. **Network Connectivity Diagnosis** — start a small service on your own computer's loopback interface, tell name, address, process, connection, and HTTP evidence apart, and choose a justified fix without changing network settings or probing ports.

## Required prerequisites and suggested order

Two relationships are required. Complete **Safe Terminal File Operations** before any other module: each of them relies on its skills for locating, quoting, creating, and removing files safely. Complete **Local Processes and Logs** before **Network Connectivity Diagnosis**: the network module starts a small service, confirms that it is the process you started, and ends it with the confirmed procedure taught in the process module.

The second to fifth modules do not depend on each other: once you have completed Safe Terminal File Operations, you can take them in any order. The order above is a recommendation, not a requirement: studying access and disclosure first gives useful background for the Git module's discussion of secrets, but that module introduces the minimum it needs. Safe Shell Script Automation before Local Processes and Logs helps you read the small programs that the process module supplies, but the process module explains everything it assesses. If you need Git, scripting, or processes sooner, take that module directly after the first. Network Connectivity Diagnosis needs no other module besides those two; Git, access, and scripting are not required for it.

Stated as a list, where each line reads "requires":

- `terminal-file-operations` requires nothing.
- `local-access-and-secrets` requires `terminal-file-operations`.
- `git-change-management` requires `terminal-file-operations`.
- `shell-script-automation` requires `terminal-file-operations`.
- `process-and-log-inspection` requires `terminal-file-operations`.
- `network-connectivity-basics` requires `process-and-log-inspection`.

## How to work through a module

Every module follows the same sequence, **Learn → Practice → Build → Validate**, under the same eleven headings:

1. Read the Overview, Prerequisites, and Learning Objectives to confirm you are ready.
2. Study Core Concepts before running commands.
3. Complete the guided laboratory in Hands-on Labs, in a disposable directory, checking each checkpoint.
4. Solve the independent task in Practical Challenges without a command recipe.
5. Answer the Knowledge Assessment questions before opening the answer guidance.
6. Compare your evidence with every row of Completion Criteria. Missing evidence for a mandatory outcome means *not yet passed*; retry that part.
7. Perform the module's cleanup, then use Next Steps to choose what follows.

Use only the synthetic data the modules provide. Keep your notes outside the laboratory directories, because cleanup removes them.

## After Foundations

No further learning paths or modules are available yet. Each module's Next Steps section names related topics that are planned, without links until they exist.

## For contributors

- The [curriculum authoring guide](../curriculum-authoring-guide.md) explains how modules are written, reviewed, and validated.
- The [curriculum contract](../curriculum-contract.md) defines the metadata and the checks behind this page.
- Track membership and suggested order are recorded in [the Foundations track record](../../curriculum/tracks/foundations.json), and the curriculum version in [the manifest](../../curriculum/manifest.json). Keep this page consistent with them.
