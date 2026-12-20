import type { BenchTask } from "../lib/types";

type Props = { tasks: BenchTask[]; commit: string; repoUrl: string };

export function BenchPage({ tasks, commit, repoUrl }: Props) {
  return (
    <main className="wrap">
      <article className="prose" style={{ maxWidth: 900 }}>
        <div className="eyebrow">
          <span className="dot" />
          RattleBench · research foundation
        </div>
        <h1>How reliably can AI coding agents produce formally verified software against fixed specifications?</h1>
        <p className="lead">
          RattleBench is a small, reproducible benchmark of Rattle tasks. Each task has an immutable
          specification, a reference implementation verified with the real compiler, conventional tests and a
          harness that refuses submissions which tamper with the specification.
        </p>

        <div className="callout warn">
          <b>Status: framework and verified references only — no agent results yet.</b> This build environment
          had no authorized model API access, so no multi-model evaluation was run. We publish the benchmark
          and its reference verification results; we do not publish a leaderboard, estimates or placeholder
          scores.
        </div>

        <h2>Tasks</h2>
        <table className="bench-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Task</th>
              <th>Contract (ensures)</th>
              <th>Difficulty</th>
              <th>Reference verdict</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((t) => (
              <tr key={t.id}>
                <td className="mono">{t.id}</td>
                <td>
                  <b>{t.title}</b>
                  <div className="small muted" style={{ marginTop: 2 }}>
                    {t.summary}
                  </div>
                </td>
                <td className="mono" style={{ fontSize: 11.5, whiteSpace: "pre-wrap" }}>
                  {t.ensures.join("\n")}
                </td>
                <td>{t.difficulty}</td>
                <td>
                  {t.reference_verdict === "verified" ? (
                    <span className="pill ok">verified</span>
                  ) : (
                    <span className="pill neutral">{t.reference_verdict}</span>
                  )}
                  <div className="small muted mono" style={{ marginTop: 4 }}>
                    {t.spec_sha256.slice(0, 12)}…
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2>What each task fixes</h2>
        <ul>
          <li>The exact contract clauses and any specification vocabulary (hashed in <code>task.json</code>).</li>
          <li>Conventional tests that the implementation must also pass.</li>
          <li>Proof requirements: <code>rattle-run --proved</code> must exit 0 on the submitted crate.</li>
          <li>The verification command and the pinned compiler ({commit.slice(0, 8)}).</li>
        </ul>

        <h2>What is recorded per attempt</h2>
        <div className="codeblock">
          <div className="cb-head">
            <span>bench/harness/bench.mjs</span>
            <span>record schema</span>
          </div>
          <pre>{`{
  "task_id": "03-transfer",
  "model": null, "agent": null, "run_id": null, "attempt": null,
  "spec_hash_ok": true,
  "compile_ok": true,
  "proof_ok": true,
  "tests_ok": true,
  "tokens_in": null, "tokens_out": null,
  "wall_clock_s": null, "human_interventions": 0,
  "failure_class": "passed"
}`}</pre>
        </div>
        <p>
          Null means the value was not supplied; the harness refuses to backfill it with an estimate. Failure
          classes are <code>spec_tampered</code>, <code>compile_error</code>, <code>proof_open</code>,{" "}
          <code>tests_failed</code>, <code>timeout</code> and <code>passed</code>. A submission that changes an
          immutable file, weakens a contract, adds <code>requires</code>, adds axioms or sets{" "}
          <code>proved = False</code> is classified as <code>spec_tampered</code>.
        </p>

        <h2>Run it yourself</h2>
        <div className="codeblock">
          <div className="cb-head">
            <span>shell</span>
            <span>needs the pinned Rattle toolchain</span>
          </div>
          <pre>{`git clone ${repoUrl}
cd rattlelab/bench
node harness/bench.mjs check-specs
node harness/bench.mjs list
RATTLE_RUN=/path/to/rattle-run node harness/bench.mjs record \\
  --task 05-agent-spending --submission /path/to/submission \\
  --model your-model --agent your-agent --run-id run-001 --attempt 1 \\
  --tokens-in 1234 --tokens-out 567 --wall-clock-s 42
node harness/bench.mjs results`}</pre>
        </div>

        <h2>Limits, honestly</h2>
        <ul>
          <li>Five small tasks (one or two functions each). This measures contract-level verification skill, not large-system engineering.</li>
          <li>
            Reference implementations use the compiler's default tactic. A task may be passable by a proof that
            differs from the reference; grading is by the contract and the verdict, not by proof text.
          </li>
          <li>Rattle is a research preview; results are tied to the pinned commit and its trusted base.</li>
          <li>No results are published until they come from an actual run with a raw transcript.</li>
        </ul>

        <div className="callout">
          Task definitions, hashes, reference crates and reference outputs are in{" "}
          <code>bench/tasks/</code> in the <a href={repoUrl} target="_blank" rel="noreferrer">repository</a>.
        </div>
      </article>
    </main>
  );
}
