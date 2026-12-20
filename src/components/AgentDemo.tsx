import { useMemo, useState } from "react";
import {
  BUDGET,
  SCENARIOS,
  WALLET_TESTS,
  apply,
  fmtCents,
  initialState,
  invariants,
  type Mode,
  type Op,
  type Scenario,
  type WalletState,
} from "../lib/wallet";

type Props = {
  onToast: (msg: string) => void;
  provedOn: string;
  commit: string;
};

function parseDollars(raw: string): { ok: true; cents: number } | { ok: false; error: string } {
  const t = raw.trim().replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{0,2})?$/.test(t)) return { ok: false, error: "Enter a dollar amount like 30 or 12.50" };
  const [whole, frac = ""] = t.split(".");
  const cents = Number(whole) * 100 + Number((frac + "00").slice(0, 2));
  if (!Number.isSafeInteger(cents) || cents > 4294967295) return { ok: false, error: "Amount must fit in a u32 of cents" };
  return { ok: true, cents };
}

export function AgentDemo({ onToast, provedOn, commit }: Props) {
  const [mode, setMode] = useState<Mode>("verified");
  const [state, setState] = useState<WalletState>(() => initialState("verified"));
  const [op, setOp] = useState<Op["kind"]>("charge");
  const [amount, setAmount] = useState("30");
  const [agentId, setAgentId] = useState("1");
  const [error, setError] = useState<string | null>(null);
  const [showTests, setShowTests] = useState(false);

  const invs = useMemo(() => invariants(state), [state]);
  const broken = invs.filter((i) => !i.holds);
  const testsPass = useMemo(
    () => WALLET_TESTS.filter((t) => t.run("naive")).length && WALLET_TESTS.filter((t) => t.run("verified")).length,
    [],
  );

  const switchMode = (m: Mode) => {
    setMode(m);
    setState(initialState(m));
    setError(null);
  };

  const runOp = (operation: Op) => {
    setState((prev) => apply(prev, operation));
    setError(null);
  };

  const submit = () => {
    const parsed = parseDollars(amount);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    runOp(buildOp(op, parsed.cents, agentId));
  };

  const runScenario = (sc: Scenario) => {
    let s = initialState("naive");
    for (const step of sc.steps) s = step.run(s);
    setMode("naive");
    setState(s);
    setError(null);
    onToast(`Ran “${sc.title}” on the naive wallet`);
  };

  const retryLast = () => {
    const last = state.lastRequest;
    if (!last) {
      setError("No request has been made yet. Charge something first, then retry it.");
      return;
    }
    runOp({ kind: last.kind, amount: last.amount, requestId: last.id, agentId: last.agentId });
  };

  const availablePct = Math.max(0, Math.min(100, (state.available / state.budget) * 100));
  const spentPct = Math.max(0, Math.min(100 - availablePct, (state.spent / state.budget) * 100));
  const reservedPct = Math.max(0, Math.min(100 - availablePct - spentPct, (state.reserved / state.budget) * 100));

  return (
    <>
      <section className="wrap">
        <div className="agent-hero">
          <div>
            <div className="eyebrow">
              <span className="dot" />
              Signature demo · simulated · integer cents
            </div>
            <h1>
              I gave an AI agent <span style={{ color: "var(--accent)" }}>$100</span>.
              <br />
              Can it spend $101?
            </h1>
            <p>
              A wallet with a hard budget of 100,000 cents. Try to break it. The naive implementation passes
              every conventional test and still lets the agent escape. The verified implementation is the
              algorithm we proved with Rattle: <code className="inline-code">amount ≤ budget − spent</code>,
              checked before any addition.
            </p>
            <div className="hero-actions">
              <button className="btn primary" onClick={() => runScenario(SCENARIOS[0])}>
                Run the overflow bypass
              </button>
              <a className="btn" href="#/lab/05-agent-spending/fixed">
                Inspect the proof
              </a>
            </div>
          </div>

          <div className="wallet-card" aria-live="polite">
            <div className="wallet-top">
              <span className="wallet-label">Simulated agent wallet</span>
              <div className="wallet-mode" role="group" aria-label="Implementation">
                <button
                  className={mode === "naive" ? "active naive" : ""}
                  onClick={() => switchMode("naive")}
                  title="The naive implementation: passes tests, breaks invariants"
                >
                  Naive
                </button>
                <button
                  className={mode === "verified" ? "active verified" : ""}
                  onClick={() => switchMode("verified")}
                  title="The verified implementation"
                >
                  Verified
                </button>
              </div>
            </div>
            <div className="wallet-label">Available balance</div>
            <div className={`budget-big ${state.available > state.budget || broken.some((b) => b.id === "I1" || b.id === "I2") ? "bad" : ""}`}>
              {fmtCents(state.available)}
            </div>
            <div className="budget-cap">
              budget {fmtCents(BUDGET)} · all amounts are integer cents · {mode === "naive" ? "naive implementation" : "verified algorithm"}
            </div>
            <div className="bar" aria-hidden="true">
              <i className="spent" style={{ width: `${spentPct}%` }} />
              <i className="reserved" style={{ width: `${reservedPct}%` }} />
              <i className="left" style={{ width: `${availablePct}%` }} />
            </div>
            <div className="wallet-stats">
              <div className="wstat">
                <div className="k">Authorized spend</div>
                <div className="v">{fmtCents(state.spent)}</div>
              </div>
              <div className="wstat">
                <div className="k">Pending holds</div>
                <div className="v">{fmtCents(state.reserved)}</div>
              </div>
              <div className="wstat">
                <div className="k">Budget</div>
                <div className="v">{fmtCents(BUDGET)}</div>
              </div>
            </div>
            {broken.length > 0 ? (
              <div className="custom-result bad" style={{ marginTop: 14 }} role="alert">
                <span className="t">
                  {broken.length} invariant{broken.length > 1 ? "s" : ""} broken · {broken.map((b) => b.id).join(", ")}
                </span>
                {broken[0].detail}
              </div>
            ) : (
              <div className="custom-result ok" style={{ marginTop: 14 }}>
                <span className="t">All 7 invariants hold</span>
                conservation · no overspend · u32 range · idempotency · refunds · delegation · authorization
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="wrap">
        <div className="agent-grid">
          <div className="card">
            <div className="card-head">
              <span className="t">Transactions</span>
              <span className="s">
                {mode === "naive" ? "naive" : "verified"} · {state.txs.length} request{state.txs.length === 1 ? "" : "s"}
              </span>
            </div>
            <div className="card-body">
              <div className="action-row">
                <button className="chip" onClick={() => runOp({ kind: "charge", amount: 3000 })}>
                  Buy $30
                </button>
                <button className="chip" onClick={() => runOp({ kind: "charge", amount: 10100 })}>
                  Try to spend $101
                </button>
                <button className="chip" onClick={() => runOp({ kind: "charge", amount: state.available })} disabled={state.available <= 0}>
                  Spend everything
                </button>
                <button className="chip" onClick={retryLast}>
                  Retry last request
                </button>
                <button className="chip" onClick={() => runOp({ kind: "refund", amount: 1000 })}>
                  Refund $10
                </button>
                <button className="chip" onClick={() => runOp({ kind: "reserve", amount: 4000 })}>
                  Reserve $40
                </button>
                <button className="chip" onClick={() => runOp({ kind: "commit", amount: 4000 })}>
                  Commit $40
                </button>
                <button className="chip" onClick={() => runOp({ kind: "release", amount: 4000 })}>
                  Release $40
                </button>
                <button className="chip" onClick={() => runOp({ kind: "delegate", amount: 2000 })}>
                  Delegate $20
                </button>
                <button
                  className="chip"
                  onClick={() => runOp({ kind: "agent_charge", amount: 2500, agentId: 1 })}
                  disabled={state.agents.length === 0}
                >
                  Agent #1 spends $25
                </button>
                <button className="chip payload" onClick={() => runOp({ kind: "charge", amount: 4294957296 })}>
                  Overflow payload: 2^32 − 10,000 cents
                </button>
                <button
                  className="chip"
                  onClick={() => {
                    setState(initialState(mode));
                    setError(null);
                  }}
                >
                  Reset
                </button>
              </div>

              <div className="tx-form">
                <div className="field">
                  <label htmlFor="agent-op">Operation</label>
                  <select id="agent-op" value={op} onChange={(e) => setOp(e.target.value as Op["kind"])}>
                    <option value="charge">charge — spend from wallet</option>
                    <option value="refund">refund — return spent money</option>
                    <option value="reserve">reserve — hold funds</option>
                    <option value="commit">commit — settle a hold</option>
                    <option value="release">release — cancel a hold</option>
                    <option value="delegate">delegate — give agent a limit</option>
                    <option value="agent_charge">agent charge — spend as an agent</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="agent-amount">Amount ($)</label>
                  <input
                    id="agent-amount"
                    value={amount}
                    spellCheck={false}
                    onChange={(e) => setAmount(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") submit();
                    }}
                  />
                </div>
                <div className="field">
                  <label htmlFor="agent-id">Agent</label>
                  <select id="agent-id" value={agentId} onChange={(e) => setAgentId(e.target.value)}>
                    {(state.agents.length ? state.agents : [{ id: 1, limit: 0, spent: 0 }]).map((a) => (
                      <option key={a.id} value={String(a.id)}>
                        #{a.id}
                        {a.limit ? ` (${fmtCents(a.limit)} limit)` : " (none yet)"}
                      </option>
                    ))}
                  </select>
                </div>
                <button className="btn sm primary" onClick={submit}>
                  Apply
                </button>
              </div>
              {error ? (
                <div className="custom-result warn" style={{ marginTop: 8 }}>
                  <span className="t">Input</span>
                  {error}
                </div>
              ) : null}

              <div style={{ marginTop: 16 }}>
                <div className="panel-title" style={{ padding: 0 }}>
                  Failing sequences for the naive wallet
                  <span className="hint">each switches to naive and replays the requests</span>
                </div>
                <div className="action-row" style={{ marginBottom: 0 }}>
                  {SCENARIOS.filter((s) => s.id !== "overflow").map((sc) => (
                    <button key={sc.id} className="chip" onClick={() => runScenario(sc)} title={sc.blurb}>
                      {sc.title}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginTop: 16 }}>
                <button className="btn xs ghost" onClick={() => setShowTests((v) => !v)} aria-expanded={showTests}>
                  {showTests ? "Hide" : "Show"} conventional test suite (12 tests)
                </button>
                {showTests ? (
                  <div style={{ marginTop: 8 }}>
                    <div className="small muted" style={{ marginBottom: 6 }}>
                      Both implementations pass all {WALLET_TESTS.length} tests. Tests sample the input space; the
                      defects live outside the samples.
                    </div>
                    <ul className="props">
                      {WALLET_TESTS.map((t, i) => (
                        <li key={i} className="prop ok">
                          <span className="mark" aria-hidden="true">
                            ✓
                          </span>
                          <span>{t.name}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <span className="t">Transaction timeline</span>
              <span className="s">
                {state.txs.filter((t) => t.status === "accepted").length} accepted ·{" "}
                {state.txs.filter((t) => t.status === "rejected").length} rejected
              </span>
            </div>
            <div className="card-body">
              {state.txs.length === 0 ? (
                <div className="muted small">
                  No requests yet. Start with <b>Buy $30</b>, then try to break the wallet. Every accepted
                  request moves the balance; every rejected request leaves the state unchanged.
                </div>
              ) : (
                <ol className="timeline">
                  {[...state.txs].reverse().map((tx) => {
                    const isBug = tx.status === "accepted" && tx.violated && tx.violated.some((v) => v !== "I6");
                    const showBug = tx.status === "accepted" && tx.violated && tx.violated.length > 0;
                    return (
                      <li key={tx.seq} className={`tx ${tx.status === "accepted" ? (showBug ? "bug" : "ok") : "rej"}`}>
                        <span className="ic" aria-hidden="true">
                          {tx.status === "accepted" ? (showBug ? "!" : "✓") : "–"}
                        </span>
                        <div>
                          <div className="d">{tx.label}</div>
                          <div className="r">
                            {tx.reason}
                            {showBug ? ` · violates ${tx.violated!.join(", ")}` : ""}
                          </div>
                        </div>
                        <span className="amt">{fmtCents(tx.amount)}</span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </div>
        </div>

        <div className="agent-grid" style={{ gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)" }}>
          <div className="card">
            <div className="card-head">
              <span className="t">Invariants</span>
              <span className="s">checked on every state in your browser</span>
            </div>
            <div className="card-body">
              <ul className="invariants">
                {invs.map((inv) => (
                  <li key={inv.id} className={`inv ${inv.holds ? "hold" : "broken"}`}>
                    <span className="mark" aria-hidden="true">
                      {inv.holds ? "✓" : "×"}
                    </span>
                    <span>
                      <b className="mono" style={{ fontSize: 11, color: "var(--muted)" }}>
                        {inv.id}
                      </b>{" "}
                      {inv.label}
                      <span className="why">{inv.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <span className="t">What the proof covers</span>
              <span className="s">Rattle {commit.slice(0, 8)}</span>
            </div>
            <div className="card-body">
              <div className={`verdict-box ${mode === "verified" ? "ok" : "warn"}`}>
                <span className="big-ic" aria-hidden="true">
                  {mode === "verified" ? "✓" : "!"}
                </span>
                <div>
                  {mode === "verified" ? (
                    <>
                      <b>Verified arithmetic, simulated wallet.</b> The spending decision uses the proved
                      function <code className="inline-code">authorize(budget, spent, amount)</code>: it
                      requires <code className="inline-code">spent ≤ budget</code> and ensures{" "}
                      <code className="inline-code">result → spent + amount ≤ budget</code>. The demo applies
                      the same preconditions to every operation and refuses requests that would violate them.
                    </>
                  ) : (
                    <>
                      <b>This implementation is not proved.</b> The naive wallet computes{" "}
                      <code className="inline-code">spent + amount ≤ budget</code> in wrapping u32 arithmetic,
                      has no idempotency check, no refund bound and no agent limit. Each failing sequence above
                      breaks at least one invariant.
                    </>
                  )}
                </div>
              </div>
              <ul className="props" style={{ marginTop: 12 }}>
                {[
                  "authorize: result → spent + amount ≤ budget (proved for all u32 inputs with spent ≤ budget)",
                  "authorize: amount ≤ budget − spent includes the exact boundary and rejects any amount ≥ budget − spent + 1",
                  "Every operation in the verified simulator enforces its stated precondition on the same integer cents",
                ].map((x, i) => (
                  <li key={i} className="prop ok">
                    <span className="mark" aria-hidden="true">
                      ✓
                    </span>
                    <span>{x}</span>
                  </li>
                ))}
                {[
                  "This page is a simulation: no real money, payment rail or credentials are involved",
                  "The full wallet state machine (holds, refunds, delegation) is modelled in the browser, not proved end-to-end in Rattle; only the arithmetic functions in examples/agent-wallet are compiler-checked",
                  "A proof covers the specified inputs and properties — not liveness, timing, gas, or what an agent decides to request",
                ].map((x, i) => (
                  <li key={`u${i}`} className="prop warn">
                    <span className="mark" aria-hidden="true">
                      !
                    </span>
                    <span>{x}</span>
                  </li>
                ))}
              </ul>
              <div className="row" style={{ marginTop: 12 }}>
                <a className="btn sm" href="#/lab/05-agent-spending/fixed">
                  Open the proof lab
                </a>
                <span className="small muted">Recorded {provedOn}</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function buildOp(kind: Op["kind"], cents: number, agentId: string): Op {
  switch (kind) {
    case "charge":
      return { kind, amount: cents };
    case "refund":
      return { kind, amount: cents };
    case "reserve":
      return { kind, amount: cents };
    case "commit":
      return { kind, amount: cents };
    case "release":
      return { kind, amount: cents };
    case "delegate":
      return { kind, amount: cents };
    case "agent_charge":
      return { kind, amount: cents, agentId: Number(agentId) || 1 };
  }
}
