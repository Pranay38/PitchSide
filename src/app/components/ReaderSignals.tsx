"use client";
import { useEffect, useRef } from "react";
import { useUser } from "@clerk/nextjs";
import { useUserPreferences } from "../hooks/useUserPreferences";
import { trackGrowthEvent } from "../lib/analytics";
import { captureCampaign } from "../lib/campaignAttribution";
import { readingSession } from "../lib/readingSession";

export function ReaderSignals({
  postId,
  gated,
}: {
  postId: string;
  gated: boolean;
}) {
  const end = useRef<HTMLDivElement>(null);
  const { isSignedIn } = useUser();
  const { newsletterOptIn } = useUserPreferences();
  const state = useRef<"guest" | "subscriber" | "signed_in">("guest");
  state.current = newsletterOptIn
    ? "subscriber"
    : isSignedIn
      ? "signed_in"
      : "guest";
  useEffect(() => {
    let recorded = false,
      reached = false,
      sent = false;
    const details = () => ({
      postId,
      placement: "article",
      readerState: state.current,
    });
    function finish() {
      if (!gated && reached && recorded && !sent) {
        sent = true;
        trackGrowthEvent("article_end", details());
      }
    }
    function record() {
      if (recorded || document.hidden) return;
      try {
        if (localStorage.getItem("pitchside_cookie_consent") !== "accepted")
          return;
        const result = readingSession(
          postId,
          captureCampaign().utm_source,
          Date.now(),
          sessionStorage,
          localStorage,
        );
        if (!result.first) return;
        recorded = true;
        trackGrowthEvent("article_read", details());
        if (result.second) trackGrowthEvent("second_read", details());
        if (result.returning)
          trackGrowthEvent("return_read", {
            ...details(),
            campaign: { utm_source: result.priorSource },
          });
        finish();
      } catch {
        /* Storage may be disabled. */
      }
    }
    let timer: ReturnType<typeof setTimeout>;
    function start() {
      clearTimeout(timer);
      if (!document.hidden) timer = setTimeout(record, 15000);
    }
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting) && !document.hidden) {
        reached = true;
        finish();
      }
    });
    if (end.current) observer.observe(end.current);
    start();
    document.addEventListener("visibilitychange", start);
    window.addEventListener("ttd-consent", start);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", start);
      window.removeEventListener("ttd-consent", start);
    };
  }, [postId, gated]);
  return <div ref={end} className="h-px" aria-hidden="true" />;
}
