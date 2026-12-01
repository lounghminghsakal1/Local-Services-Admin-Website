import { NextResponse, type NextRequest } from "next/server";
import { BACKEND_UNREACHABLE, backendError, callBackend } from "@/lib/server/backend";
import { isSameOrigin, jsonError } from "@/lib/server/http";
import { PROFILE_COOKIE, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session-cookie";

type LoginData = { token?: string; user?: { name?: string; email?: string; role?: string } };

// POST /api/auth/login { email, password }
// Signs in at /admin/login and keeps the JWT in an httpOnly cookie.
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return jsonError(403, "forbidden_origin", "This request was blocked for your security.");
  const body = (await request.json().catch(() => null)) as { email?: unknown; password?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || !password) return jsonError(400, "parameter_missing", "Enter your email and password.");

  let result;
  try {
    result = await callBackend("/admin/login", { method: "POST", body: { email, password } });
  } catch {
    return jsonError(503, "backend_unreachable", BACKEND_UNREACHABLE);
  }
  if (result.status === 401) return jsonError(401, "invalid_credentials", "Invalid email or password.");
  if (result.status >= 400) {
    const error = backendError(result.json, result.status);
    return jsonError(result.status, error.code, error.message);
  }

  const { token, user } = ((result.json as { data?: LoginData } | null)?.data ?? {}) as LoginData;
  if (!token || user?.role !== "admin") return jsonError(403, "not_admin", "This account isn't an admin.");

  const profile = { name: user.name ?? "Admin", email: user.email ?? email };
  const response = NextResponse.json({ user: profile });
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
  response.cookies.set(PROFILE_COOKIE, JSON.stringify(profile), sessionCookieOptions);
  return response;
}
