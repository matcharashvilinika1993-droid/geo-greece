import { useEffect } from "react";
import { pingVisitor } from "@workspace/api-client-react";

// Lazily generate (and persist) a stable anonymous session key per browser.
function getSessionKey(): string {
  const KEY = "geo_greece_session_key";
  try {
    let v = localStorage.getItem(KEY);
    if (!v) {
      v = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(KEY, v);
    }
    return v;
  } catch {
    return `${Date.now()}`;
  }
}

// Heartbeats current path every 30s so the admin "Live traffic" view stays fresh.
export function useVisitorPing() {
  useEffect(() => {
    const key = getSessionKey();
    const ping = () => {
      pingVisitor({ sessionKey: key, path: window.location.pathname }).catch(() => {});
    };
    ping();
    const t = window.setInterval(ping, 30_000);
    const onVisible = () => { if (document.visibilityState === "visible") ping(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
}
