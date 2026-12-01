import type { Metadata } from "next";
import Image from "next/image";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

const REASONS: Record<string, string> = {
  expired: "Your session ended (sessions last 24 hours). Sign in again to continue.",
  forbidden: "That account can't use the dispatch console. Sign in with an admin account.",
};

// Seeded development admin (local_services_bd db/seeds.rb). Never shown in production.
const DEMO = process.env.NODE_ENV === "production" ? null : { email: "mingh@example.com", password: "Mingh@123" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const reason = typeof params.reason === "string" ? REASONS[params.reason] : undefined;
  const nextParam = typeof params.next === "string" ? params.next : "/";
  // Only same-site paths, never "//host" or absolute URLs.
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";

  return (
    <main className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <section className="hidden flex-col justify-between bg-ink p-10 text-white lg:flex">
        <div className="flex items-center gap-2.5">
          <Image src="/logo.svg" alt="" width={40} height={40} priority className="size-10 shrink-0 rounded-[22%]" />
          <p className="display text-xl">HomeServe Dispatch</p>
        </div>
        <div className="max-w-md">
          <p className="display text-5xl leading-[0.95]">Every booking, from request to finished job.</p>
          <p className="mt-4 text-white/70">
            Review new requests, send them to the right partner, and step in when a search runs dry.
          </p>
        </div>
        <p className="text-sm text-white/50">For HomeServe operations staff only.</p>
      </section>

      <section className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <Image src="/logo.svg" alt="" width={40} height={40} priority className="size-10 shrink-0 rounded-[22%]" />
            <p className="display text-xl">HomeServe Dispatch</p>
          </div>
          <h1 className="display text-3xl">Sign in</h1>
          <p className="mt-1 text-steel">Use the email and password of your admin account.</p>
          {reason && (
            <p role="status" className="mt-4 rounded-md bg-hivis-wash px-3 py-2 text-sm text-ink">
              {reason}
            </p>
          )}
          <LoginForm next={next} demo={DEMO} />
        </div>
      </section>
    </main>
  );
}
