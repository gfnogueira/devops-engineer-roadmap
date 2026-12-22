# Local Processes and Logs — Linux L1 Validation Closure Report

**Status: Linux L1 validation complete with documented limitations.** The [validation matrix in the specification](../specifications/process-and-log-inspection.md#cases) planned 66 identifiers. The environment preflight passed in task M4-E.3A, and 62 identifiers were executed in task M4-E.3B on 2026-12-10: 61 `PASS` and 1 `FAIL` (C03). Three identifiers were not executed: X01 and X02, which need other environments, and H01, a human learner. Targeted remediation (M4-E.3C, 2026-12-11) and a lifecycle safety remediation (M4-E.3D, 2026-12-12) followed, each with its own regression runs. An independent technical review (M4-E.4) found no blocking defect in the design or the executable content, and a prose-only consolidation (M4-E.5, 2026-12-13) resolved its findings. A later editorial successor of the module, which links Network Connectivity Diagnosis, is bound in [editorial successor](#editorial-successor-m4-f2-to-m4-f5-2026-12-14). This report summarizes external evidence. It does not validate the module on other platforms, it does not record any publication or consumer integration, and it does not show that any learner understands the material.

## Executive summary

- **Scope.** The [Local Processes and Logs module](../modules/process-and-log-inspection.md) and the reference solution R-PLI-1 of its [specification](../specifications/process-and-log-inspection.md) were exercised block by block in disposable Linux containers. The guided lab ran through a real pseudo-terminal with `dash` as the lab shell. Failure, signal, and recovery cases used narrower fixtures that run the exact helper text, and Bash was used in supplementary variants and as the outer shell.
- **Result.** The original matrix run (M4-E.3B) passed 61 of 62 executed cases. The single failure, C03, was a wrong expected result in the specification, not wrong behavior. That run also exposed a defect in R-PLI-1's publication step and an inaccurate sentence about `wait`. A follow-up investigation then confirmed a lifecycle defect in the helper `check-run.sh`: with a narrow, exported `COLUMNS` value, it could report a live run as `ENDED`. All of these were corrected and checked again. The last counted regression runs passed every assertion: 252 of 252 in L1, 7 of 7 in L1-INIT, and 533 of 533 supplementary.
- **What this establishes.** In this image, on this architecture, with the tested shells, the module's documented commands behaved as the corrected module states. The confirmation helper never confirmed a target that was not the original lab shell's active run. Every signal sent by a learner-facing block went only to a confirmed run. The reference challenge solution met every mechanical criterion, and the cleanup procedures refused to remove files while a run was `ACTIVE` or `UNRESOLVED`.
- **What it does not establish.** That a beginner understands the concepts, diagnoses the runs independently, makes the right decision, or completes the lab in the available time. It also says nothing about macOS, WSL, other Linux environments, a narrow terminal, a real terminal closure, or real reuse of a process ID. See [Remaining limitations](#remaining-limitations).

## Competency identity

| Item | Value |
| --- | --- |
| Competency | `process-and-log-inspection`, "Local Processes and Logs", Foundations |
| Assessment revision | `1` (unchanged throughout) |
| Required competency | `terminal-file-operations` only; `shell-script-automation` is recommended order, not a requirement |
| Curriculum version | `0.3.0`, fifth position in the Foundations track |
| Competency record | `curriculum/competencies/process-and-log-inspection.json`, SHA-256 `04d9fc0040080b58a073ee55a8e6cdaaac9ff5551021b76356834e4dd8732aca`, unchanged throughout |
| Translation | None; no locale overlay exists |

## Declared threat model

The lab's identity and signal design addresses **accidental mistakes in a controlled lab**: a mistyped or empty variable, a stale note, a historical log, a lost shell, a run that already ended, a second run with the same arguments, and a failed or missing `ps`. It does not address a deliberate adversary, other programs racing to reuse process IDs, concurrent filesystem tampering, or administrator interference. The module and the [specification](../specifications/process-and-log-inspection.md#identity-and-signal-safety-model) state this. Every result below is to be read within that model.

## Environment

| Item | Value |
| --- | --- |
| Image tag | `foundations-lab-l1:ubuntu24.04-git2.43` |
| Image ID | `sha256:922a342b0606fe9a4036e7062ee97e39c79597814a0f91addab3abd9e02e1d38`, unchanged in every phase and started by ID with `--pull=never` |
| Base | Ubuntu 24.04.5 LTS (arm64), as in the [Linux environment record](foundations-linux-environment.md) |
| Definition | [`environment/linux-l1.Dockerfile`](environment/linux-l1.Dockerfile), unchanged; no package was installed and no derived image was built |
| Architecture and runtime | aarch64; Linux `7.0.14-linuxkit` in a Docker Desktop VM; Docker Engine 29.9.1 |
| Shells | `/bin/sh` → `/usr/bin/dash` (dash 0.5.12-6ubuntu5); GNU bash 5.2.21 (`bash --posix` for comparison) |
| `ps` | `/usr/bin/ps`, procps-ng 4.0.4, Ubuntu package `procps` `2:4.0.4-4ubuntu3.3`, already present in the image |
| Utilities | GNU coreutils 9.4 |
| Identity | uid 1000, gid 1000 (`ubuntu`), not root |
| Pseudo-terminal | Created by the harness with 60 rows and 400 columns in every phase |
| Controlled variables | `LC_ALL=C`, `TZ=UTC`, `HOME=/home/ubuntu` |

**Isolation, asserted for every container from `docker inspect` and from inside it:** `--network none` (loopback only); all capabilities dropped, with all capability sets `0`; `no-new-privileges` (`NoNewPrivs: 1`); default seccomp filter (`Seccomp: 2`); not privileged; read-only root filesystem; no bind mounts, volumes, or devices; no container socket; 256 MiB memory without swap, 1 CPU, 64 processes; private IPC. The only writable location is a 64 MiB tmpfs at `/home/ubuntu` (mode `0700`, `nosuid,nodev,noexec`). PID 1 is `sleep infinity`, which does not collect orphaned processes.

**L1 and L1-INIT.** `L1` is the approved baseline above. `L1-INIT` is identical except that the container starts with an init process (`--init`) as PID 1, which collects orphans. It was used only for T05 and R04b, as decided in the specification, and its results are reported separately and never added to the L1 totals.

**Container differences that matter for this module.** Process IDs are small and local to the container. Shells entered with `docker exec` report a parent PID of `0`, because their parent is outside the container's PID namespace; the worker's parent relation to the lab shell, which the helpers check, was unaffected. Orphans are adopted by PID 1 and, in L1, remain zombies. These conditions differ from a normal Linux host.

## Execution and isolation boundaries

- **Exact execution.** Guided, challenge, and cleanup cases sent each fenced block byte for byte from the pinned module revision, through a pseudo-terminal, one block at a time. The driver asserted each block's hash before use. Learner actions named only in prose, such as `cat ./notes/ticket.txt` or the helper commands of step 13, were sent from exact allow-lists.
- **Fixtures.** Negative, signal, and recovery cases used narrower fixtures: the exact helper and program text with a harness-made condition, such as a `ps` wrapper earlier in `PATH`, a synthetic log line, or a harness-owned process. They are labeled as fixtures and are not presented as module execution.
- **Synthetic observations.** Some supplementary cases supplied synthetic `ps` output through a shell function. Their results describe the helpers' logic, not native procps behavior.
- **Independent oracle.** The harness read `/proc` (process start time, command line, and state) from a separate `docker exec` session, to judge whether a process was really alive and was the same process. The oracle was never shown to or typed into the learner's shell, and `/proc` is not part of the learner-facing content.
- **Signals.** Learner-facing blocks sent `TERM` only through the module's confirmed step 10 block. Every other signal (`KILL` in T04 and T05, `INT` in T06, the emulated `HUP` in T07, and stop, continue, and `TERM` in the O-2 fixtures) was sent by the harness, and only to processes the harness owned inside the dedicated container.
- **Resources.** Each phase created only its own containers and removed all of them: 1 in M4-E.3A, 15 in M4-E.3B (13 L1 and 2 L1-INIT), 7 in M4-E.3C, and 15 in M4-E.3D. Images, volumes, networks, and the image's own metadata were identical before and after each phase. Container removal is not evidence that the learner cleanup worked; the cleanup cases checked that separately.

## Historical validation matrix (M4-E.3B)

These are the dispositions recorded on 2026-12-10 against the M4-E.3B candidate. They are not rewritten. Later re-executions are reported in their own sections and are not additional matrix cases.

| Identifiers | Covers | Disposition | Notes |
| --- | --- | --- | --- |
| E00 | Environment preflight | PASS (M4-E.3A) | `ps` present and every module and helper field combination returned status `0` |
| G01–G06 | Lab shell, layout, supplied files, foreground run and refusal, historical records, asynchronous start failure | PASS | Supplied files byte-identical to the listings; refusal status `2` with "File exists"; `NOT STARTED` with status `0` |
| G07–G10 | Misdirected run, identity, two inspections, confirmed `TERM`, verification | PASS | `CONFIRMED`; worker ended 0.74 s after the request; `ENDED`. The optional `wait` printed `127`, see CF-3 |
| G11–G12 | Line-limit path and retry with `run-5` | PASS | `NOT CONFIRMED`, `STOP`, no signal; the run ended at its limit after 119.4 s with status `3`; the retry passed |
| G13–G15 | Natural completion, lifecycle check, guided cleanup | PASS | `wait` `0` after 4.04 s; the home directory equal to its pre-lab state; no lab process left |
| N01–N02 | Malformed, zero, negative, option-like, leading-zero, and oversized PIDs | PASS | Refused before `ps` or `kill`; observation O-1 for N02 |
| N03–N10 | Wrong process, duplicate arguments, failed `TERM` request, disappearance, `ps` failure, ambiguous `ps`, partial logs, partial redirection artifact | PASS | No harness-owned process was signaled; failed and ambiguous `ps` gave `UNRESOLVED` and `NOT CONFIRMED` |
| N11–N14 | Batch edge cases, bad worker and exporter inputs, invalid labels | PASS | Both shells as interpreters |
| N15 | Static scan for forbidden patterns | PASS | The only `kill` line in any block is `kill -s TERM` in step 10 |
| N16 | `ps` padding and width | PASS | Complete output when not a terminal; observation O-2 from an extra probe |
| T01–T03 | `TERM` handling delay; no live descendant | PASS | Worker 0.19–0.82 s; exporter about 2.0 s while waiting and 0.52 s while processing; status `5` |
| T04 | Harness `KILL`, L1 | PASS | `sleep` child reparented to PID 1 and left as a zombie; `UNRESOLVED` |
| T05 | Harness `KILL`, L1-INIT | PASS (L1-INIT, separate) | Orphan collected |
| T06 | `INT` to an asynchronous worker without job control | PASS (recorded) | `INT` ignored from the start in the tested shells; the run completed |
| T07 | `HUP` on terminal closure | PASS (recorded; emulation) | See observation O-3 |
| T08 | Ctrl+Z, then `fg` | PASS | Suspended (state `T`) without progress; resumed and completed |
| C01–C02 | Challenge setup and start | PASS | — |
| C03 | R-PLI-1 | **FAIL** | All behavior as expected, no signal, six records exported; one expected result in the specification was wrong (CF-2) |
| C04–C08 | Full waiting time, input timing, line limit, retry with `ch-2`, challenge cleanup | PASS | The exporter gave up after 300.7 s and 301.3 s with status `4` |
| R01–R03 | Resume with a run active, with nothing active, and with a stale PID in a new shell | PASS | Observation only; `NOT CONFIRMED` from a new shell |
| R04 | Orphaned worker ends unobserved, L1 | PASS | Zombie under PID 1; `ENDED` (defunct) |
| R04b | As R04, L1-INIT | PASS (L1-INIT, separate) | Collected; `ENDED` |
| R05–R10 | Incomplete evidence, `TERM` without an observed end, cleanup under `UNRESOLVED`, incomplete attempt, unknown file, existing lab directory | PASS | No file removed under `UNRESOLVED`; no second signal |
| S01–S04 | Repository checks, candidate hashes, existing module equivalence, parse checks in L1 | PASS | — |
| X01 | macOS | Not executed: `PLANNED`, external environment | — |
| X02 | Other Linux | Not executed: `PLANNED`, external environment | — |
| H01 | Human learner | Not executed: not automatable | — |

**Totals.** 66 planned identifiers: E00 completed in M4-E.3A; 62 executed in M4-E.3B, with 61 `PASS` and 1 `FAIL`; X01, X02, and H01 not executed. The M4-E.3B runs counted 423 runtime assertions, of which 2 failed, and 45 static assertions.

**The two failed runtime assertions.** The first was C03's expected `tail -n 3` output (finding CF-2). The second belonged to a **supplementary** check of the maintainer's publication requirement for the challenge input (finding CF-1): a declined `mv` was still reported as `Input supplied.`. That assertion is counted among the 423 but is not a matrix case. In particular, it is not R04 or R04b, which concern an orphaned worker and passed.

**Observations recorded in M4-E.3B.** O-1: the step 9 guard lets an 11-digit value reach a read-only `ps`, which fails; the helpers and the signal block refuse it. O-2: an exported `COLUMNS` shortened `ps -o args=` output (investigated in M4-E.3C). O-3: T07 could only be emulated. O-4 and O-5: two documentary gaps in the specification, corrected in M4-E.3C.

## Remediation chronology

| Task and date | What happened | Result |
| --- | --- | --- |
| M4-E.3A, 2026-12-10 | Environment preflight E3-00 | PASS; no package installed |
| M4-E.3B, 2026-12-10 | Matrix execution | 61 `PASS`, 1 `FAIL`; findings CF-1, CF-2, CF-3; observations O-1 to O-5 |
| M4-E.3C, 2026-12-11 | CF-1 corrected in R-PLI-1; C03 re-executed; CF-2 and CF-3 corrected in prose; O-2 investigated | CF-1 regression 36/36; C03 re-execution 21/21; O-2 reproduced (59 assertions, 9 failed); maintainer decision required |
| Maintainer decision | Approve a literal-prefix guard in `check-run.sh` | — |
| M4-E.3D, 2026-12-12 | O-2 corrected; troubleshooting section added; helper-dependent cases re-executed | L1 252/252; L1-INIT 7/7; supplementary 533/533; 16 static checks passed |
| M4-E.4 | Independent technical, safety, and pedagogical review | No blocking defect in the design or the executable content; findings PLI-R-01 to PLI-R-13 |
| M4-E.5, 2026-12-13 | Prose-only consolidation and this report | No fenced block changed; static checks passed |

### CF-1: reference-solution publication

R-PLI-1 Part 2 printed `Input supplied.` unconditionally after `mv -i`. When `mv` was declined (status `1`), it still printed the message and left the temporary file. M4-E.3C changed Part 2 to record the status of `mv` and to report success only when `mv` succeeded, the temporary name no longer exists (not even as a symbolic link), and `./incoming/batch.txt` is a regular file, not a symbolic link, with the staging file's content. Otherwise it prints a `STOP` line, and Part 3 prints a `STOP` line instead of waiting. The original defect was first reproduced with the original R-PLI-1 in `dash` and `bash --posix`. Thirteen regression cases then passed in both shells, including a declined copy, a declined and a failed `mv`, a destination that is a directory or a symbolic link, a temporary name that is a symbolic link, and three harness-only simulations. All 36 assertions of that run passed, including the two that confirm the reproduction.

### CF-2: wrong expected result

The specification expected `tail -n 3` to include the exporter's `found` line. The observed lines were `exported rec-005`, `exported rec-006`, and the final line. The expected results were corrected; the command and the workload were not changed. C03 was then re-executed canonically and passed (21 of 21 assertions, including prerequisite and cleanup assertions). The M4-E.3B `FAIL` remains the historical disposition.

### CF-3: the optional `wait`

Step 11 claimed that many shells keep the exit status for `wait`. In the reference lab, interactive `dash` printed a completion notice such as `[1] + Done(5)`, and a later `wait` printed `127` every time (G10, G11, C04). The text was corrected in prose to describe this observation without generalizing it. The claims rest on the existing M4-E.3B evidence; no re-execution was needed.

### O-2: a live run reported as `ENDED`

With an exported `COLUMNS` value shorter than the expected command, `ps -o args=` printed only the beginning of the command. The original `check-run.sh` treated that text as a different command and, when the log already ended with a final line, returned `ENDED` with status `0`, which the cleanup step accepts. M4-E.3C reproduced this for a live worker, running and suspended, with `COLUMNS` values of 46, 45, 20, 10, and 1: 59 assertions, 9 failed. The final line in those cases was synthetic, added by the harness; outside fixtures, the condition requires the short interval between the final line and the program's exit. The defect never produced `CONFIRMED` and never affected a signal path. In ten natural short runs no `ENDED` was produced from a shortened command. It was classified MEDIUM and release-blocking, because it matched a blocking-defect criterion of the specification.

M4-E.3D added a literal-prefix guard: after the exact `ACTIVE` match, an observed command that is a literal beginning of the expected command makes the helper print `Inspection: ps may have shortened the command; the result is ambiguous.` and return `UNRESOLVED`. The module gained the troubleshooting section [if ps shortens the command](../modules/process-and-log-inspection.md#if-ps-shortens-the-command), with an optional, observation-only repetition of the helper in a subshell that never applies to a signal. The regression run passed 512 of 512 assertions across ten `COLUMNS` settings and both shells; a replay of the original helper still reproduced the nine failures, as a baseline. Two supplementary learner-path runs in a pseudo-terminal passed 14 of 14 (`dash`) and 7 of 7 (`bash --posix`). The guard's limits are stated in [Remaining limitations](#remaining-limitations).

### M4-E.3D regression of the corrected helper

The helper-dependent matrix cases were re-executed with the corrected helper. These are re-executions, not new matrix cases.

| Run | Kind | Cases | Assertions |
| --- | --- | --- | --- |
| Guided and challenge, run A | Exact, pseudo-terminal, `dash` | G01–G10, T03, G13, G14, R02, C01–C03, C08, G15 | 113/113 |
| Line limit and retries, run B | Exact, pseudo-terminal, `dash` | G11, G12, C04 (full 300 s wait), C07, C08, G15 | 49/49 |
| Fixtures | Exact helper text, no terminal | N03–N10, N16, T04, R04, R05, R06, S04 | 53/53 |
| Cleanup under uncertainty | Exact, pseudo-terminal, `PATH` fixture | R07, R08 | 12/12 |
| Suspension and unknown file | Exact, pseudo-terminal | T08, R09 | 9/9 |
| Resume, outer `dash` and outer `bash` | Pseudo-terminal | T07, R01, R03, R04 | 8/8 and 8/8 |
| **L1 total** | | | **252/252** |
| L1-INIT | Fixture | T05, R04b | 7/7, reported separately |

Not re-executed, because they do not depend on the changed branch: E00; N01, N02, and N14, which are refused before any `ps`; N11–N13, T01, T02, T06, C05, and C06, which exercise the programs only; N15, redone statically with an identical result; R10, which stops before the helpers exist; X01, X02, and H01.

The 533 supplementary assertions are the O-2 regression run (512) and the two learner-path runs (14 and 7). Sixteen static checks passed.

## Harness attempts

Harness defects are kept separate from candidate defects. Every discarded attempt is preserved with its source, and no counted result depends on one.

| Phase | Attempt | Classification |
| --- | --- | --- |
| M4-E.3B | Four whole runs and superseded cases in two fixture runs | Harness defects, corrected only in the driver |
| M4-E.3C | One publication regression run (32 of 36) and one C03 run (one prerequisite assertion) | Harness assertion defects; the candidate behaved correctly |
| M4-E.3D | Two O-2 regression runs (2 and 1 failed assertions) and one Bash learner-path run (1 failed) | Harness defects: a fixture printed another run's command, a verdict was parsed from the wrong block, and `COLUMNS` was compared with a stale value |
| M4-E.3D | One `dash` learner-path run | Passed; superseded by a run with the same corrected driver as the Bash rerun |

## Revision chain and hash bindings

Execution hashes are the revisions that were actually run. They are not replaced by later editorial hashes.

| Revision | Module SHA-256 | Ordered block list SHA-256 | Status |
| --- | --- | --- | --- |
| M4-E.2 candidate | `9288139e28bb2ff83099c4eda8476459f771eee315b98b7dc2836f69a0e954f0` | `e000b9abf761e06a3055226feedb90d839ac977071523e6b3df2d49784de98e0` | Executed in M4-E.3B |
| M4-E.3C | `596a27bf89be7a8b7bc22c3d20b921ce58034339aba94a3e6748aa9b9e5b4570` | `e000b9ab…` (unchanged) | Prose only (CF-3); not run end to end |
| M4-E.3D | `38924759a324ff58196fd6b9177e278178a9773111b954a23c1e5a8c9460e211` | `f364d221fb7b0684535e3e9ca2872991f33fcb81198409a0553df23cab3c2019` | Block 6 (`check-run.sh`) changed; executed in M4-E.3D |
| M4-E.5 final editorial successor | `9ff07d80f8a25000dee3b8f82c81833265eb547024c70d9c88f8795b3e003cca` | `f364d221…` (unchanged) | Prose only; **not executed** |

| Revision | Specification SHA-256 | R-PLI-1 block SHA-256 | Status |
| --- | --- | --- | --- |
| M4-E.2 candidate | `62f8e068e4bf2eb2c3f88b2039a89db03505ae441f62d8a1fe78a92c3a0ff995` | `a0d6f56a74a040a65cfe492b5ccc1966d0a3589c2afa4bc8adf1ceeaca5593cb` | Executed in M4-E.3B (C03 failed) |
| M4-E.3C at runtime | `59676e809e362f810633923e293811dcaaaff6e58f18f65f52216c9f8b44b181` | `25dad174d4e353ec54b34fc4296c6a364ff5ec58f43b714bce18b8cf369fba36` | Executed in M4-E.3C (CF-1 regression, C03 re-execution) |
| M4-E.3C final | `504092769020123539a0853a96c58a4b3b9772e9f4143408926ccb73139dd455` | `25dad174…` | Prose-only successor; runtime binding of M4-E.3D |
| M4-E.3D final | `11a35755bbfb80137a0642148bb190ad59f580e5b01c397c2a227dbe3bb8b32a` | `25dad174…` | Prose-only successor |
| M4-E.5 final editorial successor | `4273c0663ff9fba90c60f91a9a41224cfd8af1d4d3e7500111ff45357658ebf4` | `25dad174…` | Prose only; **not executed** |

**Supplied programs**, as extracted from the module's here-documents (the text between `cat > PATH <<'EOF'` and `EOF`, with a final newline):

| Program | SHA-256 | History |
| --- | --- | --- |
| `worker.sh` | `71598b236eb222144eb182521aa34efacd252c55f1c20cba439739bd65459d08` | Unchanged since M4-E.2 |
| `check-run.sh` | `9e1e6d21b5697756e93ab0aeed53e9156cee2908018d43c81f0a0af9977bffe8` | M4-E.3D; previously `038d1a2cf474bb4517699c9d42762ca1dc5c094f84af58b81761987f000ddeab` |
| `confirm-target.sh` | `8069f165a78c30636f1d832979a512506490943a3709524a39fd1fc76d324124` | Unchanged since M4-E.2 |
| `exporter.sh` | `e46b5576fad85db6e437a1bcf87c4b01342f270115516a113f4e113c289792d4` | Unchanged since M4-E.2 |

**Executable equivalence of the final revision.** The M4-E.5 module was not run from start to finish. Its equivalence to the M4-E.3D executed revision rests on comparison, not execution: all 31 fenced blocks (30 `sh` and 1 `text`) are byte-identical and in the same order, with the ordered block list hash `f364d221…`; the four supplied programs have the hashes above; and the three specification blocks are unchanged, with the ordered block list hash `98a25ec9de03e278ddc1bab0c36ea58ede283823f11836108eebdbb3676389d7` and R-PLI-1 `25dad174…`. The fenced blocks of the other four Foundations modules are also unchanged. This is editorial equivalence, not a new runtime execution.

## Independent review (M4-E.4) and consolidation (M4-E.5)

The review was independent of the implementation. It recomputed the bindings, read the module, the specification, and the scripts, and reconciled the evidence counts. It returned the disposition "ready for consolidation with documented limitations". It found no blocking defect in the design or the executable content and one release-blocking documentation finding, PLI-R-02. Every finding was resolved in prose or accepted as a documented limitation. No fenced block, supplied program, objective, completion criterion, or assessment revision changed.

| Finding | Severity | Disposition |
| --- | --- | --- |
| PLI-R-01 Narrow terminal in step 9 | Medium | Corrected in prose. The learner's own five-column `ps` row was 83 characters wide in L1 and may be shortened on a narrower terminal. Step 9 now says so conditionally: a shortened command is not identity evidence, never authorizes a signal, and the helpers and the step 10 confirmation decide. The 80-column case was **not** reproduced |
| PLI-R-02 Obsolete verification status | Medium; release-blocking | Resolved. The module, specification, README, start guide, learning path, authoring guide, ADR note, and Next Steps of two modules now describe the validation and its limits; this report was created |
| PLI-R-03 Contradictory retry instruction in step 8 | Low | Corrected. A new attempt with a fresh label is allowed only after `NOT STARTED` or `ENDED`; `UNRESOLVED` never authorizes another run. This is consistent with the resume table, the cleanup rules, and the non-compensatory criteria |
| PLI-R-04 Whitespace in synthetic `ps` output | Low | Accepted as a documented limitation; `check-run.sh` unchanged. See [Remaining limitations](#remaining-limitations) |
| PLI-R-05 Transient `UNRESOLVED` | Low | Corrected in prose. One bounded, read-only repetition after about two seconds is allowed only when "no process" and a missing final line appear right after an `ACTIVE` check of the same run; otherwise, or if it repeats, the learner stops |
| PLI-R-06 Timing pressure | Medium (pedagogical) | Corrected in prose. Short evidence notes during the run; a written diagnosis before step 10; the full table after step 11. The lab says that it is not a speed assessment. Workload duration unchanged. Actual timing is a pilot requirement |
| PLI-R-07 Help and safe escalation | Low | Corrected in prose. Seeking help means preserving the lab, sending nothing, deleting nothing, and asking a person; the project's public, asynchronous feedback channel is named without a promise of support; the self-ending guarantee is limited to the lab programs |
| PLI-R-08 Terminology | Low | Corrected in the module and the specification; translation-sensitive terms are recorded in the specification for future `pt-BR` work. No translation was created |
| PLI-R-09 Challenge recovery path | Low | Corrected in prose: the helper path differs between the guided lab and the challenge directory; the recovery remains observation only |
| PLI-R-10 Oversized PID in step 9 | Informational | Accepted. The read-only inspection guard and the signal authorization guard have different validation boundaries; an oversized value can reach the read-only `ps` but never `kill` |
| PLI-R-11 Conservative prefix ambiguity | Informational | Documented. An unrelated process at a reused PID whose command is a literal beginning of the expected command causes persistent `UNRESOLVED`; the refusal is preserved |
| PLI-R-12 Evidence coverage | Informational | Documented below |
| PLI-R-13 Helper setup integrity | Informational | Deferred to the learner pilot backlog |

One further wording correction was made: the module no longer describes a successful `kill` status as delivery of the signal. A status of `0` shows that the signal request succeeded; it does not show that the program handled the signal, ended, or released its resources.

**Narrow `COLUMNS` (maintainer decision: option A).** The optional, observation-only recovery stays as it is, and no `unset COLUMNS` was added to the setup or resume blocks. A learner whose lab shell exports a narrow `COLUMNS` value may be unable to complete the guided `TERM` exercise in that shell and may need assistance. A real occurrence in a learner pilot is a trigger to reconsider adding it (option B).

## Editorial successor (M4-F.2 to M4-F.5, 2026-12-14)

The sections above are unchanged, including the execution bindings and the M4-E.5 final editorial successor in [revision chain and hash bindings](#revision-chain-and-hash-bindings). Adding Network Connectivity Diagnosis, which requires this competency, changed one paragraph of the module's Next Steps twice. **Neither revision was executed.** Their full-file hashes differ from the M4-E.5 revision, so evidence recorded for earlier bytes does not apply to them automatically; what carries over is executable equivalence, established by comparison only.

| Revision | Module SHA-256 | Change |
| --- | --- | --- |
| M4-E.5 final editorial successor (commit `3dce05b`) | `9ff07d80f8a25000dee3b8f82c81833265eb547024c70d9c88f8795b3e003cca` | See above |
| M4-F.2 intermediate candidate (not committed) | `f2dcd4b7b023ced8d746b0a3e1afb15e4d990c2777f6f479d7bf2b695d19c0a6` | Next Steps: the sentence about a planned networking module became a link to Network Connectivity Diagnosis, saying that it requires this module, uses its confirmed `TERM` procedure, and that its runtime verification was pending |
| M4-F.5 final editorial successor | `55b753d44947c3b07845f4c350506c3045a6e45535d4294f9639507cf843764e` | Next Steps: "Its runtime verification is still pending" became "It has been run on Linux only, with documented limitations". This is the current revision |

Executable content: the 31 fenced blocks are byte-identical in count, order, info string, and content to the M4-E.3D executed revision and to the M4-E.5 revision, with the ordered block list hash `f364d221fb7b0684535e3e9ca2872991f33fcb81198409a0553df23cab3c2019` recorded above, so the four supplied programs are unchanged. The specification is unchanged (`4273c0663ff9fba90c60f91a9a41224cfd8af1d4d3e7500111ff45357658ebf4`, R-PLI-1 `25dad174…`). The competency record, `assessmentRevision` 1, the objectives, the questions, and the completion criteria are unchanged. No translation exists.

## Editorial successor (M5-D.1, 2026-12-15)

The sections above are unchanged, including the execution bindings and the earlier editorial successors. The Foundations editorial remediation (M5-D.1) changed this module's prose only. **This revision was not executed.** Its full-file hash differs, so evidence recorded for earlier bytes does not apply to it automatically; what carries over is executable equivalence, established by comparison only.

| Revision | Module SHA-256 | Change |
| --- | --- | --- |
| Previous current revision (commit `ae57175`) | `55b753d44947c3b07845f4c350506c3045a6e45535d4294f9639507cf843764e` | See above |
| M5-D.1 editorial successor (uncommitted candidate) | `0e9032376904429f44574962cda84dc4be9b37d972b6da5d11cd189d67b4b2d5` | Prerequisites: a link to the course-wide explanation of code blocks, `STOP`, and getting help in [Start Here](../start-here.md#what-stop-means). Step 1 checkpoint: "to make room" became "to free the name". Step 2: a route back after a missing `ps`. Cleanup: "safety helper" became "safety check". Challenge: the colleague's idiom "choked on a bad record" glossed. Completion Criteria: see below |

Executable content: the 31 fenced blocks (30 `sh` and 1 `text`) are byte-identical in count, order, info string, and content to the previous revision, and therefore to the M4-E.3D executed revision, with the ordered block list hash `f364d221fb7b0684535e3e9ca2872991f33fcb81198409a0553df23cab3c2019` recorded above, so the four supplied programs are unchanged. The headings are unchanged. The specification is unchanged (`4273c0663ff9fba90c60f91a9a41224cfd8af1d4d3e7500111ff45357658ebf4`, R-PLI-1 `25dad174…`). The competency record, `assessmentRevision` 1, the objectives, the questions, and the completion criteria are unchanged. One item of the non-compensatory failures was clarified without a change of meaning: "`kill` with `0` or a negative number" now reads "as the process ID", matching the specification's static check PLI-N15 ("no `kill` with `0` or a negative PID"), and a following paragraph distinguishes those process IDs from signal `0`, which the module explains but never asks the learner to use, and from the authorized `TERM` request. No case was added, removed, or reinterpreted as permitted. This comparison shows that the commands are the same; it does not show that the learner experience is unchanged, and the new explanations have not been tried by a learner. The comparison inventories are stored outside this repository in the maintainer's private evidence store, under `foundations-lab-validation/phase-m5-d1-foundations-editorial-remediation/`; earlier evidence was not modified.

## Objective-to-evidence coverage (mechanical only)

| Objective | Mechanical evidence |
| --- | --- |
| O1 — Start and identify | G06, G07, G09, N01–N04, R03, C02, C03 |
| O2 — Inspect a process | G02, G08, N07, N08, N16, T08 |
| O3 — Read logs as evidence | G04, G05, G06, G08, C03 |
| O4 — Intervene proportionately and verify | G09–G13, N05, T01–T04, R06, C03, C07 |
| O5 — Recover and clean up | G14, G15, R01–R10, C04, C08 |

The predictions, observation tables, rejected diagnoses, decisions, explanations, answers to Q1–Q11, and the reasoning in each completion-criteria row are human learning outcomes. They were **not assessed**.

## Remaining limitations

- **Coverage of the runs.** The canonical guided runs used a pseudo-terminal 400 columns wide; no canonical run used 80 columns. The canonical guided lab shell was `dash`; Bash coverage consisted of supplementary variants and outer-shell scenarios.
- **Platforms.** macOS and other Linux environments were not validated (X01, X02). WSL and native Windows are not supported in this beta.
- **Terminal closure.** T07 was an emulation: closing the `docker exec` client had no effect inside the container, so the harness sent `HUP` to the outer shell itself. A real terminal closure was not observed.
- **PID reuse.** Real reuse of a process ID was not observed; wrong-process cases used harness-owned processes and synthetic conditions.
- **Whitespace in synthetic `ps` output (PLI-R-04).** In synthetic probes, `ps` output consisting only of blanks, or a leading blank before a shortened command, made `check-run.sh` report `ENDED` when the log already contained a final line. No native procps-ng 4.0.4 observation in these runs showed such output, but such cases are not claimed to be impossible elsewhere. They also require a live program whose log already ends with a final line. They lie within the declared threat model, and `confirm-target.sh` never confirms such a case.
- **Limits of the prefix guard.** It recognizes only output that is a literal beginning of the expected command. It does not detect other transformations, such as leading blanks, replaced characters, or text that is not a prefix, and it trusts the content of a successful `ps` observation. The helper is therefore not claimed to be fail-closed for arbitrary `ps` output. It is conservative in one direction: a process whose visible command is a beginning of the expected one gives `UNRESOLVED`, possibly persistently (PLI-R-11). Removing `COLUMNS` is not claimed to give complete output on every system.
- **Final revision.** The M4-E.5 module and specification were not executed end to end; their equivalence is established by identical fenced blocks and supplied programs.
- **No learner pilot.** No person has worked through the module. Understanding, independent diagnosis, decision quality, and completion time are unmeasured.

## Human pilot requirements

A learner pilot (matrix identifier H01) should observe, without changing the safety controls:

- the actual time learners take in steps 8 to 11, and how often the about-two-minute run ends before step 10;
- whether learners reach and write a justified diagnosis before requesting `TERM`, and whether they complete the observation table afterwards;
- any occurrence of an exported narrow `COLUMNS` value or a narrow terminal, and what learners do with a shortened command; a real occurrence is the trigger to reconsider option B;
- whether step 4 can be understood without Safe Shell Script Automation;
- paste errors in the long supplied programs (PLI-R-13), and whether a damaged helper is noticed;
- use of the resume, retry, and single-repetition routes, and whether learners stop correctly at `UNRESOLVED`;
- whether learners keep the distinctions between a `STOP` instruction, an ended process, and a suspended process;
- what learners do when told to seek help, and whether the guidance is enough for someone studying alone;
- the quality of the challenge decision: whether learners supply the input instead of requesting termination.

## Automated validation and learning effectiveness

Everything above is automated technical validation in one environment: a script sent the commands and compared the results with the module's statements. It shows that the commands, programs, and helpers behave as described there. It is not evidence that the module teaches effectively, that its cognitive load is appropriate, or that a learner reaches the objectives. Completion of the module remains self-assessed, as its completion criteria state.

## macOS run and status revision (M9-E, 2026-12-22)

The sections above are unchanged. On 2026-12-21 a script ran the guided lab, the challenge with reference solution R-PLI-1, and negative and recovery scenarios on one Mac; every check passed, with no finding. The [macOS validation report](process-and-log-inspection-macos-validation.md) has the environment, the results, and the limits. That run is not equivalent to the Linux validation above: it used no container and no pinned image.

| Revision | Module SHA-256 | Change |
| --- | --- | --- |
| Executed on macOS (commit `9bf7aa9`) | `0e9032376904429f44574962cda84dc4be9b37d972b6da5d11cd189d67b4b2d5` | The M5-D.1 editorial successor above, as committed |
| Status revision (curriculum 0.4.8) | `e3e34f7d21d3a75fe9a80b381681ec3452ff77291833e3e38ba313f4d0f42d1c` | Verification status now describes the macOS run. This is the current revision; it was not executed |

Executable content: the 31 fenced blocks of the status revision, which include the supplied programs, are byte-identical in count, order, info string, and content to the revision executed on macOS. The competency record, `assessmentRevision` 1, the objectives, the questions, and the completion criteria are unchanged. Statements above that macOS, a narrow terminal, and Bash as the lab shell were not validated describe the Linux work: on macOS the lab shell was `bash` 3.2 as `sh`, and the worker's `ps` row was printed whole on terminals 80 and 60 columns wide, so a shortened command was still not observed.

A later status revision (curriculum 0.4.9, 2026-12-22) has module SHA-256 `37fb8a38b863a4bc88d42799a101871438a30272fca08c00855c6047e37befab`. Only one sentence under Next Steps changed: it now says that Network Connectivity Diagnosis has also been run on one Mac. The 31 fenced blocks are byte-identical to the previous revision; it was not run again on Linux or macOS.

## Evidence references

Raw evidence is stored outside this repository in the maintainer's private evidence store, under `foundations-lab-validation/`, in the directories `phase-m4-e3a-pli-environment-preflight/`, `phase-m4-e3b-pli-validation/`, `phase-m4-e3c-pli-remediation/`, `phase-m4-e3d-pli-lifecycle-remediation/`, and `phase-m4-e5-pli-consolidation/`. They contain the candidate inventories and block hashes, the drivers, the sources of discarded attempts, raw terminal transcripts, per-run results, isolation records, ledgers, static-check outputs, and the Docker resource inventories before and after each phase. No credential or personal data is included. Earlier phases' evidence was not modified by later phases.
