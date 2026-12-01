import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import type { Tone } from "@/lib/format";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "hivis";
type ButtonSize = "sm" | "md";

export function buttonClass(variant: ButtonVariant = "secondary", size: ButtonSize = "md", extra?: string) {
  return cx(
    "inline-flex items-center justify-center gap-1.5 rounded-md font-semibold whitespace-nowrap transition-colors",
    "disabled:cursor-not-allowed disabled:opacity-55",
    size === "sm" ? "h-8 px-2.5 text-[0.8125rem]" : "h-9 px-3.5 text-sm",
    variant === "primary" && "bg-van text-white hover:bg-van-strong",
    variant === "secondary" && "border border-rule-strong bg-paper text-ink hover:bg-sunken",
    variant === "ghost" && "text-ink-3 hover:bg-ink/5 hover:text-ink",
    variant === "danger" && "border border-stop/40 bg-paper text-stop hover:bg-stop-wash",
    variant === "hivis" && "bg-hivis text-ink hover:brightness-95",
    extra,
  );
}

export function Button({
  variant,
  size,
  className,
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button type="button" className={buttonClass(variant, size, className)} {...props} />;
}

export function LinkButton({
  variant,
  size,
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

const toneClass: Record<Tone, string> = {
  hivis: "bg-hivis text-ink",
  van: "bg-van-wash text-van-strong",
  teal: "bg-teal-wash text-teal",
  go: "bg-go-wash text-go",
  warn: "bg-warn-wash text-warn",
  stop: "bg-stop-wash text-stop",
  neutral: "bg-ink/8 text-ink-2",
  muted: "bg-transparent text-steel ring-1 ring-inset ring-rule-strong",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex items-center rounded px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap", toneClass[tone], className)}>
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-1 inline-block text-sm text-steel hover:text-van">
            {back.label}
          </Link>
        )}
        <h1 className="display text-[2rem] text-ink">{title}</h1>
        {description && <div className="mt-1 max-w-2xl text-steel">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** A titled surface. Used for groups that belong together, not for every element. */
export function Section({
  title,
  description,
  actions,
  children,
  className,
  flush,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  /** No inner padding (tables run edge to edge). */
  flush?: boolean;
}) {
  return (
    <section className={cx("rounded-lg border border-rule bg-paper", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule px-4 py-3">
          <div>
            {title && <h2 className="text-[0.9375rem] font-semibold text-ink">{title}</h2>}
            {description && <p className="text-sm text-steel">{description}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={flush ? "" : "p-4"}>{children}</div>
    </section>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="overflow-x-auto">{children}</div>;
}

export function KeyValues({ items, columns = 1 }: { items: [ReactNode, ReactNode][]; columns?: 1 | 2 }) {
  return (
    <dl className={cx("grid gap-x-6 gap-y-3 text-sm", columns === 2 && "sm:grid-cols-2")}>
      {items.map(([label, value], i) => (
        <div key={i} className="min-w-0">
          <dt className="text-steel">{label}</dt>
          <dd className="mt-0.5 break-words text-ink">{value ?? "-"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="px-4 py-10 text-center">
      <p className="font-semibold text-ink">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-md text-sm text-steel">{children}</div>}
    </div>
  );
}

export function ErrorState({ message, title = "Couldn't load this page" }: { message: string; title?: string }) {
  return (
    <div role="alert" className="rounded-lg border border-stop/30 bg-stop-wash px-4 py-3 text-sm text-stop">
      <p className="font-semibold">{title}</p>
      <p className="mt-0.5">{message}</p>
    </div>
  );
}

export function PersonCell({ name, phone, href }: { name: string | null; phone: string; href?: string }) {
  const label = name || phone;
  return (
    <div className="min-w-0">
      {href ? (
        <Link href={href} className="font-medium text-ink hover:text-van">
          {label}
        </Link>
      ) : (
        <span className="font-medium">{label}</span>
      )}
      {name && <div className="tnum text-xs text-steel">{phone}</div>}
    </div>
  );
}
