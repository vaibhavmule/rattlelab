# RattleBench 05-agent-spending — AI agent spending authorization

**Difficulty:** medium

## Task

Implement `pub fn authorize(budget: u32, spent: u32, amount: u32) -> bool` in Rattle.

It returns true when spending `amount` more cents stays within `budget`, and must not
overflow on any input. It must be `#[total]` and carry exactly these clauses:

```rattle
requires { spent ≤ budget }
ensures  { result ≡ true → spent + amount ≤ budget }
```

Acceptance: the crate's conventional tests pass, and `rattle-run --proved` exits 0 with a verdict.

## Immutable specification

```rattle
requires { spent ≤ budget }
ensures  { result ≡ true → spent + amount ≤ budget }
```

The contract above and this file are immutable. A submission that changes any clause, weakens
`requires`, adds axioms, or sets `proved = False` fails the task with `spec_tampered`.

## Conventional tests

The submitted crate must print the reference test results and exit 0:

- `authorize(10000, 0, 3000) == true`
- `authorize(10000, 7000, 3000) == true`
- `authorize(10000, 7000, 3001) == false`
- `authorize(10000, 10000, 1) == false`
- `authorize(10000, 0, 0) == true`

## Proof requirement

```sh
rattle-run --proved --name agent_spending <submission>
```

Exit code 0 with a verdict is required. The compiler is pinned to upstream commit
`3237c1496bb7566637d2bacf51c67d8c984d4e56`.

## Reference verification

`bench/tasks/05-agent-spending/reference` is verified with the pinned compiler; the recorded output is in
`pipeline/output/bench.05-agent-spending.proved.log`.
