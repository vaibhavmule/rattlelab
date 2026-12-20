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
              Five small programs that pass their tests but fail{" "}
              <strong>Rattle</strong>'s proof checker. Break them, fix them, see why.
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
              recorded run · rattle-run
            </div>
            <div className="hero-card-body">
              <div className="cmd">rattle-run --proved examples/05-agent-spending/fixed</div>
              <div className="ok">
                {fixedRun
                  ? `✓ verdict · exit ${fixedRun.exit_code} · ${fixedRun.elapsed_s != null ? `${fixedRun.elapsed_s}s · ` : ""}${fixedRun.stdout.trim().split("\n")[0] ?? ""}`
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
            <p>Contracts sit on the function. They are checked, never run.</p>
            <pre>{`#[total]
pub fn authorize(budget: u32, spent: u32, amount: u32) -> bool
    requires { spent ≤ budget }
    ensures  { result ≡ true → spent + amount ≤ budget }`}</pre>
          </div>
          <div className="stepcard">
            <div className="n">02 · OBLIGATIONS</div>
            <h3>Turn the contract into goals</h3>
            <p>Overflow, bounds and postconditions become goals to discharge.</p>
            <pre>{`-- proofs/Lib.antt
pub from Rattle.core.specs.Lemmas.Auto use auto as default_tactic

-- when the tactic stops, the compiler prints:
--   goal returns, line 9 : result ≡ a + b
--   and the facts you may use`}</pre>
          </div>
          <div className="stepcard">
            <div className="n">03 · VERDICT</div>
            <h3>Keep the binary only if it checks</h3>
            <p>One open goal and the proved build fails.</p>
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
            <p>The naive wallet passes all 12 tests. Then it overspends.</p>
          </div>
          <div>
            <a className="btn primary" href="#/agent">
              Try to break the wallet →
            </a>
          </div>
        </div>
      </section>


      <section className="wrap section">
        <div className="section-head">
          <h2 className="section-title">
            <span className="num">→</span>What a proof does and doesn’t promise
          </h2>
          <a className="section-link" href="#/how">
            Read the full method →
          </a>
        </div>
        <div className="steps3">
          <div className="stepcard">
            <h3>Promised</h3>
            <p style={{ marginBottom: 0 }}>No undefined behavior, and the contract holds for every input — assuming the trusted base.</p>
          </div>
          <div className="stepcard">
            <h3>Not promised</h3>
            <p style={{ marginBottom: 0 }}>Running out of stack, timing, side channels, or a contract weaker than you meant.</p>
          </div>
          <div className="stepcard">
            <h3>On this site</h3>
            <p style={{ marginBottom: 0 }}>
              Verdicts are recorded runs at commit <span className="mono">{meta.rattle_commit.slice(0, 8)}</span>, not
              live. Tests and the wallet run in your browser.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
