# Terminal File Operations: macOS Validation

**Status: scripted runs on one Mac, every check passed, with the limitations below.** This is not equivalent to the [Linux L1 validation](terminal-file-operations-linux-l1-closure.md), which used a pinned, isolated reference image and a planned case matrix. It does not change the [validation matrix](foundations-validation-matrix.md).

## Revision binding

| Item | Value |
| --- | --- |
| Module revision executed first | SHA-256 `1c0888e78126ec9ddfff9373efe3e741b4df6242a7de8eef7b934a3df4358ee3` (commit `b8d4606`, curriculum 0.4.3) |
| Revision that records the run, executed again the same day | SHA-256 `68df83d3dd6bb450fb8b4c57ad828eb134623f3a5c5b8104fbfa3981fc9835d7` (curriculum 0.4.4) |
| Difference | Prose only: the verification status and the explanation of how `rm -i` reads an answer. The 14 fenced blocks are byte-identical. |
| `assessmentRevision` | 2 (unchanged) |

## Environment and method

| Item | Value |
| --- | --- |
| System | macOS 27.2.1, Apple silicon (arm64), APFS; one machine |
| Starting shell | `zsh` 5.9 without user configuration files |
| Lab shell | Started by the module's own `env ENV= HISTFILE= /bin/sh`; `/bin/sh` is provided by `bash` 3.2.57 in POSIX mode |
| Utilities | The versions that macOS supplies |
| Locale | `LC_ALL=C`, except the answer probe below |
| Date | 2026-12-19 |

A script sent the module's blocks through a pseudo-terminal, one block at a time, and one line at a time where the module says to run lines separately. Blocks and inline commands were taken from the module file itself. Each `rm -i` prompt was read and answered only after it named the intended target. Each of the three runs used a new, empty home directory inside a temporary directory, with a sentinel file beside the lab; no real home directory was used. Read-only snapshots taken from outside the shell (type, mode, inode, content hash) were compared after each step. Unlike the Linux runs, there was no container: isolation relied on the disposable home directory, the module's own guards, and the snapshots.

No person typed commands. This is automated command submission, not learner testing.

## Results

The three runs were executed with each of the two revisions above, with the same results.

| Run | Checks | Result |
| --- | --- | --- |
| Guided lab in documented order: opening block, starting directory, steps 1 to 5, both resume routes, cleanup verification, named removals, final helper | 25 | All passed |
| Challenge with reference solution R-TFO-1 to R-TFO-5, then challenge cleanup and guided cleanup in one shell | 22 | All passed |
| Negative and recovery scenarios (table below) | 16 | All passed |

In the guided and challenge runs, the home directory after the final helper equalled its state before the lab, and the sentinel was unchanged in all three runs.

| Scenario | Result |
| --- | --- |
| Restoration block with its placeholder unmodified, no lab | `STOP: the recorded lab could not be opened.`; `lab_root` unset; nothing created |
| Setup repeated over an existing lab | `mkdir` reported `File exists`, then the setup `STOP` line; lab unchanged; `lab_root` unset |
| Unquoted spaced path | Two `No such file or directory` diagnostics, status `1`, nothing read |
| Redirection with and without `noclobber`, on a scratch file outside the lab | With `set -C`: overwrite refused, append accepted; after `set +C`: overwrite accepted |
| Step 5 after a real overwrite (`noclobber` turned off on purpose) | The documented `cp -i` asked first; after `y` and `set -C`, the repeated step was refused and the original equalled the backup |
| `cp -i` answered `n` | Nothing replaced |
| Resume check with `lab_root` unset | An empty line |
| Final helper from `./work` | `STOP`; shell stayed open in `./work`; nothing removed |
| Final helper at the root of a non-empty lab | `rmdir` reported `Directory not empty`, then `STOP`; nothing removed; the shell was left in the parent directory |
| `rmdir ./work ./backup ./inbox` with a file left in `inbox` | Status `1`; `inbox` and its file intact; the empty `work` and `backup` were removed |
| Cleanup verification and final helper with `lab_root` unset | Only the `STOP` line each; nothing listed or removed; shell stayed open |

## Differences from the Linux reference

All are covered by the module's existing wording.

- Mode strings ended in `@`, for example `drwx------@` and `-rw-------@`. The module says that a suffix such as `+` or `@` may appear.
- The refused overwrite reported `cannot overwrite existing file` with status `1`. On the Linux image `dash` reported `File exists` with status `2`. The module asks for a nonzero status.
- `rm -i` asked `remove ./path? `, and `cp -i` asked `overwrite ./path? (y/n [n])`.

## Finding

| ID | Classification | Observed | Resolution |
| --- | --- | --- | --- |
| TFO-MAC-1 | Documentation | With `LC_ALL=pt_BR.UTF-8`, `rm -i` accepted `s` and `sim` as confirmation and removed the file. With `LC_ALL=C` it kept the file, as GNU `rm` did on the Linux image. `n` and an empty answer kept the file in both locales. The earlier wording said only that another answer "may keep the file". | The module, Start Here, and the course guide now say that a local word for yes may confirm, and to answer `n` when unsure. |

No blocking safety or functional defect was found.

## Not verified

- A real home directory under `/Users`, including directories synchronized by a cloud service, and terminal applications such as Terminal.app.
- Commands typed by a person, real learners, the knowledge questions, and the learner's explanations.
- Other macOS versions, Intel Macs, a case-sensitive volume, access-control lists, and a `/bin/sh` that is not the system default.
- An interruption during removal, and the resume-table rows "only some step 2 files exist" and "you cannot establish a trustworthy starting state".
- The other five Foundations modules on macOS.

## Harness attempts

One guided attempt preceded the counted run. The lab behaved as the module describes; the script had three defects (a `STOP` match that also matched the block's own echoed text, a wrong cut of the name `.lab-marker`, and one `exit` too many). They were fixed, and all three runs were then executed again.

The private evidence (driver, transcripts, snapshots and per-run results) is kept outside this repository in the batch directory `phase-m9-a-tfo-macos-validation/` of the maintainer's private evidence store.
