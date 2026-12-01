"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useTransition, type ChangeEvent, type ReactNode } from "react";
import { buttonClass, cx } from "./ui";

/**
 * Filters that apply as you change them: selects at once, text after a short pause (or Enter).
 * They live in the URL, so they survive refreshes and can be shared.
 * Server component pages pass `active` (any filter set) to show the Clear button.
 */
export function FilterBar({ action, children, active }: { action: string; children: ReactNode; active: boolean }) {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [pending, startTransition] = useTransition();

  function go(form: HTMLFormElement) {
    clearTimeout(timer.current);
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(form)) {
      if (typeof value === "string" && value.trim()) params.set(key, value.trim());
    }
    const query = params.toString();
    startTransition(() => router.replace(query ? `${action}?${query}` : action, { scroll: false }));
  }

  function onChange(event: ChangeEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    if (event.target instanceof HTMLInputElement && event.target.type !== "checkbox") {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => go(form), 350);
    } else {
      go(form);
    }
  }

  function clear(form: HTMLFormElement | null) {
    if (!form) return;
    for (const el of Array.from(form.elements)) {
      if (el instanceof HTMLInputElement && el.type !== "hidden") el.value = "";
      if (el instanceof HTMLSelectElement) el.value = "";
    }
    go(form);
  }

  return (
    <form
      action={action}
      onChange={onChange}
      onSubmit={(e) => {
        e.preventDefault();
        go(e.currentTarget);
      }}
      aria-busy={pending}
      className="flex flex-wrap items-end gap-3 border-b border-rule px-4 py-3"
    >
      {children}
      <div className="flex h-9 items-center gap-2">
        {active && (
          <button type="button" onClick={(e) => clear(e.currentTarget.form)} className={buttonClass("ghost", "sm")}>
            <X className="size-4" aria-hidden />
            Clear filters
          </button>
        )}
        {pending && <span className="text-xs text-steel">Updating…</span>}
      </div>
    </form>
  );
}

export function FilterField({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cx("flex flex-col gap-1 text-[0.8125rem] font-medium text-steel", className)}>
      {label}
      {children}
    </label>
  );
}

/** Quick-filter tabs rendered as links (each keeps the other params it's given). */
export function QuickTabs({
  items,
  activeKey,
}: {
  items: { key: string; label: string; href: string; count?: number; attention?: boolean }[];
  activeKey: string;
}) {
  return (
    <nav aria-label="Quick filters" className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-rule px-3 pt-2">
      {items.map((item) => {
        const active = item.key === activeKey;
        return (
          <Link
            key={item.key}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "-mb-px inline-flex items-center gap-1.5 border-b-2 px-2.5 py-2 text-sm font-medium whitespace-nowrap",
              active ? "border-van text-ink" : "border-transparent text-steel hover:text-ink",
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span
                className={cx(
                  "tnum rounded px-1.5 text-xs font-semibold",
                  item.attention && item.count > 0 ? "bg-hivis text-ink" : "bg-ink/8 text-ink-2",
                )}
              >
                {item.count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
