# Foundations Linux L1 Environment

**Status: environment prepared; no laboratory case executed. All 85 cases of the [validation matrix](foundations-validation-matrix.md) remain `PLANNED`.** This page records the Linux environment class L1 of the [validation plan](foundations-lab-validation-plan.md). It is infrastructure documentation, not laboratory evidence. Raw evidence is stored outside this repository (decision OD-6) and is separate from the formal C07 process.

## Why this image exists

The Phase 2.1 infrastructure smoke test found that `ubuntu:24.04` does not include Git, so the 37 Git cases could not run. Every other tool the modules use is already in the base image. The derived image adds Git and nothing else of its own.

## Base image

| Item | Value |
| --- | --- |
| Reference | `ubuntu@sha256:fe81560990fae86dc4743202b2cb4d3df98d0bcf949173cecef15ce1127ef852` (OCI index digest) |
| Platform used | linux/arm64 (manifest `sha256:19cad59657037cffa0ac9a48107019b768900ff1071140965827513ac866bd5e`) |
| Source | Docker Official Image `library/ubuntu`, defined upstream by Canonical's `ubuntu-base` OCI repository |
| Release | Ubuntu 24.04.5 LTS, image created 2026-10-25 |
| Checked | The registry serves this exact digest, and the local image ID equals the arm64 manifest's config digest (2026-11-16) |
| Not checked | No cryptographic signature verification. The tag `24.04` has since moved to a newer digest; this older one is kept on purpose and receives no newer base fixes. The upstream build commit of this specific build was not located |

## Derived image

Build definition: [`environment/linux-l1.Dockerfile`](environment/linux-l1.Dockerfile). It installs `git` and `git-man` at package version `1:2.43.0-1ubuntu7.4` with `--no-install-recommends` (23 added packages in total, mostly libraries and `perl`; one upgraded dependency, `perl-base`; none removed) and runs as the existing non-root user `ubuntu` (uid 1000).

| Item | Value (build of 2026-11-16, 18:32 UTC) |
| --- | --- |
| Tag | `foundations-lab-l1:ubuntu24.04-git2.43` |
| Image ID | `sha256:922a342b0606fe9a4036e7062ee97e39c79597814a0f91addab3abd9e02e1d38` |
| Git | 2.43.0, which satisfies the curriculum minimum of 2.32.0 |
| Userland | GNU coreutils 9.4, GNU diffutils 3.10, GNU grep 3.11, GNU findutils 4.9.0, `/bin/sh` is dash |

Build rules: network only for retrieving packages from the signed Ubuntu archive during the build; an empty build context containing only the Dockerfile; no mounts, no secrets, no privileged build; nothing installed on the host.

Reproducibility limits: only Git is version-pinned, so its dependencies resolve at build time; the noble-updates and noble-security suites move, so a later rebuild fails when the pinned Git is superseded instead of substituting another version; builds are not bit-for-bit reproducible, and no exact-binary reproducibility is claimed. The image ID identifies one build; the Dockerfile identifies only the recipe.

## Run baseline for lab containers

Every lab container uses this baseline (the illustrative controls of the plan, now fixed for Phase 2). A fresh container is used for each run, then removed by name.

| Control | Setting |
| --- | --- |
| Network | `--network none` |
| User | `1000:1000`, never root (the root probe `LAS-P01` is deferred to a disposable VM, decision OD-4) |
| Capabilities | `--cap-drop ALL` |
| Privilege escalation | `--security-opt no-new-privileges` |
| Syscall filtering | Docker's default seccomp profile (not disabled) |
| Root filesystem | `--read-only` |
| Writable data | one tmpfs at `/home/ubuntu`: `rw,nosuid,nodev,noexec,size=64m,mode=0700,uid=1000,gid=1000` |
| Mounts | none from the host; no Docker socket; no devices |
| Limits | 256 MiB memory with no swap, 1 CPU, 64 processes |
| Environment | `LC_ALL=C`, `TZ=UTC`, `HOME=/home/ubuntu`; nothing passed through from the host |
| Image start | `--pull=never`, referencing the image ID recorded above |

The daemon itself places `/etc/hostname`, `/etc/hosts` and `/etc/resolv.conf` into every container; they come from the Docker VM, not from the host user's files, and are not listed as mounts. `noexec` stays on the writable tmpfs because no module step executes a file from the home; the first lab case in Phase 2.2 confirms it. Default `umask` is `0022`; the modules set `umask 077` themselves.

## Infrastructure smoke test (2026-11-16)

One container from this image, with the baseline above, passed these infrastructure checks, and was then removed: Git 2.43.0 present and at least 2.32.0; every core utility of the modules present; effective ID not zero; only loopback and kernel tunnel devices, no route; no Docker socket; no host mounts; capabilities all zero with no-new-privileges and a seccomp filter active; writable paths limited to `/home/ubuntu`. These are properties of the environment. **They are not results of any laboratory case.**

## Still outstanding for lab execution

- A real pseudo-terminal driven one block at a time (D17) has not been exercised.
- Environment classes L2 (BusyBox), L3 (Git older than 2.32.0), the Linux VM for `LAS-P01`, and every macOS environment are not prepared.
- The image is arm64 only, built on an Apple silicon host through Docker Desktop's Linux VM; an amd64 variant was not built.

## Derived class L1-NET

L1-NET is the environment class of the [Network Connectivity Diagnosis](../modules/network-connectivity-basics.md) validation (tasks M4-F.3 and M4-F.3A, 2026-12-14). It is derived from the L1 image above, which it leaves unchanged, and adds only Python 3 and curl, which that module needs. Results are in the [closure report](network-connectivity-basics-linux-l1-net-closure.md). This section is infrastructure documentation, not laboratory evidence.

Build recipe: [`environment/linux-l1-net.Dockerfile`](environment/linux-l1-net.Dockerfile), a byte-identical copy of the recipe that was built (SHA-256 `1956c8c4bb9a1eb8d451e3914057521b66f0726b2f7fb5c5873c842e9f85db39`). It starts `FROM` the local L1 tag, installs every package that `apt-get` adds, each pinned to the version resolved on 2026-12-14 from the official Ubuntu 24.04 (noble) ports archive, with `--no-install-recommends`, removes the package lists, and runs as the existing user `ubuntu` (uid 1000). Before the build, a separate resolution step that produced no image recorded the candidate versions with `apt-cache policy` and a simulated installation. No `iproute2`, `lsof`, or other diagnostic tool was added.

| Item | Value (build of 2026-12-14, 17:11 UTC) |
| --- | --- |
| Tag | `foundations-lab-l1-net:ubuntu24.04-py3.12-curl8.5` |
| Image ID | `sha256:82adbbd2cdb0e38814e8072b7d85074c70a4a117c384296550fda6cd8c13c112` |
| Base | The L1 image `sha256:922a342b0606fe9a4036e7062ee97e39c79597814a0f91addab3abd9e02e1d38`, unchanged; its three filesystem layers are the first three layers of L1-NET |
| Release and platform | Ubuntu 24.04.5 LTS, linux/arm64; kernel `7.0.14-linuxkit` (Docker Desktop's Linux VM on an Apple silicon host) |
| Python | 3.12.3 (`python3` `3.12.3-0ubuntu2.1`, `python3.12` `3.12.3-1ubuntu0.18`) |
| curl | 8.5.0 (`curl` and `libcurl4t64` `8.5.0-2ubuntu10.16`) |
| Other tools | `ps` from procps-ng 4.0.4; `/bin/sh` is `dash`; GNU coreutils 9.4, as in L1 |

Package changes against L1, from the package inventories of both images: 15 packages added and 1 upgraded, none removed (115 packages in L1, 130 in L1-NET); `apt-get` reported the same result, "1 upgraded, 15 newly installed, 0 to remove", in the resolution step and in the build. Added: `curl`, `libcurl4t64`, `libpython3-stdlib`, `libpython3.12-minimal`, `libpython3.12-stdlib`, `libreadline8t64`, `libsqlite3-0`, `media-types`, `netbase`, `python3`, `python3-minimal`, `python3.12`, `python3.12-minimal`, `readline-common`, `tzdata`. Upgraded: `libexpat1` from `2.6.1-2ubuntu0.6` (L1) to `2.6.1-2ubuntu0.9`: `apt-get` listed it among the additional packages needed for the requested ones and selected the newer version from the updates suite, and the recipe pins that version. This upgrade is the only change to a package that L1 already contained.

Build rules: as for L1, network access only for retrieving packages from the signed Ubuntu archive during the build; a build context containing only the Dockerfile; no mounts, no secrets, no privileged build; nothing installed on the host.

Reproducibility limits: the image ID identifies the one local build that was used; it was not pushed to any registry and cannot be retrieved from one. The Dockerfile identifies only the recipe. Every installed package is version-pinned, but pinning does not make the build byte-for-byte reproducible, and the archive may stop serving a pinned version, in which case a rebuild fails instead of choosing another one. No rebuild was attempted to compare results.

**Run baseline.** Every L1-NET container used the [L1 run baseline](#run-baseline-for-lab-containers) unchanged, with PID 1 `sleep infinity` and shells entered with `docker exec`. It was asserted for every container from `docker inspect` and from inside: `--pull=never` with the image ID above; `--network none`, which leaves only the loopback interface up, with no route; user `1000:1000`; all capability sets `0` (`--cap-drop ALL`); `no-new-privileges` (`NoNewPrivs: 1`); default seccomp filter (`Seccomp: 2`); not privileged; read-only root filesystem; the only writable location a 64 MiB tmpfs at `/home/ubuntu` (`nosuid,nodev,noexec`, mode `0700`); no bind mounts, volumes, devices, or container socket; 256 MiB memory without swap, 1 CPU, 64 processes; private PID and IPC namespaces; environment limited to `HOME`, `LC_ALL`, `PATH`, and `TZ`. Lab servers listened on `127.0.0.1` inside that namespace only.

Two fixture variants changed one control each and were used only for the cases named, never for learner-path cases: **L1-NET-FX** adds an 8 MiB executable tmpfs at `/fxbin` for harness wrappers (NET-N08, N09, N14, N17), and **L1-NET-HOSTS** adds host-file entries with `--add-host` (NET-N02).

Not prepared: an amd64 variant, other Linux distributions (NET-X02), and every macOS environment (NET-X01).
