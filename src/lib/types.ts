// Shapes returned by the Rails admin API (local_services_bd, /api/v1/admin/*).
// Source of truth: app/serializers in the backend and docs/frontend/partner-admin-app.md.

/** Every response: { status, data, errors, message }. `errors` is a string or a list. */
export type Envelope<T> = {
  status: "success" | "failure";
  data: T;
  errors: string | string[] | null;
  message: string | null;
};

export const BOOKING_STATUSES = [
  "pending_admin_review",
  "searching_partner",
  "awaiting_partner_response",
  "awaiting_customer_decision",
  "preferred_partner_unavailable",
  "confirmed",
  "in_progress",
  "completed",
  "cancelled",
  "expired",
  "partner_not_available",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export type BookingAddress = {
  address_line: string;
  door_no: string;
  street: string;
  city: string;
  state: string;
  country: string;
};

export type BookingPartner = {
  id: number;
  partner_name: string;
  partner_current_lat: string | null;
  partner_current_long: string | null;
};

export type Booking = {
  id: number;
  status: BookingStatus;
  service: string;
  service_category_id: number;
  address_id: number;
  customer_name: string;
  address: BookingAddress;
  partner: BookingPartner | null;
  /** The partner the customer asked for ("book again"). */
  preferred_partner: { id: number; partner_name: string } | null;
  scheduled_at: string;
  duration_mins: number;
  description: string | null;
  decision_deadline_at: string | null;
  extended_search_deadline_at: string | null;
};

export type PartnerService = {
  id: number;
  service_category_id: number;
  service: string;
  experience: string | null;
  is_active: boolean;
};

export type Partner = {
  id: number;
  partner_name: string;
  email: string;
  status: "active" | "inactive";
  is_currently_working: boolean;
  available_now: boolean;
  current_lat: string | null;
  current_long: string | null;
  location_updated_at: string | null;
  services: PartnerService[];
};

export type ServiceCategory = { id: number; name: string; description: string; min_price: string };

/** Who is signed in (kept in a cookie: the backend has no /me endpoint). */
export type AdminProfile = { name: string; email: string };
