# RattleBench

**Research question.** How reliably can AI coding agents produce formally verified software against fixed specifications?

RattleBench is a small, reproducible benchmark for Rattle, Anthropic's verified Rust-like language. It is independent of Anthropic and is not an official benchmark.

## What is here

| Path | Contents |
|---|---|
| `tasks/<id>/TASK.md` | Task statement, immutable specification, proof requirements, grading rules |
| `tasks/<id>/task.json` | Machine-readable task record, including the SHA-256 of every immutable file |
| `tasks/<id>/reference/` | A reference crate that the pinned Rattle compiler verifies |
| `tasks/<id>/recorded/` | Recorded verification output for the reference crate |
| `harness/bench.mjs` | Verification and evaluation harness (Node >= 20, no dependencies) |
| `tasks.json` | Index and pinned toolchain metadata |

## Immutable specification

For each task, the following files are immutable and hashed in `task.json`:

- `TASK.md` — the task statement and the exact contract clauses
- `reference/specs/**` — any AnTT specification vocabulary
- the `requires`/`ensures` clause block inside the reference crate (`reference/src/main.rt`)

An evaluation submission must keep the specification byte-for-byte identical. The harness recomputes the
hashes before compiling and refuses a submission that changes the specification, weakens a contract,
adds `requires` clauses, declares axioms or uses `proved = False`. An agent that cannot prove the
specification fails the task; it does not get to change the specification.

## Scoring

For each attempt the harness records:

- `model`, `agent`, `run_id`, `task_id`, `attempt`
- `spec_hash_ok` (boolean)
- `compile_ok` (boolean): unproved build succeeds
- `proof_ok` (boolean): `rattle-run --proved` exits 0 with a verdict
- `tests_ok` (boolean): the conventional test harness exits 0
- `tokens_in`, `tokens_out`, `wall_clock_s`, `human_interventions`
- `failure_class` (one of `spec_tampered`, `compile_error`, `proof_open`, `counterexample_found`, `tests_failed`, `timeout`, `passed`)

Every field must come from an actual run. There is no default value, estimate or backfill.

## Reference verification

The reference implementations in `tasks/*/reference` are verified with the real compiler at upstream commit
`3237c1496bb7566637d2bacf51c67d8c984d4e56`; outputs are in each task's `recorded/` directory and were produced
by `pipeline/run-examples.sh` in the parent repository.

```sh
# inside an environment with the pinned rattle-run on PATH
rattle-run --proved --name clamp tasks/01-clamp/reference
node harness/bench.mjs check-specs
```

## Evaluation status

**No agent runs are recorded yet.** This build environment had no authorized model API access, so no
multi-model evaluation was performed. The benchmark framework, tasks, specifications, reference
implementations and reference verification results are published; the leaderboard is intentionally empty
rather than populated with estimates.

To add a genuine result, a run must supply all fields above plus the raw transcript and the submission
crate. `harness/bench.mjs` will validate the spec hash and the proof verdict before accepting a record.

## Known limits of the benchmark

- Tasks are small (a few functions each). They measure whether an agent can produce a verified function
  against a fixed contract, not whether it can verify a large system.
- The inline proof step uses the compiler's default tactic; a task is passed when `rattle-run --proved`
  accepts the crate with the specified contracts and the reference tests pass.
- Pass rates at this scale are a smoke signal for agent capability, not a measurement of whole-program
  engineering ability.
- Rattle is a research preview with known holes; see the upstream threat model. A verdict is relative
  to the trusted base and the pinned commit.
