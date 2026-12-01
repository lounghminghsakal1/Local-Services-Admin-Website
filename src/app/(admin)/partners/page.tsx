import type { Metadata } from "next";
import { AvailabilityBadge } from "@/components/badges";
import { FilterBar, FilterField } from "@/components/filters";
import { EmptyState, ErrorState, PageHeader, Section, TableWrap, cx } from "@/components/ui";
import { formatDateTime, isOlderThan, relativeTime, serviceLabel } from "@/lib/format";
import { load, param } from "@/lib/server/data";
import { getCategories } from "@/lib/server/queries";
import type { Partner } from "@/lib/types";

export const metadata: Metadata = { title: "Partners" };

export default async function PartnersPage({ searchParams }: PageProps<"/partners">) {
  const sp = await searchParams;
  const filters = {
    service_category_id: param(sp.service_category_id),
    status: param(sp.status),
    available: param(sp.available),
  };
  const highlight = Number(param(sp.highlight) ?? 0);

  const [result, categories] = await Promise.all([load<Partner[]>("/admin/partners", filters), getCategories()]);

  return (
    <>
      <PageHeader
        title="Partners"
        description="Everyone who can take jobs. Location older than 3 hours is ignored when matching offers."
      />
      <Section flush>
        <FilterBar action="/partners" active={Object.values(filters).some(Boolean)}>
          <FilterField label="Service">
            <select name="service_category_id" defaultValue={filters.service_category_id ?? ""} className="field-input">
              <option value="">Any service</option>
              {categories.ok &&
                categories.data.map((c) => (
                  <option key={c.id} value={c.id}>
                    {serviceLabel(c.name)}
                  </option>
                ))}
            </select>
          </FilterField>
          <FilterField label="Online">
            <select name="status" defaultValue={filters.status ?? ""} className="field-input">
              <option value="">Any</option>
              <option value="active">Online</option>
              <option value="inactive">Offline</option>
            </select>
          </FilterField>
          <FilterField label="Availability">
            <select name="available" defaultValue={filters.available ?? ""} className="field-input">
              <option value="">Anyone</option>
              <option value="true">Free to assign now</option>
            </select>
          </FilterField>
        </FilterBar>
        {!result.ok ? (
          <div className="p-4">
            <ErrorState message={result.message} />
          </div>
        ) : result.data.length === 0 ? (
          <EmptyState title="No partners match">Try another filter.</EmptyState>
        ) : (
          <TableWrap>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Partner</th>
                  <th>Status</th>
                  <th>Services</th>
                  <th>Location updated</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((p) => {
                  const stale = isOlderThan(p.location_updated_at, 3);
                  return (
                    <tr key={p.id} className={cx(p.id === highlight && "bg-van-wash")}>
                      <td>
                        <div className="font-semibold">{p.partner_name}</div>
                        <div className="text-xs text-steel">{p.email}</div>
                      </td>
                      <td>
                        <AvailabilityBadge partner={p} />
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1">
                          {p.services.length === 0 && <span className="text-steel">None yet</span>}
                          {p.services.map((s) => (
                            <span
                              key={s.id}
                              title={s.experience ?? undefined}
                              className={cx(
                                "rounded px-1.5 py-0.5 text-xs font-semibold",
                                s.is_active ? "bg-van-wash text-van-strong" : "bg-ink/8 text-steel line-through",
                              )}
                            >
                              {serviceLabel(s.service)}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="whitespace-nowrap">
                        {p.location_updated_at ? (
                          <>
                            <div className={cx("tnum", stale && "text-warn")}>{relativeTime(p.location_updated_at)}</div>
                            <div className="text-xs text-steel">{formatDateTime(p.location_updated_at)}</div>
                          </>
                        ) : (
                          <span className="text-warn">Never shared</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Section>
    </>
  );
}
