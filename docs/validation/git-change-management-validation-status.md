# Local Git Change Management: Validation Status

This note records, for maintainers and reviewers, what has and has not been verified for the [Local Git Change Management](../modules/git-change-management.md) module. Learners need only the short verification status at the start of the module. The full case plan is in the [Linux L1 execution plan](git-change-management-linux-l1-execution-plan.md).

The detailed evidence files and results records are kept outside this repository and are not copied here. Phase labels (P46, P47, P48, M4-C.1) refer to those separate maintainer records.

**Environment for every run listed below, except the macOS run in its own section:** Linux only; a disposable container (Ubuntu 24.04, Git 2.43.0, `dash`). M4-C.1 used the image and run baseline of the [Linux L1 environment](foundations-linux-environment.md): no network, non-root user 1000, all capabilities dropped, no privilege escalation, read-only root filesystem, a private temporary filesystem as the only writable location, no host mounts, and no Docker socket. These properties were checked for each container before any laboratory command ran.

## What has been executed

| Check | What it covered | Limits |
| --- | --- | --- |
| Earlier module revision (execution plan) | Part of the guided lab and challenge as written before later revisions. | Authoritative case counts live in the external results record. The module text changed afterwards. |
| P46 (Batch A and B) | Only the behaviors changed by the 2026-11-23 revision: lab-shell variable cleanup and the check for unexpected `GIT_*` variables, the same cleanup on resume, unstaging with `git restore --staged`, and recovery before the first commit. | Passed; one error-message wording correction followed. Ran before that correction and the current status note. The rest of the current text was not executed. |
| P47 | The cleanup procedure: the verification action, refusals of unsafe or altered laboratories, cancelling the removal prompt three ways, one removal of a disposable laboratory, and a refused repeat. | Laboratories were rebuilt for the test, not produced by completing the challenge. Answers were typed by a script through a pseudo-terminal, not by a person. An automated checker misread its own output; the saved transcript shows nothing unintended was removed. |
| P48 | The challenge, from its supplied setup to its last item, in a new laboratory (the guided lab was not run first), followed by the cleanup procedure on a verified copy of the completed laboratory. | Used a documented reference solution, not a learner's work. The reference-derived steps and acceptance criteria were met. The quality of written answers (item 1 description, item 4 real-credential statement) was not assessed. The cleanup confirmation was typed by a script. Ran against an earlier module revision (SHA-256 `aa128ddf…`); explanatory sentences added afterwards to challenge items 1, 4 and 5 were not executed. |
| M4-C.1 (2026-12-05) | Module revision SHA-256 `0247a991d698dec4b359773d148b784dae1368110a2370afd21fb6b7c6d72bd0`. Three fresh containers: (1) the complete guided lab, steps 1–12 in documented order, an interruption followed by the resume procedure, cleanup verification, and five removal attempts that were cancelled or refused; (2) the challenge from its supplied setup to its acceptance criteria in a new laboratory, then, in the same shell session, cleanup verification and one confirmed removal; (3) synthetic negative fixtures for the cleanup safeguards. | A script sent every block byte for byte through a pseudo-terminal, one block at a time, with terminal echo turned off; no person typed commands or confirmations. The challenge used the documented reference solution, not a learner's work; the challenge's written answers and the knowledge questions were not assessed. Steps 1 and 2 of the guided lab were repeated in the challenge container only to create the lab shell and lab root. |

### M4-C.1: revision binding

The evidence applies to module revision `0247a991…` above, which is the module text current when this note was written; recording these results did not change the module. Any later change to the module must be compared with that revision before this evidence is relied on.

The module's own verification status in its Overview, its "Practically tested" row, and the matching statements in the repository README and the Foundations learning path still describe the state **before** M4-C.1. They understate what has been executed, and they overstate nothing. Updating them changes the English module's hash. That makes its `pt-BR` draft outdated, which the production acceptance test for the real module translations currently rejects. That update therefore waits for a separate maintainer decision; translation metadata is not refreshed to avoid it.

### M4-C.1: guided laboratory

Every checkpoint of steps 1–12 matched the module's description: the variable check printed nothing and returned status `1`; the version check passed; the lab root was mode `700`; every configuration line came from `file:.git/config`; the commit counts, the staged and unstaged diffs, the caught `GUIDED` token, the refused `git add` of an ignored file, the tracked-file evidence against the ignore rule, the readable `LEGACY` token in history, the discarded edit, the revert, and the ten messages in step 12 all appeared as stated. Only the commit labelled as an intentional mistake added a marker line, and only the synthetic identity appeared.

Observations that are not defects:

- In this container, step 2's expected failure also printed `Stopping at filesystem boundary (GIT_DISCOVERY_ACROSS_FILESYSTEM not set)`, because the home directory is a separate filesystem. The module already says the wording varies.
- Git's own hints suggest forms the lab does not use: `-f` and a `git config advice.addIgnoredFile` setting in step 7, and `git commit -a` in the challenge's starting status. The module warns about the override option only.

Resume: after the learner typed `exit` in the lab shell and then in the outer shell, no shell process remained. In a new ordinary shell, the restoration block with the real path printed its `STOP` line and did not change directory. In a new lab shell it restored the lab root, `umask 077` and no-clobber mode, and Git's record showed the same ten commits and a clean tree.

Cleanup in this container: verification passed (`Not present: challenge-repo`, no links listed). The removal prompt was cancelled with a wrong name, with the name followed by a space, with an empty line, and with end of input. A removal attempted from inside the lab directory stopped without a prompt. A name listing of the home directory was identical before and after all five attempts.

### M4-C.1: challenge (reference solution)

All acceptance bullets held. The fix was recorded alone after a staged review. `git check-ignore` printed nothing and returned status `1` for the tracked settings file. `git rm --cached` accepted the file although it carried an uncommitted local line, because the staged content equalled the last commit. The file then kept its three lines on disk, and the old `CHALLENGE-OLD` key stayed readable from the import commit. The edit to `rollback-plan.txt` was discarded without affecting any other file. The fix was reverted while another commit sat between it and the newest commit, and all three verification forms of item 5 confirmed the withdrawal. The scan from the `Ignore cache settings` commit found no added marker line. The stop-tracking commit shows the old marker line as removed, which the module describes as expected.

Cleanup in the same shell: verification passed (`Not present: guided-repo`, entries `.lab-marker` and `challenge-repo`, no links). The exact name was sent once at the real prompt, and `Lab directory removed.` appeared. Afterwards the lab was absent, the shell was in the parent, both lab variables were unset, and two sentinel files had unchanged hashes. A repeated removal stopped as stale, and a repeated verification stopped. After `exit`, `GIT_CONFIG_GLOBAL` was no longer set in the outer shell.

### M4-C.1: cleanup safeguards against synthetic fixtures

Each fixture was a lab built with the canonical step 2 block (and the step 3 block where a repository was needed) and then altered by one test-derived change.

| Fixture | Result |
| --- | --- |
| Verification in an ordinary shell without the isolation settings | Stopped before inspecting anything; the removal action also refused |
| Recorded lab root unset | Verification stopped; a removal attempted afterwards refused as stale |
| Recorded lab root inconsistent with the parent | Verification stopped |
| Lab root equal to `HOME` | Verification stopped |
| Parent directory inside a Git repository | Verification stopped |
| Marker file missing | Verification stopped |
| Marker replaced by a symbolic link to a decoy file | Verification stopped |
| Lab directory replaced by a symbolic link (recorded root unchanged, or set to the link's target) | Verification stopped |
| Repository with a different identity | Repository identity check stopped; verification did not pass |
| Repository with a remote (a local path, never contacted) | Repository identity check stopped; verification did not pass |
| Repository name is a symbolic link to a repository outside the lab | Repository identity check stopped; verification did not pass |
| Repository name is a plain directory (failed initialization) | Repository identity check stopped; verification did not pass |
| Unexpected file at the lab's top level | Listed under the top-level entries; verification **passed** (the checkpoint bullet is the only stop) |
| Untracked file inside a repository | Verification passed (untracked content is lab content and is removed with the lab) |
| Removal attempted from the wrong directory, after the recorded root changed, or after the marker was removed | Each refused as stale without a prompt; nothing was removed |
| Symbolic links inside the lab (absolute link to a file outside, absolute link to a directory outside, relative link to a file outside) | All three listed; verification **passed**. See the symbolic-link limitation below |

## Editorial revision after M4-C.1 (M4-C.3A, 2026-12-07)

The M4-C.1 sections above are unchanged. A later editorial revision of the module was compared with the executed one; **it was not itself executed**.

| Item | Value |
| --- | --- |
| Revision executed in M4-C.1 | SHA-256 `0247a991d698dec4b359773d148b784dae1368110a2370afd21fb6b7c6d72bd0` |
| Editorial revision | SHA-256 `50341c5ce0c20e347bc61c29356c57f7e7d7e3f7caee78869df5608e99cec3e2` |
| Executable content | All 39 fenced blocks compared one by one (info string and SHA-256 of the content): same count, same order, byte-identical content, including both cleanup actions |
| Assessment contract | `assessmentRevision` 1, the competency record, the learning objectives, the question wording and the completion criteria are unchanged |

Changed prose:

1. **Overview verification status** and the **"Practically tested"** row: they now describe the M4-C.1 scope and its limits. This supersedes the second paragraph of "M4-C.1: revision binding", which described the earlier statements; the `pt-BR` draft is now outdated relative to the editorial revision and remains an unpublished draft.
2. **Cleanup checkpoint on mounted filesystems** (learner-facing safety clarification): the lab is meant to be the new, learner-controlled directory from step 2 with nothing mounted inside it; removal deletes a symbolic link without following it but descends into a mounted filesystem; the helper does not check for mounts, and not remembering one is not proof; a known mount, or no confident basis to exclude one, means stop and do not run Action 2. No detection command, helper or removal option was added.
3. **"If any check is inconclusive"**: an unexpected link, unexpected content or doubt about the lab's identity is also a reason to stop.
4. **Q10 answer guidance**: aligned with item 2. The question and its assessed capability are unchanged.

The mounted-filesystem limitation below is unchanged: there is still no detection and no test.

## Later editorial successors (M4-D.2 to M4-F.5, 2026-12-09 to 2026-12-14)

The sections above are unchanged, including the M4-C.1 execution binding and the M4-C.3A comparison. Three later revisions of the module changed only one paragraph of Next Steps, as each new Foundations module was added. **None of them was executed.** Their full-file hashes differ, so evidence recorded for earlier bytes does not apply to them automatically; what carries over is executable equivalence, established by comparison only.

| Revision | Module SHA-256 | Change |
| --- | --- | --- |
| Executed in M4-C.1 | `0247a991d698dec4b359773d148b784dae1368110a2370afd21fb6b7c6d72bd0` | Runtime binding (unchanged) |
| M4-C.3A editorial revision (commit `a4f18ef`) | `50341c5ce0c20e347bc61c29356c57f7e7d7e3f7caee78869df5608e99cec3e2` | See "Editorial revision after M4-C.1" above |
| Safe Shell Script Automation added (commit `da06537`) | `887eac017cbd68b5c78cf7f0a37676c869f9f7d2e088445e429930ba8dcfe1f6` | Next Steps: one sentence saying that Safe Shell Script Automation requires only the same prerequisite; "three" became "four" current modules |
| Local Processes and Logs added (commit `3dce05b`) | `811439a16c759c79eddc5465bf97f4c6dcb5527fa58d675c573ae7e6f420229d` | Next Steps: Local Processes and Logs added to that sentence; "four" became "five" |
| Network Connectivity Diagnosis added (M4-F.2 to M4-F.5) | `e99ee86664082f1b94eedeb00a36b1318728275b006328228cfcc1730ad7aebd` | Next Steps: "all five current modules" became "all current modules". This is the current revision |

Executable content: in every revision listed, the 39 fenced blocks, including both cleanup actions, are the same in count, order, info string, and content as in the executed revision; ordered block list SHA-256 `8d67a836791730bbc1460287463fd4ebdd5429c0fbca39dea65079a4110cb76f`. Block equality was checked one block at a time (info string and SHA-256 of the content), and the ordered block list hash below uses the convention of the [Local Processes and Logs closure report](process-and-log-inspection-linux-l1-closure.md#revision-chain-and-hash-bindings) (SHA-256 of each block's content, one hash per line). The competency record, `assessmentRevision` 1, the objectives, the question wording, and the completion criteria are unchanged. The known limitations and the "Not validated" list below apply unchanged. The `pt-BR` draft remains outdated and unpublished; its translation evidence was not rebound.

## Editorial successor (M5-D.1, 2026-12-15)

The sections above are unchanged, including the execution bindings and the earlier editorial successors. The Foundations editorial remediation (M5-D.1) changed this module's prose only. **This revision was not executed.** Its full-file hash differs, so evidence recorded for earlier bytes does not apply to it automatically; what carries over is executable equivalence, established by comparison only.

| Revision | Module SHA-256 | Change |
| --- | --- | --- |
| Previous current revision (commit `ae57175`) | `e99ee86664082f1b94eedeb00a36b1318728275b006328228cfcc1730ad7aebd` | See above |
| M5-D.1 editorial successor (uncommitted candidate) | `ded97b5c91e6b7b74b04c6854b6ea7c82f703018de5509b5240c41ad49a19390` | Prerequisites: `sed` and `grep` listed, and a link to the course-wide explanation of code blocks, `STOP`, and getting help in [Start Here](../start-here.md#what-stop-means). Step 1: the pipe operator of the environment check explained, "safety helper" became "safety check", and a route back after a version check that stopped the lab. Steps 2 and 7: the labels "Expected failure" and "Expected refusal" became "Expected intentional failure"; "to make room" became "to free the name" |

Executable content: the 39 fenced blocks, including both cleanup actions, are byte-identical in count, order, info string, and content to the previous revision, and therefore to the revision executed in M4-C.1; ordered block list SHA-256 `8d67a836791730bbc1460287463fd4ebdd5429c0fbca39dea65079a4110cb76f` (convention of the [Local Processes and Logs closure report](process-and-log-inspection-linux-l1-closure.md#revision-chain-and-hash-bindings)). The headings are unchanged. The known limitations and the "Not validated" list below apply unchanged. The competency record, `assessmentRevision` 1, the objectives, the questions, and the completion criteria are unchanged. This comparison shows that the commands are the same; it does not show that the learner experience is unchanged, and the new explanations have not been tried by a learner. The comparison inventories are stored outside this repository in the maintainer's private evidence store, under `foundations-lab-validation/phase-m5-d1-foundations-editorial-remediation/`; earlier evidence was not modified.

## macOS run and status revision (M9-C, 2026-12-21)

The sections above are unchanged. On 2026-12-21 a script ran the guided lab, the challenge with a reference solution, and negative and recovery scenarios on one Mac with Apple's Git 2.54.0; every check passed and no finding was recorded. The [macOS validation report](git-change-management-macos-validation.md) has the environment, the results, and the limits. That run is not equivalent to M4-C.1: it used no container and no pinned image.

| Revision | Module SHA-256 | Change |
| --- | --- | --- |
| Executed on macOS (commit `8cf8ae4`) | `ded97b5c91e6b7b74b04c6854b6ea7c82f703018de5509b5240c41ad49a19390` | The M5-D.1 editorial successor above, now committed |
| Status revision (curriculum 0.4.6) | `d74940ff6704bbd42f42b2bba04e32e98b297ca34034703fd4de3baee7317c57` | Overview verification status and the "Practically tested" row now describe the macOS run. This is the current revision; it was not executed |

Executable content: the 39 fenced blocks of the status revision are byte-identical in count, order, info string, and content to the revision executed on macOS, and therefore to the revision executed in M4-C.1. The competency record, `assessmentRevision` 1, the objectives, the questions, and the completion criteria are unchanged. The `pt-BR` draft remains outdated and unpublished.

## Known limitations

- **Symbolic links inside the laboratory.** The cleanup verification lists them but does not stop, and the removal action does not check for them again. The human checkpoint after verification is what stops the learner. M4-C.1 confirmed this at runtime and measured the effect of ignoring the checkpoint on one synthetic fixture: the removal deleted the three links together with the lab, while the linked file, the linked directory, and the directory's content stayed byte-identical outside the lab. This was observed with GNU coreutils 9.4 only.
- **Filesystems mounted inside the laboratory.** No check detects them, and the situation was **not tested**: no mount was created, because the test environment forbids it and a test would require removing data from a mounted filesystem. Protection depends entirely on the learner reading the checkpoint bullet, and the module gives no command for detecting a mount. In the test image, `rm --help` documents `--one-file-system` as an option, which the removal action does not use; a recursive removal there therefore descends into a directory on another filesystem. The likelihood is low, because the lab never creates a mount and the learner is told not to create one; the impact would be deletion of data that is not lab data. This differs from a symbolic link: removal does not follow a link, but it does descend into a mounted directory.
- **Unexpected top-level entries** are listed, not refused; the checkpoint asks the learner to recognize each one.

## Not validated

- The challenge solved by a learner, and a learner's written answers.
- Cleanup, or any other step, typed by a person.
- Real beginner testing of any part.
- The knowledge questions.
- Behavior with a filesystem mounted inside the laboratory.
- An interruption during the removal itself, and recovery from a partial removal.
- The version check's refusal on a real Git older than 2.32.0. The accepting side has been executed on 2.43.0 and 2.54.0; the refusing side only on macOS, against a stand-in program that prints an older version line.
- `git revert --abort` after an unexpected revert conflict (no conflict was provoked).
- Recovery before the first commit (a concept-section procedure) on Linux: last executed in P46, before a later wording correction; not part of M4-C.1. It was executed on macOS.
- Native Windows and WSL. On macOS, only the scripted run on one Mac described above.
- Other Linux environments and other Git versions (the module requires Git 2.32.0 or later; only 2.43.0 was exercised on Linux).

Checkpoints in the module describe expected results, not recorded transcripts. A shell syntax check does not establish that a Git command behaves as described.
