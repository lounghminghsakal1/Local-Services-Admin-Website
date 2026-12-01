"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button, buttonClass, cx } from "./ui";

/**
 * Native <dialog>: focus trap, Esc to close and an inert background for free.
 * Rendered into <body> (only while open) so it never inherits styles from where the
 * trigger sits, e.g. a table cell's `white-space: nowrap`.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  if (!open) return null;
  return createPortal(
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="modal-title"
      className={cx(
        "m-auto max-h-[calc(100vh-2rem)] overflow-hidden rounded-lg border border-rule bg-paper p-0 text-left text-ink whitespace-normal shadow-2xl",
        wide ? "w-[min(60rem,calc(100vw-2rem))]" : "w-[min(30rem,calc(100vw-2rem))]",
      )}
    >
      <div className="flex max-h-[calc(100vh-2rem-2px)] flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-rule px-5 py-4">
          <div>
            <h2 id="modal-title" className="display text-xl">
              {title}
            </h2>
            {description && <div className="mt-1 text-sm text-steel">{description}</div>}
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close">
            <X className="size-4" aria-hidden />
          </Button>
        </div>
        {children}
      </div>
    </dialog>,
    document.body,
  );
}

export type ReasonMode = "required" | "optional" | "none";

/**
 * A button that opens a confirm dialog with an optional reason field (and any
 * extra named fields passed as children), then runs `onConfirm(formData)`.
 * The dialog closes when `onConfirm` resolves to true.
 */
export function ActionDialog({
  label,
  variant = "secondary",
  size = "md",
  title,
  description,
  confirmLabel,
  confirmVariant = "primary",
  reason = "none",
  reasonLabel = "Reason",
  reasonPlaceholder,
  children,
  onConfirm,
  disabled,
  fullWidth,
}: {
  label: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger" | "hivis";
  size?: "sm" | "md";
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  confirmVariant?: "primary" | "secondary" | "danger" | "hivis";
  reason?: ReasonMode;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  children?: ReactNode;
  onConfirm: (form: FormData) => Promise<boolean>;
  disabled?: boolean;
  fullWidth?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      if (await onConfirm(new FormData(event.currentTarget))) setOpen(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className={buttonClass(variant, size, fullWidth ? "w-full justify-start" : undefined)}
      >
        {label}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={title} description={description}>
        <form onSubmit={submit} className="flex min-h-0 flex-col">
          <div className="space-y-4 overflow-y-auto px-5 py-4">
            {children}
            {reason !== "none" && (
              <label className="block text-sm font-medium">
                {reasonLabel}
                {reason === "optional" && <span className="font-normal text-steel"> (optional)</span>}
                <textarea
                  name="reason"
                  required={reason === "required"}
                  rows={3}
                  maxLength={500}
                  placeholder={reasonPlaceholder}
                  className="field-input mt-1"
                />
              </label>
            )}
          </div>
          <div className="flex justify-end gap-2 border-t border-rule bg-sunken px-5 py-3">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Keep as is
            </Button>
            <button type="submit" disabled={busy} className={buttonClass(confirmVariant)}>
              {busy ? "Working…" : confirmLabel}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
