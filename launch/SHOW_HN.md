# Show HN

## Titles

1. **Show HN: RattleLab – test vs. proof playground for Anthropic's Rattle** (recommended)
2. Show HN: I gave an AI agent $100 – can it spend $101? (verified with Rattle)
3. Show HN: Interactive formal verification lab for Rattle, no install needed

**Recommended:** `Show HN: RattleLab – test vs. proof playground for Anthropic's Rattle`

## Submission URL

https://rattle.aft.page

## First comment (from the creator)

Hi HN — I built RattleLab, an unofficial interactive lab for Rattle, Anthropic's Rust-like verified language
(released 17 Dec 2026, Apache-2.0, research preview).

The idea: show the gap between "my tests pass" and "the compiler proved the contract" in about 15 seconds,
with no install and no signup.

What's there:

- Five examples (integer overflow, array bounds, bank-transfer conservation, ticket inventory, AI agent
  spending limit). Each has a broken crate, a fixed crate, the actual `requires`/`ensures` clauses, the AnTT
  proof setup, conventional tests, and the recorded output of the real compiler — including the concrete
  falsifying values it prints when a goal fails.
- A signature demo, "I gave an AI agent $100. Can it spend $101?": an integer-cent simulated wallet. The
  naive implementation passes 12 conventional tests, then fails invariants via a u32 overflow bypass,
  duplicate request retry, over-refund, and a runaway delegated sub-agent. The verified implementation is
  `amount <= budget - spent`, verified with Rattle.
- RattleBench: five tasks with immutable, hashed specifications and reference implementations verified by
  the compiler, plus a harness that classifies failures. No leaderboard yet — I didn't have authorized model
  API access here, so I published the framework and tasks rather than fake numbers.

Technical details and honest limitations:

- Verification results are recorded, not live. Every "Verified" badge comes from an exit-0 `rattle-run --proved`
  log in the repo at upstream commit `3237c1496`; the pipeline turns logs into the site's JSON and CI checks
  the data regenerates identically. Editing code in the browser doesn't change the verdict; there's a
  download button for the exact crates.
- Toolchain provenance: Rattle's bootstrap takes 4–6 hours on x86-64 Linux with 32 GB RAM; my machine is
  arm64 with 16 GB. I used the community prebuilt compiler from `mikamika06/rattleup` tag
  `rattle-3237c1496` (built from the exact upstream commit; SHA-256 verified), running it in an emulated
  x86-64 VM, and also built AnTT from source at the same commit as an independent checker. If you need a
  trusted toolchain, build from upstream source; docs/REPRODUCIBILITY.md has the steps.
- The $100 agent's full wallet state machine (holds, refunds, delegation) is simulated in TypeScript; the
  arithmetic functions are the ones proved in Rattle. The site never executes visitor code.
- Rattle's own threat model: a verdict guarantees no undefined behavior and `main`'s contract assuming the
  trusted base (AnTT kernel/elaborator, front end, library contracts, machine model, `rattle` executable).
  Stack/heap exhaustion, timing, memory use, I/O liveness and side channels are not covered. The example
  `main`s print test output and are `#[unconfined]`, so the functional contracts verified are on the core
  functions.
- It's a research preview, not security audited, with known holes. Not affiliated with Anthropic.

Source: https://github.com/vaibhavmule/rattlelab (Apache-2.0). Built with AFT.

Happy to answer questions about the proofs, the VM setup, or what the compiler actually rejects.

## Likely skeptical questions and answers

**Q: Is this affiliated with Anthropic?**
No. Rattle and AnTT are Copyright 2026 Anthropic PBC, Apache-2.0. RattleLab is independent and the footer
says so. I did not modify upstream.

**Q: Did you really verify these, or is this a simulation?**
Both, clearly separated. The fixed and broken crates were run through the pinned compiler
(`rattle-run --proved`). Fixed crates exit 0; broken crates fail with open goals, with the compiler's output
shown verbatim. The browser controls re-evaluate the same integer semantics for one chosen input and are
labelled as simulations. The wallet state machine is a simulation; `examples/agent-wallet` contains the
8 arithmetic functions that were compiler-verified.

**Q: Why use a third-party prebuilt compiler instead of building it?**
I tried to plan for a real bootstrap: upstream requires x86-64 Linux, AVX2, 32 GB and 4–6 hours; the build
host was an arm64 Mac with 16 GB. The prebuilt archive from `mikamika06/rattleup` is a bootstrap of the exact
commit `3237c1496`; I checked the archive SHA-256 and the compiler binary SHA-256 (`f33002fb…`), which two
independent bootstraps also reported. I also built AnTT from source at the same commit. This is recorded
plainly in the README and the "How it works" page; I'm not claiming a from-source build of the compiler.

**Q: What does "proof failed" mean — did you find a bug?**
No. A failed proof means an obligation was not discharged. Where a concrete input violates the contract, I
show it separately as a counterexample and say where the observed value came from (for overflow, the values
`a=255, b=1, result=0` are literally printed by the compiler's proof search). For the bounds example it's a
proof gap with a witness, not a compiler-found bug.

**Q: Aren't these toy examples?**
Yes, deliberately: each is one function you can read in 30 seconds. The interesting part is the contract
discipline — e.g. the bank transfer's conservation clause over mathematical naturals versus u32 wrap-around,
and the agent's overflow bypass. Rattle's own examples (verified zlib, ray tracer, compiler) are much larger
and are in the upstream repo.

**Q: Why is the $100 agent's full wallet not verified end-to-end?**
I verified the arithmetic guards (`authorize`, `agent_authorize`, `allocate`, `refund`, `commit`,
`apply_charge`, `is_duplicate`, `next_request`). A full state-machine proof in Rattle for maps of
reservations and request ids is a larger undertaking and beyond what I could verify in the time available.
The UI says exactly this.

**Q: Why no benchmark leaderboard?**
I had no authorized model API access in this environment. The harness, immutable spec hashes, reference
implementations and reference verification results are there; the results file is empty by design. I'd
rather ship an honest empty benchmark than invented numbers.

**Q: Does the site execute my code?**
No. The editor is local; there is no backend. Share links are hash URLs; downloads are generated in-browser
from the bundled crate sources.

**Q: What about mobile / accessibility / performance?**
The site is a static bundle (~240 KB JS gzip), responsive at 390 px, with keyboard navigation, a
dark/light theme toggle, and reduced-motion-friendly animations. It has no analytics, cookies or signup.
