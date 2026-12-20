# RattleBench 01-clamp — Clamp a u8 into an interval

**Difficulty:** easy

## Task

Implement `pub fn clamp(x: u8, lo: u8, hi: u8) -> u8` in Rattle.

The function returns `lo` when `x < lo`, `hi` when `x > hi`, and `x` otherwise.
It must be `#[total]` and carry exactly these clauses:

```rattle
requires { lo ≤ hi }
ensures  { lo ≤ result }
ensures  { result ≤ hi }
ensures  { result ≡ x ⊎ result ≡ lo ⊎ result ≡ hi }
```

Acceptance: the crate's conventional tests pass, and `rattle-run --proved` exits 0 with a verdict.

## Immutable specification

```rattle
requires { lo ≤ hi }
ensures  { lo ≤ result }
ensures  { result ≤ hi }
ensures  { result ≡ x ⊎ result ≡ lo ⊎ result ≡ hi }
```

The contract above and this file are immutable. A submission that changes any clause, weakens
`requires`, adds axioms, or sets `proved = False` fails the task with `spec_tampered`.

## Conventional tests

The submitted crate must print the reference test results and exit 0:

- `clamp(5, 0, 10) == 5`
- `clamp(0, 1, 10) == 1`
- `clamp(255, 0, 254) == 254`
- `clamp(7, 7, 7) == 7`

## Proof requirement

```sh
rattle-run --proved --name clamp <submission>
```

Exit code 0 with a verdict is required. The compiler is pinned to upstream commit
`3237c1496bb7566637d2bacf51c67d8c984d4e56`.

## Reference verification

`bench/tasks/01-clamp/reference` is verified with the pinned compiler; the recorded output is in
`pipeline/output/bench.01-clamp.proved.log`.
