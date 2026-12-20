import { useState } from "react";

const PRESETS: [number, number][] = [
  [2, 3],
  [100, 100],
  [200, 55],
  [255, 1],
  [200, 200],
];

function clampU8(raw: string): number {
  const n = Math.floor(Number(raw.replace(/[^\d]/g, "")) || 0);
  return Math.max(0, Math.min(255, n));
}

/** Browser simulation of examples/01-overflow with the same u8 semantics. */
export function HeroTry({ onOpen }: { onOpen: (variant: "broken" | "fixed") => void }) {
  const [a, setA] = useState(200);
  const [b, setB] = useState(55);
  const sum = a + b;
  const wrapped = sum % 256;
  const holds = sum < 256;
  const isCompilerModel = a === 255 && b === 1;

  return (
    <div className="try-card">
      <div className="try-head">
        <span>
          Try it: <code>add(a, b) -&gt; u8</code>
        </span>
        <span className="try-tag">runs in your browser</span>
      </div>

      <div className="try-body">
        <div className="try-inputs">
          {(
            [
              ["a", a, setA],
              ["b", b, setB],
            ] as const
          ).map(([name, val, set]) => (
            <label key={name} className="try-field">
              <span>{name}</span>
              <input
                type="range"
                min={0}
                max={255}
                value={val}
                onChange={(e) => set(Number(e.target.value))}
                aria-label={`${name} (u8)`}
              />
              <input
                className="try-num"
                inputMode="numeric"
                value={val}
                onChange={(e) => set(clampU8(e.target.value))}
                aria-label={`${name} value`}
              />
            </label>
          ))}
        </div>

        <div className="try-presets">
          {PRESETS.map(([pa, pb]) => (
            <button
              key={`${pa}-${pb}`}
              className={`chip ${pa === a && pb === b ? "on" : ""}`}
              onClick={() => {
                setA(pa);
                setB(pb);
              }}
            >
              {pa} + {pb}
            </button>
          ))}
        </div>

        <div className={`try-result ${holds ? "ok" : "bad"}`} aria-live="polite">
          <div className="try-row">
            <span className="k">broken returns</span>
            <span className="v mono">{wrapped}</span>
          </div>
          <div className="try-row">
            <span className="k">contract says</span>
            <span className="v mono">{sum}</span>
          </div>
          <div className="try-verdict">
            {holds ? (
              <>✓ Same answer. A test on this input passes.</>
            ) : (
              <>
                × Wrong by 256. {isCompilerModel ? "This exact input is the one the compiler printed." : "No sample test covers this."}
              </>
            )}
          </div>
        </div>

        <div className="try-foot">
          <span className="muted small">
            The 5 sample tests all pass. The proof checker finds <span className="mono">255 + 1</span> on its own.
          </span>
          <button className="btn sm" onClick={() => onOpen(holds ? "broken" : "fixed")}>
            {holds ? "See the proof fail →" : "See the fix →"}
          </button>
        </div>
      </div>
    </div>
  );
}
