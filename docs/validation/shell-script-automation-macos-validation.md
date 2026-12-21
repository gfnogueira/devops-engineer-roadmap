# Safe Shell Script Automation: macOS Validation

**Status: scripted runs on one Mac, every check passed, with one documentation finding and the limitations below.** This is not equivalent to the [Linux L1 validation](shell-script-automation-linux-l1-closure.md), which used a pinned, isolated reference image and a planned case matrix. It does not change the [validation matrix](foundations-validation-matrix.md).

## Revision binding

| Item | Value |
| --- | --- |
| Module revision executed | SHA-256 `267c978686a7c28f4238df1cecb9d60bbd3adeafed2564b7223f5a2544112bae` (commit `cdd5fb9`, curriculum 0.4.6) |
| Revision that records the run | SHA-256 `2fb4515b0ffe202dad5234d9a70d203fc3822b0370e925183f78114039a32a4f` (curriculum 0.4.7); not executed again |
| Difference | Prose only: the verification status and two additions to the step 4 checkpoint about how `od -c` shows typographic quotes on macOS. The 33 fenced blocks (32 shell blocks and 1 `text` block) are byte-identical. |
| `assessmentRevision` | 1 (unchanged) |

## Environment and method

| Item | Value |
| --- | --- |
| System | macOS 27.2.1, Apple silicon (arm64), APFS; one machine |
| Starting shell | `zsh` 5.9 without user configuration files |
| Lab shell | Started by the module's own `env ENV= HISTFILE= /bin/sh`; `/bin/sh` is provided by `bash` 3.2.57 in POSIX mode |
| Utilities | The versions that macOS supplies; `PATH` was `/usr/bin:/bin` |
| Locale | `LC_ALL=C`, except one `od -c` probe under `en_US.UTF-8` |
| Date | 2026-12-21 |

A script sent the module's shell blocks through a pseudo-terminal, one top-level command at a time, taken from the module file itself. Each `rm -i` and `cp -i` prompt was read and answered only after it named the intended target. Each of the three runs used a new, empty home directory inside a temporary directory, with a sentinel file beside the lab; no real home directory was used. Read-only snapshots taken from outside the shell (type, mode, content hash) were compared after each step. Unlike the Linux runs, there was no container: isolation relied on the disposable home directory, the module's own guards, and the snapshots.

**No editor was used.** The three scripts that the learner writes in an editor (`hello.sh`, `make-handoff.sh`, `explicit-check.sh`) and the challenge solution were written byte for byte from the listings by the script, from outside the shell: `hello.sh` with mode `644`, as a graphical editor would create it, and the others with mode `600`. The challenge used reference solution R-SSA-1 from the [specification](../specifications/shell-script-automation.md), as on Linux, not a learner's solution.

No person typed commands. This is automated command submission, not learner testing.

## Results

| Run | Checks | Result |
| --- | --- | --- |
| Guided lab in documented order: steps 1 to 10, resume with the shell still open and in a new lab shell, a refused rerun, cleanup inspection, the nine named removals, and the final helper | 33 | All passed |
| Challenge: guided state, supplied files, the draft with its four labels, restoration, R-SSA-1 in the seven documented runs, comparisons, challenge cleanup and guided cleanup | 27 | All passed |
| Negative and recovery scenarios (table below), then cleanup | 29 | All passed |

Statuses observed in the guided lab: the lab shell's refused overwrite returned `1`; the direct run of a script without the execute bit returned `126`; the name-only run returned `127`; the direct run of the CR LF script returned `126` with a `bad interpreter` message, and the explicit `sh` run printed `crlf demo` with status `0`. The six refusals of `make-handoff.sh` returned `2` and created nothing; the rerun returned `1` and left the notes byte-identical. The `set -e` demonstration reported three failed reads and ended with status `0`.

In the challenge, the draft returned status `0` for all four labels: it archived `release`, created nothing for the spaced label and for `missing`, and silently replaced the team's entry for `ops-review`. After restoration with `rm -i` and `cp -i`, the archive equalled its supplied state. R-SSA-1 returned `2`, `2`, `0`, `0`, `1`, `1`, `1`; the refused runs created nothing, and the three final comparisons were silent with status `0`.

After the final helper, the home directory equalled its state before the lab, and the sentinel was unchanged, in all three runs.

| Scenario | Result |
| --- | --- |
| Restoration block with its placeholder unmodified, no lab | The `STOP` line; `lab_root` unset; nothing created |
| Cleanup inspection, final helper, and challenge-directory verification with `lab_root` unset | One `STOP` line each; shell stayed open; nothing removed |
| Setup repeated over an existing lab | `mkdir` reported `File exists`, then `STOP`; `lab_root` unset; lab unchanged |
| Creation blocks of two supplied scripts repeated | Refused with `cannot overwrite existing file`, status `1`; files unchanged |
| A script saved with typographic quotes and CR LF line endings, inspected with `od -c` | Under `LC_ALL=C`: `342 200 230` and `342 200 231`, and `\r`. Under a UTF-8 locale: see the finding |
| `rm -i` answered `n`, and with Enter only | File kept both times |
| `rm -i` for a name that does not exist | Error, nonzero status, no prompt, nothing changed |
| More invalid labels for `make-handoff.sh`: `a/b`, `--`, `.`, `..` | Status `2` each; nothing created |
| `make-handoff.sh` run from a directory without `./handoffs` | `mkdir` failed; status `1`; nothing created |
| `make-handoff.sh` run with `/bin/dash` as the interpreter | Statuses `2`, `2`, `0`, `1`, as with `/bin/sh` |
| Challenge resumed after the draft replaced the team's entry | `cmp` status `1`; the saved copy showed the four supplied lines |
| Challenge setup repeated over an existing `./challenge`, which the module tells the learner not to do | `mkdir` and the four redirections were refused; `cp -i` asked whether to overwrite the saved copy, as the module warns; answered `n`, nothing changed |
| Final helper from `./bin` | `STOP`; shell stayed open in `./bin`; nothing removed |
| Final helper at the root of a non-empty lab | `rmdir` reported `Directory not empty`, then `STOP`; nothing removed; the shell was left in the parent directory, and the cleanup inspection block returned to the lab root |
| `rmdir` on non-empty directories | Refused; nothing removed |
| Cleanup of an incomplete challenge | Only the entries that existed were removed; the guided inventory was intact |

## Differences from the Linux reference

Apart from the finding, all are covered by the module's existing wording.

- The refused overwrite reported `cannot overwrite existing file`; on the Linux image `dash` reported `File exists`.
- The CR LF script failed with `bad interpreter` and status `126`, one of the two outcomes the module describes.
- `cp -i` asked `overwrite PATH? (y/n [n])` and printed `not overwritten` after `n`; `rm -i` asked `remove PATH?`.
- In the draft, the spaced label made `cp` report `notes.txt: Not a directory`.
- `ls -a` printed its entries in columns, and mode strings ended in `@`.

## Finding

| ID | Classification | Observed | Resolution |
| --- | --- | --- | --- |
| SSA-MAC-1 | Documentation | The step 4 checkpoint said that typographic quotes appear in `od -c` as numbered byte sequences such as `342 200 231`. On macOS that holds only under `LC_ALL=C`. Under a UTF-8 locale, which is the usual setting on macOS, `od -c` printed the curved quote itself followed by `**  **`, with no numbers. A learner could see no numbers and conclude that the quotes are straight. | The checkpoint now describes this macOS form and lists `**` among the signs that the editor's settings must be corrected. |

A related observation, not a defect: a script with typographic quotes ran under `sh` with status `0` and printed garbled text. The module does not say that such a script fails.

No blocking safety or functional defect was found.

## Not verified

- Any real editor: its default encoding and line endings, automatic substitution of typographic quotes, and backup or swap files.
- A real home directory under `/Users`, including directories synchronized by a cloud service, and terminal applications such as Terminal.app.
- A complete run under a UTF-8 locale or a non-English locale; only the `od -c` probe used a UTF-8 locale.
- A filesystem that forbids execution, and the `sh ./...` route the module gives for it.
- Commands typed by a person, real learners, a learner's own challenge solution, the knowledge questions, and the learner's explanations.
- Other macOS versions, Intel Macs, and a `/bin/sh` that is not the system default.
- The other two Foundations modules on macOS.

## Harness attempts

Two executions preceded the counted one. The lab behaved as the module describes in both; the script had two wrong expectations and one defect (a block sent to the starting shell instead of a lab shell). They were fixed, and all three runs were then executed again.

The private evidence (driver, transcripts and per-run results) is kept outside this repository in the batch directory `phase-m9-d-ssa-macos-validation/` of the maintainer's private evidence store.
