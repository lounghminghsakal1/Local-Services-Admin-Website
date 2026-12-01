"use client";

import { Radio, UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ActionDialog, Modal } from "@/components/modal";
import { AvailabilityBadge } from "@/components/badges";
import { Button, buttonClass, cx } from "@/components/ui";
import { api, errorMessage } from "@/lib/client/api";
import { useAction } from "@/lib/client/use-action";
import { locationAge, serviceLabel } from "@/lib/format";
import type { Booking, Partner } from "@/lib/types";

/**
 * Dispatch actions: assign by hand or broadcast. The backend accepts both only while the
 * booking is pending_admin_review, so in any other status the buttons show but are disabled.
 * `compact` = small side-by-side buttons for table rows.
 */
export function BookingActions({ booking, compact = false }: { booking: Booking; compact?: boolean }) {
  const { run } = useAction();
  const base = `/admin/bookings/${booking.id}`;
  const disabled = booking.status !== "pending_admin_review";

  return (
    <div className={compact ? "flex gap-2" : "flex flex-col gap-2"}>
      <AssignDialog booking={booking} compact={compact} disabled={disabled} />
      <ActionDialog
        fullWidth={!compact}
        size={compact ? "sm" : "md"}
        disabled={disabled}
        label={
          <>
            <Radio className="size-4" aria-hidden />
            {compact ? "Broadcast" : "Broadcast to nearby partners"}
          </>
        }
        title="Broadcast this booking"
        description={
          <>
            Every active, free {serviceLabel(booking.service).toLowerCase()} within 10 km gets the offer for 10 minutes,
            then 20 km for 10 more. The first to accept gets the job. If nobody does, the customer decides whether to keep
            searching.
          </>
        }
        confirmLabel="Start broadcast"
        onConfirm={async () => (await run(() => api(`${base}/broadcast`, { body: {} }), { success: "Broadcast started" })).ok}
      />
    </div>
  );
}

function AssignDialog({ booking, compact, disabled }: { booking: Booking; compact: boolean; disabled: boolean }) {
  const { run, busy } = useAction();
  const [open, setOpen] = useState(false);
  const [partners, setPartners] = useState<Partner[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [picked, setPicked] = useState<number[]>([]);

  /** Opens the dialog and loads who is free for this service right now. */
  async function openDialog() {
    setOpen(true);
    setPartners(null);
    setLoadError(null);
    setPicked([]);
    try {
      const list = await api<Partner[]>(
        `/admin/partners?service_category_id=${booking.service_category_id}&available=true`,
      );
      setPartners(list);
      // The customer's own request first, if they're free.
      const preferred = booking.preferred_partner?.id;
      if (preferred && list.some((p) => p.id === preferred)) setPicked([preferred]);
    } catch (e) {
      setLoadError(errorMessage(e));
    }
  }

  function toggle(id: number) {
    setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const result = await run(
      () => api(`/admin/bookings/${booking.id}/manual_assign`, { body: { partner_ids: picked } }),
      { success: picked.length === 1 ? "Offer sent" : `Offer sent to ${picked.length} partners` },
    );
    if (result.ok) setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        disabled={disabled}
        className={buttonClass("primary", compact ? "sm" : "md", compact ? undefined : "w-full justify-start")}
      >
        <UserPlus className="size-4" aria-hidden />
        {compact ? "Assign" : "Assign partners"}
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        wide
        title={`Assign #${booking.id}`}
        description={
          <>
            Free, active {serviceLabel(booking.service).toLowerCase()}s. Each one you pick gets a 10-minute offer; the first to
            accept gets the job. If all decline, the booking comes back to review.
          </>
        }
      >
        <form onSubmit={submit} className="flex min-h-0 flex-col">
          <div className="min-h-0 overflow-y-auto">
            {loadError && <p className="px-5 py-4 text-sm text-stop">{loadError}</p>}
            {!partners && !loadError && <p className="px-5 py-6 text-sm text-steel">Loading partners…</p>}
            {partners && partners.length === 0 && (
              <p className="px-5 py-6 text-sm text-steel">
                Nobody offering {serviceLabel(booking.service).toLowerCase()} is free right now. Try a broadcast, or check
                again in a few minutes.
              </p>
            )}
            {partners && partners.length > 0 && (
              <ul>
                {partners.map((p) => {
                  const svc = p.services.find((s) => s.service_category_id === booking.service_category_id);
                  const checked = picked.includes(p.id);
                  return (
                    <li key={p.id} className="border-b border-rule last:border-0">
                      <label className={cx("flex cursor-pointer items-center gap-3 px-5 py-3 hover:bg-sunken", checked && "bg-van-wash")}>
                        <input type="checkbox" checked={checked} onChange={() => toggle(p.id)} className="size-4 accent-van" />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold">
                            {p.partner_name}
                            {booking.preferred_partner?.id === p.id && (
                              <span className="ml-2 rounded bg-hivis px-1.5 text-xs font-semibold">Customer asked for them</span>
                            )}
                          </p>
                          <p className="truncate text-xs text-steel">
                            {[p.email, svc?.experience, locationAge(p.location_updated_at)].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                        <AvailabilityBadge partner={p} />
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-rule bg-sunken px-5 py-3">
            <span className="text-sm text-steel">{picked.length} selected</span>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <button type="submit" disabled={busy || picked.length === 0} className={buttonClass("primary")}>
                {busy ? "Sending…" : picked.length > 1 ? `Send offer to ${picked.length}` : "Send offer"}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </>
  );
}
