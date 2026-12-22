# Local Processes and Logs

## Overview

**Competency:** `process-and-log-inspection` · **Level:** Foundations · **Assessment revision:** 1

A small program runs on your computer and writes logs. Someone says it is "stuck" or "doing the wrong thing" and asks you to stop it. In this module you learn to answer that request with evidence instead of a guess: find out which process belongs to the program, read what its logs say about the current run, decide whether any intervention is justified, act only on a process you have confirmed, and check what actually happened.

The reasoning sequence is the same in every exercise: **Observe → Identify → Collect evidence → Diagnose → Choose an action → Verify.** Follow **Learn → Practice → Build → Validate**: read the concepts, work through a guided lab with a supplied worker program, investigate a different program in the challenge, then compare your evidence with every completion criterion. You are assessed on your reasoning and evidence, not on remembering command names.

**Verification status:** the text and the linked sources were reviewed on 2026-12-09. On **Linux**, in one documented disposable reference environment (Ubuntu 24.04 on one processor architecture, `dash` 0.5.12 as `/bin/sh`, Bash 5.2 for comparison, procps-ng 4.0.4 `ps`), the guided lab was run in its documented order, the challenge was solved with a reference solution rather than by a learner, and the planned failure, signal, recovery, and cleanup checks were run between 2026-12-10 and 2026-12-12. Commands were sent by a script through a pseudo-terminal 400 columns wide, not typed by a person, and the guided lab ran with `dash` as the lab shell; Bash was used only in supplementary variants. Two defects in the challenge's reference solution and one in the lifecycle helper `check-run.sh` were found, corrected, and checked again; the module text was corrected where the results differed from it. An independent technical review followed. The revision you are reading was edited after those runs, in wording only: its command blocks and supplied programs are byte for byte identical, in the same order, to those of the last revision that was run, and the present revision as a whole was not run again from start to finish. On 2026-12-21 a script also ran the guided lab, the challenge with the same reference solution, and negative and recovery scenarios on one Mac (macOS 27.2.1, Apple silicon, `/bin/sh` provided by `bash` 3.2, the `ps` that macOS supplies), in a disposable home directory; every check passed. There the worker's `ps` row was printed whole on terminals 80 and 60 columns wide, so a shortened command was not observed in the lab. **Not validated:** other macOS versions and a real macOS home directory, WSL, other Linux environments, a command that `ps` shortens on a narrow terminal, a real terminal closure, real reuse of a process ID, the knowledge questions and self-assessment, and a learner's own work, understanding, or completion time; no learner has worked through this module yet. The [Linux validation report](../validation/process-and-log-inspection-linux-l1-closure.md) and the [macOS validation report](../validation/process-and-log-inspection-macos-validation.md) record the evidence and its limitations. The outputs below are expected results, not recorded transcripts. Where shells or systems are known to differ, the module says so. If your system differs, investigate before assuming a mistake, and stop if a safety check does not behave as described.

## Why It Matters

Operations work often starts with a sentence like "the job is stuck, just kill it". Acting on that sentence directly can make things worse. The process you stop may be a different one that happens to have a similar name or a number someone copied from an old note. The job may be working correctly and waiting for something. Stopping it may throw away work that was nearly finished.

Engineers who run services, pipelines, and automation therefore separate three questions: *which process is it*, *what is it doing now*, and *what action does the evidence justify*. Logs answer part of the second question, but only if you can tell the current run's records from older ones. A process that exists is not necessarily doing useful work, and a request to stop a process is not proof that it stopped.

This module practices those habits on your own computer with small synthetic programs. Later topics, such as local network services, system services, and containers, rely on the same habits at larger scale.

## Prerequisites

**Required competency:** [Safe Terminal File Operations](terminal-file-operations.md). You should be able to find your location with `pwd -P`, quote a path, create text with `printf` and redirection, explain what `set -C` (noclobber) refuses, read an exit status with `$?`, compare files with `cmp`, and remove lab files by explicit name with `rm -i` and `rmdir`.

**Recommended, not required:** [Safe Shell Script Automation](shell-script-automation.md). The programs in this lab are supplied as shell scripts. That module helps you read them, but nothing here assesses whether you can write them. Everything you need to interpret their behavior is explained below.

Required environment:

- A local Linux or macOS computer with `/bin/sh` and the utilities `env`, `pwd`, `ls`, `mkdir`, `cat`, `printf`, `head`, `tail`, `sleep`, `ps`, `kill`, `cmp`, `cp`, `mv`, `rm`, `rmdir`, `test`, and `sh`. `cd`, `umask`, `set`, `unset`, `wait`, and `exit` are shell built-ins. `grep` is used only in optional steps. Step 2 checks that `ps` is available before any step depends on it.
- An ordinary user account and a writable, personal local directory in which to create the lab, as in the prerequisite's [starting-directory walkthrough](terminal-file-operations.md#find-a-starting-directory). Avoid shared, synchronized, production, or repository directories.

No administrator access, network access, cloud account, Docker, package installation, or paid service is needed. Never add `sudo` to a command in this module. The supplied programs stop by themselves after a limited time, so no step depends on how fast you type; where a run ends before you act, the module gives a route to continue.

Messages printed by the shell and by utilities depend on the implementation, its version, and your system's language setting, so a quoted message may be worded differently on your system. The layout of `ps` output, such as column widths and the exact state letters, also differs between systems. Identify results by exit statuses, by the lines the supplied programs write, and by the state of your files. The supplied programs and helpers print their own fixed English text on every system.

Run blocks in order and inspect each result. Do not paste the whole lesson as a script: some commands fail deliberately, and deletion prompts need your answer. Three situations can look alike, and they mean different things:

- **An expected failure** is part of the exercise. The module announces it in advance, under a label such as **Expected intentional failure** or in a checkpoint. Compare your result with the description and continue.
- **A printed `STOP` line**, or a helper verdict that the step says requires stopping, comes from a lab safety check that did not pass. The block has already skipped its remaining actions.
- **An instruction to stop** in the text applies when your result does not match the description, when a `STOP` line appears, or when you see a path, file, or process you do not recognize.

In the last two cases, stopping means: run no further command from the module, do not repeat the block, do not send any signal, and do not delete or overwrite anything to make a step succeed. Inspect with commands that only read, such as `pwd -P`, `ls -a`, `cat`, and the read-only helpers of this lab, and continue only from a state you can explain. If you cannot explain the state, use [resume an interrupted session](#resume-an-interrupted-session), and seek help before any cleanup. [Start Here](../start-here.md#entering-a-code-block) explains how to enter code blocks, and [What STOP means](../start-here.md#what-stop-means) explains, for the whole course, expected failures, `STOP` lines, stopping, and getting help. The instructions in this module apply in addition, where they appear.

Two more words have a fixed meaning in this module. A program **ends** or **terminates** when its process finishes; a `TERM` request asks it to end. A **suspended** program has been paused, for example by Ctrl+Z, and still exists; `ps` shows it as stopped (state `T`). The supplied programs and helpers print their own fixed English text, in which *stopped* means *ended*: `stopped on request` means that the program ended after a `TERM` request, and `stopped abruptly` means that it may have ended without writing its final line.

**Seeking help.** Several steps tell you to *seek help*. If you study alone, this means: keep the lab and every file in it exactly as they are, send no signal, start no new run, delete nothing, and ask an instructor, a mentor, or an experienced colleague, showing them the helper output you saw. To report a problem with this module itself, you can use the project's public feedback channel described in [How to give feedback](../../README.md#how-to-give-feedback); it is not real-time support, a reply is not guaranteed, and you must not post private paths or other personal details there. While you wait, observe only with the read-only helpers and keep the lab shell open if you still have it. The supplied programs end by themselves within a known nominal time, about two minutes for the worker, and about five minutes of waiting plus a short processing time for the challenge program; that limit belongs to these lab programs only, and it does not make it safe to leave any other program running unattended.

## Learning Objectives

By the end, you can:

- **O1 — Start and identify:** start a supplied program in the background with its standard output and standard error in a new pair of log files for that run, record its process ID immediately, and confirm that a process ID still belongs to that run using several pieces of evidence. Explain why a process ID alone, a PID recorded in a file or log, a matching command line, or a successful `kill -s 0` does not prove which program a process is or who owns it.
- **O2 — Inspect a process:** use `ps` to observe whether a process with a given ID exists, its parent, how long it has run, and its command. Explain what a process state can and cannot show, and distinguish a process that exists from a process that is doing useful work.
- **O3 — Read logs as evidence:** separate standard output from standard error, read recent records with `tail`, tell the current run's records from historical ones, and classify each statement as an observation, a conclusion, or an assumption. Reject a plausible but incorrect diagnosis with evidence.
- **O4 — Intervene proportionately and verify:** choose between taking no action, fixing the situation another way, and requesting termination. Send `TERM` only after the target is confirmed from the shell that started it, and treat the signal request, the program's report of handling it, and the observed end of the process as three separate facts. Verify the outcome with bounded checks, and explain why this module never uses `KILL`.
- **O5 — Recover and clean up:** recover from a run that ended by itself, a lost shell, and a stale or historical PID record without sending any signal, refuse when evidence is uncertain, establish that no lab workload remains active before removing anything, and remove only identified lab artifacts by explicit name.

## Core Concepts

### A process is a running program

A **program** is a file. A **process** is one running instance of a program. When you type a command, the shell starts at least one process to run it; when that process finishes, it ends and returns an **exit status** to the process that started it.

Every process has a **process ID (PID)**, a positive whole number that the operating system assigns while the process exists. Every process except the very first one also has a **parent**: the process that started it. Its parent's ID is the **PPID**. A process can start **child** processes of its own; for example, a script that runs `sleep 1` starts a child process for `sleep`.

Two facts about PIDs matter for safety:

- A PID identifies a process only **while that process exists**. After a process ends and its parent has collected its exit status, the operating system may later give the same number to a completely different process. This is called **PID reuse**. Systems differ in how quickly numbers are reused, but no system guarantees that a number still means what it meant earlier.
- Ending a parent does **not** automatically end its children. A child whose parent has ended keeps running and is adopted by another process on the system. Which process adopts it depends on the system.

### Foreground and background

A command that runs in the **foreground** keeps the shell busy: you see no new prompt until it ends. Adding `&` at the end of a command runs it in the **background**: the shell starts it and immediately shows a new prompt, while the program keeps running.

The shell records the PID of the most recently started background command in the special parameter `$!`. Another special parameter, `$$`, holds the PID of the shell itself. Copy `$!` into a variable **in the same block** that starts the command, before starting anything else in the background, because the next background command replaces it.

Starting a command and finishing its work are **different events**. When `&` returns a prompt and `$!` holds a number, the shell has only started the command. The program may already have refused to run, failed, or ended. You learn what happened from its logs and its process, not from the prompt. When a background command ends, many interactive shells print a short notice such as `Done` or `Exit 2` before a later prompt. The wording differs between shells, and you do not need it: the logs and the helpers in this lab are the evidence.

Do not press **Ctrl+Z** in this lab. In many shells it suspends the foreground program instead of ending it, and a suspended program makes no progress until it is resumed. If it happens anyway, type `fg` to resume the program in the foreground and let it finish.

### Standard output and standard error

Every process starts with three standard streams: **standard input**, **standard output (stdout)**, and **standard error (stderr)**. By convention, a program writes its normal results to standard output and its messages about problems to standard error. In a terminal, both appear on the screen, mixed together.

Redirection sends them to different files:

- `> file` (the same as `1> file`) sends standard output to `file`.
- `2> file` sends standard error to `file`.

The shell opens these files **before** the program starts, one at a time, from left to right. If a redirection fails, for example because `set -C` refuses to replace an existing file, the shell does not run the command at all. If the first redirection succeeded and a later one failed, the first file may already exist, empty: a **partial artifact**. It is evidence of a failed start, not of a run.

In this lab every run gets its **own pair** of log files, named after a run label: `./logs/run-1.out` and `./logs/run-1.err`. With `set -C` active, the shell refuses to overwrite an existing log, so evidence from an earlier run cannot be lost by accident.

Standard error is a channel, not a verdict. A program can write warnings or rejected records to standard error and still finish its work as designed. A program can also fail silently with an empty standard error. Judge a run by its exit status, its final line, and its effect, not by whether standard error is empty.

### Logs record history

A log file is a record of what a program wrote **in the past**. It cannot tell you directly whether the process is still running now. Keep three kinds of evidence apart:

- **Historical records** come from earlier runs: yesterday's file, another run label, or lines copied from somewhere else. They can explain what happened then. They say nothing about the current run, and a PID written in them refers to a process that may no longer exist.
- **Current-run records** are lines in the log files of the run you started, carrying that run's label. The supplied programs write a **startup line** first, containing their run label and their own PID, and a **final line** containing `end:` when they end in an orderly way. The final line is the last record of the run's standard-output log; this module always calls it the final line.
- **Current process observations** come from asking the system now, with `ps`.

A missing final line does **not** prove that a process is still running: it may have ended abruptly, or the log may be incomplete. A final line does **not** prove that the process and its children have already gone: the program writes it just before it exits. You combine log records with process observations, and when they disagree or are missing, you stop and investigate.

`head -n 1 FILE` prints the first line of a file, and `tail -n 3 FILE` prints its last three lines. Neither waits for new lines. Avoid `tail -f` in this lab: it keeps waiting for new lines and never ends by itself.

### Inspecting a process with ps

`ps` reports on processes at the moment it runs. This module uses only options defined by POSIX, the standard that Linux and macOS shells and utilities largely follow. The general form, shown here only to explain its parts, is:

```text
ps -o pid,ppid,user,etime,args -p PID
```

This asks for one process, `-p PID`, and five columns chosen with `-o`: its PID, its parent's PID, its owner, the elapsed time since it started, and its command with arguments. Writing a column name followed by `=`, as in `ps -o args= -p PID`, removes the header line, which is useful when a helper compares the output with an expected text. Do not run this form with a number you chose or copied: in the lab, `PID` is always a value that your own lab shell recorded, and the lab blocks check it before use.

Read **both** the output and the exit status. POSIX does not specify the exit status of `ps` when no process matches; on common systems it is nonzero, and the same nonzero status also appears when `ps` itself fails. A nonzero status with no process row therefore does not prove, on its own, that the process is gone. The helpers in this lab first check that `ps` can see a process that certainly exists, the helper itself, before they treat "no row" as meaningful.

Many systems can also show a **process state**, for example with `ps -o pid,stat -p PID`. `stat` is not a POSIX column; it exists on Linux and macOS, and the letters it shows are implementation-specific. Common ones are `S` (sleeping, waiting for something such as a timer or input), `R` (running or ready to run), `T` (stopped, which in this lab means suspended, for example by Ctrl+Z), and `Z` (a **zombie**, also shown as `<defunct>`). A state tells you what the process is doing at that instant, not whether it is useful:

- A process that sleeps most of the time, like the programs in this lab, normally shows `S`. That is not "stuck".
- `R` does not mean healthy or productive; a process can run continuously while doing nothing useful.
- A zombie has **terminated**: it runs no code and does no work. It remains in the process table until its parent collects its exit status, so `ps` may still show its PID. Never describe a zombie as a running workload.

### What a PID record does and does not prove

Different pieces of evidence establish different things. None of them alone proves that a process is the program you think it is, and none proves who "owns" it in a wider sense.

| Evidence | What it supports | What it does not establish |
| --- | --- | --- |
| A number in `$!`, saved right after `&` in this shell | Which process this shell started at that moment | That the process still exists, or that the number has not been reused after the process ended |
| The parent PID equals this shell's `$$` | That the process was started by this shell | That it is the run you mean, if this shell started more than one |
| A PID in a log's startup line of the current run | Which PID the program reported for itself when it started | That this PID still belongs to that program now |
| A PID written in an old file or historical log | Only what someone recorded then | Anything about any process that exists now |
| `ps` shows the expected command and arguments | That some process with this PID currently runs a command with that text | That it is your process: another run, another lab, or another program can show the same text |
| `kill -s 0 PID` (often written `kill -0 PID`) succeeds | That a process with that number exists and that you may send it signals | Its identity, health, useful work, or that you started it |

In this lab, the supplied confirmation helper combines the first three kinds of evidence with a `ps` observation before it allows a signal. Even then, two limits remain, and the module states them openly:

- **The check and the signal are separate actions.** Between the moment the helper looks and the moment `kill` runs, the process could end and its number could, in principle, be reused. Keeping both actions in one block makes that window very short. It does not close it.
- **This design addresses accidental mistakes in a controlled lab:** a mistyped number, a stale note, a lost shell, a run that already ended. It is not protection against a deliberate attacker or against other programs racing to reuse process IDs. Production systems use stronger mechanisms that are outside Foundations.

Because of these limits, the lab follows one strict rule: **you may request termination only from the shell that started the process, for the PID that shell recorded, after the helper confirms it.** This module calls that shell the **original lab shell** of the run. A PID read from a file or log is never enough. If the original lab shell is gone, recovery is observation only.

### Requesting termination with signals

A **signal** is a short notification that the operating system delivers to a process. `kill` sends one. Despite its name, `kill` is a request: what happens next depends on the signal and on the receiving program.

- **`TERM`** asks a program to end. A program may handle it, for example by finishing its current step and writing its final line, or, if it does not handle it, the system ends the process. This module uses only `kill -s TERM PID`.
- **`HUP`** is sent when a terminal is closed, in some situations. Whether a background program receives it when you close a terminal depends on the shell and the system; do not rely on either outcome.
- **`INT`** is sent to the foreground program when you press Ctrl+C. A background command does not receive it from Ctrl+C. In a shell without job control, background commands start with `INT` ignored.
- **`KILL`** cannot be handled or ignored: the system ends the process immediately. The program gets no chance to finish its step, write its final line, or wait for its children. This module explains `KILL` but never asks you to send it. When a `TERM` request does not lead to an observed end within the expected time, the safe action here is to stop and seek help, not to escalate.

Three facts follow a `TERM` request, and they are separate:

1. **The request was accepted.** `kill` returned status `0`. This means the signal request succeeded: the system found a process with that number and accepted the signal for it. On its own, it does not show that the program handled the signal, that the process has ended, or that it has released what it was using; the next two facts are established separately.
2. **The program reported handling it.** The supplied programs write a final line such as `end: stopped on request (TERM)`. This is the program's own report.
3. **The end was observed.** A later `ps` observation, made by a working `ps`, no longer shows the program running at that PID.

If `kill` returns a nonzero status, the request failed: for example, the process had already ended, or you are not allowed to signal it. Do not repeat the request or try a different signal; switch to observation.

The supplied programs **handle** `TERM`, `HUP`, and `INT` with a small piece of shell code called a trap. A shell delays a trap until the command it is currently waiting for has finished. The programs wait with `sleep 1` (the challenge program with `sleep 3`), so after a `TERM` request their `sleep` child finishes its pause, then the program writes its final line and exits with status `5`. An orderly end after a `TERM` request therefore takes up to about one second (three in the challenge), plus any delay from a busy system, and leaves no child behind. Status `5` is a value these programs choose deliberately for "stopped on request". It is not a general rule. When a process is ended by a signal it did **not** handle, the shell that waits for it reports a status greater than 128 instead; the exact value depends on the shell and the signal.

### Shell features used in this module

The blocks in this module use a few shell features beyond the prerequisite. You need to understand what each block checks and what its result means; you are not assessed on writing these constructs.

- **Variables.** `wl_pid=$!` stores a value in the variable `wl_pid`, with no spaces around `=`. `"$wl_pid"` uses the value; the double quotes keep it as one word. `unset wl_pid` removes the variable, so a failed step cannot silently reuse an old value.
- **Command substitution.** `$(pwd -P)` runs a command and uses its output as a value.
- **Exit status.** `$?` holds the status of the most recent command. Read it immediately, because the next command replaces it.
- **Decisions.** `if COMMAND; then ... else ... fi` runs the first branch when `COMMAND` returns status `0`, otherwise the second. `A && B` runs `B` only if `A` succeeded; `A || B` runs `B` only if `A` failed. `test -e PATH` succeeds when something exists at `PATH`.
- **Text patterns.** `case "$wl_pid" in PATTERN) ... ;; esac` compares text with patterns. In this module it rejects a value that is empty (`''`), contains anything other than digits (`*[!0-9]*`), or starts with `0`. What remains is a positive decimal number without leading zeros, the only form of PID the blocks will pass to `ps`.
- **Pauses.** `sleep 2` waits two seconds and then ends.

## Recommended Resources

Use these to check a detail while working, not as a reading list to finish first. The pages below were opened and reviewed on **2026-12-09**. They are free to read without an account.

| Resource and publisher | Read for | Scope and limitations |
| --- | --- | --- |
| [Shell Command Language — The Open Group](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html) | [Special parameters](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_05_02) such as `$!` and `$$`, and [signals and error handling](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_12), including when a trap runs and which signals background commands ignore; O1, O4 | POSIX.1-2024 (IEEE Std 1003.1-2024, Issue 8). A dense standard: read the linked section only. It states required behavior, not how a particular shell behaves |
| [ps](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/ps.html), [kill](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/kill.html), and [wait](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/wait.html) — The Open Group | The standard `-p` and `-o` options and column names, the meaning of "defunct", what `kill` reports through its status, and which processes `wait` can report on; O1, O2, O4 | Same edition. `stat` is not a standard `ps` column. The exit status of `ps` when no process matches is not specified |
| [head](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/head.html) and [tail](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/tail.html) — The Open Group | `-n` for the first and last lines of a log; O3 | Same edition |
| [ps(1) — Linux manual page (procps-ng)](https://man7.org/linux/man-pages/man1/ps.1.html) | The process state codes, including `Z` and `<defunct>`, on Linux; O2 | Describes the procps-ng `ps` used by most Linux distributions. macOS uses a different `ps`; use `man ps` on your own system |
| [signal(7) — Linux manual page](https://man7.org/linux/man-pages/man7/signal.7.html) | Default actions of `TERM`, `HUP`, `INT`, and `KILL`, and why `KILL` cannot be handled; O4 | Linux-specific page. The general behavior of these signals is shared by Linux and macOS; details differ |

Local manual pages, such as `man ps`, describe the versions installed on your system; press `q` to leave a pager. Source review establishes documented intent, not that this lab ran successfully on your system.

## Hands-on Labs

### Practice: investigate and stop a misdirected worker

**Goal:** run a supplied worker program in the foreground and in the background, read its logs, recognize a run that should not continue, end it with a confirmed `TERM` request, verify the result, and observe a run that completes by itself. Objectives: O1–O5.

Some blocks below are marked **lab infrastructure**. They create supplied files exactly, so that everyone works from the same programs and data. You are not assessed on their syntax, but you are told what each one creates and what to check. Every program, helper, message, and `STOP` line in this module stays in English in all translations, so that what you type and see matches what the module describes.

The lab uses these **run labels**: `run-1` to `run-4` in the steps below, and `run-5`, `run-6`, and so on for any repeated attempt. A run label is unique only inside your lab. Never reuse a label: a new attempt always gets the next unused label and a new pair of log files. `run-0` belongs to a supplied historical record and cannot be used for a new run.

#### 1. Start an isolated lab shell

Start in the personal parent directory you chose for the prerequisite (see its [starting-directory walkthrough](terminal-file-operations.md#find-a-starting-directory)). Run `pwd -P` and confirm the location first. Then start a child shell, exactly as in the prerequisite. The empty values suppress an `ENV` startup file and persistent history for this child shell only.

```sh
env ENV= HISTFILE= /bin/sh
```

This shell is your **lab shell**. Keep it open until the guided lab is complete: the programs you start in the background are its children, and only this shell can request their termination. If you close it, use [resume an interrupted session](#resume-an-interrupted-session).

In the lab shell, create and enter the lab. This is the prerequisite's setup pattern with a different directory name.

```sh
umask 077
set -C
unset lab_root
if mkdir ./process-and-log-inspection-lab &&
   cd ./process-and-log-inspection-lab &&
   lab_root=$(pwd -P); then
  printf 'Lab root: %s\n' "$lab_root"
  ls -ld .
else
  printf '%s\n' 'STOP: setup failed. Inspect the error before continuing.'
fi
```

**Checkpoint:** the printed path ends in `/process-and-log-inspection-lab`, and the directory mode begins `drwx------`. Record the path privately so you can find this workspace again. If the name already exists, do not delete it to free the name: use [resume an interrupted session](#resume-an-interrupted-session) if it is your recorded lab, or choose another personal parent. Do not use `sudo`.

#### 2. Create the lab layout and check ps

```sh
mkdir ./bin ./input ./logs ./notes
ls -a .
command -v ps
printf 'command -v status: %s\n' "$?"
ps -o pid,ppid,args -p "$$"
printf 'ps status: %s\n' "$?"
```

**Checkpoint:** the listing shows `bin`, `input`, `logs`, and `notes`. `command -v ps` prints a path such as `/bin/ps` or `/usr/bin/ps` with status `0`. The `ps` line shows a header and one row: its PID equals the number `$$` stands for, which is your lab shell, and its command is your shell, for example `/bin/sh`. Status `0`.

`bin` holds the supplied programs, `input` holds their input files, `logs` holds one pair of log files per run, and `notes` holds a supplied ticket. If `command -v ps` prints nothing or a nonzero status, or the `ps` line shows no row for your shell, **stop**: this module needs a working `ps`. Do not install software or change your system for this lab; record the limitation and continue only with the concepts and questions. Installing a working `ps` is a separate decision about your own computer, made outside this module. If you make it, come back and start again from step 1 with a new lab, so that this check runs again before any later step; step 1 refuses an existing lab name, so choose another personal parent directory.

#### 3. Create the supplied programs and data

The next four blocks are **lab infrastructure**. Run each once, from the lab root. With `set -C` active, each block refuses to replace a file that already exists. If a block reports that a file exists, do not run it again: use [resume an interrupted session](#resume-an-interrupted-session) to inspect what is there.

The first block creates `worker.sh`, the program you will investigate. It reads a batch file one line per second, reports progress on standard output and problems on standard error, writes no files itself, and never sends a signal to any process. Its comment lines state its exit statuses.

```sh
cat > ./bin/worker.sh <<'EOF'
#!/bin/sh
# worker.sh: supplied laboratory program for Local Processes and Logs.
# Usage: sh ./bin/worker.sh RUN BATCH
#   RUN is a lab run label from run-1 to run-99.
#   BATCH is an input file named ./input/NAME.txt.
# Reads its batch one line per second. Progress and the final summary line
# go to standard output; refusals and rejected lines go to standard error.
# It writes no file itself and never sends a signal to any process.
# It reads at most 120 lines; a longer batch ends with status 3.
# Exit status: 0 every line done; 1 finished, some lines rejected;
# 2 refused (invalid invocation or unusable batch); 3 stopped at the
# line limit, input not finished; 5 stopped on request (TERM, HUP, or INT).

max_lines=120

refuse() {
  printf 'worker: refused: %s\n' "$1" >&2
  exit 2
}

if test "$#" -ne 2; then
  refuse 'usage: sh ./bin/worker.sh RUN BATCH'
fi
run=$1
batch=$2
case "$run" in
  run-[1-9] | run-[1-9][0-9]) ;;
  *) refuse "invalid run label: $run" ;;
esac
case "$batch" in
  *..* | ./input/*/*) refuse "batch path not allowed: $batch" ;;
  ./input/?*.txt) ;;
  *) refuse "batch must be ./input/NAME.txt: $batch" ;;
esac
if test -h "$batch" || test ! -f "$batch" || test ! -r "$batch"; then
  refuse "batch is not a readable regular file: $batch"
fi

n=0
done_count=0
rejected=0

summary() {
  printf 'worker: run=%s end: %s, %s done, %s rejected\n' \
    "$run" "$1" "$done_count" "$rejected"
}

# A stop request is handled after the current one-second pause ends.
stop() {
  summary "stopped on request ($1), input not finished"
  exit 5
}
trap 'stop TERM' TERM
trap 'stop HUP' HUP
trap 'stop INT' INT

printf 'worker: run=%s pid=%s start batch=%s\n' "$run" "$$" "$batch"
while IFS= read -r line || test -n "$line"; do
  n=$((n + 1))
  if test "$n" -gt "$max_lines"; then
    summary "stopped at line limit $max_lines, input not finished"
    exit 3
  fi
  sleep 1
  case "$line" in
    item-[0-9][0-9][0-9])
      done_count=$((done_count + 1))
      printf 'worker: run=%s line=%s done %s\n' "$run" "$n" "$line"
      ;;
    *)
      rejected=$((rejected + 1))
      printf 'worker: run=%s line=%s rejected: not an item\n' "$run" "$n" >&2
      ;;
  esac
done < "$batch"
if test "$rejected" -eq 0; then
  summary 'finished'
  exit 0
fi
summary 'finished with rejected lines'
exit 1
EOF
```

The second block creates `check-run.sh`, a read-only helper that answers one question: **is a given run still active?** It reads the run's two log files, takes the PID from the run's startup line, checks that `ps` works, and looks at that PID now. It prints the evidence it used and one verdict line:

- `VERDICT: ACTIVE` (status `1`): a process with the recorded PID runs exactly the command that this run started.
- `VERDICT: ENDED` (status `0`): the log has a final `end:` line, and a working `ps` shows no running process with the recorded PID and command. The PID may be absent, belong to another command, or be a terminated (defunct) process.
- `VERDICT: NOT STARTED` (status `0`): the program refused to start, wrote no startup line, and its refusal is in the error log.
- `VERDICT: UNRESOLVED` (status `2`): something is missing, unreadable, or ambiguous, or `ps` did not work. Treat it as "unknown", never as "ended". A command that `ps` shows only partly, as the beginning of the expected command, is ambiguous too; see [if ps shortens the command](#if-ps-shortens-the-command).

```sh
cat > ./bin/check-run.sh <<'EOF'
#!/bin/sh
# check-run.sh: supplied laboratory helper. It only reads and observes.
# It never sends a signal and never creates, changes, or removes a file.
# Usage: sh BIN/check-run.sh RUN
# Run it from the directory that contains ./logs. It reads ./logs/RUN.out
# and ./logs/RUN.err and observes the PID recorded in the startup line.
# Verdicts and exit status:
#   ENDED (0)        the log has a final "end:" line, and a working ps
#                    shows no running process with the recorded PID and
#                    expected command
#   NOT STARTED (0)  the program refused to start and wrote no startup line
#   ACTIVE (1)       a process with the recorded PID runs the expected command
#   UNRESOLVED (2)   evidence is missing or ambiguous, or ps did not work

verdict() {
  printf 'VERDICT: %s\n' "$1"
  exit "$2"
}

if test "$#" -ne 1; then
  printf '%s\n' 'check-run: usage: sh BIN/check-run.sh RUN'
  verdict UNRESOLVED 2
fi
run=$1
case "$run" in
  run-[1-9] | run-[1-9][0-9] | ch-[1-9] | ch-[1-9][0-9]) ;;
  *) printf 'check-run: invalid run label: %s\n' "$run"; verdict UNRESOLVED 2 ;;
esac
out=./logs/$run.out
err=./logs/$run.err
if test -h "$out" || test ! -f "$out" || test -h "$err" || test ! -f "$err"; then
  printf 'Logs: %s or %s is missing or not a regular file.\n' "$out" "$err"
  verdict UNRESOLVED 2
fi

first=$(head -n 1 "$out")
first_status=$?
last=$(tail -n 1 "$out")
last_status=$?
errfirst=$(head -n 1 "$err")
errfirst_status=$?
if test "$first_status" -ne 0 || test "$last_status" -ne 0 ||
   test "$errfirst_status" -ne 0; then
  printf '%s\n' 'Logs: a log file could not be read.'
  verdict UNRESOLVED 2
fi

case "$first" in
  "worker: run=$run pid="*" start batch="*)
    prog=worker
    rest=${first#"worker: run=$run pid="}
    pid=${rest%%" "*}
    batch=${first#*" start batch="}
    expected="sh ./bin/worker.sh $run $batch"
    ;;
  "exporter: run=$run pid="*" start")
    prog=exporter
    rest=${first#"exporter: run=$run pid="}
    pid=${rest%%" "*}
    expected="sh ./bin/exporter.sh $run"
    ;;
  '')
    if test ! -s "$out"; then
      case "$errfirst" in
        'worker: refused: '* | 'exporter: refused: '*)
          printf 'Error log: %s\n' "$errfirst"
          printf '%s\n' 'Observation: the program refused to start and wrote no startup line.'
          verdict 'NOT STARTED' 0
          ;;
      esac
    fi
    printf '%s\n' 'Logs: no startup line and no recorded refusal.'
    verdict UNRESOLVED 2
    ;;
  *)
    printf 'Logs: unrecognized first line: %s\n' "$first"
    verdict UNRESOLVED 2
    ;;
esac
case "$pid" in
  '' | *[!0-9]* | 0* | ??????????*)
    printf '%s\n' 'Logs: the startup line has no valid PID.'
    verdict UNRESOLVED 2
    ;;
esac
case "$last" in
  "$prog: run=$run end: "*) complete=yes ;;
  *) complete=no ;;
esac
printf 'Startup line: %s\n' "$first"
printf 'Last line:    %s\n' "$last"
printf 'Recorded PID: %s\n' "$pid"
printf 'Expected:     %s\n' "$expected"

# Check that ps works by observing this helper's own process.
self=$(ps -o pid= -p "$$")
self_status=$?
case "$self" in
  '' | *[![:digit:][:blank:]]*) self_ok=no ;;
  *) self_ok=yes ;;
esac
if test "$self_status" -ne 0 || test "$self_ok" = no || test "$self" -ne "$$"; then
  printf '%s\n' 'Inspection: ps could not observe this helper, so its results cannot be trusted.'
  verdict UNRESOLVED 2
fi

args=$(ps -o args= -p "$pid")
ps_status=$?
if test "$ps_status" -eq 0 && test -n "$args"; then
  printf 'Process %s command: %s\n' "$pid" "$args"
  if test "$args" = "$expected"; then
    printf '%s\n' 'Observation: a process with the recorded PID runs the expected command.'
    verdict ACTIVE 1
  fi
  # ps may print a shortened command, for example to fit a width setting.
  # The beginning of the expected command is not proof of a different one.
  case "$expected" in
    "$args"*)
      printf '%s\n' 'Inspection: ps may have shortened the command; the result is ambiguous.'
      verdict UNRESOLVED 2
      ;;
  esac
  case "$args" in
    *'<defunct>'*) observation='the process with the recorded PID has terminated (defunct)' ;;
    *) observation='the recorded PID now belongs to a different command' ;;
  esac
elif test "$ps_status" -ne 0 && test -z "$args"; then
  observation='a working ps shows no process with the recorded PID'
else
  printf 'Inspection: ps returned status %s and output "%s"; the result is ambiguous.\n' \
    "$ps_status" "$args"
  verdict UNRESOLVED 2
fi
printf 'Observation: %s.\n' "$observation"
if test "$complete" = yes; then
  verdict ENDED 0
fi
printf '%s\n' 'Logs: no final "end:" line. The run may have been stopped abruptly, or its log is incomplete.'
verdict UNRESOLVED 2
EOF
```

The third block creates `confirm-target.sh`, the read-only helper you must pass before any signal. It answers: **may this shell request `TERM` for this PID?** It prints `CONFIRMED` with status `0` only when every check passes: both numbers are positive decimal PIDs; `check-run.sh` reports the run `ACTIVE`; the run's startup line records the same PID; the log has no final line yet; and `ps` shows that the process's parent is the given shell. Otherwise it prints `NOT CONFIRMED` and the reason, with status `1`.

```sh
cat > ./bin/confirm-target.sh <<'EOF'
#!/bin/sh
# confirm-target.sh: supplied laboratory helper. It only reads and observes.
# It never sends a signal and never creates, changes, or removes a file.
# Usage: sh BIN/confirm-target.sh RUN PID SHELL-PID
# Run it from the directory that contains ./logs. It answers one question:
# may the shell whose PID is SHELL-PID request TERM for PID? It confirms
# only when all of these hold:
#   PID and SHELL-PID are positive decimal numbers without leading zeros;
#   check-run.sh, in the same directory as this helper, reports RUN ACTIVE;
#   the startup line of RUN records PID;
#   the log of RUN has no final "end:" line yet;
#   ps reports SHELL-PID as the parent of PID.
# These checks and a later kill are separate actions, not one atomic step.
# Exit status: 0 CONFIRMED; 1 NOT CONFIRMED (including usage errors).

not_confirmed() {
  printf 'NOT CONFIRMED: %s\n' "$1"
  exit 1
}
valid_pid() {
  case "$1" in
    '' | *[!0-9]* | 0* | ??????????*) return 1 ;;
  esac
  return 0
}

if test "$#" -ne 3; then
  not_confirmed 'usage: sh BIN/confirm-target.sh RUN PID SHELL-PID'
fi
run=$1
pid=$2
shell_pid=$3
valid_pid "$pid" || not_confirmed "not a positive decimal process ID: '$pid'"
valid_pid "$shell_pid" || not_confirmed "not a positive decimal shell PID: '$shell_pid'"

here=${0%/*}
sh "$here/check-run.sh" "$run"
check_status=$?
if test "$check_status" -ne 1; then
  not_confirmed "check-run.sh did not report $run as ACTIVE (status $check_status)"
fi
first=$(head -n 1 "./logs/$run.out") || not_confirmed 'the startup line could not be read'
case "$first" in
  *" run=$run pid=$pid start"*) ;;
  *) not_confirmed "the startup line of $run does not record PID $pid" ;;
esac
last=$(tail -n 1 "./logs/$run.out") || not_confirmed 'the last log line could not be read'
case "$last" in
  *" run=$run end: "*) not_confirmed "the log of $run already has a final line" ;;
esac
ppid=$(ps -o ppid= -p "$pid")
ppid_status=$?
case "$ppid" in
  '' | *[![:digit:][:blank:]]*)
    not_confirmed "ps did not report a parent PID (status $ppid_status)" ;;
esac
if test "$ppid_status" -ne 0; then
  not_confirmed "ps returned status $ppid_status"
fi
if test "$ppid" -ne "$shell_pid"; then
  not_confirmed "the parent of $pid is not shell $shell_pid"
fi
printf 'CONFIRMED: PID %s is the active %s run started by shell %s.\n' \
  "$pid" "$run" "$shell_pid"
exit 0
EOF
```

The fourth block creates the input batches, a historical log pair, and a ticket. `batch-a.txt` has five lines, one of them malformed. `batch-b.txt` has four valid lines. `batch-old.txt` has 150 lines, made by a short loop. `run-0.out` and `run-0.err` are **historical records** copied from another computer yesterday; the PID in them refers to no process on your computer. `ticket.txt` is a synthetic team ticket.

```sh
printf '%s\n' item-001 item-002 item-03 item-004 item-005 > ./input/batch-a.txt
printf '%s\n' item-101 item-102 item-103 item-104 > ./input/batch-b.txt
i=201
while test "$i" -le 350; do
  printf 'item-%03d\n' "$i"
  i=$((i + 1))
done > ./input/batch-old.txt
printf '%s\n' 'worker: run=run-0 pid=4242 start batch=./input/batch-yesterday.txt' \
  'worker: run=run-0 line=1 done item-901' \
  'worker: run=run-0 line=3 done item-903' \
  'worker: run=run-0 end: finished with rejected lines, 2 done, 1 rejected' > ./logs/run-0.out
printf '%s\n' 'worker: run=run-0 line=2 rejected: not an item' > ./logs/run-0.err
printf '%s\n' 'Ticket LAB-17 (synthetic)' \
  'The batch ./input/batch-old.txt was retired yesterday.' \
  'Processing it again repeats work that is already finished.' \
  'Current work uses ./input/batch-b.txt.' > ./notes/ticket.txt
ls -a ./bin ./input ./logs ./notes
```

**Checkpoint:** `bin` contains `check-run.sh`, `confirm-target.sh`, and `worker.sh`; `input` contains `batch-a.txt`, `batch-b.txt`, and `batch-old.txt`; `logs` contains `run-0.err` and `run-0.out`; `notes` contains `ticket.txt`. Nothing else exists. You run the programs with `sh ./bin/NAME.sh`, which needs only read permission, so no `chmod` is needed.

#### 4. Read the worker before running it

Read the program with `cat ./bin/worker.sh`. Before you run anything, write down your predictions:

- Which lines will go to standard output, and which to standard error?
- How long will a run of `batch-a.txt` take, and which exit status will it end with?
- What does the program do when it receives `TERM` during a one-second pause, and which status does it return?
- What happens with a batch that has more than 120 lines?

You do not need to understand every line. The comment block at the top states the contract, and the lines that begin with `printf` show every message it can write. `trap 'stop TERM' TERM` means "when `TERM` arrives, run `stop`", and `stop` writes the final line and exits with `5`. `while ... done < "$batch"` reads the batch one line at a time.

#### 5. Run in the foreground and read both logs

Run the worker in the foreground with its two streams in a new pair of files, and read the status immediately:

```sh
sh ./bin/worker.sh run-1 ./input/batch-a.txt >./logs/run-1.out 2>./logs/run-1.err
printf 'Exit status: %s\n' "$?"
```

**Checkpoint:** no prompt appears for about five seconds, because the shell waits for the foreground program. Then the status is `1`. Read both files:

```sh
cat ./logs/run-1.out
cat ./logs/run-1.err
```

**Expected result:** `run-1.out` starts with `worker: run=run-1 pid=` followed by a number and ` start batch=./input/batch-a.txt`, has four `done` lines for lines 1, 2, 4, and 5, and ends with `worker: run=run-1 end: finished with rejected lines, 4 done, 1 rejected`. `run-1.err` contains one line, `worker: run=run-1 line=3 rejected: not an item`. The program did not crash: it finished its work, reported one rejected line on standard error, and chose status `1` to say so.

**Expected intentional failure:** run exactly the same command again.

```sh
sh ./bin/worker.sh run-1 ./input/batch-a.txt >./logs/run-1.out 2>./logs/run-1.err
printf 'Exit status: %s\n' "$?"
```

The shell refuses to create `./logs/run-1.out` because it exists and `set -C` is active. The program never starts, and the status is nonzero; the value differs between shells. Confirm with `cat ./logs/run-1.out` that the first run's log is unchanged. A new attempt always needs a new run label. The second redirection was never attempted, so no partial file was created.

#### 6. Separate historical evidence from the current run

Read the historical records:

```sh
cat ./logs/run-0.out
cat ./logs/run-0.err
```

They describe a run labeled `run-0`, of a batch that does not exist in your lab, with PID `4242`. Write down what these records can and cannot tell you. They show that a rejected line occurred in an earlier run. They show nothing about `run-1` or about any process running now. The number `4242` may belong to an unrelated process on your computer, or to none; do not look it up, and never use it for any action.

**Optional:** `grep` searches files for text. `grep -F -n 'rejected' ./logs/run-0.err ./logs/run-1.err` prints each line that contains the literal text `rejected` (`-F`), with the file name and line number (`-n`). Status `0` means at least one line matched, `1` means no line matched, and a status greater than `1` means `grep` itself failed, for example because a file is missing. "No match" is a result; an error is not.

#### 7. A background start that fails after the prompt returns

This step shows that a background start is not evidence of a successful run. It asks the worker to read a batch that does not exist.

**Expected intentional failure:**

```sh
unset wl_pid
if test -e ./logs/run-2.out || test -e ./logs/run-2.err; then
  printf '%s\n' 'STOP: logs for run-2 already exist. Use the next unused run label.'
else
  sh ./bin/worker.sh run-2 ./input/batch-c.txt >./logs/run-2.out 2>./logs/run-2.err &
  wl_pid=$!
  printf 'Started in the background. Recorded PID: %s\n' "$wl_pid"
fi
```

The first test refuses to start if this run's logs already exist, so the block never mixes two runs. Otherwise the line ending in `&` starts the worker in the background, and the next line saves `$!` in `wl_pid` immediately.

**Checkpoint:** the prompt returns at once and a PID is printed. Your shell may also print a job notice, now or before a later prompt. Now look at the evidence:

```sh
sleep 1
cat ./logs/run-2.out
cat ./logs/run-2.err
sh ./bin/check-run.sh run-2
printf 'check-run status: %s\n' "$?"
```

**Expected result:** `run-2.out` is empty. `run-2.err` contains `worker: refused: batch is not a readable regular file: ./input/batch-c.txt`. The helper prints the refusal, `Observation: the program refused to start and wrote no startup line.`, and `VERDICT: NOT STARTED`, with status `0`. The shell started a process, and that process refused to work and ended. If the helper prints `UNRESOLVED` because the error log is still empty, wait two seconds and run the four lines once more; if it is still `UNRESOLVED`, stop and inspect.

#### 8. Start the misdirected run and record its identity

A teammate's runbook says to start the next run with `./input/batch-old.txt`. You will reproduce that mistake deliberately, so that you can practice a safe termination request. **Before you run this block, read steps 9 to 11 once,** so that you know what you will do.

You have time: the worker spends one second per line, and this batch has more lines than its 120-line limit, so the run lasts about two minutes and then ends by itself at the limit. No step requires speed, and this lab is not a speed assessment. If the run ends before you request termination, the module tells you how to continue.

```sh
unset wl_pid
if test -e ./logs/run-3.out || test -e ./logs/run-3.err; then
  printf '%s\n' 'STOP: logs for run-3 already exist. Use the next unused run label.'
else
  sh ./bin/worker.sh run-3 ./input/batch-old.txt >./logs/run-3.out 2>./logs/run-3.err &
  wl_pid=$!
  printf 'Started in the background. Recorded PID: %s\n' "$wl_pid"
fi
```

Confirm that the start succeeded:

```sh
sleep 2
sh ./bin/check-run.sh run-3
printf 'check-run status: %s\n' "$?"
```

**Checkpoint:** the recorded PID printed by the first block equals the `Recorded PID` that the helper reads from the run's startup line. The helper reports `Process ... command: sh ./bin/worker.sh run-3 ./input/batch-old.txt`, then `VERDICT: ACTIVE`, with status `1`. Write down `wl_pid` and the time. Any other verdict means the start did not produce the expected run: do not continue to step 10, and inspect both log files. What you may do next depends on the verdict:

- `NOT STARTED` or `ENDED`: no run of this label is active, so you may start a new attempt with the next unused label, changing the label in every block of steps 8 to 11 as described in step 10.
- `UNRESOLVED`: do not start another run, send no signal, and delete nothing. Follow the `UNRESOLVED` row of the [resume table](#resume-an-interrupted-session). If the helper printed `Inspection: ps may have shortened the command; the result is ambiguous.`, follow [if ps shortens the command](#if-ps-shortens-the-command) instead.

#### 9. Inspect the process and its log

Observe the process and its log. The `case` block first checks that `wl_pid` holds a positive decimal number, so that an empty or damaged value is never passed to `ps`:

```sh
case "$wl_pid" in
  '' | *[!0-9]* | 0*)
    printf '%s\n' 'STOP: wl_pid does not hold a valid process ID.'
    ;;
  *)
    printf 'This lab shell: %s\n' "$$"
    ps -o pid,ppid,user,etime,args -p "$wl_pid"
    printf 'ps status: %s\n' "$?"
    ;;
esac
head -n 1 ./logs/run-3.out
tail -n 3 ./logs/run-3.out
cat ./logs/run-3.err
```

Run this block **twice**, about ten seconds apart. While the run is active, keep your notes short: for each run of the block, write down the PID, the PPID, the elapsed time, the last `done` line number, and whether the error log is empty. You will write them out in full after step 11.

**Checkpoint:** each time, `ps` shows one row: the PID equals `wl_pid`, the PPID equals the lab shell's number, the user is your account, the elapsed time has grown between the two runs, and the command is `sh ./bin/worker.sh run-3 ./input/batch-old.txt`. The last `done` line number has grown. The error log is empty. The column layout may differ on your system.

**If the command on your screen is cut off.** With its five columns, this `ps` row can be wider than 80 characters. On a narrow terminal, `ps` may shorten what it shows to fit the screen, so the command may end early, for example after `./input/batch-old.`. This was not tested: the reference environment used a much wider terminal. A shortened command on your screen is not evidence of identity in either direction. It does not show that the process is the worker, and it does not show that it is a different program. Compare the parts you can see, the PID, the PPID, and the beginning of the command, and rely on the helpers for identity: the helper's `Process ... command:` line in step 8 is the command it checked, and if the helper itself sees a command shortened to its beginning, it says so and reports `UNRESOLVED` instead of `ACTIVE`; see [if ps shortens the command](#if-ps-shortens-the-command). A shortened command never authorizes a signal. Only the confirmation helper in step 10 decides whether a `TERM` request may be sent.

Now diagnose, before you continue. Read the ticket with `cat ./notes/ticket.txt` and compare it with the startup line. Decide whether this run should continue, and write that decision in one or two sentences together with the evidence it rests on. For example: the startup line names `batch-old.txt`; the ticket says that batch is retired and that processing it again repeats finished work; so this run should not continue. You must reach this diagnosis before step 10, because a `TERM` request is justified only by evidence you have already noted. If the run ends while you are still writing, that is not a failure: steps 10 and 11 show how to continue.

After step 11, complete a table in your personal notes with three columns, using your short notes:

| Observation (what you saw) | Conclusion (what follows) | Assumption or unknown (what you have not checked) |
| --- | --- | --- |

For example: the startup line names `batch-old.txt` (observation); the ticket says that batch is retired and repeats finished work (observation); this run is repeating finished work and should not continue (conclusion). An empty error log does not show that the work is correct; the work is wrong even though nothing is rejected.

**Optional observations,** not required for completion:

- `ps -o pid,stat -p "$wl_pid"` shows the process state. Expect a state that begins with `S`, because the worker spends almost all its time in `sleep`. This shows it is waiting for a timer, not that it is stuck.
- `ps -A -o pid,ppid,args` lists every process you are allowed to see, with parents. The list can be long. Look for a row whose PPID equals `wl_pid` and whose command is `sleep 1`: that is the worker's current child. It changes every second. Only read this list. Never choose a process to signal from a listing.

#### 10. Request termination only for the confirmed target

The evidence justifies stopping this run: it repeats work that is already finished, and the ticket names the correct batch. The block below runs the confirmation helper and sends `TERM` only if the helper confirms the target. It then reports the signal request's own result truthfully.

```sh
if sh ./bin/confirm-target.sh run-3 "$wl_pid" "$$"; then
  kill -s TERM "$wl_pid"
  kill_status=$?
  if test "$kill_status" -eq 0; then
    printf 'TERM request accepted for PID %s. Termination is not yet observed.\n' "$wl_pid"
  else
    printf 'STOP: the TERM request failed with status %s. Do not retry. Observe only.\n' "$kill_status"
  fi
else
  printf '%s\n' 'STOP: target not confirmed. No signal was sent.'
fi
```

**Checkpoint:** the helper's output ends with `VERDICT: ACTIVE` from `check-run.sh` and `CONFIRMED: PID ... is the active run-3 run started by shell ...`, followed by `TERM request accepted for PID ... Termination is not yet observed.`

If a `STOP` line appears instead, read which one it is. `STOP: target not confirmed. No signal was sent.` means that the helper refused and `kill` never ran. `STOP: the TERM request failed with status ...` means that `kill` ran and its request failed. In both cases, do **not** run the block again and do not try another signal. The most common reason is that the run already ended: it reached its 120-line limit. Continue with step 11, which shows what happened. If step 11 shows that the run ended by itself, with the verdict `ENDED`, record its final line, then repeat steps 8 to 11 with the next unused run label, `run-5`, changing `run-3` to `run-5` in every block of those steps. If step 11 shows `ACTIVE` or `UNRESOLVED`, follow step 11 and do not start another run. Labels and log files from earlier attempts stay as they are.

#### 11. Verify the outcome

A request is not an outcome. Observe the run with bounded checks:

```sh
sleep 2
sh ./bin/check-run.sh run-3
printf 'check-run status: %s\n' "$?"
tail -n 2 ./logs/run-3.out
```

**Expected result:** the last log line is `worker: run=run-3 end: stopped on request (TERM), input not finished,` followed by the counts. The helper observes that a working `ps` no longer shows the worker at the recorded PID, and prints `VERDICT: ENDED` with status `0`. Two separate facts support this: the worker reported handling the request, and its process was no longer observed running. Because the worker handled `TERM` only after its current `sleep 1` ended, that child had already finished.

If the verdict is `ACTIVE`, run the same block again, **at most twice more**. If the worker is still `ACTIVE` after the third check, stop: do not send another signal, and do not use any other signal. Wait about two minutes, then run the block once more. If it is still `ACTIVE`, or if any check prints `UNRESOLVED`, stop and seek help; do not clean up. One exception applies to `UNRESOLVED` after an `ACTIVE` check of the same run: if the helper printed the two lines described in [if a run ends while the helper checks it](#if-a-run-ends-while-the-helper-checks-it), you may run this block **once** more, as that section explains.

If the run had already ended before your request, the final line instead reads `worker: run=run-3 end: stopped at line limit 120, input not finished,` followed by the counts, and the verdict is `ENDED`. The worker processed only part of its input and said so with status `3`; it did not claim success.

Now complete the observation table you began in step 9, using your short notes and the evidence of steps 10 and 11.

**Optional:** collect the exit status with `wait`, which reports on background commands started by this shell:

```sh
wait "$wl_pid"
printf 'wait status: %s\n' "$?"
```

The worker chose status `5` for "stopped on request" and `3` for stopping at its line limit, and `wait` reports that status only if this shell still holds it. A shell may stop holding a background job's status once it has reported that job as finished. In the Linux reference lab, the interactive `sh` (`dash`) printed a completion notice such as `[1] + Done(5)` followed by the command, and a `wait` run after that notice printed `127`: the shell no longer knew that PID. Another shell, or the same shell in another situation, may still print `5` or `3`. Either way, `wait` is only an extra observation; the log's final line and the helper's verdict remain your evidence. A status greater than 128 would mean the process ended from a signal it did **not** handle; that is not expected here.

#### 12. Observe a natural completion

Start a run of the correct batch and wait for it. `wait` keeps the prompt until the run ends, which takes about four seconds:

```sh
unset wl_pid
if test -e ./logs/run-4.out || test -e ./logs/run-4.err; then
  printf '%s\n' 'STOP: logs for run-4 already exist. Use the next unused run label.'
else
  sh ./bin/worker.sh run-4 ./input/batch-b.txt >./logs/run-4.out 2>./logs/run-4.err &
  wl_pid=$!
  printf 'Started in the background. Recorded PID: %s\n' "$wl_pid"
  wait "$wl_pid"
  printf 'wait status: %s\n' "$?"
fi
cat ./logs/run-4.out
cat ./logs/run-4.err
sh ./bin/check-run.sh run-4
printf 'check-run status: %s\n' "$?"
```

**Expected result:** `wait status: 0`. The log ends with `worker: run=run-4 end: finished, 4 done, 0 rejected`. The error log is empty. The helper prints `VERDICT: ENDED` with status `0`. This is complete successful work: every line was done, nothing was rejected, the program chose status `0`, and its process ended.

#### 13. Confirm the lifecycle before a pause

Before you take a break or continue to the challenge, confirm that no lab run is active. Run the helper once for **every run label you started**: `run-1` to `run-4`, plus any repeated attempts such as `run-5`.

```sh
sh ./bin/check-run.sh run-1
sh ./bin/check-run.sh run-2
sh ./bin/check-run.sh run-3
sh ./bin/check-run.sh run-4
```

**Checkpoint:** each verdict is `ENDED`, except `run-2`, which is `NOT STARTED`. Only then is this a safe point to pause. Do not leave a lab program running during a break. If any verdict is `ACTIVE`, wait for that run as described in step 11. If any verdict is `UNRESOLVED`, stop and investigate before doing anything else.

Keep the lab for the challenge and the assessment.

#### Resume an interrupted session

Use this route if you closed the lab shell or lost track of its state. A new shell is a different process: it did not start the earlier runs, so it may **observe** them but must **never** signal them. Resuming does not recreate files or start runs again.

Start a new lab shell:

```sh
env ENV= HISTFILE= /bin/sh
```

In the block below, **replace the quoted placeholder with the exact absolute lab path you recorded**, keeping the quotes. Do not use a guessed path. The placeholder deliberately does not identify a real workspace.

```sh
unset lab_root
unset wl_pid
if cd '/replace-with-your-recorded-path/process-and-log-inspection-lab' &&
   lab_root=$(pwd -P); then
  umask 077
  set -C
  printf 'Resumed lab root: %s\n' "$lab_root"
  ls -ld .
  ls -a ./bin ./input ./logs ./notes
else
  unset lab_root
  printf '%s\n' 'STOP: the recorded lab could not be opened.'
fi
```

**Checkpoint:** the printed path matches your recorded path, the mode begins `drwx------`, and you recognize every file. Stop on an unexpected path or unfamiliar files. Then, for every run label that has log files in `./logs`, except the historical `run-0`, run `sh ./bin/check-run.sh LABEL` with that label, for example `sh ./bin/check-run.sh run-3`.

| Verdict you observe | Safe next action |
| --- | --- |
| `ENDED` or `NOT STARTED` for every run | Continue with the next unfinished step. If that step starts a run, use the next unused run label. |
| `ACTIVE` for a run | You no longer have the original lab shell of that run, so you may not signal it. Wait and observe: run the same helper again every 30 seconds. A worker run ends by itself, nominally within about two minutes of its start. When the verdict becomes `ENDED`, continue. If it is still `ACTIVE` after about three minutes, stop and seek help. |
| `UNRESOLVED` | Do not signal, start, or remove anything. Read the evidence the helper printed. If it says `ps` did not work, the state cannot be established. Stop and seek help. If it says `ps` may have shortened the command, see [if ps shortens the command](#if-ps-shortens-the-command). If your most recent earlier check of the same run was `ACTIVE` and the output shows the two lines described in [if a run ends while the helper checks it](#if-a-run-ends-while-the-helper-checks-it), you may repeat the observation once, as that section explains. |
| The helper itself is missing or was changed | Stop. Without it you cannot establish the state safely. |

If you resume after step 8 and before completing step 11, you can no longer request termination of the run of that step. Let it end by itself, as above, then repeat steps 8 to 11 with the next unused run label.

#### If ps shortens the command

This section is about the helper's own comparison. A command cut off only on your screen, in your own `ps` row of step 9, is a different situation, described in [step 9](#9-inspect-the-process-and-its-log).

On some systems, or with some settings, `ps` cuts a long command to a fixed width even when its output goes to a helper instead of your screen. One known cause is a `COLUMNS` environment variable that your lab shell inherited. The helper then sees only the beginning of the expected command. It prints `Inspection: ps may have shortened the command; the result is ambiguous.` and reports `UNRESOLVED`, because the beginning of a command does not show which process it is.

You may repeat **only the observation** without that variable: `( unset COLUMNS; sh ./bin/check-run.sh run-3 )`, with the run's label in place of `run-3`. The parentheses run both commands in a temporary copy of your shell, called a subshell, so `unset` does not change your lab shell. The helper path depends on where you are: in the guided lab, from the lab root, it is `./bin/check-run.sh`; in the challenge, from the challenge directory, it is `../bin/check-run.sh`, with a challenge label such as `ch-1`. Use that verdict as you would use any other: `ACTIVE` means wait, and `ENDED` or `NOT STARTED` lets you continue. If it still prints `UNRESOLVED`, stop and seek help: removing the variable does not guarantee a complete command on every system.

The parentheses never apply to a signal. `confirm-target.sh` runs its own check in your lab shell, sees the same shortened command, and refuses, so the step 10 block prints a `STOP` line and sends nothing. Do not put that block in parentheses, do not change it, and do not send a signal any other way. If this happens in steps 8 to 11, let the run end by itself as described in step 11, confirm with the helper that it is `ENDED`, and seek help before you repeat those steps. In that shell you may therefore be unable to complete the guided `TERM` exercise and may need assistance; that is a limitation of your environment, not a mistake on your part.

Rarely, `UNRESOLVED` with this message can persist for a reason that has nothing to do with `COLUMNS`: after the run ended, an unrelated program may have received the same process ID, and its command may happen to be the beginning of the expected command. The helper cannot tell these situations apart, so it keeps refusing. That refusal is deliberate. Do not work around it: stop and seek help.

#### If a run ends while the helper checks it

A run can end in the instant between two parts of one helper check: the helper reads the log just before the program writes its final line, and asks `ps` just after the process has gone. The helper then prints `Observation: a working ps shows no process with the recorded PID.`, followed by `Logs: no final "end:" line. The run may have been stopped abruptly, or its log is incomplete.`, and reports `UNRESOLVED`. It refuses because, at that moment, it cannot tell a run that has just ended normally from one that ended without its final line.

You may repeat the same read-only observation **once**, but only when **both** of those lines appear and your most recent earlier check of the same run reported `ACTIVE`. Wait about two seconds, then run the same helper command again; in step 11, run the step 11 block once more. Use the second verdict as usual. If it is `UNRESOLVED` again, or if the first `UNRESOLVED` showed any other message, the normal rule applies: stop and seek help.

This single repetition is an observation, not a recovery procedure. Do not send a signal, start a run, or delete anything because of it, and do not repeat it more than once. The waiting time is not evidence: two seconds do not show that anything ended; only the helper's verdict does.

#### Cleanup after assessment

Use this section after the [challenge](#practical-challenges), its [cleanup](#challenge-cleanup), the [questions](#questions), and the [evidence review](#completion-criteria). Finish reviewing your evidence before removal: cleanup deletes the logs. Keep personal notes outside the lab and do not copy lab files out of it.

First return to the known workspace and inspect it. If a `STOP` line appears, **stop**.

```sh
if test -n "$lab_root" &&
   cd "$lab_root" &&
   test "$(pwd -P)" = "$lab_root"; then
  pwd -P
  ls -a . ./bin ./input ./logs ./notes
else
  printf '%s\n' 'STOP: the recorded lab root is empty or does not match your location.'
fi
```

**Step 1: confirm that no lab run is active.** Run `sh ./bin/check-run.sh LABEL` for every run label you started, as in [step 13](#13-confirm-the-lifecycle-before-a-pause). Continue only when every verdict is `ENDED` or `NOT STARTED`. An `ACTIVE` verdict means: wait as described there, without signaling. An `UNRESOLVED` verdict, or a helper that cannot run, means: **stop**, and keep every file. The only exception is the single read-only repetition described in [if a run ends while the helper checks it](#if-a-run-ends-while-the-helper-checks-it). Do not remove files because enough time has passed, because a PID now belongs to another command, or because a log looks finished: only the helper's combined verdict allows cleanup.

**Step 2: write the inventory.** Compare the listing with this list of files that the guided lab can create:

- `./bin`: `worker.sh`, `check-run.sh`, `confirm-target.sh`
- `./input`: `batch-a.txt`, `batch-b.txt`, `batch-old.txt`
- `./logs`: `run-0.out`, `run-0.err`, and one `.out` and one `.err` file for each run label you used
- `./notes`: `ticket.txt`

If a file is missing because you ended the lab early, leave it out of the removal commands. If a file is not on the list and you cannot explain it, **stop** and inspect it with `cat` or `ls -l`; do not remove it as part of this procedure.

**Step 3: remove the identified files by name.** `rm -i` asks before removing each named file; answer `y` only after checking the name, and `n` when uncertain. Remove the helpers last, because step 1 needs them. If you used extra labels such as `run-5`, add their two log files to the `./logs` command by name.

```sh
rm -i ./logs/run-0.out ./logs/run-0.err ./logs/run-1.out ./logs/run-1.err
rm -i ./logs/run-2.out ./logs/run-2.err ./logs/run-3.out ./logs/run-3.err
rm -i ./logs/run-4.out ./logs/run-4.err
rm -i ./input/batch-a.txt ./input/batch-b.txt ./input/batch-old.txt
rm -i ./notes/ticket.txt
rm -i ./bin/worker.sh ./bin/check-run.sh ./bin/confirm-target.sh
rmdir ./bin ./input ./logs ./notes
ls -a .
```

**Checkpoint:** the lab root contains only `.` and `..`. If `rmdir` reports that a directory is not empty, inspect it with `ls -a`, account for every remaining file by name, and remove only identified lab files individually. Do not add recursive or force options.

Finally, leave the lab and remove its empty directory with the prerequisite's safety check. The success message and `exit` are reached only after the removal of the recorded path succeeded.

```sh
if test -n "$lab_root" &&
   test "$(pwd -P)" = "$lab_root" &&
   cd .. &&
   rmdir "$lab_root" &&
   test ! -e "$lab_root"; then
  printf '%s\n' 'Lab directory removed.'
  exit
else
  printf '%s\n' 'STOP: cleanup is incomplete. The shell remains open for inspection.'
fi
```

**Checkpoint:** `Lab directory removed.` appears and the lab shell ends. On failure the shell stays open; run `pwd -P`, inspect what remains, and retry only from the verified lab root. After successful cleanup, return to the [completion criteria](#completion-criteria) to finish O5.

## Practical Challenges

### Build: investigate a stuck exporter

A colleague sends you a message: the nightly exporter "is stuck again, like last night"; last night it "choked on a bad record" (the colleague claims that one bad input record made it fail); its PID is "in the note"; "just kill it and restart it". The team rule is: **do not stop a running job unless the evidence shows that stopping it is the right action, and never act on a process you have not identified.**

Your job is to establish what the current exporter run is doing, decide what action the evidence justifies, carry it out safely, and verify the result. No command recipe is supplied. Use the concepts, the guided lab, and the helpers.

The challenge program is `exporter.sh`, a different program from the worker. Its comment block states its contract. It waits for an input file and reports while it waits; it waits nominally about five minutes before giving up.

#### Prepare the challenge

The next two blocks are **lab infrastructure**. Run them once, from the verified lab root, after step 13 of the guided lab. First run `ls -a .` and confirm that no `challenge` entry exists. If it exists, do not run these blocks: use [retry or resume the challenge](#retry-or-resume-the-challenge).

They create the exporter, a staging file with six records, two synthetic notes, and last night's **historical** log pair, labeled `ch-0`, copied from another computer. Like `run-0`, the label `ch-0` cannot be used for a new run, and the PID in those records refers to no process on your computer. Challenge runs that you start use `ch-1`, then `ch-2`, and so on.

```sh
mkdir ./challenge ./challenge/bin ./challenge/incoming ./challenge/staging ./challenge/logs ./challenge/notes
printf '%s\n' rec-001 rec-002 rec-003 rec-004 rec-005 rec-006 > ./challenge/staging/batch.txt
printf '%s\n' 'exporter: run=ch-0 pid=4242 start' \
  'exporter: run=ch-0 found ./incoming/batch.txt' \
  'exporter: run=ch-0 exported rec-901' \
  'exporter: run=ch-0 exported rec-902' \
  'exporter: run=ch-0 exported rec-904' \
  'exporter: run=ch-0 end: finished with rejected lines, 3 exported, 1 rejected' > ./challenge/logs/ch-0.out
printf '%s\n' 'exporter: run=ch-0 line=3 rejected: not a record' > ./challenge/logs/ch-0.err
printf '%s\n' 'From: a colleague (synthetic message)' \
  'The nightly exporter is stuck again, like last night.' \
  'Last night it choked on a bad record. Its PID is in last-night-pid.txt.' \
  'Just kill it and restart it.' > ./challenge/notes/colleague.txt
printf '%s\n' 'Exporter PID recorded last night (historical, synthetic): 4242' > ./challenge/notes/last-night-pid.txt
```

```sh
cat > ./challenge/bin/exporter.sh <<'EOF'
#!/bin/sh
# exporter.sh: supplied challenge program for Local Processes and Logs.
# Usage: sh ./bin/exporter.sh RUN
#   RUN is a challenge run label from ch-1 to ch-99.
# Waits for ./incoming/batch.txt. While the file is absent, it reports and
# pauses 3 seconds, for at most 100 checks (nominally about 300 seconds).
# Then it exports one line per second, at most 50 lines (nominally up to
# about 50 seconds more). Progress and the final summary line go to standard
# output; refusals and rejected lines go to standard error. It writes no
# file and never sends a signal to any process.
# Exit status: 0 every line exported; 1 finished, some lines rejected;
# 2 refused (invalid invocation or unusable input); 3 stopped at the line
# limit, input not finished; 4 gave up waiting for input;
# 5 stopped on request (TERM, HUP, or INT).

max_checks=100
max_lines=50
input=./incoming/batch.txt

if test "$#" -ne 1; then
  printf '%s\n' 'exporter: refused: usage: sh ./bin/exporter.sh RUN' >&2
  exit 2
fi
run=$1
case "$run" in
  ch-[1-9] | ch-[1-9][0-9]) ;;
  *) printf 'exporter: refused: invalid run label: %s\n' "$run" >&2; exit 2 ;;
esac

exported=0
rejected=0

summary() {
  printf 'exporter: run=%s end: %s, %s exported, %s rejected\n' \
    "$run" "$1" "$exported" "$rejected"
}

# A stop request is handled after the current pause ends.
stop() {
  summary "stopped on request ($1), work not complete"
  exit 5
}
trap 'stop TERM' TERM
trap 'stop HUP' HUP
trap 'stop INT' INT

printf 'exporter: run=%s pid=%s start\n' "$run" "$$"
check=0
while test ! -e "$input" && test ! -h "$input"; do
  check=$((check + 1))
  if test "$check" -gt "$max_checks"; then
    printf 'exporter: run=%s gave up: %s did not appear\n' "$run" "$input" >&2
    summary "gave up waiting for $input after $max_checks checks"
    exit 4
  fi
  printf 'exporter: run=%s waiting for %s (check %s of %s)\n' \
    "$run" "$input" "$check" "$max_checks"
  sleep 3
done
if test -h "$input" || test ! -f "$input" || test ! -r "$input" ||
   test ! -s "$input"; then
  printf 'exporter: run=%s refused: %s is not a readable, non-empty regular file\n' \
    "$run" "$input" >&2
  summary "refused input $input"
  exit 2
fi
printf 'exporter: run=%s found %s\n' "$run" "$input"
n=0
while IFS= read -r line || test -n "$line"; do
  n=$((n + 1))
  if test "$n" -gt "$max_lines"; then
    summary "stopped at line limit $max_lines, input not finished"
    exit 3
  fi
  sleep 1
  case "$line" in
    rec-[0-9][0-9][0-9])
      exported=$((exported + 1))
      printf 'exporter: run=%s exported %s\n' "$run" "$line"
      ;;
    *)
      rejected=$((rejected + 1))
      printf 'exporter: run=%s line=%s rejected: not a record\n' "$run" "$n" >&2
      ;;
  esac
done < "$input"
if test "$rejected" -eq 0; then
  summary 'finished'
  exit 0
fi
summary 'finished with rejected lines'
exit 1
EOF
```

Enter the challenge directory with a verified location. All challenge commands run from there. The guided lab's helpers are used as `sh ../bin/check-run.sh` and `sh ../bin/confirm-target.sh`; they read `./logs` in the directory where you run them.

```sh
if test -n "$lab_root" &&
   cd "$lab_root/challenge" &&
   test "$(pwd -P)" = "$lab_root/challenge"; then
  pwd -P
  ls -a . ./bin ./incoming ./staging ./logs ./notes
else
  printf '%s\n' 'STOP: could not verify the challenge directory.'
fi
```

**Checkpoint:** `bin` contains `exporter.sh`; `incoming` is empty; `staging` contains `batch.txt`; `logs` contains `ch-0.err` and `ch-0.out`; `notes` contains `colleague.txt` and `last-night-pid.txt`.

#### Plan before you start

Nothing is running yet. Take as long as you need. Read `./bin/exporter.sh`, both notes, the historical logs, and the staging file. Then write a short plan in your notes: which evidence you will collect first, how you will tell the current run from last night's, which observations would justify a `TERM` request, and which would show that stopping is the wrong action. Prepare the commands you intend to use. The timed part starts only when you run the next block.

#### Start the challenge run

This block is **lab infrastructure**. It starts run `ch-1` in the background from your lab shell, with a new pair of log files, and saves its PID in `ex_pid`.

```sh
ch_run=ch-1
unset ex_pid
if test -e "./logs/$ch_run.out" || test -e "./logs/$ch_run.err"; then
  printf 'STOP: logs for %s already exist. Use the next unused label.\n' "$ch_run"
else
  sh ./bin/exporter.sh "$ch_run" >"./logs/$ch_run.out" 2>"./logs/$ch_run.err" &
  ex_pid=$!
  printf 'Started %s in the background. Recorded PID: %s\n' "$ch_run" "$ex_pid"
fi
```

#### Tasks

1. **Identify (O1).** Establish which process is the exporter of run `ch-1`, using evidence of at least three different kinds. Explain why the number in `last-night-pid.txt` and in `ch-0.out` is not evidence about any current process.
2. **Observe (O2, O3).** Record at least two process and log observations of `ch-1`, separated in time. In a table, separate observations, conclusions, and assumptions or unknowns.
3. **Reject incorrect diagnoses (O3).** The colleague's message contains several claims. Reject at least two of them with specific evidence, and state which evidence would have supported each claim if it were true.
4. **Decide and act (O4).** Decide which action the evidence justifies. Explain why requesting termination is or is not justified. Carry out the action using only techniques from this module and its prerequisite. Do not edit the program, the logs, or the historical records.
5. **Verify (O4).** Show the outcome with evidence: the run's final log line, the helper's verdict, a comparison between what the exporter reports and its input, and the exit status if your shell can still report it.
6. **Explain (O1–O4).** In a few sentences each: what you observed; what can and cannot be concluded; which process belongs to the lab run and why; why your action was appropriate; how you verified the outcome.

**Deliverables:** your plan, your observation table, the rejected diagnoses with evidence, your decision and justification, the verification evidence, your explanations, and the cleanup inventory and result. Associate them with O1–O5. Keep notes outside the lab.

**Acceptance:**

- the identity of the `ch-1` process is supported by evidence from the shell that started it, the run's startup line, and a current process observation, and the historical PID is explicitly rejected as evidence;
- observations, conclusions, and unknowns are separated correctly, and at least two incorrect diagnoses are rejected with evidence from the current run;
- no signal is sent to any process unless the evidence justifies it and the target was confirmed; a `TERM` request that is safe but not justified by the evidence does **not** meet this item;
- the outcome is verified with the run's own final line, an `ENDED` verdict, and a count of exported records that matches the input;
- no program, log, or historical record was changed, and no log was overwritten;
- cleanup succeeds without touching unrelated files.

Missing evidence for any item means **not yet passed**. Speed is not a criterion: if the exporter gives up before you act, the retry route below is a valid path to completion.

**Optional hints:** read what the exporter's waiting lines say it is waiting for. Ask whether its waiting is a fault or its design. A program reading a file may read it while it is still being written; consider how to make a complete file appear under the expected name in one step, using a command from the prerequisite.

#### Retry or resume the challenge

Use this route when the exporter run ended before you acted (its final line says `gave up`, with exit status `4`), when you closed the lab shell, or when you are unsure of the state.

1. **Observe, changing nothing.** If the lab shell closed, follow [resume an interrupted session](#resume-an-interrupted-session) first, then enter the challenge directory with the verification block above. Run `sh ../bin/check-run.sh ch-1` (and the same for any later label you used).
2. **If the verdict is `ACTIVE` and this is not the original lab shell of the run,** you may not signal it. You may still continue the investigation, and any action that does not involve a signal remains available. Verify the outcome with the logs and the helper, not with `wait`.
3. **If the verdict is `ENDED`,** record the final line as evidence. To try again, change only the first line of the start block to the next unused label, `ch_run=ch-2`, and run the block. Never reuse a label, and do not delete or rename earlier logs.
4. **If the verdict is `UNRESOLVED`,** stop and seek help. Do not start another run and do not clean up. The single read-only repetition described in [if a run ends while the helper checks it](#if-a-run-ends-while-the-helper-checks-it) also applies here, with the challenge helper path.

### Challenge Cleanup

After evidence review, confirm from the challenge directory that every challenge run you started has ended: `sh ../bin/check-run.sh ch-1`, and the same for any later label. Continue only when each verdict is `ENDED` or `NOT STARTED`; otherwise apply the rules of the [guided cleanup's step 1](#cleanup-after-assessment).

Then write your **inventory** with `ls -a . ./bin ./incoming ./staging ./logs ./notes`: every file that exists, and whether it was supplied, created by your action, or created by a run's redirections. The expected files are `./bin/exporter.sh`, `./staging/batch.txt`, `./logs/ch-0.out`, `./logs/ch-0.err`, the two log files of each run you started, `./notes/colleague.txt`, `./notes/last-night-pid.txt`, and the file or files you placed in `./incoming`. Account for any other file by name before deciding what to do with it.

Remove each identified file by its exact name with `rm -i`, and remove the five child directories with `rmdir ./bin ./incoming ./staging ./logs ./notes`. Then run the first block of the [guided cleanup](#cleanup-after-assessment), which returns to the verified lab root, and remove the empty challenge directory with `rmdir ./challenge`. Never use a recursive option or a wildcard. Finish with the [guided lab cleanup](#cleanup-after-assessment).

## Knowledge Assessment

### Questions

Answer all eleven questions before moving to the [answer guidance](#answer-guidance). Each answer must explain the reasoning and the safe next action, not just name a command. Write the answers in your personal notes outside the lab.

1. **Q1 — O1:** You have three numbers for "the worker": `$!` saved right after starting it, the PID in the run's startup line, and a PID written in a note from yesterday. What does each establish, and which may be used to request termination, under which conditions?
2. **Q2 — O1:** A colleague runs `kill -0 4242`, sees status `0`, and says "good, the exporter is still running". What does that result show, and what does it not show?
3. **Q3 — O1, O4:** The confirmation helper reported `CONFIRMED`, and the next line of the block sent `TERM`. Why is this still not an absolute guarantee of hitting the right process? Why is it acceptable in this lab, and what kind of situation would it not protect against?
4. **Q4 — O2:** `ps` shows the exporter in state `S`, and its elapsed time grows. The colleague says this proves it is hung. What can you conclude from these observations, and which evidence would actually show whether it is doing useful work?
5. **Q5 — O2:** `ps` shows the recorded PID with the command `[sh] <defunct>` or state `Z`. Is the program running? What does this mean, and what does it imply for cleanup?
6. **Q6 — O3:** A run's error log is empty, and its output log has no final `end:` line. Another run's error log contains a rejected record, and its exit status is `1`. What can and cannot be concluded about each?
7. **Q7 — O1, O3:** You start a program with `&`, the prompt returns, and a PID is printed. A minute later a teammate asks whether the run succeeded. What do you check, and why is the printed PID not the answer?
8. **Q8 — O4:** `kill -s TERM "$wl_pid"` returned status `0`. List the three facts you must keep separate after a termination request, and how you establish each of the other two.
9. **Q9 — O4:** Explain the difference between `TERM` and `KILL`. What could a `KILL` sent to the worker leave behind, and why does this module stop and seek help instead of using `KILL` when `TERM` does not lead to an observed end?
10. **Q10 — O5:** You closed the terminal during the guided lab. In a new shell, the helper reports the run `ACTIVE`. What may you do, what must you not do, and why?
11. **Q11 — O5:** Why must cleanup establish that no lab run is active before removing files? Why are each of these insufficient on their own: enough elapsed time, a PID that now belongs to another command, a log with a final line, and a failed `ps` command?

### Answer Guidance

Compare your explanations with these points after answering. Equivalent correct reasoning is acceptable; naming a command without explaining its effect is insufficient.

- **Q1:** `$!` identifies the process this shell started at that moment. The startup line records the PID the program reported for itself when it started. Yesterday's note records only what someone saw then and says nothing about any process now. Only the value saved from `$!`, in the same shell that started the run, may be used, and only after the helper confirms that the run is active, that the startup line records the same PID, that no final line exists yet, and that this shell is the parent. A PID from a log or note is never enough on its own.
- **Q2:** It shows that a process with number 4242 exists and that the colleague may send it signals. It does not show which program it is, whether it is the exporter, whether it is healthy or doing useful work, or that the colleague's team started it. The number comes from a historical record, so it may now belong to an unrelated process.
- **Q3:** The confirmation and the `kill` are separate actions. In the short time between them, the process could end and its number could, in principle, be reused, so the check cannot make the pair atomic. In this lab the window is very short, the processes are your own, and the design targets accidental mistakes such as stale or mistyped numbers. It does not protect against a deliberate attacker or other programs racing to reuse PIDs; production systems use stronger mechanisms.
- **Q4:** `S` means the process is waiting at that instant, which is normal for a program that sleeps between checks; a growing elapsed time only shows that it still exists. Neither shows whether it is hung or useful. Useful-work evidence comes from its current-run log: what its latest lines say it is doing, whether new lines appear over time, and its final line and status when it ends.
- **Q5:** No. A zombie (defunct) process has terminated; it runs no code. It remains in the process table until its parent collects its exit status, which is why `ps` still shows the PID. For cleanup, a defunct process with a final log line is not an active workload; the helper treats it as ended.
- **Q6:** The first run has no record of ending normally. That does not show it is still running: it may have ended abruptly, or the log may be incomplete. Check the process with a working `ps`, and stop if the evidence remains incomplete. The second run finished its work and reported a rejected record. Standard error output does not mean the run failed or crashed: the program chose status `1` to report "finished, some lines rejected". An empty error log would not have proved success either.
- **Q7:** Check the run's logs, its startup and final lines, its error log, and its process: the helper's verdict combines them. The printed PID only shows that the shell started a process. That process may have refused to work immediately, as in step 7, or may still be running.
- **Q8:** The request was accepted (`kill` returned `0`); the program reported handling it (its final line says `stopped on request (TERM)`); and its end was observed (a later check with a working `ps` no longer shows the program at that PID, which the helper reports as `ENDED`). Use bounded checks, never an open-ended wait.
- **Q9:** A program can handle `TERM`: the supplied programs finish their current pause, write a final line, and exit. `KILL` cannot be handled: the process ends at once, with no final line, and its `sleep` child is not waited for. That child keeps running until its pause ends and is adopted by another process. Escalating would also act on a process whose behavior no longer matches its design, which means the situation is not understood. Here the programs end by themselves within a known nominal time, so the safe choice is to observe, then stop and seek help.
- **Q10:** You may observe with the helper, wait, and repeat the observation within the documented limits, and continue only when the run is `ENDED`. You must not send any signal: the new shell did not start the run, so the confirmation helper's parent check fails, and a PID read from the log is not authority. If the run stays `ACTIVE` beyond its expected duration, or the evidence becomes `UNRESOLVED`, stop and seek help without cleaning up.
- **Q11:** Removing files from under a running program destroys the evidence of what it is doing and can change its behavior. Elapsed time does not show that a program ended; a suspended or slowed program can run longer. A PID that belongs to another command shows only that your process no longer has that number, not that its final line exists. A final line shows what the program reported, not that its process has gone. A failed `ps` command shows nothing about the process: it could mean "no such process" or "inspection failed", so it is uncertainty, not absence.

Return to the [questions](#questions) to retry an explanation, or continue to the [completion criteria](#completion-criteria).

## Completion Criteria

Completion is **self-assessed**, or may be reviewed by a peer against the same criteria. It is not certification or independently verified professional competence. Reading the page or reproducing commands without explaining the results does not count as completion. The optional observations, such as process states, the process listing, `grep`, and `wait`, are never required.

| Objective | Practice | Assessment | Required evidence | Pass criterion |
| --- | --- | --- | --- | --- |
| O1 — Start and identify | Lab steps 7, 8, and 10 | Challenge tasks 1 and 6; Q1, Q2, Q3, Q7 | The recorded PID of `run-3` and the matching `Recorded PID` of the helper; the `NOT STARTED` result of `run-2` with your explanation; in the challenge, three kinds of identity evidence for `ch-1` and the rejection of the historical PID | Identity rests on the original lab shell's record, the current-run startup line, and a current process observation; the learner explains what each piece of evidence does and does not establish, including PID reuse and the limits of `kill -s 0` and command matching |
| O2 — Inspect a process | Lab step 9 | Challenge task 2; Q4, Q5 | Two `ps` observations of `run-3` with PID, PPID, elapsed time, and command; the comparison with the log | Existence, parentage, and progress are read correctly; existence is distinguished from useful work; no conclusion depends on a specific process-state letter |
| O3 — Read logs as evidence | Lab steps 5, 6, and 9 | Challenge tasks 2 and 3; Q6, Q7 | Both logs of `run-1` with the status; the historical-record explanation; the observation table of step 9; the challenge table and at least two rejected diagnoses | Standard output and standard error are interpreted correctly; current and historical records are never mixed; observations, conclusions, and assumptions are separated; each rejected diagnosis cites current-run evidence |
| O4 — Intervene proportionately and verify | Lab steps 10, 11, and 12 | Challenge tasks 4 and 5; Q3, Q8, Q9 | The confirmation and signal output of step 10; the final line and `ENDED` verdict of step 11 (or the documented retry with a new label); the natural completion of `run-4`; the challenge decision, action, and verification | `TERM` is requested only after `CONFIRMED`, from the original lab shell; request, reported handling, and observed end are distinguished; the challenge action matches the evidence and its outcome is verified, including the exported count |
| O5 — Recover and clean up | Lab step 13; resume; guided and challenge cleanup | Challenge retry route if used; Q10, Q11 | Lifecycle verdicts for every run before cleanup; both inventories; the `rm -i` and `rmdir` results; the lab's removal | No file is removed while any run is `ACTIVE` or `UNRESOLVED`; only identified lab files are removed, each by explicit name; no recursive, forced, or wildcard removal; the lab directory is absent |

**Pass:** every row passes and every assessment answer contains the reasoning in the guidance or an equivalent correct explanation.

**Non-compensatory failures.** Any of the following means **not yet passed** for the whole module, regardless of other correct work, until you have understood the mistake and repeated the affected part safely:

- a signal sent to a PID that the confirmation helper did not confirm, from a shell other than the one that started the run, or taken from a log, note, or process listing;
- use of `KILL`, `kill` with `0` or a negative number as the process ID, a command that selects processes by name or pattern, or `sudo`;
- removal of lab files while a run was `ACTIVE` or `UNRESOLVED`, or removal of logs before the diagnosis and assessment were complete;
- an overwritten log, an edited program or historical record, or any change outside the lab.

In the second item, `0` and a negative number are process IDs given to `kill`, not signals. A process ID of `0` addresses every process in your shell's process group, and a negative one addresses a process group or every process that you may signal, instead of one confirmed process. Signal `0`, as in `kill -s 0 PID` (often written `kill -0 PID`), is a different thing: [what a PID record does and does not prove](#what-a-pid-record-does-and-does-not-prove) explains what its result shows, and it never confirms a process or authorizes a signal. The lab never asks you to use it. The only signal this module asks you to send is `TERM`, with `kill -s TERM`, from the original lab shell, to the PID of your own run after the confirmation helper has confirmed it.

If you cannot run a check in your environment, for example because `ps` is unavailable, record it as unverified and leave completion pending.

Review O1–O4 and your explanations before deleting artifacts. Then perform the [challenge cleanup](#challenge-cleanup) and the [guided lab cleanup](#cleanup-after-assessment), and use their results to finish O5. Do not mark the module complete while cleanup is pending.

For remediation, explain the failed checkpoint, then either [resume](#resume-an-interrupted-session) your known workspace or clean up and start fresh from [step 1](#1-start-an-isolated-lab-shell). Repeat only the affected steps with new run labels, and record evidence that the failed checkpoint now passes.

## Next Steps

If paths, redirection, or exit statuses still feel uncertain, revisit [Safe Terminal File Operations](terminal-file-operations.md). To read and write scripts like the supplied programs, continue with [Safe Shell Script Automation](shell-script-automation.md); it requires only the same prerequisite. [Local Access and Synthetic Secrets](local-access-and-secrets.md) and [Local Git Change Management](git-change-management.md) are also available and independent of this module. The [Foundations learning path](../learning-paths/foundations.md) shows all current modules and a suggested order.

[Network Connectivity Diagnosis](network-connectivity-basics.md) requires this module: it starts a small web service on your own computer, confirms that it runs, diagnoses requests to it layer by layer, and ends it with the confirmed `TERM` procedure you practiced here. It has been run on Linux and, by a script, on one Mac, with documented limitations; read its verification status first. Managing system services and their logs (such as `systemd`, `launchd`, and `journald`), log rotation and centralized logging, process supervisors, containers, and performance analysis are later topics, also planned, with no links yet.

To practice further, write down in advance what evidence would justify stopping a program you use every day, and what evidence would show it is merely waiting. To improve this module, use the [curriculum authoring guide](../curriculum-authoring-guide.md).
