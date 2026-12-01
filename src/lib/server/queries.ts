import "server-only";

import { cache } from "react";
import type { Booking, BookingStatus, ServiceCategory } from "@/lib/types";
import { load } from "./data";

// cache() dedupes these within one request (e.g. the layout and the page both
// need the booking counts), never across requests.

/** Every booking, oldest scheduled first. The API has no pagination or counts. */
export const getAllBookings = cache(() => load<Booking[]>("/admin/bookings", { status: "all" }));

/** Public catalog endpoint (no token needed). */
export const getCategories = cache(() => load<ServiceCategory[]>("/service_categories", undefined, { auth: false }));

export function countByStatus(bookings: Booking[]): Partial<Record<BookingStatus, number>> {
  const counts: Partial<Record<BookingStatus, number>> = {};
  for (const b of bookings) counts[b.status] = (counts[b.status] ?? 0) + 1;
  return counts;
}
