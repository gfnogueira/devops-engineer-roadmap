# Network Connectivity Diagnosis — Linux L1-NET Validation Closure Report

**Status: Linux L1-NET validation complete with documented limitations.** The [validation matrix in the specification](../specifications/network-connectivity-basics.md#validation-matrix-proposed-for-m4-f3) planned 47 unique identifiers. Runtime validation (M4-F.3) executed 44 of them on the implemented candidate, all passed, and reported five findings, which blocked it. A targeted remediation (M4-F.3A) corrected the findings and executed 28 regression identifiers on the remediated candidate without a failure. An independent review (M4-F.4) found no material executable defect, and an editorial consolidation (M4-F.5) resolved its six editorial findings. All four tasks took place on 2026-12-14. The current module is an **editorial successor** of the remediated candidate: every fenced block and both supplied programs are byte-identical to it, but this exact text was **not** run again from beginning to end. This report summarizes external evidence. It does not validate the module on other platforms, it does not record any publication or consumer integration, and it does not show that any learner understands the material.

## Executive summary

- **Scope.** The [Network Connectivity Diagnosis module](../modules/network-connectivity-basics.md) and the reference solution R-NET-1 of its [specification](../specifications/network-connectivity-basics.md) were exercised block by block in disposable Linux containers of the L1-NET image, with `dash` as the lab shell and a real pseudo-terminal. Failure, signal, lifetime, identity, and publication cases used narrower fixtures that run the exact helper and server text, some with Bash as well.
- **Result.** The original run passed every executed case and every counted assertion, and still reported five findings: one rule in the module's text that would stop a careful learner on expected results, one server defect (a special file could block the single-threaded server), one inaccurate server message, one overstated sentence about port reuse, and one missing executable safeguard in the challenge setup. They were corrected in the server and the text, or documented as a learner precondition, and the affected cases were run again on the remediated candidate.
- **What this establishes.** In this image, on this architecture, with Python 3.12.3 and curl 8.5.0, the module's documented commands behaved as the remediated module states. Every lab server listened on `127.0.0.1` only, every request went to an endpoint confirmed immediately before, the helper never confirmed a target that was not the lab shell's active server, every learner-facing signal went only to a confirmed server, and the cleanup procedures refused to remove files while a label was `ACTIVE` or `UNRESOLVED`.
- **What it does not establish.** That a beginner understands the layers, diagnoses independently, or completes the lab in the time available; anything about macOS, WSL, other Linux systems, other Python or curl versions, a real terminal closure, or real reuse of a process ID; or that the current editorial text was run as a whole. See [Remaining limitations](#remaining-limitations).

## Competency identity

| Item | Value |
| --- | --- |
| Competency | `network-connectivity-basics`, "Network Connectivity Diagnosis", Foundations |
| Assessment revision | `1` (unchanged throughout) |
| Required competency | `process-and-log-inspection` only |
| Curriculum version | `0.4.0`, sixth position in the Foundations track |
| Competency record | `curriculum/competencies/network-connectivity-basics.json`, SHA-256 `ff6c7a68eeeaa4a8a24e4bde2a903aa50ce6a8a3594868937d0cb77b12f44971`, unchanged throughout |
| Translation | None; no locale overlay exists |

## Declared threat model

As in Local Processes and Logs, the identity, endpoint, and signal design addresses **accidental mistakes in a controlled lab**: a mistyped port, an endpoint from an earlier server, a lost shell, a server that already ended, an occupied port, a configured proxy, and a failed or truncated `ps`. It does not address a deliberate adversary on the same computer, other programs racing to take ports or process IDs, or administrator interference. The [specification](../specifications/network-connectivity-basics.md#identity-endpoint-and-signal-safety-model) states this. Every result below is to be read within that model.

## Environment

The environment class is L1-NET, documented in the [Linux environment page](foundations-linux-environment.md#derived-class-l1-net) with its [build recipe](environment/linux-l1-net.Dockerfile).

| Item | Value |
| --- | --- |
| Image | `foundations-lab-l1-net:ubuntu24.04-py3.12-curl8.5`, image ID `sha256:82adbbd2cdb0e38814e8072b7d85074c70a4a117c384296550fda6cd8c13c112`, a local build that was not published to any registry |
| Base | The L1 image `sha256:922a342b0606fe9a4036e7062ee97e39c79597814a0f91addab3abd9e02e1d38`, unchanged |
| System | Ubuntu 24.04.5 LTS, linux/arm64, kernel `7.0.14-linuxkit` |
| Tools | Python 3.12.3, curl 8.5.0, procps-ng 4.0.4, `dash` as `/bin/sh`; no `ss` or `lsof` |
| Isolation | The L1 run baseline, asserted per container: `--network none` (loopback only, no route), user `1000:1000`, all capabilities dropped, `no-new-privileges`, default seccomp filter, read-only root filesystem, a 64 MiB `noexec` tmpfs as the only writable location, no mounts, devices, or container socket, 256 MiB memory, 1 CPU, 64 processes, private PID and IPC namespaces, PID 1 `sleep infinity` |
| Fixture variants | L1-NET-FX (an executable tmpfs for harness wrappers; NET-N08, N09, N14, N17) and L1-NET-HOSTS (`--add-host`; NET-N02). Never used for learner-path cases |

M4-F.3A reused the same image without rebuilding it. Container differences that matter for this module are those recorded for Local Processes and Logs: small, container-local process IDs; shells entered with `docker exec` report a parent PID of `0`; orphans are adopted by PID 1. The loopback interface and the system's ephemeral port range are those of the container's network namespace.

## Revision chain and hash bindings

Hashes are SHA-256 of the exact bytes, with the conventions of the specification's [candidate bindings](../specifications/network-connectivity-basics.md#candidate-bindings). Execution hashes are the revisions that were actually run; they are not replaced by later editorial hashes.

| Item | 1. Original runtime-tested candidate (M4-F.2, executed in M4-F.3) | 2. Remediated runtime-tested candidate (M4-F.3A) | 3. Final editorial successor (M4-F.5) |
| --- | --- | --- | --- |
| Module | `3c8f73df653126643351ca70071fd068004c1acafb5a2a7c6850da8a7d9af373` | `ed9ef63e7550cc3399d4f322d0d1c19e9dd18e4d4a80978b91c68a32ba7e6395` | `9394d0985df158be0526b4aa18e923527546d9a6aa60d8ca73c511257c822006` |
| Module ordered block list (31 blocks: 29 `sh`, 2 `text`) | `725740464c99a64c9bdb3c9d25aeb6caa83679c19f8356f36fac896424c73d59` | `6cff23236290ac1802c21e453917e216786aa71245c1a926cfe980cd1299b07d` | `6cff2323…` (unchanged) |
| Block 6 (`labserver.py` here-document) | `89730c0efcfba98289c08c72c93eb24f5f55e7748cb6659bdfa68bad15898c61` | `d177b9ce1a1c63512d17bc99dbb8cbe073a151223675aa234046f8784bd89c3f` | `d177b9ce…` (unchanged) |
| `labserver.py` (206 lines) | `1f1a1af4172ec6f9a15623a5f2d5bdfd5935cdc455ac6016c2d47cfb01f45e10` | `30f53638e45073311c9561e314df70f14603a9e3fba3d71d6bfd99b6c23c17bf` | `30f53638…` (unchanged) |
| `server-state.sh` (236 lines) | `22dc8209a8b9bcfeaad8cb0e38afc908bf6b5bb3d4785116f0d077ac7a662b11` | unchanged | unchanged |
| Specification | `8fe6256cbd9006d36382cafae78b1c0c67e395a32a15d114c54df5d65bc3fadb` | `ffe8604a912a86236ca54c4b8a8cfa5caea9adeb956e5af6e89755c94cb9b69a` | `b3fe39001f78ca528d6353b540166099cce3ed5ae6fb47f9f689c5d874851a7b` |
| Specification ordered block list (2 blocks) | `2789c379a178b2d5b85df274fbd38ddd2650617a42bab46713ad5a04319cd43c` | unchanged | unchanged |
| R-NET-1 block | `12a0cd9a96ebd4ea90f867acff0d2789a45c8ac3bcafdf79e3cceaa3d706322c` | unchanged | unchanged |
| Competency record | `ff6c7a68…` | unchanged | unchanged |
| Status | Executed in M4-F.3 | Block 6 changed; executed in M4-F.3A (targeted) | Prose only; **not executed** |

**Executable equivalence of the final revision.** The M4-F.5 module was not run from start to finish. Its equivalence to the remediated candidate rests on comparison, not execution: all 31 fenced blocks are byte-identical and in the same order, both supplied programs have the hashes above, and both specification blocks, including R-NET-1, are unchanged. The fenced blocks of the other five Foundations modules, R-PLI-1, and R-SSA-1 are also unchanged. This is editorial equivalence, not a new runtime execution.

## Original validation (M4-F.3)

**Totals.** 47 unique planned identifiers: 1 preflight, 20 exact learner-path cases, 1 instrumented exact learner-path case (C04), 17 fixture cases (N04 instrumented), 5 static cases, 2 external cases, and 1 human case. 44 were executed and all 44 passed; NET-X01, NET-X02, and NET-H01 were outside the task. The counted runs contain **492 runtime assertions**, all passed, plus **5 static command results** (NET-S01). The specification's M4-F.2 sentence about the case count summed to 49 because it counted C04 and N04 twice; the identifiers were always 47, and the specification now states the corrected count.

| Group | Identifiers | What was observed |
| --- | --- | --- |
| Preflight | E00 | Image and tools, loopback only, no route, no proxy variables, readable socket tables |
| Guided lab, exact | G01–G13 | Every block in documented order, typed assignments taken from the server's own startup line; socket oracle: the only listener was `127.0.0.1:N`, the reserved port bound but not listening, no wildcard or IPv6 listener; statuses `0`/`200`, `0`/`404`, `28`/`000` after the connection, `7`/`000` on the reserved port; `net-2` refused with `NOT STARTED`; confirmed `TERM` and `ENDED`; cleanup back to the pre-lab state |
| Challenge, exact | C01–C03 | Setup, R-NET-1 byte for byte (`7` on the configured port, `503` with its cause in the error log, publication, `200` with the report), challenge cleanup |
| Challenge retry, instrumented | C04 | With `ch-2`, the confirmation refused the stale configured port and no `curl` invocation was made for it; the `ch-2` path completed |
| Recovery | R01, R02, R03 | R01: one **natural expiry**, final line `lifetime limit reached` about 1202.1 seconds after the start block, then a refused confirmation and a restart with `net-3`. R02 (fixture): emulated loss of the lab shell; `HUP` was not delivered, the server was adopted by PID 1 and kept running, and the new shell could neither confirm nor signal it. R03: resume with nothing active |
| Fixtures | N01–N14, N17, N18 | curl statuses `6`, `7`, `28`, `0` with `404` and `503`, and `000`; unexpected `localhost` resolution; a harness-owned occupant; a harness listener on an ended server's old port (no connection reached it); a configured proxy and `~/.curlrc` (no connection reached the proxy listener); `KILL` and `SIGSTOP`; malformed and contradictory startup evidence; failing, empty, multi-line, and `COLUMNS`-shortened `ps`; command impostors; refused signal targets; `TERM`, `HUP`, and background `INT` handling; a `TERM` without an observed end; the lifetime boundary; publication failures; missing tools; argument refusals |
| Exact refusal cases | N15, N16 | Cleanup refusals; existing lab and challenge directories |
| Static | S01–S05 | Repository checks, bindings, unchanged blocks of the other modules, parse checks in L1-NET, learner-facing content scan |

**Findings and verdict.** Five findings were reported against the M4-F.2 candidate, and the verdict was **blocked, targeted runtime remediation required**:

| Finding | Severity | Summary |
| --- | --- | --- |
| F3-01 Responder identity | Medium | The module called any body without the server's label and PID an unexpected responder, but the documented `404`, `503`, and `/report` bodies have no marker by design; a literal reading stopped the learner on expected results |
| F3-02 Non-regular report file | Medium | A FIFO at `./data/report.txt` without a writer blocked the single-threaded server in `open()`; it stopped answering and handled neither `TERM` nor its lifetime |
| F3-03 Response-write wording | Low | The server logged that "the client had closed the connection" when it observed only end of input or an error; a client that half-closes its sending side received no response |
| F3-04 Port release | Informational | "As soon as a listener closes, any program may use the same port" was too strong: a closing connection state delayed a new bind of the listening port |
| F3-05 Challenge setup precondition | Low | Run over an existing challenge directory, the setup block mixed new files with old ones (`set -C` preserved existing files) and printed no `STOP` line |

## Targeted remediation and regression (M4-F.3A)

The corrections are recorded in the specification's [targeted remediation](../specifications/network-connectivity-basics.md#targeted-remediation-m4-f3a). Only module block 6 changed: `O_NONBLOCK` was added to the report file's `open()` flags, two log messages were reworded, and comments were added. `server-state.sh`, the other 30 module blocks, R-NET-1, the lifetime constant, and the server's lifecycle control flow were unchanged; a static check in this task confirmed the constant and the control-flow lines.

| Run | Identifiers | Counted assertions |
| --- | --- | --- |
| Light preflight | E00 | 16 |
| Guided lab and challenge, exact | G01–G13, C01–C03, including R-NET-1, the corrected correlation rule, and the corrected wording | 115 |
| Targeted fixtures | N01, N05 (with a stale-record negative), N11, N13 (with a FIFO-then-lifetime case), N18, and the supplementary groups V02 (response writes), V03 (report file types), and F3-02-OP (the `open()` operation itself, before and after the change) | 68 |
| Challenge setup precondition | N16 | 5 |
| Static | S02–S05, with the lifetime and control-flow invariance check | 23 |
| Static | S01 | 5 command results |

**Totals:** 28 regression identifiers and 3 supplementary verification groups; **227 newly counted assertions**, plus 5 static command results; **0 failures**. Five harness attempts were discarded, each for a defect in the harness, not in the module. The verdict was **ready for independent review with documented limitations**. The 492 and 227 counts belong to different candidates and are never added into one result.

**Not run again** on the remediated candidate; their evidence is inherited from M4-F.3: R01, R02, R03, C04, N02, N03, N04, N06–N10, N12, N14, N15, and N17.

## Evidence inheritance rationale

Inheritance is justified because the only executable change between the two runtime-tested candidates is in `read_report` (the `open()` flags) and in two message strings, and none of the inherited cases depends on either: the helper is byte-identical, so its identity, confirmation, and refusal cases (N06–N10, R02, R03, N15) apply unchanged; the lifetime constant and the lifecycle control flow are identical, so the single natural expiry of R01 and the `TERM` without an observed end (N12) apply to the remediated server; R-NET-1 and the publication blocks are identical (N14, C04); and the remaining cases (N02–N04, N17) concern blocks that did not change. The remediated server's lifetime behavior was additionally checked in M4-F.3A with a shortened-lifetime copy (N13), including a FIFO followed by the lifetime limit. A full natural expiry of the remediated server was **not** repeated.

## Independent review (M4-F.4) and consolidation (M4-F.5)

The review was independent of the implementation. It recomputed the bindings, read the module and the specification in full, reconstructed the executable difference between the two candidates, recounted both evidence ledgers from the per-run results, read the complete raw transcript of the remediated guided run, and compared the sent commands with the canonical blocks. It returned **ready for consolidation with documented limitations** and found no critical or high-severity defect.

**Findings F3-01 to F3-05, final dispositions:**

| Finding | Disposition | Remaining limitation |
| --- | --- | --- |
| F3-01 | Closed with documented limitation | Correlation of a response with a new server record rests on counting `request:` lines; there is no request identifier, and identical records are distinguished only by the count. M4-F.5 made the counting procedure explicit |
| F3-02 | Closed | The change removes only the wait for a FIFO writer in `open()`; it is not a deadline for file operations. `O_NOFOLLOW` applies to the final path component only |
| F3-03 | Closed with documented limitation | A client that half-closes after sending its request gets no response; `written` means handed to the operating system, not delivered |
| F3-04 | Closed | None beyond the documented explanation |
| F3-05 | Closed with documented limitation | The setup block is not idempotent and not fail-closed; protection is the explicit learner precondition and the retry route. The data is synthetic |

**Review findings NCB-R-01 to NCB-R-06**, resolved in M4-F.5 in prose only (details in the specification's [editorial consolidation](../specifications/network-connectivity-basics.md#editorial-consolidation-m4-f5)):

| Finding | Severity | Disposition |
| --- | --- | --- |
| NCB-R-01 PID reuse after a server ends | Medium (recoverability) | Corrected in prose. The helper's conservative `UNRESOLVED` for a recorded PID that shows another command is preserved; the module now explains that it can persist, that it allows no signal, request, or cleanup, that a later read-only observation may or may not resolve it, and that O5 stays pending while it lasts |
| NCB-R-02 curl verbose wording | Low (would be medium for learners with newer curl) | Corrected in prose after a documentary check of upstream curl sources: 8.5.0 prints `Connected to ...` as an informational line, later releases moved that line to connection-filter tracing, and 8.22.0 and later also contain an `Established connection to ...` line. The module now uses the sent `>` lines as the version-independent evidence of an established connection and does not present them as evidence of receipt. No other curl version was run |
| NCB-R-03 Practical log correlation | Low | Corrected in prose: the helper's `Last line:` is an existing record; the learner counts `request:` lines before and after a request; step 7 now tells the learner to show the log; the O2 pass criterion names the count |
| NCB-R-04 Hash continuity | Low (pre-existing) | Resolved by additive notes in the [Safe Terminal File Operations closure report](terminal-file-operations-linux-l1-closure.md#later-editorial-successors-m4-d2-to-m4-f5-2026-12-09-to-2026-12-14), the [Local Git Change Management validation status](git-change-management-validation-status.md#later-editorial-successors-m4-d2-to-m4-f5-2026-12-09-to-2026-12-14), and the [Local Processes and Logs closure report](process-and-log-inspection-linux-l1-closure.md#editorial-successor-m4-f2-to-m4-f5-2026-12-14), each binding the complete chain of editorial successors to the final hash |
| NCB-R-05 Editorial precision | Informational | Corrected: "five lines" in step 5; a publication hint that describes the safe-copy habit without referring to a reference solution; Q6 guidance separates connection establishment from firewall behavior; shell job-completion notices explained; the challenge retry exception stated in task 2 |
| NCB-R-06 Repeated start block | Informational | Documented: re-running the start block clears the confirmation variables; the original `$!` record cannot be reconstructed and a retyped PID is not accepted; the lost-shell route applies |

No fenced block, supplied program, objective, completion requirement, non-compensatory failure, or assessment revision changed in M4-F.5. Current-status statements in the README, the start guide, the learning path, the authoring guide, ADR 0002's implementation note, and the Next Steps of Local Processes and Logs were updated; historical statements were not rewritten.

## Editorial successor (M5-D.1, 2026-12-15)

The sections above are unchanged, including the execution bindings and the earlier editorial successors. The Foundations editorial remediation (M5-D.1) changed this module's prose only. **This revision was not executed.** Its full-file hash differs, so evidence recorded for earlier bytes does not apply to it automatically; what carries over is executable equivalence, established by comparison only.

| Revision | Module SHA-256 | Change |
| --- | --- | --- |
| Previous current revision (commit `ae57175`) | `9394d0985df158be0526b4aa18e923527546d9a6aa60d8ca73c511257c822006` | See above |
| M5-D.1 editorial successor, with the M5-D.2A final editorial corrections (uncommitted candidate) | `2fc8203cc8919d90c399a73da90b19d888640f60a90c9b5a085757d5764088a1` | Prerequisites: the installation policy restated, and a link to the course-wide explanation of code blocks, `STOP`, and getting help in [Start Here](../start-here.md#what-stop-means). Step 1 checkpoint: "to make room" became "to free the name". Step 2: a route back after a missing tool, and, after a Python older than 3.8 or a macOS installation dialog, a reference to that route and to the course-wide installation policy in [Start Here](../start-here.md#labs-install-nothing). Step 12: an idiom replaced. Challenge retry: "to make room for it" became "so that it can run". Completion Criteria: see below |

Executable content: all 31 fenced blocks are byte-identical in count, order, info string, and content to the M4-F.5 final editorial successor, and therefore to the remediated candidate executed in M4-F.3A; the ordered block list hash is `6cff23236290ac1802c21e453917e216786aa71245c1a926cfe980cd1299b07d`, with the conventions of the [revision chain](#revision-chain-and-hash-bindings). Both supplied programs are unchanged (`labserver.py` `30f53638…`, `server-state.sh` `22dc8209…`). The headings are unchanged. The specification and R-NET-1 are unchanged. The competency record, `assessmentRevision` 1, the objectives, the questions, and the completion criteria are unchanged. One item of the non-compensatory failures was clarified: "installing software for this module" now reads "installing or upgrading software as a step of this module, for example to get past a check that stopped you", and it states that preparing one's own computer separately, outside the lab, and then starting the lab again from step 1 is not a lab step. This narrows the literal scope of the prohibition, from the purpose of an installation to its place in the lab process; the mandatory evidence, the assessment semantics, and the fail-closed behavior of the lab are unchanged, because all mandatory evidence must still come from a run started again from step 1, with its checks. Installing software while working through the lab remains a failure. This comparison shows that the commands are the same; it does not show that the learner experience is unchanged, and the new explanations have not been tried by a learner. The comparison inventories are stored outside this repository in the maintainer's private evidence store, under `foundations-lab-validation/phase-m5-d1-foundations-editorial-remediation/`; earlier evidence was not modified.

## macOS run and text revision (M9-F, 2026-12-22)

The sections above are unchanged. On 2026-12-22 a script ran the guided lab, the challenge with reference solution R-NET-1, and negative and recovery scenarios on one Mac, with Python 3.9.6 and curl 8.7.1; every check passed. The [macOS validation report](network-connectivity-basics-macos-validation.md) has the environment, the results, and the limits. That run is not equivalent to the Linux validation above: it used no container and no pinned image.

The run produced one documentation finding. On that Mac, a connection to the server's `reserved` port was not refused: it received no answer, and `curl` ended with status `28` when its connection time limit was reached, where the Linux runs above observed a refusal and status `7`. No connection was established and no request was sent in either case.

| Revision | Module SHA-256 | Change |
| --- | --- | --- |
| Executed on macOS (commit `1a81ee9`) | `2fc8203cc8919d90c399a73da90b19d888640f60a90c9b5a085757d5764088a1` | The M5-D.1 editorial successor above, as committed |
| Text revision (curriculum 0.4.9) | `ec922bd0601d5000e158c86ad495bf11b3308f0aa75efdefd1bfc3c41e1a4959` | Verification status and tested versions now describe the macOS run. Step 11's expected result and explanation, one Core Concepts sentence about the `reserved` port, one sentence of the Timeouts section, and the answer guidance for Q5 now describe both results. This is the current revision; it was not executed |

Executable content: the 31 fenced blocks of the text revision, which include both supplied programs, are byte-identical in count, order, info string, and content to the revision executed on macOS, and the headings are unchanged. The specification changed in prose only (its guided-lab table, the expected results of R-NET-1, and its platform notes); R-NET-1 itself is byte-identical. The competency record, `assessmentRevision` 1, the objectives, the questions, and the completion criteria are unchanged. Statements above that macOS was not validated, and that the reserved port refuses connections, describe the Linux work.

## Evidence qualifications

- **Natural expiry.** Observed once, at about 1202.1 seconds, on the original candidate (R01). It was not repeated after remediation; the lifetime constant and the lifecycle control logic are unchanged, and the targeted lifetime-boundary and FIFO lifecycle regressions (N13) used a server copy with a shortened lifetime, which is an instrumented server, not the module's program.
- **Harness substitutions.** C04 and R02 ended their servers with a harness-controlled `TERM` instead of waiting for the natural lifetime; R02's loss of the lab shell was emulated, because closing the `docker exec` client does not close the shell inside the container.
- **C04 and its `STOPPED` run.** The run that holds C04's 18 counted checks has the overall outcome `STOPPED`. The evidence establishes its meaning: the C04 section completed and all 18 checks passed; afterwards, the same run stopped while creating the session for N15, because the harness reused a transcript name (`File exists`). No N15 or N16 check from that run was counted; both were executed again in a separate run. The `STOPPED` outcome is a harness defect and does not indicate a defect in the module.
- **Static command results.** The S01 logs of M4-F.3 and M4-F.3A contain the outputs of the five commands (783 of 783 tests passed, the curriculum valid, an empty `git diff --check`) but do not record the exit statuses independently. Both phase reports recorded the commands as successful; the independent review identified the missing exit-status evidence. M4-F.5 recorded the exit statuses of its own static checks explicitly.
- **Speed.** Commands were sent by a script. The guided steps took about 17 seconds and the whole path, including the challenge and both cleanups, about 28 seconds, not human learning speed.
- **Blocks not literally present.** Of the 31 module blocks, 27 appear verbatim in the commands sent in the remediated guided run. The other four: the two `text` blocks, which are not commands (the general `curl` form, and the example port assignments, for which the harness typed the values read from the actual startup line); the resume block, which was executed with its path placeholder replaced, as the module requires, in the R02 and R03 runs on the original candidate (byte-identical block); and the guided cleanup block, whose four lines were each sent verbatim as separate commands, with `y` answers to the `rm -i` prompts.
- **Correlation classification.** The four-kind classification of results in the remediated run was applied by the harness, which encodes the module's rule; it is not evidence that a learner applies it.
- **Review coverage.** The independent reviewer did not inspect every harness source file, every original raw transcript, or the build artifacts; it relied on their outputs, per-run results, and notes.

## Remaining limitations

- **Platforms and versions.** One Linux system on arm64, with Python 3.12.3 and curl 8.5.0. macOS (including Apple's `python3` launcher), other Linux systems, amd64, and other Python and curl versions were not validated (X01, X02). WSL and native Windows are not supported in this beta.
- **curl verbose wording.** Only 8.5.0's output was observed; the statement about other versions rests on upstream source text, not execution.
- **Terminal closure and `HUP`.** A real terminal closure was not observed; R02 was an emulation.
- **PID reuse.** Real reuse of a process ID was not observed. The helper's response to it is conservative and can leave a label `UNRESOLVED` until the unrelated program ends, which blocks cleanup and O5.
- **Optional observations.** `ss` and `lsof` are not in L1-NET; the optional listener observation was not exercised.
- **Not covered by design.** A client that sends its request slowly can hold the single-threaded server without a total deadline; a client that half-closes receives no response; `O_NOFOLLOW` protects the final path component only; the identity model accepts a deliberately forged log with a Python-named impostor (documented residual, outside the threat model).
- **Challenge setup.** Not idempotent and not fail-closed; it relies on the learner precondition.
- **Final revision.** The M4-F.5 module and specification were not executed end to end; their equivalence is established by identical blocks and supplied programs.
- **No learner pilot.** No person has worked through the module. Understanding, independent diagnosis, decision quality, and completion time are unmeasured.

## Human pilot requirements

A learner pilot (matrix identifier NET-H01) should observe, without changing the safety controls:

- whether learners distinguish a historical request record from a newly appended one, and whether they count `request:` lines as instructed;
- whether the repeated confirmation output before every request creates fatigue or hides the new evidence;
- whether the `reserved` port concept (bound, not listening) is understood;
- whether the challenge setup and its `client.conf` block reveal too much of the diagnosis;
- the actual completion time, and how often the server ends by its lifetime during learning;
- recovery after a pause or a restart of the computer, and any persistent `UNRESOLVED` verdict, including after PID reuse;
- differences in curl's verbose output on the learners' own versions;
- accidental repetition of the start block or the challenge setup block;
- whether the existing safe recovery instructions, including seeking help, are sufficient for someone studying alone.

**Deferred optional changes**, not implemented and not authorized: an executable guard in the challenge setup block; an existence check before the start block discards its variables; a more nuanced classification of a command mismatch in the helper; request identifiers in the server's log; additional runtime platforms. Any of them would change an executable block and would need its own regression.

## Automated validation and learning effectiveness

Everything above is automated technical validation in one environment: a script sent the commands and compared the results with the module's statements. It shows that the commands, programs, and helper behave as described there. It is not evidence that the module teaches effectively, that its cognitive load is appropriate, or that a learner reaches the objectives. Completion of the module remains self-assessed, as its completion criteria state.

## Localization and publication

No translation or locale overlay of this competency exists, and none was created. No publication record, approval, snapshot pin, consumer change, or deployment is part of this validation. The `pt-BR` drafts of Safe Terminal File Operations and Local Git Change Management were already outdated against their English sources and remain outdated, draft, and unpublished after the editorial changes recorded here; Local Processes and Logs has no translation. No translation evidence was regenerated or rebound. `start-here.pt-BR.md` lists neither Local Processes and Logs nor this module and needs a future localization update; that is localization backlog, not part of this report.

## Evidence references

Raw evidence is stored outside this repository in the maintainer's private evidence store, under `foundations-lab-validation/`, in the directories `phase-m4-f3-ncb-runtime-validation/`, `phase-m4-f3a-ncb-targeted-remediation/`, and `phase-m4-f5-ncb-consolidation/`. They contain the candidate inventories and block hashes, the image build records and package inventories, the drivers, the sources of discarded attempts, raw terminal transcripts, per-run results, isolation records, ledgers, static-check outputs, and the consolidation's hash-continuity calculations. No credential or personal data is included. Earlier phases' evidence was not modified by later phases.
