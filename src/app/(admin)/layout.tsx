import type { ReactNode } from "react";
import { MobileSignOut, Sidebar, type NavCounts } from "@/components/sidebar";
import { getProfile } from "@/lib/server/data";
import { getAllBookings } from "@/lib/server/queries";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const [profile, bookings] = await Promise.all([getProfile(), getAllBookings()]);
  const counts: NavCounts | null = bookings.ok
    ? { review: bookings.data.filter((b) => b.status === "pending_admin_review").length }
    : null;

  return (
    <div className="min-h-screen">
      <Sidebar counts={counts} admin={profile} />
      <div className="lg:pl-60">
        <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        <MobileSignOut />
      </div>
    </div>
  );
}
