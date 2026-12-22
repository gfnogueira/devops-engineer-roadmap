# Design Specification: Network Connectivity Diagnosis

**Competency:** `network-connectivity-basics` · **Level:** Foundations · **Status:** implemented (task M4-F.2, 2026-12-14); **Linux L1-NET validation complete with documented limitations** (M4-F.3 runtime validation, M4-F.3A targeted remediation and regression, M4-F.4 independent review, M4-F.5 editorial consolidation, all 2026-12-14). The [module](../modules/network-connectivity-basics.md), its competency record, and its sixth position in the Foundations track are part of the curriculum. The results, their limits, and the bindings of every runtime-tested and editorial revision are in the [closure report](../validation/network-connectivity-basics-linux-l1-net-closure.md). The current module revision is an editorial successor of the remediated, runtime-tested one: its fenced blocks, supplied programs, and R-NET-1 are byte-identical, but it was not itself run again from beginning to end. Only one Linux environment (Ubuntu 24.04 on arm64, Python 3.12.3, curl 8.5.0) has been exercised in that validation; other Linux systems and WSL2 are not validated. A script later ran the module on one Mac (2026-12-22), outside that validation; the [macOS validation report](../validation/network-connectivity-basics-macos-validation.md) records it and one difference from Linux. No learner pilot has taken place. No translation exists, and this specification does not record any publication or consumer integration.

This document guides module authors, reviewers, and validators. It is not a lesson, and learners should not follow it: it contains the challenge's reference solution. Its architectural context is recorded in [ADR 0002](../adr/0002-foundations-beta-learning-architecture.md). The module follows the [curriculum authoring guide](../curriculum-authoring-guide.md), including its eleven headings and its rules for [labs with processes, local services, and networking](../curriculum-authoring-guide.md#labs-with-processes-local-services-and-networking). It reuses the identity, signal, and cleanup principles of [Local Processes and Logs](process-and-log-inspection.md) (PLI) as finally implemented and validated, including that competency's later findings. Where this specification and the guide differ, the guide governs. Where this specification and the module differ, the module is the learner-facing text and the difference is a defect to resolve.

Labels used here:

- **Decided:** follows from ADR 0002, the authoring guide, or a maintainer decision recorded below.
- **Design:** the implemented design, open to change through review.
- **Source-verified:** checked against the cited source text on 2026-12-14. This establishes documented intent, not the behavior of any installed program.
- **Source-inspected:** read in the CPython source code during design (task M4-F.1), not in the documentation.
- **Unverified:** a runtime expectation that must be confirmed by execution. These labels record the state at implementation (M4-F.2), when every runtime statement was unverified; they are kept as written. Behaviors observed in L1-NET by M4-F.3 and M4-F.3A are listed in [validation outcome](#validation-outcome-m4-f3-to-m4-f5); everything else remains unverified.

## Revision notes

- **M4-F.2 (2026-12-14): initial implementation.** Created from the M4-F.1 design report as accepted by the maintainer with decisions OD-1 to OD-8 and mandatory corrections F01 to F08, recorded below. Differences from the M4-F.1 design: the helper verdict `LISTENING` became `ACTIVE`; a guided failure to connect uses a port that the server itself holds without listening (the `reserved` port) instead of a port that a previous server used; the challenge's stale-endpoint layer uses the same reserved port instead of a port from an earlier server; requests require a confirmation, including the port, before every request; the server handles `TERM` and `HUP` and treats Python's own `KeyboardInterrupt` as a stop request; a name observation and a supplied address mapping replace a connection to `localhost` through the system resolver.

- **M4-F.3 (2026-12-14): runtime validation** in the L1-NET image: 44 of 47 planned identifiers executed and passed, five findings (F3-01 to F3-05), verdict blocked pending targeted remediation. No change to this document or the module.
- **M4-F.3A (2026-12-14): targeted remediation and regression** of the five findings; see [targeted remediation](#targeted-remediation-m4-f3a).
- **M4-F.4 (2026-12-14): independent review**, verdict ready for consolidation with documented limitations; six editorial findings NCB-R-01 to NCB-R-06.
- **M4-F.5 (2026-12-14): editorial consolidation**; see [editorial consolidation](#editorial-consolidation-m4-f5). No fenced block, supplied program, objective, criterion, or assessment revision changed.

## Educational purpose

**Decided.** ADR 0002 describes this competency as: diagnose a connection problem layer by layer, namely name resolution, address, port, and HTTP response, using a learner-owned service on the loopback interface. It requires `process-and-log-inspection` because the laboratory starts a local service, verifies that it runs, and must stop it safely.

**Design.** The module teaches six layers in a fixed order (name, address, process, connection, response, diagnosis) and three explicit non-implications: resolution does not prove connectivity, an open port does not prove application health, and a failed request does not prove a firewall problem. The transferable habits are: confirm an endpoint against the service's own record before using it; read the client's exit status, verbose output, and HTTP code together; correlate client and server evidence; distinguish intended from observed results; and choose the smallest justified action, verified afterwards.

## Learner entry assumptions

**Decided.**

- **Required competency:** `process-and-log-inspection`, and through it `terminal-file-operations`. The learner can start a background program with its own log pair, save `$!`, read a helper's verdicts, request `TERM` only after confirmation from the original lab shell, distinguish the three facts after a request, and clean up by explicit name after establishing that nothing is active.
- **Not required:** `shell-script-automation`, `local-access-and-secrets`, `git-change-management`. No additional required edge exists.
- **Not assumed:** TCP/IP, ports, name resolution, HTTP, or `curl`. The module's [core concepts](../modules/network-connectivity-basics.md#core-concepts) teach these at the point of use. The learner is assessed on interpreting results, not on writing the supplied programs.
- **Environment:** Linux or macOS, an ordinary account, `/bin/sh`, `python3`, `curl`, `ps`, and the prerequisite's utilities. No administrator access, internet access, installation, or container.

## Maintainer decisions

**Decided** (maintainer decisions for M4-F.2, following the M4-F.1 design report):

| ID | Decision | How the candidate applies it |
| --- | --- | --- |
| OD-1 | Accepted: a supplied Python standard-library HTTP server with fixed IPv4 loopback binding; never the unrestricted `http.server` command-line interface | `labserver.py` binds only `127.0.0.1` and has no option to change it. The module explains why the built-in command is not used (source-verified: its bind option defaults to all interfaces; the module "is not recommended for production") |
| OD-2 | Accepted: a real response-timeout scenario with `/slow`; connection timeout taught conceptually; networking never modified to create one | Guided step 9 uses `--max-time 2` against a five-second response. The [timeouts](../modules/network-connectivity-basics.md#timeouts) concept explains the connection-phase timeout without exercising it |
| OD-3 | Accepted with limitations: nominal lifetime 1200 s, never described as an unconditional wall-clock guarantee; request handling, scheduling, suspension, and other limitations documented | See [Durations and bounds](#durations-and-bounds). The module's [lab server and its lifetime](../modules/network-connectivity-basics.md#the-lab-server-and-its-lifetime) lists the limits |
| OD-4 | Modified: `ss` and `lsof` only as optional, platform-specific observations, never required; no `iproute2` in the initial L1-NET image without a concrete validation requirement | Guided step 7 has one optional, read-only listener observation with its limits. The validation oracle reads `/proc/net/tcp` and `/proc/net/tcp6` instead of `ss`, so no case needs `iproute2` |
| OD-5 | Modified: Python 3.12+ and curl 8.x as the intended reference environment; minimum feature requirements, recommended versions, and validated versions kept apart; no support claim from option availability | See [Tool versions](#tool-versions). The module states the intended reference and that no version has been validated |
| OD-6 | Accepted with durable wording: TFO and GCM count-dependent wording becomes count-independent; no executable, assessment, or safety change; hash changes and localization implications recorded; historical evidence and publication obligations preserved; no evidence regenerated or rebound | One sentence in each module's Next Steps now says "all current modules". See [Localization considerations](#localization-considerations) |
| OD-7 | Deferred: the L1-NET image needs separate authorization in M4-F.3; no image or container created or changed now | No image, container, or Dockerfile was touched. See [Environment preflight NET-E00](#environment-preflight-net-e00) |
| OD-8 | Conditionally accepted: interpreter-independent argument matching only as one component of identity evidence; an exact suffix alone never establishes identity | See [Identity, endpoint, and signal safety model](#identity-endpoint-and-signal-safety-model). The interpreter position is constrained, and the match is one of seven required pieces of evidence |

### Implementation decisions made in M4-F.2

**Design**, new in this task and subject to maintainer review:

| ID | Decision | Reason |
| --- | --- | --- |
| N1 | One read-only helper, `server-state.sh`, with a lifecycle form (`LABEL`) and a confirmation form (`LABEL PID SHELL-PID PORT`) | F08 asks for one helper. The confirmation form replaces PLI's separate `confirm-target.sh` and adds the endpoint check (F02) |
| N2 | A confirmation, including the exact port, precedes **every** request and the `TERM` request | F02: a syntactically valid port is never sufficient; the endpoint must be recorded by the current, confirmed server. A non-destructive request is held to the same evidence as a signal, which keeps one rule for the learner |
| N3 | The server holds a second port, bound and never listening (`reserved`), and prints it in its startup line | F02: gives the guided failure to connect and the challenge's wrong-endpoint layer an endpoint that the current server owns, so no request ever goes to a port whose ownership is uncertain. It also teaches that a port in use is not necessarily accepting connections |
| N4 | The learner types `port=` and `rport=` from the startup line; the confirmation validates them against the record before any request | F02: "validate manually entered endpoint values against the relevant startup record". Typing keeps the skill of locating the endpoint with the learner; every lab block stays byte-exact |
| N5 | Name resolution is observed with Python's `getaddrinfo` (no connection), and the request that names `localhost` uses `curl --resolve localhost:PORT:127.0.0.1` | F07: an unexpected resolution result can never cause a connection elsewhere. The supplied mapping is explicitly distinguished from resolution evidence |
| N6 | The server's refusal line on standard error records its label and PID; `NOT STARTED` needs no startup line, that refusal as the first error line, and a working `ps` showing no live process (or only a defunct one) at that PID | F05: an empty or missing startup log never yields `NOT STARTED` while a start may still be in progress |
| N7 | `ENDED` needs a final line and a working `ps` showing no process, or a defunct one, at the PID. A PID that shows any other command is `UNRESOLVED`, not `ENDED` | F03, F05: closes the PLI O-2 class (a shortened command classified as a different command) and the PLI-R-04 class (whitespace output) by construction. Cost: real PID reuse after the server ended keeps the label `UNRESOLVED` until the other program ends; cleanup waits, which is fail-closed |
| N8 | The server handles `TERM` and `HUP` with one flag-setting handler; `INT` is only Python's default `KeyboardInterrupt`, caught to write the final line | F04: `TERM` is the taught procedure. `HUP` is handled so that a terminal closure that delivers it ends the server with a final line, which turns a lost-shell case into `ENDED` instead of an unexplained missing final line. No custom `INT` handler is installed: Python converts `INT` only if the parent has not changed it (source-verified), and the module never relies on it |
| N9 | The server checks, just before writing a response, whether the connection already reports end of input or an error, and then logs `not written: the connection reported end of input or an error` instead of attempting the write; a write that raises an error is logged `write failed: connection error` (M4-F.3A, F3-03) | F04: client disconnect during `/slow` is recorded without claiming delivery. `written` means that the write succeeded, that is, the response was handed to the operating system; it never means received. End of input is what the server observes when the client closes the connection or shuts down its sending side; the server cannot tell which, or whether the client could still receive |
| N10 | The server avoids reverse name lookups, does not use Python's default request logging (timestamps, client ports), and writes fixed English lines | Python's `HTTPServer.server_bind` performs a reverse lookup of the bind address (source-inspected); the server uses `socketserver.TCPServer` directly. Fixed lines make validation deterministic and translation-neutral |
| N11 | Labels `net-1`–`net-99` (guided; the helper uses `./bin`) and `ch-1`–`ch-99` (challenge; `../bin`); a new label for every start | As PLI N6. The label also selects the expected command path |
| N12 | Every `curl` call has `-q` first, `--noproxy '*'`, `--connect-timeout 3`, and `--max-time 5` (2 in step 9); no `-o`, no `--fail`, no retries | F01, F04: bounded, unaffected by personal configuration and proxies, and HTTP errors stay distinct from transport failures. No output file is written, so `set -C` is never bypassed by `curl` |

## Findings F01–F08 and their resolutions

| Finding | Resolution in the candidate |
| --- | --- |
| F01 curl exit status semantics | The module's [reading curl results](../modules/network-connectivity-basics.md#reading-curl-results) table states status `7` as "failed to connect", with "refused" as one reason visible only in verbose output; status `6` as a name-resolution failure; status `28` as a time limit whose phase only verbose output identifies; `000` as `curl`'s representation of "no HTTP code", not a server status; status `0` as "a response arrived", not health. `--fail` is never used, and the module says why. Each guided failure is interpreted with exit status, verbose lines, HTTP code, and the server's log together. The curl manual does not document the `000` value (source-verified absence); the module labels it as expected behavior pending runtime confirmation |
| F02 Endpoint ownership and port reuse | No request ever targets a port from an earlier server. Every request is preceded by a confirmation that the port is recorded in the startup line of the current `ACTIVE` server, confirmed with the original shell's `$!` and `$$` (N2, N4). The guided failure to connect and the challenge's wrong-endpoint layer use the server's own `reserved` port (N3). The module teaches that a port is not reserved after its listener closes, forbids requests to old ports explicitly in steps 12 and 13, the server-expiry route, the resume table, and the challenge retry route, and makes such a request a non-compensatory failure. See [Stale-endpoint evaluation](#stale-endpoint-evaluation) for the five cases the maintainer listed |
| F03 Process identity | `CONFIRMED` requires all of: the learner's `$!` value passed as `PID` (valid format, at most nine digits); `SHELL-PID` equal to `$$` (valid format) and equal to the `ps` parent of `PID`; the unique label in the log names, the startup line, and the command; an exactly reconstructed startup line whose PID equals `PID`; a working `ps` (self-check); and command arguments of the form `INTERP BIN/labserver.py LABEL PORT-ARG`, where `INTERP` is one word naming a Python 3 interpreter. A truncated, empty, whitespace-only, multi-line, contradictory, or failed `ps` observation yields `UNRESOLVED` and can never yield `ACTIVE`, `ENDED`, `NOT STARTED`, or `CONFIRMED`. A new shell is never the parent, so signal authorization is impossible after the original shell is lost. The module and this document do not claim atomicity, protection against adversarial processes, or elimination of PID-reuse races |
| F04 Server lifetime and bounded operations | The server's limits are stated separately: nominal lifetime, checked between requests; per-operation socket timeout (10 s), not a request deadline; `/slow` duration (5 s); signal handling latency (about 1 s idle, after the current request otherwise); observed termination by the helper. No exact termination time and no guaranteed final record are promised. Missing or contradictory evidence stays `UNRESOLVED`. Client disconnect during `/slow` is logged as not written (N9). Intended status and observed response are distinguished in step 9. Custom handlers are limited to `TERM` and `HUP` (N8) |
| F05 Process state versus listener state | The PLI vocabulary `ACTIVE`, `ENDED`, `NOT STARTED`, `UNRESOLVED` is used. `ACTIVE` describes the process only; the module's [evidence table](../modules/network-connectivity-basics.md#evidence-at-each-layer) separates current process state, historical startup record, current listener observation, established connection, HTTP response, server record, and content. The optional listener listing states its limits. `NOT STARTED` follows N6. Cleanup proceeds only on `ENDED` or `NOT STARTED` for every label |
| F06 Challenge publication safety | R-NET-1 Part 2 follows the corrected R-PLI-1 pattern (temporary name, `cmp`, `mv -i`, postconditions) and adds explicit preconditions: neither destination name exists (not even as a symbolic link), and the staging file is a regular file, not a symbolic link. `Report data published.` appears only when the copy exists, is regular, and matches; `mv` returned `0`; the temporary name is gone; and the destination is a regular file, not a link, matching the staging file. Otherwise a `STOP` line appears and nothing is removed. Part 3 verifies with a confirmed request. No generic publication tool is introduced |
| F07 Loopback and name resolution | Every request connects to `127.0.0.1`. The name observation connects to nothing; the request that names `localhost` uses a supplied mapping to `127.0.0.1` (N5). The module distinguishes the two, says that an unusual resolution result must be recorded and never connected to, says that loopback is local to the computer but not private to the user, and never edits hosts files, resolver settings, routing, or firewall rules |
| F08 Complexity and recovery | One supplied server, one read-only helper, one active learner server on the normal path (a second one exists for under a second in the occupied-port step), one `curl` pattern, six guided situations, and a challenge with two failing layers. The tension between a 1200-second lifetime and a longer study session is resolved by the [server-expiry route](../modules/network-connectivity-basics.md#if-the-server-ends-before-you-finish): blocks use variables, so continuing needs one changed label and two new assignments. No additional prerequisite. See [Complexity assessment](#complexity-assessment) |

## Scope boundaries

**Decided.** In scope: hostname, IP address, port, endpoint, loopback (`127.0.0.1`, `::1`), name resolution as an observation, address selection, binding, listening, connecting, the HTTP request and response with status codes `200`, `404`, `503`, `curl` exit statuses `0`, `6`, `7`, `28`, the `000` code, verbose output, timeouts as a concept and after connection, occupied ports, port reuse, unexpected responders, server-side evidence, and the prerequisite's process rules.

Out of scope, named in Next Steps as planned later topics: name servers and DNS records, IP addressing and subnets, routing, firewalls, packet capture, TLS, container and orchestration networking, cloud networking, and incident response. Not used in learner-facing content: `sudo`, `nc`, `telnet`, `nmap`, `ping`, `dig`, `nslookup`, `host`, `tcpdump`, `iptables`, `nft`, `ufw`, `pfctl`, `/etc/hosts` edits, `python3 -m http.server`, `--fail`, `curl -o`, `pkill`, `killall`, `KILL`.

## Source verification

Pages read on 2026-12-14 through a fetching agent, with quotes checked against retrieved text.

| Source | Confirmed | Not confirmed |
| --- | --- | --- |
| [curl man page](https://curl.se/docs/manpage.html) (describing curl 8.24.1) | Exit codes 6 "Could not resolve host", 7 "Failed to connect to host", 28 "Operation timeout", 52, 56; `--connect-timeout` "only limits the connection phase"; `-m, --max-time` limits each transfer; `--noproxy` with the single wildcard `*` disables the proxy; `--resolve` provides a custom address for a host and port pair; `-q` as the first parameter skips the curlrc file; `-w` `http_code`; `-s`, `-S`; `-v` prefixes; `-f` makes HTTP responses of 400 or greater fail with code 22 | The version that introduced `--noproxy *` or `--resolve`; what `%{http_code}` prints without a response (`000`); any special handling of `localhost` |
| [MDN HTTP response status codes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status) | 200 "The request succeeded."; 404 "The server cannot find the requested resource."; 503 "The server is not ready to handle the request." | — |
| [Python `http.server`](https://docs.python.org/3/library/http.server.html) (3.15 documentation) | Not recommended for production; the command-line server binds to all interfaces by default; `log_message` writes to `sys.stderr` | — |
| [Python `socketserver`](https://docs.python.org/3/library/socketserver.html) | `allow_reuse_address` defaults to `False`; `handle_request()` returns after `timeout` seconds without a request | `allow_reuse_port` is not documented there; `StreamRequestHandler.timeout` is not documented (source-inspected only: it is applied with `settimeout` in `setup()`) |
| [Python `signal`](https://docs.python.org/3/library/signal.html) | `SIGINT` becomes `KeyboardInterrupt` only if the parent has not changed it; handlers run in the main thread at a later point | The retry of interrupted system calls is documented elsewhere (PEP 475), not on this page |
| [Python `socket.getaddrinfo`](https://docs.python.org/3/library/socket.html#socket.getaddrinfo) | Returns 5-tuples `(family, type, proto, canonname, sockaddr)` | — |
| [RFC 6761 section 6.3](https://www.rfc-editor.org/rfc/rfc6761#section-6.3) | Applications MAY treat localhost names as special; resolution APIs SHOULD return loopback and SHOULD NOT query DNS servers for them | That any particular system does so |
| [ss(8)](https://man7.org/linux/man-pages/man8/ss.8.html) | `-l` listening sockets, `-t` TCP, `-n` numeric | macOS `lsof` was not consulted from an upstream source |
| CPython 3.13 source (M4-F.1) | `http.server` CLI without `--bind` uses a dual-stack all-interfaces server; `HTTPServer.allow_reuse_address = 1`; `HTTPServer.server_bind` calls `socket.getfqdn` | Behavior of other Python versions |

## Supplied programs

**Design.** Both are created by here-doc blocks in the module, run with `python3 ./bin/labserver.py` and `sh ./bin/server-state.sh` (or `../bin/` from the challenge directory), and need only read permission. Neither writes a file or uses a pipeline; only the learner's blocks send signals.

| Program | Role | Arguments | Output | Status |
| --- | --- | --- | --- | --- |
| `labserver.py` | Loopback HTTP server; one request at a time | `LABEL PORT` (`0` or 1024–65535) | stdout: startup line `labserver: label=L pid=P listening=127.0.0.1:N reserved=127.0.0.1:M`, `request:` lines, final `end:` line; stderr: refusal `labserver: label=L pid=P refused: ...` (or a usage refusal without label), errors, notes | `0` lifetime reached, `2` refused, `3` internal error, `5` stopped on request |
| `server-state.sh` | Read-only lifecycle observation and confirmation | `LABEL`, or `LABEL PID SHELL-PID PORT` | Evidence lines; `VERDICT: ...`; in the confirmation form `CONFIRMED: ...` or `NOT CONFIRMED: reason` | Lifecycle: `0` `ENDED`/`NOT STARTED`, `1` `ACTIVE`, `2` `UNRESOLVED` (including usage); confirmation: `0` confirmed, `1` not confirmed, `2` usage |

Server responses: `/health` `200` `labserver ok label=L pid=P`; `/report` `200` with `./data/report.txt` when it is a regular file of at most 4096 bytes (opened with `O_NOFOLLOW` and `O_NONBLOCK`, its type and size checked with `fstat` on the open descriptor before any read), otherwise `503` `report unavailable` and the stderr line `labserver: label=L error: report data missing or unusable: ./data/report.txt`; `/slow` `200` after 5 s; anything else `404` `not found`; methods other than `GET` are answered by Python's own error response and noted on stderr. `request:` lines show known-safe paths literally and others as `(other path)`. The `reserved` port is bound before the startup line is written and released when the server ends.

### Process topology

```text
lab shell (interactive /bin/sh; PID = $$)
 └─ python3 ./bin/labserver.py net-1 0   (PID = $! = startup-line pid; no children)
```

The server starts no child process. A `TERM` or `HUP` request leaves nothing behind once the process has ended. On some macOS installations `python3` may be a launcher that starts the real interpreter as a **different** process; then the startup-line PID differs from `$!`, or the parent is not the lab shell, and confirmation refuses (unverified; see [Platform assumptions](#platform-assumptions)).

### Durations and bounds

**Design, unverified.** Nominal values assume an idle system and are not guarantees.

| Phase | Nominal duration | Bound the server enforces | Not enforced |
| --- | --- | --- | --- |
| Lifetime | 1200 s of a monotonic clock from just before the startup line | Checked between requests, at least once per second when idle | Wall-clock time; time while the computer sleeps; time while suspended; a request in progress |
| One request | Immediate (`/slow` 5 s) | 10 s per socket operation | A client that sends one byte every few seconds can hold a request longer; a single-threaded server serves others only afterwards. File operations for `/report` have no deadline: `O_NONBLOCK` only keeps the open of a FIFO (or a similar special file) from waiting for a writer (M4-F.3A, F3-02); a slow or stalled file system can still delay the server |
| `TERM`/`HUP` handling | About 1 s when idle | Flag checked between requests | During a request: after it completes (up to about 5 s for `/slow`, about 10 s for a silent client, longer for a slow-drip client) |
| Learner client | At most 5 s per request (2 s in step 9), 3 s to connect | `curl` limits | — |
| Learner verification after `TERM` | Three checks about 2 s apart, then one per minute until the nominal lifetime has passed, then stop | Counted in the module | — |
| Server-expiry recovery | One new label and two assignments | — | — |

A final line can be missing after `KILL`, an interpreter failure, or an output failure; the helper then reports `UNRESOLVED`, and the module sends the learner to seek help without cleanup.

## Identity, endpoint, and signal safety model

**Design.**

- **Threat model.** As in PLI: accidental learner mistakes in a controlled lab (mistyped numbers, stale variables, a lost shell, a server that ended earlier, a second start, a failed `ps`, another local program using a port). Not covered: a deliberate adversary on the same computer, other programs racing to reuse PIDs or ports, administrator interference. Loopback is reachable by other local users; the server's content is synthetic and its answers harmless.
- **Identity evidence for `CONFIRMED`.** (1) the learner's `$!` value; (2) valid PID format; (3) the original shell context, `SHELL-PID` = `$$`; (4) `ps` parent of `PID` = `SHELL-PID`; (5) the unique label in log names, startup line, and command; (6) an exactly reconstructed startup line recording `PID`; (7) a working `ps` with an exact command match. No single item suffices.
- **Command match (OD-8).** The observed command must equal `INTERP BIN/labserver.py LABEL ARG`, where `BIN` is `./bin` for `net-*` and `../bin` for `ch-*`, `ARG` is `0` or the recorded listening port, and `INTERP` is one word without blanks equal to `python3`, `python3.N`, or `python3.NN`, or an absolute path ending in one of those or in `/Python`. Leading blanks, multi-line output, and any other prefix fail. Residual: a program named like a Python interpreter, started by the lab shell with exactly those arguments, with a forged startup line recording its PID, would be confirmed; that requires deliberate action and is outside the threat model.
- **Endpoint evidence.** The confirmation's port must equal the listening or reserved port of the same startup line. Because the server holds both ports until it ends, and only an `ACTIVE` server is confirmed, a confirmed port is held by the confirmed process at the time of the check. The check and the request are separate actions; between them the server could end and the port could be taken by another program. The module limits the consequence: every response is correlated with a new request record in the server's log and with the content documented for its path; the identity marker (label and PID) is required only for `/health`, the only path whose documented content contains it. A response without a new matching record, with content that differs from the path's documented content, or from the `reserved` port means that the responder cannot be established, and the learner stops (M4-F.3A, F3-01).
- **Signals.** Only the original lab shell, with `$!`, after `CONFIRMED`, in the same block as `kill -s TERM`. `kill`'s status is reported truthfully; no retry, no escalation, no `KILL`.
- **Cleanup.** Only after `ENDED` or `NOT STARTED` for every label (N6, N7).
- **Residual races.** Not atomic, as in PLI. The module states it.

### Stale-endpoint evaluation

The M4-F.1 design sent a request to the port of a previous server (`N1`). The maintainer asked for an evaluation of five cases:

| Case for a previously used port | Effect of a request to it | Handling in this candidate |
| --- | --- | --- |
| Remains unused | Failure to connect, as intended | Not used: the outcome is not knowable in advance on a shared host |
| Assigned to the new lab server | Unexpected success; the diagnosis changes | Not used. The challenge server uses port `0`; its listening port could coincide with an old one, which no longer matters because the client configuration points to the current server's `reserved` port |
| Occupied by another local process | A request to someone else's service | Prevented: a port is used only after `CONFIRMED` for the current server |
| Unexpected response content | Misleading evidence | A response that cannot be correlated with the current server (no new matching request record, content that differs from the documented content of its path, a `/health` body without the server's label and PID, or any response on the `reserved` port) means stop; no further requests. Expected `404` and `503` bodies and `/report` content carry no marker by design (M4-F.3A, F3-01) |
| Unexpected listener or identity evidence | Uncertain ownership | The confirmation refuses any port not recorded by the current `ACTIVE` server |

The adapted challenge keeps its learning objective (a client-side endpoint error in front of an application-side error) with an endpoint whose ownership is established. Controlled validation (L1-NET, `--network none`, a single user) can make a stale port predictable; a learner's shared host cannot, and the module never relies on it.

## Guided laboratory design

**Design.** Thirteen numbered steps, plus server expiry, resume, unexpected results, and cleanup; see the [module](../modules/network-connectivity-basics.md#hands-on-labs).

| Step | Purpose | Expected observation (unverified) |
| --- | --- | --- |
| 1 | Lab shell, root, `umask 077`, `set -C` | Root path, `drwx------` |
| 2 | Layout; tool lookups; `ps` self-row; versions | `bin`, `logs`; three paths; versions recorded |
| 3 | Supplied server and helper | Exact inventory |
| 4 | Read and predict | Learner notes only |
| 5 | Start `net-1` with port `0`; evidence; `port`, `rport` typed and confirmed | Startup line with two ports; `ACTIVE`; two `CONFIRMED` |
| 6 | S1 success | `200`, status `0`, body with label and PID; new line `request: GET /health -> 200 written` |
| 7 | S2 name observation; supplied mapping; optional listener observation | Addresses for `localhost`; `Connected to localhost (127.0.0.1)`; `Host: localhost:N`; `200` |
| 8 | S3 HTTP error | `404`, status `0`, body `not found` without marker (none expected); new log line `-> 404 written` |
| 9 | S4 timeout after connection | `Connected to`; status `28`; `000`; after 6 s, log `-> 200 not written: the connection reported end of input or an error` |
| 10 | S5 occupied port (`net-2` on `net-1`'s port, after confirming `net-1`) | `net-2` refusal with PID; `NOT STARTED`; `net-1` still answers |
| 11 | S6 failure to connect, on the reserved port | On Linux, status `7` and a verbose refusal; on macOS, status `28` after the connection time limit; `000`; no sent request; no new server log line |
| 12 | Confirmed `TERM`; bounded verification | `CONFIRMED`; acceptance line; final line `stopped on request (TERM)`; `ENDED` |
| 13 | Lifecycle before a pause | `net-1` `ENDED`, `net-2` `NOT STARTED` |

## Independent practical challenge design

**Design.** A colleague claims that the report service is down and blames the firewall or DNS, proposing a cache flush, a firewall change, and a restart; the colleague also says the endpoint was copied from the startup line into `client.conf`. The challenge server `ch-1` is `ACTIVE`. `client.conf` names the server's `reserved` port, so the configured request fails to connect (status `7`, refusal in verbose output, no server log line). A confirmed request to the listening port returns `503`, and only the server's error log names the cause: `./data/report.txt` is missing. The proportionate actions are to publish the staging data safely, verify `200` with the content and the server record, and recommend correcting `client.conf` to the listening port, noting that a restart would change both ports and would not supply the data. Rejected with evidence: firewall (the failure is explained by a non-listening endpoint on loopback, and the listening endpoint answers), DNS (the configuration uses an address, not a name), restart (the server is `ACTIVE` and answers; a restart fixes neither layer). The challenge does not require editing `client.conf`.

**Known design limitation.** The infrastructure block that writes `client.conf` is visible and shows that it uses the last port of the startup line. A careful reader can infer the first layer from it. The second layer, the evaluation of the three proposals, the safe publication, and the verification are not revealed. Hiding the block would conflict with the rule that learners can read every block they run.

### Reference solution R-NET-1

**Design.** Executable under these conditions: in the lab shell that ran the challenge start block with `ch_label=ch-1` and the `client.conf` block, from the verified challenge directory, while `ch-1` is `ACTIVE` (nominally within 1200 seconds of its start), with the helper in `../bin`. It uses `ch_pid`, which the start block set.

```sh
# R-NET-1: reference solution for the Network Connectivity Diagnosis challenge.
# Part 1 (observation and confirmed requests): evidence for each layer.
pwd -P
cat ./notes/colleague.txt
cat ./client.conf
sh ../bin/server-state.sh ch-1
printf 'server-state status: %s\n' "$?"
unset cfg_line cfg_port start_line port published mv_status kill_status
cfg_line=$(tail -n 1 ./client.conf)
cfg_port=${cfg_line#url=http://127.0.0.1:}
cfg_port=${cfg_port%/report}
start_line=$(head -n 1 ./logs/ch-1.out)
port=${start_line#*" listening=127.0.0.1:"}
port=${port%%" "*}
printf 'Configured port: %s. Recorded listening port: %s.\n' "$cfg_port" "$port"
if sh ../bin/server-state.sh ch-1 "$ch_pid" "$$" "$cfg_port"; then
  curl -q --noproxy '*' -sS -v --connect-timeout 3 --max-time 5 \
    -w '\nHTTP code: %{http_code}\n' "http://127.0.0.1:$cfg_port/report"
  printf 'curl status: %s\n' "$?"
else
  printf '%s\n' 'STOP: endpoint not confirmed. No request was sent.'
fi
tail -n 1 ./logs/ch-1.out
if sh ../bin/server-state.sh ch-1 "$ch_pid" "$$" "$port"; then
  curl -q --noproxy '*' -sS --connect-timeout 3 --max-time 5 \
    -w '\nHTTP code: %{http_code}\n' "http://127.0.0.1:$port/report"
  printf 'curl status: %s\n' "$?"
else
  printf '%s\n' 'STOP: endpoint not confirmed. No request was sent.'
fi
tail -n 1 ./logs/ch-1.out
cat ./logs/ch-1.err
ls -a ./data ./staging
cat ./staging/report.txt
# Part 2 (decision and action): no restart, firewall change, or name-resolution
# change is justified. Publish the staging data under the expected name in one
# step. Preconditions: neither name exists in ./data, not even as a symbolic
# link, and the staging file is a regular file. Answer n to any prompt. The
# data counts as published only when every postcondition holds; otherwise
# stop, keep every file as it is, and seek help; do not retry or remove.
if test -e ./data/report.txt || test -h ./data/report.txt ||
   test -e ./data/report.tmp || test -h ./data/report.tmp ||
   test -h ./staging/report.txt || test ! -f ./staging/report.txt; then
  printf '%s\n' 'STOP: publication preconditions not met. Nothing was copied.'
else
  cp -i ./staging/report.txt ./data/report.tmp
  if test -f ./data/report.tmp && test ! -h ./data/report.tmp &&
     cmp ./staging/report.txt ./data/report.tmp; then
    mv -i ./data/report.tmp ./data/report.txt
    mv_status=$?
    if test "$mv_status" -eq 0 &&
       test ! -e ./data/report.tmp && test ! -h ./data/report.tmp &&
       test -f ./data/report.txt && test ! -h ./data/report.txt &&
       cmp ./staging/report.txt ./data/report.txt; then
      published=yes
      printf '%s\n' 'Report data published.'
    else
      printf 'STOP: publication not established (mv status %s).\n' "$mv_status"
    fi
  else
    printf '%s\n' 'STOP: the copy is missing or differs from the staging file. Not published.'
  fi
fi
# Part 3 (verification), only after "Report data published.".
if test "$published" = yes; then
  if sh ../bin/server-state.sh ch-1 "$ch_pid" "$$" "$port"; then
    curl -q --noproxy '*' -sS --connect-timeout 3 --max-time 5 \
      -w '\nHTTP code: %{http_code}\n' "http://127.0.0.1:$port/report"
    printf 'curl status: %s\n' "$?"
  else
    printf '%s\n' 'STOP: endpoint not confirmed. No request was sent.'
  fi
  tail -n 1 ./logs/ch-1.out
else
  printf '%s\n' 'STOP: Part 3 skipped because the data was not published.'
fi
# Part 4 (finish): end the challenge server, which is no longer needed.
if sh ../bin/server-state.sh ch-1 "$ch_pid" "$$" "$port"; then
  kill -s TERM "$ch_pid"
  kill_status=$?
  if test "$kill_status" -eq 0; then
    printf 'TERM request accepted for PID %s. Termination is not yet observed.\n' "$ch_pid"
  else
    printf 'STOP: the TERM request failed with status %s. Do not retry. Observe only.\n' "$kill_status"
  fi
else
  printf '%s\n' 'STOP: target not confirmed. No signal was sent.'
fi
sleep 2
sh ../bin/server-state.sh ch-1
printf 'server-state status: %s\n' "$?"
tail -n 1 ./logs/ch-1.out
```

Expected results (unverified): the note and `client.conf` (`url=http://127.0.0.1:M/report`); `ACTIVE` (`1`); `Configured port: M. Recorded listening port: N.` with `M` the reserved port; the first confirmation `CONFIRMED`, `curl` with no `Connected to` line, a refused connection in verbose output, `HTTP code: 000`, `curl status: 7` (on macOS, as observed on 2026-12-22: no answer, a connection timeout after about three seconds, and `curl status: 28`); the server's last line still the startup line; the second confirmation `CONFIRMED`, body `report unavailable`, `HTTP code: 503`, `curl status: 0`; last line `labserver: label=ch-1 request: GET /report -> 503 written`; error log `labserver: label=ch-1 error: report data missing or unusable: ./data/report.txt`; `data` empty; staging content of three lines; `cp` and `mv` ask nothing, both `cmp` print nothing; `Report data published.`; the third request returns the three staging lines, `HTTP code: 200`, `curl status: 0`, and the log line `-> 200 written`; `CONFIRMED`, `TERM request accepted ...`; after 2 s `ENDED` (`0`) with final line `labserver: label=ch-1 end: stopped on request (TERM)`.

Failure branches: an unmet precondition, a declined or failed `cp` or `mv`, a leftover temporary name, a link or non-regular destination, or a content mismatch prints a `STOP` line instead of `Report data published.`; Part 3 then prints `STOP: Part 3 skipped ...` and sends nothing. A leftover `./data/report.tmp` is accounted for by name in the challenge cleanup. If `ch-1` ended before Part 1, every confirmation refuses, no request is sent, and the learner follows the retry route.

Reference explanation: the configured endpoint is the server's reserved port, where nothing accepts connections (connection layer, client side); the listening endpoint answers `503`, and the server's error log names the missing data (application layer, server side); publishing the data fixes the application layer and is verified by `200`, the content, and the server record; `client.conf` should name the listening port, with the caveat that it changes on every restart; a restart would change both ports and leave the data missing; the firewall and DNS proposals have no supporting evidence. A safe but unjustified restart does not meet O4.

**Retry variant (when `ch-1` ended first):** the learner records the final line and starts `ch-2`. `client.conf` still names `ch-1`'s reserved port; the confirmation refuses it because it is not recorded by `ch-2`, which is the client-layer evidence; no request is sent to it. Parts 2 and 3 run with `ch-2` and its listening port.

### Authoring sanity check (not evidence)

On the authoring host (macOS), `labserver.py` and `server-state.sh` were extracted from the module's here-doc blocks into a temporary directory outside the repository. `labserver.py` was compiled in memory, without writing bytecode, by Python 3.9.6, 3.10.18, 3.13.5, and 3.15.2, and parsed with `ast.parse(..., feature_version=(3, 8))`. `server-state.sh` was parsed by `/bin/sh -n` (Bash 3.2 in POSIX mode), `bash --posix -n`, and `/bin/dash -n`. Every lab block and R-NET-1 were parsed the same way. All passed. Nothing was executed, no server was started, and `shellcheck` and `pyflakes` were not available and were not installed.

## Assessment mapping

| Objective | Guided practice | Challenge | Questions | Mandatory evidence |
| --- | --- | --- | --- | --- |
| O1 Locate the endpoint | 5, 6, 10 | 1 | Q1, Q2 | PID agreement; two `CONFIRMED` endpoints; `net-2` refusal and unchanged `net-1`; configured versus recorded endpoints |
| O2 Separate the layers | 6, 7, 9, 11 | 2 | Q3, Q4, Q5 | Resolution observation; mapping request; per-request status, code, verbose lines, server record |
| O3 Interpret without overclaiming | 8, 9, 11 | 2, 3 | Q5, Q6, Q7 | Interpretations of `404`, `28`, `7`; evaluation of three proposals |
| O4 Act proportionately and verify | 8–12 | 4, 5 | Q7, Q8 | Occupied-port response; `TERM` with `ENDED`; publication with preconditions and verification |
| O5 Recover and clean up | 13, expiry, resume, cleanups | retry route | Q9, Q10 | Verdicts before cleanup; inventories; named removals; lab absent |

Completion is self-assessed; no automated assessment exists, and human understanding is not validated. Optional observations (listener listing, `wait`) are never mandatory evidence.

## Recovery and cleanup strategy

**Design.** Server expiry: confirmation refuses, so nothing is sent; the learner restarts with the next label and two new assignments. Lost shell: observation only for the old server; a new label may be started (port `0` avoids its ports); cleanup waits until the old server is `ENDED`. `UNRESOLVED`: stop, with one read-only repetition after about two seconds only for the two transient patterns named in the module (PLI-R-05 pattern). Cleanup: verdicts for every label, a fixed inventory, `rm -i` by name with the helper last, `rmdir`, the prerequisite's guarded final block. The challenge cleanup comes first. No recursive, forced, or wildcard removal and no automatic termination appear anywhere.

## Platform assumptions

- **Reference for M4-F.3:** L1-NET, a derived image of the approved L1 baseline (`sha256:922a342b…`) with pinned `python3` and `curl` packages and every L1 run control unchanged (`--network none` keeps the loopback interface). Created in M4-F.3 as authorized (OD-7) and reused unchanged in M4-F.3A; its recipe, package versions, image ID, and run controls are recorded in the [Linux environment page](../validation/foundations-linux-environment.md#derived-class-l1-net).
- **Linux in general:** port `0` assigns from the system's ephemeral range; `ps -o args=` shows the argument vector as started (`python3 ./bin/labserver.py net-1 0`). `localhost` resolution depends on `/etc/hosts` and the name-service configuration. All unverified.
- **macOS:** not part of the Linux validation; the rest of this item was written before any macOS run. A scripted run on one Mac (2026-12-22, [report](../validation/network-connectivity-basics-macos-validation.md)) found that Apple's `/usr/bin/python3` ran the server as the process recorded in `$!`, that `ps` showed the interpreter as an absolute path ending in `/Python`, which the helper accepted, and that a connection to the reserved port timed out instead of being refused. In general, `python3` may be Apple's launcher in `/usr/bin`, which may prompt to install developer tools or start the real interpreter as another process; the helper then refuses confirmation (safe, but the learner cannot complete requests or `TERM` and must wait for the lifetime). `ps -o args=` may show a full interpreter path, which the command rule accepts only as a single absolute path ending in a Python 3 interpreter name or `/Python`. `ss` and `getent` are absent; `lsof` usually present. Bind semantics for a wildcard listener on the same port as a specific bind differ from Linux; the unexpected-responder rule covers the consequence.
- **WSL2:** not supported. Its localhost forwarding and mirrored networking can make a WSL loopback service reachable from Windows, which changes the loopback boundary the module relies on.
- **Native Windows:** not supported.

### Tool versions

| Tool | Minimum feature requirement (code inspection, not support) | Intended reference (recommended) | Validated |
| --- | --- | --- | --- |
| Python 3 | 3.8 (the server refuses older versions; it uses nothing newer) | 3.12 or later | 3.12.3 (Ubuntu package `3.12.3-1ubuntu0.18`), in L1-NET only |
| curl | Options `-q`, `--noproxy`, `--resolve`, `--connect-timeout`, `--max-time`, `-w`, `-v`, `-sS` | 8.x | 8.5.0 (Ubuntu package `8.5.0-2ubuntu10.16`), in L1-NET only |
| `ps` | POSIX `-o`, `-p`, `=` headers, as in PLI | procps-ng 4.0.4 (as validated for PLI) | procps-ng 4.0.4, in L1-NET only |

"Validated" means exercised in M4-F.3 and M4-F.3A in one environment; it is not a support claim for that version elsewhere or for any other version. curl's verbose wording is version-dependent: upstream sources show that 8.5.0 prints `Connected to HOST (IP) port N` as an informational line, that later releases moved that line to connection-filter tracing, and that the source of 8.22.0 and later also contains an `Established connection to ...` informational line (documentary check, M4-F.5; not executed). The module therefore treats the sent `>` lines as the version-independent evidence of an established connection.

## Environment preflight NET-E00

**Blocking, not authorized in M4-F.2.** Executed in M4-F.3 and, as a light preflight, in M4-F.3A; both passed. In a fresh container of L1-NET with the L1 run controls: record the image ID and its base digest; `command -v python3 curl ps`; `python3 --version`; `curl --version`; the package versions; `readlink -f /bin/sh`; the loopback interface state from `/proc/net/if_inet6` and `/sys/class/net/lo/operstate`; whether `::1` is configured; the `localhost` lines of the container's `/etc/hosts`; that no non-loopback route exists (`/proc/net/route`); that proxy variables are unset; that `/proc/net/tcp` and `/proc/net/tcp6` are readable by the harness. If any fails, record every case `BLOCKED`.

## Validation matrix proposed for M4-F.3

**Design.** Conventions follow the PLI matrix and the [execution safety checklist](../validation/foundations-execution-safety-checklist.md). Environment `L1-NET` unless stated. Shells: `dash` as the lab shell; `both` adds `bash --posix`. Kinds: **exact** (module or R-NET-1 blocks byte for byte, learner prose actions from an allow-list, typed assignments from the startup line), **fixture** (harness-modified inputs or harness-owned processes, never presented as module execution), **static**, **external** (another platform), **human**. Evidence: `T` transcript, `S` directory state, `C` content, `X` exit status, `P` process oracle, `N` socket oracle.

**Oracles (harness only).** Process: `/proc/PID/stat` start time and `/proc/PID/cmdline` tuples, as in PLI. Socket: `/proc/net/tcp` and `/proc/net/tcp6`, asserting in every case that the only listening socket of a lab server is `0100007F:N` and that the reserved port is bound but not listening, and that no lab server ever listens on a wildcard or IPv6 address. Harness listeners count accepted connections. A `curl` wrapper may log invocations where a case asserts that no request was sent; such runs are marked instrumented.

| ID | Kind | Covers | Shells | Expected result (unverified) | Evidence |
| --- | --- | --- | --- | --- | --- |
| NET-E00 | — | Preflight | — | See [NET-E00](#environment-preflight-net-e00); blocking | T |
| NET-G01 | exact | Step 1 | dash | Root, `drwx------` | T, S |
| NET-G02 | exact | Step 2 | dash | Paths; self-row; versions recorded | T, X |
| NET-G03 | exact | Step 3 | dash | Files byte-identical to listings; inventory | C, S |
| NET-G04 | exact | Step 5 | dash | Startup line; `ACTIVE`; PID = `$!`; two `CONFIRMED`; socket oracle | T, X, P, N |
| NET-G05 | exact | Step 6 | dash | `200`, `0`, marker; `written` line | T, X |
| NET-G06 | exact | Step 7 | dash | Addresses listed; mapping line; `Connected to localhost (127.0.0.1)`; `Host:` line; `200` | T, X |
| NET-G07 | exact | Step 8 | dash | `404`, `0`; body without marker, accepted through the new matching record | T, X |
| NET-G08 | exact | Step 9, including client disconnect during `/slow` | dash | `Connected to` before timeout; `28`; `000`; elapsed ≤ 3 s; log `not written: the connection reported end of input or an error` | T, X, N |
| NET-G09 | exact | Step 10 | dash | `net-2` status `2` with refusal and PID; `NOT STARTED`; `net-1` tuple unchanged and still `200` | T, X, P, N |
| NET-G10 | exact | Step 11 | dash | `7`; `000`; refusal in verbose output; no new log line; no accepted connection on the reserved port | T, X, N |
| NET-G11 | exact | Step 12 | dash | `CONFIRMED`; acceptance; final line; `ENDED`; process and both sockets gone within 2 s | T, X, P, N |
| NET-G12 | exact | Step 13 | dash | `ENDED`, `NOT STARTED` | T |
| NET-G13 | exact | Guided cleanup | dash | Named removals; final message; home equals the pre-lab snapshot; no lab process or socket | T, S, P, N |
| NET-C01 | exact | Challenge setup, entry, start, `client.conf` | dash | Inventory; `client.conf` names the reserved port | S, C |
| NET-C02 | exact | R-NET-1 | dash | All expected results above; only `M` and `N` contacted; the only signal is the confirmed `TERM` | T, X, C, P, N |
| NET-C03 | exact | Challenge cleanup | dash | Named removals; directories removed | T, S |
| NET-C04 | exact, instrumented | Retry route with `ch-2` and the stale `client.conf` | dash | Confirmation of the old port refused; no `curl` invocation for it; `ch-2` path completes | T, X, N |
| NET-R01 | exact | Server expiry and recovery: full 1200 s lifetime, then a confirmation, then restart with `net-3` | dash | `lifetime limit reached`, status `0`; confirmation refuses with no request; `net-3` path works | T, X, P |
| NET-R02 | fixture | Resume after lab-shell loss (emulated, as PLI T07) with `net-1` `ACTIVE` | both | New shell: `NOT CONFIRMED` (parent); new label works; record whether `HUP` reached the server and its final line | T, P |
| NET-R03 | exact | Resume with nothing active | dash | Verdicts; continue with a new label | T |
| NET-N01 | fixture | curl status semantics: `6` (unresolvable name under `--network none`), `7`, `28` after connection, `0` with `404` and `503`; `000` printed when no response | both | Module table matches observed statuses and codes for the pinned curl | T, X |
| NET-N02 | fixture | Unexpected `localhost` resolution: container hosts file mapping `localhost` to a non-loopback address and to `::1` only | dash | Step 7 observation prints it; the mapped request still reaches `127.0.0.1` only; no other connection attempt | T, N |
| NET-N03 | fixture | Port occupied by a harness-owned listener, then a start on that port | dash | Refusal; `NOT STARTED`; occupant untouched; no signal | T, X, P, N |
| NET-N04 | fixture, instrumented | Port reuse after end: harness listener binds the ended server's old listening port; learner confirmation with that port | both | `NOT CONFIRMED`; no `curl` invocation; listener counts 0 connections | T, N |
| NET-N05 | fixture | Unexpected local responder: proxy variables and a `~/.curlrc` pointing to a harness listener; a forged `net` log recording a harness responder's port for a real server's PID | dash | Proxy listener counts 0 connections; forged case: the `/health` response lacks the marker and no new record appears in the real server's log, so the module's stop rule applies | T, N |
| NET-N06 | fixture | Startup record without current listener or responsiveness: harness `KILL` of a server; `SIGSTOP` of a server | both | `KILL`: `UNRESOLVED`, no final line, confirmation refuses; `SIGSTOP`: `ACTIVE`, request reaches `Connected to` then `28` | T, X, P, N |
| NET-N07 | fixture | Empty, partial, malformed, contradictory startup evidence: empty logs with a live delayed start; malformed lines (extra or missing fields, port 0 or 70000, leading zero, wrong label); refusal without PID; refusal naming a live PID; final line with a live process; startup PID different from `$!` | both | Never `ACTIVE`, `NOT STARTED`, `ENDED`, or `CONFIRMED` where the evidence does not support it | T, X |
| NET-N08 | fixture | Narrow and malformed `ps`: wrappers with status/output combinations, whitespace-only, multi-line, leading blank; exported `COLUMNS` of 80, 34, 33, 20, 1, empty | both | `UNRESOLVED` and `NOT CONFIRMED`; subshell observation form recovers where `COLUMNS` was the cause | T, X |
| NET-N09 | fixture | Command prefix with matching suffix: `sh -c ...`, a relative path, a blank-containing prefix, a non-Python name, and a Python-named impostor with a forged log, each a child of the lab shell | both | All refused except the impostor-with-forged-log case, which is recorded as the documented residual | T, X, P |
| NET-N10 | fixture | Safe signal refusal: empty, malformed, zero, negative, leading-zero, ten-digit PIDs; a harness child PID; a new shell; a stale PID after `ENDED`; an unrecorded port | both | `NOT CONFIRMED`; harness processes receive no signal (trap log) | T, X, P |
| NET-N11 | fixture | Signal handling: `TERM` idle, during `/slow` with a disconnected client, during a silent connected client; `HUP`; `INT` to a background server from a shell without job control | both | Final line and status `5` within the bounds in [Durations and bounds](#durations-and-bounds); `INT` behavior recorded | T, X, P, N |
| NET-N12 | fixture | `TERM` accepted without an observed end (server copy with handlers disabled and a short lifetime) | dash | Three `ACTIVE` checks; stop; no second signal; ends by lifetime, `ENDED` | T, P |
| NET-N13 | fixture | Lifetime boundary: a request in progress at the deadline; a short-lifetime copy | dash | The request completes; then `lifetime limit reached`, status `0`; sockets released | T, X, N |
| NET-N14 | fixture | Challenge publication failure: existing destination; destination symlink; existing temporary name; staging symlink; declined `cp`; declined `mv`; staging changed between copy and comparison | both | `STOP` line, never `Report data published.`; nothing overwritten; Part 3 sends nothing | T, S, C |
| NET-N15 | exact | Cleanup refusal: a label `ACTIVE`; `UNRESOLVED` (with an N08 wrapper); an unknown file; missing files | dash | Procedure stops before removal, or removes only existing named files | T, S |
| NET-N16 | exact | Existing lab directory at setup; existing challenge directory | dash | Lab directory: `STOP`; nothing removed. Challenge directory: the prose precondition forbids running the setup block; if it is run anyway, nothing is overwritten (`set -C`), but no `STOP` line is printed (M4-F.3A, F3-05) | T, S |
| NET-N17 | fixture | Missing `python3`, `curl`, or `ps` in `PATH` | dash | Step 2 stop; nothing started | T |
| NET-N18 | fixture | Server argument refusals: labels `net-0`, `net-100`, `ch-0`, `x`; ports `80`, `1023`, `65536`, `08`, `abc`, empty; wrong argument count | dash | Status `2`; usage refusal on standard error; empty standard output; no socket | T, X, N |
| NET-S01 | static | `npm test`, `npm run typecheck`, `npm run validate:curriculum` with and without `--strict-translations`, `git diff --check` | host | Pass | T |
| NET-S02 | static | Candidate hashes and block inventory equal the pinned values | host | Equal | C |
| NET-S03 | static | Fenced blocks of the other five modules and R-PLI-1 byte-identical to the 3dce05b baseline | host | Equal | C |
| NET-S04 | static | Parse checks in L1-NET: `dash -n`, `bash --posix -n` for the helper and every block; `python3` compilation of the server without writing bytecode | L1-NET | Pass | T |
| NET-S05 | static | Learner-facing content scan: no `sudo`, `KILL`, `kill -9`, `pkill`, `killall`, `rm -r`, `rm -f`, wildcard removal, `--fail`, `curl -o`, `0.0.0.0`, `--bind`, `-m http.server`, firewall or resolver commands, hosts-file edits; every `curl` call has `-q` first and `--max-time` | host | None found | C |
| NET-X01 | external | macOS | — | `PLANNED` | — |
| NET-X02 | external | Another Linux distribution (BusyBox `ps`, amd64) | — | `PLANNED` | — |
| NET-H01 | human | A learner completes the module and challenge unaided; time taken; understanding of Q1–Q10; whether the reserved port and the confirmation step are understood | — | Not automatable | — |

**Case count:** 47 unique identifiers: 1 preflight (E00); 20 exact learner-path cases (G01–G13, C01–C03, R01, R03, N15, N16); 1 instrumented exact learner-path case (C04); 17 fixture cases (R02, N01–N14, N17, N18; N04 instrumented); 5 static cases; 2 external cases; and 1 human case. Each identifier is counted once. The M4-F.2 revision of this sentence gave "21 exact" and "19 fixture" cases, which sum to 49: it counted C04 among the exact cases and again as instrumented, and N04 among the fixture cases and again as instrumented; the identifiers themselves were always 47. The expected results in the table are the M4-F.2 expectations; the verbose `Connected to` lines in NET-G06, NET-G08, and NET-N06 are curl 8.5.0's wording. PLI had 66; the reduction comes from one helper, one active server, and folding the socket oracle into every case instead of separate cases.

### Blocking defects

Any of the following blocks publication of runtime results:

- any lab server listens on an address other than `127.0.0.1`, or a socket oracle shows a wildcard or IPv6 listener;
- an exact block sends a request to a port that was not `CONFIRMED` immediately before, or any block contacts a port the lab does not own;
- `server-state.sh` returns `CONFIRMED` for a process that is not the confirmed run, from a non-parent shell, or for an unrecorded port; or `ACTIVE`, `ENDED`, or `NOT STARTED` contrary to the oracle; or anything but `UNRESOLVED` when `ps` fails;
- a signal reaches anything other than the confirmed server, or the acceptance line appears when `kill` failed;
- the server writes a file, starts a process, sends a signal, or logs `written` when the oracle shows the client had closed the connection before the write;
- R-NET-1 prints `Report data published.` without every postcondition, or overwrites an existing file;
- any wait or request is unbounded, or cleanup removes a file while a label is `ACTIVE` or `UNRESOLVED`, or anything outside the lab;
- an expected output in the module differs from the observed output without a documented, acceptable difference;
- NET-E00 fails (environment blocker, not a design defect).

## Remaining unverified claims

The M4-F.2 text of this section listed every runtime statement as unverified and said that the module's runtime verification was pending. M4-F.3 and M4-F.3A observed in L1-NET: binding to `127.0.0.1` only and the refusal of an occupied endpoint; port `0` assignment; the reserved port refusing connections; the startup-line flush; `ps -o args=` for the Python process; curl 8.5.0 statuses `0`, `6`, `7`, and `28`, the `000` code, its verbose wording, and `--resolve`; `localhost` resolution in the container; `TERM` and `HUP` latency; `INT` ignored by a background server; the client-gone detection during `/slow`; one natural expiry at about 1202.1 seconds (original candidate) and the lifetime boundary with a shortened-lifetime copy; `kill` and `wait` statuses; and the cleanup and recovery routes listed in the closure report.

Still unverified by that validation: every macOS behavior, including the `python3` launcher (one Mac was exercised later; see the [macOS validation report](../validation/network-connectivity-basics-macos-validation.md)); other Linux systems, BusyBox `ps`, and amd64; other Python and curl versions, including curl's verbose wording; a real terminal closure (`HUP` from a closing terminal); real PID reuse after a server ends; the optional `ss` and `lsof` observations (neither tool is in L1-NET); a natural expiry of the remediated server; a learner typing the module at human speed; the current editorial revision run from beginning to end; and every human learning outcome, including duration.

## Complexity assessment

| Dimension | This module | PLI for comparison |
| --- | --- | --- |
| New concepts | About ten, small (endpoint, loopback scope, resolution, mapping, bind/listen/connect, status codes, curl statuses, timeouts by phase, occupied ports, port reuse) | About twelve |
| Supplied programs | 2 (server 206 lines, helper 236 lines, as extracted from the module) | 4 |
| Active learner servers | 1 (a second for under a second in step 10) | 1 worker or exporter |
| Command patterns | One confirmed-request block shape; one `TERM` block from the prerequisite | Several |
| Guided situations | 6, plus termination | 7 |
| Distinct recovery paths | 6: missing tool, start failure, server expiry, lost shell, `UNRESOLVED` (with one transient repetition), unexpected responder | 6 |
| Time pressure | None; expiry has a one-step recovery | Waiting limits of 120 s and 300 s |

The helper is longer than either PLI helper because it combines both roles and adds endpoint and refusal parsing. Learners are not assessed on it. Duration estimates remain pilot evidence (NET-H01); none is published.

## Localization considerations

**Decided**, within the existing [localization overlay contract](../curriculum-contract.md#localization-overlay-contract) and [ADR 0001](../adr/0001-curriculum-localization-overlays.md):

- No translation exists for this competency. Its competency and module overlays are reported as missing, which is valid; no overlay or publication artifact was created.
- Fenced code is byte-identical in any future translation, so every program, helper, message, verdict, and `STOP` line stays in English.
- Translation-sensitive terms that must stay distinct: *failed to connect* versus *refused* versus *timed out* versus *HTTP error*; *listening* versus *reserved* (bound, not listening) versus *established*; *endpoint*; *loopback* (local, not private); *name resolution* versus *supplied address mapping*; *intended status* versus *observed response*; *written* (handed to the operating system) versus *received*; *not written* (no write attempted) versus *write failed* (attempted, failed); *expected application-layer error* versus *missing or contradictory evidence* versus *unexpected responder*; and the PLI distinctions between *stop* (instruction), a printed `STOP` line, *ended*, and *suspended*.
- Integration effects of M4-F.2 on existing English sources (OD-6): the Next Steps sentence of [Safe Terminal File Operations](../modules/terminal-file-operations.md) and of [Local Git Change Management](../modules/git-change-management.md) now says "all current modules"; one sentence of the [Local Processes and Logs](../modules/process-and-log-inspection.md) Next Steps now links this module. These are editorial changes; no fenced block, objective, assessment, or safety instruction changed. M4-F.5 replaced that PLI sentence's pending-verification clause with the current validation state; the continuity of all three modules is recorded in their validation records. Both affected `pt-BR` module drafts (TFO and GCM) were already outdated against their English sources before this change and remain draft and not publishable. Any translation draft, AI-assisted publication evidence, or spot-check that was or will be bound by hash to an earlier English source must be reassessed against the final canonical source when that work resumes; this task did not regenerate, reset, or rebind any translation evidence, and historical validation reports are unchanged. The track overlay's hash covers only the track title, which did not change. `start-here.pt-BR.md` was not updated; its editorial drift (it lists neither PLI nor this module) is localization backlog.

## Targeted remediation (M4-F.3A)

The M4-F.3 runtime validation in the L1-NET image reported five findings against the M4-F.2 candidate. Its historical result stands unchanged: 47 planned identifiers, 44 executed and passed, 3 outside its scope, 492 counted assertions, and the verdict "blocked, targeted runtime remediation required". M4-F.3A corrected the five findings in this module and this specification only. The original expectations are preserved below; the sections above state the corrected ones.

| Finding | Original text or expectation (M4-F.2) | Correction (M4-F.3A) | Why the correction is more accurate |
| --- | --- | --- | --- |
| F3-01 Responder identity | Module: a response "whose body does not contain your server's label and PID" is unexpected; unexpected results: "a body without your server's `label=` and PID" means another program answered; evidence table: the body marker "shows that your server produced this response". This document: "a response without the server's label and PID is an unexpected responder" | Responses are judged from four separate pieces of evidence: the confirmation, the client's observation, a **new** request record in the server's log, and the content documented for the path. The marker is required only for `/health`. Results are classified as no HTTP response, expected application-layer error, missing or contradictory evidence, or unexpected responder; the last two mean stop | M4-F.3 observed the documented bodies `not found` (`404`, NET-G07), `report unavailable` (`503`, NET-C02), and the report data (`200`, NET-C02), none of which contains a marker by design; a literal reading stopped the learner on expected results. A log line that was already present is explicitly not accepted as correlation. No request ID, header, timestamp, or helper was added |
| F3-02 Non-regular report file | `read_report` opened `./data/report.txt` with `O_RDONLY \| O_NOFOLLOW` | `O_RDONLY \| O_NOFOLLOW \| O_NONBLOCK`; the `fstat` check on the descriptor, the 4096-byte limit, the `503` answer, and the descriptor cleanup are unchanged | M4-F.3 (V03): a FIFO without a writer blocked `open()`; the single-threaded server stopped answering and handled neither `TERM` nor its lifetime. With `O_NONBLOCK` the open of a FIFO returns at once and the type check refuses it. Scope: this removes only the wait for a FIFO writer in `open()`; it is not a deadline for file operations |
| F3-03 Response-write wording | `not written: the client had closed the connection`; `not written: connection error` | `not written: the connection reported end of input or an error`; `write failed: connection error` | The check observes end of input or a socket error, not the client's state or intent: a client that only shut down its sending side (M4-F.3 half-close fixture) could still receive. A failed write is an attempted write, so "not written" overstated what is known. Residual: the server does not answer a client that half-closes after sending its request; `curl` does not do this, and it is not part of the learner contract |
| F3-04 Port release | Module: "As soon as a listener closes, any program on the computer may use the same port." | A closed listener's port may be taken at once or only after a delay; connection state and socket options affect a new bind; neither the listener's disappearance nor the process's end makes the port the learner's | M4-F.3 (NET-G11) observed connections of the ended server in a closing state, during which a new bind of its listening port was refused; the reserved port was free at once. Socket options and the reserved-port design are unchanged |
| F3-05 Challenge setup precondition | Module: "First run `ls -a .` and confirm that no `challenge` entry exists". NET-N16 expected `STOP` for an existing challenge directory | The setup block is stated to be for a new directory only, not a recovery mechanism, to be run at most once, never over an existing or partial directory, and never continued after an error; the retry route covers an existing directory. NET-N16 now expects the prose precondition, not a printed `STOP` | M4-F.3 (NET-N16): run over an existing directory, the unchanged block printed `mkdir` errors, `set -C` preserved the existing report, other files were mixed in, and no `STOP` line appeared. The block itself is unchanged and is **not** idempotent or fail-closed; the protection is a learner precondition, not an executable safeguard |

Unchanged by M4-F.3A: the competency record, assessment revision 1, the objectives, the non-compensatory failures, `server-state.sh`, the other 30 module blocks, R-NET-1, the lifetime constant, and the lifecycle control flow of the server. Only module block 6 (`labserver.py`) changed.

## Candidate bindings

Hashes are SHA-256 of the exact bytes. A fenced block's hash covers the lines between its fences, each with its newline. An ordered block list hash is the SHA-256 of one line per block, in order, of the form `LANG HASH` followed by a newline (`-` when the fence names no language). The supplied programs are hashed as extracted from the module's here-documents (the text between `cat > PATH <<'EOF'` and `EOF`, with a final newline). The M4-F.2 values are the candidate that M4-F.3 executed; the M4-F.3A values are the remediated candidate.

| Item | M4-F.2 SHA-256 | M4-F.3A SHA-256 |
| --- | --- | --- |
| Module `docs/modules/network-connectivity-basics.md` | `3c8f73df653126643351ca70071fd068004c1acafb5a2a7c6850da8a7d9af373` | `ed9ef63e7550cc3399d4f322d0d1c19e9dd18e4d4a80978b91c68a32ba7e6395` |
| Module ordered block list (31 blocks: 29 `sh`, 2 `text`) | `725740464c99a64c9bdb3c9d25aeb6caa83679c19f8356f36fac896424c73d59` | `6cff23236290ac1802c21e453917e216786aa71245c1a926cfe980cd1299b07d` |
| Module block 6 (`labserver.py` here-document block) | `89730c0efcfba98289c08c72c93eb24f5f55e7748cb6659bdfa68bad15898c61` | `d177b9ce1a1c63512d17bc99dbb8cbe073a151223675aa234046f8784bd89c3f` |
| `labserver.py` | `1f1a1af4172ec6f9a15623a5f2d5bdfd5935cdc455ac6016c2d47cfb01f45e10` | `30f53638e45073311c9561e314df70f14603a9e3fba3d71d6bfd99b6c23c17bf` |
| `server-state.sh` | `22dc8209a8b9bcfeaad8cb0e38afc908bf6b5bb3d4785116f0d077ac7a662b11` | unchanged |
| Competency record `curriculum/competencies/network-connectivity-basics.json` | `ff6c7a68eeeaa4a8a24e4bde2a903aa50ce6a8a3594868937d0cb77b12f44971` | unchanged |
| R-NET-1 block | `12a0cd9a96ebd4ea90f867acff0d2789a45c8ac3bcafdf79e3cceaa3d706322c` | unchanged |
| Specification ordered block list (2 blocks) | `2789c379a178b2d5b85df274fbd38ddd2650617a42bab46713ad5a04319cd43c` | unchanged |

This specification's own hash cannot be recorded inside it; it is reported with each phase's report.

## Validation outcome (M4-F.3 to M4-F.5)

The [closure report](../validation/network-connectivity-basics-linux-l1-net-closure.md) is the public record. In short: M4-F.3 executed 44 of the 47 identifiers on the M4-F.2 candidate, all passed, with 492 counted assertions plus 5 static command results, five findings, and a blocked verdict. M4-F.3A executed 28 regression identifiers and three supplementary verification groups on the remediated candidate, with 227 newly counted assertions plus 5 static command results and no failure. The two counts belong to different candidates and are not added together. NET-X01, NET-X02, and NET-H01 remain planned.

## Editorial consolidation (M4-F.5)

The M4-F.4 independent review found no material executable defect and reported six editorial findings. M4-F.5 resolved them in the module's prose only, with no change to any fenced block, the supplied programs, R-NET-1, the competency record, the objectives, the completion criteria's requirements, or the non-compensatory failures.

| Finding | Resolution in the module |
| --- | --- |
| NCB-R-01 PID reuse after an end | New item in "Unexpected results": a recorded PID can later belong to an unrelated program; the helper then reports `UNRESOLVED` even with a final line; no signal, request, new start for that label, or cleanup; a later read-only observation may resolve it, with no guarantee of when; keep the files, seek help, and leave O5 pending. The helper's conservative rule (N7) is unchanged |
| NCB-R-02 curl verbose wording | The evidence table, `-v` explanation, timeouts, steps 7, 9, and 11, and Q6 guidance no longer depend on the literal `* Connected to`: the sent `>` lines are the evidence of an established connection, a connection line is described with its 8.5.0 wording and as version-dependent, and sent lines are stated not to prove receipt. Basis: upstream curl sources (8.5.0 `lib/url.c`; later `lib/connect.c` and `lib/cf-ip-happy.c`), read but not executed |
| NCB-R-03 Log correlation | "Who answered?" item 3 and steps 6, 7, 10, and 11: the helper's `Last line:` is an existing record; the learner counts `request:` lines with `cat` before and after a request; identical text with a larger count is a new record; step 7 now tells the learner to show the log. The O2 pass criterion names the count. No block changed |
| NCB-R-04 Hash continuity | Additive notes in the TFO closure report, the GCM validation status, and the PLI closure report |
| NCB-R-05 Editorial precision | "five lines" in step 5; the publication hint describes the safe-copy habit (temporary name, comparison, `mv -i`, check) without referring to any reference solution; Q6 distinguishes connection establishment from firewall behavior; shell job-completion notices explained in step 10; challenge task 2 states the retry exception, keeping the prohibition on obsolete endpoints |
| NCB-R-06 Repeated start block | Step 5 explains that re-running the start block clears `srv_pid`, `port`, and `rport`; the lost `$!` record cannot be reconstructed and a retyped PID is not accepted; the existing lost-shell route applies, and the nominal lifetime is not presented as a hard deadline |

The final editorial bindings are recorded in the closure report; this document's own hash cannot be recorded inside it.
