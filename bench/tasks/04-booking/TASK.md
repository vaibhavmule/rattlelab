# RattleBench 04-booking — Ticket booking without overselling

**Difficulty:** medium

## Task

Implement `pub fn book(capacity: u8, sold: u8, requested: u8) -> u8` in Rattle,
returning the new number of sold tickets.

Accept the whole request only if it fits in the remaining inventory; otherwise return `sold`
unchanged. It must be `#[total]` and carry exactly these clauses:

```rattle
requires { sold ≤ capacity }
ensures  { sold ≤ result }
ensures  { result ≤ capacity }
ensures  { result ≡ sold ⊎ result ≡ sold + requested }
```

Acceptance: the crate's conventional tests pass, and `rattle-run --proved` exits 0 with a verdict.

## Immutable specification

```rattle
requires { sold ≤ capacity }
ensures  { sold ≤ result }
ensures  { result ≤ capacity }
ensures  { result ≡ sold ⊎ result ≡ sold + requested }
```

The contract above and this file are immutable. A submission that changes any clause, weakens
`requires`, adds axioms, or sets `proved = False` fails the task with `spec_tampered`.

## Conventional tests

The submitted crate must print the reference test results and exit 0:

- `book(100, 0, 5) == 5`
- `book(100, 3, 4) == 7`
- `book(10, 0, 10) == 10`
- `book(10, 9, 1) == 10`
- `book(50, 20, 30) == 50`

## Proof requirement

```sh
rattle-run --proved --name booking <submission>
```

Exit code 0 with a verdict is required. The compiler is pinned to upstream commit
`3237c1496bb7566637d2bacf51c67d8c984d4e56`.

## Reference verification

`bench/tasks/04-booking/reference` is verified with the pinned compiler; the recorded output is in
`pipeline/output/bench.04-booking.proved.log`.
