import { bookingStatusMeta } from "@/lib/format";
import type { Partner } from "@/lib/types";
import { Badge } from "./ui";

export function BookingStatusBadge({ status }: { status: string }) {
  const meta = bookingStatusMeta(status);
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

/** Active + not on a job = can be assigned right now. */
export function AvailabilityBadge({ partner }: { partner: Pick<Partner, "status" | "is_currently_working" | "available_now"> }) {
  if (partner.status !== "active") return <Badge tone="muted">Offline</Badge>;
  if (partner.is_currently_working) return <Badge tone="warn">On a job</Badge>;
  return <Badge tone="go">Available</Badge>;
}

export function OnlineDot({ online }: { online: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <span className={online ? "size-2 rounded-full bg-go" : "size-2 rounded-full bg-rule-strong"} aria-hidden />
      {online ? "Online" : "Offline"}
    </span>
  );
}
