"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Re-fetches the page's server data on an interval so queues, countdowns and
 * statuses stay current. Pauses while the tab is hidden or a dialog is open.
 */
export function AutoRefresh({ seconds = 30 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (document.querySelector("dialog[open]")) return;
      router.refresh();
    }, seconds * 1000);
    return () => window.clearInterval(id);
  }, [router, seconds]);

  return <p className="text-xs text-steel">Live: updates every {seconds} s</p>;
}
