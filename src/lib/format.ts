import type { BookingAddress, BookingStatus } from "./types";

// Set NEXT_PUBLIC_DISPLAY_TIME_ZONE (e.g. "Asia/Kolkata") so the server and the
// browser format dates the same way; otherwise the machine's zone is used.
const timeZone = process.env.NEXT_PUBLIC_DISPLAY_TIME_ZONE || undefined;

const dateTimeFmt = new Intl.DateTimeFormat("en-IN", {
  timeZone,
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
const timeFmt = new Intl.DateTimeFormat("en-IN", { timeZone, hour: "numeric", minute: "2-digit" });
const longDateFmt = new Intl.DateTimeFormat("en-IN", { timeZone, weekday: "long", month: "long", day: "numeric" });

const parse = (iso: string | null | undefined) => (iso ? new Date(iso) : null);

export function formatDateTime(iso: string | null | undefined): string {
  const d = parse(iso);
  return d ? dateTimeFmt.format(d) : "-";
}
export function formatTime(iso: string | null | undefined): string {
  const d = parse(iso);
  return d ? timeFmt.format(d) : "-";
}
export function formatLongDate(date: Date): string {
  return longDateFmt.format(date);
}

/** "in 12 min", "3 h ago", "2 d ago". Compute on the server only (depends on now). */
export function relativeTime(iso: string | null | undefined, now = Date.now()): string {
  const d = parse(iso);
  if (!d) return "";
  const diff = d.getTime() - now;
  const mins = Math.round(Math.abs(diff) / 60_000);
  if (mins < 1) return "just now";
  const text = mins < 60 ? `${mins} min` : mins < 60 * 24 ? `${Math.round(mins / 60)} h` : `${Math.round(mins / (60 * 24))} d`;
  return diff > 0 ? `in ${text}` : `${text} ago`;
}

export function formatDuration(minutes: number | null | undefined): string {
  if (!minutes) return "-";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h} h ${m} min`;
  return h ? `${h} h` : `${m} min`;
}

export function formatRupees(value: string | number | null | undefined): string {
  const n = typeof value === "string" ? Number(value) : value;
  if (n === null || n === undefined || Number.isNaN(n)) return "-";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
}

/** snake_case → "Sentence case". */
export function humanize(value: string | null | undefined): string {
  if (!value) return "-";
  const text = value.replace(/_/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const serviceLabel = (service: string) => humanize(service);

export function bookingRef(id: number): string {
  return `#${id}`;
}

export function addressLine(a: BookingAddress | null | undefined): string {
  if (!a) return "-";
  return [a.address_line, [a.door_no, a.street].filter(Boolean).join(", "), a.city].filter(Boolean).join(", ");
}

export type Tone = "hivis" | "van" | "teal" | "go" | "warn" | "stop" | "neutral" | "muted";

/** Ops vocabulary for booking statuses (the mobile app uses friendlier labels). */
export const BOOKING_STATUS_META: Record<BookingStatus, { label: string; tone: Tone }> = {
  pending_admin_review: { label: "Needs review", tone: "hivis" },
  searching_partner: { label: "Searching", tone: "van" },
  awaiting_partner_response: { label: "Offer sent", tone: "van" },
  awaiting_customer_decision: { label: "Waiting on customer", tone: "warn" },
  preferred_partner_unavailable: { label: "Partner declined", tone: "warn" },
  confirmed: { label: "Confirmed", tone: "go" },
  in_progress: { label: "In progress", tone: "teal" },
  completed: { label: "Completed", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "muted" },
  expired: { label: "Expired", tone: "muted" },
  partner_not_available: { label: "No partner found", tone: "stop" },
};

export function bookingStatusMeta(status: string): { label: string; tone: Tone } {
  return BOOKING_STATUS_META[status as BookingStatus] ?? { label: humanize(status), tone: "neutral" };
}

/** Booking-list tabs. Order = the order a booking moves through dispatch. */
export const BOOKING_GROUPS: { key: string; label: string; statuses: BookingStatus[]; attention?: boolean }[] = [
  { key: "review", label: "Needs review", statuses: ["pending_admin_review"], attention: true },
  {
    key: "matching",
    label: "Finding a partner",
    statuses: ["searching_partner", "awaiting_partner_response", "awaiting_customer_decision", "preferred_partner_unavailable"],
  },
  { key: "booked", label: "Booked", statuses: ["confirmed", "in_progress"] },
  { key: "history", label: "History", statuses: ["completed", "cancelled", "expired", "partner_not_available"] },
];

/** True when the timestamp is missing or older than `hours`. */
export function isOlderThan(iso: string | null | undefined, hours: number): boolean {
  const d = parse(iso);
  return !d || Date.now() - d.getTime() > hours * 3_600_000;
}

/** "Location fresh", "Location 2 h old", "Location over 3 h old" (offers ignore locations older than 3 h). */
export function locationAge(iso: string | null | undefined): string {
  const d = parse(iso);
  if (!d) return "No location yet";
  const h = (Date.now() - d.getTime()) / 3_600_000;
  return h < 1 ? "Location fresh" : h < 3 ? `Location ${Math.round(h)} h old` : "Location over 3 h old";
}
