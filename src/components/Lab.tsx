import { useEffect, useMemo, useState } from "react";
import type { Dataset, ExampleData, Variant } from "../lib/types";
import type { CustomInputs } from "../lib/models";
import { defaultInputs, evaluateCustom } from "../lib/models";
import { CodeEditor } from "./CodeEditor";
import { shareUrl } from "../lib/router";

type Props = {
  data: Dataset;
  exampleId: string;
  variant: Variant;
  dataset: Record<string, Record<string, string>>;
  onSelect: (exampleId: string, variant: Variant) => void;
  onToast: (msg: string) => void;
};

const CONTROL_FIELDS: Record<string, { key: string; label: string; width?: string }[]> = {
  "01-overflow": [
    { key: "a", label: "a (u8)", width: "w84" },
    { key: "b", label: "b (u8)", width: "w84" },
  ],
  "02-bounds": [
    { key: "xs", label: "array xs (u8, comma separated)", width: "w110" },
    { key: "i", label: "index i", width: "w60" },
  ],
  "03-bank": [
    { key: "from", label: "from (cents)", width: "w110" },
    { key: "to", label: "to (cents)", width: "w110" },
    { key: "cents", label: "transfer (cents)", width: "w110" },
  ],
  "04-tickets": [
    { key: "capacity", label: "capacity", width: "w84" },
    { key: "sold", label: "sold", width: "w84" },
    { key: "requested", label: "requested", width: "w84" },
  ],
  "05-agent-spending": [
    { key: "budget", label: "budget (cents)", width: "w110" },
    { key: "spent", label: "spent (cents)", width: "w110" },
    { key: "amount", label: "amount (cents)", width: "w110" },
  ],
};

function statusFor(example: ExampleData, variant: Variant) {
  const runs = example.runs.filter((r) => r.variant === variant);
  const proved = runs.find((r) => r.mode === "proved");
  if (variant === "fixed") {
    if (proved && proved.status === "verified") {
      return {
        tone: "ok" as const,
        pill: "Verified",
        title: "Every proof obligation discharged — the contract is proved.",
        desc: `Rattle compiled the crate with proofs enabled and emitted a verdict. The recorded run exited with code ${proved.exit_code}.`,
      };
    }
    if (proved && proved.status === "compiler_error") {
      return {
        tone: "bad" as const,
        pill: "Compiler error",
        title: "The compiler rejected this crate.",
        desc: "This is a compile-time error, not a counterexample. See the recorded compiler output below.",
      };
    }
    return {
      tone: "warn" as const,
      pill: "Recorded result missing",
      title: "No verified run is recorded for this example.",
      desc: "The repository pipeline records every result by running the compiler; no result is fabricated.",
    };
  }
  if (proved && proved.status === "proof_failed") {
    return {
      tone: "warn" as const,
      pill: "Proof failed",
      title: "The contract is not proved. A concrete counterexample exists.",
      desc: "The conventional tests pass for the sampled inputs, but the proof obligations are not discharged. The counterexample below shows a specific input where the contract is false.",
    };
  }
  if (proved && proved.status === "compiler_error") {
    return {
      tone: "bad" as const,
      pill: "Compiler error",
      title: "The compiler rejected this crate before proving.",
      desc: "A syntax or type error is not a counterexample. See the recorded compiler output.",
    };
  }
  return {
    tone: "warn" as const,
    pill: "Proof not run",
    title: "No proved run is recorded for this variant.",
    desc: "The unproved build compiles and runs the conventional tests, but no proof verdict exists.",
  };
}

export function Lab({ data, exampleId, variant, dataset, onSelect, onToast }: Props) {
  const examples = data.examples;
  const example = examples.find((e) => e.id === exampleId) ?? examples[0];
  const [fileIdx, setFileIdx] = useState(0);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [inputs, setInputs] = useState<CustomInputs>(() => defaultInputs(example.id, variant));
  const [outcome, setOutcome] = useState<ReturnType<typeof evaluateCustom> | null>(null);
  const [testStamp, setTestStamp] = useState<number | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.closest("input, textarea, select, [contenteditable='true'], .cm-editor"))) return;
      const n = Number(e.key);
      if (n >= 1 && n <= data.examples.length) {
        onSelect(data.examples[n - 1].id, variant);
      } else if (e.key === "b" || e.key === "f") {
        onSelect(exampleId, e.key === "b" ? "broken" : "fixed");
      } else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [data.examples, exampleId, variant, onSelect]);

  useEffect(() => {
    setFileIdx(0);
    setEdits({});
    setInputs(defaultInputs(example.id, variant));
    setOutcome(null);
    setTestStamp(null);
  }, [example.id, variant]);

  const file = example.files[Math.min(fileIdx, example.files.length - 1)];
  const source = file ? file[variant] : "";
  const editKey = `${example.id}:${variant}:${file?.path ?? ""}`;
  const currentValue = edits[editKey] ?? source;
  const isEdited = currentValue !== source;

  const status = statusFor(example, variant);
  const properties = example.properties[variant];
  const obligations = example.obligations[variant];
  const tests = example.tests[variant];
  const runs = example.runs.filter((r) => r.variant === variant);
  const fields = CONTROL_FIELDS[example.id] ?? [];

  const passedCount = useMemo(() => tests.filter((t) => t.pass).length, [tests]);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(currentValue);
      onToast("Copied source to clipboard");
    } catch {
      onToast("Clipboard is unavailable in this browser");
    }
  };

  const copyLink = async () => {
    const url = shareUrl(example.id, variant);
    try {
      await navigator.clipboard.writeText(url);
      window.history.replaceState(null, "", `#/lab/${example.id}/${variant}`);
      onToast("Share link copied");
    } catch {
      onToast("Copy failed — use the address bar");
    }
  };

  const downloadZip = async () => {
    const JSZip = (await import("jszip")).default;
    const zip = new JSZip();
    const root = `rattlelab-${example.id}`;
    for (const f of example.files) {
      zip.file(`${root}/fixed/${f.path}`, f.fixed);
      zip.file(`${root}/broken/${f.path}`, f.broken);
    }
    for (const r of example.runs) {
      const dir = r.variant === "fixed" ? "fixed" : "broken";
      zip.file(
        `${root}/recorded/${dir}.${r.mode}.txt`,
        `${r.command}\nexit code: ${r.exit_code}\nelapsed: ${r.elapsed_s ?? "?"}s\n\n${r.stdout}${r.stderr ? "\n--- stderr ---\n" + r.stderr : ""}\n`,
      );
    }
    const meta = data.meta;
    zip.file(
      `${root}/README.md`,
      `# RattleLab example ${example.number} — ${example.title}\n\n${example.problem}\n\n## Reproduce with the real compiler\n\nTested with the Rattle compiler built from upstream commit \`${meta.rattle_commit}\`.\n\n\`\`\`sh\nrattle-run --proved ${example.id}/fixed\nrattle-run --unproved ${example.id}/broken\nrattle-run --proved ${example.id}/broken\n\`\`\`\n\nRecorded on ${meta.verified_on}. See the repository pipeline for the pinned toolchain and verification protocol.\n`,
    );
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${example.id}-rattlelab.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onToast("Downloaded reproducible source bundle");
  };

  const checkInput = () => {
    setOutcome(evaluateCustom(example.id, variant, inputs));
  };

  const rerunTests = () => {
    setTestStamp(Date.now());
  };

  return (
    <div className="lab" id="lab">
      <div className="lab-tabs" role="tablist" aria-label="Examples">
        {examples.map((ex) => (
          <button
            key={ex.id}
            role="tab"
            aria-selected={ex.id === example.id}
            className={`lab-tab ${ex.id === example.id ? "active" : ""}`}
            onClick={() => onSelect(ex.id, variant)}
          >
            <span className="n">{ex.number}</span>
            {ex.title}
          </button>
        ))}
      </div>

      <div className="lab-grid">
        <div className="lab-left">
          <div className="lab-left-head">
            <div className="file-tabs" role="tablist" aria-label="Files">
              {example.files.map((f, i) => (
                <button
                  key={f.path}
                  role="tab"
                  aria-selected={i === Math.min(fileIdx, example.files.length - 1)}
                  className={`file-tab ${i === Math.min(fileIdx, example.files.length - 1) ? "active" : ""}`}
                  onClick={() => setFileIdx(i)}
                  title={f.path}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="lab-left-actions">
              <div className="seg" role="group" aria-label="Implementation variant">
                <button
                  className={variant === "broken" ? "active broken" : ""}
                  onClick={() => onSelect(example.id, "broken")}
                  title="Broken implementation (B)"
                >
                  Broken <kbd>B</kbd>
                </button>
                <button
                  className={variant === "fixed" ? "active fixed" : ""}
                  onClick={() => onSelect(example.id, "fixed")}
                  title="Fixed implementation (F)"
                >
                  Fixed <kbd>F</kbd>
                </button>
              </div>
            </div>
          </div>

          <CodeEditor
            value={currentValue}
            kind={file?.kind ?? "rt"}
            ariaLabel={`${file?.path ?? "source"} editor`}
            onChange={(next) => setEdits((prev) => ({ ...prev, [editKey]: next }))}
          />

          <div className="lab-left-foot">
            {isEdited ? (
              <span className="edited-note">
                Edited locally. Recorded verdicts apply to the unmodified example.
              </span>
            ) : (
              <span className="muted small mono" style={{ marginRight: "auto" }}>
                {file?.path}
              </span>
            )}
            <button className="btn xs" onClick={copyCode}>
              Copy source
            </button>
            <button className="btn xs" onClick={downloadZip}>
              Download .zip
            </button>
            <button className="btn xs" onClick={copyLink}>
              Copy share link
            </button>
          </div>
        </div>

        <div className="lab-right" key={`${example.id}-${variant}`}>
          <div className="status-banner">
            <div className="status-line">
              <span className={`pill ${status.tone}`}>{status.pill}</span>
              <span className="pill rec">
                Recorded · Rattle {data.meta.rattle_commit.slice(0, 8)}
              </span>
            </div>
            <h2 className="status-title">{status.title}</h2>
          </div>

          <div className="panel">
            <h3 className="panel-title">
              {variant === "fixed" ? "What is proved" : "Contract status"}
              <span className="hint">{example.fixedPitch && variant === "fixed" ? "" : ""}</span>
            </h3>
            <ul className="props">
              {properties.map((p, i) => (
                <li key={i} className={`prop ${p.status === "proved" ? "ok" : p.status === "violated" ? "bad" : "warn"}`}>
                  <span className="mark" aria-hidden="true">
                    {p.status === "proved" ? "✓" : p.status === "violated" ? "×" : "?"}
                  </span>
                  <span>
                    {p.statement}
                    {p.note ? <span className="sub">{p.note}</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {variant === "broken" && example.counterexample ? (
            <div className="panel">
              <h3 className="panel-title">
                Concrete counterexample
                <span className="hint">
                  {example.counterexample.source === "compiler-model"
                    ? "values printed by the compiler"
                    : example.counterexample.source === "conventional-run"
                      ? "from running the unproved build"
                      : "browser simulation of the same semantics"}
                </span>
              </h3>
              <div className="custom-result bad">
                <span className="t">{example.counterexample.title}</span>
                {example.counterexample.inputs}
                <div className="m">
                  expected: {example.counterexample.expected}
                  <br />
                  observed: {example.counterexample.observed}
                </div>
              </div>
            </div>
          ) : null}

          <div className="panel">
            <h3 className="panel-title">
              Conventional tests
              <span className="hint">
                {passedCount} / {tests.length} pass · sampled inputs
              </span>
            </h3>
            <table className="test-table">
              <thead>
                <tr>
                  <th>Input</th>
                  <th>Expected</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {tests.map((t, i) => (
                  <tr key={i}>
                    <td>{t.inputs}</td>
                    <td>{t.expected}</td>
                    <td className={t.pass ? "pass" : "fail"}>
                      {t.pass ? "pass" : "FAIL"}
                      {t.observed && t.observed !== t.expected ? ` (${t.observed})` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="controls">
              {fields.map((f) => (
                <div className={`field ${f.width ?? ""}`} key={f.key}>
                  <label htmlFor={`in-${f.key}`}>{f.label}</label>
                  <input
                    id={`in-${f.key}`}
                    value={inputs[f.key] ?? ""}
                    spellCheck={false}
                    onChange={(e) => {
                      setInputs((prev) => ({ ...prev, [f.key]: e.target.value }));
                      setOutcome(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") checkInput();
                    }}
                  />
                </div>
              ))}
              <button className="btn sm primary" onClick={checkInput}>
                Check this input
              </button>
              <button className="btn sm" onClick={rerunTests} title="Re-evaluate the sampled tests in your browser">
                Run tests
              </button>
            </div>

            {testStamp ? (
              <div className="custom-result ok" key={testStamp}>
                <span className="t">
                  {passedCount} / {tests.length} conventional tests pass
                </span> Sampled inputs only — not a proof.
              </div>
            ) : null}

            {outcome ? (
              <div className={`custom-result ${outcome.tone}`} role="status">
                <span className="t">{outcome.title}</span>
                {outcome.detail}
                {outcome.result !== undefined ? (
                  <div className="m">result = {outcome.result}</div>
                ) : null}
              </div>
            ) : null}
          </div>

          <details className="panel more">
            <summary className="panel-title">
              Proof obligations
              <span className="hint">{obligations.length}</span>
            </summary>
            <ul className="obligations">
              {obligations.map((o, i) => (
                <li key={i} className={`obligation ${o.status}`}>
                  <span>{o.name}</span>
                  <span className="st">
                    {o.status === "proved" ? "discharged" : o.status === "open" ? "open" : "not generated"}
                  </span>
                </li>
              ))}
            </ul>
          </details>

          <details className="panel more">
            <summary className="panel-title">What the proof does and doesn’t say</summary>
            <ul className="props">
              {example.whatProved.map((w, i) => (
                <li key={`p-${i}`} className="prop ok">
                  <span className="mark" aria-hidden="true">
                    ✓
                  </span>
                  <span>{w}</span>
                </li>
              ))}
              {example.whatUnproved.map((w, i) => (
                <li key={`u-${i}`} className="prop warn">
                  <span className="mark" aria-hidden="true">
                    !
                  </span>
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          </details>

          <details className="panel more">
            <summary className="panel-title">Recorded compiler output</summary>
            {runs.map((r, i) => (
              <details className="raw" key={i}>
                <summary>
                  <span>
                    {r.mode === "proved" ? "rattle-run --proved" : "rattle-run --unproved"} · exit {r.exit_code}
                    {r.elapsed_s ? ` · ${r.elapsed_s}s` : ""}
                  </span>
                </summary>
                <pre>
                  <span className="raw-cmd">$ {r.command}</span>
                  {r.stdout}
                  {r.stderr ? `\n--- stderr ---\n${r.stderr}` : ""}
                </pre>
              </details>
            ))}
          </details>
        </div>
      </div>
    </div>
  );
}
