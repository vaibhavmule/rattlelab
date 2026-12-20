# Reproducibility

Every verification result on https://rattle.aft.page is recorded from the real Rattle compiler at upstream
commit `3237c1496bb7566637d2bacf51c67d8c984d4e56`. This page explains how to reproduce the pipeline from
scratch, including how to build the compiler from upstream source.

## 1. Pinned artifacts

| Artifact | Value |
|---|---|
| Upstream repo | https://github.com/anthropics/rattle |
| Upstream commit | `3237c1496bb7566637d2bacf51c67d8c984d4e56` ("Initial release", 2026-12-17) |
| Compiler binary SHA-256 | `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0` |
| `rattleup` archive SHA-256 | `71fce15c5c67b74e81a5236d9e5d1a3018adb6ad7244cd82bafa6cd810b3d78f` |
| `rattleup` release | https://github.com/mikamika06/rattleup/releases/tag/rattle-3237c1496 |

The `rattleup` archive is a bootstrap of that exact upstream commit. Its compiler binary was reproduced
independently (same SHA-256) by separate bootstraps reported in `anthropics/rattle#13`. The archive also
carries the proof results the compiler produced for the logic and the standard library, which
`rattle-run --proved` reuses.

## 2. Path A — build the compiler from upstream source (preferred for trust)

Requirements per upstream `rattle/README.md`: x86-64 Linux with AVX2, 16 GiB RAM to run the compiler,
Bazelisk installed as `bazel`, rustup, gcc, network access, ~10 GB disk, and 32 GiB RAM with 4–6 hours on
12 cores to bootstrap.

```sh
git clone https://github.com/anthropics/rattle.git rattle-src
cd rattle-src
git checkout 3237c1496bb7566637d2bacf51c67d8c984d4e56
(cd antt && rustup target add x86_64-unknown-linux-musl)
(cd rattle && ./bootstrap.sh)        # result: rattle/build/rattle
```

You can then use either the upstream Bazel rules (`bazel run //tests/programs/cat`) or the
[`rattleup`](https://github.com/mikamika06/rattleup) `rattle-run` wrapper with your own `build/rattle`
placed in `bin/rattle`. The wrapper only fills in the compiler's `bodies`, `theorem` and `verdict` command
lines against the library artifacts.

## 3. Path B — what this repository recorded

The build host for the published data was an Apple Silicon macOS machine (16 GiB, arm64), which cannot
bootstrap the x86-64 compiler. We:

1. Downloaded `rattle-x86_64-linux.tar.zst` from the `rattleup` release and verified its SHA-256 against the
   published checksum (`71fce15c…b3d78f`).
2. Booted an x86-64 Linux VM under QEMU/Colima with AVX2 exposed (`--cpu-type max`) and ran the compiler
   inside it.
3. Built AnTT from the same upstream commit from source on arm64 (`cargo build --release -p antt -p antt-core`,
   with the `nightly-2026-08-15` toolchain pinned in `antt/rust-toolchain.toml`; 15m29s) as an independent
   checker for the same proof assistant and syntax.
4. Ran `pipeline/run-examples.sh`, which writes one log per case into `pipeline/output/`:

```sh
# inside the x86-64 Linux environment, from the repository root
export RATTLE_RUN=/path/to/rattle-x86_64-linux/bin/rattle-run
THREADS=2 bash pipeline/run-examples.sh all
```

Each log starts with the command, contains the compiler's stdout/stderr verbatim, and ends with `[exit N]`
(and `[elapsed Ns]` when recorded). The only normalization applied to the committed logs is stripping the
absolute path prefix of the build workspace (and the toolchain directory) so that compiler diagnostics show
repository-relative paths; every other character, including goal text and model values, is untouched. The pipeline runs:

- `rattle-run --proved examples/<id>/fixed` — must exit 0 (verified)
- `rattle-run --unproved examples/<id>/broken` — must exit 0 and pass the sampled tests
- `rattle-run --proved examples/<id>/broken` — must fail with open goals
- `rattle-run --proved examples/agent-wallet`
- `rattle-run --proved --name <crate> bench/tasks/<id>/reference`

## 4. Regenerate the site data

```sh
node pipeline/prepare-bench.mjs      # writes bench task TASK.md / task.json and spec hashes
node pipeline/generate.mjs           # parses pipeline/output/*.log -> src/data/content.generated.json
node bench/harness/bench.mjs check-specs
```

`pipeline/generate.mjs` never invents a value: a missing log produces a "missing" status and a warning, and
the site shows "Recorded result missing" rather than a badge. CI runs the generator and fails if the
committed data file differs from the one generated from the committed logs.

## 5. Build and test the site

```sh
pnpm install
node --test tests/wallet.test.ts
pnpm typecheck
pnpm build                           # static output in dist/
```

## 6. Verify one example by hand

```sh
# with the pinned rattle-run on PATH
rattle-run --proved examples/05-agent-spending/fixed; echo "exit=$?"
# -> conventional tests: 5 passed, 0 failed ; exit=0

rattle-run --unproved examples/05-agent-spending/broken; echo "exit=$?"
# -> conventional tests: 5 passed, 0 failed ; exit=0

rattle-run --proved examples/05-agent-spending/broken; echo "exit=$?"
# -> error: `authorize` has goals that its tactic doesn't prove ... found 1 error ; exit=1
```

## 7. Environment notes

- Under QEMU TCG emulation, a small proved crate takes roughly 2–6 minutes; unproved builds take seconds.
- The `.cm-editor`/site and examples have no dependency on the compiler at runtime.
- Do not share AnTT proof caches between trusted and untrusted jobs: upstream notes that a cache is trusted
  input. The pipeline deletes each step's `.cache` directory before running it.
