# RattleBench 03-transfer — Conserving bank transfer

**Difficulty:** medium

## Task

Implement `pub fn transfer(from: u32, to: u32, cents: u32) -> (u32, u32)` in Rattle,
returning the new (from, to) balances.

The crate's `specs/Lib.antt` defines `specs.total a b = a + b` over mathematical naturals.
The function must be `#[total]` and carry exactly these clauses:

```rattle
requires { cents ≤ from }
requires { to + cents < 2 ^ 32 }
ensures  { result.0 ≡ from - cents }
ensures  { result.1 ≡ to + cents }
ensures  { specs.total result.0 result.1 ≡ specs.total from to }
```

Acceptance: the crate's conventional tests pass, and `rattle-run --proved` exits 0 with a verdict.

## Immutable specification

```rattle
requires { cents ≤ from }
requires { to + cents < 2 ^ 32 }
ensures  { result.0 ≡ from - cents }
ensures  { result.1 ≡ to + cents }
ensures  { specs.total result.0 result.1 ≡ specs.total from to }
```

The contract above and this file are immutable. A submission that changes any clause, weakens
`requires`, adds axioms, or sets `proved = False` fails the task with `spec_tampered`.

## Conventional tests

The submitted crate must print the reference test results and exit 0:

- `transfer(1000, 500, 300) == (700, 800)`
- `transfer(0, 0, 0) == (0, 0)`
- `transfer(4294967295, 0, 4294967295) == (0, 4294967295)`

## Proof requirement

```sh
rattle-run --proved --name transfer <submission>
```

Exit code 0 with a verdict is required. The compiler is pinned to upstream commit
`3237c1496bb7566637d2bacf51c67d8c984d4e56`.

## Reference verification

`bench/tasks/03-transfer/reference` is verified with the pinned compiler; the recorded output is in
`pipeline/output/bench.03-transfer.proved.log`.
