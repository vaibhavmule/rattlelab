# X / Twitter

## Primary tweet (post this)

```
Your code passed every test. Can you prove it is correct?

I built RattleLab: 5 broken/fixed examples for Anthropic's Rattle language, plus a $100 AI agent that must not spend $101.

Real compiler verdicts. No install. No signup.

https://rattle.aft.page
```

Character count: 232 (limit 280).

## Alternatives

### 1. Technical

```
Rattle functions carry requires/ensures contracts; the compiler proves them with AnTT.

I recorded real rattle-run verdicts for 5 broken/fixed examples and a $100 AI agent wallet. Watch 12 tests pass while a u32 overflow bypasses the budget check:

https://rattle.aft.page
```

### 2. Curiosity-driven

```
I gave an AI agent $100. Can it spend $101?

The naive wallet passes all 12 tests. Then (10000 + 4294957296) wraps to 0 ≤ 10000 and it says yes.

The verified version is one line: amount ≤ budget − spent.

Break it yourself: https://rattle.aft.page
```

### 3. Contrarian

```
Tests show your code works on the inputs you thought of.
A proof shows it works on every input.

RattleLab lets you feel that gap in about 15 seconds, using Anthropic's Rattle language. No install, no signup:

https://rattle.aft.page
```

### 4. Research-focused

```
How reliably can AI coding agents produce formally verified software against fixed specs?

I shipped RattleBench: 5 tasks with immutable, hashed specs + reference implementations verified by the real Rattle compiler, plus an interactive lab:

https://rattle.aft.page

No leaderboard until genuine runs exist.
```

### 5. Personal builder story

```
I couldn't bootstrap Rattle on my arm64 Mac (4–6h, 32 GB, x86-64 Linux only), so I ran the pinned compiler in an emulated x86-64 VM, built AnTT from source, and recorded every verdict from the real thing.

Five examples + a $100 agent: https://rattle.aft.page
```
