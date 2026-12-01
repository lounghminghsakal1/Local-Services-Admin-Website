import "server-only";

import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { PROFILE_COOKIE, SESSION_COOKIE } from "@/lib/session-cookie";
import type { AdminProfile } from "@/lib/types";
import { BACKEND_UNREACHABLE, backendError, callBackend } from "./backend";

export type QueryValue = string | number | boolean | null | undefined;
export type Loaded<T> = { ok: true; data: T } | { ok: false; status: number; message: string };

export function toSearch(query?: Record<string, QueryValue>): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === null || value === undefined) continue;
    const text = String(value).trim();
    if (text) params.set(key, text);
  }
  const search = params.toString();
  return search ? `?${search}` : "";
}

/**
 * Read-only backend call for Server Components; returns the envelope's `data`.
 * Mutations go through the browser → /api proxy instead. Errors come back as
 * values so a page can show an inline message; a dead session sends the admin
 * back to sign in.
 */
export async function load<T>(
  path: string,
  query?: Record<string, QueryValue>,
  options: { notFoundOn404?: boolean; auth?: boolean } = {},
): Promise<Loaded<T>> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token && options.auth !== false) redirect("/login");

  let result;
  try {
    result = await callBackend(path, { token: options.auth === false ? undefined : token, search: toSearch(query) });
  } catch {
    return { ok: false, status: 503, message: BACKEND_UNREACHABLE };
  }

  // Server Components can't clear cookies, so a route handler does it.
  if (result.status === 401) redirect("/api/auth/session-ended?reason=expired");
  if (result.status === 403) redirect("/api/auth/session-ended?reason=forbidden");
  if (result.status === 404 && options.notFoundOn404) notFound();
  if (result.status >= 400) return { ok: false, status: result.status, message: backendError(result.json, result.status).message };
  return { ok: true, data: (result.json as { data: T } | null)?.data as T };
}

export async function getProfile(): Promise<AdminProfile | null> {
  const raw = (await cookies()).get(PROFILE_COOKIE)?.value;
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as Partial<AdminProfile>;
    return { name: String(p.name ?? "Admin"), email: String(p.email ?? "") };
  } catch {
    return null;
  }
}

/** Reads a single string search param (Next gives string | string[] | undefined). */
export function param(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v?.trim() ? v.trim() : undefined;
}
