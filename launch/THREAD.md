# X thread (7 posts)

**1/7**
Anthropic released Rattle last week: a Rust-like language where functions carry `requires` / `ensures` contracts and the compiler proves them with AnTT.

The promise: proof wherever Rust would take your word.

I built an interactive lab so you can feel what that means in 15 seconds:
https://rattle.aft.page

**2/7**
The central question: your code passed every test. Can you prove it is correct?

RattleLab has 5 examples — integer overflow, array bounds, bank transfer conservation, ticket inventory, agent spending limit.

Each ships a broken and a fixed crate, the contract, the proof, real tests, and the actual compiler output.

**3/7**
The most surprising example is the $100 AI agent.

Budget: $100.00 in integer cents. The naive wallet passes all 12 conventional tests.

Then try the overflow payload: spent = $100.00, amount = 2^32 − 10,000 cents.

`(spent + amount) mod 2^32 = 0 ≤ 10000` → authorized. For $42,949,572.96.

https://rattle.aft.page/#/agent

**4/7**
The fixed implementation is not clever:

```rattle
requires { spent ≤ budget }
ensures  { result ≡ true → spent + amount ≤ budget }

amount <= budget - spent
```

Subtract before you compare. The compiler proves the postcondition for all u32 inputs; the naive version fails with an open goal.

**5/7**
What failed during development:

— Rattle's bootstrap needs x86-64 Linux, AVX2, 32 GB and 4–6h; my Mac is arm64 with 16 GB. I ran the pinned compiler (commit 3237c1496, SHA-256 checked) in an emulated x86-64 VM and built AnTT from source as an independent checker.

— QEMU user-mode emulation segfaulted on the compiler until I switched to a full VM with AVX2.

— My bank proof initially assumed u32 + u32 never wraps. The compiler didn't.

**6/7**
What a Rattle verdict guarantees (per the upstream threat model):

Assuming the trusted base is correct, every run of a verified executable has no undefined behavior for any input/thread schedule and meets `main`'s contract.

What it does NOT: time, memory, stack/heap exhaustion, I/O liveness, side channels. The front end, machine model and `rattle` binary are trusted, not proved. It's a research preview with known holes.

And on RattleLab, verdicts are recorded from the real compiler — not live in the browser. Browser simulations are labelled.

**7/7**
Open source, Apache-2.0:
https://github.com/vaibhavmule/rattlelab

Includes:
— 5 proof-lab examples + verified agent-wallet crate
— RattleBench: 5 tasks with immutable hashed specs and verified references (no leaderboard until genuine agent runs)
— pipeline that turns compiler logs into the site data

Live: https://rattle.aft.page
Built with AFT: https://aft.page
