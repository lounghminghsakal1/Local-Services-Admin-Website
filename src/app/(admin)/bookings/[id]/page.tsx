import type { Metadata } from "next";
import { AutoRefresh } from "@/components/auto-refresh";
import { BookingStatusBadge } from "@/components/badges";
import { ErrorState, KeyValues, PageHeader, Section } from "@/components/ui";
import { formatDateTime, formatDuration, formatTime, relativeTime, serviceLabel } from "@/lib/format";
import { load } from "@/lib/server/data";
import type { Booking, BookingStatus } from "@/lib/types";
import { BookingActions } from "@/components/booking-actions";

export async function generateMetadata({ params }: PageProps<"/bookings/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: `Booking #${id}` };
}

/** What happens next for statuses where the admin has nothing to do. */
const NEXT_STEP: Partial<Record<BookingStatus, string>> = {
  searching_partner: "Nearby partners have the offer. The first to accept gets the job.",
  awaiting_partner_response: "Waiting for the partner(s) to accept. If all decline or ignore it, it comes back to review.",
  awaiting_customer_decision: "Nobody accepted the broadcast. The customer chooses to keep searching (up to 50 km) or cancel.",
  preferred_partner_unavailable: "The partner the customer asked for declined. The customer chooses another partner or cancels.",
  confirmed: "A partner accepted and is booked. Changes after confirmation aren't supported in the API yet.",
  in_progress: "The partner is on the job.",
  completed: "Done.",
  cancelled: "Cancelled.",
  expired: "The customer didn't answer in time.",
  partner_not_available: "The extended search ended without a partner.",
};

export default async function BookingPage({ params }: PageProps<"/bookings/[id]">) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return <ErrorState title="Booking not found" message="Booking ids are numbers, like #12." />;
  const result = await load<Booking>(`/admin/bookings/${id}`, undefined, { notFoundOn404: true });
  if (!result.ok) return <ErrorState message={result.message} />;
  const b = result.data;
  const a = b.address;

  return (
    <>
      <PageHeader
        back={{ href: "/bookings", label: "← Bookings" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            #{b.id} · {serviceLabel(b.service)}
            <BookingStatusBadge status={b.status} />
          </span>
        }
        description={`${formatDateTime(b.scheduled_at)} (${relativeTime(b.scheduled_at)}) · ${formatDuration(b.duration_mins)}`}
        actions={<AutoRefresh seconds={15} />}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Section title="Request">
            <KeyValues
              columns={2}
              items={[
                ["Customer", b.customer_name],
                ["Service", serviceLabel(b.service)],
                ["Scheduled", formatDateTime(b.scheduled_at)],
                ["Duration", formatDuration(b.duration_mins)],
                ["Notes", b.description ?? "-"],
                ["Customer asked for", b.preferred_partner?.partner_name ?? "Anyone nearby"],
              ]}
            />
          </Section>
          <Section title="Address">
            <KeyValues
              columns={2}
              items={[
                ["Flat / building", a.address_line],
                ["Door no. and street", [a.door_no, a.street].filter(Boolean).join(", ")],
                ["City", a.city],
                ["State and country", [a.state, a.country].filter(Boolean).join(", ")],
              ]}
            />
          </Section>
          <Section title="Partner">
            {b.partner ? (
              <KeyValues
                columns={2}
                items={[
                  ["Name", b.partner.partner_name],
                  [
                    "Last location",
                    b.partner.partner_current_lat && b.partner.partner_current_long
                      ? `${Number(b.partner.partner_current_lat).toFixed(4)}, ${Number(b.partner.partner_current_long).toFixed(4)}`
                      : "-",
                  ],
                ]}
              />
            ) : (
              <p className="text-sm text-steel">Nobody has accepted yet.</p>
            )}
          </Section>
        </div>

        {/* Dispatch first on narrow screens, right-hand column on wide ones. */}
        <aside className="order-first space-y-6 xl:order-none">
          <Section title="Dispatch">
            <BookingActions booking={b} />
            {b.status !== "pending_admin_review" && (
              <div className="mt-3 space-y-1 text-sm">
                <p className="text-steel">Assign and Broadcast only work while a booking is in Needs review.</p>
                <p className="text-ink-2">{NEXT_STEP[b.status] ?? "No dispatch actions for this status."}</p>
              </div>
            )}
          </Section>
          {(b.decision_deadline_at || b.extended_search_deadline_at) && (
            <Section title="Timers">
              <KeyValues
                items={[
                  ...(b.decision_deadline_at
                    ? ([["Customer must decide by", `${formatTime(b.decision_deadline_at)} (${relativeTime(b.decision_deadline_at)})`]] as [string, string][])
                    : []),
                  ...(b.extended_search_deadline_at
                    ? ([["Extended search ends", `${formatTime(b.extended_search_deadline_at)} (${relativeTime(b.extended_search_deadline_at)})`]] as [string, string][])
                    : []),
                ]}
              />
            </Section>
          )}
        </aside>
      </div>
    </>
  );
}
