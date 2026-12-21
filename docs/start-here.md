# Start Here

Never used a terminal? You are in the right place. In a few minutes you will open one, run your first command, and be ready for the first lesson.

Português (Brasil): [Comece aqui](start-here.pt-BR.md) (draft translation, pending human review).

## Why this is worth your time

Most servers, automation tools, and cloud services are controlled by typing commands. One careful command can fix a problem in seconds; one careless command can erase somebody's work. This course teaches you to work the careful way from day one: **know where you are, predict what a command will do, run it, and check the result.**

## What you need

- A computer with Linux or macOS. The labs have been run on Linux. On macOS, only the first three lessons have been run, by a script on one Mac. Windows and WSL are not supported in this beta.
- An ordinary user account and a personal folder where you can create files. You never need administrator access.
- No cloud account, paid software, or real password. Everything in the exercises is fictional.

The first lesson needs nothing else. Some later modules need more, such as Git or Python: see [Tools each module uses](course-guide.md#tools-each-module-uses).

## Open a terminal

**macOS:** press Command + Space to open Spotlight, type `Terminal`, and press Return. You can also open Finder, then Applications, then Utilities, then Terminal.

**Linux:** the details depend on your distribution. Look for an application called "Terminal" (or "Console") in your applications menu, or try the keyboard shortcut Ctrl + Alt + T, which works on many desktops.

A window opens with a line of text that waits for you. That line is called the **prompt**.

## Run your first command

The prompt means that the terminal is ready. It often ends with `$` or `%`. Type `pwd` and press Enter. It asks the computer "where am I?" and changes nothing. This is an **illustration only**, and the names are made up:

```text
learner@laptop:~$ pwd
/home/learner
```

Here `learner@laptop:~$` is the prompt, `pwd` is what you type, and `/home/learner` is the **output**, the computer's answer. Yours will show your own folder.

If you see the address of your folder, you have just run your first command.

## Entering a code block

In the lessons, commands appear in separate blocks. Four rules are enough to begin:

1. **Do not type the prompt symbol.** The course leaves it out. Spaces, quotation marks, and capital letters matter.
2. **Run one block at a time, in order.** Never paste a whole lesson.
3. **Keep a command that spans several lines together,** such as one that starts with `if` and ends with `fi`. If the prompt changes to `>`, the shell is waiting for the rest. Press Ctrl+C to discard what you typed, then check the block before you try again.
4. **Answer questions one at a time.** To confirm, type `y` and press Enter; to decline, type `n` and press Enter. On a system set to another language, a local word for yes may also confirm, so use `n` whenever you are unsure. Run a block that asks questions one line at a time, so that the next line is not read as your answer.

Then compare the result with the **Checkpoint** after the block. The course guide has the [full rules and examples](course-guide.md#entering-a-code-block).

## What STOP means

Making mistakes is part of learning, and some commands here fail on purpose: the lesson tells you before it happens. If the failure matches that description, continue as the lesson says. Anything else that does not match the description means **stop**. So does a line that begins with `STOP`, which comes from a safety check.

When you stop:

1. Do not go on with the lesson, and do not repeat what failed.
2. Do not delete, move, or overwrite anything. Keep whatever you do not recognize.
3. Only look: `pwd -P`, `ls -a`, and `cat` show information without changing it.
4. Continue only when you can explain what happened and the result matches the checkpoint, or follow the lesson's recovery instructions.
5. Still unsure? Leave everything as it is and [get help](course-guide.md#getting-help).

Stopping is a correct outcome, not a failure. Before your first lab, read the [complete rules for stopping](course-guide.md#what-stop-means) once; they apply to the whole course.

## Labs install nothing

No lab installs software, changes your computer's settings, or needs `sudo`. If a required tool is missing or too old, stop at that check. Installing it is your own decision, made outside the course; afterwards, start that module's lab again from its first step. Installing or changing software to get past a check is never part of a lab, and in Network Connectivity Diagnosis it means that you have not yet passed the module. See the [full explanation](course-guide.md#labs-install-nothing).

## Start the first lesson

Keep a sheet of paper or a text file nearby for your notes, outside the practice folder, because cleanup deletes that folder. Never write real passwords or keys in them.

**[Start Safe Terminal File Operations](modules/terminal-file-operations.md#try-this-first)**

You will create a small practice folder, work with a few fictional files, solve a deliberate mistake, and clean everything up. Your own files are not part of it.

Later, the [course guide](course-guide.md) has the module order, a glossary, and the details of everything above.
