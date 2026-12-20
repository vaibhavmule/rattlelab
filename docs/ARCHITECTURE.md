# Architecture

RattleLab is a static site plus a verification pipeline. There is no application server and no visitor code
execution on a server.

## Repository map

```
(repository root)           Vite + React 19 + TypeScript static SPA
  index.html                metadata, Open Graph, favicon
  public/                   favicon.svg, og.png, og.html (OG card source)
  src/main.tsx, App.tsx     hash router (#/, #/agent, #/bench, #/how, #/lab/<id>/<variant>)
  src/styles.css            design tokens for dark/light themes, responsive layout
  src/components/
    Header, Footer
    Home.tsx                hero + Proof Lab + "how it works"
    Lab.tsx                 example tabs, file tabs, Broken/Fixed toggle, verification panel
    CodeEditor.tsx          CodeMirror 6 editor (Rust grammar for .rt, StreamLanguage for AnTT)
    AgentDemo.tsx           the $100 AI agent wallet UI
    BenchPage.tsx           RattleBench page
    HowPage.tsx             method, provenance, limits
  src/lib/
    wallet.ts               pure integer-cent wallet model, invariants, scenarios, 12 tests
    models.ts               browser test models for the five examples (lab controls)
    editor.ts               CodeMirror themes + AnTT tokenizer
    router.ts, types.ts
  src/data/content.generated.json   generated from pipeline logs; never hand-edited
  tests/wallet.test.ts      node:test unit tests (works with Node >= 22 type stripping)
  dist/                     static build output (gitignored; deployed to AFT)

examples/                   real Rattle crates
  01-overflow/{fixed,broken}/    src/main.rt, proofs/Lib.antt
  02-bounds/{fixed,broken}/      src/main.rt, proofs/Lib.antt
  03-bank/{fixed,broken}/        src/main.rt, specs/Lib.antt, proofs/Lib.antt
  04-tickets/{fixed,broken}/     src/main.rt, proofs/Lib.antt
  05-agent-spending/{fixed,broken}/ src/main.rt, proofs/Lib.antt
  agent-wallet/                 8 verified functions used by the $100 agent demo

bench/                      RattleBench
  README.md, tasks.json
  tasks/<id>/TASK.md, task.json, reference/{src,proofs,specs}
  harness/bench.mjs         check-specs, list, record, results
  results/                  (empty until genuine agent runs exist)

pipeline/
  run-examples.sh           runs every crate through rattle-run; writes output/*.log
  output/*.log              verbatim compiler logs (source of truth for the site data)
  metadata.mjs              hand-authored copy, contracts, properties, tests, counterexamples
  prepare-bench.mjs         writes bench tasks + immutable specification hashes
  generate.mjs              logs + metadata + sources -> content.generated.json

docs/                       reproducibility, architecture, screenshots
research/ECOSYSTEM.md       ecosystem research notes (2026-12-19)
launch/                     tweet, thread, Show HN, assets manifest
```

## Data flow

1. `pipeline/run-examples.sh` invokes the pinned compiler (`rattle-run`) in an x86-64 Linux environment and
   redirects stdout/stderr, exit code and elapsed seconds into `pipeline/output/<label>.log`.
2. `pipeline/generate.mjs` parses each log, classifies it (`verified`, `proof_failed`, `compiler_error`,
   `ran_unproved`), reads the exact source files from `examples/`, merges presentation metadata and bench
   task records, and writes `content.generated.json`. Missing logs become `missing` status + warning.
3. the site imports the JSON at build time. The static bundle (`dist/`) is deployed to AFT.

The site never needs the compiler at runtime. Every "Verified" badge is backed by an exit-0 log file in the
repository, and every "Proof failed" badge by a non-zero log with the compiler's open-goal output.

## Browser simulations

- `models.ts` implements the five examples' integer semantics in TypeScript so visitors can change inputs and
  evaluate the contract on one input. Each function checks the exact preconditions and postconditions shown
  in the Rattle source. Wrapping helpers (`u8`, `u32`) make the broken behaviour explicit.
- `wallet.ts` implements the verified wallet state machine with preconditions enforced on every operation
  (`amount <= available`, `amount <= spent`, `amount <= limit - spent`, duplicate ids rejected before any
  state change). Invariants I1–I7 are computed on the full state after every transaction.
- Neither simulation compiles Rattle. Both are labelled in the UI and in the README.

## Security posture

- No backend, no database, no accounts, no cookies.
- No `eval`, no dynamic code execution of visitor input. CodeMirror edits stay in memory.
- Downloads are generated client-side with JSZip from the bundled source strings.
- Hash routing means the site works on any static host without server rewrite rules.
- No secrets or credentials are stored in the repository or shipped to the client.
