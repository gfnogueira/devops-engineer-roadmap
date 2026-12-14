# Foundations laboratory validation, environment class L1-NET (task M4-F.3).
# Derived from the approved L1 image, which is left unchanged. Adds only Python 3 and curl,
# with every package that apt installs pinned to the version resolved on 2026-12-14 from the
# official Ubuntu 24.04 (noble) ports archive. No recommended packages; no iproute2, lsof, or
# other diagnostics. Version pins do not make the build byte-for-byte reproducible: the archive
# can stop serving a version, in which case the build fails instead of choosing another.
FROM foundations-lab-l1:ubuntu24.04-git2.43
USER root
ARG DEBIAN_FRONTEND=noninteractive
RUN apt-get update \
 && apt-get install --yes --no-install-recommends \
      "python3=3.12.3-0ubuntu2.1" "python3-minimal=3.12.3-0ubuntu2.1" "libpython3-stdlib=3.12.3-0ubuntu2.1" \
      "python3.12=3.12.3-1ubuntu0.18" "python3.12-minimal=3.12.3-1ubuntu0.18" \
      "libpython3.12-stdlib=3.12.3-1ubuntu0.18" "libpython3.12-minimal=3.12.3-1ubuntu0.18" \
      "libexpat1=2.6.1-2ubuntu0.9" "media-types=10.1.0" "netbase=6.4" "tzdata=2026f-0ubuntu0.24.04.1" \
      "readline-common=8.2-4build1" "libreadline8t64=8.2-4build1" "libsqlite3-0=3.45.1-1ubuntu2.12" \
      "curl=8.5.0-2ubuntu10.16" "libcurl4t64=8.5.0-2ubuntu10.16" \
 && rm -rf /var/lib/apt/lists/*
USER ubuntu
WORKDIR /home/ubuntu
