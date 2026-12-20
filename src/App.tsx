import { useCallback, useEffect, useState } from "react";
import dataJson from "./data/content.generated.json";
import type { Dataset, Variant } from "./lib/types";
import { useRoute } from "./lib/router";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { Home } from "./components/Home";
import { AgentDemo } from "./components/AgentDemo";
import { BenchPage } from "./components/BenchPage";
import { HowPage } from "./components/HowPage";

const data = dataJson as unknown as Dataset;
const REPO_URL = "https://github.com/vaibhavmule/rattlelab";

function initialTheme(): "dark" | "light" {
  try {
    const saved = localStorage.getItem("rattlelab-theme");
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    /* ignore */
  }
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export default function App() {
  const [route, navigate] = useRoute();
  const [theme, setTheme] = useState<"dark" | "light">(initialTheme);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = theme;
    try {
      localStorage.setItem("rattlelab-theme", theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1800);
  }, []);

  const selectExample = useCallback(
    (exampleId: string, variant: Variant) => {
      navigate(`/lab/${exampleId}/${variant}`);
    },
    [navigate],
  );

  const exampleId = route.page === "home" && route.example ? route.example : data.examples[0].id;
  const variant: Variant = route.page === "home" && route.variant ? route.variant : "broken";
  const validExample = data.examples.some((e) => e.id === exampleId) ? exampleId : data.examples[0].id;

  useEffect(() => {
    if (route.page === "home" && route.example && !data.examples.some((e) => e.id === route.example)) {
      navigate("/lab/01-overflow/broken");
    }
  }, [route, navigate]);

  return (
    <>
      <Header
        route={route}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        repoUrl={REPO_URL}
      />
      {route.page === "home" ? (
        <Home
          data={data}
          dataset={{}}
          exampleId={validExample}
          variant={variant}
          onSelect={selectExample}
          onToast={showToast}
        />
      ) : null}
      {route.page === "agent" ? (
        <AgentDemo onToast={showToast} provedOn={data.meta.verified_on} commit={data.meta.rattle_commit} />
      ) : null}
      {route.page === "bench" ? (
        <BenchPage tasks={data.bench.tasks} commit={data.meta.rattle_commit} repoUrl={REPO_URL} />
      ) : null}
      {route.page === "how" ? <HowPage data={data} repoUrl={REPO_URL} /> : null}
      <Footer repoUrl={REPO_URL} commit={data.meta.rattle_commit} />
      {toast ? (
        <div className="toast" role="status">
          {toast}
        </div>
      ) : null}
    </>
  );
}
