# Start Here

Welcome. This guide helps you take your first steps in the DevOps Engineer Roadmap. It assumes you are comfortable using a computer, but it does not assume you have used a terminal before. It takes a few minutes to read, and then you go straight to the first activity.

Português (Brasil): [Comece aqui](start-here.pt-BR.md) (draft translation, pending human review).

## What you will do first

You will start with one module, [Safe Terminal File Operations](modules/terminal-file-operations.md). In it you will use a terminal to create a small practice folder, copy and organize a few fictional files, deal with a deliberate mistake, and then clean everything up. Nothing you do there touches your real files.

## Why terminal skills matter

Most servers, automation tools, and cloud services are controlled by typing commands, not by clicking. A terminal is fast and precise, and because it does exactly what you type, it also rewards care. The first module teaches a habit you will keep using: **know where you are, predict what a command will do, run it, and check the result.**

## What you need

- A Linux or macOS computer with a terminal. The labs are written for both, but they have been run on Linux only, in one reference setup: Ubuntu 24.04 in a disposable container, with `dash` as `/bin/sh` and the GNU versions of the standard utilities. macOS has not been tested. WSL and native Windows are not supported in this beta.
- An ordinary user account. You do not need administrator access, and you should not use it for these exercises.
- A personal folder you can write to, such as your home folder.
- No cloud account, no paid software, and no real passwords or keys. All data in the exercises is fictional.
- About as much patience as you would bring to any new skill. Durations vary by learner, so go at your own pace.

### Tools each module uses

Every module runs commands in a POSIX shell (`/bin/sh`) and uses standard utilities that Linux and macOS normally include, such as `ls`, `cp`, `mv`, `rm`, `cat`, `printf`, and `test`. Some modules need more. Each module lists its exact tools under **Prerequisites**; this table is a summary.

| Module | Also needs | Versions |
| --- | --- | --- |
| Safe Terminal File Operations | Nothing more | — |
| Local Access and Synthetic Secrets | `id`, `chmod`, `grep` | — |
| Local Git Change Management | **Git**, plus `find`, `sed`, `grep` | Git 2.32.0 or later is required, and the lab checks it. Only Git 2.43.0 has been run with the module. |
| Safe Shell Script Automation | A **plain-text editor** of your choice, plus `chmod`, `od` | Any plain-text editor works; a word processor is not suitable. |
| Local Processes and Logs | `ps`, `kill`, `head`, `tail`, `sleep` | The lab checks `ps`. `grep` is used only in optional steps. |
| Network Connectivity Diagnosis | **Python 3** and **curl**, plus `ps`, `kill`, `head`, `tail`, `sleep` | The lab's server refuses Python older than 3.8; the intended reference is Python 3.12 or later and curl 8. Only Python 3.12.3 and curl 8.5.0 have been run with the module. `ss` or `lsof` appear only in an optional observation. |

A minimum version comes from the features a lab uses; it is not a tested guarantee. Other versions and systems are untested, so treat an unexpected difference as a reason to stop.

### Labs install nothing

No lab installs software, and no lab step asks you to install or upgrade software or to change your computer's configuration. Some lab steps give settings that apply only inside the lab, such as the repository-local Git settings and lab-shell variables in Local Git Change Management; those are part of the lab. Global or system settings, and anything else outside the lab, are never changed as a lab step. Several modules check their tools before anything depends on them. If a required tool is missing or too old:

1. Stop at that check. Do not continue with the lab.
2. Installing or upgrading the tool is a separate decision about your own computer, made outside the course with your operating system's or organization's guidance. The course gives no installation commands, and it never needs `sudo` or administrator access.
3. If you later prepare a suitable environment yourself, come back and start that module's lab again from its first step, so that its checks run again before anything else. The module says how.

Installing or changing software as a step of a lab, for example to get past a check that stopped you, is something else: it is never part of a lab, and in Network Connectivity Diagnosis it means the module is not yet passed.

## Open a terminal

**macOS:** press Command + Space to open Spotlight, type `Terminal`, and press Return. You can also open Finder, then Applications, then Utilities, then Terminal.

**Linux:** the details depend on your distribution. Look for an application called "Terminal" (or "Console") in your applications menu, or try the keyboard shortcut Ctrl + Alt + T, which works on many desktops.

A window opens with a line of text that waits for you. That line is called the **prompt**.

## What a prompt looks like

The prompt tells you the shell is ready for a command. It differs between computers, but often ends with `$` or `%`. Here is an **illustration only. It is not a lab step**, and the names are made up:

```text
learner@laptop:~$ pwd
/home/learner
```

In this illustration, `learner@laptop:~$` is the prompt. You would type only `pwd` and press Enter. The next line, `/home/learner`, is the **output**: what the computer answers.

## Commands, prompts, and output

- **Do not type the prompt symbol.** When this course shows a command, it leaves out the `$`. Type or paste only the command itself.
- **Commands look like code blocks.** Output, when shown, is usually described in the text or in a "Checkpoint" below the block. Your output may differ in small ways, such as your own folder names.
- **Type exactly what you see.** Spaces, quotation marks, and capital letters matter.

### Entering a code block

A code block contains either one command or several. Most lines are **standalone commands**: each one is complete on its own line. Some commands span several lines and are complete only at their last line. This course calls them **compound commands**. For example:

- a check that starts with `if` and ends with `fi`, or starts with `case` and ends with `esac`;
- a line that ends with `&&`, `||`, or `|`, which continues on the next line;
- a line that ends with a backslash (`\`) as its very last character, which joins the next line to the same command;
- a **here-document**, which starts with a line such as `cat > ./bin/NAME <<'EOF'` and ends with a line containing only `EOF`. It writes the lines in between into a file, exactly as shown.

Work through a module like this:

1. **Run the blocks in the order the module gives**, one block at a time. Never paste several blocks, or a whole lesson, at once: some commands fail on purpose, and some ask a question that you must answer.
2. **Enter a compound command as one complete unit**, from its first line to its last. Paste all of its lines together, or type them all, before you expect any result.
3. **Answer questions one at a time.** When a block of standalone commands contains one that asks a question, such as `rm -i`, run those commands one line at a time and answer each question before you enter the next line. To confirm, type `y` and press Enter; to decline, type `n` and press Enter. Any other answer, including an empty one, may leave the file in place without a message. Otherwise the next pasted line can be read as your answer. A question asked inside a compound command, such as a typed confirmation, appears only after you have entered the whole unit.
4. **Inspect the result before you continue.** Compare it with the checkpoint after the block (see the next section).

While a compound command is still incomplete, the shell shows a **continuation prompt** at the start of each further line, often `>`, instead of its usual prompt. It means that the shell is waiting for the rest of the command. The continuation prompt is not part of the command: never type it. If it appears when you expected the command to be complete, something is missing, often a closing quotation mark. Nothing in the incomplete command has run yet, although earlier commands of the same block may have. Press Ctrl+C to discard the incomplete command, then check the block and your current state before you enter anything again.

## Checkpoints

After most steps the module gives a **Checkpoint**: a short description of what you should see. Compare it with what happened. If it matches, continue. If it does not, do not move on in the hope that it will not matter; stop and work out why first, as the next section explains.

## What STOP means

This section explains, for the whole course, what to do when a result is not what the module describes. Each module repeats the rules that matter at the point where you need them, and adds rules of its own, for example about which directory, repository, process, or address belongs to your lab, which process you may send a signal to, and when cleanup is allowed. Those local instructions always apply. This summary does not replace them.

Five situations can look alike, and they mean different things:

- **An expected failure** is part of the exercise. The module announces it in advance, usually with the label **Expected intentional failure** or in a checkpoint, often to show a safety control working. It counts as expected only if it matches the description: the same command, the kind of failure described, and the state that the checkpoint describes. An expected failure is not by itself permission to continue. Continue only when the checkpoint and its evidence match.
- **An unexpected failure** is any failure that the module did not announce, or an announced one that looks different, for example a different error, or a file that changed when it should not have. Treat it as an instruction to stop.
- **A printed `STOP` line** comes from a safety check inside a lab block: a condition that the block requires did not hold, so the block skipped the actions that depended on it.
- **An instruction to stop** in the text of a module applies when your result does not match the description, when a `STOP` line appears, or when you see a path, a file, or a process that you do not recognize.
- **Missing or contradictory evidence**, for example a checkpoint you cannot compare because an output is absent, or two observations that disagree, is also a reason to stop. Do not choose the observation that suits you. When a safety condition depends on evidence, such as proof that a directory or a process is yours, missing evidence means that the condition is not met.

**Stopping** means:

1. Do not continue past the affected step. Apart from the read-only inspection in item 4, run no further command from the module, in that step or in any later one, until the documented conditions for continuing are met, as item 5 explains. Do not try to force a command to work.
2. Do not repeat a failed block in the hope of a different result. Repeating a block is safe only where the module's recovery instructions say so.
3. Do not delete, move, or overwrite anything to make a step succeed. If you are not sure what a file or directory is, or whether it belongs to the lab, keep it exactly as it is. A leftover file is a small problem; a wrong removal may not be reversible.
4. Inspect with commands that only read, such as `pwd -P`, `ls -a`, and `cat`, or with the read-only helper programs that some labs supply. Read the message and the checkpoint before it.
5. Continue only from a state that you can explain and that matches the documented checkpoint. Otherwise use the module's recovery instructions (see the next section).
6. If you still cannot tell what is wrong, stop the exercise and [get help](#getting-help). Stopping is a correct outcome, not a failure.

## Recovery instructions

Every module explains what to do if you are interrupted, close the terminal, or make a mistake. Look for the section on resuming an interrupted session and for the notes about recovery next to the step where things went wrong. Use them instead of starting over blindly or repeating a failed block, and never delete things "to see if it helps". Cleanup removes only what the lab created, and only after the checks that the module describes.

## Getting help

If you study alone and a module tells you to seek help, or you cannot explain what you see:

- **Leave the lab as it is.** Keep every file, start nothing new, and delete nothing. Keep the lab shell open if you still have it. Some modules add rules for the wait, such as sending no signal; follow them.
- **Ask a person** who can look at the situation with you, such as an instructor, a mentor, or an experienced colleague. Show them the output that you saw, and the module step it came from.
- **Report a problem with a module itself** through the project's public GitHub Issues, as described in [How to give feedback](../README.md#how-to-give-feedback). It is an asynchronous, public channel, not real-time support: a reply can take time and is not guaranteed. Everything you post there is public. Never post credentials, tokens, keys, or personal information, and do not paste whole terminal sessions. Describe what happened in your own words, and include only the few relevant lines, after removing private paths, usernames, hostnames, and anything else that identifies you.

Help may not arrive soon. A lab that stays in place while you wait is not a problem. In the modules that start a program, the module says how long that program runs before it ends by itself.

## Where to keep your notes

The module asks you to record a few things, such as the path of your practice folder. Keep your own learning notes in a normal place **outside the practice folder**, because cleanup deletes that folder. A text editor or a sheet of paper works well, and your notes will survive cleanup.

- **Exercise files stay in the practice folder.** Files an exercise asks you to create or change must remain where the module puts them. Do not move them out just to keep them.
- **Never copy sensitive information into your notes.** Do not write real passwords, tokens, keys, or personal information, or paste sensitive terminal output. Fake examples in the modules are labelled as synthetic.
- **You may keep a short, safe summary** of what you observed, outside the lab, as your own record of progress.

## How to know you are done

Each module ends with **Completion Criteria**, a list of evidence you should be able to show. Go through it row by row. If evidence for a required item is missing, you have not passed that item yet, so repeat that part. If you could not produce the evidence, for example because a check stopped you or a tool is missing, the item stays **pending** (some modules say *unverified*) until you can. A correct explanation does not replace missing practical or safety evidence. This is **self-assessment**, not a certification, and the project does not check your results.

## Your path

The modules have a **recommended order**, shown below, and a few **required prerequisites**. Only the prerequisites are mandatory:

- Complete Safe Terminal File Operations first. Every other module requires it.
- After that, modules 2, 3, 4, and 5 can be taken in any order; none of them requires another.
- Network Connectivity Diagnosis requires Local Processes and Logs.

The recommended order:

1. **Start now:** [Find a starting directory](modules/terminal-file-operations.md#find-a-starting-directory) in the first module, [Safe Terminal File Operations](modules/terminal-file-operations.md). Read its Overview and Prerequisites first if you have not yet.
2. [Local Access and Synthetic Secrets](modules/local-access-and-secrets.md) (who may read or change a file, and what to share). Requires module 1.
3. [Local Git Change Management](modules/git-change-management.md) (recording and undoing changes). Requires module 1.
4. [Safe Shell Script Automation](modules/shell-script-automation.md) (writing a small script that checks its input and refuses to overwrite work). Requires module 1.
5. [Local Processes and Logs](modules/process-and-log-inspection.md) (finding out which program a process is, reading its logs as evidence, and ending it only when that is justified). Requires module 1.
6. [Network Connectivity Diagnosis](modules/network-connectivity-basics.md) (finding out why a request to a small service on your own computer fails, one layer at a time, without changing your network settings). Requires module 5.

The [Foundations learning path](learning-paths/foundations.md) explains why this order is recommended.

Every module has been run on Linux only, with documented limitations. Before you rely on a module's expected outputs, read the **Verification status** at the start of that module. It says what has and has not been tested, and on which systems. The Portuguese versions of the modules are drafts that are waiting for human review.

## Glossary

| Term | Meaning |
| --- | --- |
| Terminal | The window where you type commands and read answers. |
| Shell | The program inside the terminal that reads your commands and runs them. |
| Prompt | The text the shell shows when it is ready for a command, often ending in `$` or `%`. |
| Command | An instruction you type, such as `pwd`. |
| Argument | Extra information given to a command, such as a file name. |
| Output | What a command prints back. |
| Directory | A folder. |
| Path | The address of a file or directory, such as `/home/learner`. |
| Home directory | Your personal folder on the computer. |
| Permission | A rule about who may read, change, or run a file. |
| Secret | Information that must stay private, such as a password or key. The exercises use fake ones. |
| Git | A tool that records the history of changes to files. |
| Repository | A folder whose changes Git records. |
| Child shell | A separate shell started inside your current one, in the same terminal window. Its prompt may look different, and variables set inside it may not exist outside. Type `exit` to return. Some labs start one on purpose. |
| Checkpoint | A description of what you should see before moving on. |
| Disposable | Safe to delete. Practice folders are disposable. |
| Lab (lab directory) | The new practice directory you create for one module, also called its workspace. It belongs to you: the exercises change only what is inside it, as instructed, and its cleanup removes it. Its absolute path is the **lab root**. |
| Lab shell | The child shell you start for a module's lab. Some modules require you to keep it open until a stage is finished. |
| Lab infrastructure | A block that creates supplied files exactly, such as practice data or a small program that the lab provides. Run it once, as written. You are not assessed on its syntax. |
| Supplied program | A program that lab infrastructure creates for you, such as a small worker or server. Run it as the module describes, and never edit it. |
| Safety check | Commands inside a lab block that test a condition, such as your location or a recorded path, before an action. When the condition does not hold, they print a `STOP` line instead of acting. Some modules call such a block a *helper*. |
| Helper program | A supplied program whose only job is to observe and report, for example whether a lab program is still running. It sends no signal and changes no file. |
| Expected intentional failure | A failure that the module announces in advance as part of the exercise. See [What STOP means](#what-stop-means). |
| `STOP` line | A line beginning with `STOP`, printed by a safety check. Stop at the affected step, and run no further command from the module until the documented conditions for continuing are met; see [What STOP means](#what-stop-means). |
| Continuation prompt | The prompt, often `>`, that the shell shows while a command is incomplete. Never type it. |
