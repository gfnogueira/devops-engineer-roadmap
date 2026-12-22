# Network Connectivity Diagnosis: macOS Validation

**Status: scripted runs on one Mac, every check passed, with one documentation finding (corrected in the module text) and the limitations below.** This is not equivalent to the [Linux L1-NET validation](network-connectivity-basics-linux-l1-net-closure.md), which used a pinned, isolated reference image and a planned case matrix. It does not change the [validation matrix](foundations-validation-matrix.md).

## Revision binding

| Item | Value |
| --- | --- |
| Module revision executed | SHA-256 `2fc8203cc8919d90c399a73da90b19d888640f60a90c9b5a085757d5764088a1` (commit `1a81ee9`, curriculum 0.4.8) |
| Revision that records the run | SHA-256 `ec922bd0601d5000e158c86ad495bf11b3308f0aa75efdefd1bfc3c41e1a4959` (curriculum 0.4.9); not executed again |
| Difference | Prose only: the verification status, the tested versions under Prerequisites, and the explanations affected by the finding below. The 31 fenced blocks (29 shell blocks and 2 `text` blocks), which include both supplied programs, are byte-identical. |
| `assessmentRevision` | 1 (unchanged) |

## Environment and method

| Item | Value |
| --- | --- |
| System | macOS 27.2.1, Apple silicon (arm64); one machine |
| Starting shell | `zsh` 5.9 without user configuration files |
| Lab shell | Started by the module's own `env ENV= HISTFILE= /bin/sh`; `/bin/sh` is provided by `bash` 3.2.57 in POSIX mode, running interactively |
| Python | `/usr/bin/python3`, which ran the Python 3.9.6 that Apple's developer tools supply |
| curl | 8.7.1, as supplied by macOS |
| Utilities | The versions that macOS supplies, including its `ps`; `PATH` was `/usr/bin:/bin` |
| Network settings | The application firewall was on, with stealth mode off. Every request used `--noproxy '*'` as the module writes it |
| Locale | `LC_ALL=C` |
| Date | 2026-12-22 |

A script sent the module's shell blocks through a pseudo-terminal, one top-level command at a time, taken from the module file itself, and waited for the prompt before sending the next. The two port assignments that the learner types were typed by the script from the server's startup line. Each `rm -i`, `cp -i`, and `mv -i` prompt was read and answered only after it named the intended target. Each of the three runs used a new, empty home directory inside a temporary directory, with a sentinel file beside the lab; no real home directory was used. Read-only snapshots taken from outside the shell were compared after the steps. Unlike the Linux runs, there was no container: isolation relied on the disposable home directory, the module's own guards, and the snapshots. Every lab server listened on `127.0.0.1` only. After the runs, a search for lab server processes found none.

The challenge used reference solution R-NET-1 from the [specification](../specifications/network-connectivity-basics.md), as on Linux, not a learner's solution.

No person typed commands. This is automated command submission, not learner testing.

## Results

| Run | Checks | Result |
| --- | --- | --- |
| Guided lab in documented order: steps 1 to 13, the optional listener observation, the request block refused after the server ended, resume in a new lab shell, cleanup inspection, the named removals, and the final helper | 34 | All passed |
| Challenge: guided state, challenge setup, `client.conf`, R-NET-1, challenge cleanup and guided cleanup | 19 | All passed |
| Negative and recovery scenarios (table below), then cleanup | 30 | All passed |

The checks for step 11 and for the first request of R-NET-1 accepted `curl` status `7` or `28` and recorded which one occurred; see the finding.

In the guided lab, the startup line named two different ports, its PID equalled `$!`, and the helper reported `ACTIVE` and then `CONFIRMED` for both ports. `/health` returned `200` with the label and PID and a new `request:` line. `localhost` resolved to `::1` and `127.0.0.1`; the request with `--resolve` connected to `127.0.0.1`. An unknown path returned `404`. The `/slow` request showed the sent `>` lines and then ended with status `28` after about two seconds, with `Operation timed out after 2002 milliseconds with 0 bytes received`; the server recorded the request afterwards. A second server on the same port was refused with `address already in use`, the helper reported `NOT STARTED`, and the first server still answered. Step 11 behaved as the finding describes. The confirmed `TERM` request was accepted, the log ended with `stopped on request (TERM)`, and the helper reported `ENDED`.

In the challenge, R-NET-1 found the configured port to be the server's reserved port, received `503` from the listening port with the server's error line naming the missing data, published the data with `cp -i`, `cmp`, and `mv -i`, received `200` with the three expected lines, and ended the server with a confirmed `TERM` request.

After the final helper, the home directory equalled its state before the lab, apart from the system cache described below, and the sentinel was unchanged, in all three runs.

| Scenario | Result |
| --- | --- |
| Blocks that need `lab_root`, with it unset | One `STOP` line each; shell stayed open; nothing changed |
| Creation blocks of the supplied programs repeated | Refused by `noclobber`; files unchanged |
| `labserver.py` with invalid labels, invalid ports, and a wrong number of arguments | Status `2` each, a refusal on standard error, empty standard output |
| `server-state.sh` with a label without logs, a malformed label, no argument, and three arguments | `UNRESOLVED` with status `2` each |
| Request and termination blocks before any server was started | `STOP` or `NOT CONFIRMED`; no request and no signal |
| Start block repeated for a label whose logs exist | `STOP`; nothing started; the block discarded its variables, so the request block then refused. The server kept running, and the run continued with the next unused label |
| Confirmation while a server was active: a port of another server, port `1`, a wrong shell PID, the PID of another server, a leading zero in the PID and in the port, a label that is not `ACTIVE` | `NOT CONFIRMED` with status `1` each; the server kept running |
| `COLUMNS=40` passed to the helper | This `ps` did not shorten the command; the helper reported `ACTIVE` |
| `/report` in the guided lab, where no data file exists | `503`, with the server's error line |
| Lab shell closed with `exit` while two servers were active | Both kept running, with parent process `1`; in a new lab shell the helper reported `ACTIVE` and the confirmation was refused because that shell is not the parent; no request and no signal |
| A new label started in the new shell | `ACTIVE`, `CONFIRMED`, `200`, confirmed `TERM`, `ENDED` |
| The two servers left by the closed shell, observed only | Each ended by itself with `end: lifetime limit reached`, about 1208 and 1215 seconds after its start; `ENDED` |
| A server started by another process, observed after it ended and before its parent collected it | `ps` showed state `Z` and the command `<defunct>`; the helper reported `ENDED` |
| Challenge retry route: `ch-1` ended early by a confirmed `TERM` request to exercise the route, `ch-2` started, `client.conf` still naming the old port | Confirmation of the old port refused, no request sent to it; `503`, publication, `200`, confirmed `TERM`, `ENDED` |
| Final helper at the root of a non-empty lab | `rmdir` reported `Directory not empty`, then `STOP`; shell stayed open; nothing removed |
| `rm -i` answered `n`, and with Enter only; `rmdir` on non-empty directories | Files kept; refused; nothing removed |

## Finding

**NCB-MAC-1: on macOS the failed connection of step 11 is a timeout, not a refusal (documentation; corrected).** The executed revision said that a request to the server's `reserved` port, which the server holds without listening on it, fails almost immediately, usually with "Connection refused" and `curl status: 7`. On this Mac the attempt received no answer. `curl` printed `* ipv4 connect timeout after 3000ms, move on!` and `curl: (28) Failed to connect to 127.0.0.1 port M after 3006 ms: Timeout was reached` (with the port number in place of `M`), then `HTTP code: 000` and `curl status: 28`, about three seconds after the request started. The first request of the challenge's reference solution, which targets the same kind of port, gave the same result.

Everything else the module states about that step held: no line said that a connection was made, no `>` line was sent, the server's log gained no line, and the server stayed `ACTIVE`. No safety property depends on which of the two statuses appears.

A separate probe outside the lab, written with Python sockets and repeated three times, gave the same answer: a connection to a loopback port that is bound and not listening timed out, also when the socket was bound with `SO_REUSEADDR`, and a connection to the same port after that socket was closed was refused at once. Stealth mode was off, and the system setting that silences closed ports (`net.inet.tcp.blackhole`) was `0`. The difference therefore comes from how this macOS version treats a bound socket that does not listen. Why it does so was not investigated, and other macOS versions were not checked.

Correction, in prose only:

- **Module.** Step 11's expected result now gives both forms, and its explanation shows how to recognize the macOS form as a timeout during connection: no sent `>` lines and no connection line, unlike step 9. Core Concepts says that connections to the `reserved` port fail in a way that depends on the operating system. The Timeouts section no longer says that the lab never creates a timeout during connection. The answer guidance for Q5 mentions both statuses. The verification status and the tested Python and curl versions were updated.
- **Specification.** The guided-lab table, the expected results of R-NET-1, and the platform notes name the macOS result.

No command block, supplied program, question, or completion criterion changed. The corrected text was not run again.

## Other differences from the Linux reference

All are covered by the module's existing wording.

- **Interpreter name.** `ps` showed the server's interpreter as an absolute path ending in `/Python` inside Apple's developer tools, not as `python3`. The helper accepts that form, and reported `ACTIVE` and `CONFIRMED` throughout.
- **A cache outside the lab.** Running `/usr/bin/python3` created `Library/Caches/com.apple.python` in the disposable home directory. The system's Python creates it, not the lab's programs, and in a real home directory `Library` already exists. The snapshot comparison excluded it.
- **Optional listener observation.** `lsof` is in `/usr/sbin`, which the script's reduced `PATH` did not include; an ordinary macOS `PATH` does. Called by its full path, it listed the server's listening port and did not list the reserved port, as the module says.
- **curl 8.7.1 wording.** It printed `* Connected to localhost (127.0.0.1) port N`, and the sent `>` lines, in the forms the module expects.
- **Job notices.** The interactive lab shell printed `[1]` and a PID when a server started, and a line such as `[2]+  Done(2)` followed by the command before a later prompt. The module says that a shell may print such notices.
- **`wait` after a `TERM` request printed `5`.**

## Observation for the maintainer

Not a macOS difference and not a defect. After a start block was repeated by mistake, which discards its variables, a confirmation typed by hand in the same shell, with the PID and port copied from the log, printed `CONFIRMED`. The helper cannot know how its arguments were obtained; the module's rule against retyping a PID is a procedure that the learner follows, not something the helper enforces.

## Not verified

- A real terminal closure, such as closing a Terminal.app window; only `exit` in the lab shell was exercised. Ctrl+C.
- A Mac without Apple's developer tools, where `python3` opens an installation dialog, and a Python installed another way, for example from python.org or Homebrew.
- Other curl versions, and a computer with a proxy, a VPN, or stealth mode turned on.
- Real reuse of a process ID.
- A real home directory under `/Users`, and terminal applications such as Terminal.app.
- A UTF-8 or non-English locale.
- Commands typed by a person, real learners, a learner's own diagnosis and challenge decision, the knowledge questions, and completion time.
- Other macOS versions and Intel Macs.
- The corrected text of step 11, as a whole run.

## Harness attempts

Several executions preceded the counted ones. The lab behaved as described above in all of them; every other failure was traced to the script. It split a quoted multi-line command, removed curl's `>` lines while cleaning the output, read a PID from the wrong line, expected the wrong wording for one refusal, and compared the home directory without excluding the system cache. These were fixed. The guided and challenge counts are from one execution; the negative count is from a later execution of that run alone, after one expected message in the script was corrected.

The private evidence (driver, transcripts and per-run results) is kept outside this repository in the batch directory `phase-m9-f-ncb-macos-validation/` of the maintainer's private evidence store.
