import { useEffect, useState } from "react";
import type { Route } from "../lib/router";

type Props = {
  route: Route;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  repoUrl: string;
};

export function BrandMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="var(--ink)" />
      <path
        d="M18 44V20l14 12 14-12v24"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="48" r="3.6" fill="var(--green)" />
    </svg>
  );
}

export function Header({ route, theme, onToggleTheme, repoUrl }: Props) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    setOpen(false);
  }, [route]);

  const links = [
    { href: "#/", label: "Proof Lab", active: route.page === "home" },
    { href: "#/agent", label: "$100 Agent", active: route.page === "agent" },
    { href: "#/bench", label: "RattleBench", active: route.page === "bench" },
    { href: "#/how", label: "How it works", active: route.page === "how" },
  ];

  return (
    <header className="header">
      <div className="wrap header-inner">
        <a className="brand" href="#/" aria-label="RattleLab home">
          <BrandMark />
          <span>
            Rattle<span className="lab">Lab</span>
          </span>
        </a>
        <nav className={`nav ${open ? "mobile-open" : ""}`} aria-label="Main">
          {links.map((l) => (
            <a key={l.href} href={l.href} className={l.active ? "active" : ""} aria-current={l.active ? "page" : undefined}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="header-right">
          <button
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          >
            {theme === "dark" ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
              </svg>
            )}
          </button>
          <a className="gh-link" href={repoUrl} target="_blank" rel="noreferrer" aria-label="GitHub repository">
            <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.5 7.5 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
            </svg>
            <span>GitHub</span>
          </a>
          <button
            className="icon-btn mobile-menu-btn"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle navigation"
            aria-expanded={open}
            style={{ display: "none" }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
