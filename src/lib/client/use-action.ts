"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { errorMessage } from "./api";

type RunOptions<T> = {
  /** Toast shown on success (same verb as the button: "Send offer" → "Offer sent"). */
  success?: string | ((result: T) => string);
  /** Re-render the server components with fresh data. Defaults to true. */
  refresh?: boolean;
};

/** Runs one mutation: busy state, error toast, success toast, then refreshes the page data. */
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function run<T>(fn: () => Promise<T>, options: RunOptions<T> = {}): Promise<{ ok: true; data: T } | { ok: false }> {
    setBusy(true);
    try {
      const data = await fn();
      if (options.success) toast.success(typeof options.success === "function" ? options.success(data) : options.success);
      if (options.refresh !== false) router.refresh();
      return { ok: true, data };
    } catch (error) {
      toast.error(errorMessage(error));
      return { ok: false };
    } finally {
      setBusy(false);
    }
  }

  return { run, busy };
}
