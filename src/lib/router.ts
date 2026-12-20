import { useEffect, useState } from "react";

export type Route =
  | { page: "home"; example?: string; variant?: "fixed" | "broken" }
  | { page: "agent" }
  | { page: "bench" }
  | { page: "how" };

export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#\/?/, "").trim();
  const parts = clean.split("/").filter(Boolean);
  if (parts.length === 0) return { page: "home" };
  if (parts[0] === "agent") return { page: "agent" };
  if (parts[0] === "bench") return { page: "bench" };
  if (parts[0] === "how") return { page: "how" };
  if (parts[0] === "lab") {
    const example = parts[1];
    const variant = parts[2] === "broken" || parts[2] === "fixed" ? parts[2] : undefined;
    return { page: "home", example, variant };
  }
  return { page: "home" };
}

export function useRoute(): [Route, (to: string) => void] {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  const navigate = (to: string) => {
    window.location.hash = to;
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };
  return [route, navigate];
}

export function shareUrl(exampleId: string, variant: "fixed" | "broken") {
  const base = window.location.origin + window.location.pathname;
  return `${base}#/lab/${exampleId}/${variant}`;
}

export function pageUrl(path: string) {
  return `${window.location.origin}${window.location.pathname}#/${path}`;
}
