"use client";

import { ClipboardList, HardHat, LayoutDashboard, LogOut } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/client/api";
import { cx } from "./ui";

export type NavCounts = { review: number };

const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard, count: null },
  { href: "/bookings", label: "Bookings", icon: ClipboardList, count: "review" },
  { href: "/partners", label: "Partners", icon: HardHat, count: null },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar({ counts, admin }: { counts: NavCounts | null; admin: { name: string; email: string } | null }) {
  const pathname = usePathname();

  const links = NAV.map((item) => {
    const active = isActive(pathname, item.href);
    const count = item.count && counts ? counts[item.count] : 0;
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cx(
          "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium whitespace-nowrap",
          active ? "bg-paper text-ink" : "text-white/75 hover:bg-white/8 hover:text-white",
        )}
      >
        <Icon className="size-4 shrink-0" aria-hidden />
        <span className="flex-1">{item.label}</span>
        {count > 0 && (
          <span className="tnum rounded bg-hivis px-1.5 text-xs font-bold text-ink" aria-label={`${count} need review`}>
            {count}
          </span>
        )}
      </Link>
    );
  });

  return (
    <aside className="bg-ink text-white lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-60 lg:flex-col">
      <div className="flex items-center gap-2.5 px-4 py-4">
        <Image src="/logo.svg" alt="" width={36} height={36} priority className="size-9 shrink-0 rounded-[22%]" />
        <div className="leading-tight">
          <p className="display text-lg">HomeServe</p>
          <p className="text-xs text-white/60">Dispatch console</p>
        </div>
      </div>
      <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-visible">
        {links}
      </nav>
      <div className="hidden border-t border-white/10 px-4 py-3 lg:block">
        {admin && (
          <div className="mb-2 text-sm">
            <p className="font-semibold">{admin.name}</p>
            <p className="truncate text-xs text-white/60">{admin.email}</p>
          </div>
        )}
        <SignOutButton />
      </div>
    </aside>
  );
}

function SignOutButton() {
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setBusy(true);
    try {
      await api("/auth/logout", { method: "POST", body: {} });
      window.location.assign("/login");
    } catch (error) {
      toast.error(errorMessage(error));
      setBusy(false);
    }
  }
  return (
    <button
      type="button"
      onClick={signOut}
      disabled={busy}
      className="inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-white/75 hover:bg-white/8 hover:text-white disabled:opacity-60"
    >
      <LogOut className="size-4" aria-hidden />
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}

export function MobileSignOut() {
  return (
    <div className="border-t border-rule px-4 py-4 lg:hidden">
      <div className="rounded-md bg-ink p-2">
        <SignOutButton />
      </div>
    </div>
  );
}
