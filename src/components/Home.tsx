import { Lab } from "./Lab";
import type { Dataset, Variant } from "../lib/types";

type Props = {
  data: Dataset;
  dataset: Record<string, Record<string, string>>;
  exampleId: string;
  variant: Variant;
  onSelect: (exampleId: string, variant: Variant) => void;
  onToast: (msg: string) => void;
};

export function Home({ data, dataset, exampleId, variant, onSelect, onToast }: Props) {
  const meta = data.meta;
  const proofExample = data.examples.find((e) => e.id === "05-agent-spending") ?? data.examples[0];
  const brokenRun = proofExample.runs.find((r) => r.variant === "broken" && r.mode === "proved");
  const fixedRun = proofExample.runs.find((r) => r.variant === "fixed" && r.mode === "proved");
  const brokenFirstLine = (brokenRun?.stdout ?? brokenRun?.stderr ?? "")
    .split("\n")
    .filter((l) => l.trim().length > 0)
    .slice(0, 2);

  return (
    <>
      <section className="wrap">
        <div className="hero">
          <div>
            <div className="eyebrow">
              <span className="dot" />
              Unofficial lab · Rattle research preview · compiler {meta.rattle_commit.slice(0, 8)}
            </div>
            <h1 className="display">
              Your code passed every test.
              <br />
              <span className="dim">Can you</span> <span className="accent">prove</span>{" "}
              <span className="dim">it is correct?</span>
            </h1>
            <p className="hero-sub">
              Rattle is Anthropic's Rust-like language where functions carry{" "}
              <strong>requires</strong> and <strong>ensures</strong> contracts and the compiler proves them
              with the AnTT proof assistant. Pick an example, break it, and see the difference between{" "}
              <strong>a passing test suite</strong> and <strong>a machine-checked proof</strong>. No install.
              No signup. Results recorded from the real compiler.
            </p>
            <div className="hero-actions">
              <button
                className="btn primary"
                onClick={() => document.getElementById("lab")?.scrollIntoView({ behavior: "smooth", block: "start" })}
              >
                Open the Proof Lab
              </button>
              <a className="btn" href="#/agent">
                Try the $100 AI agent →
              </a>
            </div>
          </div>

          <div className="hero-card" aria-hidden="true">
            <div className="hero-card-bar">
              <span className="lights">
                <i />
                <i />
                <i />
              </span>
              recorded run · rattle-run
            </div>
            <div className="hero-card-body">
              <div className="cmd">rattle-run --proved examples/05-agent-spending/fixed</div>
              <div className="ok">
                {fixedRun
                  ? `✓ verdict · exit ${fixedRun.exit_code} · ${fixedRun.elapsed_s ?? "?"}s · ${fixedRun.stdout.trim().split("\n")[0] ?? ""}`
                  : "✓ verdict · exit 0"}
              </div>
              <div className="cmd" style={{ marginTop: 8 }}>
                rattle-run --proved examples/05-agent-spending/broken
              </div>
              <div className="bad">✗ {brokenFirstLine[0] ?? "error: goals that its tactic doesn't prove"}</div>
              {brokenFirstLine[1] ? <div className="dim2">{brokenFirstLine[1]}</div> : null}
              <div className="dim2" style={{ marginTop: 8 }}>
                same tests · same inputs · one contract
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap" style={{ paddingBottom: 8 }}>
        <Lab
          data={data}
          exampleId={exampleId}
          variant={variant}
          dataset={dataset}
          onSelect={onSelect}
          onToast={onToast}
        />
        <div className="examples-strip">
          {data.examples.map((ex) => (
            <button
              key={ex.id}
              className={`ex-card ${ex.id === exampleId ? "active" : ""}`}
              onClick={() => {
                onSelect(ex.id, variant);
                document.getElementById("lab")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            >
              <span className="k">
                {ex.number} · {ex.hook}
              </span>
              <span className="t">{ex.title}</span>
              <span className="s">{ex.brokenPitch}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="wrap section" id="why">
        <div className="section-head">
          <h2 className="section-title">
            <span className="num">→</span>Testing checks samples. A proof checks all of them.
          </h2>
          <a className="section-link" href="#/how">
            Method &amp; limits →
          </a>
        </div>
        <div className="steps3">
          <div className="stepcard">
            <div className="n">01 · CONTRACT</div>
            <h3>Say what must be true</h3>
            <p>
              A Rattle function carries <code>requires</code> and <code>ensures</code> clauses written in
              AnTT's dependent type theory. The text is checked by the compiler; it never runs.
            </p>
            <pre>{`#[total]
pub fn authorize(budget: u32, spent: u32, amount: u32) -> bool
    requires { spent ≤ budget }
    ensures  { result ≡ true → spent + amount ≤ budget }`}</pre>
          </div>
          <div className="stepcard">
            <div className="n">02 · OBLIGATIONS</div>
            <h3>Turn the contract into goals</h3>
            <p>
              The compiler lowers the body to MIR and emits proof obligations over it: overflow, bounds,
              the postcondition. Routine goals are handed to a tactic; the rest are yours in AnTT.
            </p>
            <pre>{`-- proofs/Lib.antt
pub from Rattle.core.specs.Lemmas.Auto use auto as default_tactic

-- when the tactic stops, the compiler prints:
--   goal returns, line 9 : result ≡ a + b
--   and the facts you may use`}</pre>
          </div>
          <div className="stepcard">
            <div className="n">03 · VERDICT</div>
            <h3>Keep the binary only if it checks</h3>
            <p>
              A proved build fails unless every obligation is discharged. The threat model states exactly
              what the verdict covers — and what it assumes.
            </p>
            <pre>{`$ rattle-run --proved examples/05-agent-spending/fixed
conventional tests: 5 passed, 0 failed
exit 0

$ rattle-run --proved examples/05-agent-spending/broken
error: \`authorize\` has goals that its tactic doesn't prove
found 1 error`}</pre>
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="cta-banner">
          <div>
            <div className="eyebrow">
              <span className="dot" />
              Signature demo
            </div>
            <h2>I gave an AI agent $100. Can it spend $101?</h2>
            <p>
              A simulated wallet in integer cents. Spend it, retry requests, refund more than was spent,
              delegate to sub-agents, send an overflow payload. The naive implementation passes all 12
              conventional tests. Watch the invariants break — then switch to the verified algorithm.
            </p>
          </div>
          <div>
            <a className="btn primary" href="#/agent">
              Try to break the wallet →
            </a>
          </div>
        </div>
      </section>

      <section className="wrap section" id="bench-teaser">
        <div className="section-head">
          <h2 className="section-title">
            <span className="num">→</span>The research question behind the lab
          </h2>
          <a className="section-link" href="#/bench">
            RattleBench →
          </a>
        </div>
        <p className="muted" style={{ maxWidth: 720, marginTop: -4 }}>
          How reliably can AI coding agents produce formally verified software against fixed specifications?
          RattleBench ships five benchmark tasks with immutable specifications, reference implementations,
          proof requirements and a reproducible harness. Specifications are hashed so an agent cannot weaken
          them. No leaderboard is published until real agent runs exist.
        </p>
      </section>

      <section className="wrap section">
        <div className="section-head">
          <h2 className="section-title">
            <span className="num">→</span>What a verdict does — and does not — guarantee
          </h2>
          <a className="section-link" href="#/how">
            Read the full method →
          </a>
        </div>
        <div className="steps3">
          <div className="stepcard">
            <h3>Guaranteed (for a proved build)</h3>
            <p style={{ marginBottom: 0 }}>
              Assuming the trusted base is correct — the AnTT kernel, the front end, the library contracts,
              the machine model and the compiler executable — every run of a verified executable has no
              undefined behavior for any input and thread schedule, and meets <code>main</code>'s contract.
            </p>
          </div>
          <div className="stepcard">
            <h3>Not guaranteed</h3>
            <p style={{ marginBottom: 0 }}>
              A verified program can still abort from stack or heap exhaustion. Nothing is proved about
              time, memory use, liveness of I/O, or side channels. A contract can be weaker than you meant.
              Rattle and AnTT are research previews with known holes, and the <code>rattle</code> binary
              itself is not verified.
            </p>
          </div>
          <div className="stepcard">
            <h3>On this site</h3>
            <p style={{ marginBottom: 0 }}>
              Browser simulations (tests, wallet) are labelled as simulations. Verification results are
              recorded, not live: each is a real <code>rattle-run</code> at commit{" "}
              <span className="mono">{meta.rattle_commit.slice(0, 8)}</span>. No result is estimated or
              fabricated. If a proof failed, we say the obligation is open — not that we found a bug.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
