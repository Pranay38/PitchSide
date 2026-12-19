import { useCallback, useEffect, useRef, useState } from "react";
import type { Thread } from "../../lib/redditRadar";
const interval = 15 * 60 * 1000;
export function useDebateFeed() {
  const panel = useRef<HTMLDivElement>(null);
  const running = useRef<AbortController | null>(null);
  const next = useRef(0);
  const [busy, loading] = useState(false),
    [rows, set] = useState<Thread[]>([]),
    [notice, status] = useState(""),
    [paused, pause] = useState(false),
    [setup, configure] = useState(false),
    [cooldown, until] = useState(0);
  const refresh = useCallback(async () => {
    if (running.current || Date.now() < cooldown) return;
    const task = new AbortController();
    running.current = task;
    loading(true);
    try {
      const res = await fetch("/api/newsroom?action=reddit", {
        cache: "no-store",
        headers: { "x-csrf-token": "1" },
        signal: task.signal,
      });
      if (!res.ok) throw Error("Session unavailable");
      const data = await res.json();
      if (task.signal.aborted) return;
      configure(data.state === "setup");
      const retryAt = data.retryAt || 0;
      until(retryAt);
      next.current =
        data.state === "setup"
          ? Infinity
          : Math.max(Date.now() + interval, retryAt);
      set(data.threads);
      status(
        [
          data.state === "ready"
            ? data.threads.length +
              " threads · Checked " +
              new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "",
          data.notice,
        ]
          .filter(Boolean)
          .join(" · "),
      );
    } catch {
      if (!task.signal.aborted) {
        set([]);
        status("Feed unavailable. Check your session or use manual import.");
        next.current = Date.now() + interval;
      }
    } finally {
      if (running.current === task) {
        running.current = null;
        loading(false);
      }
    }
  }, [cooldown]);
  useEffect(
    () => () => {
      running.current?.abort();
      running.current = null;
    },
    [],
  );
  useEffect(() => {
    const el = panel.current;
    if (!el || paused) return;
    let timer: ReturnType<typeof setTimeout>;
    function check() {
      clearTimeout(timer);
      if (document.visibilityState !== "visible" || el?.closest("[hidden]"))
        return;
      if (Date.now() >= next.current && !running.current) void refresh();
      if (next.current !== Infinity)
        timer = setTimeout(check, Math.max(1000, next.current - Date.now()));
    }
    const observer = new MutationObserver(check);
    for (let parent = el.parentElement; parent; parent = parent.parentElement)
      observer.observe(parent, {
        attributes: true,
        attributeFilter: ["hidden"],
      });
    document.addEventListener("visibilitychange", check);
    check();
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", check);
    };
  }, [paused, refresh, busy, setup]);
  return {
    panel,
    rows,
    notice,
    busy,
    setup,
    paused,
    pause,
    refresh,
    limited: cooldown > Date.now(),
  };
}
