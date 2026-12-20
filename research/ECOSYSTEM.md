# Rattle ecosystem research — 2026-12-19

Notes gathered before building RattleLab. Everything here is from public sources checked on 2026-12-19.

## Upstream

- `anthropics/rattle` — public, 5.7k stars, 249 forks at time of check. Single commit `3237c1496`
  ("Initial release", 17 Dec 2026). Apache-2.0. Contains `rattle/` (language, compiler, logic, stdlib,
  examples), `antt/` (proof assistant), `x86-model/` (formal x86/Linux model in Lean and AnTT), `skills/`
  (official Rattle and AnTT agent skills). README: research preview, not maintained, not accepting
  contributions, not security audited.
- Key documented pain points (from upstream README + issues):
  - bootstrap: 4–6 hours on 12 cores / 32 GiB RAM; x86-64 Linux + AVX2 only (`issues/43` "coffee will be cold
    before the bootstrap finishes", `issues/48` macOS support).
  - no published binaries → `issues/181` (downstream cannot reproduce a check), `issues/13` (reproducible
    builds; independent bootstraps report the same compiler SHA-256).
  - reviewing specifications is hard (`issues/24`); agent toolkit / CI action / proof benchmark requested
    (`issues/62`); crash on index-out-of-bounds message (`issues/69`).
  - Rattle's own "Open questions" include contract legibility and the pit of success for formal methods.

## Community projects (checked 2026-12-19)

| Project | What it is | Verified state |
|---|---|---|
| `mikamika06/rattleup` | Prebuilt x86-64 Linux compiler built from commit `3237c1496`, plus `antt` binaries for macOS arm64 / Linux, install script, `rattle-run` wrapper | Release published 18 Dec; compiler SHA-256 reproduced independently; Docker image not built |
| `mikamika06/rattle-playground` | Go web playground with CodeMirror, job queue, share links | UI + API tested with a stub; real compiler adapter never run |
| `asdat/rattle-playground` | Browser-only exhaustive checker over a Rattle subset (u8/u16, up to 65,536 inputs) | Runs in browser; cannot issue AnTT proofs |
| `jedipunkz/rattle-playground` | Bazel examples: hello, bounds (max/clamp/add), sift (loop invariants) | Requires building upstream; Japanese README |
| `doxa-labs/rattle-coffee-bench` | Benchmarks: compile speed, overflow-check cost, zlib; built the compiler for real | Measurements on one machine, "read as on my machine" |
| `iiviie/rattle-vs-rust` | Build/run-time/memory comparisons against Rust | Unproved builds only (explicitly notes no safety guarantee) |
| `mikamika06/rattle-wasm` | Early WebAssembly backend for Rattle | Unofficial, early |
| `mikamika06/elf-in-browser` | Runs Rattle-built executables in a browser via an x86-64 emulator | Related, not a proof lab |
| `lahavi/awesome-rattle`, several other awesome lists | Curated resources | Community-maintained |
| `aeyakovenko/percolator-antt` | AnTT proofs outside Rattle | Experimental |
| `rattleup`-adjacent: `hiss`, `lanternwold` | Build tool; 3D voxel game compiled with the toolchain | Different scopes |

## Gap analysis (what we built against)

1. Nothing public lets a developer **feel the difference between tests passing and a proof checking** in
   under 15 seconds without installing anything. Playgrounds either simulate a subset (no AnTT) or need a
   compiler build; the verified-compiler playground has no real compiler attached.
2. No public catalog of **runnable verified examples with broken/fixed pairs, real compiler output and
   concrete counterexamples**. Upstream examples are mostly tests of the compiler.
3. No public **benchmark with immutable specifications** for agent-written verified code (an issue requests
   one: `issues/62`).
4. No shareable, mobile-friendly artifact built on the new prebuilt compiler release.

## What we deliberately did not claim

- We do not claim to be the first Rattle playground or the first benchmark; several community projects exist.
- We do not claim live compilation or arbitrary code execution; the launch shows recorded runs from the
  pinned compiler plus clearly labelled browser simulations.
- We do not claim guarantees beyond Rattle's threat model and the exact contracts shown.
