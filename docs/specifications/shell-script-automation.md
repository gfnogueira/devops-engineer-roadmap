# Design Specification: Safe Shell Script Automation

**Competency:** `shell-script-automation` · **Level:** Foundations · **Status:** implemented as a candidate module (task M4-D.2, 2026-12-08). The [module](../modules/shell-script-automation.md), its competency record, and its fourth position in the Foundations track exist. **Linux L1 execution took place in task M4-D.3 (2026-12-08):** every planned case passed, with documented limitations; see [Linux L1 results](#linux-l1-results-m4-d3). An independent review (task M4-D.4) and a prose-only consolidation with one targeted supplementary validation (task M4-D.5, 2026-12-09) followed; see [M4-D.5 consolidation](#m4-d5-consolidation).

This document guides module authors, reviewers, and validators. It is not a lesson, and learners should not follow it. Its architectural context is recorded in [ADR 0002](../adr/0002-foundations-beta-learning-architecture.md). The module follows the [curriculum authoring guide](../curriculum-authoring-guide.md), including its eleven headings. Where this specification and the guide differ, the guide governs. Where this specification and the module differ, the module is the learner-facing text and the difference is a defect to resolve.

The document uses four labels:

- **Decided:** follows from ADR 0002, the authoring guide, or an accepted implementation decision.
- **Design:** the implemented design, open to change through review.
- **Source-verified:** checked against the cited POSIX.1-2024 text on 2026-12-07. This establishes documented intent, not the behavior of any installed shell.
- **Unverified:** a technical expectation that must be confirmed by execution before the module may state it as observed behavior.

## Educational purpose

**Decided.** Learners who completed [Safe Terminal File Operations](../modules/terminal-file-operations.md) have already run conditionals, status checks, variables, and child shells as "safety helpers" without being assessed on them. This competency makes those constructs an understood and demonstrable capability. The learner writes a small POSIX shell script that does a repetitive file task, refuses unsafe input, reports failure through its exit status, and can be run again without unintended damage.

The transferable habit extends the earlier one, **locate, predict, run, verify**, to automation: **state the contract, validate before changing anything, check every step, report honestly, and test the failure paths, not only the success path.**

## Learner entry assumptions

**Decided.**

- **Required competency:** `terminal-file-operations`. The learner can identify a location with `pwd -P`, quote a path, create and append text with `printf` and redirection, use `set -C` (noclobber), read an exit status immediately with `$?`, compare files with `cmp`, and remove known lab artifacts by name.
- **Not required:** Git, `local-access-and-secrets`, processes, or networking. The execute permission bit and `chmod u+x` on named lab files are explained in place.
- **Environment:** an ordinary user account on Linux or macOS with `/bin/sh`, and a plain-text editor of the learner's choice. No administrator access, package installation, network, or Docker.

## Accepted implementation decisions

**Decided** (maintainer decisions for M4-D.2, following the M4-D.1 design review):

| ID | Decision | How the module applies it |
| --- | --- | --- |
| D1 | One basic `case` statement validates the label | `case "$label" in '' \| */* \| -* \| .*)` refuses with status `2`; the argument count is checked separately with `test`. The module explains that `case` patterns compare text and never select files |
| D2 | Any plain-text editor; here-documents only as identified infrastructure | Learner-authored scripts (`hello.sh`, `make-handoff.sh`, `explicit-check.sh`, `archive-note-safe.sh`) are written in the learner's editor. Supplied fixtures (`show-args.sh`, `set-e-demo.sh`, `archive-note.sh`) are created by blocks labeled **lab infrastructure**; the CR LF fixture is created with `printf` |
| D3 | `curriculumVersion` `0.1.0` → `0.2.0` | Compatible addition under the authoring guide's version policy |
| D4 | POSIX.1-2024 (Issue 8) is the normative reference for this competency | The module cites only Issue 8 pages. Practical targets are `dash` and Bash in POSIX mode. No Issue 8 addition (such as `pipefail`) is used. Existing modules keep their Issue 7 references |
| D5 | Fourth position in the Foundations track | Track order: `terminal-file-operations`, `local-access-and-secrets`, `git-change-management`, `shell-script-automation` |
| D6 | Implement the complete candidate locally, including the active catalog record | Final integration depends on L1 execution and independent review |
| D7 | No translation in this phase | No `pt-BR` overlay exists for this competency |

## Scope boundaries

**In scope (assessed):**

- plain-text POSIX `sh` scripts; explicit interpreter invocation; common `#!` behavior; the execute permission bit; command lookup;
- positional parameters (`$1`, `$#`; `"$@"` mentioned, not used);
- variables, quoting, word splitting, and pathname expansion;
- `export`, child-process inheritance, and one-command assignments (`name=value command`); non-inheritance of shell options such as `set -C`;
- `if`, `test`, `!`, `&&`, `||`, and one basic `case` for label validation;
- exit statuses chosen by the script compared with statuses produced by the shell; standard error;
- validation before modification; explicit failure handling; existing-destination refusal; partial artifacts; safe repeated execution compared with idempotence;
- practical limitations of `set -e`.

**Explicitly excluded** (named in Next Steps as later topics): loops, functions, `trap`, `getopts`, `read`, sourcing files, pipelines and `pipefail`, scheduling, process control, remote execution, Bash-specific features (`[[ ]]`, arrays, `function`, `$'…'`, `source`), and any change to `PATH` or shell profiles.

**Excluded for safety:** no script in the module, supplied or learner-authored, contains a removal command, recursive option, `sudo`, or a path outside the lab. Pattern characters appear only in `case` patterns, in one controlled unquoted-expansion demonstration in the verified lab root, and never in a removal. Cleanup is a separate manual activity using explicit names.

## Source verification

**Source-verified** against [Shell Command Language](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html) and the [utility pages](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/) of POSIX.1-2024 (Issue 8), accessed 2026-12-07 (HTTP 200 for every page listed):

| Claim used by the module | Section | Result |
| --- | --- | --- |
| Not found → `127`; found but not executable → `126` | 2.8.2 | Verified |
| A name containing `/` is executed directly; a name without `/` is searched (built-ins, then `PATH`) | 2.9.1.4 | Verified |
| A first line starting with `#!` gives unspecified results | 2.1 | Verified; the module calls `#!` common behavior |
| `case` uses pattern matching notation; its word is subject to tilde, parameter, command and arithmetic expansion and quote removal only; `*` matches any string; the slash rule applies to filename expansion | 2.9.4.3, 2.14.2, 2.14.3 | Verified. The standard does not state "no field splitting" in a separate sentence; it omits it from the list |
| Unquoted expansion results undergo field splitting and pathname expansion | 2.6, 2.6.5, 2.6.6 | Verified |
| `set -e` is ignored in `if`/`elif`/`while`/`until` conditions, for a pipeline beginning with `!`, and for any command of an AND-OR list except the last | `set` | Verified |
| With noclobber, `>` fails if the file exists and is a regular file or a symbolic link that resolves to one; the check and creation are atomic | 2.7.2, `set -C` | Verified. The module does **not** rely on atomicity or symbolic-link behavior |
| A redirection error with a special built-in exits a non-interactive shell; with other utilities it does not; a syntax error exits a non-interactive shell | 2.8.1 | Verified |
| `export name=$(false)`: the status is that of `export` (`0`) | `export`, 2.9.1.3 | Verified (normative exit status; the `0` example is informative application usage) |
| `name=value command` exports the assignment to that command only | 2.9.1.2 | Verified |
| `!` gives the logical NOT of the status | 2.9.2 | Verified |
| `exit n` exits with `n`; `exit` alone uses `$?` | `exit` | Verified |
| `cp` has no `-n` option | `cp` | Verified (absent from the options list) |
| `chmod u+x` sets the owner execute bit | `chmod` | Verified |
| `od -c` shows CR as `\r` | `od` | Verified |
| `mkdir` without `-p` fails on an existing directory | `mkdir` | **Not stated explicitly**: only the general error status is specified. The behavior was observed in the Terminal File Operations Linux run and is confirmed again by case SSA-P05 |

## Label policy

**Design.** The guided script and the challenge use the same rule: exactly one argument (checked with `test "$#" -ne 1`), then a `case` refusal of `''`, `*/*`, `-*`, and `.*`.

**Guarantees, when the script runs from the intended directory:** the label is one nonempty path component directly inside the target directory; it cannot traverse with `/` or `..`, cannot create a hidden name, and cannot begin like an option.

**No guarantees:** the working directory; printable characters (tabs, newlines, and control characters pass); length limits; letter-case uniqueness on case-insensitive filesystems; that the target directory is not a symbolic link; Unicode normalization. The module states these limits.

## Coverage evaluation

| Topic | Treatment | Where |
| --- | --- | --- |
| Plain-text scripts and editors | Assessed: plain text, straight quotes, LF endings, editor backup files, GUI-created modes | O1, Core Concepts, guided step 4 |
| Invocation, `#!`, execute bit, lookup | Assessed: three failure classes (lookup `127`, permission `126`, interpreter failure with shell-dependent message and status); `noexec` named, not demonstrated | O1, steps 4–5 |
| CR LF | Assessed by one supplied fixture and `od -c`; no requirement of identical messages or statuses across shells | O1, O5, step 5, Q8 |
| Arguments, quoting, splitting, globbing | Assessed with a supplied printing script, run from the verified lab root with fixed inputs | O2, step 6 |
| Environment and inheritance | Assessed: unexported vs exported variable, one-command assignment, child change not reaching the parent, `set -C` not inherited by a child shell | O2, step 3 |
| Validation and statuses | Assessed: `0`/`1`/`2` contract; shell-produced statuses distinguished; stderr shown with `>/dev/null` | O3, steps 7–8 |
| Existing destinations, partial artifacts, rerun | Assessed: `mkdir` without `-p`, script-local `set -C`, check-then-act limitation, simulated leftover directory refused and not repaired, safe to rerun vs idempotent | O4, step 9, challenge |
| Limits of `set -e` | Assessed: `if` condition, non-final `&&` element, `!`, masked command substitution in `export`, successful wrong result (misspelled variable) | O4, step 10, Q7 |

## Learning objectives

**Design.** As in the module: O1 Run, O2 Parameterize, O3 Validate and report, O4 Protect and rerun, O5 Diagnose and clean up. The module's [completion criteria](../modules/shell-script-automation.md#completion-criteria) map each one to practice, assessment, evidence, and a pass criterion.

## Guided laboratory design

**Design.** Lab root `shell-script-automation-lab/` created with the prerequisite's setup pattern (`env ENV= HISTFILE= /bin/sh`, `umask 077`, `set -C`, `mkdir` without `-p`, recorded physical path). Layout: `bin/` (scripts), `handoffs/` (output), `saved/` (comparison copies and probe files). No lab marker is used: `mkdir` without `-p` makes the script fail when run from a directory without `./handoffs`, but it is not containment (SSA-S02 showed the script writing in another directory that has a `handoffs` directory), and a marker would not prove containment either. Working-directory verification is a learner precondition, stated in the module.

| Step | Activity | Fixed inputs and expected observations | Objective |
| --- | --- | --- | --- |
| 1 | Lab shell and root | Root ends in `/shell-script-automation-lab`, mode `drwx------` | O5 |
| 2 | Layout | `bin`, `handoffs`, `saved` | — |
| 3 | Inheritance probes; noclobber probe on `saved/noclobber-probe.txt` | `[]` then `[set in the lab shell]`; `[temporary]` and empty parent value; `[changed]` in the child, parent unchanged; lab shell refuses the second write; plain child overwrites (`child write`, status `0`); child with its own `set -C` refused | O2 |
| 4 | `bin/hello.sh` from the editor; `od -c` once; three invocations; `chmod u+x` | `sh` → `0`; `./` before `chmod` → `126`; name only → `127`; `./` after `chmod` → `0` | O1 |
| 5 | Supplied CR LF fixture `bin/crlf-demo.sh` | `od -c` shows `\r  \n`; direct run fails with a shell-dependent message and status; `sh` run may print `crlf demo` with status `0` | O1, O5 |
| 6 | Supplied `bin/show-args.sh` | Unquoted `release notes` → 2 args; quoted → 1 arg, unquoted line `[release] [notes]`; `'*'` → unquoted line `[bin] [handoffs] [saved]` | O2 |
| 7 | Learner writes `bin/make-handoff.sh` from the listing after predicting outcomes | File matches the listing | O3, O4 |
| 8 | Refusals | No argument, `release notes` unquoted, `''`, `../escape`, `-x`, `.hidden` → `2`, `./handoffs` empty before and after; message visible with `>/dev/null` | O3 |
| 9 | Create, save copy, rerun; simulated leftover | `'release notes'` → `0`; rerun → `1`; `cmp` with `saved/release-notes.txt` → `0`; `handoffs/interrupted` (created by hand) → `1`, still empty | O4 |
| 10 | Supplied `bin/set-e-demo.sh`; learner writes `bin/explicit-check.sh` | Demo prints lines 8 and 11 and `completed`, status `0`; explicit check → `1` with a message on standard error | O4 |
| 11 | Keep workspace; resume; cleanup | Inventory: 6 scripts, 2 handoff directories, 1 notes file, 2 saved files | O5 |

Containment of learner mistakes: every path in `make-handoff.sh` begins with `./handoffs/`, so a faulty validation given the module's fixed inputs can create at most `./escape` in the lab root (from `../escape`) or hidden or option-like names inside `./handoffs`. The module tells the learner to inspect `ls -a .` and `ls -a ./handoffs` and fix the script.

## Independent practical challenge design

**Design** (replaces the M4-D.1 draft design; resolves finding B2).

Layout, created by supplied infrastructure from the verified lab root:

```text
challenge/
  archive-note.sh            supplied defective draft
  notes/release.txt          note=release / status=reviewed
  notes/release notes.txt    note=release notes / status=reviewed
  notes/ops-review.txt       note=ops-review / status=reviewed / revision=2
  archive/ops-review.txt     team-owned: note=ops-review / status=reviewed / revision=1 / owner=team
  saved/ops-review.txt       comparison copy of the team-owned entry
```

Draft (supplied, run only with `sh ./archive-note.sh LABEL` from the verified `challenge` directory):

```sh
#!/bin/sh
# archive-note.sh: a colleague's draft. It contains deliberate defects.
# Run it only with the four supplied labels, from the verified challenge directory.
set -e
label=$1
cp ./notes/$label.txt ./archive/$label.txt && printf '%s\n' "archived $label"
printf '%s\n' 'archive-note.sh: done'
```

Defects: no argument or label validation; unquoted expansions; plain `cp` replaces an existing archive entry; reliance on `set -e` while the copy sits in a non-final position of an `&&` list, followed by an unconditional success line; no verification of the copy.

**Containment.** The draft is **not** inherently confined to `challenge/`. With an arbitrary label, `..` or `/` can reach other directories, and pattern characters can be expanded against existing files. The module states this, restricts the draft to the four supplied labels from the verified directory, and supplies no traversal or pattern input for the draft. Expansion of the four supplied inputs, from `challenge/`:

| Label | Words after expansion | Expected effect | Final status |
| --- | --- | --- | --- |
| `release` | `cp ./notes/release.txt ./archive/release.txt` | Creates `archive/release.txt`; prints `archived release` and `archive-note.sh: done` | `0` |
| `release notes` | Field splitting: `cp ./notes/release notes.txt ./archive/release notes.txt` (four operands, target `notes.txt`) | `cp` fails because the last operand is not an existing directory; nothing is copied; the `&&` right side does not run; `done` is printed | `0` |
| `missing` | `cp ./notes/missing.txt ./archive/missing.txt` | `cp` fails (no source); nothing is created; `done` is printed | `0` |
| `ops-review` | `cp ./notes/ops-review.txt ./archive/ops-review.txt` | Silently replaces the team-owned entry; `cmp` with `saved/ops-review.txt` reports a difference | `0` |

No supplied label contains a pattern character, so pathname expansion does not change any word. The `release notes` case depends on `./challenge/notes.txt` not existing; the fixture never creates it. The final status `0` in the failure cases comes from the last command, the unconditional `printf`; `set -e` did not stop the script because the failed `cp` was not the last command of its AND-OR list. The right-hand `printf` of `cp … && printf …` does **not** run when `cp` fails.

After observing the draft, the learner restores the supplied state (removes `archive/release.txt` by name, restores `archive/ops-review.txt` from `saved/`, verifies with `cmp` and `ls -a`), justifies the refusal that the team rule requires for an existing entry and proposes an alternative that keeps it, writes `archive-note-safe.sh`, and runs a seven-row test table: no argument → `2`; `../release` → `2`; `release` → `0`; `'release notes'` → `0`; `missing` → `1`; `ops-review` → `1`; `release` again → `1`. The traversal input `../release` is given only to the learner's own validated script. Even a faulty implementation that prefixes `./notes/` and `./archive/` resolves it to `./release.txt` inside `challenge/`, which does not exist as a source.

The challenge differs from the guided lab in task (diagnose someone else's script, copy instead of create), evidence (`cmp` before status `0`, restoration of a damaged fixture), and justification (refusing an explicit overwrite request under the team rule, and proposing an alternative that keeps the existing entry).

## Intentional failure and troubleshooting scenarios

**Design.** Exact messages are **unverified** and are not presented as guaranteed.

| Scenario | Symptom | Diagnosis evidence |
| --- | --- | --- |
| `./file` without the execute bit | Permission denied; `126` | `ls -l` mode before and after `chmod u+x` |
| Name without `/` | Not found; `127` | The name has no `/`, so `PATH` was searched |
| Execute bit set but still `126` | Filesystem forbids execution (`noexec`) | Named in Core Concepts and step 4; learner uses `sh ./file` and changes no mounts; not reproduced |
| CR LF first line | Shell-dependent: "not found" or "required file not found" (`127`, both observed on Linux L1) or "bad interpreter" (often `126`) | `od -c` shows `\r` before `\n` |
| Typographic quotes | Syntax error or literal quote characters | `od -c` shows multi-byte sequences |
| Unquoted spaced argument | Usage error or split name | `$#` and printed arguments |
| Existing destination or leftover | Refusal; `1`; no change | `cmp` with a saved copy; `ls -a` |
| `set -e` not triggered | Misleading `completed`; `0` | The failing command's position |
| Syntax error in a learner script | Shell-chosen status (often `2`) and a parse message | Compare the file with the listing; status alone is not evidence that validation ran |

## Knowledge assessment outline

**Design.** Nine questions with separate answer guidance, as implemented in the module: Q1 invocation and statuses; Q2 quoting at both sites; Q3 inheritance and option non-inheritance; Q4 validation order, standard error, `2` compared with `1`, shell-produced `2`; Q5 label rule, `case` compared with pathname expansion, limits; Q6 safe to rerun compared with idempotent, partial artifact; Q7 `set -e` gaps; Q8 CR LF diagnosis without relying on the message; Q9 removal by name and inventory.

## Environment requirements

**Decided:**

- Linux is the reference and verification environment. macOS is a target and is described as unverified until validated. WSL2 and native Windows are out of scope.
- An ordinary user with `/bin/sh`, a plain-text editor, and `env`, `pwd`, `ls`, `mkdir`, `cat`, `printf`, `cp`, `cmp`, `rm`, `rmdir`, `test`, `chmod`, `od`, and `sh`.
- No package installation, administrator access, network, Git, or Docker for the learner.

**Unverified:** which shell provides `/bin/sh` on supported macOS versions and how its messages and statuses compare; `od -c` readability on both platforms; editor-specific behavior (backup files, default modes, line endings).

## Safety model

**Design:**

- **Scope.** All writes stay under one fresh lab root recorded by its physical path. Scripts use relative paths and run from a verified directory. The label rule stops the learner's scripts from leaving their target directory through `/` or `..`.
- **No destructive automation.** No script contains `rm`, recursive options, or `sudo`. The only permission change is `chmod u+x` on named lab scripts.
- **One deliberate overwrite.** Step 3 overwrites only `saved/noclobber-probe.txt`, created for that purpose, to show that `set -C` is not inherited. The challenge draft overwrites only the synthetic team entry, whose saved copy is verified before the run, and the learner restores it.
- **Contained configuration.** The lab runs in a child shell with `ENV` and `HISTFILE` empty. No profile, `PATH`, mount, or global setting is changed. No file is sourced.
- **Defective code is bounded by procedure, not by design.** The draft runs only with supplied inputs from the verified directory; the module says why.
- **Stop rules.** As in the prerequisite: stop on an unexpected status, a `STOP` line, or an unfamiliar file. Never bypass `set -C` to make a step succeed.

## Cleanup strategy

**Design.** Guided lab: the fixed inventory is removed with individual `rm -i` commands and `rmdir`, followed by the prerequisite's guarded final helper. Editor backup files are identified by name before removal; unidentified files stop cleanup. Challenge: the learner writes an inventory (supplied, created by the draft, created by their script) before removal, then removes each file individually and the directories with `rmdir`. No recursive removal is needed; the module does not use the Git module's exception.

## Validation matrix proposed for M4-D.3

**Design.** This matrix is the plan as written in M4-D.2; every case was executed in M4-D.3, with the results recorded under [Linux L1 results](#linux-l1-results-m4-d3). Conventions follow the [Foundations validation matrix](../validation/foundations-validation-matrix.md) (`G` guided, `C` challenge, `P` probe) and evidence follows the [evidence template](../validation/foundations-evidence-template.md) and the [execution safety checklist](../validation/foundations-execution-safety-checklist.md), in the existing [Linux L1 environment](../validation/foundations-linux-environment.md) (Ubuntu 24.04, `/bin/sh` is `dash`). Bash in POSIX mode is invoked explicitly (`bash --posix ./script` or `bash --posix -c '…'`); `./script` always uses `/bin/sh`. The availability of `bash` in the image is expected and must be recorded in the run header. No new infrastructure is required.

Shells column: `dash` = `/bin/sh` in L1; `both` = `dash` and `bash --posix`. Evidence codes: `T` transcript, `S` directory state, `C` content, `M` mode, `X` exit status, `B` bytes (`od -c`).

| ID | Covers | Shells | Expected mechanical result | Evidence | Objective |
| --- | --- | --- | --- | --- | --- |
| SSA-G01 | Step 1 setup, verbatim | dash | Root path and `drwx------` | T, M | O5 |
| SSA-G02 | Step 2 layout | dash | Three directories | S | — |
| SSA-G03 | Step 3 inheritance and noclobber probes, verbatim | dash | Values and statuses as in the step-3 checkpoints; probe ends as `child write` | T, X, C | O2 |
| SSA-G04 | Step 4, `hello.sh` written from the listing | dash | `0`, `126`, `127`, then `0`; owner `x` added; no `\r` | T, X, M, B | O1 |
| SSA-G05 | Step 5 CR LF fixture | dash | `\r  \n` per line; direct run nonzero; `sh` run status recorded | B, X, T | O1, O5 |
| SSA-G06 | Step 6 arguments and controlled globbing | dash | Outputs as in the step-6 expected result | T | O2 |
| SSA-G07 | Step 7 `make-handoff.sh` from the listing, byte-compared with the module listing | dash | File identical to the listing | C | O3, O4 |
| SSA-G08 | Step 8 refusals and stderr | dash | Six `2`s; `handoffs` empty before and after; message visible with `>/dev/null` | X, S, T | O3 |
| SSA-G09 | Step 9 create, rerun, leftover | dash | `0`, `1`, `cmp` `0`; `interrupted` → `1` and empty | X, S, C | O4 |
| SSA-G10 | Step 10 `set -e` demo and explicit check | dash | Demo `0` with lines 8, 11 (`[]`), `completed`; explicit check `1` | T, X | O4 |
| SSA-G11 | Resume route from a recorded path | dash | Resumed root matches; no writes | T, S | O5 |
| SSA-G12 | Guided cleanup, verbatim, after SSA-C08 | dash | Each `rm -i` confirmed; `rmdir` succeeds; final helper prints `Lab directory removed.`; root absent | T, S | O5 |
| SSA-P01 | Missing and invalid arguments: none, two, `''`, `../escape`, `-x`, `.hidden`, `.`, `..` | both | `2` each; no entry created anywhere under the lab | X, S | O3 |
| SSA-P02 | Quoted argument containing spaces creates one directory | both | `handoffs/release notes/notes.txt` exists with two lines | S, C | O2 |
| SSA-P03 | Controlled pathname expansion in a synthetic fixture directory containing `a.txt` and `b.txt` | both | Unquoted `*.txt` expands to both names; quoted stays literal; no file changes | T, S | O2 |
| SSA-P04 | Environment: unexported, exported, one-command assignment, child change | both | As in step 3 | T | O2 |
| SSA-P05 | Existing destination: `mkdir` without `-p` on an existing name and on a missing parent | both | Nonzero; nothing created | X, S | O4 |
| SSA-P06 | Repeated execution, three runs with the same label | both | `0`, `1`, `1`; `cmp` `0` after each refusal | X, C | O4 |
| SSA-P07 | Partial artifact: pre-created empty directory and pre-created directory containing a file | both | `1`; contents unchanged | X, S | O4 |
| SSA-P08 | Script-local noclobber: script without `set -C` overwrites a probe; script with it is refused; refusal statuses recorded per shell | both | Overwrite vs refusal as described; statuses recorded, not asserted equal | X, C | O4 |
| SSA-P09 | `set -e` positions: `if`, non-final `&&`, `!`, `export` substitution, misspelled variable | both | Script continues in every position; final status `0` | T, X | O4 |
| SSA-P10 | Permission and lookup: `126`, `127` | both | Values match POSIX; messages recorded | X, T | O1 |
| SSA-P11 | CR LF direct and `sh` runs | both | Statuses and messages recorded per shell; divergence documented, not asserted | X, T, B | O1 |
| SSA-P12 | Shell-produced status: syntax error in a copy of `make-handoff.sh` with an unclosed `if` | both | Nonzero status chosen by the shell, recorded; demonstrates that `2` alone is not evidence of validation | X, T | O3 |
| SSA-P13 | Redirection failure inside `make-handoff.sh`, in a synthetic fixture: run the script with an inherited `umask 0277`, so that `mkdir` creates the label directory without owner write permission and `printf … > notes.txt` fails | both | Script exits `1` with its own message; the empty label directory remains as a partial artifact; a rerun with the normal mask returns `1` and leaves it unchanged | X, S, M | O3, O4 |
| SSA-C01 | Challenge setup, verbatim | dash | Files as in the layout; saved copy `cmp` `0` | S, C | — |
| SSA-C02 | Draft with the four supplied labels from `challenge/` | both | As in the expansion table: all `0`; one copy created; team entry replaced | T, X, S, C | O5 |
| SSA-C03 | Restoration of the supplied state | dash | `archive/` contains only `ops-review.txt`; `cmp` `0` | S, C | O5 |
| SSA-C04 | Reference solution R-SSA-1, seven-row table | both | `2`, `2`, `0`, `0`, `1`, `1`, `1`; refused runs create nothing | X, S | O3, O4 |
| SSA-C05 | Post-table integrity | dash | Team entry `cmp` `0` with saved copy; three notes unchanged; new entries `cmp` `0` with sources | C | O4 |
| SSA-C06 | Reference solution static check | — | No `rm`, no Bash-specific syntax, no absolute path | R | O3, O4 |
| SSA-C07 | Failed copy in the reference solution: `archive` made non-writable (`chmod u-w`) in a synthetic fixture copy | both | Redirection refused; `1` with the script's message; no entry created; no `0` | X, S | O4 |
| SSA-C08 | Challenge cleanup by inventory | dash | Every file removed individually; directories removed with `rmdir` | T, S | O5 |

SSA-P03, SSA-P13, and SSA-C07 use purpose-built synthetic fixtures outside any learner lab, with containment verified before the case, as the [execution safety checklist](../validation/foundations-execution-safety-checklist.md) requires. Permission-based failures do not occur for a privileged user; the cases run as the image's ordinary account, and their fixtures restore owner write permission (`chmod u+w`) before their cleanup.

**Objective-to-evidence mapping (mechanical):** O1 — G04, G05, P10, P11; O2 — G03, G06, P02, P03, P04, C02; O3 — G07, G08, P01, P12, P13, C04; O4 — G09, G10, P05–P09, P13, C04, C05, C07; O5 — G01, G05, G11, G12, C02, C03, C08.

**Human assessment, kept separate:** the predictions, explanations of each draft defect, the overwrite decision and its justification, the answers to Q1–Q9, and the reasoning in each completion-criteria row cannot be established by execution. A reference execution shows only that the commands behave as described. A learner pilot (at least one person who completed only the prerequisite) is recorded as review, not as technical verification.

### Reference solution R-SSA-1

For validators and reviewers; not part of the learner-facing module. Other correct solutions are acceptable.

```sh
#!/bin/sh
# archive-note-safe.sh: reference solution R-SSA-1.
# Exit status: 0 archived and verified, 1 refused or failed, 2 invalid invocation.
set -C

if test "$#" -ne 1; then
  printf '%s\n' 'usage: archive-note-safe.sh LABEL' >&2
  exit 2
fi

label=$1

case "$label" in
  '' | */* | -* | .*)
    printf '%s\n' "archive-note-safe.sh: invalid label: [$label]" >&2
    exit 2
    ;;
esac

note_file="./notes/$label.txt"
archive_file="./archive/$label.txt"

if ! test -f "$note_file"; then
  printf '%s\n' "archive-note-safe.sh: no reviewed note: $note_file" >&2
  exit 1
fi

if test -e "$archive_file"; then
  printf '%s\n' "archive-note-safe.sh: refused: $archive_file already exists" >&2
  exit 1
fi

if ! cat "$note_file" > "$archive_file"; then
  printf '%s\n' "archive-note-safe.sh: copy failed; inspect $archive_file" >&2
  exit 1
fi

if ! cmp "$note_file" "$archive_file"; then
  printf '%s\n' "archive-note-safe.sh: $archive_file does not match $note_file" >&2
  exit 1
fi

printf '%s\n' "archived and verified: $archive_file"
exit 0
```

The explicit `test -e` gives a clear refusal message; `set -C` refuses the redirection if an entry appears between the check and the write. Neither is presented as race-proof. If the redirection creates the file and `cat` then fails, the partial file stays and a rerun refuses it.

### Authoring sanity check (not evidence)

During authoring, the guided scripts, the draft with its four supplied labels, and R-SSA-1 were run once in a disposable scratch directory on a macOS workstation under `dash` and Bash 3.2 in POSIX mode, to catch authoring mistakes. The results matched the expectations above. This is **not** reference-environment evidence, uses BSD utilities rather than GNU, and is not cited by the module. In that check, the CR LF direct run reported "not found" with `127` under `dash` and "bad interpreter" with `126` under Bash 3.2, and a noclobber refusal returned `2` under `dash` and `1` under Bash. The Linux L1 results below supersede it for Linux.

### Linux L1 results (M4-D.3)

All 33 cases above and two supplemental cases (SSA-S01, cleanup with an editor-backup file and an unidentified file; SSA-S02, `mkdir` without `-p` is not containment) **passed** on 2026-12-08. The executed module revision was `58c6dae6…4591c54a`. The runs used the approved L1 model and a maintainer-approved variant without `noexec` on the home directory. The [Linux L1 closure report](../validation/shell-script-automation-linux-l1-closure.md) records the results, the shell-specific observations, and three prose corrections to the module. Observed on Linux:

- GNU `cp` for `release notes`: `cp: target 'notes.txt': No such file or directory`, nothing copied.
- CR LF direct run: `127` in both `dash` ("not found") and Bash 5.2 ("cannot execute: required file not found").
- Noclobber refusal: `2` (`dash`) and `1` (Bash).
- Syntax error: `2` in both shells.
- The interactive `dash` lab shell refused the step-3 write and stayed open.
- `od -c` shows `\r  \n` as described.

### M4-D.5 consolidation

An independent curriculum and safety review (task M4-D.4, 2026-12-08) returned no blocking or high-severity finding, two medium findings, and nine low findings (F-01 to F-11). Task M4-D.5 (2026-12-09) resolved all eleven in the module's prose. No fenced block changed: the module still has 33 blocks (32 `sh`, 1 `text`) that are byte for byte identical, in order, to the executed revision, and R-SSA-1 above is unchanged. The [Linux L1 closure report](../validation/shell-script-automation-linux-l1-closure.md#consolidation-and-targeted-validation-m4-d5) records the revision chain and the evidence.

Design consequences of the consolidation:

- **The challenge setup is run once.** Its blocks are not safe to repeat after the draft has run, because the `cp -i` line offers to replace the saved comparison copy. The module now says so before the setup blocks and adds a route, *Resume an interrupted challenge*, that inspects the existing state, judges the saved copy by its content (the four supplied lines) rather than by `cmp` alone, restores through task 2 when the copy is trustworthy, and otherwise stops the attempt, cleans up by inventory, and recreates the challenge. No block and no helper was added. Supplementary case SSA-S03 exercised this route.
- **Task 3 is a justification, not a decision.** The team rule and the contract already require refusal. The learner explains the risk, justifies the refusal, and proposes an alternative that keeps the existing entry.
- **O1 on a filesystem that forbids execution.** The recorded `126` that remains after `chmod u+x`, the explanation of the restriction, and the `sh ./...` runs are accepted evidence. O1 itself is unchanged.
- **O2 wording** now names the non-inheritance of shell options, which its pass criterion already required.
- **Containment wording.** The module states that `mkdir` without `-p`, `set -C`, and the label rule do not confine a script, and that the step-8 runs stay inside the lab only under the documented starting state, working directory, inputs, and a correctly transcribed script. The learner prints and checks `make-handoff.sh` with `cat` before its first run.
- **Terminology and stopping.** "Partial artifact" is used throughout for what a failed operation leaves. The Prerequisites section defines an expected failure, a printed `STOP` line, and an instruction to stop, and notes that diagnostics vary by implementation, version, and locale.
- **Suggested pause point** after guided step 6, using the existing resume route. It is optional and adds no step.

`assessmentRevision` stays `1`: the competency has not been released, and no objective or substantive requirement changed.

**Possible future improvements, only if learner evidence supports them:** removing the `!` case from the `set -e` demonstration; line-number markers on every line of that demonstration; a reference variant that copies with `cp`; guidance on choosing and using a text editor; restructuring the guided steps. None is planned.

## Remaining unverified claims

- Editor behaviors (backup files, modes, line-ending defaults): described generally; only a synthetic backup-style file was used.
- Everything on macOS, WSL, other Linux environments, and any learner's understanding, diagnosis, decisions, or completion time.
- The final module revision as a whole: its blocks are identical to the executed revision, but it was not run again from start to finish. Only the interrupted-challenge route was exercised afterwards (SSA-S03).
- A learner-style challenge solution that copies with `cp`. R-SSA-1 copies with `cat` and a redirection and tests the source with `test -f`; the module teaches `cp` and `test -e`, so the reference solution uses constructs that are not all taught directly to the learner.
- Concurrent or hostile filesystem changes, and `noexec` anywhere other than the container's temporary filesystem.

## Open design decisions

None remain open. The editor policy, `case` validation, POSIX edition, and the other planning questions were resolved as recorded under [Accepted implementation decisions](#accepted-implementation-decisions). Module length was reviewed against the guide's cognitive-load section: setup and cleanup reuse the prerequisite's patterns, supplied fixtures are labeled as lab infrastructure, and the `set -e` treatment omits functions and pipelines.

## Localization considerations

**Decided**, within the existing [localization overlay contract](../curriculum-contract.md#localization-overlay-contract) and [ADR 0001](../adr/0001-curriculum-localization-overlays.md):

- No translation exists for this competency (decision D7). A missing translation is valid and counted as coverage only.
- Fenced code is byte-identical in any future translation, so every script, message, and `STOP` line stays in English; the module says so before the first fixture.
- Literals the learner types or compares are in fenced or inline code, not in prose.
- "Safe to rerun", "idempotent", "partial artifact", and "lab infrastructure" are defined once and used consistently.
- Headings that are linked to are unique, as required for positional anchor mapping.
