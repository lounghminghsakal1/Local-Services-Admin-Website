import type { Metadata } from "next";
import Link from "next/link";
import { AutoRefresh } from "@/components/auto-refresh";
import { BookingTable } from "@/components/booking-table";
import { ErrorState, PageHeader, Section, cx } from "@/components/ui";
import { BOOKING_STATUS_META, formatLongDate } from "@/lib/format";
import { countByStatus, getAllBookings } from "@/lib/server/queries";
import type { BookingStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Overview" };

// The order a booking moves through dispatch.
const PIPELINE: { status: BookingStatus; hint: string }[] = [
  { status: "pending_admin_review", hint: "Waiting for you" },
  { status: "searching_partner", hint: "Broadcast running" },
  { status: "awaiting_partner_response", hint: "Offer out to a partner" },
  { status: "awaiting_customer_decision", hint: "Customer to choose" },
  { status: "preferred_partner_unavailable", hint: "Customer to choose" },
  { status: "confirmed", hint: "Booked" },
  { status: "in_progress", hint: "On the job" },
];

export default async function OverviewPage() {
  const result = await getAllBookings();
  if (!result.ok) return <ErrorState message={result.message} />;
  const bookings = result.data;
  const counts = countByStatus(bookings);

  const review = bookings.filter((b) => b.status === "pending_admin_review");
  const waitingOnCustomer = bookings.filter(
    (b) => b.status === "awaiting_customer_decision" || b.status === "preferred_partner_unavailable",
  );
  const closed = (counts.completed ?? 0) + (counts.cancelled ?? 0) + (counts.expired ?? 0) + (counts.partner_not_available ?? 0);

  const stats: { label: string; value: number; href: string; attention?: boolean }[] = [
    { label: "All bookings", value: bookings.length, href: "/bookings?tab=all" },
    { label: "Need your review", value: review.length, href: "/bookings?tab=review", attention: true },
    { label: "No partner found", value: counts.partner_not_available ?? 0, href: "/bookings?status=partner_not_available", attention: true },
    { label: "Completed", value: counts.completed ?? 0, href: "/bookings?status=completed" },
    { label: "Closed in total", value: closed, href: "/bookings?tab=history" },
  ];

  return (
    <>
      <PageHeader title="Dispatch board" description={formatLongDate(new Date())} actions={<AutoRefresh seconds={20} />} />

      <h2 className="sr-only">Bookings by stage</h2>
      <div className="pipeline mb-4">
        {PIPELINE.map(({ status, hint }) => {
          const count = counts[status] ?? 0;
          const urgent = status === "pending_admin_review" && count > 0;
          return (
            <Link
              key={status}
              href={`/bookings?status=${status}`}
              className={cx("pipeline-lane group block px-4 py-4 transition-[filter] hover:brightness-[0.97]", urgent && "bg-hivis!")}
            >
              <span className={cx("figure block text-5xl", count === 0 && !urgent && "text-rule-strong")}>{count}</span>
              <span className="mt-2 block truncate text-sm font-semibold">{BOOKING_STATUS_META[status].label}</span>
              <span className={cx("block truncate text-xs", urgent ? "text-ink/70" : "text-steel")}>{hint}</span>
            </Link>
          );
        })}
      </div>

      <ul className="mb-8 grid grid-cols-2 overflow-hidden rounded-lg border border-rule bg-paper sm:grid-cols-3 xl:grid-cols-5">
        {stats.map((s) => (
          <li key={s.label} className="border-rule not-last:border-b sm:border-r xl:border-b-0">
            <Link href={s.href} className="flex items-baseline justify-between gap-3 px-4 py-3 hover:bg-sunken">
              <span className="text-sm text-steel">{s.label}</span>
              <span className={cx("figure rounded px-1.5 text-2xl", s.attention && s.value > 0 && "bg-hivis")}>{s.value}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
        <Section
          title="Waiting for your review"
          description="Soonest first. Assign partners yourself or broadcast to everyone nearby."
          actions={
            <Link href="/bookings?tab=review" className="text-sm font-medium text-van hover:underline">
              All {review.length} in review
            </Link>
          }
          flush
        >
          <BookingTable
            bookings={review.slice(0, 10)}
            columns={["service", "scheduled", "customer", "actions"]}
            empty={{ title: "Review queue is clear", body: "New requests appear here as customers book." }}
          />
        </Section>

        <Section
          title="Waiting on the customer"
          description="No partner was found or the requested partner declined. The customer decides; nothing to do here."
          flush
        >
          <BookingTable
            bookings={waitingOnCustomer}
            columns={["status", "service", "customer"]}
            empty={{ title: "Nobody is deciding right now" }}
          />
        </Section>
      </div>
    </>
  );
}
