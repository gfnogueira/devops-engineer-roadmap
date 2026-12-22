# DevOps Engineer Roadmap

A free, step-by-step curriculum for learning the practical skills behind DevOps work. Each module teaches a skill, lets you practice it safely on your own computer, asks you to apply it to a new problem, and shows you how to check your own evidence.

> **Public beta.** Welcome! This project is in public beta, so it is still growing and may contain mistakes.
>
> - **Available now:** the **Foundations** learning path, with **six instructional modules**. The rest of the curriculum is incomplete and will evolve.
> - **Where it has been checked:** Linux is the main environment for technical validation. In one documented Linux reference environment, the guided lab and the challenge (solved with a reference solution) of each of the six modules have been run, with documented limitations; not every possible path has been tested, and no learner has been observed working through a module. On macOS, all six modules have been run, by a script on one Mac, with fewer checks than on Linux. Native Windows and WSL are not validated or supported in this beta.
> - **How to work safely:** follow each checkpoint, and stop when a step says **STOP** or when your output does not match what is described. [What STOP means](docs/start-here.md#what-stop-means) explains what to do then.
> - **No certification:** taking part in the beta, or finishing a module, does not grant a certification.
> - **Feedback is welcome:** see [How to give feedback](#how-to-give-feedback).

> **New here? Start with the guide:**
>
> - **English:** [Start Here](docs/start-here.md)
> - **Português (Brasil):** [Comece aqui](docs/start-here.pt-BR.md) *(rascunho de tradução, ainda sem revisão humana)*

## What is DevOps?

DevOps is a way of building and running software where the people who write a system and the people who operate it work together, with a lot of the repetitive work made reliable and repeatable. In daily practice that means being comfortable with the terminal, files and permissions, version control, automation, and careful handling of secrets such as passwords and keys.

This roadmap teaches those skills one at a time, starting with the ones everything else depends on.

## Who is it for?

People with basic computer skills who are new to DevOps or the command line, and people who want to check that their everyday habits are safe before moving on. You do not need a cloud account, paid software, or administrator access.

## What you can do after Foundations

The Foundations level currently has six modules. After working through them you will be able to:

- move around the file system, copy, rename, and remove files without touching anything you did not intend to;
- read file ownership and permissions, limit the files you own to the access their purpose needs, and decide what is safe to put in a report (separate service accounts are not part of Foundations);
- record, inspect, and undo changes in a local Git repository, and keep a (fake) secret out of the history;
- write and test a small shell script that checks its input, reports failures honestly, and refuses to overwrite existing work;
- find out which program a process is, read its logs as evidence, and stop it only when the evidence justifies it and you have confirmed it is the right one;
- find out, from evidence, why a request to a small service on your own computer fails, telling name, connection, and application problems apart, without changing network settings or guessing. The practice uses only your computer's own loopback interface: it includes no real DNS failure, and a timeout while connecting is taught as a concept only.

Finishing a module is something you judge yourself against written criteria. It is not a certification.

## Why start with the terminal?

Servers, containers, build tools, and cloud platforms are mostly operated through text commands. A mistaken command in the wrong place can overwrite or delete real work, so the first module teaches a safe habit: know where you are, predict what a command will do, run it, and check the result. Later modules reuse that habit.

## How each module works

Every module follows the same four stages:

**Learn → Practice → Build → Validate**

1. **Learn:** read the ideas before running anything.
2. **Practice:** follow a guided lab in a throwaway directory, checking each checkpoint.
3. **Build:** solve a new problem without a command recipe.
4. **Validate:** answer the assessment questions and compare your evidence with the completion criteria.

All exercises use fictional data. Nothing needs real credentials.

## Supported systems

| System | Status |
| --- | --- |
| Linux | Written for it, and the main environment for technical validation. The labs of all six modules have been run on one Linux reference setup (Ubuntu 24.04, in a disposable container; for the sixth module, with Python 3.12 and curl 8.5 added). See the table below for limits. |
| macOS | Written for it. All six modules have been run there, by a script on one Mac (reports: [first](docs/validation/terminal-file-operations-macos-validation.md), [second](docs/validation/local-access-and-secrets-macos-validation.md), [third](docs/validation/git-change-management-macos-validation.md), [fourth](docs/validation/shell-script-automation-macos-validation.md), [fifth](docs/validation/process-and-log-inspection-macos-validation.md), [sixth](docs/validation/network-connectivity-basics-macos-validation.md)). No person has worked through them there. Small differences in output are possible, and the modules describe the ones that were observed. |
| Windows (native) and WSL | **Not validated or supported** in this beta. |

## How to start

1. Open [Start Here](docs/start-here.md) (or [Comece aqui](docs/start-here.pt-BR.md)).
2. Read the [Foundations learning path](docs/learning-paths/foundations.md) for the full picture.
3. Begin with the first module, [Safe Terminal File Operations](docs/modules/terminal-file-operations.md).

You need a terminal with a POSIX shell and the standard utilities of Linux or macOS. Some modules need more: Git 2.32.0 or later for the Git module, a plain-text editor for the shell script module, and Python 3 and curl for the network module. [Tools each module uses](docs/course-guide.md#tools-each-module-uses) lists the tools of each module. No lab installs software: if a required tool is missing, the lab tells you to stop, and installing it is your own decision, made outside the lab.

## Available modules

This is the recommended order. Only the prerequisites stated below the table are required. Time needed varies by learner, so no estimates are given.

| Order | Module | Availability | What has been checked | Languages |
| --- | --- | --- | --- | --- |
| 1 | [Safe Terminal File Operations](docs/modules/terminal-file-operations.md) | Available | Guided lab, challenge (with a reference solution) and safety checks run on Linux with no failures; some resume paths not run. Also run on one Mac with no failures. Details: [Linux report](docs/validation/terminal-file-operations-linux-l1-closure.md), [macOS report](docs/validation/terminal-file-operations-macos-validation.md). | English; [Portuguese draft](docs/locales/pt-BR/modules/terminal-file-operations.md) |
| 2 | [Local Access and Synthetic Secrets](docs/modules/local-access-and-secrets.md) | Available | Guided lab, challenge (with a reference solution) and safety checks run on Linux with no failures; one extra check (running as an administrator) is still pending, and some resume paths were not run. Also run on one Mac with no failures. Details: [Linux report](docs/validation/local-access-and-secrets-linux-l1-closure.md), [macOS report](docs/validation/local-access-and-secrets-macos-validation.md). | English; [Portuguese draft](docs/locales/pt-BR/modules/local-access-and-secrets.md) |
| 3 | [Local Git Change Management](docs/modules/git-change-management.md) | Available | Guided lab, challenge (with a reference solution) and cleanup safeguards run on Linux with no failures; a filesystem mounted inside the lab and some recovery paths were not tested. Also run on one Mac with no failures. Details: [validation note](docs/validation/git-change-management-validation-status.md), [macOS report](docs/validation/git-change-management-macos-validation.md). | English; [Portuguese draft](docs/locales/pt-BR/modules/git-change-management.md) |
| 4 | [Safe Shell Script Automation](docs/modules/shell-script-automation.md) | Available | Guided lab, challenge (with a reference solution), failure scenarios and cleanup run on Linux with no failures, with `dash` and Bash compared; real text editors and their backup files were not tested. Also run on one Mac with no failures. Details: [Linux report](docs/validation/shell-script-automation-linux-l1-closure.md), [macOS report](docs/validation/shell-script-automation-macos-validation.md). | English |
| 5 | [Local Processes and Logs](docs/modules/process-and-log-inspection.md) | Available | Guided lab, challenge (with a reference solution), and failure, signal, recovery, and cleanup checks run on Linux; two defects in the challenge's reference solution and one in a safety helper were found, fixed, and checked again. On Linux, a narrow (80-column) terminal, a real terminal closure, and Bash as the lab shell were not tested. Also run on one Mac with no failures. Details: [Linux report](docs/validation/process-and-log-inspection-linux-l1-closure.md), [macOS report](docs/validation/process-and-log-inspection-macos-validation.md). | English |
| 6 | [Network Connectivity Diagnosis](docs/modules/network-connectivity-basics.md) | Available | Guided lab, challenge (with a reference solution), and failure, signal, lifetime, recovery, and cleanup checks run on Linux in one setup with Python 3.12 and curl 8.5; five findings (the server's handling of one unusual file type, two of its messages, and several explanations) were corrected and checked again. On Linux, a real terminal closure, other Python and curl versions, and the optional listener observations were not tested. Also run on one Mac with Python 3.9 and curl 8.7: every check passed, and one result that differs there (a failed connection ends with a timeout instead of a refusal) is now described in the module. Needs Python 3 and curl already installed. Details: [Linux report](docs/validation/network-connectivity-basics-linux-l1-net-closure.md), [macOS report](docs/validation/network-connectivity-basics-macos-validation.md). | English |

Required prerequisites: module 1 comes first. Modules 2, 3, 4, and 5 each require module 1, but not each other, so after module 1 you can take them in any order. Module 6 requires module 5.

### How to read the status

- **"Run on Linux"** means the commands were sent by a script, block by block, in a disposable Linux test environment and behaved as the module describes. It does not mean they were tested on every system or every path, that a learner completed the module, or that learner understanding was assessed.
- **Each module begins with a "Verification status" note** that states what was and was not checked; in module 1, the note links to the details at the end. Read it before you rely on an expected output.
- **English is the official text.** The Portuguese versions are drafts made with machine assistance and are **waiting for human review**, and they may lag behind recent changes to the English text; if they differ from the English, follow the English.

## How to give feedback

Use [GitHub Issues](https://github.com/gfnogueira/devops-engineer-roadmap/issues) to report a problem, a confusing explanation, or an idea. Choose one of three templates: **Bug report**, **Learning difficulty**, or **Improvement suggestion**.

- GitHub Issues is an **asynchronous, public** feedback channel. It is **not real-time technical support**, and replies may take time.
- **Everything you post is public.** Never share credentials, access tokens, private keys, secrets, or personal information. Do not paste sensitive terminal output or whole terminal sessions. Remove private paths, usernames, hostnames, and anything that identifies you before sharing a few relevant lines.

## Contributing and project status

This project is under active development. Community contributions are welcome through GitHub Pull Requests; see [CONTRIBUTING.md](CONTRIBUTING.md). For how modules are written and checked, see the [curriculum authoring guide](docs/curriculum-authoring-guide.md).

## Creator and maintainer

DevOps Engineer Roadmap was created by Guilherme Nogueira ([gfnogueira](https://github.com/gfnogueira)), who is the principal maintainer. This repository, [gfnogueira/devops-engineer-roadmap](https://github.com/gfnogueira/devops-engineer-roadmap), is the canonical upstream project.

## License

This project uses two licenses, depending on the kind of material.

| Material | License |
| --- | --- |
| Original educational documentation: `README.md`, `CONTRIBUTING.md`, and Markdown under `docs/` (modules, learning paths, guides, validation notes, ADRs, translated drafts) | [CC BY-SA 4.0](LICENSE-docs) |
| Software and tooling: `scripts/`, `tests/`, `package.json`, `tsconfig.json`, Dockerfiles, `.agents/`, `.github/` | [MIT](LICENSE) |
| Machine-readable curriculum data and schemas: `curriculum/` (manifest, tracks, competencies, JSON schemas) | [MIT](LICENSE) |
| Original code examples and shell snippets embedded in the educational Markdown | [MIT](LICENSE) |

**Embedded code examples.** Original code and shell snippets inside lessons and labs are MIT-licensed, so you can reuse them in your own projects without applying CC BY-SA to those projects. The surrounding explanatory text remains CC BY-SA 4.0.

**Curriculum data.** The structure, identifiers, prerequisites, and schemas under `curriculum/` are MIT. The `pt-BR` localization overlays under `curriculum/locales/` are translations of CC BY-SA educational text, so they are licensed under CC BY-SA 4.0.

**Translations.** Translated documentation, including the `pt-BR` drafts, is an adaptation of the English text and is licensed under CC BY-SA 4.0.

**Third-party material.** Links to and short references of external sources (for example official documentation) stay under their own licenses and are not relicensed by this project. Only original project material is covered above.

**Attribution.** When you reuse or adapt CC BY-SA material, credit "DevOps Engineer Roadmap by Guilherme Nogueira (gfnogueira)", link to this repository and to the license, and indicate whether you made changes. When you reuse MIT material, keep the copyright and license notice from [LICENSE](LICENSE). You do not need to ask for permission.

**Forks and adaptations** are allowed under the terms of the applicable license, and they do not need to be hosted in this repository. Contributions are accepted under these same licenses; see [CONTRIBUTING.md](CONTRIBUTING.md). Copyright in contributions stays with their authors.
