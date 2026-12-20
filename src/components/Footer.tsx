type Props = {
  repoUrl: string;
  commit: string;
};

export function Footer({ repoUrl, commit }: Props) {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-inner">
          <div className="footer-col" style={{ maxWidth: 340 }}>
            <div className="row" style={{ gap: 7, marginBottom: 4 }}>
              <b style={{ color: "var(--ink)", fontSize: 13.5 }}>RattleLab</b>
              <span className="mono" style={{ fontSize: 10.5, color: "var(--faint)" }}>
                uncompiled opinions, compiled proofs
              </span>
            </div>
            <span>
              An independent, interactive lab for Rattle, Anthropic's verified Rust-like language. Every
              verification result shown on this site was recorded by running the real compiler at commit{" "}
              <span className="mono">{commit.slice(0, 8)}</span>.
            </span>
          </div>

          <div className="footer-col">
            <span className="h">Product</span>
            <a href="#/">Proof Lab</a>
            <a href="#/agent">The $100 AI agent</a>
            <a href="#/bench">RattleBench</a>
            <a href="#/how">Method &amp; limits</a>
          </div>

          <div className="footer-col">
            <span className="h">Upstream</span>
            <a href="https://github.com/anthropics/rattle" target="_blank" rel="noreferrer">
              anthropics/rattle
            </a>
            <a href="https://github.com/anthropics/rattle/blob/main/rattle/docs/GUIDE.md" target="_blank" rel="noreferrer">
              Rattle guide
            </a>
            <a href="https://github.com/anthropics/rattle/blob/main/rattle/docs/THREAT_MODEL.md" target="_blank" rel="noreferrer">
              Threat model
            </a>
            <a href="https://github.com/anthropics/rattle/blob/main/antt/docs/primer.md" target="_blank" rel="noreferrer">
              AnTT primer
            </a>
          </div>

          <div className="footer-col">
            <span className="h">Project</span>
            <a href={repoUrl} target="_blank" rel="noreferrer">
              GitHub repository
            </a>
            <a href="#/how">Reproducibility</a>
            <a href="#/bench">Benchmark definitions</a>
            <a href="https://github.com/anthropics/rattle/blob/main/LICENSE" target="_blank" rel="noreferrer">
              Upstream license (Apache-2.0)
            </a>
          </div>
        </div>

        <div className="fine">
          <span>
            Unofficial project. Not affiliated with, sponsored by, or endorsed by Anthropic. Rattle and AnTT are
            research previews.{" "}
          </span>
          <a className="aft-badge" href="https://aft.page" target="_blank" rel="noreferrer">
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M8 1.5l6 11H2l6-11z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            </svg>
            Built with AFT
          </a>
        </div>
      </div>
    </footer>
  );
}
