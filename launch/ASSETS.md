# Launch assets

All screenshots and the recording were produced from the live production site at
https://rattle.aft.page (deployed via AFT, build from GitHub commit on main).

## Social preview

| File | Size |
|---|---|
| `docs/screenshots/og.png` (also served at https://rattle.aft.page/og.png) | 1200×630, ~166 KB |

## Screenshots (desktop 1440×900, mobile 390×844)

| File | Shows |
|---|---|
| `docs/screenshots/desktop.png` | Proof Lab, broken integer-overflow example, compiler counterexample visible |
| `docs/screenshots/desktop-fixed.png` | Same example with Fixed selected (verified) |
| `docs/screenshots/desktop-light.png` | Light theme on the AI agent spending example |
| `docs/screenshots/agent-naive-broken.png` | $100 AI agent wallet after the naive overflow bypass: invariant I7 broken |
| `docs/screenshots/agent-verified.png` | $100 AI agent wallet in verified mode with accepted/rejected requests |
| `docs/screenshots/mobile-home.png` | Proof Lab on a 390 px viewport |
| `docs/screenshots/mobile-agent.png` | $100 AI agent wallet on mobile after the bypass |
| `docs/screenshots/bench.png` | RattleBench page |
| `docs/screenshots/how.png` | Method, provenance and limits page |

## Demonstration recording

| File | Details |
|---|---|
| `launch/assets/rattlelab-demo.mp4` | 21 s, 1280×800, H.264, ~0.5 MB |
| `launch/assets/rattlelab-demo.gif` | Same sequence, 1000 px wide, ~1.1 MB, loops |

Sequence: hero "try it" widget (2 + 3 and 100 + 100 pass, 255 + 1 wraps to 0, the input the
compiler printed) → "See the fix" opens the verified overflow example → B key flips to the broken
version (proof failed) → $100 agent page → naive overflow bypass (invariant broken) → verified
mode: Buy $30, Try to spend $101 (rejected), retry (duplicate, rejected) → invariants all hold.

## "Tests pass while the proof fails" visual

The recording includes it, and `docs/screenshots/desktop.png` shows it directly: the broken
overflow crate passes 5/5 conventional tests (recorded unproved run, exit 0) while the proved
run fails with `error: 'add' has goals that its tactic doesn't prove` and the compiler's model
`a = 255, b = 1, result = 0`.

## Reproduce

These assets were captured with `tools/visual/capture.mjs` and `tools/visual/record.mjs`
(Playwright + ffmpeg), kept outside the published repo to avoid a heavy dev dependency.
Commands:

```sh
node capture.mjs https://rattle.aft.page ./out qa      # 32/32 checks
node capture.mjs https://rattle.aft.page ./out screens
node record.mjs  https://rattle.aft.page ./frames
```
