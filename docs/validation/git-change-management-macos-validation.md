# Local Git Change Management: macOS Validation

**Status: scripted runs on one Mac, every check passed, with the limitations below.** This is not equivalent to the Linux runs recorded in the [validation note](git-change-management-validation-status.md), which used a pinned, isolated reference image. It does not change the [validation matrix](foundations-validation-matrix.md).

## Revision binding

| Item | Value |
| --- | --- |
| Module revision executed | SHA-256 `ded97b5c91e6b7b74b04c6854b6ea7c82f703018de5509b5240c41ad49a19390` (commit `8cf8ae4`, curriculum 0.4.5) |
| Revision that records the run | SHA-256 `d74940ff6704bbd42f42b2bba04e32e98b297ca34034703fd4de3baee7317c57` (curriculum 0.4.6); not executed again |
| Difference | Prose only: the verification status in the Overview and the "Practically tested" row. The 39 fenced blocks (37 shell blocks and 2 others) are byte-identical. |
| `assessmentRevision` | 1 (unchanged) |

## Environment and method

| Item | Value |
| --- | --- |
| System | macOS 27.2.1, Apple silicon (arm64), APFS; one machine |
| Git | `/usr/bin/git`, version 2.54.0 (Apple Git-157) |
| Starting shell | `zsh` 5.9 without user configuration files |
| Lab shell | Started by the module's own command; `/bin/sh` is provided by `bash` 3.2.57 in POSIX mode |
| Utilities | The versions that macOS supplies; `PATH` was `/usr/bin:/bin` |
| Locale | `LC_ALL=C` |
| Date | 2026-12-21 |

A script sent the module's 37 shell blocks through a pseudo-terminal, one top-level command at a time. Blocks were taken from the module file itself. The removal prompt was read before each answer was sent. Each of the three runs used a new, empty home directory inside a temporary directory, with a sentinel file beside the lab; no real home directory and no real Git configuration was used. Read-only checks from outside the shell used Git with the same isolation settings as the lab. Unlike the Linux runs, there was no container: isolation relied on the disposable home directory, the module's own guards, and those outside checks.

No person typed commands. This is automated command submission, not learner testing.

## Results

| Run | Checks | Result |
| --- | --- | --- |
| Guided lab in documented order: steps 1 to 12, the three resume situations (shell still open, an ordinary shell, a new lab shell), cleanup verification, a cancelled removal, the confirmed removal, and a refused repeat | 42 | All passed |
| Challenge from its supplied state, with a reference solution (not a learner's), its acceptance criteria, then cleanup | 17 | All passed |
| Negative and recovery scenarios (table below), then cleanup | 27 | All passed |

In the guided lab, every configuration line listed in step 3 came from `file:.git/config`, every commit carried the synthetic author and committer, the history had the ten documented messages, and no Git configuration file appeared in the home directory. After each confirmed removal the lab was absent, the shell was in the parent directory, and the sentinel was unchanged; in the guided and challenge runs the home directory equalled its state before the lab.

| Scenario | Result |
| --- | --- |
| Restoration block in an ordinary shell | The `STOP` line about the isolation settings; directory not changed |
| Cleanup verification and removal in an ordinary shell | Both stopped; nothing was asked |
| `GIT_*` variables inherited from the starting shell | The name check listed them before the `unset` lines; afterwards it listed only a variable the lab does not know, and nothing once that one was unset; no trace file was written. A new lab shell inherited the unknown variable again and reported it again |
| Version check against a stand-in `git` that prints an older version line | The `STOP` line about 2.32.0 |
| Version check with no `git` on the `PATH` | The `STOP` line about a version that cannot be determined |
| Step 2 inside an existing repository | The check printed that repository's path with status `0`; setup stopped; nothing created |
| Restoration block with its placeholder unmodified, in a lab shell | `STOP`; lab variables unset |
| Setup repeated over an existing lab | `mkdir` refused, then `STOP`; lab unchanged |
| Step 3 repeated over the existing repository | `STOP`; nothing configured again |
| Recovery before the first commit | `git restore --staged` failed and left the index as it was; `git rm --cached` unstaged the file and kept it on disk; a second attempt reported no match |
| Removal without a verification | Refused as stale; nothing asked |
| Removal from inside the lab after a passed verification | Refused; nothing asked |
| Removal prompt answered with the name followed by a space, with an empty line, and with the name in capitals | Cancelled each time; lab intact |
| Repository with a remote (a local path, never contacted) | Identity check stopped; verification did not pass; removal refused |
| Repository with a different identity | Identity check stopped; verification did not pass |
| Marker file missing, then replaced by a symbolic link | Verification stopped both times |
| Lab directory replaced by a symbolic link | Verification stopped |
| A symbolic link inside the lab | Listed by the verification, as on Linux; see the symbolic-link limitation in the [validation note](git-change-management-validation-status.md#known-limitations) |
| Final removal with the exact name | `Lab directory removed.`; the sentinel and an unrelated repository created for the test were intact |

The two version-check refusals had not been executed on Linux. Here they ran against a stand-in program and an empty `PATH`, so they exercise the check's logic, not a real older Git.

## Differences from the Linux reference

None required a change to the module.

- `git init` added `core.ignorecase=true` and `core.precomposeunicode=true` to the repository's own configuration. Both are local lines from `file:.git/config`, so the step 3 checkpoint holds.
- Git 2.54.0 worded two messages differently from Git 2.43.0: the hint in step 7 suggests `git config set advice.addIgnoredFile false`, and before the first commit Git reports `fatal: could not resolve 'HEAD'`. The module says that wording varies between versions.
- `git log --oneline` showed the decoration `(HEAD -> main)`, which the module mentions.
- `ls -a` printed its entries in columns.

## Findings

None. No safety or functional defect was found, and no wording change was needed.

## Not verified

- A real home directory under `/Users`, a real personal Git configuration left in place behind the lab's isolation settings, and terminal applications such as Terminal.app.
- A Mac without Apple's developer tools, where typing `git` opens an installation dialog, and whether Apple's `git` launcher writes cache files outside the home directory.
- Other Git builds on macOS, such as one installed with a package manager, and a real Git older than 2.32.0.
- Commands typed by a person, real learners, a learner's own challenge solution, the knowledge questions, and the learner's written answers.
- Other macOS versions, Intel Macs, and a case-sensitive volume.
- `git revert --abort` and a revert conflict, end of input at the removal prompt, an interruption during the removal itself, and a filesystem mounted inside the lab.
- The other three Foundations modules on macOS.

## Harness attempts

Three executions preceded the counted one. In the first, the script stopped responding because it wrote a long block without reading the terminal's output; the lab state at that point was correct, and the run was stopped and its disposable directory removed. The next two exposed four wrong expectations in the script (the column layout of `ls -a`, the `(HEAD -> main)` decoration, and an inherited variable that the lab correctly reported). The script was corrected, and all three runs were then executed again.

The private evidence (driver, transcripts and per-run results) is kept outside this repository in the batch directory `phase-m9-c-gcm-macos-validation/` of the maintainer's private evidence store.
