# Local Processes and Logs: macOS Validation

**Status: scripted runs on one Mac, every check passed, with no finding and the limitations below.** This is not equivalent to the [Linux L1 validation](process-and-log-inspection-linux-l1-closure.md), which used a pinned, isolated reference image and a planned case matrix. It does not change the [validation matrix](foundations-validation-matrix.md).

## Revision binding

| Item | Value |
| --- | --- |
| Module revision executed | SHA-256 `0e9032376904429f44574962cda84dc4be9b37d972b6da5d11cd189d67b4b2d5` (commit `9bf7aa9`, curriculum 0.4.7) |
| Revision that records the run | SHA-256 `e3e34f7d21d3a75fe9a80b381681ec3452ff77291833e3e38ba313f4d0f42d1c` (curriculum 0.4.8); not executed again |
| Difference | Prose only, in the verification status. The 31 fenced blocks (30 shell blocks and 1 `text` block), which include the four supplied programs, are byte-identical. |
| `assessmentRevision` | 1 (unchanged) |

## Environment and method

| Item | Value |
| --- | --- |
| System | macOS 27.2.1, Apple silicon (arm64); one machine |
| Starting shell | `zsh` 5.9 without user configuration files |
| Lab shell | Started by the module's own `env ENV= HISTFILE= /bin/sh`; `/bin/sh` is provided by `bash` 3.2.57 in POSIX mode, running interactively |
| Utilities | The versions that macOS supplies, including its `ps`; `PATH` was `/usr/bin:/bin` |
| Locale | `LC_ALL=C` |
| Terminal | A pseudo-terminal 200 columns wide, set to 80 and to 60 columns for the probes described below |
| Date | 2026-12-21 |

A script sent the module's shell blocks through a pseudo-terminal, one top-level command at a time, taken from the module file itself, and waited for the prompt before sending the next. Each `rm -i`, `cp -i`, and `mv -i` prompt was read and answered only after it named the intended target. Each of the three runs used a new, empty home directory inside a temporary directory, with a sentinel file beside the lab; no real home directory was used. Read-only snapshots taken from outside the shell were compared after the steps. Unlike the Linux runs, there was no container: isolation relied on the disposable home directory, the module's own guards, and the snapshots. After each run, a search for worker and exporter processes found none.

The challenge used reference solution R-PLI-1 from the [specification](../specifications/process-and-log-inspection.md), as on Linux, not a learner's solution.

No person typed commands. This is automated command submission, not learner testing.

## Results

| Run | Checks | Result |
| --- | --- | --- |
| Guided lab in documented order: steps 1 to 13, the narrow-terminal probes, resume in a new lab shell, cleanup inspection, the named removals, and the final helper | 36 | All passed |
| Challenge: guided state, challenge setup, R-PLI-1, challenge cleanup and guided cleanup | 20 | All passed |
| Negative and recovery scenarios (table below), then cleanup | 32 | All passed |

In the guided lab, the foreground run held the prompt for about five seconds and returned status `1`; repeating it was refused with `cannot overwrite existing file`, and the logs were unchanged. The run with a missing batch gave `NOT STARTED`. For `run-3`, the helper reported `ACTIVE`; two `ps` observations ten seconds apart showed one row with the recorded PID, the lab shell as parent, the exact command, and a growing elapsed time, while the log grew; the state began with `S`, and `ps -A` listed a `sleep 1` child. The confirmation helper printed `CONFIRMED`, the `TERM` request was accepted, the log ended with `stopped on request (TERM)`, the helper reported `ENDED`, and no child remained. `run-4` completed with `wait` status `0`. The lifecycle check printed `ENDED`, `NOT STARTED`, `ENDED`, `ENDED`.

In the challenge, R-PLI-1 made its read-only identity checks, found the exporter `ACTIVE` and waiting for input, supplied the input with `cp -i` to a temporary name, `cmp`, and `mv -i`, and sent no signal. `wait` returned `0`, the log ended with `finished, 6 exported, 0 rejected`, and the helper reported `ENDED`.

After the final helper, the home directory equalled its state before the lab, and the sentinel was unchanged, in all three runs.

| Scenario | Result |
| --- | --- |
| Restoration block with its placeholder unmodified, no lab | The `STOP` line; `lab_root` unset; nothing created |
| Cleanup inspection, final helper, and challenge-directory verification with `lab_root` unset | One `STOP` line each; shell stayed open; nothing changed |
| Creation block of `worker.sh` repeated | Refused by `noclobber`; file unchanged |
| `worker.sh` with no argument, a historical label, an out-of-range label, `..`, a nested path, from the wrong directory, and with a missing batch | Status `2` each, message on standard error, nothing created |
| `check-run.sh` with the historical label, a label without logs, a malformed label, and no argument | `UNRESOLVED` with status `2` each |
| Step 7 block repeated | `STOP` because the logs exist; `wl_pid` unset; nothing started |
| Step 9 and step 10 blocks with `wl_pid` unset | `STOP`; `ps` not run; `NOT CONFIRMED`; no signal |
| `confirm-target.sh` while `run-3` was active: wrong shell PID, a PID the log does not record, an ended run, a leading zero, a missing argument, the historical PID | `NOT CONFIRMED` with status `1` each; the worker kept running |
| `COLUMNS=40` passed to `check-run.sh` | This `ps` did not shorten the command; the helper reported `ACTIVE` (see below) |
| Lab shell closed with `exit` while `run-3` was active | The worker kept running, with parent process `1`; a new lab shell resumed and the helper reported `ACTIVE` |
| Step 10 block, and `confirm-target.sh` with the PID copied from the log, in that new shell | `NOT CONFIRMED` (the new shell is not the parent); `STOP`; no signal; the worker kept running |
| Waiting and observing only | `run-3` ended by itself at its limit of 120 lines, after about two minutes; `ENDED` |
| Step 10 block for the ended run | `NOT CONFIRMED`; `STOP`; no signal |
| Steps 8 to 11 repeated with the next unused label in the new shell | `CONFIRMED`, `TERM` accepted, `stopped on request (TERM)`, `ENDED` |
| A run started by another process, observed after it ended and before its parent collected it | `ps` showed state `Z` and the command `<defunct>`; the helper printed that the process has terminated (defunct) and reported `ENDED` |
| The helpers used from the challenge directory, with a confirmed `TERM` sent only to exercise the mechanism | `ACTIVE`, `CONFIRMED`; the exporter ended within one second with its own final line; `ENDED` |
| Challenge retried with the next label after `ENDED` | Started, `ACTIVE`, input supplied, `wait` status `0`, 6 exported |
| Final helper at the root of a non-empty lab | `rmdir` reported `Directory not empty`, then `STOP`; shell stayed open; nothing removed |
| `rm -i` answered `n`, and with Enter only; `rmdir` on non-empty directories | Files kept; refused; nothing removed |

## Differences from the Linux reference

All are covered by the module's existing wording.

- **Job notices.** The interactive lab shell printed `[1]` and a PID when a background run started, and a line such as `[1]+  Done(5)` followed by the command before a later prompt. The module says that a shell may print such notices.
- **`wait` after a `TERM` request printed `5`** every time, although the completion notice had already been printed. On the Linux reference, `dash` printed `127` in that situation. The module accepts both.
- **Narrow terminal.** With the terminal set to 80 and then to 60 columns, the worker's `ps` row in step 9, 76 characters long with this account's name, was printed whole. A separate probe with a longer command showed that this `ps` can cut a row on the screen and prints the same row whole when its output goes to a pipe, which is how the helpers read it. Where it cuts was not established. A shortened command was therefore not observed in the lab itself.
- **`COLUMNS`.** With `COLUMNS=40` in the helper's environment, this `ps` did not shorten the command, so the `UNRESOLVED` result described under "If ps shortens the command" was not reproduced on macOS. The step 10 block was not run with that variable set.
- The refused overwrite reported `cannot overwrite existing file`; `ls -a` printed its entries in columns, and mode strings ended in `@`.

## Finding

None. No blocking safety or functional defect was found, and no wording change was required.

One observation, not a defect: a run started as `/bin/sh ./bin/worker.sh ...` instead of `sh ./bin/worker.sh ...` is reported `UNRESOLVED`, because its command differs from the expected one. The module never starts a run that way; a mistake in the script did, and the helper's strict comparison caught it.

## Not verified

- A real terminal closure, such as closing a Terminal.app window; only `exit` in the lab shell was exercised. Ctrl+C on a foreground run.
- A command that `ps` shortens on a narrow terminal during the lab, and the `UNRESOLVED` path for a shortened command.
- Real reuse of a process ID.
- A real home directory under `/Users`, and terminal applications such as Terminal.app.
- A UTF-8 or non-English locale.
- Commands typed by a person, real learners, a learner's own diagnosis and challenge decision, the knowledge questions, and completion time.
- Other macOS versions, Intel Macs, and a `/bin/sh` that is not the system default.
- Network Connectivity Diagnosis on macOS.

## Harness attempts

Several executions preceded the counted one. The lab behaved as the module describes in all of them; every failure was traced to the script. Its shutdown waited for the shell without reading the terminal, so the first execution finished its checks and lost its results. It sent the step 2 block twice and misread the starting shell's prompt. In one scenario it sent a confirmed `TERM` earlier than intended, which left three later scenarios without an active run, and it started one worker with a different command name. These were fixed, and all three runs were then executed again; the counts above are from that last execution.

The private evidence (driver, transcripts and per-run results) is kept outside this repository in the batch directory `phase-m9-e-pli-macos-validation/` of the maintainer's private evidence store.
