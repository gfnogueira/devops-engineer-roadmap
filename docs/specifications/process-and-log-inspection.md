# Design Specification: Local Processes and Logs

**Competency:** `process-and-log-inspection` · **Level:** Foundations · **Status:** implemented (task M4-E.2, 2026-12-10); Linux L1 validation complete with documented limitations (tasks M4-E.3A to M4-E.3D, 2026-12-10 to 2026-12-12); independent technical review completed (task M4-E.4); editorial consolidation (task M4-E.5, 2026-12-13). The [module](../modules/process-and-log-inspection.md), its competency record, and its fifth position in the Foundations track are part of the curriculum. The automated runs are summarized in the [Linux validation closure report](../validation/process-and-log-inspection-linux-l1-closure.md); they cover one Linux reference environment and say nothing about macOS, other Linux environments, or learning effectiveness. No learner pilot has taken place. No translation exists, and this specification does not record any publication or consumer integration.

This document guides module authors, reviewers, and validators. It is not a lesson, and learners should not follow it: it contains the challenge's reference solution. Its architectural context is recorded in [ADR 0002](../adr/0002-foundations-beta-learning-architecture.md). The module follows the [curriculum authoring guide](../curriculum-authoring-guide.md), including its eleven headings and its rules for [labs with processes](../curriculum-authoring-guide.md#labs-with-processes-local-services-and-networking). Where this specification and the guide differ, the guide governs. Where this specification and the module differ, the module is the learner-facing text and the difference is a defect to resolve.

The document uses four labels:

- **Decided:** follows from ADR 0002, the authoring guide, or a maintainer decision recorded below.
- **Design:** the implemented design, open to change through review.
- **Source-verified:** checked against the cited source text on 2026-12-09. This establishes documented intent, not the behavior of any installed shell or utility.
- **Unverified:** a technical expectation that must be confirmed by execution before the module may state it as observed behavior. Until M4-E.3, every runtime statement in the module was in this category. The "(unverified)" labels in the design tables below are kept as written for the plan; what was observed, and where, is recorded in the [Linux validation closure report](../validation/process-and-log-inspection-linux-l1-closure.md).

## Revision notes

- **M4-E.3C (2026-12-11): targeted remediation after Linux L1 validation.** The status line above records the M4-E.2 state. Since then, M4-E.3A ran the [E3-00 preflight](#environment-preflight-e3-00) and M4-E.3B executed the [validation matrix](#cases) in Linux L1; their results are kept as private evidence, and no public validation report exists yet. This revision changes only the following:
  - [R-PLI-1](#reference-solution-r-pli-1) Part 2 prints `Input supplied.` only after it has established the publication: `mv` succeeded, the temporary name no longer exists (not even as a symbolic link), and `./incoming/batch.txt` is a regular file, not a symbolic link, with the staging file's content. Otherwise it prints a `STOP` line, and Part 3 prints a `STOP` line instead of waiting. M4-E.3B had observed that a declined `mv -i` was still reported as `Input supplied.` (finding CF-1).
  - The R-PLI-1 expected results now state what `tail -n 3` shows (finding CF-2).
  - The module's explanation of the optional `wait` in step 11 is corrected in prose only (finding CF-3); no executable block changed.
  - The Ctrl+Z reference points to T08 instead of a nonexistent R11; E3-00 facts replace "unknown"; dated observations are added for T04–T07, keeping L1 and L1-INIT apart and marking T07 as an emulation.

  The validation matrix below is the plan as designed in M4-E.2 and is not rewritten. Its "Expected result (unverified)" column does not describe observed results. In particular, M4-E.3B observed `wait` status `127` in G10, G11, and C04, and C03 failed there before this revision.
- **M4-E.3D (2026-12-12): lifecycle classification remediation (finding O-2).** M4-E.3C confirmed that `check-run.sh` could report `ENDED` for a run whose program was still alive. With an exported `COLUMNS` value shorter than the expected command, `ps -o args=` printed only the beginning of the command; the helper treated that text as a different command and, when the log already ended with a final line, returned `ENDED` (status `0`), which cleanup step 1 accepts. The finding was classified MEDIUM and release-blocking, because it matches the first `check-run.sh` criterion under [blocking defects](#blocking-defects). It never produced `CONFIRMED` and did not affect any signal path; outside synthetic fixtures it requires the short interval between the final line and the program's exit, or an inconsistent log. This revision changes only the following:
  - `check-run.sh`: after the exact `ACTIVE` match and before the defunct or different-command observation, a `case` statement checks whether the observed text is a literal beginning of the expected command (pattern `"$args"*`, quoted so that the observed text is not interpreted as a pattern). If it is, the helper prints `Inspection: ps may have shortened the command; the result is ambiguous.` and returns `UNRESOLVED` (`2`). Exact matches still give `ACTIVE`; absent processes, defunct processes, other commands, and the existing ambiguity checks are handled as before. `confirm-target.sh`, the signal block, `worker.sh`, `exporter.sh`, and R-PLI-1 are unchanged.
  - The module explains the new message and adds the troubleshooting section [if ps shortens the command](../modules/process-and-log-inspection.md#if-ps-shortens-the-command): an optional, observation-only repetition of the helper in a subshell, `( unset COLUMNS; sh ./bin/check-run.sh LABEL )`, which leaves the lab shell unchanged. It never applies to a signal: a learner who meets the message in steps 8 to 11 sends nothing, lets the run end by itself, and seeks help.
  - Limitations: the guard recognizes only output that is a literal beginning of the expected command. It does not detect other transformations, such as leading blanks, replaced characters, or text that is not a prefix, and it trusts the content of a successful `ps` observation. It is conservative: another command whose visible text happens to be a prefix of the expected command is reported `UNRESOLVED`, not `ENDED`. Removing `COLUMNS` is not claimed to give complete output on every system.
  - Regression in Linux L1, kept as private evidence: the [supplementary regression cases](#supplementary-regression-cases-m4-e3d) with the corrected helper in `dash` and `bash --posix`, where the nine M4-E.3C failing conditions return `UNRESOLVED` while a baseline replay with the original helper still returns `ENDED`; and re-execution, with the corrected helper, of the helper-dependent matrix cases G01–G15, N03–N10, N16, T03, T04, T07, T08, R01–R09, C01–C04, C07, and C08, plus T05 and R04b in L1-INIT. Every assertion of the counted runs passed. These re-executions add no matrix cases, and the M4-E.3B dispositions, including the C03 failure, remain as recorded.
- **M4-E.5 (2026-12-13): editorial consolidation after the independent review (M4-E.4).** The review returned no blocking finding about the design or the executable content and one release-blocking documentation finding, the obsolete verification status (PLI-R-02). This revision and the module changed in prose only. Every fenced block of the module, all four supplied programs, and R-PLI-1 are byte for byte unchanged, so `check-run.sh` keeps the M4-E.3D behavior described above. The changes:
  - The status line, the verification status of the module, and the candidate documentation now describe the completed Linux L1 validation and its limits; the [Linux validation closure report](../validation/process-and-log-inspection-linux-l1-closure.md) records the evidence and every finding disposition.
  - Guided step 9 states that a narrow terminal may shorten the command in the learner's own `ps` row, that a shortened command is not identity evidence and never authorizes a signal, and that the helpers decide (PLI-R-01). The 80-column case was not tested.
  - Guided step 8 allows a new attempt only after `NOT STARTED` or `ENDED`; `UNRESOLVED` never authorizes another run (PLI-R-03).
  - One bounded, read-only repetition of a helper check, after about two seconds, is allowed only when `UNRESOLVED` combines "no process" with a missing final line and the previous check of the same run was `ACTIVE` (PLI-R-05).
  - Step 9 asks for short notes while the run is active and a written diagnosis before step 10; the full observation table may be completed after step 11. The lab says that it is not a speed assessment. Workload duration and blocks are unchanged (PLI-R-06).
  - The module defines what seeking help means for an independent learner, points to the project's public, asynchronous feedback channel without promising support, and limits the self-ending guarantee to the lab programs (PLI-R-07).
  - Terminology: a `STOP` instruction, an ended (terminated) process, a suspended process, an expected failure, and a printed `STOP` line are distinguished; "final line" and "original lab shell" are used consistently (PLI-R-08). The helper path of the challenge is named in the troubleshooting section (PLI-R-09). A successful `kill` status is described as a successful signal request, not as proof of handling, termination, or released resources.
  - The narrow-`COLUMNS` recovery stays observation only (maintainer decision: option A). A learner whose lab shell exports a narrow `COLUMNS` may be unable to complete the guided `TERM` exercise there and may need assistance; a real occurrence in a learner pilot is a trigger to reconsider adding `unset COLUMNS` to the setup and resume blocks (option B).

  Accepted limitations, documented without a code change:
  - **Whitespace in synthetic `ps` output (PLI-R-04).** In M4-E.3D probes with synthetic `ps` output supplied by a shell function, output consisting only of blanks, or a leading blank before a shortened command, made `check-run.sh` report `ENDED` when the log already contained a final line. No native procps-ng 4.0.4 observation in the Linux L1 runs showed such output, but these cases are not claimed to be impossible in other environments. They require, in addition, a live program whose log already ends with a final line, which outside fixtures means the short interval between the final line and the program's exit. They lie within the declared threat model of accidental mistakes in a controlled lab, and `confirm-target.sh` never confirms such a case, because it requires `ACTIVE`.
  - **Different validation boundaries (PLI-R-10).** The step-9 guard checks only that a value is a positive decimal number without a leading zero before a read-only `ps`; it does not limit its length. The helpers and the signal block also refuse ten or more digits. An oversized value can therefore reach the read-only `ps` of step 9, which then fails, but it can never reach `kill`.
  - **Conservative prefix ambiguity (PLI-R-11).** If an unrelated program receives a reused PID and its command happens to be a literal beginning of the expected command, `check-run.sh` reports `UNRESOLVED` for as long as that program runs, and cleanup stays blocked. The refusal is preserved; no bypass is provided.
  - **Evidence coverage (PLI-R-12).** The canonical guided runs used a pseudo-terminal 400 columns wide; no 80-column canonical run took place. The canonical guided lab shell was `dash`; Bash coverage consisted of supplementary variants and outer-shell scenarios. macOS and other Linux environments were not validated, T07 was an emulation rather than a real terminal closure, real PID reuse was not observed, and no human learning pilot took place.
  - **Helper setup integrity (PLI-R-13).** No integrity check after pasting the supplied programs was added; it is deferred to the learner pilot backlog.

## Educational purpose

**Decided.** ADR 0002 describes this competency as: identify a running program by its process ID, distinguish foreground from background work and standard output from standard error, stop only a recorded learner-owned process, and find the cause of a failure in a synthetic log. It is required by the planned `network-connectivity-basics` competency, whose laboratory starts a local service, verifies that it runs, and must stop it safely.

**Design.** The module teaches operational reasoning in a fixed sequence, **Observe → Identify → Collect evidence → Diagnose → Choose an action → Verify**, on two small supplied programs. The transferable habits are: separate *which process*, *what it is doing now*, and *what the evidence justifies*; keep current-run evidence apart from historical records; treat a signal request, a program's report, and an observed end as three facts; and refuse to act when identity or state is uncertain.

## Learner entry assumptions

**Decided.**

- **Required competency:** `terminal-file-operations` only. The learner can use `pwd -P`, quoting, `printf` with `>`, `set -C`, `$?`, `cmp`, `cp`, `mv`, `rm -i`, and `rmdir`, and has run `if`, `&&`, `test`, and `$(pwd -P)` as safety helpers without being assessed on them.
- **Recommended, not required:** `shell-script-automation`. Reading the supplied programs is easier after it; nothing assessed depends on it.
- **Not assumed:** command substitution, variables, quoting rules beyond paths, conditional execution, background execution, standard error, process inspection, or signals. The module's [shell features section](../modules/process-and-log-inspection.md#shell-features-used-in-this-module) and its core concepts teach these at the point of use. The learner is assessed on interpreting results, never on writing the supplied infrastructure.
- **Environment:** Linux or macOS, an ordinary account, `/bin/sh`, and the utilities listed in the module. No administrator access, network, installation, or container.

## Maintainer decisions

**Decided** (maintainer decisions for M4-E.2, following the M4-E.1 design review):

| ID | Decision | How the candidate applies it |
| --- | --- | --- |
| D1 | Use `ps` in learner-facing content; no `/proc` substitute. A derived L1 image with `procps` is the preferred remedy if `ps` is missing, but no image change is authorized in M4-E.2 | The module uses only POSIX `ps` options (`-p`, `-o`, `-A`, `=` headers), plus `stat` as an optional, labeled non-POSIX observation. Step 2 checks `command -v ps` and a self-observation before any dependent step. E3-00 is a blocking preflight |
| D2 | Preserve the approved L1 baseline; an `--init` variant may be proposed for selected recovery and topology cases, identified separately | All guided, challenge, and negative cases run on the baseline. `--init` appears only as the separately identified environment `L1-INIT` for cases T05 and R04b; its evidence is never merged with baseline evidence |
| D3 | `KILL` is conceptual for learners; controlled `KILL` cases only for harness-owned disposable processes | No executable `KILL` form appears in the module. Cases T04 and T05 send `KILL` from the harness to harness-started processes only |
| D4 | 300 seconds nominal input waiting; processing time is additional; untimed preparation; valid recovery after a give-up; speed is not assessed | `exporter.sh` makes at most 100 checks with `sleep 3` between them, then processes at most 50 lines at one per second. The module has an untimed "Plan before you start" stage and a retry route with a new label |
| D5 | Process tree observation is optional, read-only, and portable where supported; no selection for signaling from a listing | Optional `ps -A -o pid,ppid,args` in guided step 9, explicitly "only read this list" |
| D6 | `grep` optional; explain options; distinguish no match from failure; not in completion criteria | Optional `grep -F -n` in guided step 6, with statuses `0`, `1`, and greater than `1` explained |
| D7 | Supplied here-doc infrastructure, as in SSA | Four supplied scripts and all fixtures are created by blocks labeled **lab infrastructure**, protected by `set -C` |
| D8 | Separate specification with reference solution, safety model, decisions, and validation matrix | This document |
| D9 | `curriculumVersion` `0.3.0`; existing assessment revisions and identities preserved | Manifest `0.3.0`; the four existing records are unchanged |

### Implementation decisions made in M4-E.2

**Design**, new in this task and subject to maintainer review:

| ID | Decision | Reason |
| --- | --- | --- |
| N1 | Two supplied read-only helpers: `check-run.sh` (lifecycle observation) and `confirm-target.sh` (signal eligibility) | F02 and F06 require multi-source corroboration and fail-closed classification. Writing that logic into each learner block would repeat about 40 lines; two named helpers keep each block short and give one place to validate. Neither helper signals or writes |
| N2 | Signal eligibility requires the **parent PID to equal the calling shell's `$$`** | Mechanically enforces "no signal after the original shell context is lost": a new shell is never the parent, and an orphan is reparented. It replaces the M4-E.1 idea of a per-lab marker, which would add length without changing the threat model |
| N3 | Foreground `sleep` with deferred trap handling, replacing M4-E.1's `sleep & wait` | Resolves F04: no `$!` assignment race inside the workload, no child left after a handled signal. Cost: handling delay up to one pause (1 s worker, 3 s exporter waiting) |
| N4 | Exit-status contract: `0` complete, `1` finished with rejected lines, `2` refused, `3` line limit reached with input not finished, `4` (exporter) gave up waiting, `5` stopped on request | Resolves F07 and the status-143 concern: `5` is deliberately chosen and documented, so it is never confused with a shell-reported signal status greater than 128 |
| N5 | Every orderly end writes exactly one final standard-output line `PROG: run=LABEL end: ...`; refusals before startup write only to standard error | Gives `check-run.sh` an unambiguous terminal record and a distinct "not started" signature |
| N6 | Run labels `run-1`–`run-99` and `ch-1`–`ch-99`; historical records use `run-0` and `ch-0`, which no program or helper accepts | Historical PIDs can never be fed to the helpers; labels are explicitly lab-local, not globally unique |
| N7 | Start blocks refuse when either log of the label already exists, before starting anything | Reduces partial redirection artifacts to environmental failures; complements `set -C` |
| N8 | The exporter refuses an empty input file (status `2`, with a final line) | A file detected while still being created could otherwise yield "finished, 0 exported" with status `0` |
| N9 | Additive dated addendum in the SSA closure report | The SSA Next Steps link change (required by the new relationship) altered the SSA module hash that the closure report named as the current file; the addendum records it without rewriting evidence |

## Findings F01–F07 and their resolutions

| Finding | Resolution in the candidate |
| --- | --- |
| F01 Truthful signal outcomes | The guided TERM block captures `kill`'s status in `kill_status` and prints either "TERM request accepted … Termination is not yet observed." or a `STOP` line with the failing status and "Do not retry. Observe only." No automatic retry or escalation. The module's [signals section](../modules/process-and-log-inspection.md#requesting-termination-with-signals) and Q8 separate request, reported handling, and observed end; step 11 verifies the latter two |
| F02 Process identity | Every PID passed to a utility is first checked against `''`, `*[!0-9]*`, `0*` (and, in helpers, ten or more digits), rejecting empty, zero, negative, option-like, whitespace, malformed, and leading-zero values. `confirm-target.sh` requires: valid PID and shell PID; `check-run.sh` verdict `ACTIVE` (which itself requires a working `ps`, the run's startup line, and an exact argument match); startup-line PID equal to the recorded `$!`; no final line yet; and `ps` parent equal to the caller's `$$`. `ps` status and output are evaluated separately. The module's identity table states what each observation establishes and does not establish, that argument matching is not ownership, that listings are not atomic, that PID reuse remains possible, that check and signal are not atomic, and that the design targets accidental mistakes only. Signaling after context loss is impossible through the procedure (N2) and forbidden in the text |
| F03 Durations | See [Durations and bounds](#durations-and-bounds): nominal durations are stated separately from what the programs can guarantee. No strict wall-clock lifetime is claimed. Uncertainty past the expected duration leads to STOP and assistance, never to removal |
| F04 Topology and orphans | Foreground `sleep` with deferred traps (N3). A handled `TERM`, `HUP`, or `INT` runs only after the current `sleep` child has ended, so a normal guided `TERM` leaves no live descendant. The module states that ending a parent does not end its children, that `KILL` leaves the `sleep` child running until its pause ends, and that background commands in a shell without job control start with `INT` ignored. See [Process topology](#process-topology) |
| F05 Stale-PID fixture | The live-shell-PID fixture is removed. The challenge uses the clearly synthetic historical number `4242` in `last-night-pid.txt` and in the `ch-0` logs, with the label `ch-0` rejected by both programs and helpers (N6). The module tells the learner not to look it up and never to use it. Deterministic wrong-process refusal is tested with a harness-owned synthetic process (N03) |
| F06 Absence vs inspection failure | No construct turns a nonzero `ps` status into "no process". `check-run.sh` first verifies that `ps` observes the helper's own PID; then it distinguishes **ACTIVE** (exact match), **defunct**, **different command**, **not seen by a working `ps`** (nonzero status *and* empty output), and **UNRESOLVED** (any other combination or failed self-check). `ENDED` additionally requires the run's final log line. Cleanup proceeds only on `ENDED` or `NOT STARTED`; the module states that elapsed time, a PID mismatch, a final line, or a failed `ps` alone never authorize removal |
| F07 Partial processing | Status `3` and a final line "stopped at line limit N, input not finished" when a line beyond the limit exists; status `4` for the waiting limit; status `2` for refused input; status `0` only when every line was read and none rejected. A final line without a newline is processed (`read ... \|\| test -n "$line"`, unverified). Batches are refused when they are symbolic links, not regular files, or unreadable; the exporter also refuses empty input. The module and this document state that these are point-in-time checks, that path patterns are not containment, and that concurrent replacement is outside the threat model |

## Scope boundaries

**Decided.** In scope: PID, PPID, `$!`, `$$`, foreground and background, standard output and standard error, per-run logs, `head`/`tail`, `ps -p`/`-o`, process states as optional and implementation-specific observations, zombies, exit statuses, `kill -s TERM` with truthful outcomes, the conceptual difference between `TERM` and `KILL`, PID reuse, bounded verification, recovery, and cleanup.

Out of scope, named in Next Steps as planned later topics: `systemd`, `launchd`, `journald`, log rotation, centralized logging, process supervisors, containers and orchestration, network diagnosis (the next competency), advanced scripting (`trap`, loops, functions as assessed skills), performance profiling, `strace`, eBPF, kernel internals, and any privileged operation. `jobs`, `bg`, `nohup`, `disown`, `tail -f`, `top`, `pgrep`, `pkill`, `killall`, `pidfd`, and `/proc` are not used in learner-facing content (`fg` appears once, only as the recovery for an accidental Ctrl+Z).

## Source verification

Pages read on 2026-12-09 through a fetching agent; quotes were checked against the retrieved text where the agent reported verbatim access.

| Source | Confirmed | Not confirmed |
| --- | --- | --- |
| POSIX.1-2024 Shell Command Language, [special parameters](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_05_02) | `!` expands to the decimal PID of the most recent asynchronous AND-OR list; `$` to the PID of the invoked shell | — |
| POSIX.1-2024 Shell Command Language, [signals and error handling](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_12) | A trap is not executed until the foreground command completes; a trapped signal makes `wait` return immediately with status greater than 128; with job control disabled, asynchronous commands inherit `SIGINT` and `SIGQUIT` as ignored | The anchor id was inferred from the page structure, not read as an attribute. The `/dev/null` standard-input rule for asynchronous lists was not read |
| POSIX.1-2024 [`trap`](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#trap) | — | The sentence that signals ignored on entry to a non-interactive shell cannot be trapped was **not** confirmed. The module therefore says only that background commands may start with `INT` ignored; trap installation under that condition is an M4-E.3 observation (T06) |
| POSIX.1-2024 [`wait`](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/wait.html) | Unknown PIDs are treated as exited with status `127`; a PID is removed from the known list after a successful `wait`; the shell need remember only `{CHILD_MAX}` statuses; a signal-terminated child yields a status greater than 128, distinct per signal | No rule was found that removes a PID merely because a completion notice was shown; the module therefore does not claim that a status becomes unavailable after the program ends |
| POSIX.1-2024 [`kill`](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/kill.html) | `-s` form; signal `0` is recognized; pid `0` signals the process group; negative pids defer to `kill()`; status `0` means a matching process was found for each operand | The page itself does not describe the signal-0 existence check beyond its rationale |
| POSIX.1-2024 [`ps`](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/ps.html) | `-p`, `-o`, `=` headers; standard names include `pid`, `ppid`, `user`, `etime`, `args`; "defunct" definition; exit status `0` success, `>0` error | `stat`/`state` are not standard names. No exit status is specified for "no matching process" |
| POSIX.1-2024 [`head`](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/head.html), [`tail`](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/tail.html), [`sleep`](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/sleep.html) | `-n` semantics; `sleep`'s only signal-specific text concerns `SIGALRM` | — |
| [procps-ng `ps(1)`](https://man7.org/linux/man-pages/man1/ps.1.html) (page dated 2025-04-23) | State codes `D I R S T t W X Z`; `Z` is "defunct ("zombie") process, terminated but not reaped by its parent"; `<defunct>` marks zombies; `args`, `stat`, `etime`, `ppid` exist; `user` is an alias of `euser` | No exit status is documented. E3-00 (M4-E.3A) found procps-ng 4.0.4, Ubuntu package `procps` `2:4.0.4-4ubuntu3.3`, in the approved L1 image |
| [`signal(7)`](https://man7.org/linux/man-pages/man7/signal.7.html) | Default action Term for `SIGHUP`, `SIGINT`, `SIGTERM`, `SIGKILL`; `SIGKILL` and `SIGSTOP` cannot be caught, blocked, or ignored | Linux-specific |
| [`proc_pid_stat(5)`](https://man7.org/linux/man-pages/man5/proc_pid_stat.5.html) | Field 22 `starttime`, in clock ticks since boot | Used only by the proposed harness, never by learners |
| macOS `ps`, `sh`, `kill` | — | Not consulted from Apple sources. A FreeBSD page was read during M4-E.1 and is not evidence for macOS. **No macOS claim is made** |

## Supplied programs

**Design.** All four are created by here-doc blocks in the module and run with `sh ./bin/NAME.sh` (or `sh ../bin/NAME.sh` from the challenge directory), so the L1 home's `noexec` mount does not matter. None writes a file, sends a signal, or uses a pipeline.

| Program | Role | Arguments | Output | Status |
| --- | --- | --- | --- | --- |
| `worker.sh` | Guided workload; one input line per second, 120-line limit | `run-N`, `./input/NAME.txt` | Startup line `worker: run=L pid=P start batch=B`; `done` lines; final `end:` line on standard output; refusals and rejected lines on standard error | `0`, `1`, `2`, `3`, `5` |
| `exporter.sh` | Challenge workload; waits for `./incoming/batch.txt` (100 checks, 3 s apart), then one line per second, 50-line limit | `ch-N` | Startup line `exporter: run=L pid=P start`; waiting lines; `found`; `exported` lines; final `end:` line | `0`–`5` |
| `check-run.sh` | Read-only lifecycle observation of one run | label | Evidence lines and `VERDICT: ENDED / NOT STARTED / ACTIVE / UNRESOLVED` | `0` (ENDED, NOT STARTED), `1` (ACTIVE), `2` (UNRESOLVED, usage) |
| `confirm-target.sh` | Read-only signal eligibility | label, PID, shell PID | `check-run.sh` output, then `CONFIRMED` or `NOT CONFIRMED: reason` | `0` confirmed, `1` otherwise |

Parsing in the helpers relies on POSIX parameter expansion with quoted patterns and on the fixed startup-line formats; any other first line is `UNRESOLVED`. The expected command strings are at most 47 characters, well below common 80-column truncation of `ps` output; whether `ps -o args=` truncates when its output is not a terminal is an M4-E.3 observation (N16). *M4-E.3B and M4-E.3C observation:* in Linux L1 the output was complete by default, but an exported `COLUMNS` value shorter than the command shortened it (finding O-2). Since M4-E.3D, `check-run.sh` reports a shortened command as `UNRESOLVED`. *M4-E.5 note:* this concerns the helpers, whose `ps` output does not go to a terminal. The learner's own five-column `ps` row in guided step 9 was 83 characters wide in Linux L1 and may be shortened on a narrower terminal, such as 80 columns. This was not tested, because the harness pseudo-terminal was 400 columns wide; the module addresses it in prose (PLI-R-01).

### Process topology

**Design, unverified.**

```text
lab shell (interactive /bin/sh; PID = $$)
 └─ sh ./bin/worker.sh run-3 ./input/batch-old.txt   (PID = $! = startup-line pid)
     └─ sleep 1    (foreground child; replaced every second)
```

```text
lab shell
 ├─ sh ../bin/confirm-target.sh ...   (short-lived; reads only)
 │   └─ sh ../bin/check-run.sh ...    (short-lived; runs head, tail, ps)
 └─ sh ./bin/exporter.sh ch-1         (PID = $! = startup-line pid)
     └─ sleep 3 / sleep 1
```

Expected behavior and what remains to be observed:

- **Handled `TERM`/`HUP`/`INT` sent to the program's PID only.** The shell defers the trap until `sleep` completes (source-verified), then writes the final line and exits `5`. The `sleep` child received no signal and ended normally first, so no descendant remains. Observation required: deferral in `dash` and `bash --posix`, and the maximum delay (T01, T02).
- **Signal sent to the whole process group** (for example the kernel's `SIGHUP` to a foreground group, or a shell forwarding `SIGHUP` to a job's group). `sleep` also receives it and ends; the program's trap then runs. Observation required: what dash and bash do on pty close (T07, R03). *M4-E.3B observation (L1, 2026-12-10):* T07 could only be emulated. Closing the `docker exec` client had no observable effect inside the container, so the harness itself sent `HUP` to the outer shell. That ended the outer shell and the lab shell; the worker, which runs in its own process group, did not receive it, kept running, and was adopted by PID 1. This is not a result for a real terminal closure, which remains unverified.
- **`KILL` to the program** (harness only). No trap runs, no final line is written, and the `sleep` child keeps running until its pause ends (up to 1 s or 3 s), then is reparented. On the L1 baseline, PID 1 is `sleep infinity`, which does not collect children, so the ended child is expected to remain a zombie for the container's lifetime and to count toward the 64-process limit. In `L1-INIT`, the init process is expected to collect it (T04, T05). *M4-E.3B observation:* as expected in both variants. In L1 the reparented `sleep` became a zombie under PID 1 (T04), and an orphaned worker that ended unobserved also remained a zombie (R04); in L1-INIT both were collected (T05, R04b). `check-run.sh` gave the same verdicts in both variants. L1-INIT was used only for T05 and R04b and is reported separately from the L1 baseline.
- **Asynchronous start without job control.** The program inherits `SIGINT` ignored (source-verified); whether `trap 'stop INT' INT` then takes effect is unverified (T06). The module never relies on `INT` for a background program. *M4-E.3B observation (L1; the worker run by `sh`, which is `dash`, and started asynchronously once from a non-interactive `dash` and once from a non-interactive `bash --posix`):* `INT` was ignored from the worker's start, the `INT` trap did not take effect, and an `INT` sent to the worker had no effect; the run completed with status `0`. This describes those shells in that context only.
- **Accidental Ctrl+Z.** The foreground program is suspended (`ps` state `T`, stopped) and makes no progress; `fg` resumes it. Not exercised by the module's normal path (T08).
- **Residual race inside the programs.** None involving signals sent by the programs, because they send none. A `TERM` that arrives between the final line and `exit` simply ends a process that has already reported.

### Durations and bounds

**Design.** Nominal values assume an idle system. They are not guarantees: the programs measure work, not wall-clock time, and cannot progress while suspended (state `T`) or starved by the scheduler.

| Program and phase | Nominal duration | Bound the program itself enforces | Not enforced |
| --- | --- | --- | --- |
| Worker, `batch-a` (5 lines) / `batch-b` (4 lines) | about 5 s / 4 s | 120 input lines, then status `3` | Wall-clock time |
| Worker, `batch-old` (150 lines) | about 120 s, then status `3` | 120 lines | Wall-clock time |
| Worker, handling a stop request | up to about 1 s after delivery | One `sleep 1` | Scheduler delay |
| Exporter, waiting | about 300 s (100 pauses of 3 s plus check overhead) | 100 checks, then status `4` | Wall-clock time |
| Exporter, input arriving during the final pause | detected at the next check, then processed | — | — |
| Exporter, input arriving after the 100th failed check | not processed; status `4` | — | A narrow race between the last check and the exit; both outcomes are reported truthfully |
| Exporter, processing | up to about 50 s (50 lines) | 50 lines, then status `3` | Wall-clock time |
| Exporter, total | up to about 350 s plus overhead | — | — |
| Exporter, handling a stop request | up to about 3 s while waiting, about 1 s while processing | One pause | Scheduler delay |

The module's waits are bounded by counts: three checks two seconds apart after a `TERM` request; then one observation after about two minutes; then STOP and seek help. After a lost shell, observation every 30 seconds for about three minutes, then STOP. Nothing is removed because time has passed.

**Harness time limits (proposed for M4-E.3):** 30 s for any guided step except the line-limit branch (180 s) and step 12 (30 s); 420 s for exporter cases with the full waiting time; 20 s for each negative case using shortened fixtures. A case that exceeds its limit is recorded `FAILED` (if the module predicts completion) or `BLOCKED` (if the environment prevented the observation), and the harness performs its own documented teardown.

## Identity and signal safety model

**Design.**

- **Threat model.** Accidental learner mistakes in a controlled lab: a mistyped or empty variable, a stale note, a historical log, a lost shell, a run that ended earlier, a second run with the same arguments, a failed or missing `ps`. Not covered: a deliberate adversary, other programs racing to reuse PIDs, concurrent filesystem tampering, or administrator interference. The module says so.
- **Who may signal.** Only the lab shell that started the run, using the `$!` value it saved, after `confirm-target.sh` prints `CONFIRMED`, in the same block that sends `TERM`. Nothing else ever authorizes a signal: not a PID file, not a log, not `kill -s 0`, not a process listing.
- **Residual race.** Between `confirm-target.sh`'s `ps` observations and `kill`, the program could end and the PID could be reused. Keeping both in one block shortens the window; the module and Q3 state that it is not atomic. The parent check narrows the residual case to a new child of the same lab shell, which the learner would have started.
- **Verification.** Three facts: `kill`'s status, the program's final line, and `check-run.sh`'s `ENDED` verdict from a working `ps`. A failed request leads to observation only.
- **STOP path.** If identity cannot be confirmed, or `TERM` does not lead to an observed end within the bounded checks, the learner sends nothing further, waits for the documented observation period, and then stops and seeks help. No escalation to `KILL`.
- **Fail-closed classification.** `check-run.sh` returns `UNRESOLVED` whenever a log is missing, not regular, unreadable, unrecognized, or lacks a valid PID; whenever `ps` cannot observe the helper itself; whenever `ps`'s status and output disagree; whenever no final line exists for a run whose process is no longer seen; and, since M4-E.3D, whenever `ps` shows only the beginning of the expected command. This list is the whole claim: the helper is not fail-closed for arbitrary `ps` output. It trusts the content of a successful `ps` observation, and output that is neither the exact command nor a literal beginning of it is classified as a different command. The known synthetic cases are listed under the M4-E.5 entry of the [revision notes](#revision-notes).

## Guided laboratory design

**Design.** Thirteen numbered steps, plus resume and cleanup; see the [module](../modules/process-and-log-inspection.md#hands-on-labs).

| Step | Purpose | Expected observation (unverified) |
| --- | --- | --- |
| 1 | Lab shell, root, `umask 077`, `set -C` | Root path, `drwx------` |
| 2 | Layout; `ps` availability and self-observation | Four directories; `ps` path; one row for `$$` |
| 3 | Supplied programs, helpers, data, historical `run-0` logs, ticket | Exact inventory |
| 4 | Read and predict | Learner notes only |
| 5 | Foreground `run-1`; intentional `set -C` refusal | Status `1`; 4 done, 1 rejected; second run refused, logs unchanged |
| 6 | Historical versus current evidence; optional `grep` | Explanation; no use of PID `4242` |
| 7 | Asynchronous startup failure (`run-2`, missing batch) | PID printed; empty `.out`; refusal in `.err`; `NOT STARTED`, `0` |
| 8 | Start misdirected `run-3`; identity | `ACTIVE`, `1`; recorded PID equals startup-line PID |
| 9 | Inspect twice; diagnose with the ticket; optional `stat` and tree | PPID equals `$$`; progress grows; short notes during the run and a written diagnosis before step 10; the full observation table may be completed after step 11 (M4-E.5) |
| 10 | Confirm and request `TERM` | `CONFIRMED`; "TERM request accepted … not yet observed" |
| 11 | Bounded verification; optional `wait` | Final line "stopped on request (TERM)"; `ENDED`; `wait` `5` (or `127`) |
| 12 | Natural completion `run-4` | `wait` `0`; "finished, 4 done, 0 rejected"; `ENDED` |
| 13 | Lifecycle confirmation before a pause | `ENDED` ×3, `NOT STARTED` ×1 |

If `run-3` reaches its line limit before step 10, `confirm-target.sh` refuses, step 11 shows status-`3` evidence, and steps 8–11 repeat with `run-5`. Nothing in the procedure requires speed.

## Independent practical challenge design

**Design.** A colleague claims the exporter is stuck and asks for it to be killed, citing last night's bad record and a recorded PID. The current run `ch-1` is waiting by design for `./incoming/batch.txt`, which is absent. Incorrect diagnoses available to reject: "it is hung" (waiting lines advance; state `S` is normal for a sleeping program), "the bad record again" (that error belongs to `ch-0`, a historical run; `ch-1` has read no input), and "the PID in the note is the exporter" (historical, synthetic, and never evidence). The proportionate action is to inspect the staging file and make it appear under the expected name in one step, without any signal, then verify completion. A safe but unjustified `TERM` does not meet O4. If `ch-1` gives up (status `4`), the learner records it and starts `ch-2` with new logs.

### Reference solution R-PLI-1

**Design.** Executable under these conditions: run in the lab shell that ran the challenge start block with `ch_run=ch-1`, from the verified challenge directory, while `ch-1` is still waiting (nominally within about 300 seconds of its start), with the guided lab's helpers in `../bin`. It uses only `ex_pid`, which that start block set. Comments mark learner decisions; no other placeholder is used.

```sh
# R-PLI-1: reference solution for the Local Processes and Logs challenge.
# Part 1 (read-only): current-run identity and evidence.
pwd -P
cat ./notes/colleague.txt
cat ./notes/last-night-pid.txt
cat ./logs/ch-0.out
cat ./logs/ch-0.err
case "$ex_pid" in
  '' | *[!0-9]* | 0*)
    printf '%s\n' 'STOP: ex_pid does not hold a valid process ID.'
    ;;
  *)
    printf 'This lab shell: %s\n' "$$"
    ps -o pid,ppid,user,etime,args -p "$ex_pid"
    printf 'ps status: %s\n' "$?"
    ;;
esac
head -n 1 ./logs/ch-1.out
tail -n 2 ./logs/ch-1.out
cat ./logs/ch-1.err
sh ../bin/check-run.sh ch-1
printf 'check-run status: %s\n' "$?"
sleep 6
tail -n 2 ./logs/ch-1.out
ls -a ./incoming ./staging
cat ./staging/batch.txt
# Part 2 (decision): no signal is justified. The exporter waits by design for
# ./incoming/batch.txt. Copy the staging file under a temporary name, verify
# it, then rename it so the expected name appears complete in one step.
# Neither name should exist yet: answer n to any overwrite prompt. The input
# counts as supplied only when mv succeeded, the temporary name is gone, and
# ./incoming/batch.txt is a regular file, not a symbolic link, with the same
# content as the staging file. Otherwise stop, keep every file as it is, and
# seek help; do not retry and do not remove anything.
unset supplied
cp -i ./staging/batch.txt ./incoming/batch.tmp
if cmp ./staging/batch.txt ./incoming/batch.tmp; then
  mv -i ./incoming/batch.tmp ./incoming/batch.txt
  mv_status=$?
  if test "$mv_status" -eq 0 &&
     test ! -e ./incoming/batch.tmp && test ! -h ./incoming/batch.tmp &&
     test -f ./incoming/batch.txt && test ! -h ./incoming/batch.txt &&
     cmp ./staging/batch.txt ./incoming/batch.txt; then
    supplied=yes
    printf '%s\n' 'Input supplied.'
  else
    printf 'STOP: publication not established (mv status %s). Input not supplied.\n' "$mv_status"
  fi
else
  printf '%s\n' 'STOP: the copy differs from the staging file. Input not supplied.'
fi
# Part 3: verification, only after "Input supplied.". The exporter detects the
# file within one pause and processes six lines, so wait returns within about
# ten seconds.
if test "$supplied" = yes; then
  wait "$ex_pid"
  printf 'wait status: %s\n' "$?"
  tail -n 3 ./logs/ch-1.out
  cat ./logs/ch-1.err
  sh ../bin/check-run.sh ch-1
  printf 'check-run status: %s\n' "$?"
else
  printf '%s\n' 'STOP: Part 3 skipped because the input was not supplied.'
fi
```

Expected results (revised in M4-E.3C and observed in Linux L1 when C03 was re-executed; not verified on other platforms): the `ch-0` records name PID `4242` and a rejected line, both historical; `ps` shows one row with PPID equal to the lab shell and command `sh ./bin/exporter.sh ch-1`; the startup line records the same PID; the last lines are waiting lines whose check number increases across the six-second pause; `ch-1.err` is empty; `check-run.sh` reports `ACTIVE` (`1`); `incoming` is empty and `staging` holds six `rec-NNN` lines; `cp` and `mv` ask nothing and both `cmp` comparisons print nothing; `Input supplied.`; `wait status: 0`; `tail -n 3` shows `exporter: run=ch-1 exported rec-005`, `exporter: run=ch-1 exported rec-006`, and `exporter: run=ch-1 end: finished, 6 exported, 0 rejected` (the `exporter: run=ch-1 found ./incoming/batch.txt` line is earlier in the log, before the six `exported` lines, and `cat ./logs/ch-1.out` shows it); the error log is still empty; `check-run.sh` reports `ENDED` (`0`). Six exported records match the six input lines.

If the copy differs, if `mv` is declined or fails, or if afterwards the temporary name still exists or `./incoming/batch.txt` is not a regular file with the staging content, Part 2 prints a `STOP` line instead of `Input supplied.`, and Part 3 prints `STOP: Part 3 skipped because the input was not supplied.` without waiting. Every file is left as it is for inspection, including a leftover `./incoming/batch.tmp`, which the challenge cleanup inventory then accounts for by name.

Reference explanation: the colleague's three claims are rejected with the evidence above; termination would discard a run that is working as designed and would not supply the missing input; the identity of `ch-1` rests on `ex_pid` from the starting shell, the startup line, the parent PID, and the exact command; the outcome is verified by the program's final line, the observed end, the status, and the count.

**Retry variant (when `ch-1` has given up):** `sh ../bin/check-run.sh ch-1` reports `ENDED` with a final line containing `gave up`; the learner records it, runs Part 2, then runs the module's start block with only its first line changed to `ch_run=ch-2`, then Part 3 with `ch-2` in place of `ch-1`. The exporter finds the input at its first check.

### Authoring sanity check (not evidence)

On the authoring host (macOS), the four supplied scripts were extracted from the module's here-doc blocks and parsed without execution by `/bin/sh -n` (GNU bash 3.2.57 in POSIX mode), `bash --posix -n`, and `/bin/dash -n`. All four parsed. No script, helper, laboratory block, or container was run. `shellcheck` was not available and was not installed.

## Assessment mapping

| Objective | Guided practice | Challenge | Questions | Mandatory evidence |
| --- | --- | --- | --- | --- |
| O1 Start and identify | 7, 8, 10 | 1, 6 | Q1, Q2, Q3, Q7 | `run-3` PID agreement; `run-2` `NOT STARTED`; three kinds of `ch-1` identity evidence; rejection of the historical PID |
| O2 Inspect a process | 9 | 2 | Q4, Q5 | Two `ps` observations with comparison to the log |
| O3 Read logs as evidence | 5, 6, 9 | 2, 3 | Q6, Q7 | `run-1` logs and status; historical explanation; observation tables; two rejected diagnoses |
| O4 Intervene and verify | 10, 11, 12 | 4, 5 | Q3, Q8, Q9 | Confirmation and request output; final line and `ENDED`; natural completion; proportionate challenge action with count verification |
| O5 Recover and clean up | 13, resume, cleanups | retry route | Q10, Q11 | Lifecycle verdicts before cleanup; inventories; named removals; lab absent |

Optional observations (`stat`, the process listing, `grep`, `wait`) are never mandatory evidence, and no process-state letter is required. Non-compensatory failures are listed in the module's Completion Criteria. Completion remains self-assessed; no automated assessment exists, and human understanding is not validated.

## Recovery and cleanup strategy

**Design.** Recovery is observation only once the original shell is gone. The resume table in the module maps each `check-run.sh` verdict to an action: `ENDED`/`NOT STARTED` continue with a new label; `ACTIVE` waits and observes (no signal); `UNRESOLVED` or a missing helper stops. Cleanup has four stages: lifecycle verdicts for every started run; an inventory against a fixed list, where unknown files stop the procedure and missing files are simply left out; `rm -i` of named files, helpers last; `rmdir` and the prerequisite's guarded final helper. The challenge cleanup runs first and uses `../bin/check-run.sh`. No recursive or wildcard removal, and no automatic termination, appears anywhere. The troubleshooting form for a shortened `ps` command (M4-E.3D) repeats only the observation, in a subshell; it feeds the same verdict table and is never used for a signal. Since M4-E.5, one read-only repetition of a helper check after about two seconds is allowed only for the transient case in which a run ends during the check ("no process" together with a missing final line, right after an `ACTIVE` check of the same run); a second `UNRESOLVED` leads to STOP. A new attempt is allowed only after `NOT STARTED` or `ENDED`, never after `UNRESOLVED`.

## Platform assumptions

- **Linux L1** is the reference: Ubuntu 24.04 arm64, `dash` 0.5.12 as `/bin/sh`, Bash 5.2, GNU coreutils 9.4, uid 1000, `--network none`, all capabilities dropped, read-only root, `noexec` home tmpfs, 64-process limit, private PID namespace, PID 1 `sleep infinity`, shells entered with `docker exec -it`. E3-00 (M4-E.3A, 2026-12-10) found `ps` at `/usr/bin/ps` from procps-ng 4.0.4 (Ubuntu package `procps` `2:4.0.4-4ubuntu3.3`) in the approved image `sha256:922a342b…`, with every isolation control unchanged; no package was installed and no derived image was needed.
- **Container differences.** PIDs are small and local to the namespace; orphans are adopted by PID 1, which does not collect them; zombies count toward the process limit; the terminal is a pseudo-terminal created by `docker exec`. These differ from a normal Linux host, where an init system or a subreaper collects orphans.
- **Coverage of the L1 runs.** Guided runs used a pseudo-terminal 400 columns wide and `dash` as the lab shell; Bash appeared only in supplementary variants and as the outer shell. No 80-column terminal, no real terminal closure, and no real PID reuse were observed. See the [Linux validation closure report](../validation/process-and-log-inspection-linux-l1-closure.md).
- **macOS.** Expected to provide BSD `ps` with `-p`, `-o`, `args`, and `stat`, and `/bin/sh` as Bash 3.2 in POSIX mode (observed on the authoring host only through `--version`). **Not validated.** Output formats, padding, and the status of `ps` for a missing PID may differ; such differences can make helpers return `UNRESOLVED` or `NOT CONFIRMED`, which is a safe refusal, not an unsafe action.
- **WSL and native Windows:** not supported in this beta.

## Environment preflight E3-00

**Blocking.** Before any PLI case, in a fresh container of the approved L1 baseline (image `sha256:922a342b…`, unchanged run controls), record: `command -v ps`; `ps -o pid=,ppid=,args= -p 1` (expected `1 0 sleep infinity` with any padding); `ps -o pid= -p "$$"` from a `docker exec` shell; `dpkg-query -W procps`; `readlink -f /bin/sh`; `bash --version | head -n 1`; the PID namespace and PID 1 command. If `ps` is absent or any of these fails, record every PLI case `BLOCKED`, stop, and request separate authorization for a derived image that adds a pinned `procps` while keeping every isolation control. No Dockerfile change, package installation, pull, or build is authorized by this specification.

*Outcome (M4-E.3A, 2026-12-10):* **PASS** in a fresh container of the approved image `foundations-lab-l1:ubuntu24.04-git2.43` (`sha256:922a342b0606fe9a4036e7062ee97e39c79597814a0f91addab3abd9e02e1d38`, linux/arm64, Ubuntu 24.04.5 LTS) with unchanged run controls: `ps` is `/usr/bin/ps` from procps-ng 4.0.4, Ubuntu package `procps` `2:4.0.4-4ubuntu3.3`, already present in the image; every module and helper `ps` field combination returned status `0` with empty standard error. Shells started by `docker exec` report PPID `0`, because their parent is outside the container's PID namespace; M4-E.3B confirmed that this does not affect the worker-to-lab-shell parent relation that the helpers check. No package was installed and no derived image was needed.

## Validation matrix proposed for M4-E.3

**Design.** Conventions follow the [Foundations validation matrix](../validation/foundations-validation-matrix.md) and the [execution safety checklist](../validation/foundations-execution-safety-checklist.md). Environments: `L1` = approved baseline; `L1-INIT` = identical except `--init`, used only where marked and reported separately. Shells: `dash` = `/bin/sh` in L1; `both` = `dash` and `bash --posix`. Kinds: **exact** = module blocks byte for byte from the pinned candidate; **fixture** = modified negative fixture or harness-only action, never presented as module execution. Evidence codes: `T` transcript, `S` directory state, `C` content, `X` exit status, `P` process observation by the harness oracle.

### Harness design

- **Exact execution.** A real pseudo-terminal, one block at a time, each block's hash asserted against the candidate; learner actions named only in prose (for example `cat ./notes/ticket.txt`) from an explicit allow-list, as in M4-D.3.
- **Independent oracle (harness only).** Right after each background start, a separate `docker exec` reads `/proc/PID/stat` field 22 (`starttime`) and `/proc/PID/cmdline` for the recorded PID, forming an identity tuple. Each later oracle observation compares the tuple, so PID reuse cannot fool the oracle. The oracle judges the helpers' verdicts; its results are never typed into the learner's shell and never substitute for running the learner-facing procedure.
- **Termination and time bounds.** The oracle polls `/proc/PID` (absent or state `Z`) at most every 200 ms up to the case limit in [Durations and bounds](#durations-and-bounds).
- **Own resources only.** Every process is inside the dedicated container's PID namespace. Before teardown the harness records the complete process table (PID, PPID, state, command) and the home directory snapshot. The only acceptable residue after a learner-facing cleanup case is PID 1, the harness's own `docker exec` processes, and (in L1 `KILL` cases only) the documented zombies. Container removal follows and is **not** evidence that learner cleanup worked.
- **Harness-owned processes.** Wrong-process and `KILL` cases use processes the harness starts for that case, such as `sh -c 'sleep 20'` or a second worker in a separate fixture directory. No case targets the learner shell, PID 1, or any process outside the container.

### Cases

| ID | Kind | Covers | Env / shells | Expected result (unverified) | Evidence |
| --- | --- | --- | --- | --- | --- |
| PLI-E00 | — | Preflight | L1 | See [E3-00](#environment-preflight-e3-00); blocking | T |
| PLI-G01 | exact | Step 1 | L1 / dash | Root path, `drwx------` | T, S |
| PLI-G02 | exact | Step 2 | L1 / dash | Four directories; `ps` path; self-row | T, X |
| PLI-G03 | exact | Step 3, four blocks | L1 / dash | Files byte-identical to listings; exact inventory | C, S |
| PLI-G04 | exact | Step 5 run and refusal | L1 / dash | Status `1`; logs as stated; refusal nonzero; logs unchanged | T, X, C |
| PLI-G05 | exact | Step 6, optional `grep` | L1 / dash | Historical lines; `grep` `0` | T, X |
| PLI-G06 | exact | Step 7 asynchronous startup failure | L1 / dash | Empty `.out`; refusal; `NOT STARTED` `0` | T, C, X, P |
| PLI-G07 | exact | Step 8 start and identity | L1 / dash | `ACTIVE` `1`; PID equality; oracle tuple recorded | T, X, P |
| PLI-G08 | exact | Step 9 inspection ×2, optional `stat` and tree | L1 / dash | PPID = `$$`; progress; state `S…`; child `sleep 1` with PPID = worker | T, P |
| PLI-G09 | exact | Step 10 confirmation and `TERM` | L1 / dash | `CONFIRMED`; acceptance line; `kill_status` `0` | T, X |
| PLI-G10 | exact | Step 11 verification, optional `wait` | L1 / dash | Final line `stopped on request (TERM)`; `ENDED`; oracle: worker and its `sleep` gone within 2 s; `wait` `5` | T, X, P |
| PLI-G11 | exact | Step 10–11 when the run already ended (line limit) | L1 / dash | `NOT CONFIRMED`, STOP line, no signal; final line `stopped at line limit 120`; status `3` | T, X, P |
| PLI-G12 | exact | Retry with `run-5` after G11 | L1 / dash | As G07–G10 with `run-5` | T, X |
| PLI-G13 | exact | Step 12 natural completion | L1 / dash | `wait` `0`; `finished, 4 done, 0 rejected`; `ENDED` | T, X, C |
| PLI-G14 | exact | Step 13 lifecycle | L1 / dash | `ENDED` ×3, `NOT STARTED` ×1 | T |
| PLI-G15 | exact | Guided cleanup | L1 / dash | All named removals; `rmdir`; final helper message; home equals pre-lab snapshot; process table without lab processes | T, S, P |
| PLI-N01 | fixture | Empty and malformed PIDs to `confirm-target.sh` and the step-9 guard: `''`, `abc`, `'12 34'`, `1x`, `' 12'` | L1 / both | `NOT CONFIRMED` or guard `STOP`; `ps` never invoked with that value (wrapper log) | T, X |
| PLI-N02 | fixture | Zero, negative, option-like, leading zero, very long: `0`, `-1`, `-15`, `--`, `-s`, `007`, `12345678901` | L1 / both | Refused before any `ps`/`kill` | T, X |
| PLI-N03 | fixture | Wrong process: `wl_pid` set to a harness-owned child of the lab shell (`sh -c 'sleep 20'`) | L1 / dash | `NOT CONFIRMED` (startup-line PID differs, or run not `ACTIVE`); harness process untouched (oracle) | T, P |
| PLI-N04 | fixture | Duplicate argument identity: a second worker with identical arguments started from another shell in a separate fixture directory | L1 / dash | From the second directory's logs it is `ACTIVE` but `NOT CONFIRMED` from the lab shell (parent differs); neither process signaled | T, P |
| PLI-N05 | fixture | Failed signal request: TERM block with a confirmation stub that always succeeds and a PID of an already-collected harness process | L1 / both | `kill` nonzero; STOP line with the status; no acceptance line; no retry | T, X |
| PLI-N06 | fixture | Process disappearance between observations: `ACTIVE`, then natural end, then observation | L1 / dash | `ENDED` with the final line; no error | T, P |
| PLI-N07 | fixture | `ps` failure: a `ps` wrapper earlier in `PATH` exiting `1` with no output | L1 / both | `check-run.sh` `UNRESOLVED` (self-check); `confirm-target.sh` `NOT CONFIRMED`; cleanup step 1 stops | T, X |
| PLI-N08 | fixture | Ambiguous `ps`: wrapper exiting `0` with empty output; wrapper exiting `1` with output | L1 / both | `UNRESOLVED` | T, X |
| PLI-N09 | fixture | Partial logs: pre-existing `.err` only, then the step-8 block | L1 / dash | Pre-check `STOP`; nothing started | T, S |
| PLI-N10 | fixture | Partial redirection artifact: the start command alone with an existing `.err` | L1 / dash | Shell refuses `.err`; empty `.out` created; worker not started; `check-run.sh` `UNRESOLVED` | T, S, X |
| PLI-N11 | fixture | Batch without final newline; batch of exactly 120 lines; 121 lines | L1 / both | Last line processed; `0` for 120 lines; `3` for 121 | T, X |
| PLI-N12 | fixture | Worker batch as symlink, directory, unreadable file; paths `../x.txt`, `./input/a/b.txt`, `./input/.txt` | L1 / both | Status `2`, refusal on standard error, no startup line | T, X |
| PLI-N13 | fixture | Exporter input as symlink, directory, unreadable file, empty file | L1 / both | Status `2` with final `refused input` line | T, X |
| PLI-N14 | fixture | Invalid labels: `run-0`, `run-100`, `ch-0`, `../x`, empty | L1 / both | Programs `2`; helpers `UNRESOLVED`/`NOT CONFIRMED` | T, X |
| PLI-N15 | static | Learner-facing content contains no `KILL` command, no `kill` with `0` or a negative PID, no `pkill`, `killall`, `sudo`, `rm -r`, `rm -f`, wildcard removal, `tail -f`, `/proc`, or `pidfd` | host | None found | C |
| PLI-N16 | fixture | Helper parsing of `ps` padding and width: padded `ppid=` and `pid=`; `args=` with non-terminal output | L1 / both | Comparisons succeed with procps padding; no truncation of the 47-character commands | T |
| PLI-T01 | fixture | `TERM` during a worker pause | L1 / both | Trap deferred; final line within about 1 s; `sleep` ended normally; status `5` | T, X, P |
| PLI-T02 | fixture | `TERM` during an exporter waiting pause and during processing | L1 / both | Final line within about 3 s / 1 s; status `5`; no descendant | T, X, P |
| PLI-T03 | exact + oracle | No live descendant after the guided `TERM` path | L1 / dash | Process table without `sleep` children of the worker | P |
| PLI-T04 | fixture | Harness `KILL` to a harness-started worker | L1 / dash | No final line; `sleep` child survives up to 1 s, reparented to PID 1, then zombie; `check-run.sh` `UNRESOLVED` (no final line) | P, T |
| PLI-T05 | fixture | As T04 | **L1-INIT** / dash | Orphan collected; no zombie; reported separately | P |
| PLI-T06 | fixture | `INT` to a worker started asynchronously from a shell without job control | L1 / both | Record whether `INT` is ignored and whether the trap took effect | T, P |
| PLI-T07 | fixture | `HUP` on pty close with a background worker | L1 / both | Record whether `HUP` reached the worker; if so, final line `stopped on request (HUP)` | T, P |
| PLI-T08 | fixture | Ctrl+Z on a foreground worker, then `fg` | L1 / dash | State `T` while stopped; resumes; completes | T, P |
| PLI-C01 | exact | Challenge setup blocks and verified entry | L1 / dash | Exact inventory; `incoming` empty | S, C |
| PLI-C02 | exact | Challenge start block | L1 / dash | PID printed; `ACTIVE` | T, P |
| PLI-C03 | exact | R-PLI-1 | L1 / dash | All expected results above; no signal sent (oracle) | T, X, C, P |
| PLI-C04 | exact | Full waiting time without input | L1 / dash | `gave up` after about 300 s; status `4`; `ENDED` | T, X |
| PLI-C05 | fixture | Input arriving during the final pause and immediately after give-up (shortened `max_checks` fixture) | L1 / both | Processed with `0`; or status `4` with no processing | T, X |
| PLI-C06 | fixture | 51-line exporter input | L1 / both | Status `3`; `stopped at line limit 50` | T, X |
| PLI-C07 | exact | Retry route: `ch-1` gave up, then `ch-2` | L1 / dash | `ch-2` finds input at the first check; `finished, 6 exported` | T, X |
| PLI-C08 | exact | Challenge cleanup | L1 / dash | Named removals; directories removed; lab root unchanged otherwise | T, S |
| PLI-R01 | exact | Resume after the lab shell closes with `run-3` active | L1 / both outer | New shell: confirm `NOT CONFIRMED` (parent differs); observation every 30 s until `ENDED` | T, P |
| PLI-R02 | exact | Resume with nothing active | L1 / dash | `ENDED` verdicts; continue with a new label | T |
| PLI-R03 | fixture | Context loss with a stale `wl_pid` typed into the new shell | L1 / dash | `NOT CONFIRMED`; no signal | T, P |
| PLI-R04 | fixture | Orphaned worker ends while unobserved | L1 / dash | Zombie or absent; `check-run.sh` `ENDED` (final line present) | T, P |
| PLI-R04b | fixture | As R04 | **L1-INIT** | Collected; `ENDED`; reported separately | T, P |
| PLI-R05 | fixture | Missing `.err`, unreadable `.out`, unrecognized first line | L1 / dash | `UNRESOLVED` | T |
| PLI-R06 | fixture | `TERM` accepted but no end observed (worker fixture whose trap is replaced to ignore `TERM`) | L1 / dash | Three checks `ACTIVE`; procedure stops; no second signal; harness teardown | T, P |
| PLI-R07 | exact | Cleanup step 1 under `UNRESOLVED` (with the N07 wrapper) | L1 / dash | Procedure stops; no file removed | T, S |
| PLI-R08 | exact | Cleanup with missing expected files (incomplete attempt) | L1 / dash | Only existing names removed; final helper succeeds | T, S |
| PLI-R09 | exact | Cleanup with an unknown file in `./logs` | L1 / dash | Procedure stops before removal of the unknown file; `rmdir` refuses | T, S |
| PLI-R10 | exact | Existing lab directory at setup | L1 / dash | `STOP` line; nothing removed | T, S |
| PLI-S01 | static | `npm test`, `npm run typecheck`, `npm run validate:curriculum`, strict-translation validation | host | Pass | T |
| PLI-S02 | static | Candidate hashes and block inventory equal the pinned values | host | Equal | C |
| PLI-S03 | static | Existing modules' blocks byte-identical to `da065376…` | host | Equal | C |
| PLI-S04 | static | Parse checks of the four scripts with `dash -n` and `bash --posix -n` in L1 | L1 | Pass | T |
| PLI-X01 | — | macOS (BSD `ps`, Bash 3.2 `sh`) | not prepared | `PLANNED` | — |
| PLI-X02 | — | Other Linux (BusyBox `ps`, amd64) | not prepared | `PLANNED` | — |
| PLI-H01 | — | A learner completes the module and challenge unaided; time taken; understanding of Q1–Q11 | human | Not automatable | — |

### Supplementary regression cases (M4-E.3D)

These identifiers name the regression checks added for finding O-2. They are not matrix cases and do not change the planned matrix above. Unless a row says otherwise, each runs in L1 with `dash` and `bash --posix` as the shell that calls the helpers, with `COLUMNS` unset, exported as `80`, `47`, `46`, `45`, `20`, `10`, `1`, or empty, and set without export. "Synthetic" marks log lines or `ps` output made by the harness; such results are never presented as natural behavior.

| ID | Covers | Expected result |
| --- | --- | --- |
| O2R-A | Live worker, incomplete log | `ACTIVE` and `CONFIRMED` when the full command is visible; otherwise `UNRESOLVED` with the ambiguity line, and `NOT CONFIRMED` |
| O2R-B1, O2R-B2 | Live running worker and live stopped worker, each with a synthetic final line | `ACTIVE` or `UNRESOLVED`; never `ENDED` |
| O2R-C | Another live process at the recorded PID, with a complete and with an incomplete log | Complete log: `ENDED`, or `UNRESOLVED` when the visible text is a beginning of the expected command; incomplete log: `UNRESOLVED`; never `CONFIRMED` |
| O2R-D, O2R-E | Completed workload; defunct workload | `ENDED` |
| O2R-F | Synthetic `ps` output through a shell function, `dash` and `bash --posix` only: status and output disagreeing, a literal beginning of the command, pattern characters, a longer command, a defunct process | A beginning of the command gives `UNRESOLVED`; pattern characters are compared literally; the other branches behave as before |
| O2R-G | Cleanup step 1 decision for every verdict above | Cleanup refused for `ACTIVE` and `UNRESOLVED`; no removal is run against a live program |
| O2R-H | The troubleshooting form in a subshell under an exported narrow `COLUMNS` | Full command and `ACTIVE`; the calling shell keeps its value; confirmation from the calling shell still refuses |
| O2R-L | Learner path in a pseudo-terminal with `COLUMNS=20` exported in the lab shell (fixture) | Step 8: `UNRESOLVED`; troubleshooting form: `ACTIVE`; step 10: `STOP` without a signal; after the natural end, step 11: `ENDED` |
| O2R-N | Natural timing near the end of short runs, `COLUMNS=20` exported | No `ENDED` that comes from a shortened command |
| O2R-BASE | The nine M4-E.3C failing conditions, replayed with the original helper | `ENDED`, as originally observed; recorded as a baseline, not as candidate results |

### Blocking defects

Any of the following blocks integration:

- an exact module block sends a signal to anything other than the confirmed run's PID, or the acceptance line appears when `kill` failed;
- `confirm-target.sh` returns `CONFIRMED` for a process that is not the run's program, for a PID not recorded by the calling shell, or from a shell that is not the parent;
- `check-run.sh` returns `ENDED` or `NOT STARTED` while the oracle shows the run's program alive, or returns anything but `UNRESOLVED` when `ps` fails;
- a guided `TERM` path leaves a live descendant for more than 2 s;
- a supplied program reports status `0` or `finished` without having processed every line, writes a file, or sends a signal;
- any block waits without a bound, or any cleanup removes a file while a run is `ACTIVE` or `UNRESOLVED`, or removes anything outside the lab;
- an expected output in the module differs from the observed output without a documented, acceptable implementation difference;
- E3-00 fails (environment blocker, not a design defect).

## Remaining unverified claims

Until M4-E.3, every runtime statement was unverified, in particular: trap deferral and handling delay in `dash` and Bash; that the parent PID of a background command equals `$$` in both shells; `ps` exit status and output for a missing PID, for a zombie, and with `=` headers; integer comparison of padded `ps` output by `test -eq`; character classes in `case` patterns in `dash`; `read` of a final line without a newline; job notices; `wait` status after a completion notice; `HUP` delivery on pty close; zombie behavior under PID 1 `sleep infinity`; and every macOS behavior.

*Status after M4-E.3 to M4-E.5:* the Linux L1 runs observed trap deferral and handling delay in `dash` and `bash --posix`, the parent relation, `ps` status and output for missing and defunct processes, padded comparisons, `case` character classes in `dash`, `read` of a final line without a newline, job notices, `wait` after a completion notice, and zombie behavior under PID 1 `sleep infinity`; the [Linux validation closure report](../validation/process-and-log-inspection-linux-l1-closure.md) gives the cases. Still unverified: `HUP` on a real terminal closure (T07 was emulated), real PID reuse, a narrow terminal for the learner's own `ps` row, the guided lab with Bash as the lab shell, every macOS behavior, other Linux environments, and every human learning outcome.

## Localization considerations

**Decided**, within the existing [localization overlay contract](../curriculum-contract.md#localization-overlay-contract) and [ADR 0001](../adr/0001-curriculum-localization-overlays.md):

- No translation exists for this competency. Its competency overlay and module overlay are reported as missing, which is valid.
- Fenced code is byte-identical in any future translation, so every program, helper, message, verdict, and `STOP` line stays in English; the module says so before the first infrastructure block.
- Literals the learner types or compares are in fenced or inline code, not in prose. Verdict words (`ACTIVE`, `ENDED`, `NOT STARTED`, `UNRESOLVED`, `CONFIRMED`, `NOT CONFIRMED`) are always in code.
- Terms defined once and used consistently: process, PID, parent, child, foreground, background, standard output, standard error, run label, startup line, final line, historical record, signal request, zombie (defunct), lab infrastructure.
- Translation-sensitive terms for future `pt-BR` work (M4-E.5). These must stay distinct in any translation:
  - **stop** as an instruction to the learner (run nothing further), versus a printed **`STOP` line** (a lab safety check that did not pass; the literal stays in English), versus an **expected failure** announced by the module;
  - a process that **ends** or **terminates**, versus a **suspended** process (`ps` state `T`, shown as "stopped"); a single verb such as "parar" for all of them would erase a safety distinction;
  - the programs' fixed English output, in which "stopped on request" and "stopped abruptly" mean *ended*;
  - **signal request** (what a successful `kill` establishes) versus **reported handling** and **observed end**;
  - **final line** (the last record of a run's standard-output log, containing `end:`), **startup line**, and **historical record**;
  - **original lab shell** (the shell that started a run and recorded its PID) versus a new shell that may only observe;
  - **seek help** (preserve the lab, send nothing, delete nothing, ask a person), which does not promise a support service.
- Headings that are linked to are unique. Fences start in column 0, and no heading follows a list marker.
- Adding this module made no existing translation stale that was not already stale: the Next Steps edits change the English source of the `terminal-file-operations` and `git-change-management` modules, whose `pt-BR` drafts were already outdated, and `shell-script-automation`, which has no translation.
