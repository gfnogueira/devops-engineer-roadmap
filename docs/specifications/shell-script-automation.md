# Design Specification: Safe Shell Script Automation

**Proposed competency:** `shell-script-automation` · **Level:** Foundations · **Status:** design specification for a planned competency. No module, competency record, or track entry exists yet.

This document guides the future module author and reviewers. It is not a lesson, and learners should not follow it. Its architectural context is recorded in [ADR 0002](../adr/0002-foundations-beta-learning-architecture.md). The finished module must follow the [curriculum authoring guide](../curriculum-authoring-guide.md), including its eleven headings. Where this specification and the guide differ, the guide governs.

The document uses three labels:

- **Decided:** follows from ADR 0002 or the authoring guide.
- **Design:** proposed by this specification and open to change during implementation.
- **Unverified:** a technical assumption that must be checked against sources and by execution before the module claims it.

## Educational purpose

**Decided.** Learners who completed [Safe Terminal File Operations](../modules/terminal-file-operations.md) have already run conditionals, status checks, variables, and child shells as "safety helpers" without being assessed on them. This competency makes those constructs an understood and demonstrable capability. The learner writes a small POSIX shell script that does a repetitive file task, refuses unsafe input, reports failure through its exit status, and can be run again without unintended damage.

The transferable habit extends the earlier one, **locate, predict, run, verify**, to automation: **state the contract, validate before changing anything, check every step, report honestly, and test the failure paths, not only the success path.**

## Learner entry assumptions

**Decided.**

- **Required competency:** `terminal-file-operations`. The learner can identify a location with `pwd -P`, quote a path, create and append text with `printf` and redirection, use `set -C` (noclobber), read an exit status immediately with `$?`, compare files with `cmp`, and remove known lab artifacts by name.
- **Not required:** Git, `local-access-and-secrets`, processes, or networking. Anything the module needs from those areas is taught in place:
  - The execute permission bit and `chmod u+x` on one lab-owned file are explained in place. The learner already reads modes such as `-rw-------` from the prerequisite.
  - Starting a script is explained as running a program. The module does not teach process management.
- **Environment:** an ordinary user account on Linux or macOS with `/bin/sh`. No administrator access, package installation, or network.

## Scope boundaries

**In scope (assessed):**

- POSIX `sh` scripts.
- Invocation and interpreter selection.
- Positional parameters (`$1`, `$#`; `"$@"` introduced but not assessed).
- Variables and quoting.
- Environment variables and child-process inheritance.
- `if`, `test`, `&&`, and `||`.
- `exit` statuses and messages to standard error.
- Input validation.
- Refusing existing destinations.
- Predictable failure.
- Safe repeated execution.
- The limits of `set -e`.

**Explicitly excluded** (named in Next Steps as later topics):

- Loops, functions, `case`, `trap`, `getopts`, and `read`.
- Sourcing files.
- Text processing beyond `printf` and `cat`.
- Scheduling (`cron`), process control, and remote execution.
- Changing the learner's `PATH` or shell profiles.

**Bash-specific features** such as `[[ ]]`, arrays, `function`, `$'…'`, and `source` are not used. If the module mentions them, it does so only in a clearly separated note explaining that they are outside the assessed POSIX capability. The note must not use them in a laboratory.

**Excluded for safety:** scripts written in the module never contain `rm`, recursive operations, wildcards, `sudo`, or absolute paths outside the lab. Cleanup is a separate, manual activity using explicit names, as in the prerequisite.

## Coverage evaluation

| Topic | Treatment | Where |
| --- | --- | --- |
| POSIX shell scripts | Assessed: a script is a text file of commands that `sh` reads in order | O1, guided step 3 |
| Invocation and interpreter selection | Assessed: `sh ./file` names the interpreter explicitly. `./file` needs the execute bit and uses the first line (`#!/bin/sh`). A name without `/` is searched in `PATH` and is usually not found. **Unverified:** POSIX leaves the handling of `#!` unspecified, so the module must describe it as common behavior on Linux and macOS, not a POSIX guarantee | O1, guided step 3 |
| Positional arguments | Assessed: `$1`, `$#`, and argument count checks | O2, O3 |
| Variables and quoting | Assessed: assignment without spaces, `"$name"` expansion, word splitting demonstrated harmlessly with `printf` | O2, guided step 4 |
| Environment variables and inheritance | Assessed: shell variable compared with exported variable, one-command assignment `NAME=value command`, a child cannot change its parent's variables | O2, guided step 2 |
| Conditional execution | Assessed: `if`/`then`/`else`/`fi`, `test` (also written `[ … ]`), `&&`, and `\|\|` | O3 |
| Exit status | Assessed: this module's contract is `0` success, `1` refused or failed operation, `2` usage error. The shell's `126` (found but not executable) and `127` (not found) are observed during diagnosis. **Unverified:** values and messages per shell | O3, O5 |
| Input validation | Assessed: exactly one argument, nonempty, a simple name without `/` and without a leading `-` or `.`; validation happens before any change | O3, guided step 5 |
| Existing destinations | Assessed: `mkdir` without `-p` refuses an existing name; `set -C` inside the script refuses `>` overwrites; the script checks each result and stops | O4 |
| Predictable failure | Assessed: every state-changing command is followed by an explicit check (`\|\| exit 1` or `if`); messages go to standard error | O3, O4 |
| Repeated execution | Assessed: a second run with the same input is refused with status `1` and leaves the state unchanged. The module distinguishes *safe to rerun* (refuses) from *idempotent* (reaches the same final state), and requires the former | O4, guided step 6 |
| Limits of `set -e` | Assessed by explanation and demonstration | O4, guided step 7, Q7 |

### Limits of `set -e`

**Decided:** the module does not present `set -e` as a safety mechanism. Explicit checks are the assessed approach. `set -e` may appear only as an additional net whose gaps are demonstrated.

**Unverified (confirm against the POSIX description of `set` and by execution in `dash` and `bash` in POSIX mode):**

- `set -e` is not applied to a command whose status is being tested. That covers the condition of `if`, `while`, and `until`; any command in an `&&` or `||` list except the last; and a pipeline negated with `!`. A failure in those positions does not stop the script.
- Without `pipefail`, only the last command of a pipeline determines its status. Whether `set -o pipefail` is available, which depends on the POSIX edition and shell version, is outside this module.
- Inside a function or compound command called from a tested position, `set -e` is ignored for the whole body.
- Some forms mask a failed command substitution, for example `export name=$(false)` in several shells.
- `set -e` reacts only to nonzero statuses. It cannot detect a command that succeeds while doing the wrong thing, such as copying the wrong file or writing to an unintended name.
- Shells have historically differed in these details, so behavior that relies on `set -e` is less predictable than an explicit check.

## Learning objectives

**Design.** Five objectives, matching the structure of the existing modules:

- **O1 — Run:** create a script file in the lab, run it with `sh ./name.sh` and, after adding the execute bit, as `./name.sh`. Explain the role of the first line, why `./` is needed, and what statuses `126` and `127` indicate. Verify that the file is plain text.
- **O2 — Parameterize:** use positional parameters and variables with correct quoting, and demonstrate that a spaced argument stays one argument. Explain the difference between a shell variable and an exported environment variable, and show that a child process cannot change its parent's environment.
- **O3 — Validate and report:** make the script check its arguments before changing anything. It writes usage errors to standard error and exits with status `2`. It exits `0` only when every step has been verified.
- **O4 — Protect and rerun:** make the script refuse to replace an existing destination, demonstrate that a repeated run is refused and changes nothing, and explain why `set -e` is not a sufficient safety mechanism.
- **O5 — Diagnose and clean up:** find the cause of a faulty script's behavior from observable evidence (status, message, and the file's bytes or content), and remove only lab-owned artifacts by explicit name.

## Conceptual teaching sequence

**Design.** Core Concepts, in this order. Each concept appears before any laboratory step that applies it:

1. **A script is a file of commands.** The shell reads it line by line. The prerequisite's habit of predicting results before running applies unchanged.
2. **Choosing the interpreter.** `sh ./file`; the `#!/bin/sh` line; the execute bit (`chmod u+x` on one named lab file, with mode before and after); `PATH` search and why the lab never modifies `PATH`.
3. **Variables and quoting.** Assignment, expansion, word splitting, and why every expansion in this module is double-quoted.
4. **Environment and inheritance.** Each process receives a copy of the exported variables. `export`, the one-command form `NAME=value command`, and a child's changes never reaching its parent. This explains the prerequisite's `env ENV= HISTFILE= /bin/sh` line, which the module revisits as a worked example.
5. **Arguments.** `$1` and `$#`, with `"$@"` mentioned. Quoting at the call site and inside the script are both required.
6. **Status and decisions.** `test`, `if`, `&&`, `||`, `exit`, standard error (`>&2`), and the module's status contract.
7. **Validate first, then change.** The order of checks, and why a partial change is worse than a refusal.
8. **Refuse, do not overwrite.** `mkdir` without `-p`, `set -C`, checking every step, safe to rerun compared with idempotent.
9. **What `set -e` does not do.** See [Limits of `set -e`](#limits-of-set--e).

A short worked example revisits the prerequisite's setup helper line by line, so learners see that the "safety helpers" they ran earlier are built from these concepts.

## Guided laboratory design

**Design.** Scenario: a fictional team prepares handoff folders by hand and sometimes overwrites a reviewed note. The learner builds `make-handoff.sh`, which creates `./handoffs/<name>/notes.txt` from one validated name argument.

Lab layout, created inside a fresh lab root with the prerequisite's setup pattern (`umask 077`, `set -C`, `mkdir` without `-p`, and a recorded physical path):

```text
shell-script-automation-lab/
  .lab-marker
  bin/
  handoffs/
```

| Step | Activity | Intentional failure or observation | Objective |
| --- | --- | --- | --- |
| 1 | Set up the lab in a child shell; record the root | Same checkpoints as the prerequisite | O5 |
| 2 | Compare a shell variable with an exported one using a child `sh -c 'printf …'` probe; one-command assignment; change a variable inside the child and observe the parent | The child prints an empty value before `export`; the parent is unchanged after the child's assignment | O2 |
| 3 | Create a supplied two-line script through a quoted here-document, or with a plain-text editor (see [open decisions](#open-design-decisions)); inspect it with `cat` and `od -c`; run it with `sh ./bin/hello.sh` | `./bin/hello.sh` before `chmod u+x` is refused (status `126` expected); `hello.sh` without `./` is not found (status `127` expected); then `chmod u+x` and a successful run | O1 |
| 4 | Print `$#` and `$1` for quoted and unquoted spaced arguments; compare an unquoted `printf '%s\n' $1` with a quoted one | Word splitting shown harmlessly as two printed lines | O2 |
| 5 | Write `make-handoff.sh` step by step: argument count, empty, `/`, leading `-` or `.`, usage to standard error, `exit 2`; then `mkdir`, notes written under `set -C`, each step checked, `exit 0` | Missing, empty, `../escape`, and `-x` inputs are refused with status `2` and nothing is created. Verified with `ls -a ./handoffs` before and after | O3 |
| 6 | Run it with a valid spaced name, then with the same name again | The second run is refused with status `1`; `cmp` against a saved copy of the notes, made inside the lab, shows no change | O4 |
| 7 | Run a supplied `set -e` demonstration script. A failing read sits on the left of `&&` and in an `if` condition, and the script then prints a misleading "completed" line and exits `0` | `set -e` did not stop the script. The learner rewrites one check explicitly and observes status `1` | O4 |
| 8 | Keep the workspace for the challenge; resume and cleanup routes as in the prerequisite | — | O5 |

Every supplied script used in steps 2 to 7 writes only below the lab root, uses relative paths, and contains no removal command.

**Resume.** As in the prerequisite: the learner re-enters the recorded root and inspects state with a table of observed states and safe next actions. No block is repeated blindly. Re-running `make-handoff.sh` is itself safe, which reinforces O4.

## Independent practical challenge design

**Design.** Scenario: a colleague's draft script `archive-note.sh` "works on my machine". It copies a reviewed note into `./archive/<label>.txt` for a label given as an argument. The supplied draft has three deliberate defects:

1. Unquoted expansions.
2. A plain `cp` with no check, so an existing archived note is replaced.
3. Reliance on `set -e` while the copy sits in an `&&` list, so a failed copy still ends with status `0` and a success message.

It contains no removal command and writes only inside `./challenge`.

The colleague adds a requirement: "If the archive already exists, just overwrite it, it's faster." The stated team rule is: **a reviewed note in the archive must never be lost or silently changed.**

The learner, without a command recipe:

1. **Predict and test (O2, O5).** Run the draft against supplied synthetic inputs: a normal label, a spaced label, a missing source file, and an existing archive entry. Record each status, message, and resulting directory state. Identify which defect caused each observation.
2. **Decide (O4).** Choose the behavior for an existing destination and justify it against the team rule. Silently overwriting fails the rule. Acceptable decisions refuse with status `1` and an explanatory message, or keep the existing note intact by another explained approach. Either way, no reviewed content may be lost. The learner explains in their notes why they rejected the colleague's request.
3. **Correct (O2–O4).** Write `archive-note-safe.sh` that meets this contract:
   - one validated label argument, using the guided lab's name rule;
   - status `2` for usage errors, `1` for a refused or failed operation, `0` only after verifying that the archived copy matches its source with `cmp`;
   - messages on standard error;
   - a check after every state-changing command;
   - safe to rerun.
4. **Evidence (O3, O4).** Run a test table covering the four supplied inputs plus one rerun. For each run, record the command, expected status, observed status, and directory state before and after. Confirm that the pre-existing archived note is byte-identical to its supplied text afterwards.
5. **Explain `set -e` (O4).** State which line of the draft `set -e` did not protect, and why.
6. **Clean up (O5).** List every artifact the challenge created, by name, before removal; remove them individually; remove the directories with `rmdir`.

**Acceptance:**

- the decision is justified by the team rule;
- all five test runs match their stated expectations;
- the pre-existing note and both supplied inputs are unchanged;
- no run produced status `0` without a verified copy;
- the script uses no Bash-specific feature, no removal command, and no path outside `./challenge`;
- cleanup succeeds without touching unrelated files.

Missing evidence for any item means **not yet passed**. Changing filenames from the guided lab alone does not satisfy the challenge: the learner must diagnose the supplied draft and make the overwrite decision.

## Intentional failure and troubleshooting scenarios

**Design.** Each scenario has a safe reproduction, the observable symptom, and the diagnosis the learner should reach. Exact messages are **unverified** and must not be presented as guaranteed.

| Scenario | Symptom | Diagnosis evidence |
| --- | --- | --- |
| Script run as `./file` without the execute bit | Permission denied; status `126` | `ls -l` mode before and after `chmod u+x` |
| Script name given without `./` | Not found; status `127` | The name has no `/`, so `PATH` was searched |
| Unquoted spaced argument | Two words where one was expected | `$#` and printed lines with and without quotes |
| Missing argument | Usage message; status `2`; nothing created | `ls -a` before and after |
| Existing destination | Refusal; status `1`; content unchanged | `cmp` against a saved copy |
| `set -e` not triggered | Misleading success line; status `0` | The failing command's position in the `&&` list or `if` condition |
| Windows line endings (CR) in a script | "bad interpreter" or a `\r` in output, depending on the shell | `od -c` shows `\r` before each newline. Produced safely with `printf` in a supplied example; used in the assessment, optional in the lab |
| Typographic quotes from a word processor | Syntax error or literal quote characters in output | `od -c` shows non-ASCII bytes. The module recommends a plain-text editor |

## Knowledge assessment outline

**Design.** Questions require mechanism and safe next action, with answer guidance in a separate subsection, as in the existing modules.

1. **Q1 — O1:** Compare `sh ./make-handoff.sh` with `./make-handoff.sh`. What does each require, and what do statuses `126` and `127` tell you?
2. **Q2 — O2:** A label `release notes` becomes two directories in a teammate's version. Explain the cause and the two places quoting is required.
3. **Q3 — O2:** A script sets `TARGET=demo` and exits; the parent shell still has no `TARGET`. Why? How would you pass a value to a child for one command only?
4. **Q4 — O3:** Why does the script validate all input before creating anything? Why do messages go to standard error, and what does the caller learn from status `2` compared with `1`?
5. **Q5 — O3:** Why does the name rule reject `/` and a leading `-`? What could each allow?
6. **Q6 — O4:** Distinguish *safe to rerun* from *idempotent*. What evidence shows that a second run changed nothing?
7. **Q7 — O4:** A script begins with `set -e`, yet a failed copy ends with "done" and status `0`. Give two positions where `set -e` does not apply, and the safer alternative.
8. **Q8 — O5:** A script works from one editor but fails with "bad interpreter" after being saved by another. What do you inspect, and what do you expect to find?
9. **Q9 — O5:** Why does cleanup remove artifacts by name instead of letting the script delete its own output?

## Objective-to-evidence matrix

**Design.** Completion is self-assessed or peer-reviewed. It is not certification.

| Objective | Practice | Assessment | Required evidence | Pass criterion |
| --- | --- | --- | --- | --- |
| O1 — Run | Guided step 3 | Q1, Q8 | Two invocations with statuses; mode before and after `chmod u+x`; `od -c` inspection of the script | Both invocations work as explained; `126` and `127` are correctly attributed; the file is confirmed to contain no CR or non-ASCII quote bytes |
| O2 — Parameterize | Guided steps 2 and 4 | Challenge items 1 and 3; Q2, Q3 | Probe output before and after `export`; parent unchanged after the child's assignment; quoted compared with unquoted spaced argument | Inheritance and the parent's isolation are shown and explained; spaced labels stay one argument in the learner's script |
| O3 — Validate and report | Guided step 5 | Challenge items 3 and 4; Q4, Q5 | Refusals of the four invalid inputs with status `2`; messages on standard error; directory state unchanged | Every invalid input is refused before any change; statuses match the contract |
| O4 — Protect and rerun | Guided steps 6 and 7 | Challenge items 2 to 5; Q6, Q7 | Refused rerun with status `1`; `cmp` showing no change; the overwrite decision and justification; the `set -e` demonstration and its explanation | No reviewed content is lost or changed; status `0` only after a verified copy; the limits of `set -e` are stated correctly |
| O5 — Diagnose and clean up | Guided steps 3 and 8; challenge item 6 | Challenge items 1 and 6; Q8, Q9 | Attribution of each draft defect to an observation; artifact inventory before removal; final absence of the lab | Each defect is linked to evidence; only lab artifacts are removed by explicit name; no recursive or wildcard removal |

**Pass:** every row passes and every answer contains the reasoning in the guidance or an equivalent. **Not yet passed:** any missing row, a silent overwrite, a status `0` without verification, or an artifact outside the lab.

## Environment requirements

**Decided:**

- Linux is the reference and verification environment. macOS is a target and is described as unverified until validated.
- An ordinary user with `/bin/sh` and the prerequisite's utilities: `env`, `pwd`, `ls`, `mkdir`, `cat`, `printf`, `cp`, `cmp`, `rm`, `rmdir`, and `test`. The module adds `chmod`, `od`, and `sh`.
- No package installation, administrator access, network, Git, or Docker.

**Unverified:**

- Which shell provides `/bin/sh` on supported macOS versions, and whether its error statuses and messages match Linux (`dash`).
- Whether `od -c` output is readable enough for beginners on both platforms.
- Any differences in `chmod u+x` output.

## Safety model

**Design**, following the authoring guide:

- **Scope.** All writes stay under one fresh lab root recorded by its physical path. Scripts use relative paths and run from the verified root. The name validation stops a learner's script from reaching outside its directory through `/` or `..`.
- **No destructive automation.** No script in the module, supplied or written by the learner, contains `rm`, recursive options, wildcards, or `sudo`. The only permission change is `chmod u+x` on named lab scripts.
- **Contained configuration.** The lab runs in a child shell with `ENV` and `HISTFILE` empty. No profile, `PATH`, or global setting is changed. No file is sourced.
- **Synthetic data only.** Scripts and inputs contain fictional text and no credentials.
- **Supplied defective code is bounded.** The draft in the challenge can only copy within `./challenge`, and its defects affect synthetic files only. The module tells learners to read a supplied script before running it.
- **Stop rules.** As in the prerequisite: stop on an unexpected status, a `STOP` line, or an unfamiliar file. Never bypass `set -C` to make a step succeed.

## Cleanup strategy

**Design.**

- The guided laboratory has a fixed, known artifact list: the marker, the scripts in `./bin`, and the handoff directories and notes created by the named test inputs. Each is removed with `rm -i` by explicit name and each directory with `rmdir`, as in the prerequisite. The prerequisite's guarded final helper then removes the empty lab root.
- In the challenge, the learner writes the **inventory** of created artifacts before removing them. This is part of O5 evidence and reinforces that a script's effects must be known.
- No recursive removal is needed. The module does not use the Git module's exception.

## Technical verification plan

**Design**, using the existing [Foundations validation approach](../validation/foundations-lab-validation-plan.md) and [Linux environment](../validation/foundations-linux-environment.md):

1. **Source review.** Verify every behavioral claim against the POSIX Shell Command Language and utility descriptions (`sh`, `set`, `test`, `exit`, `export`, `chmod`, `od`), using the edition already used by the Foundations modules unless a reason to change is recorded. Record real review dates. Do not mark unverified sources.
2. **Automated checks.** Run `npm run validate:curriculum`, `npm test`, and `npm run typecheck` after the module and its record are added, with the production acceptance tests updated to the approved membership.
3. **Linux L1 execution.** In the pinned disposable container, run each guided block verbatim and the challenge with a documented reference solution. Probe cases confirm the safety claims:
   - invalid inputs create nothing;
   - a rerun changes nothing;
   - the `set -e` gaps behave as described in `dash`;
   - statuses `126` and `127` are produced.

   Record results in the existing evidence format, outside the repository, with a sanitized summary.
4. **Shell comparison probe.** Run the `set -e` demonstration and the status cases under `dash` and `bash` in POSIX mode on Linux. Document divergences in the module instead of claiming uniform behavior.
5. **macOS.** Pending. The module states that it is not validated until it is run.
6. **Learner pilot.** At least one person who completed only the prerequisite works through the module, to check the cognitive-load goals. Findings are recorded as review, not as technical verification.

The module's Overview carries an honest verification status reflecting only what was executed.

## Localization considerations

**Decided**, within the existing [localization overlay contract](../curriculum-contract.md#localization-overlay-contract) and [ADR 0001](../adr/0001-curriculum-localization-overlays.md):

- English is written first and is canonical. A `pt-BR` translation starts as a draft and is published only through the existing processes.
- Fenced code is byte-identical in translations, so every script, usage message, and `STOP` line stays in English. The module should say so near its first script, as the existing translations do.
- Literals the learner must type or compare, such as messages and status values, belong in fenced or inline code, not in prose.
- Prose uses direct technical language without idioms. "Safe to rerun" and "idempotent" are defined once and used consistently.
- Heading structure follows the eleven required headings. Headings that are linked to stay unique, as required for positional anchor mapping.

## Open design decisions

- **Editor policy.** One option is to let learners use any plain-text editor, with the `od -c` check, and supply laboratory scripts through quoted here-documents. The other is to teach one terminal editor. The first avoids platform-specific editor instructions. The second gives a more uniform experience but adds content. Recommended: the first.
- **`case` for validation.** Name validation can be written with `case` patterns or with several `test` checks. `case` is clearer for patterns but adds a construct. Current design: `test` only, with `case` as a named later topic.
- **POSIX edition.** Confirm whether to keep citing the edition used by the existing modules or move to the current edition, and record why.
- **Module length.** This is not a word limit. The author keeps setup and cleanup scaffolding proportionate to the assessed content, as the guide's cognitive-load section asks, and reviewers check that the scaffolding is explained or already familiar from the prerequisite.
