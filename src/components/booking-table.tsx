import Link from "next/link";
import { addressLine, formatDateTime, formatDuration, relativeTime, serviceLabel } from "@/lib/format";
import type { Booking } from "@/lib/types";
import { BookingStatusBadge } from "./badges";
import { BookingActions } from "./booking-actions";
import { EmptyState, TableWrap } from "./ui";

type Column = "status" | "service" | "scheduled" | "area" | "customer" | "partner" | "actions";

const ALL: Column[] = ["status", "service", "scheduled", "area", "customer", "partner", "actions"];

export function BookingTable({
  bookings,
  columns = ALL,
  empty = { title: "No bookings here", body: "Try another tab." },
}: {
  bookings: Booking[];
  columns?: Column[];
  empty?: { title: string; body?: string };
}) {
  if (bookings.length === 0) return <EmptyState title={empty.title}>{empty.body}</EmptyState>;
  // The dispatch column only appears when a row can actually be dispatched (Needs review).
  const dispatchable = bookings.some((b) => b.status === "pending_admin_review");
  const show = (c: Column) => columns.includes(c) && (c !== "actions" || dispatchable);
  return (
    <TableWrap>
      <table className="data-table">
        <thead>
          <tr>
            <th>Booking</th>
            {show("status") && <th>Status</th>}
            {show("actions") && <th>Dispatch</th>}
            {show("service") && <th>Service</th>}
            {show("scheduled") && <th>Scheduled</th>}
            {show("area") && <th className="hidden 2xl:table-cell">Address</th>}
            {show("customer") && <th className="hidden xl:table-cell">Customer</th>}
            {show("partner") && <th className="hidden xl:table-cell">Partner</th>}
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => (
            <tr key={b.id}>
              <td className="min-w-28">
                <Link href={`/bookings/${b.id}`} className="display text-base whitespace-nowrap text-van hover:underline">
                  #{b.id}
                </Link>
                {b.preferred_partner && <div className="mt-1 text-xs text-steel">Asked for {b.preferred_partner.partner_name}</div>}
                {(show("customer") || show("area")) && (
                  <div className="mt-1 text-xs text-steel">
                    {show("customer") && <span className="font-medium text-ink-3 xl:hidden">{b.customer_name}</span>}
                    {show("customer") && show("area") && <span className="xl:hidden 2xl:hidden"> · </span>}
                    {show("area") && <span className="2xl:hidden">{b.address.city}</span>}
                  </div>
                )}
              </td>
              {show("status") && (
                <td>
                  <BookingStatusBadge status={b.status} />
                </td>
              )}
              {show("actions") && (
                <td className="whitespace-nowrap">
                  {b.status === "pending_admin_review" && <BookingActions booking={b} compact />}
                </td>
              )}
              {show("service") && (
                <td className="whitespace-nowrap">
                  {serviceLabel(b.service)}
                  <div className="text-xs text-steel">{formatDuration(b.duration_mins)}</div>
                </td>
              )}
              {show("scheduled") && (
                <td className="whitespace-nowrap">
                  <div className="tnum">{formatDateTime(b.scheduled_at)}</div>
                  <div className="text-xs text-steel">{relativeTime(b.scheduled_at)}</div>
                </td>
              )}
              {show("area") && (
                <td className="hidden min-w-48 2xl:table-cell">
                  <div>{b.address.address_line || "-"}</div>
                  <div className="text-xs text-steel">{addressLine({ ...b.address, address_line: "" })}</div>
                </td>
              )}
              {show("customer") && <td className="hidden font-medium whitespace-nowrap xl:table-cell">{b.customer_name}</td>}
              {show("partner") && (
                <td className="hidden whitespace-nowrap xl:table-cell">
                  {b.partner ? (
                    <Link href={`/partners?highlight=${b.partner.id}`} className="font-medium text-ink hover:text-van">
                      {b.partner.partner_name}
                    </Link>
                  ) : (
                    <span className="text-steel">Not assigned</span>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </TableWrap>
  );
}
