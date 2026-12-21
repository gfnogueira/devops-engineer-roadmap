# Local Access and Synthetic Secrets: macOS Validation

**Status: scripted runs on one Mac, every check passed, with the limitations below.** This is not equivalent to the [Linux L1 validation](local-access-and-secrets-linux-l1-closure.md), which used a pinned, isolated reference image and a planned case matrix. It does not change the [validation matrix](foundations-validation-matrix.md).

## Revision binding

| Item | Value |
| --- | --- |
| Module revision executed | SHA-256 `8bfcc1009daf4fb59f4ab42686e1fd4c4d65a38ae4c441eb5ee9e5c6fd7c85a1` (commit `f98b029`, curriculum 0.4.4) |
| Revision that records the run | SHA-256 `f1513b433a71618b5c82023ea3194f371acc4a5aaf8f7fb9e80f69e18ca3b0aa` (curriculum 0.4.5); not executed again |
| Difference | Prose only: the verification status and one sentence about the macOS `admin` group in the step 1 checkpoint. The 14 fenced blocks (13 shell blocks and the synthetic `text` example) are byte-identical. |
| `assessmentRevision` | 1 (unchanged) |

## Environment and method

| Item | Value |
| --- | --- |
| System | macOS 27.2.1, Apple silicon (arm64), APFS; one machine |
| Account | An account with a nonzero effective user ID that is a member of the `admin` group; no `sudo` was used |
| Starting shell | `zsh` 5.9 without user configuration files |
| Lab shell | Started by the module's own `env ENV= HISTFILE= /bin/sh`; `/bin/sh` is provided by `bash` 3.2.57 in POSIX mode |
| Utilities | The versions that macOS supplies |
| Locale | `LC_ALL=C` |
| Date | 2026-12-20 |

A script sent the module's 13 shell blocks through a pseudo-terminal, one block at a time; the lines of the removal block were sent one at a time. Blocks and inline commands were taken from the module file itself. Each `rm -i` prompt was read and answered only after it named the intended target. Each of the three runs used a new, empty home directory inside a temporary directory, with a sentinel file beside the lab; no real home directory was used. Read-only snapshots taken from outside the shell (type, mode, owner, content hash) were compared after each step. Unlike the Linux runs, there was no container: isolation relied on the disposable home directory, the module's own guards, and the snapshots.

No person typed commands. This is automated command submission, not learner testing. The output of `id` was checked by the script and is not kept in the evidence.

## Results

| Run | Checks | Result |
| --- | --- | --- |
| Guided lab in documented order: starting directory, lab shell, identity, steps 1 to 5, both resume routes, cleanup verification, named removals, final helper | 24 | All passed |
| Challenge with a reference solution (not a learner's), then challenge cleanup and guided cleanup in one shell | 22 | All passed |
| Negative and recovery scenarios (table below) | 22 | All passed |

After the final helper, the home directory equalled its state before the lab, and the sentinel was unchanged, in all three runs.

The controlled fault produced a real denial. In the guided lab, at mode `----------`, `cat` reported `Permission denied` with status `1`, and `chmod u+r` restored mode `-r--------` and a read status of `0` with unchanged contents. In the challenge, the reference solution removed the owner read bit from the `600` configuration (mode `--w-------`), observed the same denial, and restored the final policy with `chmod 400`.

| Scenario | Result |
| --- | --- |
| Restoration block with its placeholder unmodified, no lab | The `STOP` line; `access_lab_root` unset; nothing created |
| Step 2 block repeated over the existing files | `mkdir` reported `File exists` twice; the redirection was refused with `cannot overwrite existing file`; nothing changed |
| Append to the configuration at mode `400` | `Permission denied`, nonzero status, file unchanged |
| Lab shell closed while the configuration was at `000` | New lab shell, restoration block with only its placeholder replaced, then the step 4 recovery block: mode `400`, read status `0`, contents unchanged |
| A report that contains the synthetic marker | Count `1`, status `0`: the check fails, as the module says |
| Step 5 repeated over that report | Redirection refused by `noclobber`; the report was not replaced |
| `rm -i ./reports/status.txt` answered `n`, and with Enter only | Report kept |
| Report repair as documented: `rm -i`, answer `y`, step 5 again | Three allowed lines, count `0`, status `1` |
| Marker check on a missing report | Status greater than `1` |
| Cleanup verification and final helper with `access_lab_root` unset | Only the `STOP` line each; nothing listed or removed; shell stayed open |
| Final helper from `./private` | `STOP`; shell stayed open in `./private`; nothing removed |
| Final helper at the root of a non-empty lab | `rmdir` reported `Directory not empty`, then `STOP`; nothing removed; the shell was left in the parent directory, and the cleanup verification helper returned to the lab root |
| `rm -i` on the configuration at mode `000` | Asked the usual question; `y` removed the file without any mode change |
| `rmdir ./reports ./private` with the report left | Nonzero status; `reports` and its file intact; the empty `private` was removed |
| Setup repeated over an existing lab | `mkdir` reported `File exists`, then the setup `STOP` line; lab unchanged; `access_lab_root` unset |
| Cleanup of a partial attempt | After resuming, only the entries that existed were removed and the final helper printed `Lab directory removed.` |

## Differences from the Linux reference

All are covered by the module's existing wording.

- Mode strings ended in `@`, for example `drwx------@` and `-r--------@`. The module says that a suffix such as `+` or `@` is a platform-specific indicator.
- New files took the group of the directory that contained them, not the account's primary group. In the temporary directory used here the account was not a member of that group. The module says that group names can reflect directory inheritance and that the owner class applies to the owner.
- The refused overwrite reported `cannot overwrite existing file`. On the Linux image `dash` reported `File exists`.
- `rm -i` asked `remove ./path? ` for every file, including the read-only and the unreadable configuration.

## Finding

| ID | Classification | Observed | Resolution |
| --- | --- | --- | --- |
| LAS-MAC-1 | Documentation | The account was a member of the `admin` group, which is usual for a personal account on macOS, and `id` listed that group; the effective user ID was nonzero. The module asks for an ordinary, non-administrative session and tells the learner to stop only when the effective ID is `0`, so a learner could not tell whether `admin` in the output is a reason to stop. | The step 1 checkpoint now says that this membership alone is not a reason to stop, because the check is the effective ID and the lesson never uses `sudo`. |

No blocking safety or functional defect was found.

## Not verified

- A real home directory under `/Users`, including directories synchronized by a cloud service, and terminal applications such as Terminal.app.
- An account that is not a member of `admin`, and behavior as an administrator (root), where file modes may not stop a read.
- Commands typed by a person, real learners, a learner's own challenge solution, the knowledge questions, and the learner's explanations.
- Other macOS versions, Intel Macs, a case-sensitive volume, access-control lists, and a `/bin/sh` that is not the system default.
- A locale other than `C`. The [first module's macOS report](terminal-file-operations-macos-validation.md) records how `rm -i` reads a local word for yes.
- The resume-table rows for partial setup and for challenge work, and a directory whose access is unexpectedly blocked.
- The other four Foundations modules on macOS.

## Harness attempts

One execution of the three runs preceded the counted one. The lab behaved as the module describes; the script had two defects (a check that misread the shell's echo of one long command line, and a fault when writing a results file). They were fixed, and all three runs were then executed again.

The private evidence (driver, transcripts and per-run results) is kept outside this repository in the batch directory `phase-m9-b-las-macos-validation/` of the maintainer's private evidence store.
