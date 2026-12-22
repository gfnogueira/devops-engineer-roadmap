# Safe Shell Script Automation

## Overview

**Competency:** `shell-script-automation` · **Level:** Foundations · **Assessment revision:** 1

You are automating a small, repetitive file task for a fictional team. You will write a POSIX shell script that checks its input before it changes anything, refuses to replace existing work, reports failure through its exit status, and can be run again without damage. Then you will review a colleague's draft script, find its defects from evidence, and write a safer version.

Follow **Learn → Practice → Build → Validate**: read the concepts, work through the guided lab, solve a different archiving challenge, then compare your evidence with every completion criterion. The goal is to predict, explain, and verify what a script does, not to memorize syntax.

**Verification status:** documentation and the linked POSIX.1-2024 sources were reviewed on 2026-12-07. On **Linux**, in one documented disposable reference environment (Ubuntu 24.04, `dash` 0.5.12 as `/bin/sh`, Bash 5.2 in POSIX mode for comparison, GNU utilities, one processor architecture), the guided laboratory was run in its documented order, the challenge was solved with a reference solution rather than by a learner, and the planned failure, shell-comparison, and cleanup probes were run on 2026-12-08. Commands were sent by a script, not typed by a person, and the scripts you write in an editor were created byte for byte from the listings by a separate process, not by an interactive editor. Every check passed. Those runs used an earlier revision of this module. Every command block in the present revision is byte for byte identical to that one, in the same order; the later changes are wording only, made after the runs and after an independent review, and the present revision as a whole was not run again from start to finish. One addition was checked separately on 2026-12-09, in the same kind of environment and again by a script: the instructions for [resuming an interrupted challenge](#resume-an-interrupted-challenge). Direct execution (`./name.sh`) was checked in a variant of the environment that allows execution in the home directory; in the standard reference configuration the home directory forbids execution, and the module's `sh ./...` route was followed and checked instead. On **macOS**, on **2026-12-21**, a script ran the guided laboratory, the challenge with the same reference solution, and failure and cleanup checks on one Mac, again with the scripts created from the listings by a separate process; every check passed, and one sentence about how `od -c` shows typographic quotes on macOS was added to step 4 as a result. **Not validated:** WSL, other Linux environments, other macOS versions, a real home directory on macOS, real editors and their backup files, the knowledge questions and self-assessment, and a learner's own solution or understanding. The [Linux validation report](../validation/shell-script-automation-linux-l1-closure.md) and the [macOS report](../validation/shell-script-automation-macos-validation.md) record the evidence and its limitations. The outputs below are expected results, not recorded transcripts. Where shells are known to differ, the module says so. If your system differs, investigate before assuming a mistake.

## Why It Matters

Teams automate small tasks because repeating them by hand causes mistakes: a folder created with the wrong name, a reviewed note replaced by an older draft. A script repeats the same steps every time, including its mistakes. A script that does not check its input, or that ignores a failed step, can damage work faster than a person typing commands.

A dependable script has a clear contract. It states what input it accepts, checks that input before it changes anything, checks every step that changes something, and reports the result honestly through its exit status. Other scripts and tools read that status to decide what to do next, so a script that says "success" after a failure misleads everything that runs after it.

This module extends the habit from [Safe Terminal File Operations](terminal-file-operations.md), **locate, predict, run, verify**, to automation: **state the contract, validate before changing anything, check every step, report honestly, and test the failure paths as well as the success path.** The scripts here are deliberately small. Production automation needs further skills, such as loops, functions, logging, and review processes, that later modules cover.

## Prerequisites

**Required competency:** [Safe Terminal File Operations](terminal-file-operations.md). You should be able to identify your location with `pwd -P`, quote a path that contains spaces, create text with `printf` and redirection, explain what `set -C` (noclobber) refuses, read an exit status immediately with `$?`, compare files with `cmp`, and remove lab files by explicit name with `rm -i` and `rmdir`. That module also ran small `if` blocks, `&&` chains, and a child shell as "safety checks". This module teaches those constructs as a capability you are assessed on.

[Local Access and Synthetic Secrets](local-access-and-secrets.md) and [Local Git Change Management](git-change-management.md) are **not** required. The execute permission bit is explained here; you only need to read modes such as `-rw-------`, as practiced in the prerequisite.

Required environment:

- A local Linux or macOS computer with `/bin/sh` and the utilities `env`, `pwd`, `ls`, `mkdir`, `cat`, `printf`, `cp`, `cmp`, `rm`, `rmdir`, `test`, `chmod`, `od`, and `sh`. `cd`, `umask`, `set`, `export`, and `exit` are shell built-ins.
- An ordinary user account and a writable, personal local directory in which to create the lab, as in the prerequisite's [starting-directory walkthrough](terminal-file-operations.md#find-a-starting-directory). Avoid shared, synchronized, production, or repository directories.
- A **plain-text editor** of your choice that can save a file into the lab directory. A terminal editor or a graphical code or text editor both work; you do not need to install anything specific. A word processor is not suitable. See [Plain text, line endings, and editors](#plain-text-line-endings-and-editors).

No cloud account, network access, paid service, Docker, package installation, or administrator access is needed. Commands use POSIX shell syntax without Bash-specific features. Diagnostic wording, some exit statuses produced by the shell itself, and listing layout can differ between systems; the module points out where. Messages printed by the shell and by utilities depend on the implementation, its version, and your system's language setting (the locale), so a message quoted in this module may be worded differently on your system or appear in another language. Identify a result by its exit status and by the state of your files, not by the exact wording. The scripts you write here print their own fixed English messages on every system.

Run blocks in order and inspect each result. Do not paste the whole lesson as a script: some commands deliberately fail, and deletion prompts need your answer. Stop on any **unexpected** failure, as defined below. All exercise writes belong inside the newly created lab directory.

Three situations can look alike, and they mean different things:

- **An expected failure** is part of the exercise. The module announces it in advance, under a label such as **Expected intentional failure** or in a checkpoint. Compare your result with the description and continue.
- **A printed `STOP` line** comes from a lab block whose own safety check failed. The block has already skipped its remaining commands.
- **An instruction to stop** in the text applies when your result does not match the description, when a `STOP` line appears, or when you see a path or a file you do not recognize.

In the last two cases, stopping means: run no further command from the module, do not repeat the block, and do not delete or overwrite anything to make a step succeed. Inspect with commands that only read, such as `pwd -P`, `ls -a`, and `cat`, find the cause, and continue only from a state you can explain. If you cannot explain the state, use [resume an interrupted session](#resume-an-interrupted-session) or [cleanup](#cleanup-after-assessment). [Start Here](../start-here.md#entering-a-code-block) explains how to enter code blocks, and [What STOP means](../start-here.md#what-stop-means) explains, for the whole course, expected failures, `STOP` lines, stopping, and getting help. The instructions in this module apply in addition, where they appear.

## Learning Objectives

By the end, you can:

- **O1 — Run:** create a plain-text script in the lab, run it with `sh ./name.sh` and, after adding the owner's execute permission, as `./name.sh`. Explain the role of the first line, why `./` is needed, and how a command lookup failure, an execute permission failure, and an interpreter failure differ in their evidence.
- **O2 — Parameterize:** use positional parameters and variables with correct quoting, demonstrate that a quoted argument containing a space stays one argument while an unquoted expansion is split and can be matched against filenames, show that exported variables reach a child process while a child cannot change its parent's variables, and show that a shell option such as `set -C` is not inherited by a script.
- **O3 — Validate and report:** make a script check its argument count and label before changing anything, write error messages to standard error, and exit with status `2` for invalid invocation or input, `1` for a refused or failed operation, and `0` only after every step that changes something has been checked.
- **O4 — Protect and rerun:** make a script refuse to replace an existing destination or a partial artifact left by an earlier failed run, demonstrate that a repeated run is refused and changes nothing, distinguish *safe to rerun* from *idempotent*, and explain why `set -e` is not a sufficient safety mechanism.
- **O5 — Diagnose and clean up:** find the cause of a faulty script's behavior from observable evidence (status, message, directory state, and file bytes), list every artifact a script run created, and remove only lab-owned artifacts by explicit name.

## Core Concepts

### A script is a file of commands

A shell script is a plain-text file that contains shell commands. When a shell runs it, the shell reads the file and executes the commands in order, exactly as if you had typed them, with one important difference: nobody is watching between the lines. A failed command does not pause the script. Unless the script checks the result, it continues with the next line.

The prerequisite's habit applies unchanged: before you run a script, read it and predict what each line will do. This includes scripts written by other people. Running a script you have not read is the same as typing commands you have not read.

### Choosing the interpreter and finding the command

There are two common ways to run a script:

- `sh ./hello.sh` names the interpreter explicitly. The `sh` program reads the file. The file needs read permission but not execute permission.
- `./hello.sh` asks the system to execute the file itself. The file needs the **execute** permission bit, shown as `x` in a long listing. `chmod u+x ./hello.sh` adds execute permission for the owner (`u`) only. When the file starts with a line such as `#!/bin/sh`, common systems, including Linux and macOS, use the program named on that line as the interpreter. This first line is often called a *shebang*. POSIX states that the results of a first line beginning with `#!` are unspecified, so treat this as common behavior, not a guarantee of the standard.

When a command name contains a slash, such as `./hello.sh`, the shell runs exactly that file. When it contains no slash, such as `hello.sh`, the shell looks for a built-in command and then searches the directories listed in the `PATH` variable. Your lab directory is not one of them, so the name alone is normally not found. That is why scripts in this lab are run with `./`. Never change `PATH` to make a lab script easier to run.

Three different failures can look similar, so learn to separate them by their evidence:

| Failure | Typical cause | Evidence to collect |
| --- | --- | --- |
| Command lookup failure | A name without `/` that no `PATH` directory contains | POSIX requires status `127` for a command that is not found. The name has no `/`. |
| Execute permission failure | `./name.sh` without the execute bit, or a filesystem that forbids execution | POSIX requires status `126` for a command that is found but cannot be executed. `ls -l` shows the mode. |
| Interpreter failure | The first line names a program that does not exist, for example because the line ends with an invisible carriage return | The file exists and is executable, yet direct execution fails. Messages and statuses depend on the shell and system: the shell may report the script itself as "not found" with `127`, or report a "bad interpreter", often with `126`. `od -c` shows the first line's bytes. |

The message text is not standardized, and the status alone can mislead: a status of `127` for a file that clearly exists points to the interpreter, not to the file. Some systems mount directories with an execution restriction, often called `noexec`. On such a filesystem, `./name.sh` fails even after `chmod u+x`. In that case, use `sh ./name.sh`, record the observation, and do not try to change how filesystems are mounted.

### Plain text, line endings, and editors

A script must be **plain text**: only the characters you typed, with no formatting. Word processors and some text editors in rich-text mode store formatting, and many replace straight quotes (`'` and `"`) with typographic quotes that the shell does not recognize. Use straight ASCII quotes.

Lines must end with a line feed (LF), shown by `od -c` as `\n`. Files saved with Windows line endings end each line with a carriage return and a line feed (CR LF, shown as `\r  \n`). The shell treats the carriage return as part of the line, so `#!/bin/sh` followed by a carriage return names a program that does not exist. `od -c` shows every byte of a file, including invisible ones; `\r` is a carriage return. You use it in this module to diagnose a problem, not as a routine step for every file.

Editors differ in two more ways that affect this lab:

- Some editors create **backup or swap files** next to the file you edit, for example a name ending in `~` or a name starting with `.` and ending in `.swp`. They are lab artifacts too. Cleanup lists directory contents with `ls -a` and handles such files individually by name.
- A graphical editor is a separate program. It does not inherit the lab shell's `umask 077`, so a file it creates may get a mode such as `-rw-r--r--` instead of `-rw-------`. The scripts in this lab contain no secrets, so this is acceptable here, but it shows that the mask protects only what that shell and its children create.

### Variables, quoting, word splitting, and pathname expansion

`label=demo` assigns a value. There are no spaces around `=`. `"$label"` expands the value. Without double quotes, the shell performs two further steps on the expanded value:

1. **Word splitting:** the value is split at spaces, tabs, and newlines into separate arguments. `release notes` becomes two arguments.
2. **Pathname expansion:** each resulting word that contains a pattern character such as `*` or `?` is replaced by the names of matching files, when any exist. An unquoted `*` can become the list of files in the current directory.

Both steps happen to the *result* of the expansion, so the effect depends on data the script does not control. That is why every expansion in this module is double-quoted: `"$label"`, `"$1"`, `"$#"`. Single quotes keep text completely literal; double quotes allow expansion but keep the result as one argument.

**Command substitution.** `$(command)` runs the command inside the parentheses and is replaced by that command's output. The prerequisite used it in `lab_root=$(pwd -P)`, which stored the output of `pwd -P` in a variable. Written inside double quotes, as in `"$(pwd -P)"`, the output stays one argument. The command inside has an exit status of its own. In a plain assignment such as `lab_root=$(pwd -P)`, that status becomes the status of the assignment, which is why the setup block can check it. When the output is used as part of another command, the status you read afterwards belongs to that other command.

### Environment and inheritance

Every running program, called a process, receives its own copy of a set of variables called the **environment**. A shell variable is not part of that set until you mark it with `export`. When a shell starts a child process, the child receives a copy of the exported variables. The copy is one-way: a child can change its own copy, but never its parent's variables. `export name=value` does both things in one step: it assigns the value and marks the variable for export. `export` is a command with its own exit status, and that status reports whether the export worked, not how the value was produced.

`name=value command` sets a variable in the environment of that one command only. It does not change the variable in the current shell. The prerequisite used this form: `env ENV= HISTFILE= /bin/sh` started a child shell with two variables set to empty values for that shell only.

Shell **options** follow the same rule. `set -C` in your lab shell protects commands typed in that shell. A script run as `sh ./name.sh` or `./name.sh` is a new shell process and starts without that option. If a script needs noclobber, the script must turn it on itself.

### Arguments

The words after a script's name are its **positional parameters**. `$1` is the first argument, `$2` the second, and `$#` the number of arguments. `"$@"` expands to all arguments, each kept separate; this module mentions it but does not use it.

Quoting is needed in two places. At the call site, `./make-handoff.sh 'release notes'` passes one argument; without quotes it passes two. Inside the script, `"$1"` keeps that one argument intact; an unquoted `$1` would split it again.

### Status, decisions, and standard error

Every command ends with an **exit status**: `0` means success, and any other value means a kind of failure that needs interpretation. The shell uses statuses to make decisions:

- `test` (also written `[ … ]`) checks a condition and only reports the result through its status. For example, `test "$#" -ne 1` succeeds when the number of arguments is not 1, and `test -e ./path` succeeds when the path exists.
- `if command; then … else … fi` chooses a branch by the command's status.
- `! command` inverts a status: success becomes failure and failure becomes success.
- `a && b` runs `b` only if `a` succeeded. `a || b` runs `b` only if `a` failed.
- `exit 2` ends the script with status `2`.

Scripts in this module use a stated contract: `0` for a verified successful operation, `1` for an operational failure or refusal, and `2` for invalid invocation or invalid input. These are the script's own choices.

Keep three things apart. The first is the status of one command inside the script. The second is the script's final status: the value given to `exit`, or, when the script reaches its end without `exit`, the status of the last command it ran. The third is an error that makes the shell stop reading the script. A command that is not found gets status `127`, but that alone does not end the script: as after any other failed command, the script continues with the next line unless it checks the status. A syntax error does stop the shell, with a status the shell chooses, and a redirection error on certain built-in commands can do the same. Some shells use `2` for such errors, so a status of `2` alone does not prove that your validation ran. Read the message as well.

Messages for people go to **standard error**, a separate output stream, with `>&2`. Normal results go to standard output. A caller can then keep or discard each stream separately. `command >/dev/null` discards standard output only: `/dev/null` is a special file that discards whatever is written to it. An error message that still appears is on standard error.

### Validate first with case

A script should check all of its input **before** it changes anything. A refusal that changes nothing is easy to diagnose and safe to retry. A script that fails after it has already changed something leaves a partial artifact that someone must inspect.

The guided script accepts one **label** and uses it as a directory name. A `case` statement compares a value with text patterns:

```text
case "$label" in
  '' | */* | -* | .*)
    (refuse)
    ;;
esac
```

The patterns are tried against the text of `$label`. `''` matches an empty label. `*/*` matches any label that contains a slash, because in a `case` pattern `*` matches any characters, including `/`. `-*` matches a label beginning with a hyphen, and `.*` a label beginning with a dot, which includes `.` and `..`. `|` separates alternatives, `)` ends the pattern list, and `;;` ends the branch.

`case` patterns use the same `*` and `?` characters as pathname expansion, but they do something different: they only **compare text**. They never look at the filesystem and never select files. The value after `case` is also not split into words or expanded into filenames. Pathname expansion happens only when an unquoted word in a command contains pattern characters.

**What this label rule guarantees:** if the script runs from the intended directory, the label names exactly one directory entry directly inside `./handoffs`. It cannot be empty, cannot reach another directory through `/` or `..`, cannot be hidden, and cannot be mistaken for a command option by a later command.

**What it does not guarantee:** that the script runs from the right directory; that the label contains only printable characters (it may still contain a tab or a newline); that the name is within system length limits; that `./handoffs` is a real directory rather than a symbolic link to somewhere else; or that two labels differing only in letter case are different on a case-insensitive filesystem. A validation rule covers what it states, nothing more.

### Refuse, do not overwrite

Two tools from the prerequisite refuse instead of replacing:

- `mkdir` without `-p` fails when the name already exists, and also when the parent directory is missing. A script run from a directory without `./handoffs` therefore fails before it creates anything. This is not containment: in any other directory that happens to contain a `handoffs` directory, the same script would create its output there. Checking where you are before running a script remains your responsibility.
- `set -C` makes an ordinary `>` redirection fail if the target is an existing regular file. The script turns it on itself.

A script can also check first: `test -e ./archive/x.txt` tells you whether something exists at that path. This is a **check-then-act** pattern: between the check and the action, another program could create or remove the path. In a single-person lab this does not happen, but the pattern does not protect against concurrent or hostile changes. POSIX.1-2024 asks shells to perform the noclobber existence check and file creation as one atomic step; this module does not rely on that, does not test races, and makes no claim about symbolic links pointed at other files.

A failed operation can leave a **partial artifact**, such as a directory created just before a write failed. A safe script refuses when it finds a partial artifact. The refusal protects the script, but it does not repair anything. A person must inspect it and decide. This module never adds automatic deletion to a script.

Two properties are easy to confuse:

- **Safe to rerun:** running the script again with the same input causes no damage. Here, the second run is refused with status `1` and changes nothing.
- **Idempotent:** running the script again reaches the same final state and reports success, for example by recognizing that the correct result already exists.

This module requires the first property. Idempotence is useful, but proving that an existing result is the correct one needs more checks than a Foundations script should carry.

### What set -e does not do

`set -e` (errexit) asks the shell to exit when a command fails. Many scripts start with it, and it can be a useful additional check. It is not a safety mechanism, for two reasons.

First, POSIX defines places where a failure does **not** stop the script, because the shell is using the status to make a decision:

- the condition of an `if` (and of `elif`, `while`, and `until`);
- any command in an `&&` or `||` list except the last one;
- a command negated with `!`.

A failing command in `cp a b && printf 'copied\n'` does not stop the script. The `printf` does not run, but the script continues with the next line, and if a later command succeeds, the script ends with status `0`. A failed command substitution inside an `export`, as in `export result="$(cat missing)"`, is also not seen. The shell first runs `cat missing` to produce the value; `cat` fails and prints nothing to standard output. Then `export` runs with an empty value and succeeds, so the status of the whole line is `0`. That `0` says only that `export` worked. It is not reliable evidence that the command inside `$(…)` succeeded.

Second, `set -e` reacts only to nonzero statuses. A command that succeeds while doing the wrong thing, such as printing a misspelled, empty variable or copying the wrong file, gives it nothing to react to.

Shells have also differed in the details. The scripts in this module therefore check each important step explicitly with `if` and report their own status. `set -e` does not replace those checks, and it does not replace a design that validates input first and refuses to overwrite.

## Recommended Resources

Use these to check a detail while working, not as a reading list to finish first. All pages below were opened and reviewed on **2026-12-07**. They are free to read without an account.

| Resource and publisher | Read for | Scope and limitations |
| --- | --- | --- |
| [Shell Command Language — The Open Group](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html) | The normative description of the shell: [word expansions](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_06), [noclobber redirection](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_07_02), [exit statuses for commands](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_08_02), [command search](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_09_01_04), and the [case statement](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_09_04_05); O1–O4 | POSIX.1-2024 (IEEE Std 1003.1-2024, Issue 8). A dense standard: read the linked section, not the whole chapter. It describes required behavior, not any particular installed shell |
| [set](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#set), [export](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#export), and [exit](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#exit) — The Open Group | Where `set -e` is ignored, what `set -C` refuses, the status of `export`, and how `exit` chooses a status; O3/O4 | Same edition. `set -o pipefail` also appears there; this module does not use pipelines |
| [chmod](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/chmod.html), [od](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/od.html), and [sh](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/sh.html) — The Open Group | Symbolic modes such as `u+x`, how `od -c` shows `\r`, and how `sh` reads a script file; O1/O5 | Same edition. Local manual pages, such as `man od`, describe your installed versions; press `q` to leave a pager |

These are the current edition of the standard. [Safe Terminal File Operations](terminal-file-operations.md#recommended-resources) cites the earlier 2017 edition for its utilities; nothing this module relies on differs between the two editions in a way that affects these exercises. Source review establishes documented intent, not that this lab ran successfully on your system.

## Hands-on Labs

### Practice: build a handoff script that refuses unsafe input

**Goal:** write `make-handoff.sh`, which creates `./handoffs/<label>/notes.txt` from one validated label. Show that invalid input is refused before any change, that an existing handoff is never replaced, and that a rerun is safe. During the lab, you also observe how scripts are found and run, how arguments and the environment reach a script, and what `set -e` does not catch. Objectives: O1–O5.

Some blocks below are marked **lab infrastructure**. They create supplied files exactly, so that everyone works from the same fixture. You are not assessed on their syntax, but you are told what each one creates. Every script, message, and `STOP` line in this module stays in English in all translations, so that what you type matches what the module describes.

#### 1. Start an isolated lab shell

Start in the personal parent directory you chose for the prerequisite (see its [starting-directory walkthrough](terminal-file-operations.md#find-a-starting-directory)). Run `pwd -P` and confirm the location first. Then start a child shell, exactly as in the prerequisite. The empty values suppress an `ENV` startup file and persistent history for this child shell only; you will see why this works in step 3.

```sh
env ENV= HISTFILE= /bin/sh
```

In the new shell, create and enter the lab. This is the prerequisite's setup pattern with a different directory name.

```sh
umask 077
set -C
unset lab_root
if mkdir ./shell-script-automation-lab &&
   cd ./shell-script-automation-lab &&
   lab_root=$(pwd -P); then
  printf 'Lab root: %s\n' "$lab_root"
  ls -ld .
else
  printf '%s\n' 'STOP: setup failed. Inspect the error before continuing.'
fi
```

**Checkpoint:** the printed path ends in `/shell-script-automation-lab`, and the directory mode begins `drwx------`. Record the path privately. If the name already exists, do not delete it to free the name: use [resume an interrupted session](#resume-an-interrupted-session) if it is your recorded lab, or choose another personal parent. Do not use `sudo`.

#### 2. Create the lab layout

```sh
mkdir ./bin ./handoffs ./saved
ls -a .
```

**Checkpoint:** the listing shows `bin`, `handoffs`, and `saved`. `bin` holds scripts, `handoffs` holds what `make-handoff.sh` creates, and `saved` holds copies and probe files used for comparisons. Nothing else is written outside these three directories during the guided lab.

#### 3. Observe environment inheritance

Predict each printed value before running the block. The commands inside single quotes are not expanded by your lab shell; they are passed unchanged to a child `sh`, which expands them itself. That is how you see what the child received.

```sh
unset lab_greeting lab_mode
lab_greeting='set in the lab shell'
sh -c 'printf "child sees greeting: [%s]\n" "$lab_greeting"'
export lab_greeting
sh -c 'printf "child sees greeting: [%s]\n" "$lab_greeting"'
```

**Checkpoint:** the first child prints `[]` because `lab_greeting` was only a shell variable. After `export`, the second child prints `[set in the lab shell]`.

```sh
lab_mode=temporary sh -c 'printf "child sees mode: [%s]\n" "$lab_mode"'
printf 'lab shell mode: [%s]\n' "$lab_mode"
sh -c 'lab_greeting=changed; printf "child changed greeting to: [%s]\n" "$lab_greeting"'
printf 'lab shell greeting: [%s]\n' "$lab_greeting"
```

**Checkpoint:** the child sees `[temporary]`, but the lab shell's `lab_mode` is still empty: the assignment applied to that one command. The second child changes its own copy to `[changed]`, while the lab shell still prints `[set in the lab shell]`. A child cannot change its parent.

Options are not inherited either. The next block writes only to a probe file created for this purpose in `./saved`.

```sh
printf '%s\n' 'original probe text' > ./saved/noclobber-probe.txt
printf '%s\n' 'second write' > ./saved/noclobber-probe.txt
printf 'Lab shell write status: %s\n' "$?"
sh -c 'printf "%s\n" "child write" > ./saved/noclobber-probe.txt'
printf 'Child write status: %s\n' "$?"
cat ./saved/noclobber-probe.txt
sh -c 'set -C; printf "%s\n" "guarded child write" > ./saved/noclobber-probe.txt'
printf 'Guarded child status: %s\n' "$?"
cat ./saved/noclobber-probe.txt
```

**Expected result:** your lab shell refuses the second write with a nonzero status (the exact value differs between shells). The child shell, which did not inherit `set -C`, replaces the probe text with status `0`, and `cat` shows `child write`. The child that turns on `set -C` itself is refused, and the file still contains `child write`. This is the only deliberate overwrite in the guided lab, and it affects only the probe file. The challenge contains two more, both limited to one synthetic archive entry: the colleague's faulty draft replaces it, and you restore it from a saved copy. This result is also why `make-handoff.sh`, the one guided-lab script that writes a file through a redirection, turns on `set -C` itself. The other guided-lab scripts only print or read, so they do not need it. The challenge's faulty draft deliberately has no such protection.

#### 4. Run your first script three ways

Print the full path at which to save your first script:

```sh
printf 'Save your script as: %s/bin/hello.sh\n' "$lab_root"
```

In your plain-text editor, create a new file with exactly these two lines and save it at that path. Type them or paste them; check that the quotes are straight and that there is nothing before `#!`.

```sh
#!/bin/sh
printf '%s\n' 'hello from a script'
```

Back in the lab shell, inspect the file before running it. This is the one place where you check a script you wrote with `od -c`: it confirms once that your editor saves plain text with LF line endings.

```sh
ls -l ./bin/hello.sh
od -c ./bin/hello.sh
```

**Checkpoint:** each line ends with `\n` and no `\r` appears. The quotes appear as `'` characters, not as numbered byte sequences such as `342 200 231`, which would mean typographic quotes. On macOS, `od -c` may instead show a typographic quote as the curved character itself followed by `**  **`; that also means the quote is not a straight one. The mode has no `x`. If your editor created the file, the mode may show read permission for others, as explained in [Plain text, line endings, and editors](#plain-text-line-endings-and-editors). If you see `\r`, numbered quote bytes, or `**`, change your editor's settings to plain text with LF line endings, save again, and repeat this check.

Now predict, then run each pair of lines:

```sh
sh ./bin/hello.sh
printf 'Explicit interpreter status: %s\n' "$?"
./bin/hello.sh
printf 'Direct run status: %s\n' "$?"
hello.sh
printf 'Name-only status: %s\n' "$?"
```

**Expected intentional failures:** `sh ./bin/hello.sh` prints `hello from a script` with status `0`. `./bin/hello.sh` is refused because the file is not executable; the status should be `126`. `hello.sh` is not found, because a name without `/` is searched only in `PATH`; the status should be `127`. Messages differ between shells. If the name-only run finds a different program, stop and record it; do not change `PATH`.

```sh
chmod u+x ./bin/hello.sh
ls -l ./bin/hello.sh
./bin/hello.sh
printf 'Direct run status: %s\n' "$?"
```

**Checkpoint:** the owner's permissions now include `x` and nothing else changed in the mode. The direct run prints the message with status `0`. If it still fails with `126`, your filesystem may forbid execution (see [Choosing the interpreter and finding the command](#choosing-the-interpreter-and-finding-the-command)). Record that, continue with `sh ./bin/...` wherever this module runs a script directly, and do not change mounts or permissions outside the lab. This recorded observation is accepted evidence for O1; the [completion criteria](#completion-criteria) say what to record.

#### 5. Observe a script with Windows line endings

The next block is **lab infrastructure**. It writes a supplied two-line script whose lines end with CR LF, as a file saved by a Windows editor might. `printf` turns `\r\n` in its format into the two bytes.

```sh
printf '%s\r\n' '#!/bin/sh' 'printf "%s\n" "crlf demo"' > ./bin/crlf-demo.sh
chmod u+x ./bin/crlf-demo.sh
od -c ./bin/crlf-demo.sh
```

**Checkpoint:** `od -c` shows `\r  \n` at the end of both lines. Predict, then run:

```sh
./bin/crlf-demo.sh
printf 'Direct run status: %s\n' "$?"
sh ./bin/crlf-demo.sh
printf 'Explicit interpreter status: %s\n' "$?"
```

**Expected intentional failure:** the direct run fails although the file exists and is executable, because the first line names `/bin/sh` followed by a carriage return, which is not a program. Depending on your shell and system, the message may report the script as "not found" or say "required file not found" (often with status `127`), or report a "bad interpreter" (often with status `126`). Do not expect identical text or status. If step 4 showed that your filesystem forbids execution, this direct run fails with the same permission error and status `126` and cannot show the interpreter failure; record that and rely on the `od -c` evidence. The explicit `sh` run may appear to work: `sh` treats the first line as a comment, and the stray carriage return in the output is invisible. Record both observations. The bytes, not the message, identify the cause.

#### 6. See how quoting changes arguments

The next block is **lab infrastructure**. It creates a supplied script that prints its arguments. The lines between `<<'EOF'` and the final `EOF` are written to the file exactly as shown; the quotes around the first `EOF` stop your lab shell from expanding `$` inside them. Paste the whole block at once, and read the file afterwards.

```sh
cat > ./bin/show-args.sh <<'EOF'
#!/bin/sh
printf 'Argument count: %s\n' "$#"
printf 'First argument, quoted: [%s]\n' "$1"
printf 'First argument, unquoted:'
printf ' [%s]' $1
printf '\n'
EOF
cat ./bin/show-args.sh
```

**Checkpoint:** the file contains the six lines between the markers. Its fifth line deliberately leaves `$1` unquoted. From the lab root, predict the output of each command, then run them:

```sh
pwd -P
sh ./bin/show-args.sh release notes
sh ./bin/show-args.sh 'release notes'
sh ./bin/show-args.sh '*'
```

**Expected result:** without quotes at the call site, the script receives two arguments, and `$1` is `release`. With quotes, it receives one argument, `release notes`; the quoted line shows it intact, and the unquoted line splits it into `[release]` and `[notes]`. With `'*'`, the quoted line shows `[*]`, while the unquoted line shows `[bin] [handoffs] [saved]`: the unquoted `*` was replaced by the names in the current directory. That is pathname expansion. It happened here only because you ran the script from the verified lab root, where the names are known. Do not run this script with pattern characters in any other directory.

**Suggested pause point (optional).** If you want to split the module into two sessions, this is a convenient place. Nothing new is required: keep your private record of the lab path, leave the lab directory in place, and when you return, follow [Resume an interrupted session](#resume-an-interrupted-session) before step 7. You may also continue without pausing.

#### 7. Write make-handoff.sh

Read the following script in full and predict its behavior for these inputs before you type it: no argument, two arguments, an empty label, `../escape`, `-x`, `.hidden`, and `release notes` run twice. Write your predictions in your notes.

```sh
#!/bin/sh
# make-handoff.sh: create ./handoffs/LABEL/notes.txt for one validated label.
# Exit status: 0 created and checked, 1 refused or failed, 2 invalid invocation.
set -C

if test "$#" -ne 1; then
  printf '%s\n' 'usage: make-handoff.sh LABEL' >&2
  exit 2
fi

label=$1

case "$label" in
  '' | */* | -* | .*)
    printf '%s\n' "make-handoff.sh: invalid label: [$label]" >&2
    exit 2
    ;;
esac

if ! mkdir "./handoffs/$label"; then
  printf '%s\n' "make-handoff.sh: refused: cannot create ./handoffs/$label" >&2
  exit 1
fi

if ! printf '%s\n' "handoff=$label" 'status=draft' > "./handoffs/$label/notes.txt"; then
  printf '%s\n' "make-handoff.sh: could not write ./handoffs/$label/notes.txt" >&2
  exit 1
fi

printf '%s\n' "created ./handoffs/$label/notes.txt"
exit 0
```

How it is built:

- Lines starting with `#` after the first are comments. The header states the contract, so a reader knows the statuses without reading the code.
- `set -C` protects this script's own redirections, because the lab shell's option is not inherited.
- The argument count is checked first; the label is checked second. Both refusals exit with `2` before anything is created.
- `label=$1` is an assignment, which is not split; every later use is quoted.
- `if ! mkdir …` refuses with `1` when the directory exists or cannot be created. `mkdir` without `-p` also fails when `./handoffs` is missing, so running the script from a directory without one creates nothing. It does not stop the script in another directory that also contains a `handoffs` directory; that is why every run in this lab starts from the verified lab root.
- The write is checked as well. The script reports success only after both changes succeeded.

Save it as `bin/make-handoff.sh` in the lab with your editor, then:

```sh
chmod u+x ./bin/make-handoff.sh
ls -l ./bin/make-handoff.sh
```

Before you run the script for the first time, print it with `cat ./bin/make-handoff.sh` and compare it with the listing line by line. Check four things in particular: `set -C` is present; the argument-count check and the `case` label check both come before `mkdir`; every `$#`, `$1`, and `$label` is inside double quotes, with the assignment `label=$1` as the only exception; and the `mkdir` path and the redirection target both begin with `./handoffs/`. Correct any difference in your editor and print the file again. Do not continue until the file matches.

A typing mistake that remains may make the shell report a syntax error and end the script with a status the shell chooses. If that happens in step 8, stop, compare your file with the listing again, correct it, and repeat the affected run.

#### 8. Test refusals before any change

Run each command, then read its status. Compare the results with your predictions.

```sh
ls -a ./handoffs
./bin/make-handoff.sh
printf 'Status: %s\n' "$?"
./bin/make-handoff.sh release notes
printf 'Status: %s\n' "$?"
./bin/make-handoff.sh ''
printf 'Status: %s\n' "$?"
./bin/make-handoff.sh ../escape
printf 'Status: %s\n' "$?"
./bin/make-handoff.sh -x
printf 'Status: %s\n' "$?"
./bin/make-handoff.sh .hidden
printf 'Status: %s\n' "$?"
ls -a ./handoffs
```

**Checkpoint:** every run prints a message and status `2`. The unquoted `release notes` is refused as a usage error, because it arrives as two arguments. Both listings of `./handoffs` show only `.` and `..`: nothing was created. If any of these runs created something, your validation differs from the listing: stop, inspect `ls -a ./handoffs` and `ls -a .`, remove what the run created inside the lab by its exact name, with `rm -i` for a file and `rmdir` for an empty directory as in the prerequisite, and correct the script before continuing.

Nothing in the script confines it to the lab: `mkdir` without `-p`, `set -C`, and the label rule do not provide containment. These runs stay inside the lab only because four conditions hold together: you start from the verified lab root, the lab is in the state the earlier steps left, you use exactly the inputs listed above, and your file matches the listing, so that both paths begin with `./handoffs/`. Under those conditions, a mistake in the validation can create an entry only inside the lab. If you ever find an unexpected entry outside the lab, stop. Establish what it is and whether this exercise created it before you decide anything, and do not remove anything you are not certain about.

Now show that the messages use standard error:

```sh
./bin/make-handoff.sh >/dev/null
printf 'Status: %s\n' "$?"
```

**Checkpoint:** the usage message still appears even though standard output was discarded, and the status is `2`. A message that disappeared here would have been written to standard output.

#### 9. Create a handoff and run it again

```sh
./bin/make-handoff.sh 'release notes'
printf 'First run status: %s\n' "$?"
cat './handoffs/release notes/notes.txt'
cp -i './handoffs/release notes/notes.txt' ./saved/release-notes.txt
./bin/make-handoff.sh 'release notes'
printf 'Second run status: %s\n' "$?"
cmp './handoffs/release notes/notes.txt' ./saved/release-notes.txt
printf 'Comparison status: %s\n' "$?"
```

**Checkpoint:** the first run reports `created ./handoffs/release notes/notes.txt` with status `0`, and the notes contain `handoff=release notes` and `status=draft`. The saved copy is made before the second run, which is refused by `mkdir` with status `1`. The comparison is silent with status `0`: the rerun changed nothing. The script is *safe to rerun*. It is not *idempotent*: it reports a refusal, not success.

Now simulate a partial artifact from an interrupted earlier run, a directory without notes:

```sh
mkdir ./handoffs/interrupted
./bin/make-handoff.sh interrupted
printf 'Status: %s\n' "$?"
ls -a ./handoffs/interrupted
```

**Checkpoint:** the script refuses with status `1`, and the directory is still empty. The script protected itself by refusing, but it did not repair the partial artifact. In real work, a person inspects such an artifact and decides what to do. Here, it stays until [cleanup](#cleanup-after-assessment).

#### 10. Find what set -e does not stop

The next block is **lab infrastructure**. It creates a supplied demonstration that starts with `set -e`. It only reads, and the file it tries to read, `./saved/missing-input.txt`, is never created in this lab. Read the script and predict which lines will print before you run it.

```sh
cat > ./bin/set-e-demo.sh <<'EOF'
#!/bin/sh
# Supplied demonstration: reads only, writes nothing.
set -e
cat ./saved/missing-input.txt && printf '%s\n' 'line 4: read succeeded'
if cat ./saved/missing-input.txt; then
  printf '%s\n' 'line 6: read succeeded'
fi
! printf '%s\n' 'line 8: a negated command ran'
export lab_result="$(cat ./saved/missing-input.txt)"
lable='release'
printf 'line 11: label is [%s]\n' "$label"
printf '%s\n' 'set-e-demo.sh: completed'
EOF
cat ./bin/set-e-demo.sh
sh ./bin/set-e-demo.sh
printf 'Status: %s\n' "$?"
```

**Expected result:** `cat` reports the missing file three times, the script prints `line 8: a negated command ran`, `line 11: label is []`, and `set-e-demo.sh: completed`, and the status is `0`, although three reads failed and a value was empty. Match each failure to the rule that let it pass: line 4 is a non-final command of an `&&` list; line 5 is an `if` condition; line 8's status was inverted by `!`, so it counted as failure without stopping the script; line 9's failed command substitution was hidden by the successful `export`; line 10 misspells `label`, so line 11 succeeds while printing the wrong, empty value.

Now write the safer alternative. Create `bin/explicit-check.sh` in your editor:

```sh
#!/bin/sh
if ! cat ./saved/missing-input.txt; then
  printf '%s\n' 'explicit-check.sh: cannot read ./saved/missing-input.txt' >&2
  exit 1
fi
printf '%s\n' 'explicit-check.sh: completed'
exit 0
```

```sh
sh ./bin/explicit-check.sh
printf 'Status: %s\n' "$?"
```

**Checkpoint:** the script reports the failure on standard error, does not print `completed`, and the status is `1`. An explicit check states what failed and what the caller should learn from it.

#### 11. Keep the workspace for the challenge

Keep the same shell open and the lab in place. Continue to the [independent challenge](#practical-challenges), answer the [assessment questions](#questions), and review the [completion criteria](#completion-criteria) before returning to [cleanup](#cleanup-after-assessment). Do not run the cleanup blocks while reading ahead.

#### Resume an interrupted session

If your lab shell is still open and `test -n "$lab_root"` succeeds, return with `cd "$lab_root"`, confirm that `pwd -P` prints the same path before using any relative name, and inspect the state with the table below. Otherwise, if the lab shell closed, start a new one first:

```sh
env ENV= HISTFILE= /bin/sh
```

Then **replace the quoted placeholder with the exact absolute lab path you recorded**, keeping the quotes. Do not guess a path.

```sh
unset lab_root
if cd '/replace-with-your-recorded-path/shell-script-automation-lab' &&
   lab_root=$(pwd -P); then
  umask 077
  set -C
  printf 'Resumed lab root: %s\n' "$lab_root"
  ls -ld .
  ls -a . ./bin ./handoffs ./saved
else
  unset lab_root
  printf '%s\n' 'STOP: the recorded lab could not be opened.'
fi
```

**Checkpoint:** the printed path matches your record and the entries are ones you recognize. Variables such as `lab_greeting` from step 3 are gone in a new shell; that is expected. Stop on an unexpected path or unfamiliar files.

| State you observe | Safe next action |
| --- | --- |
| Some of `bin`, `handoffs`, `saved` are missing | Create only the missing directories from step 2. |
| A supplied file from steps 5, 6, or 10 already exists | Read it with `cat` and compare it with the listing. Do not rerun its creation block: noclobber refuses it, and you must not bypass that. If it differs, remove only that file with `rm -i` and recreate it. |
| Your own script exists | Open it in your editor and compare it with the listing before running it. |
| `./handoffs/release notes` or `./handoffs/interrupted` exists | Inspect them with `ls -a` and `cat`. Rerunning `make-handoff.sh` is safe: it refuses. Do not remove a handoff to make a step "succeed". Recreate `./saved/release-notes.txt` only if it is missing. |
| `./challenge` exists | Do not rerun the challenge setup blocks. Follow [Resume an interrupted challenge](#resume-an-interrupted-challenge). |
| You cannot establish a trustworthy starting state | Use [cleanup](#cleanup-after-assessment) to remove identified lab artifacts, then start fresh. |

#### Cleanup after assessment

Use this section after the [challenge](#practical-challenges), [questions](#questions), and [evidence review](#completion-criteria), or to stop an incomplete attempt safely. Keep a short, redacted summary of your observations in your personal notes outside the lab; do not move lab files out of the lab to keep them.

First return to the recorded lab root and inspect it. If a `STOP` line appears or the location is not your lab, **stop**.

```sh
if test -n "$lab_root" &&
   cd "$lab_root" &&
   test "$(pwd -P)" = "$lab_root"; then
  pwd -P
  ls -a . ./bin ./handoffs ./saved
else
  printf '%s\n' 'STOP: the recorded lab root is empty or does not match your location.'
fi
```

Remove challenge artifacts first, using [challenge cleanup](#challenge-cleanup). Then compare the listing with the inventory of the guided lab: six scripts in `./bin`, two directories in `./handoffs` (one containing `notes.txt`), and two files in `./saved`. If you see anything else, such as an editor backup file, identify it before deciding. Remove such a file by its exact name only if you know it was created in this lab, for example by your editor while you edited a lab script. If you cannot identify it, stop.

Run each command separately, answering each prompt only after checking its target. If you are cleaning up an incomplete attempt, some of these artifacts were never created: use the listing above as your inventory, and run only the commands whose target the listing shows. If you do run a command for a name that the listing does not show, an error saying that this name does not exist is expected, and nothing was changed. Any other failure, such as a permission error or a prompt that names a different target, is unexpected: stop and inspect before continuing.

```sh
rm -i ./bin/hello.sh
rm -i ./bin/crlf-demo.sh
rm -i ./bin/show-args.sh
rm -i ./bin/make-handoff.sh
rm -i ./bin/set-e-demo.sh
rm -i ./bin/explicit-check.sh
rm -i './handoffs/release notes/notes.txt'
rm -i ./saved/release-notes.txt
rm -i ./saved/noclobber-probe.txt
rmdir './handoffs/release notes' ./handoffs/interrupted
rmdir ./bin ./handoffs ./saved
ls -a .
```

**Checkpoint:** the lab root contains only `.` and `..`. If `rmdir` reports that a directory is not empty, it may still have removed the other named directories: run `ls -a .`, inspect what remains with `ls -a`, remove only identified lab artifacts individually, and retry `rmdir` on the remaining directories. Do not add recursive or force options.

Finally, leave the lab and remove its empty directory with the prerequisite's guarded helper. It removes the recorded path only after confirming that you are inside it, and it ends the lab shell only after the removal is confirmed.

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

**Checkpoint:** `Lab directory removed.` appears and the child shell ends. On failure, the shell stays open: run `pwd -P`, inspect `ls -a "$lab_root"` if the variable is set, and remove only identified remaining files by name from the verified lab root before retrying. After successful cleanup, return to the [completion criteria](#completion-criteria) to finish O5.

## Practical Challenges

### Build: replace a colleague's unsafe archive script

A colleague wrote `archive-note.sh`, which copies a reviewed note from `./notes/<label>.txt` to `./archive/<label>.txt`. They report that it ran without errors on their own computer. The team rule is: **a reviewed note in the archive must never be lost or silently changed.** The colleague adds a request: "If the archive already exists, just overwrite it; it's faster."

Your job: find the draft's defects from evidence, justify how an existing archive entry must be handled, and write `archive-note-safe.sh` that meets the contract below. No command recipe is supplied for your solution.

#### Set up the supplied challenge files

The next two blocks are **lab infrastructure**. Run them from the verified lab root. They create a `./challenge` directory with three reviewed notes, one existing archive entry owned by the team, a saved copy of that entry, and the colleague's draft.

**Run this setup once.** First run `ls -a .` in the verified lab root and confirm that it shows no `challenge` entry. If `./challenge` already exists, for example because an earlier attempt was interrupted, do not run the two blocks again. They are not safe to repeat: the `cp -i` line would offer to replace the saved copy, your only reference for the supplied state, with whatever the archive contains now. Go to [Resume an interrupted challenge](#resume-an-interrupted-challenge) instead.

```sh
mkdir ./challenge ./challenge/notes ./challenge/archive ./challenge/saved
printf '%s\n' 'note=release' 'status=reviewed' > ./challenge/notes/release.txt
printf '%s\n' 'note=release notes' 'status=reviewed' > './challenge/notes/release notes.txt'
printf '%s\n' 'note=ops-review' 'status=reviewed' 'revision=2' > ./challenge/notes/ops-review.txt
printf '%s\n' 'note=ops-review' 'status=reviewed' 'revision=1' 'owner=team' > ./challenge/archive/ops-review.txt
cp -i ./challenge/archive/ops-review.txt ./challenge/saved/ops-review.txt
cmp ./challenge/archive/ops-review.txt ./challenge/saved/ops-review.txt
printf 'Saved copy comparison status: %s\n' "$?"
```

```sh
cat > ./challenge/archive-note.sh <<'EOF'
#!/bin/sh
# archive-note.sh: a colleague's draft. It contains deliberate defects.
# Run it only with the four supplied labels, from the verified challenge directory.
set -e
label=$1
cp ./notes/$label.txt ./archive/$label.txt && printf '%s\n' "archived $label"
printf '%s\n' 'archive-note.sh: done'
EOF
```

**Checkpoint:** the comparison status is `0`. `./challenge` contains `archive-note.sh`, `notes`, `archive`, and `saved`. Read the draft before running it.

**Safety boundary for the draft.** The draft does not validate its label and leaves expansions unquoted. With an arbitrary label it is **not** confined to `./challenge`: a label containing `..` or `/` could make it read or write elsewhere, and a label containing `*` could be expanded into the names of existing files and copy or overwrite several of them. It is safe in this lab only under two conditions: you run it from the verified `./challenge` directory, and you use exactly the four supplied labels below, which contain no `/`, no `..`, and no pattern characters. Never run it with any other label, and do not test traversal or pattern labels against it.

Enter the challenge directory with a verified location:

```sh
if test -n "$lab_root" &&
   cd "$lab_root/challenge" &&
   test "$(pwd -P)" = "$lab_root/challenge"; then
  pwd -P
  ls -a . ./notes ./archive
else
  printf '%s\n' 'STOP: could not verify the challenge directory.'
fi
```

The four supplied labels for the draft, run with `sh ./archive-note.sh LABEL` from that directory, are: `release`, `'release notes'` (quoted at the call site), `missing` (no such note exists; nothing needs to be deleted to create this case), and `ops-review` (an archive entry already exists).

#### Resume an interrupted challenge

Use this route only when `./challenge` already exists from an earlier attempt. Skip it on a first, uninterrupted attempt.

1. **Return and inspect, changing nothing.** If the lab shell closed, follow [Resume an interrupted session](#resume-an-interrupted-session) first. Enter the challenge directory with the verification block above. Then run `ls -a . ./notes ./archive ./saved`, read the saved copy with `cat ./saved/ops-review.txt`, and run `cmp ./archive/ops-review.txt ./saved/ops-review.txt`, reading its status immediately. Do not run the setup blocks, and answer no to any prompt that offers to replace a file.
2. **Decide whether the saved copy is trustworthy.** A `cmp` status of `0` shows only that the two files are equal now. It does not show that either of them is the supplied original: if the saved copy was replaced after the draft changed the archive entry, both files are equal and both are wrong. The evidence is the content. The saved copy is trustworthy only if `cat` shows exactly the four lines that the setup block wrote to the team's entry: `note=ops-review`, `status=reviewed`, `revision=1`, and `owner=team`.
3. **If the saved copy is trustworthy,** continue. A `cmp` status of `1`, or an extra entry such as `./archive/release.txt`, means that the draft already ran: record what you observe and continue with the restoration in task 2. If nothing differs from the supplied state, continue with task 1.
4. **If the saved copy is missing or shows anything else, stop this attempt.** Do not continue with the tasks, and do not repair the files by typing their content again. Follow [challenge cleanup](#challenge-cleanup): write the inventory, remove each identified challenge file by its exact name with its own `rm -i` command, and remove the empty directories with `rmdir`. Never use a recursive option, a wildcard, or an automatic reset. When `ls -a .` in the verified lab root no longer shows `challenge`, run the setup blocks once and start the challenge again from task 1.

#### Tasks

1. **Predict and test (O2, O5).** For each supplied label, predict the output, status, and change to `./archive`, then run the draft. Record the command, the messages, the status, and `ls -a ./archive` after each run, and compare `./archive/ops-review.txt` with `./saved/ops-review.txt`. For every observation, name the line and defect that caused it. Explain in particular why the script printed `archive-note.sh: done` and ended with status `0` after a failed copy.
2. **Restore the supplied state (O5).** Write down every change the draft made. Then return `./archive` to its supplied state using techniques from the prerequisite: remove only what the draft created, by explicit name, and restore the team's entry from `./saved`. Prove with `cmp` and `ls -a` that the archive matches its supplied state.
3. **Justify the refusal (O4).** The team rule already determines what your script does when the archive entry exists: it refuses and leaves the entry unchanged. Silently overwriting fails the rule. In your notes, explain what could be lost if a reviewed entry were overwritten, use the team rule to justify rejecting the colleague's request, and propose one alternative that keeps the existing entry for the case where a newer revision must be archived.
4. **Correct (O2–O4).** Write `archive-note-safe.sh` in `./challenge` with your editor. Contract:
   - exactly one argument, a label checked with the guided lab's label rule before anything changes;
   - every expansion quoted;
   - status `2` for invalid invocation or label, `1` for a missing source, an existing destination, or any failed step, and `0` only after `cmp` confirms that the archived copy matches its source;
   - messages on standard error;
   - an explicit check after every step that changes something, and no reliance on `set -e`;
   - an explicit refusal, with a message, when the destination exists;
   - no removal command, no path outside `./challenge`, and no Bash-specific feature. To check the last point yourself, use only the POSIX constructs taught in this module and its prerequisite.
5. **Evidence (O3, O4).** Before running your script, write a test table with the expected status and archive change for each of these seven runs, in this order: no argument; `../release`; `release`; `'release notes'`; `missing`; `ops-review`; `release` again. Then run them from `./challenge` and record the observed status, the message, and `ls -a ./archive` after each run. Finish with `cmp` of `./archive/ops-review.txt` against `./saved/ops-review.txt`, and of each new archive entry against its source.
6. **Explain set -e (O4).** State which command in the draft `set -e` did not protect, and why.

**Deliverables:** your observation table for the draft with the defect behind each observation, the restoration evidence, your justification for refusing the overwrite and your proposed alternative, `archive-note-safe.sh`, the seven-run test table with expected and observed results, the comparisons, your `set -e` explanation, and the cleanup inventory and result. Associate them with O2–O5. Keep notes outside the lab.

**Acceptance:**

- each draft observation is attributed to a defect with evidence;
- the archive was restored to its supplied state and this was verified before your script ran;
- the refusal to overwrite is justified by the team rule, with the risk explained and an alternative that keeps the existing entry;
- all seven runs match the stated expectations: `2`, `2`, `0`, `0`, `1`, `1`, `1`, with nothing created by the refused runs;
- `./archive/ops-review.txt` is byte-identical to `./saved/ops-review.txt` afterwards, and the three notes are unchanged;
- no run produced status `0` without a successful `cmp`;
- the script uses only constructs taught in this module and its prerequisite, and therefore no Bash-specific feature; it contains no removal command and no path outside `./challenge`;
- cleanup succeeds without touching unrelated files.

Missing evidence for any item means **not yet passed**. Renaming the guided script is not enough: the challenge requires diagnosing a draft, copying with verification, and justifying a refusal.

**Optional hints:** order the checks so that every refusal happens before the first change. Ask what happens if your copy step creates the destination and then fails. Use one variable for the source path and one for the destination path, and quote both everywhere. `cmp` reports through its status, just like `test`.

**Next:** answer the [assessment questions](#questions) and review the [completion criteria](#completion-criteria) while the files still exist.

### Challenge Cleanup

After evidence review, return to the verified lab root and inspect `./challenge`, `./challenge/notes`, `./challenge/archive`, and `./challenge/saved` with `ls -a`. First write your **inventory**: every file that exists there, and whether it was supplied, created by the draft, or created by your script. The expected files are the two scripts, the three notes, the saved copy, `ops-review.txt` in the archive, and the two entries your script created there. Account for any extra file, such as an editor backup, by name before deciding what to do with it. After an interrupted attempt, some of the expected files were never created: remove only what your inventory shows.

Then remove each file with its own `rm -i` command, quoting the spaced names, remove the three empty child directories with `rmdir`, and then `./challenge`. Inspect unexpected files individually; do not delete the tree as a whole. Finish with the [guided lab cleanup](#cleanup-after-assessment). A reviewer should assess your evidence before these artifacts are removed.

## Knowledge Assessment

### Questions

Answer all nine questions before moving to the [answer guidance](#answer-guidance). Each answer must explain the mechanism and the safe next action, not just name a command. Write the answers in your personal notes outside the lab.

1. **Q1 — O1:** Compare `sh ./make-handoff.sh` with `./make-handoff.sh`. What does each need, and why does `make-handoff.sh` without `./` usually fail? What do statuses `126` and `127` tell you, and why are they not enough on their own?
2. **Q2 — O2:** In a teammate's version, the label `release notes` produced a usage error, and in another version it created a directory named `release`. Explain both outcomes and the two places where quoting is required.
3. **Q3 — O2:** A script sets `TARGET=demo` and exits; the parent shell still has no `TARGET`. Why? How would you pass a value to a child for one command only? Why does a script not inherit your shell's `set -C`?
4. **Q4 — O3:** Why does the script check all input before creating anything? Why do messages go to standard error? What does a caller learn from status `2` compared with `1`, and why does a status of `2` alone not prove that the validation ran?
5. **Q5 — O3:** Why does the label rule reject a slash, a leading hyphen, and a leading dot? The pattern `*/*` contains `*`: why can it not select files? Name one thing the rule does not guarantee.
6. **Q6 — O4:** Distinguish *safe to rerun* from *idempotent*. A failed earlier run left an empty handoff directory: what does `make-handoff.sh` do, and what should a person do?
7. **Q7 — O4:** A script begins with `set -e`, yet a failed copy ends with `done` and status `0`. Give two positions in which `set -e` does not apply, one kind of mistake it can never detect, and the safer alternative.
8. **Q8 — O1/O5:** A script runs with `sh ./name.sh`, but `./name.sh` fails after a colleague saved it on another system. One shell says "not found", another "bad interpreter", and the file clearly exists and is executable. What do you inspect, and what do you expect to find?
9. **Q9 — O5:** Why does cleanup remove artifacts by name, instead of letting a script delete its own output? Why did the challenge ask for an inventory first?

### Answer Guidance

Compare your explanations with these points after answering. Equivalent correct reasoning is acceptable; naming a command without explaining its effect is insufficient.

- **Q1:** `sh ./file` runs the `sh` interpreter, which reads the file; only read permission is needed. `./file` executes the file itself, which needs the execute bit and, on common systems, uses the `#!` line to choose the interpreter. A name without `/` is searched in `PATH`, which does not include the lab. POSIX requires `127` for a command that is not found and `126` for one that is found but cannot be executed. They are not enough on their own: an interpreter failure can produce either value depending on the shell, so check the name, the mode, and the file's bytes.
- **Q2:** The usage error came from an unquoted argument at the call site: the script received two arguments and rejected the count. The `release` directory came from an unquoted `$1` or `$label` inside the script: word splitting turned one argument into two words. Quote at the call site and on every expansion inside the script.
- **Q3:** The script ran in a child process, which received a copy of the environment; its changes stay in that process. `TARGET=demo command` sets the variable for that one command. Shell options are per process: a script starts a new shell, so it must run `set -C` itself.
- **Q4:** A refusal before any change leaves nothing to inspect or repair; a failure after the first change leaves a partial artifact. Standard error keeps messages separate from results, so a caller can discard or capture output without losing errors. Status `2` means the call itself was invalid and must be corrected; `1` means a valid request was refused or failed, so the situation must be inspected. The shell can also exit with `2`, for example on a syntax error, so read the message too.
- **Q5:** A slash or `..` could make the label reach outside `./handoffs`; a leading hyphen could be mistaken for an option by a later command; a leading dot creates hidden names and covers `.` and `..`. In `case`, patterns only compare text; pathname expansion is a separate step that happens to unquoted command words. The rule does not guarantee the working directory, printable characters, length limits, letter-case uniqueness, or that `./handoffs` is a real directory.
- **Q6:** Safe to rerun means a repeat run causes no damage; idempotent means a repeat run reaches the same state and reports success. `make-handoff.sh` refuses the partial artifact with status `1` and does not repair it. A person inspects the directory, decides whether it is harmless, and removes or completes it deliberately.
- **Q7:** `set -e` does not apply to the condition of `if`, to non-final commands in `&&` or `||` lists, or to a command negated with `!`, and a failed command substitution in an `export` is masked, because the status of that line is the status of `export`. It cannot detect a command that succeeds while doing the wrong thing. Check each step explicitly with `if`, exit with a meaningful status, and verify the outcome, for example with `cmp`.
- **Q8:** Inspect the first line with `od -c`. Expect `\r` before `\n`: Windows line endings make the interpreter name `/bin/sh` plus a carriage return, which does not exist. The message and status differ between shells, so the bytes are the evidence. Save the file with LF line endings and recheck.
- **Q9:** Explicit names make every destructive target visible and reviewable; a script that deletes its own output can delete the wrong thing when its input or location is wrong, and removal cannot be undone. An inventory shows that you know every effect a script had before anything is removed.

Return to the [questions](#questions) to retry an explanation, or continue to the [completion criteria](#completion-criteria).

## Completion Criteria

Completion is **self-assessed**, or may be reviewed by a peer against the same criteria. It is not certification or independently verified professional competence. Reading the page or reproducing commands without explaining the results does not count as completion.

| Objective | Practice | Assessment | Required evidence | Pass criterion |
| --- | --- | --- | --- | --- |
| O1 — Run | Lab steps 4 and 5 | Q1, Q8 | Statuses of the explicit, direct, and name-only runs; mode before and after `chmod u+x`; `od -c` of your first script and of the CR LF fixture; both CR LF run observations; on a filesystem that forbids execution, the recorded status `126` that remains after `chmod u+x`, and the `sh ./...` runs | Each result is attributed correctly to lookup, permission, or interpreter; the learner explains why the CR LF failure is identified by its bytes rather than its message; on a filesystem that forbids execution, the learner explains the restriction as described below this table |
| O2 — Parameterize | Lab steps 3 and 6 | Challenge tasks 1 and 4; Q2, Q3 | Child output before and after `export`; one-command assignment result; parent unchanged after the child's change; noclobber probe results; quoted, unquoted, and `'*'` argument output | Inheritance, the parent's isolation, and option non-inheritance are shown and explained; spaced labels stay one argument in the learner's script; pathname expansion is explained |
| O3 — Validate and report | Lab steps 7 and 8 | Challenge tasks 4 and 5; Q4, Q5 | Six refusals with status `2` and `./handoffs` unchanged; the message visible with standard output discarded; the challenge's no-argument and `../release` runs | Every invalid input is refused before any change; statuses match the contract; messages are on standard error |
| O4 — Protect and rerun | Lab steps 9 and 10 | Challenge tasks 3 to 6; Q6, Q7 | Refused rerun with status `1` and `cmp` status `0`; refused partial artifact (the empty `interrupted` directory); the `set -e` demonstration and the explicit check's status `1`; the justification for refusing the overwrite; the seven-run table; final `cmp` results | No reviewed content is lost or changed; status `0` only after a successful `cmp`; refusals change nothing; the limits of `set -e` are stated correctly |
| O5 — Diagnose and clean up | Lab steps 5 and 10; guided and challenge cleanup | Challenge tasks 1, 2, and cleanup; Q8, Q9 | Each draft observation linked to a defect; the list of the draft's changes and the restoration evidence; the challenge inventory; final listings and the lab's removal | Each defect is linked to evidence; only lab artifacts are removed, each by explicit name; no recursive, forced, or wildcard removal; the lab directory is absent |

**Pass:** every row passes and every assessment answer contains the reasoning in the guidance or an equivalent correct explanation. There is no compensating score: a silent overwrite, a status `0` without verification, or a failed safety check cannot be offset by other successes. **Not yet passed:** any row lacks evidence, any supplied note or team archive entry ends changed, or any operation touches files outside the lab. If you cannot run a check in your environment, record it as unverified and leave completion pending. The one exception is direct execution on a filesystem that forbids it, which is covered next.

**If your filesystem forbids execution (`noexec`).** O1 can still pass without a successful direct run. Your evidence must show four things: the recorded direct-run failure with status `126` that remained after `ls -l` showed the owner's `x`; your explanation that the restriction comes from how the filesystem is mounted, not from the file's mode; the `sh ./bin/hello.sh` run, which demonstrates the explicit-interpreter route; and, as far as your evidence allows, how this case differs from a missing execute permission, where the mode shows no `x` and the failure disappears after `chmod u+x`. Record that a successful direct run and the interpreter failure of step 5 were not observed in your environment. Do not change mount options to obtain them.

Review O1–O4 and your explanations before deleting artifacts. Then perform the [challenge cleanup](#challenge-cleanup) and the [guided lab cleanup](#cleanup-after-assessment), and use their results to finish O5. Do not mark the module complete while cleanup is pending.

For remediation, explain the failed checkpoint, then either [resume](#resume-an-interrupted-session) your known workspace or clean up and start fresh from [step 1](#1-start-an-isolated-lab-shell). Fix a script in your editor and rerun only the affected checks; record evidence that the failed checkpoint now passes.

## Next Steps

If paths, quoting, or exit statuses still feel uncertain, revisit [Safe Terminal File Operations](terminal-file-operations.md). [Local Access and Synthetic Secrets](local-access-and-secrets.md) and [Local Git Change Management](git-change-management.md) are available and also require only that module; neither depends on this one, and this one does not depend on them. The [Foundations learning path](../learning-paths/foundations.md) shows all current modules and a suggested order.

[Local Processes and Logs](process-and-log-inspection.md) is available and has been run on Linux and, by a script, on one Mac; read its verification status first. It supplies small synthetic programs written as shell scripts, and this module helps you read them; it requires only [Safe Terminal File Operations](terminal-file-operations.md). Loops, functions, `trap`, option parsing with `getopts`, reading input with `read`, pipelines, and scheduling are later scripting topics that are also planned, with no links yet.

To practice further, extend `make-handoff.sh` in a fresh lab with one more validation rule and add its failure case to your test table before writing the code. To improve this module, use the [curriculum authoring guide](../curriculum-authoring-guide.md).
