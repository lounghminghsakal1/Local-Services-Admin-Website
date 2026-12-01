import type { Metadata } from "next";
import { AutoRefresh } from "@/components/auto-refresh";
import { BookingTable } from "@/components/booking-table";
import { FilterBar, FilterField, QuickTabs } from "@/components/filters";
import { ErrorState, PageHeader, Section } from "@/components/ui";
import { BOOKING_GROUPS, BOOKING_STATUS_META, serviceLabel } from "@/lib/format";
import { param } from "@/lib/server/data";
import { getAllBookings, getCategories } from "@/lib/server/queries";
import { BOOKING_STATUSES, type Booking, type BookingStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Bookings" };

export default async function BookingsPage({ searchParams }: PageProps<"/bookings">) {
  const sp = await searchParams;
  const status = param(sp.status) as BookingStatus | undefined;
  const q = param(sp.q)?.toLowerCase();
  const service = param(sp.service);
  // Default tab: the review queue, like the backend's own default.
  const tab = status ? "" : (param(sp.tab) ?? "review");

  const [result, categories] = await Promise.all([getAllBookings(), getCategories()]);
  if (!result.ok) {
    return (
      <>
        <PageHeader title="Bookings" />
        <ErrorState message={result.message} />
      </>
    );
  }
  const all = result.data;

  const group = BOOKING_GROUPS.find((g) => g.key === tab);
  let rows: Booking[] = status
    ? all.filter((b) => b.status === status)
    : group
      ? all.filter((b) => group.statuses.includes(b.status))
      : all;
  if (service) rows = rows.filter((b) => String(b.service_category_id) === service);
  if (q) {
    rows = rows.filter((b) =>
      [`#${b.id}`, String(b.id), b.customer_name, b.address.address_line, b.address.city, b.partner?.partner_name ?? "", b.preferred_partner?.partner_name ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }
  // History reads newest first; everything else soonest first (the API's order).
  if (tab === "history") rows = [...rows].reverse();

  const keep = (extra: Record<string, string>) => {
    const s = new URLSearchParams(extra);
    if (q) s.set("q", q);
    if (service) s.set("service", service);
    return `/bookings?${s}`;
  };
  const tabs = [
    ...BOOKING_GROUPS.map((g) => ({
      key: g.key,
      label: g.label,
      href: keep({ tab: g.key }),
      count: all.filter((b) => g.statuses.includes(b.status)).length,
      attention: g.attention,
    })),
    { key: "all", label: "All", href: keep({ tab: "all" }), count: all.length },
  ];

  return (
    <>
      <PageHeader
        title="Bookings"
        description={
          status
            ? `Showing: ${BOOKING_STATUS_META[status]?.label ?? status}`
            : "Every request customers have made. Open one to dispatch it."
        }
        actions={<AutoRefresh seconds={20} />}
      />
      <Section flush>
        <QuickTabs items={tabs} activeKey={tab} />
        {/* Remount on tab change so the fields match the URL after a tab click. */}
        <FilterBar key={tab} action="/bookings" active={Boolean(q || status || service)}>
          {tab && <input type="hidden" name="tab" value={tab} />}
          <FilterField label="Search" className="min-w-56 flex-1">
            <input name="q" defaultValue={q} placeholder="#12, customer, address or partner" className="field-input" />
          </FilterField>
          <FilterField label="Status">
            <select name="status" defaultValue={status ?? ""} className="field-input">
              <option value="">Any (use tabs)</option>
              {BOOKING_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {BOOKING_STATUS_META[s].label}
                </option>
              ))}
            </select>
          </FilterField>
          <FilterField label="Service">
            <select name="service" defaultValue={service ?? ""} className="field-input">
              <option value="">Any service</option>
              {categories.ok &&
                categories.data.map((c) => (
                  <option key={c.id} value={c.id}>
                    {serviceLabel(c.name)}
                  </option>
                ))}
            </select>
          </FilterField>
        </FilterBar>
        <BookingTable
          bookings={rows}
          empty={
            tab === "review" && !q && !service
              ? { title: "Review queue is clear", body: "New requests appear here as customers book." }
              : undefined
          }
        />
      </Section>
    </>
  );
}
