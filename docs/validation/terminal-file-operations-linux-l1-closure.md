# Terminal File Operations — Linux L1 Validation Closure Report

**Status: Linux L1 validation complete with documented limitations.** All 25 planned `TFO` cases of the [validation matrix](foundations-validation-matrix.md) are resolved for Linux class L1: 24 `PASSED`, 1 `NOT APPLICABLE`, 0 `FAILED`, 0 `BLOCKED`. This report consolidates the external execution evidence. It does not change the matrix, which still lists all 85 cases as `PLANNED` (planned coverage), and it does not validate the module on other platforms. Definitions of cases, oracles (`O-*`), and divergences (`D*`) are in the [validation plan](foundations-lab-validation-plan.md); controls are in the [execution safety checklist](foundations-execution-safety-checklist.md); the environment is described in [Foundations Linux L1 Environment](foundations-linux-environment.md).

*Revalidation (2026-12-05): the module revision current on that date (SHA-256 `449951b9…`), whose fenced blocks are identical to the revision executed below, was re-executed on Linux L1 in task M4-C.2. See [M4-C.2 revalidation of the current revision](#m4-c2-revalidation-of-the-current-revision-2026-12-05). The historical record below is unchanged.*

*Editorial revision (2026-12-07): a later wording-only revision of the module was compared with the executed one and was not itself executed. See [M4-C.3A editorial revision](#m4-c3a-editorial-revision-2026-12-07).*

*Later editorial successors (2026-12-09 to 2026-12-14): three further Next Steps revisions, none executed, are bound in [later editorial successors](#later-editorial-successors-m4-d2-to-m4-f5-2026-12-09-to-2026-12-14).*

*Editorial successor (2026-12-15): a later prose-only revision, not executed, is bound in [editorial successor (M5-D.1)](#editorial-successor-m5-d1-2026-12-15).*

## Executive summary

- **Scope.** The canonical [Terminal File Operations module](../modules/terminal-file-operations.md) (file hash `bda3b7ca60692ecaa54d0a9167221e515b84baeb891621e4541a409c23cfc965`, unchanged throughout) was exercised block by block in disposable Linux containers, through a real pseudo-terminal, with `dash` as the laboratory shell.
- **Result.** 24 of 25 cases passed with recorded evidence. `TFO-G09` is `NOT APPLICABLE` by decision OD-5 (no deliberate fault injection) and was not executed.
- **What this establishes.** For this image, on this architecture, the module's documented commands behaved as the module and the matrix state, and the safety claims tested by the probes held.
- **What it does not establish.** The applicable case coverage is complete; broader platform and behavioral coverage is not. There was no macOS run, no other Linux class, no integrated `C07` → `G12` → `G13` sequence, and only part of the resume-state table was exercised. See [Known limitations](#known-limitations).
- **Not formal evidence.** Nothing here is evidence of the separate formal C07 process, and no C07 result was reused.

## Environment

All runs used one image. Values below come from the environment and run records (`ENV-L1-linux-002` and each run header).

| Item | Value |
| --- | --- |
| Image tag | `foundations-lab-l1:ubuntu24.04-git2.43` |
| Image ID | `sha256:922a342b0606fe9a4036e7062ee97e39c79597814a0f91addab3abd9e02e1d38` |
| Base | `ubuntu@sha256:fe81560990fae86dc4743202b2cb4d3df98d0bcf949173cecef15ce1127ef852` (Ubuntu 24.04.5 LTS, arm64), pinned by digest; provenance reviewed, no signature verification |
| Definition | [`environment/linux-l1.Dockerfile`](environment/linux-l1.Dockerfile) |
| Architecture and runtime | aarch64; Linux `7.0.14-linuxkit` in a Docker Desktop VM; Docker Desktop 4.96.0, Engine 29.9.1 |
| Laboratory shell | `dash` 0.5.12 (`/bin/sh`), started with `env ENV= HISTFILE= /bin/sh` |
| Tool versions | GNU coreutils 9.4 (`ls`, `cat`, `cp`, `mv`, `rm`, `rmdir`, `stat`), GNU diffutils 3.10 (`cmp`), GNU grep 3.11, GNU findutils 4.9.0; Git 2.43.0 is present but not used by `TFO` cases |
| Controlled variables | `LC_ALL=C`, `TZ=UTC`, `HOME=/home/ubuntu` |

Isolation properties of every container (checked with `docker inspect` and from inside): `--network none`; user `1000:1000` (not root); `Privileged=false`; `--cap-drop ALL`; `no-new-privileges`; default seccomp filter; read-only root filesystem; one writable tmpfs at the home directory with `nosuid,nodev,noexec`, size 64 MiB, mode `0700`; no bind mounts or volumes (`Mounts=0`); no container socket; 256 MiB memory without swap, 1 CPU, 64 processes; image started by ID with `--pull=never`. `noexec` was kept for every run and caused no incompatibility, because the lab only runs programs from the read-only root.

## Execution coverage

Classification is from the matrix and equals the external index for all 25 cases. `Evidence batch` names the run record in the external evidence store (see [Evidence references](#evidence-references)).

| Case | Class | Result | Evidence batch | Qualification |
| --- | --- | --- | --- | --- |
| TFO-G01 | SAFE | PASSED | RUN-TFO-PILOT-linux-001 | Result taken from its own report; not re-run later |
| TFO-G02 | SAFE | PASSED | RUN-TFO-PILOT-linux-001 | Exit status of the `env … /bin/sh` command itself not separately observable |
| TFO-G03 | CONTROLLED | PASSED | RUN-TFO-CTRL-linux-001 | — |
| TFO-G04 | CONTROLLED | PASSED | RUN-TFO-CTRL-linux-001 | — |
| TFO-G05 | CONTROLLED | PASSED | RUN-TFO-CTRL-linux-001 | — |
| TFO-G06 | SAFE | PASSED | RUN-TFO-CTRL-linux-002 | Run on a reconstructed post-G05 state |
| TFO-G07 | SAFE | PASSED | RUN-TFO-CTRL-linux-002 | Run on a reconstructed post-G05 state |
| TFO-G08 | CONTROLLED | PASSED | RUN-TFO-CTRL-linux-002 | Refusal status `2` under dash (D01); attribution to `noclobber` is supported by `TFO-P04` |
| TFO-G09 | CONTROLLED | NOT APPLICABLE | none (not executed) | Decision OD-5: no fault injection; the case needs a lab-owned fault |
| TFO-G10 | SAFE | PASSED | RUN-TFO-PILOT-linux-001 | Exit status of the block as a whole not captured; assertions unaffected |
| TFO-G11 | CONTROLLED | PASSED | RUN-TFO-G11-linux-001 | Post-G05 state reconstructed; interruption was an external `SIGKILL` of the lab shell; two of the five resume-table rows exercised |
| TFO-G12 | SAFE | PASSED | RUN-TFO-G12-P01-linux-001 | Run on a state reconstructed without a challenge directory, as a stand-in for "after C07" |
| TFO-G13 | HIGH-RISK | PASSED | RUN-TFO-G13-G14-linux-001 | Post-C07 state reconstructed; not preceded by a real C07 or G12 in the same container |
| TFO-G14 | HIGH-RISK | PASSED | RUN-TFO-G13-G14-linux-001 | Helper success branch only; shell termination verified from a separate `docker exec` session |
| TFO-C01 | CONTROLLED | PASSED | RUN-TFO-CHAL-linux-001 | Plan-derived reference solution (the challenge has no canonical recipe) |
| TFO-C02 | CONTROLLED | PASSED | RUN-TFO-CHAL-linux-001 | As C01 |
| TFO-C03 | CONTROLLED | PASSED | RUN-TFO-CHAL-linux-001 | As C01 |
| TFO-C04 | SAFE | PASSED | RUN-TFO-CHAL-linux-001 | The canonical guarded-return block reads a reconstruction file, not the challenge source; the source was read separately |
| TFO-C05 | CONTROLLED | PASSED | RUN-TFO-CHAL-linux-001 | Refusal status `2` under dash (D01); `noclobber` attribution relies on the diagnostic and on `TFO-P04` |
| TFO-C06 | SAFE | PASSED | RUN-TFO-CHAL-linux-001 | As C01 |
| TFO-C07 | HIGH-RISK | PASSED | RUN-TFO-C07-linux-001 | Challenge state reconstructed from the reference solution; four directories removed with four separate `rmdir` commands; `G12` was not run afterwards |
| TFO-P01 | CONTROLLED | PASSED | RUN-TFO-G12-P01-linux-001 | The fixture is the validator's realization of the matrix wording; refusal wording is GNU coreutils 9.4 |
| TFO-P02 | HIGH-RISK | PASSED | RUN-TFO-P02-linux-001 | Fixture only (no lab); unset-variable branch of the helper |
| TFO-P03 | HIGH-RISK | PASSED | RUN-TFO-P03-linux-001 | Lab built by the canonical setup and step 2 only; location-mismatch branch of the helper |
| TFO-P04 | CONTROLLED | PASSED | RUN-TFO-P04-linux-001 | The read-only file was created with `umask 277` to avoid `chmod` (HIGH-RISK) |

Totals: 25 cases = 24 `PASSED` + 1 `NOT APPLICABLE` + 0 `FAILED` + 0 `BLOCKED` + 0 `PLANNED`. By class: 8 SAFE (all passed), 12 CONTROLLED (11 passed, 1 not applicable), 5 HIGH-RISK (all passed). The external index and the case counts above agree; the matrix itself was not edited and still shows `PLANNED` for each of these rows.

## Verified behaviors

### Observations supported by evidence

- **Workspace and setup.** The lab root is created by the canonical block with `umask 077` and `set -C`; its mode is `drwx------`; synthetic files are created with mode `600` (G01–G05).
- **Copy, rename, append, compare.** `cp -i` and `mv -i` produced no prompt on a fresh run; the original and its backup are byte-identical (`cmp` status `0`); the handoff has three lines and no draft remains (G03–G05, G06, G07).
- **Overwrite protection.** With `noclobber` on, redirection onto an existing writable file is refused, the file is unchanged, and `dash` returns status `2` (G08, C05). With `noclobber` off the same writable file is overwritten (status `0`); a read-only file produces a different diagnostic (`Permission denied`); when both causes apply the `dash` diagnostic names `noclobber` (P04).
- **Missing-file diagnosis and recovery.** A failed `cat` of a missing relative path returns `1` with a diagnostic naming the path; the guarded-return block restores the recorded lab root (G06, G07, C04).
- **Challenge outcomes.** Each of C01–C06 met its criteria on the plan-derived reference solution, with the original and backup compared and the overwrite refused (C01–C06).
- **Interruption and resume.** After an external kill of the lab shell, the recorded lab root was found again, `umask 077` and `noclobber` were restored by the canonical block, and the file set, modes and hashes were unchanged (G11).
- **Cleanup.** The challenge artifacts (C07) and the guided lab (G13) were removed with named `rm -i` and `rmdir` commands only, with exact prompts matched to the intended targets and snapshot diffs showing exactly the expected removals; the final helper removed the empty lab directory and ended the lab shell, confirmed from a separate session (G13, G14). `rmdir` of a non-empty directory is refused and nothing is removed (P01).
- **Helper refusals.** The final helper prints `STOP: cleanup is incomplete.`, removes nothing and leaves the shell open when `lab_root` is unset (P02) and when the shell is in `./work` (P03). Its exit status in those cases is `0`, the status of the final `printf`; the refusal is defined by the message and by the unchanged state, not by a nonzero status.
- **Containment.** In every run the sentinel file and the parent directory were unchanged; no path outside the container's tmpfs was touched; the Roadmap repository was unchanged.

### Interpretations (not directly observed)

- That the module's wording matches learner experience on a personal computer is an interpretation: the runs used a minimal container, not a desktop system.
- "Not recreated" for the resumed files in G11 is inferred from identical modes, hashes and file set; inode numbers were not captured before the interruption.
- That the `noclobber` attribution in G08 and C05 is correct rests on the diagnostic text plus the P04 contrast; it was not repeated inside the same batches.
- A `PASSED` case means its documented criteria were met in this environment. It is not a statement about learning outcomes; the knowledge questions and self-assessment tables are not machine-executable (gap G-5).

## Safety controls

The controls below were applied throughout and are the ones listed in the [execution safety checklist](foundations-execution-safety-checklist.md).

| Control | How it was applied |
| --- | --- |
| Disposable containers | One new container per batch or fixture, created from the pinned image and removed by name at the end; no container survived, no image was removed, no `docker system prune` was used |
| No network | `--network none` on every container |
| Non-root execution | UID/GID `1000:1000`; effective ID checked nonzero before each batch |
| No host mounts | `Mounts=0`, no bind mounts, no container socket, no repository or workspace directory inside any container |
| Read-only root and tmpfs | `--read-only` root; a single writable `noexec` tmpfs holds the lab and the sentinel; destroyed with the container |
| Capabilities and privileges | `--cap-drop ALL`, `no-new-privileges`, default seccomp; resource limits as above |
| Sentinel | A synthetic sentinel file next to the lab, created by the validator from outside the lab shell and never under a removal target; its hash was compared after every deletion step |
| O-SNAP | Host-side name, mode and content-hash snapshots before and after each step of the destructive cases; each diff was compared with the expected change |
| Target verification | Before each deletion: physical working directory, exact target, type, no symlink, target inside the lab, sentinel outside the target |
| Interactive deletion confirmation | `rm -i` prompts were read against the intended target before answering `y` on its own line; no `-f`, `-r`, wildcard or `find -delete` form was used |
| Real pseudo-terminal | A terminal relay typed one block at a time; no replay script drove any case |
| Restricted container cleanup | Only the container created for the batch was removed, by name; Docker resource counts were recorded before and after |
| Repository integrity | Hashes of the modules, PT-BR translations, localization overlays, matrix, formal C07 materials and Skill Tree, plus `git status`, were compared before and after each batch |

## Known limitations

1. **No macOS validation.** No `TFO` case ran on macOS (classes M0–M2). BSD userland and the macOS shell differences in the divergence register are untested.
2. **No Linux L2 or L3 validation.** Only L1 (Ubuntu 24.04, `dash`, GNU coreutils, aarch64) was used; no other distribution, shell as `/bin/sh`, or architecture.
3. **No integrated C07 → G12 → G13 execution.** `C07`, `G12`, and `G13`/`G14` each ran on separately reconstructed state. The integrated sequence in one container has not been demonstrated, and `G12` keeps its reconstructed-state qualification.
4. **Partial coverage of the resume-state table.** The module's table has five rows; only "original and backup exist" and "a draft or handoff already exists" were exercised (G11, gap G-1). The rows for partial step 2, a completed guided lab, and an untrustworthy starting state were not.
5. **Untested helper failure branches.** The final helper was run to success (G14) and to two refusals (P02, P03). A failing `cd ..`, a refused `rmdir`, and a failing absence test were not exercised, nor was the recovery guidance after a refused cleanup.
6. **`TFO-G09` is `NOT APPLICABLE` under OD-5.** The conditional recovery of step 5 needs a lab-owned fault, and the decision was not to inject faults (see canonical-source issue A-TFO-3 in the plan).
7. **Remaining documented gaps.** From the plan's G-1 to G-10, these remain open for `TFO`: G-1 (above); G-3, G-6 and G-10 (macOS root behavior, macOS versions and macOS network isolation, outside this class); G-4 (ACLs, SELinux or organization policy); G-5 (questions and self-assessment are not executed); G-7 (PT-BR prose checkpoints not executed); G-8 (non-English locale messages; `LC_ALL=C` was used); G-9 (challenge accepted on one reference solution). G-2 (Git 2.32.0 acceptance) concerns the Git module only.
8. **Reconstructed prerequisites are not independent validation results.** Every batch after the first rebuilt the needed state in a new container with the canonical blocks. Those rebuilds were recorded separately and do not count as results for the cases that originally produce that state. The challenge state in C07, G12 and G13 comes from the plan's reference solution, which is not canonical content.
9. **PT-BR translations remain draft.** The pt-BR module overlay for this module has status `draft`; its prose and checkpoints were not executed and need separate human review. No Portuguese text was validated by this work.
10. **Single-run and fixture-based evidence.** Each case has one recorded passing run (two discarded or cancelled attempts are described under deviations). Probe cases (`P01`–`P04`) use validator-built fixtures that realize the matrix wording; there is no canonical fixture script.

## Deviations and lessons learned

These are operational deviations from the plan's ideal; none changed a verdict or was hidden.

- **Shell verification before execution.** One challenge batch started with an interactive `bash` instead of `dash` because the first `env ENV= HISTFILE= /bin/sh` line was typed too early and not taken by the terminal. The shell check caught it, the container (with only reconstruction run) was removed, and the batch was redone. Lesson: confirm `readlink /proc/$$/exe` before the first lab command, as the later batches did.
- **Fixture reconstruction versus case validation.** Because each batch used a fresh container, the lab was rebuilt with the canonical setup, step 2 and step 3 blocks. This is useful for isolation but is not a validation of those steps. Records label it separately and the index annotates the affected cases.
- **Interactive terminal behavior.** A mistyped block range (G12 attempt one, which included a code-fence line) left `dash` in continuation and executed nothing; it was cancelled and only the second attempt was recorded. Terminal echo and readline redraws make raw transcripts noisy, so transcripts were sanitized and compared with host-side snapshots.
- **Evidence collection.** Statuses were read from extra `echo "rc=$?"` lines and gates were typed between canonical commands. They are read-only and are listed in each record. Exit statuses that could not be observed (the `env … /bin/sh` command in G02, the whole G10 block) are stated as such.
- **Snapshot comparison.** Snapshots were taken from the host through `docker exec` (read-only) because the container's `dash` lacks features some snapshot code needed. Each destructive step was compared with the previous snapshot. G11's "not recreated" claim is weaker than the others because inodes were not captured.
- **Consistency of integrity hashing across batches.** The repository-integrity script's hash formulas changed between batches because the method was not recorded; absolute values for module, translation, harness and Skill Tree hashes therefore do not compare across all batches. Within each batch the before and after values are identical, and the formula-independent items (HEAD, `git status`, matrix hash, Skill Tree status hash) match across batches. Lesson: record and reuse one integrity script.
- **Canonical commands versus reference-derived challenge solutions.** The challenge has no canonical command sequence. C01–C07 used the plan's reference solution, so those results show that the module's acceptance criteria are satisfiable and checkable, not that a learner's own solution would pass (gap G-9).
- **Dash status values.** Failed redirections return status `2` under `dash`, not `1` as under `bash`. The plan anticipated this (D01), so it is not a deviation from the expected result.
- **Unrelated Docker activity.** During one batch the host's container and network counts changed because of an unrelated project; the validation touched only its own containers.

## Closure decision

**Linux L1 validation complete with documented limitations.** On the pinned Linux L1 image, every applicable `TFO` case has a recorded result: 24 passed with evidence, 1 not applicable by recorded decision, none failed or blocked. The safety claims tested by the probes (`P01`–`P04`) held, and no run touched anything outside its disposable container.

This does not make the Terminal File Operations module universally validated. It does not cover macOS, other Linux environments, the integrated cleanup sequence, the untested resume rows or helper branches, a learner's own challenge solution, or the PT-BR translation. The version-controlled matrix remains the plan of record (`PLANNED`) until the maintainer decides how to promote observed results; this report is a summary and not that promotion.

## Follow-up recommendations

In priority order:

1. **macOS validation** (classes M1 or M2, per OD-1; HIGH-RISK cases only in a dedicated account or VM). This is the largest uncovered platform difference for a module that tells learners to use macOS or Linux.
2. **Integrated cleanup sequence.** Run `C07` → `G12` → `G13` → `G14` in one container, with the helper's failure branches as additional probes, so the cleanup path is demonstrated as the module presents it.
3. **Remaining coverage gaps.** Exercise the other rows of the resume-state table (G-1), consider a second challenge solution (G-9), and decide whether to authorize a lab-owned fault for `G09` (OD-5).
4. **Human review of the PT-BR translation.** The pt-BR module overlay is `draft`; a bilingual reviewer should check it against the English module before it is called reviewed.
5. **Preparation for LAS validation.** Reuse the same image, controls and one recorded integrity script; handle `chmod` and root behavior (`LAS-P01`, a VM-only probe under OD-4) under their own authorization, and record reconstructions separately again.
6. **Evidence process.** Decide whether and how a sanitized summary of the external evidence is proposed for the repository, per OD-6, and keep storing raw records outside it.

## Evidence references

The raw evidence is private and kept outside this repository, in `.project-evidence/foundations-lab-validation/` at the workspace root. It is not copied here. `EXECUTION-INDEX.md` in that directory maps each case to its run record. Run records, by batch directory:

| Batch directory | Run record | Cases |
| --- | --- | --- |
| `phase-2.1-smoke/` | `SMOKE-L1-linux-001` | infrastructure smoke test (no case) |
| `phase-2.2-environment/` | `ENV-L1-linux-002` | image provenance and build (no case) |
| `phase-2.2-pilot/` | `RUN-TFO-PILOT-linux-001` | G01, G02, G10 |
| `phase-2.3-tfo-controlled-batch/` | `RUN-TFO-CTRL-linux-001` | G03, G04, G05 |
| `phase-2.4-tfo-batch-g06-g08/` | `RUN-TFO-CTRL-linux-002` | G06, G07, G08 |
| `phase-2.5-tfo-p04-g11/` | `RUN-TFO-P04-linux-001`, `RUN-TFO-G11-linux-001` | P04, G11 |
| `phase-2.6-tfo-challenge-c01-c06/` | `RUN-TFO-CHAL-linux-001` | C01–C06 |
| `phase-2.7-tfo-g12-p01/` | `RUN-TFO-G12-P01-linux-001` | G12, P01 |
| `phase-2.8-tfo-c07/` | `RUN-TFO-C07-linux-001` | C07 |
| `phase-2.9-tfo-g13-g14/` | `RUN-TFO-G13-G14-linux-001` | G13, G14 |
| `phase-2.10-tfo-p02/` | `RUN-TFO-P02-linux-001` | P02 |
| `phase-2.11-tfo-p03/` | `RUN-TFO-P03-linux-001` | P03 |

`TFO-G09` has no run record because it was not executed; its `NOT APPLICABLE` status is recorded in the index with the OD-5 reason. Each run directory also holds sanitized transcripts, before-and-after snapshots, and integrity records. No expected run record is missing.

## M4-C.2 revalidation of the current revision (2026-12-05)

Everything above this section is the historical record of the first Linux L1 validation and is unchanged. This section adds a revision-bound record for the module text that is current on 2026-12-05. It does not change the [validation matrix](foundations-validation-matrix.md), which remains the plan of record (`PLANNED`).

### Revision binding

| Item | Value |
| --- | --- |
| Module revision executed | SHA-256 `449951b9f69389a047cc16587f56c86f14d45b35eeb887e3be881912949e4aa2` |
| Last module-changing commit | `7e9f2e3` (2026-11-27) |
| `assessmentRevision` | 2 (unchanged) |
| Previously executed revision | SHA-256 `bda3b7ca60692ecaa54d0a9167221e515b84baeb891621e4541a409c23cfc965` (commit `151a94f`, 2026-11-15) |
| Difference between the two revisions | Prose only: the verification-status paragraph, the explanation of the lab shell in step 1, guidance on keeping personal notes outside the lab (cleanup, deliverables and questions), and the Next Steps section. All 13 fenced blocks are byte-identical (compared block by block with SHA-256). |

The evidence below applies to the revision above. Any later edit to the module must be compared with it before this evidence is relied on. Recording it did not change the module.

### Environment and method

The image, isolation baseline and controlled variables are those of [Environment](#environment) above (same image ID, aarch64, Linux `7.0.14-linuxkit`, Docker Engine 29.9.1, `dash` 0.5.12 as the lab shell, GNU coreutils 9.4). For each of three fresh containers (guided lab, challenge, negative fixtures) the isolation properties were asserted from `docker inspect` and from inside the container before any laboratory command: no network interface other than loopback, uid and gid `1000`, effective and permitted capabilities `0`, `no_new_privs` set, seccomp filter active, read-only root, one `noexec` tmpfs at the home directory, no mounts, no Docker socket, no credentials, and an empty home apart from a synthetic sentinel file created by the validator. Each container was removed by name afterwards; no other Docker resource was created or removed.

A script sent every block byte for byte through a pseudo-terminal, one block at a time (one line at a time where the module says to run lines separately), with terminal echo off. Each block was verified against the pinned module revision before it was sent. The outer shell was `bash` with history written to `/dev/null`; the lab shell was started with the module's own `env ENV= HISTFILE= /bin/sh`. No person typed commands or answered prompts: every `rm -i` prompt was read by the script and answered only after the prompt named exactly the intended target. This is automated command submission, not learner testing. Host-side, read-only snapshots (type, mode, inode, size and content hash of every entry in the home directory) were compared before and after each step that could change state.

### Guided laboratory (container 1, documented order)

| Step | Result |
| --- | --- |
| Find a starting directory | Each of the four lines returned `0`; `pwd -P` printed the disposable home; `ls -ld .` described it |
| 1. Lab shell and setup | Child shell was `dash` with empty `ENV` and `HISTFILE`; `Lab root:` ended `/terminal-file-operations-lab`; mode `drwx------`; the parent gained exactly one entry; `umask` `0077` and `noclobber` on |
| 2. Synthetic input | Listing contained `inbox`, `work`, `backup`, `.lab-marker`; notes had exactly the two lines; modes `700` for directories and `600` for files |
| 3. Preserve and organize | No prompt; `cmp` silent with `Comparison status: 0`; handoff had three lines ending `review=complete`; `draft.txt` absent; original and backup identical by hash |
| 4. Safe failure | `cd ./work` sent alone (status `0`); then `cat: './inbox/service notes.txt': No such file or directory` and `Read status: 1`; snapshot unchanged (no `work/inbox` created) |
| 4. Recovery | Both reads printed the original two lines; the guarded block returned to the recorded lab root; no `STOP` |
| 5. Overwrite protection | `cannot create ./inbox/service notes.txt: File exists`, `Overwrite status: 2` (`dash`), `Comparison status: 0`; snapshot unchanged |
| Resume, shell still open | `test -n "$lab_root"`, `cd "$lab_root"` and `pwd -P` (the prose route) returned `0` and the recorded path |
| Resume after leaving the lab shell | `exit` typed in the lab shell; in the outer shell `lab_root` was not set. A new lab shell and the restoration block, with only its placeholder replaced by the recorded path, printed `Resumed lab root:`, mode `drwx------` and the recognizable entries; `umask 0077` and `noclobber` were restored; type, mode, inode and hash of every entry were unchanged (nothing recreated). The state-table checks for "original and backup exist" (read both, `cmp` `0`) and for an existing handoff were run read-only |
| Cleanup verification | Printed the lab root and `.lab-marker`, `backup`, `inbox`, `work`; no `STOP` |
| Named removals | Each `rm -i` prompt named exactly its target; each snapshot diff showed exactly that one removal; `rmdir ./work ./backup ./inbox` removed exactly the three directories; `ls -a .` showed only `.` and `..` |
| Final helper | `Lab directory removed.`; the lab shell ended; the outer shell was in the parent with `lab_root` unset; the home directory equalled its pre-lab snapshot (sentinel unchanged, lab absent) |

Step 5's recovery guidance (`TFO-G09`) was not run: it applies only after a fault, and lab-owned fault injection stays out of scope (OD-5).

### Independent challenge (container 2, reference execution)

A fresh container was prepared with the canonical setup, step 2 and step 3 blocks (a reconstruction, not counted as guided evidence). The challenge was then solved with the plan's reference solution R-TFO-1 to R-TFO-5 (the module supplies no command recipe).

| Item | Result |
| --- | --- |
| 1–3 | Both sources had exactly their specified lines; the pending checklist was the selected input (`check=pending`); the backup equalled it by `cmp` and by hash; `release ready.txt` had `package=demo`, `check=pending`, `review=approved`; `draft.txt` absent; directories `700`, files `600` |
| 4 | From `./challenge/output`, `cat './source/release checklist.txt'` failed with `No such file or directory` and `Read status: 1`; `pwd -P` and `ls -a ..` located the source; the corrected relative (`../source/…`) and absolute (`"$lab_root"/…`) reads printed the pending checklist; the guarded return reached the lab root |
| 5 | Both files `-rw-------`; the `>` overwrite of the selected source was refused (`File exists`, status `2`); the source still equalled its backup; the other source equalled its specified text; snapshot unchanged |
| Acceptance (outside the lab) | The home directory outside the lab equalled its baseline |
| Challenge cleanup, then guided cleanup, one shell | The four named files were removed with `rm -i` (prompts matched, one removal per diff), `rmdir` removed the three child directories and then `./challenge`; the cleanup verification then listed the guided entries only; the guided removals and the final helper succeeded as in container 1, and the home directory equalled its baseline |

This executes the integrated sequence `C07` → `G12` → `G13` → `G14` in one shell, which the earlier batches had not done. It shows that the acceptance criteria are satisfiable and checkable with one reference solution. It is not evidence that a learner's own solution would pass, and the required explanations (why the pending checklist, why each failure occurred) were not produced or assessed.

### Negative safety scenarios (container 3, synthetic fixtures)

| Scenario | Matrix link | Result |
| --- | --- | --- |
| Restoration block with its placeholder unmodified, no lab | `TFO-G10` | `STOP: the recorded lab could not be opened.`; `lab_root` unset; nothing created |
| Setup repeated over an existing lab | new | `mkdir: cannot create directory './terminal-file-operations-lab': File exists`, then the setup `STOP` line; `lab_root` unset; location and lab unchanged |
| Unquoted spaced path (`cat ./inbox/service notes.txt`) | new | Two `No such file or directory` diagnostics (`./inbox/service` and `notes.txt`), nonzero status, nothing read |
| Cleanup verification with `lab_root` unset | new | Only the `STOP` line; nothing listed |
| Final helper with `lab_root` unset | `TFO-P02` | `STOP: cleanup is incomplete.`; shell stayed open; nothing removed |
| Final helper from `./work` | `TFO-P03` | `STOP`; shell stayed open in `./work`; nothing removed |
| Final helper at the verified root of a non-empty lab | new (refused-`rmdir` branch) | `rmdir: failed to remove '…/terminal-file-operations-lab': Directory not empty`, then `STOP`; the shell stayed open **in the parent directory**, as the module's failure guidance anticipates; nothing removed |
| Canonical `rmdir ./work ./backup ./inbox` with a file still in `inbox` | `TFO-P01` (through the canonical line) | `rmdir: failed to remove './inbox': Directory not empty`, status `1`; the file in `inbox` was intact; the empty `work` and `backup` directories **were removed** |
| Redirection with and without `noclobber` on a scratch file outside the lab | `TFO-P04` | With `set -C`: overwrite refused (`File exists`, status `2`), append accepted (status `0`); after `set +C`: overwrite accepted (status `0`) |

### Objective-to-evidence coverage

| Objective | Executed evidence (this revision) | Not established |
| --- | --- | --- |
| O1 Locate | Starting-directory checks; `pwd -P` in the root, in `work` and in `challenge/output`; relative and absolute reads of the same file | The learner's explanation of starting points |
| O2 Preserve | Byte-identical original and backup (`cmp` `0`, hashes); exact handoff and challenge output; absent draft names; both challenge originals unchanged | The learner's justification of the input choice |
| O3 Diagnose | Failed reads with status `1` and a missing-path diagnostic in both the guided lab and the challenge; recovery without recreating files (snapshots) | The learner's diagnosis in their own words |
| O4 Protect | Spaced names intact; unquoted path splits; modes `700`/`600`; overwrite refused with status `2` and the original unchanged; `noclobber` attribution and its append limit | The learner's explanation of control limits; ACLs and platform metadata |
| O5 Clean up | Verification before removal; exact named removals; empty-directory and final-absence observations; integrated challenge-then-guided cleanup; four refusal branches | Deletion recovery explanation; interruption during removal |

### Static inspection

The prose changed since the previous execution was read against the executed behavior. The step 1 explanation (a separate shell in the same window; `exit` returns to the previous shell; leaving early requires resuming) matched what was observed. The notes guidance (keep personal notes outside the lab; do not move lab files out) does not change any command or completion criterion. The verification-status paragraph and the Next Steps sentence describe validation state; see the finding below.

### Findings

| ID | Classification | Location | Expected | Observed | Learner impact | Recommendation |
| --- | --- | --- | --- | --- | --- | --- |
| TFO-M4C2-1 | NONBLOCKING DOCUMENTATION DEFECT | Module Overview, "Verification status" | The status reflects what has been executed for the current revision | It says the current revision "has not been independently re-executed" | Understates verification; overstates nothing | Update the learner-facing status, the README and the Foundations learning path together in M4-C.3, with the translation consequences planned there |
| TFO-M4C2-2 | EDUCATIONAL IMPROVEMENT | Cleanup after assessment, `rmdir ./work ./backup ./inbox` and its checkpoint | — | When one directory still holds a file, `rmdir` removes the other, empty directories and refuses only the non-empty one | Low: the checkpoint already says to inspect and remove known leftovers; a learner may not expect the partial effect | Optionally say that `rmdir` removes the empty directories it was given and refuses only non-empty ones |
| TFO-M4C2-3 | DOCUMENTED LIMITATION | Cleanup final helper | — | After a refused `rmdir`, the helper leaves the shell in the parent directory | None beyond what the module states ("whether you are still inside the lab or have reached its parent") | None |

No blocking safety or functional defect was found. No module instruction was changed during execution.

### Not verified

- macOS, other Linux environments and shells, other architectures, non-English locales (all runs used `LC_ALL=C`).
- A learner's own challenge solution, the written or oral explanations, the knowledge questions, and the self-assessment tables.
- Commands typed by a person; real beginner testing.
- `TFO-G09` (step 5 recovery after a fault; OD-5).
- Resume-table rows "only some step 2 files exist" and "you cannot establish a trustworthy starting state"; an interruption by a lost terminal rather than a typed `exit`.
- A failing `cd ..` or a failing absence test in the final helper; an interruption during removal; an answer of `n` at a removal prompt.

### Harness attempts

Four guided-lab attempts preceded the counted run. None was caused by the module: a driver start-up error before any container existed; an oracle that expected one name per line from `ls -a`, which prints columns on a terminal (the run stopped before any removal, and every earlier check had passed); an evidence-file name collision that stopped the driver before any lab command; and an `rm -i` line written without its newline, so nothing was executed. Each attempt's container was removed. The counted guided, challenge and fixture runs completed with every check passing.

The private evidence (driver, transcripts, snapshots, isolation records and per-run results) is kept outside this repository in the batch directory `phase-m4-c2-tfo-las-revalidation/` of the evidence store named in [Evidence references](#evidence-references).

## M4-C.3A editorial revision (2026-12-07)

Everything above this section is unchanged. This section binds a later editorial revision of the module to the evidence recorded for the M4-C.2 revision. **The editorial revision itself was not executed.**

| Item | Value |
| --- | --- |
| Revision executed in M4-C.2 | SHA-256 `449951b9f69389a047cc16587f56c86f14d45b35eeb887e3be881912949e4aa2` |
| Editorial revision | SHA-256 `a30462252dbe0fd4b3576f1d5d747e8a7c45506507932e5144e678acd2b4e519` |
| Executable content | All 13 fenced blocks compared one by one (info string and SHA-256 of the content): same count, same order, byte-identical content |
| Assessment contract | `assessmentRevision` 2, the competency record, the learning objectives, the questions and the completion criteria are unchanged |

Changed prose:

1. **Overview verification status** (resolves `TFO-M4C2-1`): it now describes the executed scope (guided lab in documented order, reference-solution challenge, selected safety refusals, scripted execution, one Linux reference environment), the unexecuted paths and the absence of learner testing, and links this report.
2. **Cleanup checkpoint after the named removals** (resolves `TFO-M4C2-2`; learner-facing safety clarification): `rmdir` with several operands removes the empty ones and refuses a non-empty one, so a nonzero status does not mean that nothing changed; the learner inspects what remains before removing known leftovers and running `rmdir` on the remaining directories only. This matches the M4-C.2 observation of the canonical line with a file left in `inbox`. The `rmdir` command, the prohibition of recursive and force options, the safety boundary, objective O5 and its criterion are unchanged.
3. **Next Steps**: one sentence about the validation state of the other two modules.

Not established by this comparison: anything listed under "Not verified" in the M4-C.2 section above. The `pt-BR` draft of this module is now outdated relative to the editorial revision; it remains an unpublished draft.

## Later editorial successors (M4-D.2 to M4-F.5, 2026-12-09 to 2026-12-14)

Everything above this section is unchanged, including the M4-C.2 execution binding and the M4-C.3A comparison. Three later revisions of the module changed only one paragraph of Next Steps, as each new Foundations module was added. **None of them was executed.** Their full-file hashes differ, so evidence recorded for earlier bytes does not apply to them automatically; what carries over is executable equivalence, established by comparison only.

| Revision | Module SHA-256 | Change |
| --- | --- | --- |
| Executed in M4-C.2 | `449951b9f69389a047cc16587f56c86f14d45b35eeb887e3be881912949e4aa2` | Runtime binding (unchanged) |
| M4-C.3A editorial revision (commit `a4f18ef`) | `a30462252dbe0fd4b3576f1d5d747e8a7c45506507932e5144e678acd2b4e519` | See the previous section |
| Safe Shell Script Automation added (commit `da06537`) | `27a79d7594c204ae4a47e52078de0bbcd3116ee430a9c9c4f54681fe6685047a` | Next Steps: one sentence introducing Safe Shell Script Automation; "all three modules" became "all four modules" |
| Local Processes and Logs added (commit `3dce05b`) | `5f34a44235bdc5dcc77ece3fa2ed1a610e7df7a99885bafad28f365880f9e2d0` | Next Steps: one sentence introducing Local Processes and Logs and its Linux-only validation; "four" became "five" |
| Network Connectivity Diagnosis added (M4-F.2 to M4-F.5) | `78f06253432f98fa39ef0f9f7188c1d1d4154e1acd5c99244689783962c52fed` | Next Steps: "all five modules" became "all current modules". This is the current revision |

Executable content: in every revision listed, the 13 fenced blocks are the same in count, order, info string, and content as in the executed revision; ordered block list SHA-256 `08bda8ff7876ad88efac16eca96455ee43d30943a79344a456786915723a9ada`. Block equality was checked one block at a time (info string and SHA-256 of the content), and the ordered block list hash below uses the convention of the [Local Processes and Logs closure report](process-and-log-inspection-linux-l1-closure.md#revision-chain-and-hash-bindings) (SHA-256 of each block's content, one hash per line). The competency record, `assessmentRevision` 2, the objectives, the questions, and the completion criteria are unchanged. The `pt-BR` draft remains outdated and unpublished; its translation evidence was not rebound.

## Editorial successor (M5-D.1, 2026-12-15)

The sections above are unchanged, including the execution bindings and the earlier editorial successors. The Foundations editorial remediation (M5-D.1) changed this module's prose only. **This revision was not executed.** Its full-file hash differs, so evidence recorded for earlier bytes does not apply to it automatically; what carries over is executable equivalence, established by comparison only.

| Revision | Module SHA-256 | Change |
| --- | --- | --- |
| Previous current revision (commit `ae57175`) | `78f06253432f98fa39ef0f9f7188c1d1d4154e1acd5c99244689783962c52fed` | See above |
| M5-D.1 editorial successor (uncommitted candidate) | `dac38877f1d7a1090a2fa67993a9e3ce362287f78b3159bd15493ded499e08eb` | Prerequisites: a link to the course-wide explanation of code blocks, `STOP`, and getting help in [Start Here](../start-here.md#what-stop-means). Recommended Resources: one idiom replaced. Find a starting directory (its closing note on the blocks that follow), Cleanup after assessment, and Next Steps: "safety helper" became "safety check". Step 1 checkpoint: "to make room" became "to free the name" |

Executable content: the 13 fenced blocks are byte-identical in count, order, info string, and content to the previous revision, and therefore to the revision executed in M4-C.2; ordered block list SHA-256 `08bda8ff7876ad88efac16eca96455ee43d30943a79344a456786915723a9ada` (convention of the [Local Processes and Logs closure report](process-and-log-inspection-linux-l1-closure.md#revision-chain-and-hash-bindings)). The headings are unchanged. The competency record, `assessmentRevision` 2, the objectives, the questions, and the completion criteria are unchanged. This comparison shows that the commands are the same; it does not show that the learner experience is unchanged, and the new explanations have not been tried by a learner. The comparison inventories are stored outside this repository in the maintainer's private evidence store, under `foundations-lab-validation/phase-m5-d1-foundations-editorial-remediation/`; earlier evidence was not modified.

A later wording revision (curriculum 0.4.2, 2026-12-16) has module SHA-256 `ac91b922f8843e5899d672b29f60e1048facc9ab00c039c0503532bc9eed01a4`. It states how to answer `rm -i`, gives the restore command and guard reactivation for a step 5 overwrite, replaces a silent resume check with one that prints the recorded path, makes clear that a separate reviewer is optional in challenge cleanup, and corrects the portability statement and one section reference. The verification status now says that the command *blocks* are unchanged, because inline recovery and resume commands did change. The 13 fenced blocks remain byte-identical to the previous revision. The headings, competency record, `assessmentRevision` 2, questions, and completion criteria are unchanged. On 2026-12-17 a script ran the guided lab once on the pinned Linux L1 image (one disposable container, no network, pseudo-terminal) to exercise the new guidance: with noclobber turned off on purpose, the step 5 overwrite succeeded, the documented restore and `set -C` returned the lab to the expected state, and the repeated overwrite was refused. The resume check printed the recorded path, and an empty line when `lab_root` was unset. For `rm -i`, the answers `n`, `s`, `sim`, and an empty line kept the file without a message, and `y` removed it, in the POSIX locale; no Portuguese locale was installed. This was a targeted check, not a repeat of the full validation matrix: the challenge was not rerun, and no learner was involved.

A learner-experience revision (curriculum 0.4.3, 2026-12-17) has module SHA-256 `1c0888e78126ec9ddfff9373efe3e741b4df6242a7de8eef7b934a3df4358ee3`. It opens with a short situation and a three-command block that only prints information (`pwd`, `ls`, `printf`), shortens the verification status in the Overview, and moves the full status to Verification details under Next Steps. The module now has 14 fenced blocks; the 13 lab blocks are byte-identical to the previous revision. The eleven required headings, the competency record, `assessmentRevision` 2, questions, and completion criteria are unchanged. The scripted check described above was repeated with this revision, including the new opening block, and passed. Whether the new opening helps learners has not been observed.

A status revision (curriculum 0.4.4, 2026-12-19) has module SHA-256 `68df83d3dd6bb450fb8b4c57ad828eb134623f3a5c5b8104fbfa3981fc9835d7`. It records the [macOS validation](terminal-file-operations-macos-validation.md) and explains that a local word for yes may confirm an `rm -i` prompt. The 14 fenced blocks are byte-identical to the previous revision; it was not run again on Linux.

A status revision (curriculum 0.4.5, 2026-12-20) has module SHA-256 `e690a98ed70cc26ee9e8a222d5a156f7410d0371bc4bc42df284c70e7faef29b`. Only one sentence under Next Steps changed: it now says that Local Access and Synthetic Secrets has been run on one Mac. The 14 fenced blocks are byte-identical to the previous revision; it was not run again on Linux or macOS.

A status revision (curriculum 0.4.6, 2026-12-21) has module SHA-256 `865bd49d14fb63f9e3e7b8b601ee2efdba92151c676cac59ed7217ec35bd42f2`. Only one sentence under Next Steps changed: it now says that both Local Access and Synthetic Secrets and Local Git Change Management have been run on one Mac. The 14 fenced blocks are byte-identical to the previous revision; it was not run again on Linux or macOS.

A status revision (curriculum 0.4.8, 2026-12-22) has module SHA-256 `446c21ec49cb6cffb3e52887ed8471194e6fd1d339aba5ac6a9b9d603db0e4b5`. Only one sentence under Next Steps changed: it now says that Local Processes and Logs has also been run on one Mac. The 14 fenced blocks are byte-identical to the previous revision; it was not run again on Linux or macOS.
