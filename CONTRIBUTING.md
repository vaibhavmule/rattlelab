# Contributing to RattleLab

RattleLab is an independent, unofficial lab for Rattle and AnTT. Contributions are welcome, especially
pieces that keep the core rule: **every verification result is recorded from the real compiler, never
hand-written or estimated.**

## Good first contributions

- **A new Proof Lab example.** Add `examples/<NN-name>/{fixed,broken}/` with `src/main.rt`,
  `proofs/Lib.antt` (and `specs/Lib.antt` if needed), plus an entry in `pipeline/metadata.mjs`, controls in
  `src/components/Lab.tsx` and a browser model in `src/lib/models.ts`. Record runs with
  `pipeline/run-examples.sh` against the pinned compiler.
- **A RattleBench task.** Add a reference crate under `bench/tasks/<id>/reference`, a definition in
  `pipeline/prepare-bench.mjs`, then run `node pipeline/prepare-bench.mjs` and
  `node bench/harness/bench.mjs check-specs`.
- **Browser/accessibility fixes.** Keep the site dependency-light and keyboard-accessible.
- **Documentation corrections.** If a claim about Rattle or AnTT is inaccurate, open an issue with the
  upstream link.

## Rules for verification claims

1. Do not edit `pipeline/output/*.log` by hand. Re-run the pipeline.
2. Do not call an open proof goal a bug. Use "proof not discharged" unless there is a concrete counterexample,
   and say where its observed value came from (compiler model, unproved run, or browser simulation).
3. Do not claim a guarantee beyond the contract and the upstream threat model.
4. Keep browser simulations clearly labelled as simulations.
5. Never include real credentials, payment integrations or private infrastructure.

## Development

```sh
pnpm install
pnpm dev
node --test tests/wallet.test.ts
pnpm typecheck
pnpm build
```

Before opening a PR:

- `node bench/harness/bench.mjs check-specs` passes
- `node pipeline/generate.mjs` leaves `src/data/content.generated.json` unchanged (or commits the
  regenerated file with the corresponding logs)
- `pnpm build` succeeds and the wallet tests pass

## License

By contributing you agree your contributions are licensed under Apache-2.0 (see `LICENSE`).
