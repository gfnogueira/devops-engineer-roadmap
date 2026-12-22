# Safe Shell Script Automation — Linux L1 Validation Closure Report

**Status: Linux L1 validation complete with documented limitations.** All 33 planned `SSA` cases of the [validation matrix in the specification](../specifications/shell-script-automation.md#validation-matrix-proposed-for-m4-d3) were executed in task M4-D.3 on 2026-12-08, together with two supplemental cases. Every case passed: 35 `PASSED`, 0 `FAILED`, 0 `BLOCKED`, 0 not executed. This report summarizes external evidence. It does not validate the module on other platforms, and it does not show that any learner understands the material.

A later consolidation (task M4-D.5, 2026-12-09) is recorded additively under [Consolidation and targeted validation (M4-D.5)](#consolidation-and-targeted-validation-m4-d5). It changes none of the results below, and the module file now in the repository is the final editorial successor named there.

## Executive summary

- **Scope.** The candidate [Safe Shell Script Automation module](../modules/shell-script-automation.md) was exercised block by block in disposable Linux containers. The guided lab ran through a real pseudo-terminal with `dash` as the lab shell. Shell comparison probes invoked `dash` and `bash --posix` explicitly.
- **Result.** 4 counted runs with 373 checks, all passing: 2 end-to-end laboratory runs (94 and 87 checks) and 2 probe runs (96 checks each). Two harness defects were found and corrected. Their attempts are preserved (see [Harness attempts](#harness-attempts)), and no counted result depends on them.
- **What this establishes.** In this image, on this architecture, the module's documented commands behaved as the module states. The reference challenge solution met every mechanical criterion. The supplied failure scenarios produced the intended evidence, and the cleanup procedures worked, including the documented refusal and stop paths.
- **What it does not establish.** That a beginner understands the concepts, diagnoses the draft independently, or makes the right decision without help. It also says nothing about completion time, macOS, WSL, other Linux environments, or real editors. See [Not verified](#not-verified).
- **Corrections.** Three prose corrections followed from the evidence. No command, objective, or completion criterion changed. See [Corrections](#corrections).

## Executed revision

| Item | Value |
| --- | --- |
| Executed module revision | SHA-256 `58c6dae6dc5fa1e0d4fde7f7f67360fd04fe87016675cee9d28c6b8a4591c54a`, recorded and asserted by every counted run |
| Fenced blocks | 33 blocks; SHA-256 of the ordered list of block hashes `a923437b5f975892d43a74adb47458b320a9707595e01911366a15f947185147`; each block's hash was asserted by the driver before use |
| Specification revision (reference solution R-SSA-1) | SHA-256 `635a9e9373cc2647c89fce8f179e0acc45bfae268ff7d963beccb20791f6aa18`; R-SSA-1 block hash prefix `068211a61f0f33ca` |
| Competency record | `shell-script-automation.json` SHA-256 `c1c0b08f4c4d1269157b6a575e799cd8b6b7e03ec3438b812de83d692768e345`, `assessmentRevision` 1 |
| Repository state | Uncommitted candidate on top of `a4f18ef23ec96f44e300f748160c40e6eb308d82`; the Git commit alone does not identify it |

### Revision binding

- **Executed:** module SHA-256 `58c6dae6dc5fa1e0d4fde7f7f67360fd04fe87016675cee9d28c6b8a4591c54a`.
- **Editorial successor (not executed):** module SHA-256 `70c93853fd5c5f4d238ab6af1b2ea10b2bdd3e5caf1d0d3303812ba9070d3623`. It contains the prose [corrections](#corrections) and the updated verification status. Its 33 fenced blocks are byte-identical, in order, to those of the executed revision; this was checked by comparing every block's hash.
- **Later revisions (M4-D.5):** two further editorial successors exist. Their hashes and status are listed in the [revision chain](#revision-chain).

## Environment

| Item | Value |
| --- | --- |
| Image tag | `foundations-lab-l1:ubuntu24.04-git2.43` |
| Image ID | `sha256:922a342b0606fe9a4036e7062ee97e39c79597814a0f91addab3abd9e02e1d38`, unchanged and started by ID with `--pull=never` |
| Base | Ubuntu 24.04.5 LTS (arm64), as in the [Linux environment record](foundations-linux-environment.md) |
| Definition | [`environment/linux-l1.Dockerfile`](environment/linux-l1.Dockerfile), unchanged |
| Architecture and runtime | aarch64; Linux `7.0.14-linuxkit` in a Docker Desktop VM; Docker Engine 29.9.1 |
| Shells | `/bin/sh` → `/usr/bin/dash` (dash 0.5.12-6ubuntu5); GNU bash 5.2.21 (`bash --posix` for comparison); the outer terminal shell of the pty runs was bash, and the lab shell was dash started by the module's `env ENV= HISTFILE= /bin/sh` |
| Utilities | GNU coreutils 9.4, GNU diffutils 3.10 |
| Identity | uid 1000, gid 1000 (`ubuntu`), not root |
| Controlled variables | `LC_ALL=C`, `TZ=UTC`, `HOME=/home/ubuntu`; the pty sessions add `HISTFILE=/dev/null` and `PS1='$ '` to the outer shell only |

**Isolation, checked with `docker inspect` and from inside every container:** `--network none` (loopback only, no routes); all capabilities dropped, effective and permitted sets `0`; `no-new-privileges` (`NoNewPrivs: 1`); default seccomp filter (`Seccomp: 2`); not privileged; read-only root filesystem; no bind mounts, volumes, or devices; no container socket; 256 MiB memory without swap, 1 CPU, 64 processes. The only writable location is a 64 MiB tmpfs at `/home/ubuntu` (mode `0700`, `nosuid,nodev`).

**Two variants (maintainer decision, 2026-12-08).**

- **Approved:** the L1 model unchanged, with the home tmpfs mounted `noexec`. Direct execution of any lab file fails with `126` here. The module's documented `noexec` route (`sh ./bin/...`) was followed, and the substitution is recorded as such.
- **Exec-home:** identical in every respect, except that the home tmpfs is mounted without `noexec`. It was used to observe direct execution, the `#!` line, and the interpreter failure. Because `noexec` does not prevent `sh ./file`, removing it grants no capability the lab did not already have.

Neither variant needs any other change to the environment.

## Execution coverage

`A` = approved variant, `X` = exec-home variant. "Both shells" means each case was invoked separately with `dash` and with `bash --posix`.

| Case | Covers | Result | Runs | Notes |
| --- | --- | --- | --- | --- |
| SSA-G01 | Lab shell, setup | PASSED | A, X | Lab shell confirmed as dash with empty `ENV`/`HISTFILE`; root `drwx------`; umask `0077`; noclobber on |
| SSA-G02 | Layout | PASSED | A, X | Exactly `bin`, `handoffs`, `saved`, mode 700 |
| SSA-G03 | Inheritance, noclobber probe | PASSED | A, X | Outputs exactly as the checkpoints; lab shell refused with `2` (dash) and stayed open; child overwrote with `0`; guarded child refused with `2` |
| SSA-G04 | Editor file, three invocations, `chmod` | PASSED | A, X | `0`, `126`, `127`; editor-created mode `-rw-r--r--` → `-rwxr--r--`; LF only. Direct run after `chmod`: `0` (X), `126` with "Permission denied" (A, the documented `noexec` path) |
| SSA-G05 | CR LF fixture | PASSED | A, X | `\r  \n` on both lines; explicit `sh` run printed `crlf demo` with `0`. Direct run: dash "not found" `127` (X); `126` "Permission denied" (A, `noexec`) |
| SSA-G06 | Arguments, controlled globbing | PASSED | A, X | Output exactly as the expected result, including `[bin] [handoffs] [saved]` |
| SSA-G07 | `make-handoff.sh` from the listing | PASSED | A, X | Bytes equal the listing; mode 744 after `chmod` |
| SSA-G08 | Refusals, standard error | PASSED | A, X | Six `2`s with the expected messages; no change anywhere under home; usage still visible with `>/dev/null` |
| SSA-G09 | Create, rerun, leftover | PASSED | A, X | `0`, then `1` from `mkdir` ("File exists"); `cmp` `0`; hand-made `interrupted` refused with `1` and left empty |
| SSA-G10 | `set -e` demonstration, explicit check | PASSED | A, X | Three failed reads, lines 8 and 11 (`[]`), `completed`, status `0`; explicit check `1` with its message |
| SSA-G11 | Resume | PASSED | A, X | Lab shell closed, new child shell, restoration block with the placeholder replaced; root, mode, umask, noclobber restored; nothing written |
| SSA-G12 | Guided cleanup | PASSED | X (complete); A (with SSA-S01) | Each `rm -i` prompt named exactly its target; final helper printed `Lab directory removed.`; home equal to its pre-lab state, sentinel unchanged |
| SSA-P01 | Invalid invocations | PASSED | A, X; both shells | None, two, `''`, `../escape`, `-x`, `.hidden`, `.`, `..`: status `2`, standard output empty, exact message on standard error, no change |
| SSA-P02 | Spaced label | PASSED | A, X; both shells | One directory, exact notes |
| SSA-P03 | Controlled pathname expansion | PASSED | A, X; both shells | Unquoted `*.txt` → `[a.txt] [b.txt]`; quoted stays literal; unmatched pattern stays literal; no file changed |
| SSA-P04 | Environment | PASSED | A, X; both shells as parent | Same six lines as in the lab |
| SSA-P05 | `mkdir` without `-p` | PASSED | A, X; both shells | Existing name and missing parent refused; script without `./handoffs` refused with `1` |
| SSA-P06 | Repeated execution | PASSED | A, X; both shells | `0`, `1`, `1`; notes bytes, inode, and mode unchanged after each refusal |
| SSA-P07 | Partial artifacts | PASSED | A, X; both shells | Empty leftover and leftover with content both refused with `1`; nothing changed |
| SSA-P08 | Script-local noclobber | PASSED | A, X; both shells | `set -C` in the parent is not inherited (child overwrote); a script's own `set -C` refused (in-script status dash `2`, bash `1`), and the script continued |
| SSA-P09 | `set -e` positions | PASSED | A, X; both shells | Identical output in both shells; explicit check `1` |
| SSA-P10 | `126` and `127` | PASSED | A, X; both shells | `126` without `x`, `127` for a name without `/`; with `x`, `0` (X) or `126` (A, `noexec`) |
| SSA-P11 | CR LF | PASSED | A, X; both shells | Direct run (X): dash "not found" `127`; bash "cannot execute: required file not found" `127`. Explicit runs printed `crlf demo` + CR with `0`. (A): `126` "Permission denied" |
| SSA-P12 | Syntax error | PASSED | A, X; both shells | Status `2` in both shells; dash "Syntax error: end of file unexpected (expecting "fi")", bash "syntax error: unexpected end of file"; nothing created |
| SSA-P13 | Write failure | PASSED | A, X; both shells | Under inherited `umask 0277`, `mkdir` created `dr-x------` and the write failed ("Permission denied"); script `1` with its own message; empty leftover kept; rerun `1`, nothing repaired; unrelated file unchanged |
| SSA-C01 | Challenge setup | PASSED | A, X (interactive); both shells (non-interactive) | Exact inventory and bytes; saved copy `cmp` `0`; no `notes.txt`; no pattern characters in the four labels |
| SSA-C02 | Draft with the four labels | PASSED | A, X (`sh`); both shells | See [Independent challenge](#independent-challenge) |
| SSA-C03 | Restoration | PASSED | A, X (`rm -i`, `cp -i`); both shells | Archive back to its supplied state, verified by hash and listing |
| SSA-C04 | Reference solution, seven runs | PASSED | A, X (`sh`); both shells | `2, 2, 0, 0, 1, 1, 1`; refused runs changed nothing; every `0` printed only after `cmp` |
| SSA-C05 | Post-table integrity | PASSED | A, X; both shells | Team entry identical (bytes, inode, mode) to the restored state; notes and saved copy unchanged |
| SSA-C06 | Static check of R-SSA-1 | PASSED | host | No removal command, no Bash-only syntax, no absolute path, paths `./notes` and `./archive` only, `set -C`, success message after the `cmp` check |
| SSA-C07 | Failed copy | PASSED | A, X; both shells | Non-writable `archive`: redirection refused, `1`, "copy failed" message, no entry, no `0` |
| SSA-C08 | Challenge cleanup by inventory | PASSED | A, X | Inventory listed first; nine `rm -i` removals each removed exactly one file; directories removed with `rmdir` |
| SSA-S01 (supplemental) | Cleanup with an editor-backup file and an unidentified file | PASSED | A | See [Cleanup and recovery](#cleanup-and-recovery) |
| SSA-S02 (supplemental) | `mkdir` without `-p` is not containment | PASSED | A, X; both shells | In a directory outside any lab that contains a `handoffs` directory, `make-handoff.sh` created its output there with `0` |

The two supplemental cases were added because the matrix did not cover two module claims: what cleanup does with unexpected files, and whether `mkdir` without `-p` protects a script run from the wrong directory. SSA-S02 led to a correction.

## Guided laboratory

The lab followed the module's order without repairs by the harness. Each fenced block was sent byte for byte from the pinned revision, and every block hash was asserted. Learner actions named only in prose were sent from exact allow-lists:
- `pwd -P`;
- `exit` for the simulated interruption;
- removal of an identified leftover.

The three scripts the learner writes in an editor were written by a separate process from the exact listings. That process uses the default umask `022`, so the files got mode `-rw-r--r--`, which is what the module says a graphical editor may produce. No interactive editor was used.

In the approved variant, the module's documented route for a filesystem that forbids execution was applied: `./bin/make-handoff.sh` became `sh ./bin/make-handoff.sh` in four blocks. The `126` that triggers this route was observed first, in G04.

## Shell compatibility

| Behavior | dash 0.5.12 | bash 5.2 `--posix` | Module claim |
| --- | --- | --- | --- |
| Not executable (`126`) | "Permission denied" | "Permission denied" | Holds |
| Name without `/` (`127`) | "not found" | "command not found" | Holds |
| CR LF direct run | "not found", `127` | "cannot execute: required file not found", `127` | Holds after correction 1 |
| Explicit run of CR LF file | `0`, output ends with CR | `0`, output ends with CR | Holds |
| Noclobber refusal status | `2` | `1` | "differs between shells": holds |
| Syntax error status | `2` | `2` | "often `2`": holds |
| `set -e` positions | identical | identical | Holds |
| Environment and assignments | identical | identical | Holds |
| Splitting and globbing | identical | identical | Holds |
| Draft and reference solution | identical statuses and effects | identical statuses and effects | Holds |

Direct execution with `./script` always used the `#!/bin/sh` line, so `dash` was the interpreter. A Bash compatibility result is reported only where `bash --posix` was named explicitly as the interpreter or as the parent shell.

## Independent challenge

Before the draft ran, the driver checked four things: the physical challenge directory, the exact supplied inventory and bytes, that the team entry equals its saved copy, and that neither `notes.txt` nor any pattern character could affect expansion. Only the four supplied labels were used. No traversal or pattern input was given to the draft.

| Label | Observed (both shells, both variants) |
| --- | --- |
| `release` | `archived release`, `archive-note.sh: done`, status `0`; one copy created |
| `release notes` | `cp: target 'notes.txt': No such file or directory`; no copy; `printf` after `&&` not run; `done`; status `0` |
| `missing` | `cp: cannot stat './notes/missing.txt': No such file or directory`; nothing created; `done`; status `0` |
| `ops-review` | `archived ops-review`, `done`, status `0`; team entry silently replaced in place (same inode), `cmp` with the saved copy `1` |

The final `0` came from the unconditional `printf` in every case. `set -e` did not stop the script, because each failing `cp` was a non-final command of its `&&` list. After the restoration, the reference solution R-SSA-1 produced `2, 2, 0, 0, 1, 1, 1`. Both `0` runs printed their success message only after `cmp` succeeded, and the archived copies equal their sources. The team entry's bytes, inode, and mode stayed identical to the restored state throughout.

These runs used a reference solution. They show that the challenge's mechanical criteria can be met. They do not show a learner's diagnosis, decision, or reasoning.

## Existing content, partial artifacts, and write failures

- **Preservation** was checked by SHA-256, inode, and mode, not by file names or statuses: the guided rerun (G09, P06), leftovers (P07), the team entry (C02–C05), and unrelated synthetic files (P13, the home sentinel).
- **Partial artifacts:** an empty hand-made directory, a directory with content, and a real write failure (P13) were all refused on rerun with `1` and left unchanged. Refusal is not repair, and the script is not idempotent; the module states both.
- **P13** produced a real failure. The inherited `umask 0277` made `mkdir` create a directory without owner write permission, as an ordinary user, so the redirection failed with "Permission denied". The script reported its own message with status `1`, never `0`. No command was replaced by a stub.

## Cleanup and recovery

- **G12 (exec-home):** the documented removals, then the final helper; home returned to its exact pre-lab state.
- **SSA-S01 (approved):** two synthetic files were placed before cleanup. They are validator fixtures, not editor output.
  - A backup-style file, `make-handoff.sh~`, was listed by the verification block and removed by its exact name.
  - An unidentified file inside `handoffs/interrupted` made `rmdir` fail with "Directory not empty". Exactly as the module states, `rmdir` still removed the other named directories (`release notes`; then `bin` and `saved`) despite its nonzero status.
  - The final helper printed `STOP: cleanup is incomplete` and kept the shell open. It had already moved to the parent directory, which the module's failure guidance covers (`pwd -P`).
  - The validator then re-entered the verified lab root, inspected the leftover, identified it as its own fixture, and removed it by name. The retried helper then succeeded.
- No recursive or wildcard removal was used, and every removal named one target.

## Corrections

All three are prose corrections in the module. No fenced block changed.

1. **CR LF diagnostics.** The module said that shells may report "bad interpreter" with `126`. On Linux L1, both `dash` and Bash 5.2 reported the script itself as not found, with `127`. The text now names both forms ("not found" or "required file not found", often `127`; "bad interpreter", often `126`) without promising either.
2. **`noexec` in step 5.** In the approved variant, the direct CR LF run fails with the permission error `126` and cannot show the interpreter failure. Step 5 now says so and points to the `od -c` evidence.
3. **Working directory is not contained by `mkdir`.** SSA-S02 showed that `make-handoff.sh` writes in any directory that has a `handoffs` subdirectory. The Core Concepts and step 7 text now state that `mkdir` without `-p` only stops a run from a directory *without* `./handoffs`, and that checking the location remains the learner's responsibility. Step 8 now ties its containment statement to running from the verified lab root.

These corrections change no objective, completion criterion, or assessment revision. The evidence above was obtained against the executed revision. The corrected wording describes the same commands.

## Objective-to-evidence coverage (mechanical only)

| Objective | Mechanical evidence |
| --- | --- |
| O1 — Run | G04, G05, P10, P11 |
| O2 — Parameterize | G03, G06, P02, P03, P04, C02 |
| O3 — Validate and report | G07, G08, P01, P12, P13, C04, C06 |
| O4 — Protect and rerun | G09, G10, P05–P09, P13, C04, C05, C07, S02 |
| O5 — Diagnose and clean up | G01, G05, G11, G12, C02, C03, C08, S01 |

The predictions, explanations, overwrite decision, answers to Q1–Q9, and the reasoning in each completion-criteria row are human learning outcomes. They were **not assessed**.

## Not verified

- Learner understanding, independent diagnosis, decision making, and completion time; no learner pilot has taken place.
- macOS, WSL, other Linux distributions, other `dash`, Bash, or coreutils versions, and other architectures.
- Real editors: their line-ending and quote settings, their file modes, and their backup or swap files. S01 used a synthetic backup-style file.
- The `noexec` route was observed only in a container tmpfs, not on a learner's mounted filesystem.
- Concurrent or hostile filesystem changes, symbolic links planted in the lab, and the atomicity of noclobber. The module makes no claim about these.
- A person typing at a real terminal, including mistyped here-documents.

## Cognitive-load observations for review (M4-D.4)

These are observations, not changes:
- the guided lab has eleven steps and six scripts or fixtures;
- step 3 combines three ideas (export, one-command assignment, option inheritance);
- step 10 demonstrates five `set -e` situations in one script;
- the challenge has six tasks plus a restoration step.

A learner pilot should check whether these are manageable for the target audience.

## Harness attempts

| Attempt | Outcome | Classification |
| --- | --- | --- |
| Probes, exec-home, attempt 1 | Stopped in C02 under `dash` after 35 passing checks: a Python attribute error in the driver | Harness defect; not counted; container removed |
| C06 static check, attempt 1 | One check reported false: it located the success text in the script's header comment instead of its `printf` line, and a second check was vacuous | Harness defect; not counted; corrected in attempt 2 |

Counted runs: end-to-end approved (94 checks), end-to-end exec-home (87), probes exec-home attempt 2 (96), probes approved (96), and C06 attempt 2 (6 static checks). The fenced blocks executed were the same in every attempt.

## Consolidation and targeted validation (M4-D.5)

Added on 2026-12-09. This section is additive. The sections above record task M4-D.3 as it was executed; apart from two pointers to this section, they are unchanged, and no historical case result was modified.

### Independent review and remediation

An independent curriculum and safety review of the candidate (task M4-D.4, 2026-12-08) recomputed the block hashes and the case and check counts from the private evidence and confirmed them. It returned no blocking and no high-severity finding, two medium findings, and nine low findings. All eleven were resolved in the module's prose in task M4-D.5. No fenced block changed.

| Finding | Severity | Remediation in the module |
| --- | --- | --- |
| F-01 | Medium | The challenge setup is marked "run this setup once", with a check before it. A new subsection, *Resume an interrupted challenge*, tells the learner to inspect first, never to recreate or replace the saved copy, to judge that copy by its content because `cmp` shows equality and not authenticity, to restore through task 2 only when the copy is trustworthy, and otherwise to stop, clean up by inventory, and recreate the challenge. The guided lab's resume table points to it. |
| F-02 | Medium | Core Concepts now define command substitution, relate it to the prerequisite's `lab_root=$(pwd -P)`, explain `export name=value`, and explain why the status of such a line is not evidence that the inner command succeeded. |
| F-03 | Low | The claim that every script starts with `set -C` is replaced by an accurate statement about `make-handoff.sh`, the scripts that only print or read, and the faulty draft. Guided-lab and challenge overwrites are distinguished. |
| F-04 | Low | The status of one command, the script's final status, and errors that stop the shell are distinguished. Status `127` no longer reads as ending the script. |
| F-05 | Low | The learner prints `make-handoff.sh` with `cat` and checks `set -C`, the order of the checks, the quoting, and the two `./handoffs/` paths before the first run. The containment statement is conditional on the starting state, the working directory, the supplied inputs, and a correctly transcribed script, and it says what to do about an unexpected entry inside or outside the lab. |
| F-06 | Low | Task 3 asks the learner to justify the refusal that the team rule requires, explain the risk of overwriting, and propose an alternative that keeps the existing entry. |
| F-07 | Low | The completion criteria state the accepted O1 evidence on a filesystem that forbids execution. |
| F-08 | Low | O2 names the non-inheritance of shell options, which its pass criterion already required. |
| F-09 | Low | "Partial artifact" is used consistently; three idiomatic expressions are replaced; an expected failure, a printed `STOP` line, and an instruction to stop are defined; diagnostics are said to vary by implementation, version, and locale. |
| F-10 | Low | Cleanup after an incomplete attempt removes only what the inventory shows and distinguishes an expected missing name from an unexpected failure. |
| F-11 | Low | The challenge contract tells the learner to use only POSIX constructs taught in the module and its prerequisite, keeping the restriction on Bash-specific features. |

One optional pause point was added after guided step 6. It uses the existing resume route and adds no step or requirement.

### Revision chain

| Revision | Module SHA-256 | Status |
| --- | --- | --- |
| Executed (M4-D.3) | `58c6dae6dc5fa1e0d4fde7f7f67360fd04fe87016675cee9d28c6b8a4591c54a` | Run end to end; all results above |
| First editorial successor | `70c93853fd5c5f4d238ab6af1b2ea10b2bdd3e5caf1d0d3303812ba9070d3623` | Not executed; the three [corrections](#corrections) |
| Remediated revision | `9208bba2b4dd2710bee981a499f4601da099f1b6524880316424c13e12a01e44` | Findings F-01 to F-11 and the pause point. Pinned and asserted by both SSA-S03 runs. Not run end to end |
| Final editorial successor | `9759cbac94b539d726d9f8682246790c081144dfd79ec2ab35304e491375b6c0` | Differs from the remediated revision in one sentence of the Overview's verification status. Not executed |

All four revisions contain the same 33 fenced blocks (32 `sh` and 1 `text`), byte for byte and in the same order. The SHA-256 of the ordered list of block hashes is `a923437b5f975892d43a74adb47458b320a9707595e01911366a15f947185147` in each. This was checked by hashing every block before and after the remediation. The final revision as a whole was **not** executed from start to finish.

*Addendum (2026-12-10, uncommitted candidate of the Local Processes and Logs integration).* One sentence of the module's Next Steps section was changed to link the new [Local Processes and Logs](../modules/process-and-log-inspection.md) module, which that sentence previously described as planned. The resulting module SHA-256 is `d6a704b1577dfcccdf408a8279111b28bf588025c0f50db2f32aed2dd68d77f5`. Its 33 fenced blocks are byte-identical, in order, to those of every revision in the table, as checked by comparing each block's hash before and after the change. It is not executed. The introduction's statement that the repository file is the final editorial successor applied until this change. The table and results above are unchanged. *Second addendum (2026-12-13, consolidation of Local Processes and Logs, task M4-E.5).* The same Next Steps sentence was changed again, to say that the linked module has been run on Linux only instead of not at all. The resulting module SHA-256 is `1a4615f9d8de6ad95885db1403aa150144716b42aa93c511ef3ae2e8ae53ae96`. Its 33 fenced blocks are again byte-identical, in order, to those of every revision in the table, checked in the same way. It is not executed.

The specification changed in prose only. Its current SHA-256 is `37d83cc571d622f0af1f33af77fc5c57b59022dde5bce724308b3d4740b86be5`, and the reference solution R-SSA-1 is unchanged: block SHA-256 `068211a61f0f33ca1a5b2782af3622299b38bdd47fcfa0d10563baf182bd1d3f`. The competency record is unchanged (`c1c0b08f…`, `assessmentRevision` 1).

### Supplementary case SSA-S03: interrupted challenge

**Purpose.** To check finding F-01 and its remediation by execution: first to reproduce the original problem, then to follow the corrected instructions.

**Environment.** The same image, by the same ID, and the approved L1 isolation model described under [Environment](#environment), with the home directory mounted `noexec`; the Dockerfile and the earlier drivers are unchanged. Each run used a new container with fresh synthetic state, a real pseudo-terminal, and `dash` as the lab shell. Both containers were removed afterwards. Blocks were sent byte for byte from the remediated revision, and every block hash was asserted against the M4-D.3 inventory. The commands that the new instructions name in prose were sent from exact allow-lists.

Both runs first built the same starting point: lab setup, the challenge setup, the draft run with `release` and `ops-review`, a closed lab shell, and the documented resume route.

| Part | Run | Established | Result |
| --- | --- | --- | --- |
| S03.1 | both | The first setup creates a saved copy equal to the team's entry, both holding the four supplied lines | PASSED |
| S03.2 | both | The draft replaces the team's entry with `revision=2` content and adds `release.txt`, reporting status `0`; the saved copy is untouched | PASSED |
| S03.3 | both | After the interruption and resume, that partial state persists and nothing else changed | PASSED |
| S03.4 | reproduction | Repeating the setup line by line: `mkdir` and the four guarded writes are refused, and `cp -i` asks to replace the saved copy. Answering `n` keeps it, and the setup checkpoint fails visibly with status `1`. Answering `y` replaces it with the modified entry, and the setup checkpoint still reports `0` | PASSED (the problem is real) |
| S03.5 | both; recovery | The new check before setup shows the existing `challenge` entry. Following the corrected route, inspection changes nothing and the saved copy keeps its bytes, inode, and mode | PASSED |
| S03.6 | recovery | With a saved copy that shows the four supplied lines, task 2's restoration (`rm -i` of the draft's copy, `cp -i` from the saved copy) returns the archive to the supplied state; the saved copy and the notes are untouched | PASSED |
| S03.7 | reproduction | With the replaced saved copy, `cmp` reports `0` although the content is not the supplied original; the content rule classifies it as untrustworthy. The attempt stops, the challenge is removed by inventory, and the setup, run once, recreates the supplied state exactly | PASSED |
| S03.8 | both | Inventory cleanup removed one identified file per `rm -i`, each prompt naming exactly its target, then the directories with `rmdir`. The home directory, including the sentinel file and the guided-lab directories, equals its state before the challenge | PASSED |

One observation was recorded without being asserted: when the whole setup block was pasted again at once, the `cp -i` prompt read the next pasted line as its answer, nothing was replaced, and the status line printed `1`.

**Result.** 2 runs, 76 checks (41 in the reproduction run, 35 in the recovery run), all passing. No attempt was excluded and no harness correction was needed. The first 17 checks of each run establish the common starting point and are therefore counted in both.

**What this does not establish.** A script followed the instructions. This does not show that a learner notices the existing directory, judges the saved copy correctly, or understands why `cmp` is not enough. It covers one interruption point, after the draft ran with two labels, in one environment.

### Validation counts

| Task | Cases | Execution checks | Static checks |
| --- | --- | --- | --- |
| M4-D.3 (unchanged) | 33 planned and 2 supplemental (SSA-S01, SSA-S02) | 373 | 6 |
| M4-D.5 (separate) | 1 supplemental (SSA-S03) | 76 | 0 |

The M4-D.5 checks are not added to the M4-D.3 totals: they were run against a different revision and for a different purpose.

### Limitations after consolidation

Everything under [Not verified](#not-verified) still applies. Stated explicitly:

- No human learner pilot has taken place; no learning outcome or completion time was measured.
- Nothing was validated on macOS or WSL, and no interactive editor was used.
- No concurrent or hostile filesystem scenario was tested.
- `noexec` was observed only in the container's temporary filesystem.
- No learner-style challenge solution that copies with `cp` was run. The reference solution R-SSA-1 copies with `cat` and a redirection and tests its source with `test -f`; the module teaches `cp` and `test -e`, so R-SSA-1 uses constructs that are not all taught directly to the learner.
- The final module revision was not executed end to end, and these results are not a claim of general POSIX portability.

Changes that the review suggested and that were deliberately not made are listed as possible future improvements in the [specification](../specifications/shell-script-automation.md#m4-d5-consolidation). They would need learner evidence first.

## Editorial successor (M5-D.1, 2026-12-15)

The sections above are unchanged, including the execution bindings and the earlier editorial successors. The Foundations editorial remediation (M5-D.1) changed this module's prose only. **This revision was not executed.** Its full-file hash differs, so evidence recorded for earlier bytes does not apply to it automatically; what carries over is executable equivalence, established by comparison only.

| Revision | Module SHA-256 | Change |
| --- | --- | --- |
| Previous current revision (commit `ae57175`) | `1a4615f9d8de6ad95885db1403aa150144716b42aa93c511ef3ae2e8ae53ae96` | See above |
| M5-D.1 editorial successor (uncommitted candidate) | `267c978686a7c28f4238df1cecb9d60bbd3adeafed2564b7223f5a2544112bae` | Prerequisites: "safety helpers" became "safety checks", and a link to the course-wide explanation of code blocks, `STOP`, and getting help in [Start Here](../start-here.md#what-stop-means). Step 1 checkpoint: "to make room" became "to free the name" |

Executable content: the 33 fenced blocks (32 `sh` and 1 `text`) are byte-identical in count, order, info string, and content to every revision in the [revision chain](#revision-chain), including the revision executed in M4-D.3; the SHA-256 of the ordered list of block hashes is `a923437b5f975892d43a74adb47458b320a9707595e01911366a15f947185147`, computed with the same convention as there. The three supplied scripts written by here-documents are unchanged. The headings are unchanged. The specification and R-SSA-1 are unchanged. The competency record, `assessmentRevision` 1, the objectives, the questions, and the completion criteria are unchanged. This comparison shows that the commands are the same; it does not show that the learner experience is unchanged, and the new explanations have not been tried by a learner. The comparison inventories are stored outside this repository in the maintainer's private evidence store, under `foundations-lab-validation/phase-m5-d1-foundations-editorial-remediation/`; earlier evidence was not modified.

## macOS run and status revision (M9-D, 2026-12-21)

The sections above are unchanged. On 2026-12-21 a script ran the guided lab, the challenge with reference solution R-SSA-1, and negative and recovery scenarios on one Mac; every check passed, with one documentation finding (SSA-MAC-1). The [macOS validation report](shell-script-automation-macos-validation.md) has the environment, the results, and the limits. That run is not equivalent to M4-D.3: it used no container and no pinned image.

| Revision | Module SHA-256 | Change |
| --- | --- | --- |
| Executed on macOS (commit `cdd5fb9`) | `267c978686a7c28f4238df1cecb9d60bbd3adeafed2564b7223f5a2544112bae` | The M5-D.1 editorial successor above, now committed |
| Status revision (curriculum 0.4.7) | `2fb4515b0ffe202dad5234d9a70d203fc3822b0370e925183f78114039a32a4f` | Verification status now describes the macOS run; the step 4 checkpoint says how `od -c` shows typographic quotes on macOS. This is the current revision; it was not executed |

Executable content: the 33 fenced blocks of the status revision are byte-identical in count, order, info string, and content to the revision executed on macOS. The competency record, `assessmentRevision` 1, the objectives, the questions, and the completion criteria are unchanged. The statement above that nothing was validated on macOS describes the state after M4-D.5.

A later status revision (curriculum 0.4.8, 2026-12-22) has module SHA-256 `bf66dc567dafdb3237717b8151f4ef3fe7d5a2dbb2aa3e8ebba70e40d3ed3a8d`. Only one sentence under Next Steps changed: it now says that Local Processes and Logs has also been run on one Mac. The 33 fenced blocks are byte-identical to the previous revision; it was not run again on Linux or macOS.

## Evidence references

Raw evidence is stored outside this repository in the maintainer's private evidence store, under `foundations-lab-validation/phase-m4-d3-ssa-validation/`. It contains the authorization note, the candidate inventory and block hashes, the driver (copied from the M4-C.2 driver, whose source hash is recorded), every command sent, raw terminal transcripts, per-run JSON results with filesystem snapshots, isolation records, and the Docker resource inventories before and after the campaign. No credential or personal data is included. The M4-D.5 evidence is stored separately in the same store, under `foundations-lab-validation/phase-m4-d5-ssa-consolidation/`: the authorization note, the candidate and block inventories before and after the remediation, the SSA-S03 driver, the commands sent, raw terminal transcripts, per-run results with filesystem snapshots, isolation records, and the Docker resource inventories. The M4-D.3 evidence was not modified.
