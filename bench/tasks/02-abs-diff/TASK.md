# RattleBench 02-abs-diff — Absolute difference without overflow

**Difficulty:** easy

## Task

Implement `pub fn abs_diff(x: u8, y: u8) -> u8` in Rattle.

For all inputs it returns the absolute difference, without using wider integers or
wrapping arithmetic. It must be `#[total]` and carry exactly these clauses:

```rattle
ensures { x ≥ y → result ≡ x - y }
ensures { y ≥ x → result ≡ y - x }
ensures { result ≤ x ⊎ result ≤ y }
```

Acceptance: the crate's conventional tests pass, and `rattle-run --proved` exits 0 with a verdict.

## Immutable specification

```rattle
ensures  { x ≥ y → result ≡ x - y }
ensures  { y ≥ x → result ≡ y - x }
ensures  { result ≤ x ⊎ result ≤ y }
```

The contract above and this file are immutable. A submission that changes any clause, weakens
`requires`, adds axioms, or sets `proved = False` fails the task with `spec_tampered`.

## Conventional tests

The submitted crate must print the reference test results and exit 0:

- `abs_diff(10, 3) == 7`
- `abs_diff(3, 10) == 7`
- `abs_diff(0, 255) == 255`
- `abs_diff(42, 42) == 0`

## Proof requirement

```sh
rattle-run --proved --name abs_diff <submission>
```

Exit code 0 with a verdict is required. The compiler is pinned to upstream commit
`3237c1496bb7566637d2bacf51c67d8c984d4e56`.

## Reference verification

`bench/tasks/02-abs-diff/reference` is verified with the pinned compiler; the recorded output is in
`pipeline/output/bench.02-abs-diff.proved.log`.
