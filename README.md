# RattleLab

**Your code passed every test. Can you prove it is correct?**

An interactive, zero-install lab for [Rattle](https://github.com/anthropics/rattle), Anthropic's verified
Rust-like language, and its AnTT proof assistant.

**Live:** https://rattle.aft.page · **Video:** [launch/assets/rattlelab-demo.mp4](launch/assets/rattlelab-demo.mp4)

[![RattleLab demo: try add(a, b) in the hero, open the proof lab, then try to make the $100 agent overspend](launch/assets/rattlelab-demo.gif)](https://rattle.aft.page)

| Proof Lab — broken vs fixed | The $100 AI agent |
|---|---|
| ![Proof lab](docs/screenshots/desktop.png) | ![Agent demo](docs/screenshots/agent-naive-broken.png) |

RattleLab is an independent, unofficial project. It is not affiliated with, sponsored by, or endorsed by
Anthropic. Rattle and AnTT are research previews under Apache-2.0.

---

## What is in the box

| Part | What it does |
|---|---|
| **Proof Lab** (`src/`, `examples/`) | Five interactive examples — integer overflow, array bounds, bank transfer conservation, ticket inventory, agent spending limit. Each has a broken and a fixed Rattle crate with real contracts, proofs, conventional tests, recorded compiler output, and a concrete counterexample. |
| **The $100 AI agent** (`src/lib/wallet.ts`, `examples/agent-wallet/`) | Simulated integer-cent wallet with a $100 budget. A naive implementation passes 12 conventional tests; four sequences break its invariants (u32 overflow bypass, duplicate retry, over-refund, runaway sub-agent). The verified algorithm uses the proved `amount ≤ budget − spent` check. |
| **RattleBench** (`bench/`) | Five reproducible benchmark tasks with immutable, hashed specifications, verified reference implementations and an evaluation harness. No agent leaderboard is published until genuine agent runs exist. |
| **Pipeline** (`pipeline/`) | Records every verification result from the real Rattle compiler, then generates the site's data file. No result on the site is typed by hand. |

## The three kinds of claims on the site

Everything visible in the product is labelled as one of:

1. **Recorded verification** — verbatim `rattle-run --proved` output, exit code and timing from the pinned
   compiler. This is the only source of a "Verified" badge.
2. **Conventional tests** — real Rattle test harnesses compiled and run unproved. The *Check this input*
   control re-evaluates the same integer semantics in your browser; it is a simulation, not the compiler.
3. **Browser simulation** — the $100 agent wallet state machine. Its core arithmetic functions are proved in
   `examples/agent-wallet`; the full state machine (holds, refunds, delegation) is simulated, not proved.

A failed proof is reported as an **open obligation**, never automatically as a found bug. Concrete
counterexamples are shown separately, with the source of the observed value (compiler model, unproved run,
or simulation).

## What was actually verified

Pinned upstream commit: `3237c1496bb7566637d2bacf51c67d8c984d4e56` (17 December 2026).

| Crate | Result |
|---|---|
| `examples/01-overflow/fixed` | verified, exit 0 |
| `examples/02-bounds/fixed` | verified, exit 0 |
| `examples/03-bank/fixed` | verified, exit 0 |
| `examples/04-tickets/fixed` | verified, exit 0 |
| `examples/05-agent-spending/fixed` | verified, exit 0 |
| `examples/agent-wallet` | verified, exit 0 |
| `examples/*/broken` | proved build fails with open goals; unproved build compiles and passes the conventional tests |
| `bench/tasks/*/reference` | verified, exit 0 (recorded in `pipeline/output/`) |

The exact outputs and timings are in `pipeline/output/*.log`. The generated site data is in
`src/data/content.generated.json`.

**Toolchain provenance, stated plainly.** Upstream ships source only and asks for x86-64 Linux with AVX2,
16 GiB RAM for running the compiler, and 32 GiB plus 4–6 hours to bootstrap it. The results here were recorded
on an Apple Silicon macOS host (16 GiB, arm64), which cannot bootstrap the compiler. We therefore used the
unofficial community release [`mikamika06/rattleup`](https://github.com/mikamika06/rattleup) tag
`rattle-3237c1496` — a bootstrap of the exact upstream commit — verified its archive SHA-256
(`71fce15c…b3d78f`), and ran its compiler binary (SHA-256 `f33002fb…5747e0`) inside an emulated x86-64 Linux
VM. We also built AnTT from the same upstream commit from source (`cargo build --release -p antt -p antt-core`,
15m29s on arm64) as an independent checker. If you need a trusted toolchain, build upstream from source; see
[`docs/REPRODUCIBILITY.md`](docs/REPRODUCIBILITY.md).

## Quickstart (the site)

```sh
pnpm install
pnpm dev          # http://localhost:5173
pnpm build        # static output in dist/
node --test tests/wallet.test.ts
```

The site is a static single-page app. It does not execute visitor code on any server: the editor can be
edited locally, but recorded verdicts apply to the unmodified examples, and the download button bundles the
exact Rattle crates so you can verify them yourself.

## Re-running the verification pipeline

Requirements: an x86-64 Linux environment with the pinned `rattle-run` on `PATH` (or `RATTLE_RUN=...`).

```sh
THREADS=2 bash pipeline/run-examples.sh all   # writes pipeline/output/*.log
node pipeline/prepare-bench.mjs               # writes bench task definitions and spec hashes
node pipeline/generate.mjs                    # writes src/data/content.generated.json
node bench/harness/bench.mjs check-specs      # validates immutable specification hashes
```

See [`docs/REPRODUCIBILITY.md`](docs/REPRODUCIBILITY.md) for building the compiler from upstream source,
running the pipeline inside an x86-64 VM, and regenerating the artifacts.

## Architecture

```
rattlelab/
├── index.html, package.json, vite.config.ts   Vite + React + TypeScript static site (repo root)
├── src/components/        Home + Proof Lab, AgentDemo, BenchPage, HowPage
├── src/lib/               wallet simulator, browser test models, editor languages, router
├── src/data/              content.generated.json (built by pipeline/generate.mjs)
├── examples/              Real Rattle crates: 5 × {broken, fixed} + agent-wallet
├── bench/                 RattleBench tasks, reference crates, harness, recorded results
├── pipeline/              run-examples.sh, prepare-bench.mjs, generate.mjs, metadata.mjs, output/
├── docs/                  reproducibility, method, screenshots
└── .github/workflows/     CI: build site, wallet tests, regenerate data, spec-hash check
```

Data flows one way:

```
pinned rattle-run  ──►  pipeline/output/*.log  ──►  pipeline/generate.mjs  ──►  content.generated.json  ──►  static site
```

CI re-runs the generator against the committed logs and fails if the committed data file differs. That
makes every number on the site traceable to a log line.

## Formal verification methodology

- **Contracts**: each example states its exact `requires`/`ensures` clauses in the Rattle source. The UI shows
  the same clauses and a plain-English reading.
- **Obligations**: Rattle turns contracts and operator use (`+`, `-`, `[i]`, casts) into proof obligations
  over MIR. Routine goals are passed to the compiler's default tactic
  (`Rattle.core.specs.Lemmas.Auto`); the failure output lists the open goals and the facts they may use.
- **Verdict**: `rattle-run --proved` runs the compiler's `bodies`, `theorem` and `verdict` steps against the
  library's recorded contracts and theorems, and produces an executable only if every proof checks.
- **What a verdict means**: per the upstream threat model, assuming the trusted base is correct, every run
  has no undefined behavior for any input and thread schedule and meets `main`'s contract. Verified programs
  can still abort on resource exhaustion; nothing is proved about time, memory, liveness of I/O or side
  channels. The trusted base includes AnTT's kernel and elaborator, the front end, library contracts, the
  machine model and the `rattle` executable itself. The preview has known holes.
- **Example main functions** are `#[unconfined]` because they print test results, so there is no whole-program
  functional claim about `main`; the contracts on the example functions are what is verified.

## Known limitations

- **Results are recorded, not live.** The browser does not run the Rattle compiler; it shows recorded runs
  at the pinned commit and browser simulations clearly labelled as such. Editing code in the editor does not
  change the recorded verdict.
- **Toolchain provenance** relies on the community prebuilt compiler (checksummed) executed under emulation,
  for the reason described above.
- **Reference provenance**: the compiler bootstraps the standard library's proofs; `rattle-run --proved`
  reuses the library's recorded theorems. The example crates' own contracts and proofs are checked on every
  recorded run.
- **Rattle is a research preview** — not security audited, not maintained, not for production or untrusted code.
- **The $100 agent is a simulation.** No real money, payment rails or credentials. The full wallet state
  machine is modelled in TypeScript; only the arithmetic functions in `examples/agent-wallet` are
  compiler-verified.
- **RattleBench has no agent results yet** because the build environment had no authorized model API access.
  Only the framework, tasks and verified reference implementations are published.

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md). Small, verifiable improvements are welcome: new examples with real
recorded runs, benchmark tasks with verified references, accessibility and browser fixes, and documentation
corrections.

## License and attribution

- RattleLab's own code and text: [Apache-2.0](LICENSE).
- Rattle and AnTT: Copyright 2026 Anthropic PBC, Apache-2.0. Example crates adapt patterns from the upstream
  guide and test suite. See [`NOTICE`](NOTICE).
- `rattleup` prebuilt release: © mikamika06, used unmodified as the compiler binary for recorded runs.
- Built with [AFT](https://aft.page).
