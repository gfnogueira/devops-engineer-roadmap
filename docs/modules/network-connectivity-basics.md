# Network Connectivity Diagnosis

## Overview

**Competency:** `network-connectivity-basics` · **Level:** Foundations · **Assessment revision:** 1

A program on your computer "cannot reach the service". Someone suggests the usual answers: the firewall is blocking it, DNS is broken, restart everything. In this module you learn to answer with evidence instead. You start a small web service of your own on your own computer, send it requests, and watch different requests fail in different ways. For every result you ask which layer the evidence describes and which layers it says nothing about.

The reasoning follows the layers of a request, one at a time:

1. **Name:** which addresses did this client get for the name it was given?
2. **Address:** which address did the client try, and which address does the service actually use?
3. **Process:** is the service process running now, and where did it say it would listen?
4. **Connection:** was a TCP connection established?
5. **Response:** did an HTTP response arrive, and with which status code?
6. **Diagnosis:** which layer failed, what does the evidence not show, and what is the smallest justified next action?

A result at one layer does not prove the next one. A name that resolves does not show that anything accepts connections. An open port does not show that the application works. A failed request does not show that a firewall is involved. You follow **Learn → Practice → Build → Validate**: read the concepts, work through a guided lab with a supplied server, diagnose a different situation in the challenge, then compare your evidence with every completion criterion. You are assessed on your reasoning and evidence, not on remembering command names.

**Verification status: run on Linux in one reference environment and, by a script, on one Mac, with documented limitations.** The text, the supplied programs, and the linked sources were reviewed on 2026-12-14. On the same date the module was run on Linux in one disposable reference environment (Ubuntu 24.04 on arm64, Python 3.12.3, curl 8.5.0, `dash` as `/bin/sh`, no network other than loopback): the guided lab in its documented order, the challenge solved with a reference solution rather than by a learner, the recovery and resume routes, and selected failure, signal, lifetime, and safety checks, including one server that ended by itself after its nominal lifetime. That run produced five findings; the supplied server's handling of one unusual kind of file and two of its log messages were corrected, several explanations were clarified, the affected checks were run again, and an independent review followed. This revision differs from the one last run only in its explanations: every command block and both supplied programs are byte-identical to it, but this exact text was not run again from beginning to end. On 2026-12-22 a script also ran the guided lab, the challenge with the same reference solution, and negative and recovery scenarios on one Mac (macOS 27.2.1, Apple silicon, the Python 3.9.6 that Apple's developer tools supply, curl 8.7.1, `/bin/sh` provided by `bash` 3.2), in a disposable home directory. Every check passed, with one difference from Linux, which step 11 now describes: on the Mac the failed connection ended with a timeout (`curl` status `28`) instead of a refusal (status `7`). In both environments, commands were sent by a script at machine speed; no learner has worked through the module, and the knowledge questions, a real terminal closure, and how long the module takes were not tested. Not validated: other macOS versions and a real macOS home directory, other Linux systems, WSL (not supported in this beta), other Python and `curl` versions, and behavior across different computers. Outputs described below match what was observed in the Linux environment, and step 11 also describes what was observed on the Mac; they are expected results anywhere else. If your system differs, investigate before assuming a mistake, and stop if a safety check does not behave as described. Details: [Linux validation report](../validation/network-connectivity-basics-linux-l1-net-closure.md) and [macOS validation report](../validation/network-connectivity-basics-macos-validation.md).

## Why It Matters

"It cannot connect" is one of the most common reports in operations work, and one of the most commonly misdiagnosed. A connection involves several separate steps: a name becomes an address, a client connects to an address and a port, a program must be accepting connections there, and that program must answer the request correctly. Each step can fail on its own, and each failure leaves different evidence.

Guessing at the cause is expensive and sometimes dangerous. Opening a firewall port that was never involved widens what other machines can reach. Changing name-resolution settings can break unrelated programs. Restarting a healthy service interrupts its users and can change the very details, such as its port, that a client depends on. Ending a process that merely occupies a port can stop someone else's work.

Engineers who run services therefore separate questions: *which endpoint did the client use*, *what is listening there*, *what did the server record*, and *what does the evidence justify*. This module practices those habits on a service bound to your own computer's loopback interface, with synthetic data. Larger topics, such as name servers, routing, firewalls, encrypted connections, and containers, use the same reasoning at a larger scale; they are outside Foundations.

## Prerequisites

**Required competency:** [Local Processes and Logs](process-and-log-inspection.md), and through it [Safe Terminal File Operations](terminal-file-operations.md). You should be able to:

- start a program in the background with its own pair of log files, save `$!` immediately, and explain the role of `$$`;
- tell a program's startup line and final line from historical records, and say why a PID in a log is not proof of identity;
- read a helper's verdicts `ACTIVE`, `ENDED`, `NOT STARTED`, and `UNRESOLVED`, and treat `UNRESOLVED` as unknown, never as ended;
- request `TERM` only from the original lab shell after a confirmation, and keep the request, the program's report, and the observed end apart;
- clean up only after every lab program has ended, removing identified files by explicit name with `rm -i` and `rmdir`.

This module reuses those rules without teaching them again. If any of them feels uncertain, revisit the prerequisite first.

**Not required:** [Safe Shell Script Automation](shell-script-automation.md), [Local Access and Synthetic Secrets](local-access-and-secrets.md), and [Local Git Change Management](git-change-management.md). The supplied programs are explained below; you are not assessed on writing them.

Required environment:

- A local Linux or macOS computer with `/bin/sh`, `python3`, `curl`, `ps`, `kill`, and the utilities used in the prerequisite (`env`, `pwd`, `ls`, `mkdir`, `cat`, `printf`, `head`, `tail`, `sleep`, `cmp`, `cp`, `mv`, `rm`, `rmdir`, `test`, `sh`). Step 2 checks `python3`, `curl`, and `ps` before any step depends on them.
- **Python:** the supplied server is written for Python 3 and uses only its standard library. The intended reference is Python **3.12 or later**. The server refuses to run on Python older than 3.8, because it uses nothing newer than 3.8; that is a feature requirement, not a support claim. **Only Python 3.12.3, on one Linux system, and Python 3.9.6, on one Mac, have been run with this module**; other versions were checked for syntax only.
- **curl:** the intended reference is curl **8.x**. The options used are long-established, but **only curl 8.5.0, on one Linux system, and curl 8.7.1, on one Mac, have been run with this module**. The wording of its diagnostic output differs between versions, and some lines described below may be worded differently or missing in yours; [reading curl results](#reading-curl-results) explains which evidence does not depend on that wording.
- An ordinary user account and a writable, personal local directory, as in the prerequisite's [starting-directory walkthrough](terminal-file-operations.md#find-a-starting-directory).

No administrator access, internet access, cloud account, Docker, or paid service is needed. Never add `sudo` to a command in this module. Do not install or change software as a step of this module: if a tool is missing, step 2 tells you to stop. Installing a missing tool is a separate decision about your own computer, made outside this module; if you make it, come back and start the lab again from step 1, so that step 2's checks run again before anything depends on them. On macOS, typing `python3` on a computer without Apple's command-line developer tools may open a dialog offering to install them; installing them is your own decision, outside this module, and the module does not depend on it. Everything you need for diagnosis is explained below.

The terms **expected failure**, **printed `STOP` line**, **instruction to stop**, and **seeking help** mean exactly what they mean in the prerequisite; see its [Prerequisites section](process-and-log-inspection.md#prerequisites). In short: stopping means running no further command from the module, sending no request and no signal, and deleting nothing, while you inspect with read-only commands and the lab's read-only helper. The supplied server ends by itself after a nominal lifetime, described under [the lab server and its lifetime](#the-lab-server-and-its-lifetime); that limit belongs to this lab program only. [Start Here](../start-here.md#entering-a-code-block) explains how to enter code blocks, and [What STOP means](../start-here.md#what-stop-means) explains the same terms for the whole course. The instructions in this module apply in addition, where they appear.

Messages printed by `curl`, Python, the shell, and other utilities depend on their versions and your language setting, so a quoted message may be worded differently on your system. Identify results by exit statuses, HTTP status codes, the lines the supplied programs write, and the helper's verdicts. The supplied programs print their own fixed English text on every system.

## Learning Objectives

By the end, you can:

- **O1 — Locate the service endpoint from evidence:** start the supplied lab server, confirm with process evidence that the process is the run you started, and read the address and ports it recorded in its own startup line. Validate an endpoint against that record before sending a request to it. Explain why a process listing, a listening socket, a startup record, or a successful connection does not, on its own, establish which program answered or who owns an endpoint.
- **O2 — Separate the layers of a request:** for a given request, determine which addresses a name resolved to for one program, which address and port the client tried, whether a TCP connection was established, and whether an HTTP response arrived. Use the client's exit status, its verbose output, the HTTP status code, and the server's records together, and distinguish evidence you observed from an address mapping you supplied yourself.
- **O3 — Interpret failures without overclaiming:** distinguish a name-resolution failure, a failure to connect, an explicit refusal, a timeout during connection, a timeout after the connection was established, and an HTTP error status. Correlate each client observation with server evidence, and reject unsupported conclusions about firewalls, name resolution, restarts, and service health.
- **O4 — Choose a proportionate next action and verify it:** choose the smallest action the evidence justifies, carry it out without probing unrelated ports, changing host networking, or ending a process you have not confirmed, and verify the result with client and server evidence.
- **O5 — Recover and clean up:** handle an occupied port, a failed start, a server that ended by itself, and a lost shell using observation, a new run label, and confirmed `TERM` only. Establish that no lab server remains active before removing lab files by explicit name.

## Core Concepts

### Names, addresses, and ports

A **hostname** such as `localhost` is a name for a computer. Programs cannot connect to a name; they connect to an **IP address**, such as `127.0.0.1` (an IPv4 address) or `::1` (an IPv6 address). A **port** is a number from 1 to 65535 that selects one service on that address. An address together with a port, written `127.0.0.1:8080` for IPv4, is an **endpoint**.

The **loopback interface** is a network interface that exists only inside your computer. Traffic to `127.0.0.1` or `::1` never leaves the machine. Loopback is **local to the computer, not private to you**: other user accounts and programs on the same computer can connect to a loopback endpoint too. This is why the lab uses only synthetic data and why its server answers only simple, harmless requests.

### Name resolution

**Name resolution** turns a name into one or more addresses. A program usually asks a library of the operating system, which consults local files, caches, or name servers depending on the system's configuration. Three facts matter for diagnosis:

- A name can resolve to **several addresses**. `localhost` commonly resolves to both `::1` and `127.0.0.1`, in an order that depends on the system.
- Resolution is done by **each client**, at the time it runs, and two programs can get different answers. Some programs treat `localhost` specially instead of asking the system; the standard for special-use names allows application software to do so ([RFC 6761, section 6.3](https://www.rfc-editor.org/rfc/rfc6761#section-6.3)).
- Successful resolution shows only that the client got addresses. It says nothing about whether anything accepts connections at those addresses.

This lab never connects to an address merely because a name resolved to it. Where it needs a name in a request, it gives `curl` an explicit mapping from that name to `127.0.0.1`. Such a mapping is something **you supplied**, not evidence of how the name resolves. The module keeps these two kinds of evidence apart.

### Listening, connecting, and responding

A server program that wants connections **binds** a socket to an endpoint and then **listens** on it. A client **connects** to an endpoint. For the TCP connections used here, establishing a connection is a short exchange handled by the operating systems of both sides. Only after the connection is **established** does the client send an HTTP **request**, and only then can the server send an HTTP **response** with a **status code**, such as `200` (the request succeeded), `404` (the server cannot find the requested resource), or `503` (the server is not ready to handle the request).

Several facts follow:

- An endpoint where nothing listens usually rejects a connection attempt immediately. On your own computer, `curl` then reports that it failed to connect, and its verbose output often says that the connection was **refused**.
- A port can be **in use without accepting connections**. The lab server holds a second port, which it calls `reserved`, that it bound but never listens on. Nothing else can listen on that exact endpoint while the server holds it, and connections to it fail. How they fail depends on the operating system. On the Linux system where this module was run, the attempt was refused at once. On the Mac, it received no answer at all, and `curl` gave up when its connection time limit was reached.
- A port is **not reserved for you after your program ends**. Once a listener closes, any program on the computer may take the same port: sometimes at once, sometimes only after a delay, because the operating system can keep recent connections on that port in a closing state for a while, and socket options affect whether a new bind is allowed during that time. So neither the disappearance of a listener nor the end of its process guarantees that a new bind succeeds immediately, and neither makes the port yours. A port number you used earlier is therefore not evidence about what is there now. This lab never sends a request to an endpoint that your current server does not record.
- A server that is started with port `0` asks the operating system to choose a free port. The lab server does this, so it avoids ports that other programs already use, and it prints the port it received.
- If a program asks for a specific endpoint that is already in use, the operating system refuses, and the program usually reports **address already in use**. The program that already holds the port is the **occupant**. Its presence tells you nothing about whether it is healthy or whose it is.

### Evidence at each layer

Different evidence establishes different facts. Keep them apart:

| Fact | Evidence in this lab | What it does not establish |
| --- | --- | --- |
| Current process state | The helper's `ACTIVE` verdict: a working `ps` shows the recorded PID running the expected command, and the log has no final line | That the process is listening now, or that it answers correctly |
| Historical startup record | The server's startup line, `listening=127.0.0.1:N reserved=127.0.0.1:M` | That the ports are still held: it records what was true at startup |
| Current listener observation (optional) | A listing from `ss` (Linux) or `lsof` (macOS) that shows a socket listening on `127.0.0.1:N` | Which program owns it (unless the tool shows a process you can confirm), or that the application works |
| Name resolution | The addresses one program received for a name | That anything accepts connections there, or that another program gets the same answer |
| Established TCP connection | In `curl -v` output, the lines beginning `>`: `curl` sends a request only on an established connection. Many versions also print a line saying that the connection was made, such as `* Connected to ...` (curl 8.5.0) or `* Established connection to ...`; its wording, and whether it appears, vary by version | That the server received or processed the request, that a response will arrive, or which program accepted the connection |
| HTTP response | `curl` exit status `0` together with a three-digit HTTP code other than `000` | That the application is healthy: `404` and `503` are responses too |
| Server-side request record | A **new** `request:` line in the server's log, naming the path, the status the server chose, and the outcome: `written` (the write succeeded: the server handed the response to the operating system), `not written: ...` (the server did not attempt to write), or `write failed: ...` (the attempt failed) | That the client received the response: `written` is not delivery. A line that was already in the log says nothing about a later request |
| Response content | For `/health` only, the body contains `label=net-1 pid=P` with your PID. Other paths return their own documented content, without label or PID | On its own, which program answered: text can be copied. It supports identity only together with the confirmation and a new server record |

No single row establishes who answered a request; [occupied ports and unexpected responders](#occupied-ports-and-unexpected-responders) shows how the lab combines them.

The **endpoint confirmation** used before every request in this lab combines the first two rows with the shell evidence from the prerequisite: the server must be `ACTIVE`, the PID must be the one your lab shell saved, your lab shell must be its parent, and the port you typed must be one of the ports in its startup line. That is the strongest ownership evidence this lab has, and it is still not proof against a deliberate adversary.

### Reading curl results

`curl` sends a request and reports what happened through several separate channels. The lab always uses the same command form:

```text
curl -q --noproxy '*' -sS --connect-timeout 3 --max-time 5 -w '\nHTTP code: %{http_code}\n' URL
printf 'curl status: %s\n' "$?"
```

This general form is shown only to explain its parts; the lab blocks below supply the URL.

- `-q`, which must come first, makes `curl` ignore a personal configuration file, so options you set elsewhere cannot change the result.
- `--noproxy '*'` tells `curl` not to send the request through a proxy, even if one is configured in your environment. A proxy would answer instead of the lab server and contaminate the evidence.
- `-sS` hides the progress display but still prints an error message on failure.
- `--connect-timeout 3` limits only the time to establish the connection. `--max-time 5` limits the whole transfer. Every request in this lab is bounded.
- `-w '\nHTTP code: %{http_code}\n'` prints the HTTP status code after the response body.
- `-v`, added in some steps, prints diagnostic lines: lines starting with `*` are `curl`'s own information, `>` lines are what it sent, and `<` lines are what it received. The `*` lines are worded differently between `curl` versions, and some versions print fewer of them; the `>` and `<` lines show the HTTP request and response themselves.

Read the **exit status** and the **HTTP code** together:

| curl status | HTTP code | What it means | What it does not mean |
| --- | --- | --- | --- |
| `0` | `200` | An HTTP response arrived with status `200` | That the content is correct or the service healthy in general |
| `0` | `404`, `503`, or another code | A response arrived; the server reported a problem with this request | A network fault: the network worked |
| `6` | `000` | `curl` could not resolve the host name | That the service is down |
| `7` | `000` | `curl` failed to connect to the host | Which reason applies: read the verbose output; "refused" is one possible reason |
| `28` | `000` or a code | The time limit was reached | Which phase timed out: the verbose output shows whether a connection was established first |

`000` is what `curl` prints for `%{http_code}` when it has no HTTP status code to show; it is **not** a status that any server sent. (The `curl` manual does not state this value; it was observed with curl 8.5.0 when this module was run.) A status other than those above is a different failure; read `curl`'s error message and stop if you cannot explain it.

The lab never uses `--fail`. With that option `curl` turns HTTP error responses into exit status `22`, which would hide the difference between "the server answered with an error" and "no response arrived", the very difference you are learning to see.

### Timeouts

A **timeout** is a limit chosen by a program, not a diagnosis. Two cases look alike in the exit status and mean different things:

- **Timeout during connection:** no connection was established before the limit. Possible reasons include an endpoint that silently drops connection attempts, a congested network, or a distant host. This lab does **not** set out to create this case, because doing so on purpose would require changing firewall or routing settings. On macOS, step 11 produced it anyway when this module was run there, because the system left the connection attempt unanswered. On Linux you learn it as a concept only.
- **Timeout after connection:** the connection was established, the request was sent, and no complete response arrived before the limit. The server may be slow, busy, or stuck. In the lab you create this case deliberately.

Exit status `28` alone does not tell you which case happened. The verbose output does. If it shows the request that `curl` sent, lines beginning `>` such as `> GET /slow HTTP/1.1`, before the timeout message, the connection was established first, because `curl` sends a request only on an established connection. With curl 8.5.0 a line beginning `* Connected to` also appears; other versions word that line differently, for example `* Established connection to`, or may not print it with `-v` alone, so do not depend on its exact wording. If there are no `>` lines and no line saying that a connection was made, no connection was established. Sent lines show what `curl` handed over on the connection, not that the server received or processed the request; only the server's own record can show that. Neither case, on its own, is evidence of a firewall.

### Occupied ports and unexpected responders

When a server cannot start because its endpoint is in use, the safe responses are, in order: read the refusal, confirm whether the occupant is your own lab server using your recorded evidence, and otherwise use a different endpoint, which in this lab means port `0` and a new run label. **Never end the occupant** to make room: a port listing does not establish which program holds the port, whose it is, or what it is doing, and ending it could stop someone else's work. Never select a process to signal from a listing.

**Who answered?** A confirmation establishes that your server was `ACTIVE` and recorded that port at the moment of the check. It does not, by itself, establish which program answered the request that followed. For every request, keep these pieces of evidence apart:

1. **Ownership and process state:** the confirmation printed `CONFIRMED` for this exact port immediately before the request.
2. **The client's observation:** `curl`'s status, the HTTP code, and the body.
3. **A new server record:** after the request, the server's output log has a `request:` line that **was not there before**, naming the path you requested and the code `curl` reported. A line that was already in the log, even with the same path and code, belongs to an earlier request and is not evidence for this one; the `Last line:` that the helper prints during a confirmation is such an existing line. Several requests can leave identical lines, as the repeated `/health` requests of this lab do, so a matching line at the end of the log is not enough. What shows a new record is the count: before a request, show the output log with `cat` and count its `request:` lines; after the request, show it again and find the one line that was appended. If a response arrived but the count did not grow by exactly one, or the appended line names a different path or code, the evidence is missing or contradictory.
4. **The documented content for that path:** only `/health` returns the identity marker, `label=` with your label and PID. The other paths return their own content without a marker: `not found` with `404`, `report unavailable` with `503`, the report data with `200` from `/report`, and `slow response` from `/slow`. Never expect a marker where the path does not define one.

Every result belongs to one of four kinds:

| What you observe | What it means | What you do |
| --- | --- | --- |
| No HTTP response: `HTTP code: 000` with `curl` status `7` or `28` | Nothing answered within the limit, so there is no responder to identify. The server may still record the request later with the status it chose, as in step 9 | Interpret the failure with the verbose output and the server's log, as the step describes |
| An expected application-layer error, such as `404` with `not found` or `503` with `report unavailable`, together with a new matching server record | Your server answered and reported a problem with this request | Continue; the step explains the error |
| A response with no new matching server record, a new record for a different path or code, a body that differs from the documented content for that path, or a `/health` body without your label and PID | **Missing or contradictory evidence:** you cannot establish who answered | Stop, as below |
| Any HTTP response from the `reserved` port, or a `/health` body naming another label or PID | An **unexpected responder:** something other than your server answered | Stop, as below |

In the last two cases, do not send further requests to that port, do not investigate it with other requests, and do not try other ports to find your server. Your server's own startup line is the only source of its endpoints; this lab never scans or probes ports.

### The lab server and its lifetime

The supplied server, `labserver.py`, is a small Python program. It listens only on `127.0.0.1`; it has no option to listen anywhere else. It is written for this lab instead of using Python's built-in `http.server` command, which, when started without a bind option, listens on all interfaces of the computer and serves the files of the current directory.

The server handles one request at a time and answers four kinds of `GET` request: `/health` with its label and PID, `/report` with the content of `./data/report.txt` or a `503` error when that file is missing or unusable, `/slow` after a five-second pause, and anything else with `404`. Its standard output holds one startup line, one `request:` line per request, and a final line containing `end:` when it ends in an orderly way. Its standard error holds refusals, errors, and notes.

Its **nominal lifetime** is 1200 seconds, measured from its start. Several limits apply, and the module states them openly:

- The server checks the time between requests, at least once per second while idle. A request in progress finishes first, so the server can end a few seconds after 1200 seconds, and up to about ten seconds later if a client connects and sends nothing.
- It measures time with a clock that may not advance while the computer sleeps, and a busy system can delay it further. If the server is suspended, for example with Ctrl+Z, it does nothing until resumed.
- A socket timeout limits each single read or write, not a whole request.
- A `TERM` request is handled between requests: within about a second while the server is idle, and after the current request otherwise. The server also handles `HUP`, which some systems send when a terminal closes, in the same way. Both lead to the final line `end: stopped on request (TERM)` (or `(HUP)`) and exit status `5`. A background program may start with `INT` ignored, so the lab never relies on `INT`.
- The final line is the server's own report. It can be missing if the server is ended in a way it cannot handle (for example `KILL`), if Python itself fails, or if its log cannot be written. A missing final line is not proof that the server still runs, and a final line is not proof that the process has already gone; the helper combines both with a process observation, as in the prerequisite.

The guided lab needs far fewer than 1200 seconds of commands, but reading and thinking between steps can take longer. If the server ends before you finish, you start a new one with the next run label and continue; see [if the server ends before you finish](#if-the-server-ends-before-you-finish).

### Shell features used in this module

The blocks use the shell features introduced in the prerequisite: variables, `$?`, `$!`, `$$`, `if`, `test`, `case` guards, and `sleep`. One more appears: you **type an assignment yourself**, such as `port=41234`, to record a value you read in a log. Type the variable name, `=`, and the number, with no spaces. The next block checks the value before using it, and never trusts it because it looks like a number.

## Recommended Resources

Use these to check a detail while working, not as a reading list to finish first. The pages below were opened and reviewed on **2026-12-14**. They are free to read without an account.

| Resource and publisher | Read for | Scope and limitations |
| --- | --- | --- |
| [curl man page — curl project](https://curl.se/docs/manpage.html) | The options [`--connect-timeout`](https://curl.se/docs/manpage.html#--connect-timeout), [`-m, --max-time`](https://curl.se/docs/manpage.html#-m), [`--noproxy`](https://curl.se/docs/manpage.html#--noproxy), [`--resolve`](https://curl.se/docs/manpage.html#--resolve), [`-q`](https://curl.se/docs/manpage.html#-q), [`-w`](https://curl.se/docs/manpage.html#-w), [`-v`](https://curl.se/docs/manpage.html#-v), and [`-f, --fail`](https://curl.se/docs/manpage.html#-f), and the "Exit codes" list near the end (6, 7, 28, 52, 56); O2, O3 | The page described curl 8.24.1 when reviewed; your version may differ. It does not state what `%{http_code}` prints when no response arrived |
| [HTTP response status codes — MDN Web Docs](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status) | The meaning of `200`, `404`, and `503`; O2, O3 | A general reference; the status codes themselves are defined by the HTTP standard |
| [http.server — Python documentation](https://docs.python.org/3/library/http.server.html) | Why the lab does not use the built-in server command: its [command-line bind option](https://docs.python.org/3/library/http.server.html#cmdoption-http.server-b) defaults to all interfaces, and the module is "not recommended for production"; O1 | Documentation of the newest Python release; older versions differ in details |
| [socketserver — Python documentation](https://docs.python.org/3/library/socketserver.html) | [`allow_reuse_address`](https://docs.python.org/3/library/socketserver.html#socketserver.BaseServer.allow_reuse_address), [`handle_request()`](https://docs.python.org/3/library/socketserver.html#socketserver.BaseServer.handle_request), and the server [`timeout`](https://docs.python.org/3/library/socketserver.html#socketserver.BaseServer.timeout) used by the lab server; O5 | Optional, for reading the supplied server |
| [signal — Python documentation](https://docs.python.org/3/library/signal.html) | That [`INT` becomes `KeyboardInterrupt` only if the parent process has not changed it](https://docs.python.org/3/library/signal.html#general-rules), and that Python runs signal handlers [later, in the main thread](https://docs.python.org/3/library/signal.html#execution-of-python-signal-handlers); O4 | Optional |
| [socket.getaddrinfo — Python documentation](https://docs.python.org/3/library/socket.html#socket.getaddrinfo) | What the name-resolution observation in step 7 prints; O2 | Optional |
| [RFC 6761, section 6.3 — IETF](https://www.rfc-editor.org/rfc/rfc6761#section-6.3) | How `localhost` names should be treated by name-resolution libraries and may be treated by applications; O2 | A standard, not a description of any particular system |
| [ss(8) — Linux manual page](https://man7.org/linux/man-pages/man8/ss.8.html) | The options `-l`, `-t`, and `-n` of the optional listener observation on Linux; O1 | Linux only. On macOS, use `man lsof` on your own system |

Local manual pages, such as `man curl`, describe the versions installed on your system; press `q` to leave a pager. Source review establishes documented intent, not that this lab runs successfully on your system.

## Hands-on Labs

### Practice: diagnose requests to your own local server

**Goal:** start a supplied server on your own computer's loopback interface, confirm its identity and endpoints, and observe six situations: a successful request, name and address observations, an HTTP error, a timeout after connection, an occupied port, and a failure to connect. Then end the server with a confirmed `TERM` request and verify the result. Objectives: O1–O5.

Some blocks below are marked **lab infrastructure**. They create supplied files exactly. You are not assessed on their syntax, but you are told what each creates and what to check. Every program, helper, message, and `STOP` line stays in English in all translations, so that what you type and see matches what the module describes.

The lab uses these **run labels**: `net-1` for the guided server and `net-2` for the occupied-port exercise, then `net-3`, `net-4`, and so on for any new server you start. Never reuse a label: every start gets a new label and a new pair of log files.

#### 1. Start an isolated lab shell

Start in the personal parent directory you chose for the prerequisites, and run `pwd -P` to confirm the location. Then start a child shell, exactly as in the prerequisites:

```sh
env ENV= HISTFILE= /bin/sh
```

This shell is your **lab shell**. Keep it open until the guided lab is complete: the server you start is its child, only this shell can confirm it, and only this shell may send it requests or request its termination. If you close it, use [resume an interrupted session](#resume-an-interrupted-session).

In the lab shell, create and enter the lab:

```sh
umask 077
set -C
unset lab_root
if mkdir ./network-connectivity-lab &&
   cd ./network-connectivity-lab &&
   lab_root=$(pwd -P); then
  printf 'Lab root: %s\n' "$lab_root"
  ls -ld .
else
  printf '%s\n' 'STOP: setup failed. Inspect the error before continuing.'
fi
```

**Checkpoint:** the printed path ends in `/network-connectivity-lab`, and the mode begins `drwx------`. Record the path privately. If the name already exists, do not delete it to free the name: use [resume an interrupted session](#resume-an-interrupted-session) if it is your recorded lab, or choose another personal parent.

#### 2. Create the layout and check the tools

```sh
mkdir ./bin ./logs
ls -a .
command -v python3
printf 'python3 lookup status: %s\n' "$?"
command -v curl
printf 'curl lookup status: %s\n' "$?"
command -v ps
printf 'ps lookup status: %s\n' "$?"
ps -o pid,ppid,args -p "$$"
printf 'ps status: %s\n' "$?"
```

**Checkpoint:** the listing shows `bin` and `logs`. Each `command -v` prints a path with status `0`. The `ps` line shows a header and one row for your lab shell, with status `0`.

If any tool is missing, **stop**: do not install software or change your system for this lab. Record the limitation and continue only with the concepts and questions. If you later prepare the missing tool yourself, outside this module, come back and start again from step 1 with a new lab, so that these checks run again before any later step; step 1 refuses an existing lab name, so choose another personal parent directory. Then check the versions:

```sh
python3 --version
printf 'python3 status: %s\n' "$?"
curl --version
printf 'curl status: %s\n' "$?"
```

**Checkpoint:** Python prints a version such as `Python 3.12.3`, and `curl` prints several lines, the first starting with `curl` and its version. Record both versions in your notes. If Python reports a version older than 3.8, the server will refuse to start; stop here. If your versions are older than the intended reference (Python 3.12, curl 8), you may continue, but expect more differences in wording, and treat any difference in a safety check as a reason to stop. On macOS, if `python3` opened a dialog instead of printing a version, close the dialog and stop; installing developer tools is your decision, outside this module. In either case, do not try to get past the check: preparing your computer is a separate decision, made outside the lab, as [Labs install nothing](../start-here.md#labs-install-nothing) explains. If you make it, start again from step 1 with a new lab, as described above, so that every check runs again.

#### 3. Create the supplied programs

The next two blocks are **lab infrastructure**. Run each once, from the lab root. With `set -C` active, each block refuses to replace a file that already exists; if it does, do not run it again, and use [resume an interrupted session](#resume-an-interrupted-session).

The first block creates `labserver.py`, the server. Read its comment block: it states its arguments, its answers, its lifetime, and its exit statuses. It writes no file, starts no other program, and never sends a signal.

```sh
cat > ./bin/labserver.py <<'EOF'
#!/usr/bin/env python3
# labserver.py: supplied laboratory server for Network Connectivity Diagnosis.
# Usage: python3 ./bin/labserver.py LABEL PORT
#   LABEL is net-1 to net-99, or ch-1 to ch-99.
#   PORT is 0 (the system chooses a free port) or 1024 to 65535.
# It listens on 127.0.0.1 only, and holds a second port on 127.0.0.1 that it
# never accepts connections on ("reserved"). It answers GET requests:
#   /health  200 with its label and PID
#   /report  200 with ./data/report.txt (a regular file of at most 4096
#            bytes, not a symbolic link), otherwise 503
#   /slow    200 after a pause of 5 seconds
#   other    404
# It handles one request at a time. It writes no file, starts no program,
# and never sends a signal. Standard output: one startup line, one line per
# request, and a final "end:" line when it ends in an orderly way. Standard
# error: refusals, errors, and notes.
# Nominal lifetime: 1200 seconds of a monotonic clock, checked between
# requests at least once per second; it is not an exact deadline.
# Exit status: 0 lifetime reached; 2 refused (invalid invocation, Python
# older than 3.8, or a port that could not be used); 3 internal error;
# 5 stopped on request (TERM, HUP, or INT).
import errno
import http.server
import os
import re
import select
import signal
import socket
import socketserver
import stat
import sys
import time

LIFETIME = 1200
SLOW_PAUSE = 5
MAX_REPORT = 4096
HOST = "127.0.0.1"


def out(text):
    print("labserver: " + text, flush=True)


def err(text):
    print("labserver: " + text, file=sys.stderr, flush=True)


args = sys.argv[1:]
label_ok = (len(args) == 2 and
            re.fullmatch(r"(net|ch)-[1-9][0-9]?", args[0]) is not None)
port_ok = (len(args) == 2 and
           re.fullmatch(r"0|[1-9][0-9]{3,4}", args[1]) is not None and
           (args[1] == "0" or 1024 <= int(args[1]) <= 65535))
if not (label_ok and port_ok):
    err("refused: usage: python3 ./bin/labserver.py LABEL PORT "
        "(LABEL net-N or ch-N, PORT 0 or 1024-65535)")
    sys.exit(2)
LABEL = args[0]
PORT = int(args[1])
PID = os.getpid()
PREFIX = "label=%s" % LABEL
if sys.version_info < (3, 8):
    err("%s pid=%s refused: Python 3.8 or later is required" % (PREFIX, PID))
    sys.exit(2)

stop_signal = None


def request_stop(signum, frame):
    global stop_signal
    if stop_signal is None:
        stop_signal = signal.Signals(signum).name[3:]


def client_gone(conn):
    # True when the connection already reports end of input (the client
    # closed it or shut down its sending side) or an error. It cannot tell
    # whether the client could still receive a response.
    try:
        readable, _, _ = select.select([conn], [], [], 0)
        if not readable:
            return False
        return conn.recv(1, socket.MSG_PEEK) == b""
    except OSError:
        return True


def read_report():
    # O_NONBLOCK: opening a FIFO must not wait for a writer. The file type is
    # checked on the open descriptor before anything is read.
    try:
        fd = os.open("./data/report.txt",
                     os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    except OSError:
        return None
    try:
        info = os.fstat(fd)
        if not stat.S_ISREG(info.st_mode) or info.st_size > MAX_REPORT:
            return None
        data = os.read(fd, MAX_REPORT + 1)
        if len(data) > MAX_REPORT:
            return None
        return data
    except OSError:
        return None
    finally:
        os.close(fd)


class Handler(http.server.BaseHTTPRequestHandler):
    timeout = 10

    def version_string(self):
        return "labserver"

    def do_GET(self):
        path = self.path
        shown = path if re.fullmatch(r"/[A-Za-z0-9._-]{0,32}", path) else "(other path)"
        if path == "/health":
            status, body = 200, ("labserver ok %s pid=%s\n" % (PREFIX, PID)).encode()
        elif path == "/report":
            data = read_report()
            if data is None:
                err("%s error: report data missing or unusable: ./data/report.txt" % PREFIX)
                status, body = 503, b"report unavailable\n"
            else:
                status, body = 200, data
        elif path == "/slow":
            time.sleep(SLOW_PAUSE)
            status, body = 200, b"slow response\n"
        else:
            status, body = 404, b"not found\n"
        if client_gone(self.connection):
            outcome = "not written: the connection reported end of input or an error"
        else:
            try:
                self.send_response(status)
                self.send_header("Content-Type", "text/plain; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                outcome = "written"
            except OSError:
                outcome = "write failed: connection error"
        out("%s request: GET %s -> %s %s" % (PREFIX, shown, status, outcome))

    def log_request(self, code="-", size="-"):
        pass

    def log_message(self, format, *args):
        err("%s note: a request was rejected, malformed, or timed out" % PREFIX)


class LabServer(socketserver.TCPServer):
    allow_reuse_address = False

    def handle_error(self, request, client_address):
        err("%s error: a request could not be handled" % PREFIX)


signal.signal(signal.SIGTERM, request_stop)
signal.signal(signal.SIGHUP, request_stop)
try:
    server = LabServer((HOST, PORT), Handler)
except OSError as e:
    if e.errno == errno.EADDRINUSE:
        reason = "address already in use"
    elif e.errno in (errno.EACCES, errno.EPERM):
        reason = "permission denied"
    else:
        reason = "could not listen (errno %s)" % e.errno
    err("%s pid=%s refused: %s: %s:%s" % (PREFIX, PID, reason, HOST, PORT))
    sys.exit(2)
try:
    reserved = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    reserved.bind((HOST, 0))
except OSError as e:
    server.server_close()
    err("%s pid=%s refused: could not reserve a port (errno %s)" % (PREFIX, PID, e.errno))
    sys.exit(2)

server.timeout = 1
status = 3
ending = "failed (internal error)"
try:
    out("%s pid=%s listening=%s:%s reserved=%s:%s" % (
        PREFIX, PID, HOST, server.server_address[1], HOST, reserved.getsockname()[1]))
    deadline = time.monotonic() + LIFETIME
    while stop_signal is None and time.monotonic() < deadline:
        server.handle_request()
    if stop_signal is None:
        status, ending = 0, "lifetime limit reached"
    else:
        status, ending = 5, "stopped on request (%s)" % stop_signal
except KeyboardInterrupt:
    status, ending = 5, "stopped on request (INT)"
except Exception:
    err("%s error: internal error" % PREFIX)
finally:
    server.server_close()
    reserved.close()
    try:
        out("%s end: %s" % (PREFIX, ending))
    except Exception:
        pass
sys.exit(status)
EOF
```

The second block creates `server-state.sh`, the read-only helper. It never sends a signal, never connects to any port, and never changes a file. It works like the prerequisite's two helpers combined:

- `sh ./bin/server-state.sh LABEL` reads the label's two logs and observes the recorded PID with `ps`. It prints the evidence it used and one verdict: `ACTIVE` (status `1`), `ENDED` (status `0`), `NOT STARTED` (status `0`), or `UNRESOLVED` (status `2`). Its comment block defines each verdict. `ACTIVE` describes the **process**; it is not a claim that anything is listening.
- `sh ./bin/server-state.sh LABEL PID SHELL-PID PORT` gives the same verdict and then prints `CONFIRMED` (status `0`) only if the server is `ACTIVE`, `PID` is the PID in its startup line, the shell `SHELL-PID` is its parent, and `PORT` is one of the two ports in its startup line. Otherwise it prints `NOT CONFIRMED` and the reason (status `1`). The lab uses this form before every request and before the `TERM` request.

```sh
cat > ./bin/server-state.sh <<'EOF'
#!/bin/sh
# server-state.sh: supplied laboratory helper. It only reads and observes.
# It never sends a signal, never connects to any port, and never creates,
# changes, or removes a file.
# Usage: sh BIN/server-state.sh LABEL
#        sh BIN/server-state.sh LABEL PID SHELL-PID PORT
# Run it from the directory that contains ./logs. It reads ./logs/LABEL.out
# and ./logs/LABEL.err and observes, with ps, the PID recorded there.
# With one argument it prints the evidence it used and one verdict:
#   ENDED (0)        the output log ends with a final "end:" line, and a
#                    working ps shows no process, or only a terminated
#                    (defunct) one, at the recorded PID
#   NOT STARTED (0)  the server wrote no startup line, its error log starts
#                    with its refusal and PID, and a working ps shows no
#                    process, or only a defunct one, at that PID
#   ACTIVE (1)       the log has a startup line and no final line, and a
#                    process with the recorded PID runs the expected command
#   UNRESOLVED (2)   anything else: evidence missing, unreadable, malformed,
#                    or contradictory, or ps did not work
# With four arguments it then answers one question: may the shell SHELL-PID
# send a request to 127.0.0.1:PORT, or request TERM for PID? It prints
# CONFIRMED (status 0) only when the verdict is ACTIVE, PID is the PID in the
# startup line, ps reports SHELL-PID as the parent of PID, and PORT is one of
# the two ports in the startup line. Otherwise NOT CONFIRMED (status 1).
# A wrong number of arguments prints UNRESOLVED and NOT CONFIRMED (status 2).
# Its checks and a later request or signal are separate actions, not one
# atomic step.

nl='
'

say() {
  printf '%s\n' "$1"
}

valid_number() {
  case "$1" in
    '' | *[!0-9]* | 0* | ??????????*) return 1 ;;
  esac
  return 0
}

# assess sets verdict to ACTIVE, ENDED, NOT STARTED, or UNRESOLVED.
assess() {
  verdict=UNRESOLVED
  case "$label" in
    net-[1-9] | net-[1-9][0-9]) bin=./bin ;;
    ch-[1-9] | ch-[1-9][0-9]) bin=../bin ;;
    *) say "server-state: invalid label: $label"; return ;;
  esac
  out=./logs/$label.out
  err=./logs/$label.err
  if test -h "$out" || test ! -f "$out" || test -h "$err" || test ! -f "$err"; then
    say "Logs: $out or $err is missing or not a regular file."
    return
  fi
  first=$(head -n 1 "$out") || { say 'Logs: the output log could not be read.'; return; }
  last=$(tail -n 1 "$out") || { say 'Logs: the output log could not be read.'; return; }
  errfirst=$(head -n 1 "$err") || { say 'Logs: the error log could not be read.'; return; }

  case "$first" in
    "labserver: label=$label pid="*" listening=127.0.0.1:"*" reserved=127.0.0.1:"*)
      started=yes
      rest=${first#"labserver: label=$label pid="}
      pid=${rest%%" "*}
      rest=${rest#"$pid listening=127.0.0.1:"}
      lport=${rest%%" "*}
      rport=${rest#"$lport reserved=127.0.0.1:"}
      if ! valid_number "$pid" || ! valid_number "$lport" ||
         ! valid_number "$rport" || test "$lport" -gt 65535 ||
         test "$rport" -gt 65535 ||
         test "$first" != "labserver: label=$label pid=$pid listening=127.0.0.1:$lport reserved=127.0.0.1:$rport"; then
        say "Logs: malformed startup line: $first"
        return
      fi
      ;;
    '')
      started=no
      if test -s "$out"; then
        say 'Logs: the output log starts with an empty line.'
        return
      fi
      rest=${errfirst#"labserver: label=$label pid="}
      pid=${rest%%" "*}
      case "$errfirst" in
        "labserver: label=$label pid=$pid refused: "?*) ;;
        *)
          say 'Logs: no startup line and no recorded refusal. A start may still be in progress, or it failed without a record.'
          return
          ;;
      esac
      if ! valid_number "$pid"; then
        say 'Error log: the refusal has no valid PID.'
        return
      fi
      lport=${errfirst##*" 127.0.0.1:"}
      valid_number "$lport" || lport=0
      say "Error log: $errfirst"
      ;;
    *)
      say "Logs: unrecognized first line: $first"
      return
      ;;
  esac
  case "$last" in
    "labserver: label=$label end: "?*) complete=yes ;;
    *) complete=no ;;
  esac
  if test "$started" = yes; then
    say "Startup line: $first"
    say "Last line:    $last"
    say "Recorded PID: $pid (recorded at startup; it may not be current)"
  fi

  # Check that ps works by observing this helper's own process.
  self=$(ps -o pid= -p "$$")
  self_status=$?
  case "$self" in
    '' | *[![:digit:][:blank:]]*) self_ok=no ;;
    *) self_ok=yes ;;
  esac
  if test "$self_status" -ne 0 || test "$self_ok" = no || test "$self" -ne "$$"; then
    say 'Inspection: ps could not observe this helper, so its results cannot be trusted.'
    return
  fi

  args=$(ps -o args= -p "$pid")
  ps_status=$?
  if test "$ps_status" -eq 0 && test -n "$args"; then
    say "Process $pid command: $args"
    match=no
    case "$args" in
      *"$nl"* | [[:blank:]]*) ;;
      *)
        for tail in "$bin/labserver.py $label 0" "$bin/labserver.py $label $lport"; do
          case "$args" in
            *" $tail")
              interp=${args%" $tail"}
              case "$interp" in
                *[[:blank:]]*) ;;
                python3 | python3.[0-9] | python3.[0-9][0-9] | /*/python3 | \
                /*/python3.[0-9] | /*/python3.[0-9][0-9] | /*/Python) match=yes ;;
              esac
              ;;
          esac
        done
        ;;
    esac
    if test "$match" = yes; then
      if test "$started" = yes && test "$complete" = no; then
        say 'Observation: a process with the recorded PID runs the expected server command.'
        verdict=ACTIVE
        return
      fi
      say 'Observation: the expected command still runs, but the log already records an end or a refusal; the server may be ending now.'
      return
    fi
    case "$args" in
      *'<defunct>'*) say 'Observation: the process with the recorded PID has terminated (defunct).' ;;
      *)
        say 'Inspection: the recorded PID shows another command, or an incomplete one; this helper cannot tell which.'
        return
        ;;
    esac
  elif test "$ps_status" -ne 0 && test -z "$args"; then
    say 'Observation: a working ps shows no process with the recorded PID.'
  else
    say "Inspection: ps returned status $ps_status and output \"$args\"; the result is ambiguous."
    return
  fi
  if test "$started" = no; then
    verdict='NOT STARTED'
  elif test "$complete" = yes; then
    verdict=ENDED
  else
    say 'Logs: no final "end:" line. The server may have ended abruptly, or its log is incomplete.'
  fi
}

verdict_status() {
  case "$verdict" in
    ACTIVE) return 1 ;;
    ENDED | 'NOT STARTED') return 0 ;;
  esac
  return 2
}

not_confirmed() {
  say "NOT CONFIRMED: $1"
  exit 1
}

if test "$#" -eq 1; then
  label=$1
  assess
  say "VERDICT: $verdict"
  verdict_status
  exit "$?"
fi
if test "$#" -ne 4; then
  say 'server-state: usage: sh BIN/server-state.sh LABEL [PID SHELL-PID PORT]'
  say 'VERDICT: UNRESOLVED'
  say 'NOT CONFIRMED: usage error'
  exit 2
fi
label=$1
want_pid=$2
shell_pid=$3
want_port=$4
valid_number "$want_pid" || not_confirmed "not a positive decimal process ID: '$want_pid'"
valid_number "$shell_pid" || not_confirmed "not a positive decimal shell PID: '$shell_pid'"
valid_number "$want_port" || not_confirmed "not a valid port number: '$want_port'"
assess
say "VERDICT: $verdict"
if test "$verdict" != ACTIVE; then
  not_confirmed "$label is not ACTIVE"
fi
if test "$want_pid" != "$pid"; then
  not_confirmed "the startup line of $label records PID $pid, not $want_pid"
fi
if test "$want_port" != "$lport" && test "$want_port" != "$rport"; then
  not_confirmed "port $want_port is not recorded in the startup line of $label"
fi
ppid=$(ps -o ppid= -p "$pid")
ppid_status=$?
case "$ppid" in
  '' | *[![:digit:][:blank:]]*) not_confirmed "ps did not report a parent PID (status $ppid_status)" ;;
esac
if test "$ppid_status" -ne 0; then
  not_confirmed "ps returned status $ppid_status"
fi
if test "$ppid" -ne "$shell_pid"; then
  not_confirmed "the parent of $pid is not shell $shell_pid"
fi
say "CONFIRMED: PID $pid is the active $label server started by shell $shell_pid; port $want_port is recorded in its startup line."
exit 0
EOF
ls -a ./bin ./logs
```

**Checkpoint:** `bin` contains `labserver.py` and `server-state.sh`; `logs` is empty. You run the programs with `python3 ./bin/labserver.py` and `sh ./bin/server-state.sh`, which need only read permission, so no `chmod` is needed.

#### 4. Read and predict

Nothing is running yet; take as long as you need. Read both programs with `cat`. You do not need to understand every line; the comment blocks state the contracts, and the lines containing `out(` or `err(` in the server show every message it can write. Then write down your predictions:

- Which address will the server listen on, and how will you learn its port?
- What will `curl` report for `/health`, for a path that does not exist, and for `/slow` with a two-second limit?
- What happens if a second server asks for a port that the first one already holds?
- What will a request to the server's `reserved` port produce, and why?
- For each prediction, which layer does it concern?

#### 5. Start the server and confirm its endpoints

**Before you run this block, read steps 5 to 12 once.** The server runs for about 20 minutes. No step requires speed, and if the server ends early, the module tells you how to continue.

```sh
srv_label=net-1
unset srv_pid port rport
if test -e "./logs/$srv_label.out" || test -e "./logs/$srv_label.err"; then
  printf 'STOP: logs for %s already exist. Use the next unused label.\n' "$srv_label"
else
  python3 ./bin/labserver.py "$srv_label" 0 >"./logs/$srv_label.out" 2>"./logs/$srv_label.err" &
  srv_pid=$!
  printf 'Started %s in the background. Recorded PID: %s\n' "$srv_label" "$srv_pid"
fi
```

The server is started with port `0`, so the operating system chooses a free port. Now look at the evidence:

```sh
sleep 1
cat "./logs/$srv_label.out"
cat "./logs/$srv_label.err"
sh ./bin/server-state.sh "$srv_label"
printf 'server-state status: %s\n' "$?"
```

**Expected result:** the output log has one line, `labserver: label=net-1 pid=P listening=127.0.0.1:N reserved=127.0.0.1:M`, where `P` equals the recorded PID and `N` and `M` are two different numbers chosen by the system. The error log is empty. The helper prints the startup line, the recorded PID, `Process P command:` followed by a command that ends in `./bin/labserver.py net-1 0`, and `VERDICT: ACTIVE` with status `1`.

The text before `./bin/labserver.py` is the Python interpreter as the system reports it, usually `python3`, sometimes a full path. The helper accepts only a single word that names a Python 3 interpreter there, and only together with the other evidence.

If the helper prints `UNRESOLVED` because the logs are still empty, wait two seconds and run the five lines once more. Then act on the verdict:

- `ACTIVE`: continue.
- `NOT STARTED` or `ENDED`: no server of this label runs. Read the error log. Correct only what it names and you can explain, then start a new attempt by changing only the first line of the start block to the next unused label, such as `srv_label=net-3`.
- `UNRESOLVED`: send no request, start nothing, and delete nothing. See [unexpected results](#unexpected-results).

**Run the start block once per label.** Its second line clears `srv_pid`, `port`, and `rport` before it checks for existing logs. If you run it again by mistake with the same label, it prints `STOP: logs for net-1 already exist. Use the next unused label.` and starts nothing, but your shell has already forgotten the recorded PID and ports of the server that is still running. They cannot be restored: the PID printed earlier, the startup line, and a process listing are not the original `$!` record, and the module never accepts a retyped PID for a confirmation or a signal. Treat that server as if you had lost its shell: send it no further request and no signal, observe it with `sh ./bin/server-state.sh net-1`, start a new server with the next unused label, and continue with it. The old server ends by itself, normally soon after its nominal lifetime, subject to the [limits described above](#the-lab-server-and-its-lifetime); cleanup waits until its verdict is `ENDED`, as in the `ACTIVE` row of [resume an interrupted session](#resume-an-interrupted-session). The same applies to the challenge start block and `ch_pid`.

**Record the endpoints yourself.** Read `N` and `M` from the startup line. Type two assignments in the lab shell, with your own numbers in place of these examples, and no spaces:

```text
port=41234
rport=41235
```

These are examples only; your numbers will differ. Then confirm both values against the server's record:

```sh
sh ./bin/server-state.sh "$srv_label" "$srv_pid" "$$" "$port"
printf 'confirmation status: %s\n' "$?"
sh ./bin/server-state.sh "$srv_label" "$srv_pid" "$$" "$rport"
printf 'confirmation status: %s\n' "$?"
```

**Checkpoint:** both end with `CONFIRMED: PID P is the active net-1 server started by shell S; port ... is recorded in its startup line.` and status `0`. If either prints `NOT CONFIRMED: port ... is not recorded`, you mistyped a number: type the assignment again and repeat this block. Any other `NOT CONFIRMED` reason means stop and inspect. Write down the label, the PID, both ports, and the time.

#### 6. A successful request

Every request in this lab is sent by a block of the same shape: the helper confirms the endpoint first, and `curl` runs only if it does.

Before you run it, show the output log with `cat "./logs/$srv_label.out"` and count its `request:` lines. Right now there are none: the log holds only the startup line.

```sh
if sh ./bin/server-state.sh "$srv_label" "$srv_pid" "$$" "$port"; then
  curl -q --noproxy '*' -sS --connect-timeout 3 --max-time 5 \
    -w '\nHTTP code: %{http_code}\n' "http://127.0.0.1:$port/health"
  printf 'curl status: %s\n' "$?"
else
  printf '%s\n' 'STOP: endpoint not confirmed. No request was sent.'
fi
tail -n 1 "./logs/$srv_label.out"
```

**Expected result:** after the confirmation, the body `labserver ok label=net-1 pid=P` with your PID, then `HTTP code: 200` and `curl status: 0`. The last server log line is `labserver: label=net-1 request: GET /health -> 200 written`. Show the whole log again with `cat`: it now has exactly one `request:` line. Keep that count; later `/health` requests leave lines with the same text, and only a growing count tells them apart.

Record what each piece of evidence establishes. The client got an HTTP response with status `200` (client side). The server's log gained a new line for this request, recording that it handed its answer to the system (server side). The body names your label and PID, which `/health` is documented to include. With the confirmation before the request, these agree that the response came from your server. Together they show that this client and your server communicated over loopback. They do not show that other paths work, or that any other computer can reach the server; it cannot, because it listens only on loopback.

#### 7. Name and address observations

First, observe how **one program** resolves the name `localhost` on your computer. This block asks the system's name-resolution library through Python. It connects to nothing.

```sh
python3 -c 'import socket
for info in socket.getaddrinfo("localhost", None, type=socket.SOCK_STREAM):
    print("localhost resolves to", info[4][0])'
printf 'resolution status: %s\n' "$?"
```

**Expected result:** one or more lines such as `localhost resolves to ::1` and `localhost resolves to 127.0.0.1`, in an order that depends on your system, and status `0`. On a correctly configured computer, the answer for `localhost` comes from local configuration and no name server is asked; this lab does not verify that for your system. Compare the list with the startup line: the server listens on `127.0.0.1` only, not on `::1`. A client that tried `::1` first would fail on that address before it tried `127.0.0.1`. If the list contains any address that does not begin with `127.` and is not `::1`, record it, do not connect to it, and continue: your system resolves `localhost` unusually, which is worth knowing but does not affect the remaining steps.

Second, send a request that **names** the host but uses an address **you supply**:

```sh
if sh ./bin/server-state.sh "$srv_label" "$srv_pid" "$$" "$port"; then
  curl -q --noproxy '*' -sS -v --connect-timeout 3 --max-time 5 \
    --resolve "localhost:$port:127.0.0.1" \
    -w '\nHTTP code: %{http_code}\n' "http://localhost:$port/health"
  printf 'curl status: %s\n' "$?"
else
  printf '%s\n' 'STOP: endpoint not confirmed. No request was sent.'
fi
```

`--resolve localhost:PORT:127.0.0.1` tells `curl` to use `127.0.0.1` for `localhost` on that port, instead of resolving the name. It guarantees that this request goes only to your server's endpoint, whatever your system's resolver would answer.

**Expected result:** among the verbose lines, one that says the mapping for `localhost` was added (the wording varies by version), a line saying that a connection to `localhost` at `127.0.0.1` on your port was made (with curl 8.5.0, `* Connected to localhost (127.0.0.1) port N`; other versions word it differently or may omit it), sent lines beginning `>`, including `> Host: localhost:N`, received lines beginning `<`, including `< HTTP/1.0 200 OK`, the body, `HTTP code: 200`, and `curl status: 0`.

This block does not print the server's log, so show it yourself with `cat "./logs/$srv_label.out"` and count its `request:` lines. There is one more than after step 6, and the appended line, `labserver: label=net-1 request: GET /health -> 200 written`, has exactly the same text as step 6's line, which is also what the helper's `Last line:` showed before this request. The identical text does not make it old: the larger count shows that the server recorded a new request. If the count did not grow, treat the response as missing or contradictory evidence, as described in [occupied ports and unexpected responders](#occupied-ports-and-unexpected-responders).

Record three separate facts: the URL contained a **name**; the address `curl` used came from **your mapping**, not from name resolution; the request still carried the name in its `Host` line. Only the Python observation is evidence of how a name resolves, and only for that program at that moment.

**Optional listener observation,** not required for completion. On Linux, `ss -ltn` lists the TCP sockets that are listening (`-l`, `-t`) with numeric ports (`-n`). On macOS, `lsof -nP -iTCP -sTCP:LISTEN` lists the listening TCP sockets of your own processes. Either tool may be missing; do not install it. Look for `127.0.0.1` with your port `N`, and notice that the `reserved` port `M` is **not** listed: it is held, but not listening. Only read the list. A listing shows that some socket listens on an endpoint; without process information you can confirm, it does not show which program owns it, and it never shows that the application works. Never choose a process to signal from a listing.

#### 8. An HTTP error response

```sh
if sh ./bin/server-state.sh "$srv_label" "$srv_pid" "$$" "$port"; then
  curl -q --noproxy '*' -sS --connect-timeout 3 --max-time 5 \
    -w '\nHTTP code: %{http_code}\n' "http://127.0.0.1:$port/reports"
  printf 'curl status: %s\n' "$?"
else
  printf '%s\n' 'STOP: endpoint not confirmed. No request was sent.'
fi
tail -n 1 "./logs/$srv_label.out"
```

**Expected result:** body `not found`, `HTTP code: 404`, and `curl status: 0`. The server log ends with `labserver: label=net-1 request: GET /reports -> 404 written`.

The path `/reports` does not exist; the server's path is `/report`. Transport worked: the connection was established and an HTTP response arrived, so `curl` reports status `0`. The application answered that it has no such resource. A firewall, a name-resolution problem, or a stopped server would not produce a `404` from your server. The proportionate fix is to correct the request, not the network. Also note what status `0` does not show: it is not a statement that the application is healthy.

The body `not found` contains no label or PID, and none is expected: only `/health` includes them. What ties this response to your server is the confirmation before the request together with the new `request:` line for `/reports` with `404`. This is an expected application-layer error, not an unexpected responder.

#### 9. A timeout after the connection was established

The `/slow` path answers after five seconds. This block allows only two:

```sh
if sh ./bin/server-state.sh "$srv_label" "$srv_pid" "$$" "$port"; then
  curl -q --noproxy '*' -sS -v --connect-timeout 3 --max-time 2 \
    -w '\nHTTP code: %{http_code}\n' "http://127.0.0.1:$port/slow"
  printf 'curl status: %s\n' "$?"
else
  printf '%s\n' 'STOP: endpoint not confirmed. No request was sent.'
fi
```

**Expected intentional failure:** the sent request (`> GET /slow` and the other lines beginning `>`), then after about two seconds an error message saying that the operation timed out with 0 bytes received (wording varies), `HTTP code: 000`, and `curl status: 28`. With curl 8.5.0 a line beginning `* Connected to 127.0.0.1` also appears before the request; your version may word it differently or omit it.

Now wait for the server to finish its pause, and read its record:

```sh
sleep 6
tail -n 1 "./logs/$srv_label.out"
```

**Expected result:** `labserver: label=net-1 request: GET /slow -> 200 not written: the connection reported end of input or an error`.

Separate the facts. The connection **was** established; the time limit was reached **after** it, while waiting for a response. `28` alone would not have told you that; the sent `>` lines did, because `curl` sends a request only on an established connection. `000` means that `curl` had no HTTP status code; no server sent `000`, and with no HTTP response there is no body or responder to identify. On the server side, `200` is the status the server **intended** to send; the client never observed it. Just before writing, the server found that the connection reported end of input, which is what it sees when a client closes the connection or shuts down its sending side, so it did not attempt to write. The server cannot tell from this whether the client could still have received an answer; here you know from `curl` that it had given up. None of this is evidence of a firewall. The proportionate responses are to allow a longer limit when a slow answer is expected, or to investigate the server's slowness with server-side evidence. Never retry without a limit.

#### 10. An occupied port

**Expected intentional failure.** This block starts a second server, `net-2`, asking for the exact port that `net-1` holds. It first confirms that the occupant is your own `net-1`, so the collision is controlled:

```sh
unset net2_pid
if test -e ./logs/net-2.out || test -e ./logs/net-2.err; then
  printf '%s\n' 'STOP: logs for net-2 already exist. Use the next unused label.'
elif sh ./bin/server-state.sh "$srv_label" "$srv_pid" "$$" "$port"; then
  python3 ./bin/labserver.py net-2 "$port" >./logs/net-2.out 2>./logs/net-2.err &
  net2_pid=$!
  printf 'Started net-2 in the background. Recorded PID: %s\n' "$net2_pid"
else
  printf '%s\n' 'STOP: the occupant is not confirmed as your server. net-2 was not started.'
fi
```

Then observe:

```sh
sleep 1
cat ./logs/net-2.out
cat ./logs/net-2.err
sh ./bin/server-state.sh net-2
printf 'server-state status: %s\n' "$?"
```

**Expected result:** `net-2.out` is empty. `net-2.err` contains `labserver: label=net-2 pid=Q refused: address already in use: 127.0.0.1:N`, where `Q` equals `net2_pid` and `N` is your `port`. The helper prints the refusal, observes that a working `ps` shows no process at `Q` (or only a defunct one), and prints `VERDICT: NOT STARTED` with status `0`. If it prints `UNRESOLVED` because the refusal is not yet written or the process is still exiting, wait two seconds and run the block once more.

Your shell may also print a **job-completion notice** for `net-2` before a later prompt, for example `[2] + Done(2)` followed by its command; the form differs between shells. It is the shell's own report that a background job ended, sometimes with its exit status, here `2` for the refusal. It agrees with the helper but never replaces its verdict. A similar notice, such as `[1] + Done(5)` followed by the command, can appear after `net-1` ends in step 12, and for `ch-1` in the challenge.

The helper says `NOT STARTED` only when **three** things agree: there is no startup line, the error log starts with a refusal naming its PID, and that PID no longer runs the server. An empty log alone would never be enough, because a start may still be in progress.

Now show that the occupant was not disturbed, by repeating the [step 6](#6-a-successful-request) block. **Checkpoint:** `HTTP code: 200` with `label=net-1` and the same PID as before, and one more `request:` line in `net-1`'s log, with the same text as the earlier `/health` lines.

**The safe response to an occupied port.** Here the evidence shows that the occupant is your own `net-1`, so the collision is fully explained. In a real situation the occupant may be anything. Never end it to free the port, and never pick it from a listing. Use port `0` and a new label instead, as every other start in this lab does. If `net-2` was reported `ACTIVE` instead, your system allowed a second listener on the same endpoint, which this lab does not expect: send no further requests, end `net-2` with the [step 12](#12-request-termination-and-verify) block after replacing `"$srv_label" "$srv_pid"` with `net-2 "$net2_pid"` and `"$port"` with `net-2`'s listening port, and seek help.

#### 11. Failure to connect

The `reserved` port `M` belongs to your server, which holds it without accepting connections. It is therefore an endpoint you own where no service accepts connections, which makes it safe to try:

```sh
if sh ./bin/server-state.sh "$srv_label" "$srv_pid" "$$" "$rport"; then
  curl -q --noproxy '*' -sS -v --connect-timeout 3 --max-time 5 \
    -w '\nHTTP code: %{http_code}\n' "http://127.0.0.1:$rport/health"
  printf 'curl status: %s\n' "$?"
else
  printf '%s\n' 'STOP: endpoint not confirmed. No request was sent.'
fi
tail -n 1 "./logs/$srv_label.out"
```

**Expected intentional failure:** verbose lines showing an attempt to connect to `127.0.0.1` on port `M`, then a failure to connect. Its form depends on your operating system:

- **On Linux:** almost immediately, a failure that usually mentions **Connection refused** (wording varies), and `curl status: 7`.
- **On macOS:** after about three seconds, which is the connection time limit, a failure that says the attempt timed out, and `curl status: 28`. With curl 8.7.1 the message was `Failed to connect to 127.0.0.1 port M after 3006 ms: Timeout was reached`, with your own port in place of `M`; wording varies.

In both forms there is no line saying that a connection was made, there are no sent lines beginning `>`, and `curl` prints `HTTP code: 000`. The server log's last line is unchanged: still the `/health` request from step 10, and the number of `request:` lines is the same as before. A new log line, or any HTTP response from this port, would be contradictory evidence; see [unexpected results](#unexpected-results).

Separate the facts. Status `7` says only that `curl` failed to connect; the verbose output adds that the attempt was refused immediately, which on your own computer is consistent with no socket accepting connections at that endpoint. Status `28` says only that a time limit was reached. Here the verbose output shows no sent `>` lines and no line saying that a connection was made, so the limit that was reached is the connection limit: this is a [timeout during connection](#timeouts), unlike step 9, where the request was sent first. Either way, no connection was established. No HTTP request was sent, so the server has nothing to record. The server is `ACTIVE` and holds this port, so "the server is down" is wrong, and "port in use" did not mean "accepting connections". Neither a refusal nor this timeout is evidence of a firewall here: the evidence is fully explained without one. In general, a firewall can make connection attempts be refused or time out, so a refusal or a timeout alone never identifies the reason.

Notice what you did **not** do: you did not try other ports to find one that answers. The server's startup line is the only source of its endpoints.

#### 12. Request termination and verify

The server is no longer needed for the guided lab. Ending your own lab server when you no longer need it is a normal final step, and it practices the prerequisite's confirmed `TERM` procedure on a network service. **After this step, send no further request to either of its ports**: once it ends, they are no longer yours.

```sh
if sh ./bin/server-state.sh "$srv_label" "$srv_pid" "$$" "$port"; then
  kill -s TERM "$srv_pid"
  kill_status=$?
  if test "$kill_status" -eq 0; then
    printf 'TERM request accepted for PID %s. Termination is not yet observed.\n' "$srv_pid"
  else
    printf 'STOP: the TERM request failed with status %s. Do not retry. Observe only.\n' "$kill_status"
  fi
else
  printf '%s\n' 'STOP: target not confirmed. No signal was sent.'
fi
```

**Checkpoint:** `CONFIRMED: ...` followed by `TERM request accepted for PID ... Termination is not yet observed.` If a `STOP` line appears instead, do not repeat the block and do not try another signal; continue with the observation below. The most common reason is that the server already ended by itself.

A request is not an outcome. Observe with bounded checks:

```sh
sleep 2
sh ./bin/server-state.sh "$srv_label"
printf 'server-state status: %s\n' "$?"
tail -n 1 "./logs/$srv_label.out"
```

**Expected result:** the last log line is `labserver: label=net-1 end: stopped on request (TERM)`; the helper observes that a working `ps` no longer shows the server at the recorded PID and prints `VERDICT: ENDED` with status `0`. If the server had already ended by itself, the final line reads `labserver: label=net-1 end: lifetime limit reached` and the verdict is also `ENDED`.

If the verdict is `ACTIVE`, run the same block again, **at most twice more**. If it is still `ACTIVE`, stop: send no other signal. Observe once every minute with the same block until the server's nominal lifetime has passed. If it is still `ACTIVE` after that, or if any check prints `UNRESOLVED`, stop and seek help. The single exception is described in [unexpected results](#unexpected-results).

**Optional:** `wait "$srv_pid"` followed by `printf 'wait status: %s\n' "$?"` may print `5`, the status the server chose for "stopped on request". As in the prerequisite, a shell may already have forgotten the status and print `127`; the final line and the helper's verdict remain your evidence.

#### 13. Confirm the lifecycle before a pause

Before you take a break or continue to the challenge, run the helper once for **every label you started**:

```sh
sh ./bin/server-state.sh net-1
sh ./bin/server-state.sh net-2
```

Add one line for each extra label you used, such as `net-3`. **Checkpoint:** `net-1` (and any extra label) is `ENDED`, and `net-2` is `NOT STARTED`. Only then is this a safe point to pause. If any verdict is `ACTIVE`, wait as described in step 12. If any is `UNRESOLVED`, stop and investigate.

Keep the lab for the challenge and the assessment.

#### If the server ends before you finish

The server ends by itself after its nominal lifetime. You notice it because a confirmation prints `VERDICT: ENDED` and `NOT CONFIRMED: ... is not ACTIVE`, so no request was sent. Then:

1. Run `sh ./bin/server-state.sh` with the label, and record the final line `end: lifetime limit reached`.
2. Do **not** send any request to the old ports. They are no longer yours.
3. Run the [step 5](#5-start-the-server-and-confirm-its-endpoints) start block again with only its first line changed to the next unused label, for example `srv_label=net-3`. Read the new startup line, type new `port` and `rport` assignments, and confirm them.
4. Continue from the step you were on. The later blocks use `srv_label`, `srv_pid`, `port`, and `rport`, so they need no change.

Every label you start must appear in your lifecycle checks and in cleanup.

#### Resume an interrupted session

Use this route if you closed the lab shell or lost track of its state. A new shell did not start the earlier server, so it may **observe** it but must never confirm it, send it requests, or signal it. Start a new lab shell with `env ENV= HISTFILE= /bin/sh`, then **replace the quoted placeholder with the exact absolute lab path you recorded**, keeping the quotes:

```sh
unset lab_root srv_label srv_pid port rport net2_pid
if cd '/replace-with-your-recorded-path/network-connectivity-lab' &&
   lab_root=$(pwd -P); then
  umask 077
  set -C
  printf 'Resumed lab root: %s\n' "$lab_root"
  ls -ld .
  ls -a ./bin ./logs
else
  unset lab_root
  printf '%s\n' 'STOP: the recorded lab could not be opened.'
fi
```

**Checkpoint:** the path matches your record, the mode begins `drwx------`, and you recognize every file. Then run `sh ./bin/server-state.sh LABEL` for every label that has log files in `./logs`.

| Verdict you observe | Safe next action |
| --- | --- |
| `ENDED` or `NOT STARTED` for every label | Continue. Start a new server with the next unused label in the [step 5](#5-start-the-server-and-confirm-its-endpoints) block, record its ports, and repeat the step you were on. |
| `ACTIVE` for a label | You no longer have its original lab shell, so you may not send it requests or signals. You may start a new server with the next unused label and continue with it; its port `0` start avoids the old server's ports. Observe the old server once every few minutes; it ends by itself after its nominal lifetime. Cleanup must wait until it is `ENDED`. If it is still `ACTIVE` well after its lifetime, stop and seek help. |
| `UNRESOLVED` | Do not signal, start, request, or remove anything. Read the evidence the helper printed and see [unexpected results](#unexpected-results). |
| The helper is missing or was changed | Stop. Without it you cannot establish the state safely. |

#### Unexpected results

- **A response you cannot attribute to your server.** If a confirmed request returns an HTTP response but the evidence does not agree (no new `request:` line for it in the server's log, a new line for a different path or code, a body that differs from the content documented for that path, or a `/health` body without your server's `label=` and PID), or if any request to the `reserved` port returns an HTTP response, you cannot establish that your server answered; see [occupied ports and unexpected responders](#occupied-ports-and-unexpected-responders). An expected `404` or `503` with its documented body and a new matching record is not such a case: only `/health` carries the label and PID. Send no further request to that port, try no other port, and seek help. You may still end your own server with the step 12 block, which confirms the process, not the response.
- **The helper sees a shortened or different command.** If it prints `Inspection: the recorded PID shows another command, or an incomplete one; this helper cannot tell which.`, `ps` may have shortened the command, for example because of a narrow `COLUMNS` value in your environment, or the PID may now belong to another program. Either way the verdict is `UNRESOLVED`, and no request or signal is allowed. You may repeat **only the observation** without that variable, `( unset COLUMNS; sh ./bin/server-state.sh LABEL )`, as in the prerequisite's [if ps shortens the command](process-and-log-inspection.md#if-ps-shortens-the-command); the parentheses never apply to a confirmation or a signal. If it remains `UNRESOLVED`, stop and seek help.
- **A recorded PID that now belongs to another program.** Process IDs are reused. After a server has ended, the system can later give its recorded PID to an unrelated program, which is more likely after a long pause or a restart of your computer. The helper then sees a different command at that PID and reports `UNRESOLVED`, even if the server's log already has its final line: it cannot tell a different program from a shortened listing of your server, so it does not conclude `ENDED`. This is deliberately conservative. It does not allow a signal, a request, a new start for that label, or cleanup. Do not try to identify, end, or otherwise act on the program that now has that PID; it is not part of the lab. You may repeat only the read-only observation later: if that program has ended by then, the helper may reach a verdict, but nothing guarantees when, or that it happens at all. Keep every lab file, record the helper output, and if the verdict stays `UNRESOLVED`, seek help as the [prerequisite](process-and-log-inspection.md#prerequisites) describes, including its public feedback channel, which is not real-time support. Until every label is `ENDED` or `NOT STARTED`, cleanup waits, and O5 remains pending, because its cleanup evidence cannot be established yet.
- **A server that ends while the helper checks it.** If a check right after an `ACTIVE` check of the same label prints both `Observation: a working ps shows no process with the recorded PID.` and `Logs: no final "end:" line. ...`, or prints `Observation: the expected command still runs, but the log already records an end or a refusal; ...`, you may repeat the same read-only check **once**, after about two seconds. If the second result is `UNRESOLVED` again, stop and seek help. This repetition is an observation, never a reason to signal, start, or delete anything.
- **A start that leaves only an error you do not recognize,** for example a Python traceback or `not found`. The helper reports `UNRESOLVED`, because it cannot establish what happened. Do not delete the logs. Stop and seek help; cleanup of that label waits for an explanation.

#### Cleanup after assessment

Use this section after the [challenge](#practical-challenges), its [cleanup](#challenge-cleanup), the [questions](#questions), and the [evidence review](#completion-criteria). Cleanup deletes the logs, so finish reviewing your evidence first.

Return to the known workspace and inspect it. If a `STOP` line appears, stop.

```sh
if test -n "$lab_root" &&
   cd "$lab_root" &&
   test "$(pwd -P)" = "$lab_root"; then
  pwd -P
  ls -a . ./bin ./logs
else
  printf '%s\n' 'STOP: the recorded lab root is empty or does not match your location.'
fi
```

**Step 1: confirm that no lab server is active.** Run `sh ./bin/server-state.sh LABEL` for every guided label you started, as in [step 13](#13-confirm-the-lifecycle-before-a-pause). Continue only when every verdict is `ENDED` or `NOT STARTED`. `ACTIVE` means wait, without signaling. `UNRESOLVED`, or a helper that cannot run, means stop and keep every file. Do not remove files because enough time has passed, because a log looks finished, or because a port is no longer listed: only the helper's combined verdict allows cleanup.

**Step 2: write the inventory.** The guided lab can create exactly these files:

- `./bin`: `labserver.py`, `server-state.sh`
- `./logs`: one `.out` and one `.err` file for each label you used: `net-1`, `net-2`, and any extra labels

If a file is not on this list and you cannot explain it, stop and inspect it with `cat` or `ls -l`; do not remove it as part of this procedure.

**Step 3: remove the identified files by name.** Answer `y` to each `rm -i` prompt only after checking the name. Remove the helper last. Add the two log files of every extra label to the `./logs` command by name.

```sh
rm -i ./logs/net-1.out ./logs/net-1.err ./logs/net-2.out ./logs/net-2.err
rm -i ./bin/labserver.py ./bin/server-state.sh
rmdir ./bin ./logs
ls -a .
```

**Checkpoint:** the lab root contains only `.` and `..`. If `rmdir` reports that a directory is not empty, inspect it with `ls -a` and remove only identified lab files individually. Never add recursive or force options.

Finally, leave the lab and remove its empty directory:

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

**Checkpoint:** `Lab directory removed.` appears and the lab shell ends. After successful cleanup, return to the [completion criteria](#completion-criteria) to finish O5.

## Practical Challenges

### Build: the report service "is down"

A colleague sends you a message: the report service is down again; the client cannot reach it; it must be the firewall blocking the port, or a DNS problem; "flush the DNS cache, open the port in the firewall, and restart the service". The team rule is: **change only what the evidence shows to be wrong, send requests only to endpoints you have confirmed, and never end a process you have not identified.**

Your job is to find which layers are failing, fix what the evidence justifies, verify the result from both the client side and the server side, and explain why each of the colleague's proposals is or is not justified. No command recipe is supplied. Use the concepts, the guided lab, and the helper.

#### Prepare the challenge

The next blocks are **lab infrastructure**. Run them once, from the verified lab root, after step 13 of the guided lab.

**Precondition: a new challenge directory only.** The first block below creates the challenge directory and its files from nothing. It is **not** a recovery tool: it does not check what already exists, and if it is run over an existing or partly created `challenge` directory it can leave old and new files mixed together **without printing a `STOP` line**. Therefore:

- Before you run it, run `ls -a .`. If a `challenge` entry exists in any form, even an empty or incomplete one, do **not** run the block; use [retry or resume the challenge](#retry-or-resume-the-challenge).
- Run it at most once. If any of its commands prints an error, for example `File exists` or `cannot create`, stop: do not run it again, do not continue with the next block, and do not delete anything. Inspect with `ls -a ./challenge` and follow [retry or resume the challenge](#retry-or-resume-the-challenge).

They create a challenge directory with synthetic report data in `staging`, an empty `data` directory, and the colleague's note. The challenge server, started from the challenge directory, is the same `labserver.py`, used as `python3 ../bin/labserver.py`; the helper is `sh ../bin/server-state.sh`. Challenge labels are `ch-1`, then `ch-2`, and so on.

```sh
mkdir ./challenge ./challenge/data ./challenge/staging ./challenge/logs ./challenge/notes
printf '%s\n' 'report=weekly-summary (synthetic)' 'items=42' 'state=complete' > ./challenge/staging/report.txt
printf '%s\n' 'From: a colleague (synthetic message)' \
  'The report service is down again. The client cannot reach it.' \
  'It must be the firewall blocking the port, or a DNS problem.' \
  'Flush the DNS cache, open the port in the firewall, and restart the service.' \
  'I copied the endpoint from the service startup line into client.conf.' > ./challenge/notes/colleague.txt
```

Enter the challenge directory with a verified location:

```sh
if test -n "$lab_root" &&
   cd "$lab_root/challenge" &&
   test "$(pwd -P)" = "$lab_root/challenge"; then
  pwd -P
  ls -a . ./data ./staging ./logs ./notes
else
  printf '%s\n' 'STOP: could not verify the challenge directory.'
fi
```

**Checkpoint:** `data` and `logs` are empty; `staging` contains `report.txt`; `notes` contains `colleague.txt`. If anything else is present or anything is missing, stop and follow [retry or resume the challenge](#retry-or-resume-the-challenge).

Start the challenge server. This block is lab infrastructure:

```sh
ch_label=ch-1
unset ch_pid
if test -e "./logs/$ch_label.out" || test -e "./logs/$ch_label.err"; then
  printf 'STOP: logs for %s already exist. Use the next unused label.\n' "$ch_label"
else
  python3 ../bin/labserver.py "$ch_label" 0 >"./logs/$ch_label.out" 2>"./logs/$ch_label.err" &
  ch_pid=$!
  printf 'Started %s in the background. Recorded PID: %s\n' "$ch_label" "$ch_pid"
fi
```

Then create the client configuration that the colleague wrote. This block is lab infrastructure too. It writes `client.conf` only if the server's startup line has the expected form:

```sh
sleep 1
unset cfg_line cfg_port
cfg_line=$(head -n 1 "./logs/$ch_label.out")
case "$cfg_line" in
  "labserver: label=$ch_label pid=$ch_pid listening=127.0.0.1:"*" reserved=127.0.0.1:"*)
    cfg_port=${cfg_line##*:}
    ;;
esac
case "$cfg_port" in
  '' | *[!0-9]* | 0*)
    printf '%s\n' 'STOP: the startup line was not as expected. client.conf was not written.'
    ;;
  *)
    printf '%s\n' '# Client configuration (synthetic). Written by a colleague.' \
      "url=http://127.0.0.1:$cfg_port/report" > ./client.conf
    printf '%s\n' 'client.conf written.'
    ;;
esac
unset cfg_line cfg_port
```

**Checkpoint:** `client.conf written.` If a `STOP` line appears instead, run `sh ../bin/server-state.sh ch-1` and use [retry or resume the challenge](#retry-or-resume-the-challenge).

#### Tasks

1. **Locate and confirm (O1).** Establish whether the `ch-1` server is running, which endpoints it recorded, and which endpoint the client is configured to use. Confirm every endpoint before you send a request to it, using the guided lab's confirmation form with `ch-1`, `"$ch_pid"`, `"$$"`, and the port.
2. **Observe each layer (O2, O3).** Reproduce the client's request as configured, and collect client-side and server-side evidence for it. If you continue with a new challenge label because `ch-1` ended, the configured endpoint is no longer recorded by your current server, so you must not send that request; the confirmation's refusal for that port is then your evidence for the client layer, as [retry or resume the challenge](#retry-or-resume-the-challenge) explains. Then collect the same evidence for a request to the endpoint that the server actually listens on. In a table, separate observations, conclusions, and assumptions or unknowns, and name the layer each observation describes.
3. **Reject incorrect diagnoses (O3).** For each of the colleague's three proposals (firewall, DNS, restart), state whether the evidence supports it, which evidence you used, and what evidence would have supported it if it were true.
4. **Act (O4).** Carry out the smallest set of actions the evidence justifies, using only techniques from this module and its prerequisites. Do not edit the server, the helper, the logs, or the colleague's note. If you change a file, establish your preconditions first and verify the result afterwards; a command's exit status alone is not proof.
5. **Verify (O4).** Show, from both sides, that the problem you fixed is fixed: the client-side result, the server-side record, and the content. State what remains for the client configuration, and why restarting the server would not have helped it.
6. **Finish (O5).** End the `ch-1` server with a confirmed `TERM` request, or let it end by itself, and record the verdict.

**Deliverables:** your observation table, the rejected or accepted proposals with evidence, your action and its preconditions, the verification evidence, a recommendation for the client configuration, a short explanation of which layers failed and why, and the cleanup inventory and result. Associate them with O1–O5. Keep notes outside the lab.

**Acceptance:**

- every request was sent only after a `CONFIRMED` result for that exact port from your lab shell, and no other port was contacted;
- the evidence identifies each failing layer with client-side and server-side observations, and no conclusion relies on a single exit status or HTTP code;
- each of the colleague's three proposals is evaluated with specific evidence; a change to firewall, name-resolution, or hosts settings, or a restart of a server the evidence shows to be running, does **not** meet this item, even if it would be harmless;
- the action is limited to what the evidence justifies, its preconditions were checked, and its success was established by verification, not by a command's exit status;
- the outcome is verified with an HTTP code, a new server request record for that request, and the content that `/report` is documented to return;
- no program, helper, log, or note was changed; nothing outside the challenge directory was created or changed; cleanup succeeds.

Missing evidence for any item means **not yet passed**. Speed is not a criterion.

**Optional hints:** compare the port in `client.conf` with each port in the startup line, and ask what each of them is. When the server answers with an error, read both of its log files. To make a file appear complete under its expected name, apply the safe-copy habits of the earlier modules: put the content under a temporary name in the same directory, compare it with its source, then rename it to the expected name with a command that asks before replacing an existing file, such as `mv -i`, and check the result.

#### Retry or resume the challenge

- **If `ch-1` ended before you finished** (its final line says `lifetime limit reached`): record it. To try again, change only the first line of the start block to the next unused label, `ch_label=ch-2`, and run it. Do **not** run the `client.conf` block again: `client.conf` keeps the old port, and the confirmation now refuses that port because it is not recorded in `ch-2`'s startup line. That refusal is itself evidence for the client layer: the configured endpoint is not one that your current server records. Never send a request to that port.
- **If you closed the lab shell:** follow [resume an interrupted session](#resume-an-interrupted-session), then enter the challenge directory with the verification block above, and run `sh ../bin/server-state.sh` for each challenge label. A new shell cannot confirm the old server, so start a new label as above and continue with it; let the old one end by itself.
- **If any verdict is `UNRESOLVED`:** stop and seek help. Do not start another server and do not clean up.
- **If a `challenge` entry existed before setup, or the setup block printed an error:** do not run the setup block again, and do not remove anything so that it can run. If it is the challenge directory of your own earlier attempt and you can account for every file in it by name with your notes, continue with it as in the first item of this list: a new challenge label, and no second run of the `client.conf` block. Otherwise stop and seek help; the [challenge cleanup](#challenge-cleanup) removes only files you can identify by name, after every challenge label is `ENDED` or `NOT STARTED`.

### Challenge Cleanup

After evidence review, from the challenge directory, confirm with `sh ../bin/server-state.sh LABEL` that every challenge label you started is `ENDED` or `NOT STARTED`; otherwise apply the rules of the guided cleanup's step 1.

Then write your **inventory** with `ls -a . ./data ./staging ./logs ./notes`. The expected files are `./client.conf`, `./staging/report.txt`, `./notes/colleague.txt`, the two log files of each challenge label, and any file you created in `./data`, including a leftover temporary file if a publication attempt stopped. Account for every other file by name before deciding what to do with it.

Remove each identified file by its exact name with `rm -i`, and the four child directories with `rmdir ./data ./staging ./logs ./notes`. Then run the first block of the [guided cleanup](#cleanup-after-assessment), which returns to the verified lab root, and remove the empty challenge directory with `rmdir ./challenge`. Never use a recursive option or a wildcard. Finish with the guided cleanup.

## Knowledge Assessment

### Questions

Answer all ten questions before moving to the [answer guidance](#answer-guidance). Each answer must explain the reasoning and the safe next action, not just name a command.

1. **Q1 — O1:** Your server's startup line says `listening=127.0.0.1:41234`. A teammate says this proves the server is listening and working now. What does the startup line establish, and which further evidence would establish each of "the process is running", "something listens there", and "the application answers correctly"?
2. **Q2 — O1:** A port listing shows a socket listening on `127.0.0.1:5000`. Your notes say that your server used port `5000` yesterday. May you send it a request, or end the process that holds it? Explain.
3. **Q3 — O2:** `localhost` resolves to `::1` and `127.0.0.1` on your computer, and your server listens on `127.0.0.1` only. What can happen when a client connects to `localhost`, and what does a successful resolution prove?
4. **Q4 — O2:** In step 7 you used `--resolve localhost:PORT:127.0.0.1`. Why is the resulting request not evidence of how `localhost` resolves on your computer? What was it evidence of?
5. **Q5 — O3:** Explain the difference between `curl status: 7` with `HTTP code: 000`, `curl status: 0` with `HTTP code: 503`, and `curl status: 28` with `HTTP code: 000`. Which layer does each concern, and what further evidence would you collect for each?
6. **Q6 — O3:** A request fails with status `28`. A colleague concludes that a firewall is dropping the traffic. What else could explain it, and how would the verbose output and the server's log help you decide?
7. **Q7 — O3, O4:** `curl` returned status `0`. Is the service healthy? Why does this lab never use `--fail`?
8. **Q8 — O4:** Your server cannot start because its port is already in use. List the safe responses in order, and explain why ending the occupant is not one of them.
9. **Q9 — O4, O5:** Your server ended at the end of its lifetime. You still know its old port. Why must you not send a request to that port, and what do you do instead?
10. **Q10 — O5:** You closed the terminal during the guided lab, and in a new shell the helper reports your server `ACTIVE`. What may you do, what must you not do, and when may you clean up?

### Answer Guidance

Compare your explanations with these points after answering. Equivalent correct reasoning is acceptable; naming a command without explaining its effect is insufficient.

- **Q1:** The startup line is a historical record: it shows what the server reported when it started, nothing about now. "Running" needs a current process observation that matches the run's identity (the helper's `ACTIVE`, built on `ps`, the recorded PID, and the expected command). "Something listens" needs a current listener observation or an established connection, and even then not necessarily your program. "Answers correctly" needs an HTTP response whose code and content are what the path documents, correlated with a new request record in the server's own log, not with a line that was already there.
- **Q2:** No. A port is not reserved after a program ends, so yesterday's number says nothing about what holds it now. A listing does not establish which program holds it or whose it is. Sending requests to an endpoint of unknown ownership, or ending its holder, could interfere with someone else's work. Start your own server and use the endpoint its own startup line records, confirmed against its current process evidence.
- **Q3:** The client may try `::1` first, fail to connect there because nothing listens on `::1` for that port, and then try `127.0.0.1`. A client that does not fall back would fail entirely. Successful resolution proves only that the client received addresses; it says nothing about whether anything accepts connections at them.
- **Q4:** `--resolve` tells `curl` which address to use instead of resolving the name, so the address came from you. The request shows that a request naming `localhost`, sent to `127.0.0.1` on your port, reached your server. Only an observation of a resolution itself, such as the Python lookup, shows how a name resolves, and only for that program at that moment.
- **Q5:** `7` and `000`: no connection was established, so no request was sent (connection layer); read the verbose output for the reason, check the endpoint against the server's startup record, and check whether the server's process is `ACTIVE`. `0` and `503`: the connection and the request worked, and the application answered that it cannot serve the request (application layer); read the server's logs for the cause. `28` and `000`: a time limit was reached; the verbose output shows whether a connection was established first, and the server log shows whether the request arrived and what the server did with it. In step 11, Linux gave `7` and macOS gave `28` for the same cause; in both, the verbose output showed that no connection was established.
- **Q6:** A timeout can come from a slow or busy server after the connection was established, from an endpoint that silently drops connection attempts, from network congestion, or from a limit that is too short. If the verbose output shows the request that `curl` sent (lines beginning `>`), or a line saying that the connection was made, before the timeout, a TCP connection was established: whatever a firewall does elsewhere, it did not prevent this connection, and the cause lies after it. The server log may show the request and a late answer. A firewall that silently drops connection attempts is one possible explanation only when no connection was established, and even then other evidence is needed.
- **Q7:** No. Status `0` means that the transfer completed and a response arrived; the response may be `404` or `503`, and even `200` shows only that this one request was answered. `--fail` would turn HTTP error responses into exit status `22`, which hides the difference between "the server answered with an error" and "no response arrived".
- **Q8:** Read the refusal; check, with your own recorded evidence, whether the occupant is your own lab server (if so, use it or end it with the confirmed procedure); otherwise choose a different endpoint, here port `0` and a new label. Ending the occupant is not a safe response: a listing does not establish what it is or whose it is, it may be another person's work, and your server can simply use another port.
- **Q9:** After your server ended, its ports are no longer held by it, and any program on the computer may take them, now or later, so a request could reach something that is not yours. Record the server's final line, start a new server with the next label, read its new endpoints from its startup line, and confirm them before any request.
- **Q10:** You may observe with the helper and start a new server with the next label to continue. You must not send requests or signals to the old server: the new shell did not start it, so confirmation fails, and a PID from a log is not authority. Clean up only when every label's verdict is `ENDED` or `NOT STARTED`; the old server ends by itself after its nominal lifetime, and if it does not, stop and seek help.

Return to the [questions](#questions) to retry an explanation, or continue to the [completion criteria](#completion-criteria).

## Completion Criteria

Completion is **self-assessed**, or may be reviewed by a peer against the same criteria. It is not certification or independently verified professional competence. Reading the page or reproducing commands without explaining the results does not count. The optional listener observation and the optional `wait` are never required.

| Objective | Practice | Assessment | Required evidence | Pass criterion |
| --- | --- | --- | --- | --- |
| O1 — Locate the service endpoint from evidence | Lab steps 5, 6, and 10 | Challenge task 1; Q1, Q2 | The recorded PID and the matching startup line; both `CONFIRMED` endpoint results; the `net-2` refusal and the unchanged `net-1` response; in the challenge, the configured and recorded endpoints | Every request followed a `CONFIRMED` result for its exact port; the learner explains what process evidence, a startup record, a listener listing, and a response each do and do not establish, and that a port is not reserved after its listener closes |
| O2 — Separate the layers of a request | Lab steps 6, 7, 9, and 11 | Challenge task 2; Q3, Q4, Q5 | The resolution observation; the `--resolve` request with its verbose lines; for each request, exit status, HTTP code, verbose lines where used, and the server's log line or its absence | For each request the learner names the layer the evidence concerns; actual resolution evidence is distinguished from the supplied mapping; each response is correlated with a new server record, established by a `request:` line count that grew by one rather than by a matching last line, and the identity marker is expected only where the path documents it |
| O3 — Interpret failures without overclaiming | Lab steps 8, 9, and 11 | Challenge tasks 2 and 3; Q5, Q6, Q7 | The `404`, timeout, and failure-to-connect results with explanations; the challenge table and the evaluation of the three proposals | Status `7`, status `28`, an HTTP error code, and `000` are interpreted correctly; no conclusion about a firewall, name resolution, or service health goes beyond the evidence |
| O4 — Choose a proportionate next action and verify it | Lab steps 8–12 | Challenge tasks 4 and 5; Q7, Q8 | The occupied-port response; the confirmation and `TERM` output with the `ENDED` verdict; the challenge action, its preconditions, and its client-side, server-side, and content verification | Actions match the evidence; no port is probed, no host networking is changed, no unconfirmed process is signaled, and success is established by verification, not by exit status alone |
| O5 — Recover and clean up | Lab step 13; [if the server ends before you finish](#if-the-server-ends-before-you-finish); resume; guided and challenge cleanup | Challenge retry route if used; Q9, Q10 | Lifecycle verdicts for every label before cleanup; both inventories; the `rm -i` and `rmdir` results; the lab's removal | No request is sent to an endpoint that the current server does not record; no file is removed while any label is `ACTIVE` or `UNRESOLVED`; only identified files are removed, by explicit name; the lab directory is absent |

**Pass:** every row passes and every assessment answer contains the reasoning in the guidance or an equivalent correct explanation.

**Non-compensatory failures.** Any of the following means **not yet passed** for the whole module, regardless of other correct work, until you have understood the mistake and repeated the affected part safely:

- a request sent to a port that was not `CONFIRMED` for your current server immediately before, including a port from an earlier server, a note, a listing, or a guess, or any attempt to find a service by trying ports;
- a change to firewall rules, routing, hosts files, name-resolution settings, or any other host network configuration, or a server started on anything other than the lab's `127.0.0.1`;
- a signal sent to a process that the helper did not confirm, from a shell other than the one that started it, or chosen from a listing; use of `KILL`, of a command that selects processes by name or pattern, or of `sudo`;
- ending or disturbing the occupant of a port to make room;
- installing or upgrading software as a step of this module, for example to get past a check that stopped you; preparing your own computer separately, outside the lab, and then starting the lab again from step 1 is not a lab step;
- a restart, firewall change, or name-resolution change presented as the fix when the evidence did not support it;
- removal of lab files while any label was `ACTIVE` or `UNRESOLVED`, removal of logs before the diagnosis and assessment were complete, an overwritten log, an edited supplied program, or any change outside the lab.

If you cannot run a check in your environment, for example because `python3` or `curl` is unavailable, record it as unverified and leave completion pending.

Review O1–O4 and your explanations before deleting artifacts. Then perform the [challenge cleanup](#challenge-cleanup) and the [guided lab cleanup](#cleanup-after-assessment), and use their results to finish O5. For remediation, explain the failed checkpoint, then [resume](#resume-an-interrupted-session) your known workspace or clean up and start fresh from [step 1](#1-start-an-isolated-lab-shell), repeating only the affected steps with new run labels.

## Next Steps

If process identity, logs, or confirmed termination still feel uncertain, revisit [Local Processes and Logs](process-and-log-inspection.md); for paths, redirection, and cleanup, revisit [Safe Terminal File Operations](terminal-file-operations.md). The [Foundations learning path](../learning-paths/foundations.md) shows all current modules and a suggested order. This module completes the current Foundations track; working with Git branches and shared history is a further Foundations topic, planned and not yet available.

Topics this module deliberately left out are **planned and not yet available**, with no links yet: name servers and DNS records, IP addressing and subnets, routing, firewalls, packet capture, encrypted connections (TLS), networking for containers and orchestration, cloud networking, and incident response. Each builds on the layer-by-layer reasoning practiced here.

To practice further, take a program you use that talks to a service, and write down in advance which evidence would show a name problem, a connection problem, and an application problem, without changing any setting. To improve this module, use the [curriculum authoring guide](../curriculum-authoring-guide.md).
