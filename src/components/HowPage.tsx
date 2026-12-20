import type { Dataset } from "../lib/types";

type Props = { data: Dataset; repoUrl: string };

export function HowPage({ data, repoUrl }: Props) {
  const m = data.meta;
  return (
    <main className="wrap">
      <article className="prose">
        <div className="eyebrow">
          <span className="dot" />
          Method, reproducibility, limits
        </div>
        <h1>How the results on this site were produced</h1>
        <p className="lead">
          RattleLab is an independent, unofficial project. Nothing on this site is a live compiler run in your
          browser: every verification result is a recorded run of the real Rattle compiler, pinned to one
          upstream commit. Browser-side simulations (conventional tests and the wallet) are labelled as such.
        </p>

        <h2>1. What Rattle is</h2>
        <p>
          <a href="https://github.com/anthropics/rattle" target="_blank" rel="noreferrer">
            Rattle
          </a>{" "}
          is a Rust-like, dependently typed programming language published by Anthropic on 17 December 2026
          as a research preview (Apache-2.0). Functions carry <code>requires</code> and <code>ensures</code>{" "}
          contracts written in <strong>AnTT</strong>, a cubical proof assistant. The compiler lifts contracts
          into proof obligations over its MIR, discharges routine ones with a tactic, and refuses a proved
          build unless every goal is closed. Proofs are checked by AnTT's kernel.
        </p>
        <p>
          What a verdict claims, from the upstream threat model: assuming the trusted base is correct, every
          run of a verified executable has no undefined behavior for any input and any thread schedule, meets{" "}
          <code>main</code>'s contract, and terminates if <code>main</code> is total. Verified programs can
          still abort on stack or heap exhaustion; nothing is proved about time, memory, liveness of I/O, or
          side channels. Rattle's front end, the machine model, AnTT itself and the <code>rattle</code>{" "}
          executable are trusted, not verified, and the preview has known holes.
        </p>

        <h2>2. The pinned toolchain</h2>
        <table className="bench-table">
          <tbody>
            <tr>
              <th style={{ width: 220 }}>Upstream commit</th>
              <td className="mono">{m.rattle_commit}</td>
            </tr>
            <tr>
              <th>Commit date</th>
              <td>{m.rattle_commit_date}</td>
            </tr>
            <tr>
              <th>Compiler binary SHA-256</th>
              <td className="mono" style={{ overflowWrap: "anywhere" }}>
                {m.compiler_sha256}
              </td>
            </tr>
            <tr>
              <th>Release archive SHA-256</th>
              <td className="mono" style={{ overflowWrap: "anywhere" }}>
                {m.archive_sha256}
              </td>
            </tr>
            <tr>
              <th>AnTT proof checker</th>
              <td>{m.antt_built_from}</td>
            </tr>
            <tr>
              <th>Results recorded</th>
              <td>{m.verified_on}</td>
            </tr>
          </tbody>
        </table>
        <div className="callout warn">
          <b>Provenance, stated plainly.</b> Upstream ships source only; bootstrapping the compiler from source
          takes 4–6 hours on x86-64 Linux with 32 GiB of memory. This build environment was an Apple Silicon
          macOS machine (16 GiB, arm64), so the compiler could not be bootstrapped here. The recorded runs use
          the community release <code>mikamika06/rattleup</code>, tag <code>rattle-3237c1496</code>, whose
          compiler binary is built from the exact upstream commit above and whose SHA-256 we verified against
          the published checksum. That binary was executed inside an emulated x86-64 Linux VM. We also built
          AnTT from the same upstream commit from source on arm64 as an independent proof checker. Nothing
          here is a substitute for building the compiler yourself from upstream if you need a trusted
          toolchain. The exact commands are in the repository's <code>pipeline/</code> and <code>docs/</code>.
        </div>

        <h2>3. Three kinds of claims on this site</h2>
        <div className="steps3">
          <div className="stepcard">
            <h3>Recorded verification</h3>
            <p style={{ marginBottom: 0 }}>
              <code>rattle-run --proved</code> output, exit code and timing captured verbatim from the pinned
              compiler. Includes compiler messages, open goals and the concrete counterexample values the
              compiler prints. This is the only source of "Verified" badges.
            </p>
          </div>
          <div className="stepcard">
            <h3>Conventional tests</h3>
            <p style={{ marginBottom: 0 }}>
              The test suites in the example crates are real Rattle code, compiled and run (unproved) by the
              compiler. The <em>Check this input</em> and <em>Run tests</em> controls re-evaluate the same
              integer semantics in your browser so you can experiment. They are simulations of the source,
              not the compiler.
            </p>
          </div>
          <div className="stepcard">
            <h3>Browser simulation</h3>
            <p style={{ marginBottom: 0 }}>
              The $100 agent wallet simulates the state machine whose arithmetic functions are proved in{" "}
              <code>examples/agent-wallet</code>. Invariant checks run in your browser on the simulated state.
              The full wallet (holds, refunds, delegation) is not proved end-to-end in Rattle, and we do not
              claim that it is.
            </p>
          </div>
        </div>

        <h2>4. How each verdict was recorded</h2>
        <p>For every example the pipeline runs, against the pinned compiler:</p>
        <div className="codeblock">
          <div className="cb-head">
            <span>pipeline</span>
            <span>reproducible</span>
          </div>
          <pre>{`# fixed implementation: must be verified (exit 0)
rattle-run --proved examples/<id>/fixed

# broken implementation: unproved build compiles and runs tests (passing)
rattle-run --unproved examples/<id>/broken

# broken implementation: proved build must fail, printing open goals
rattle-run --proved examples/<id>/broken`}</pre>
        </div>
        <p>
          The generated data file on the site is produced from those logs by{" "}
          <code>pipeline/generate.mjs</code>; no number, output line or exit code is typed by hand. The
          repository's CI re-runs the generator and checks that the committed generated data matches the
          logs. See <code>docs/REPRODUCIBILITY.md</code> for running your own toolchain from upstream source.
        </p>

        <h2>5. Reading the status labels</h2>
        <ul>
          <li>
            <b>Verified</b> — the recorded proved build exited 0 and emitted a verdict. The properties listed
            are the ones stated in the contracts and printout for that crate.
          </li>
          <li>
            <b>Proof failed / open goal</b> — the compiler could not discharge an obligation. This is
            <em> not</em> by itself a claim that a bug was found: the goal may simply be unproved. Where a
            concrete input violates the contract, we show it separately as a counterexample and say where it
            came from (compiler model, unproved run, or simulation).
          </li>
          <li>
            <b>Counterexample</b> — a specific input with expected and observed values. For the overflow
            example the values are the ones printed by the compiler itself when the goal failed.
          </li>
          <li>
            <b>Compiler error</b> — a parse or type error before proving; not a counterexample.
          </li>
        </ul>

        <h2>6. What remains unproved, generally</h2>
        <ul>
          <li>
            Every example's <code>main</code> is <code>#[unconfined]</code> because it prints test results, so
            there is no whole-program functional claim about <code>main</code>; the contract on the example's
            core function is what is proved.
          </li>
          <li>
            The standard library's proofs and the compiler's recorded library artifacts come from the release
            archive and are taken on trust (upstream documents this).
          </li>
          <li>
            The specifications themselves are short and written by us. A contract can be weaker than a reader
            expects; the "What is proved" panel states the exact clauses.
          </li>
          <li>
            Rattle is a research preview that is not security audited and not maintained. Do not use it for
            production or untrusted code.
          </li>
        </ul>

        <h2>7. Attribution</h2>
        <p>
          Rattle and AnTT are Copyright 2026 Anthropic PBC, Apache-2.0. Example crates adapt patterns from the
          upstream guide and test suite; source files carry a note where they do. The <code>rattleup</code>{" "}
          release is by mikamika06 and is unofficial. RattleLab is not affiliated with Anthropic. The site is
          deployed on AFT:{" "}
          <a href="https://aft.page" target="_blank" rel="noreferrer">
            Built with AFT
          </a>
          . Code and pipeline:{" "}
          <a href={repoUrl} target="_blank" rel="noreferrer">
            {repoUrl.replace(/^https?:\/\//, "")}
          </a>
          .
        </p>
      </article>
    </main>
  );
}
