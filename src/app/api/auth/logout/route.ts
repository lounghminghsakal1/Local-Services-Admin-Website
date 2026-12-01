import { NextResponse, type NextRequest } from "next/server";
import { isSameOrigin, jsonError } from "@/lib/server/http";
import { PROFILE_COOKIE, SESSION_COOKIE, clearedCookie } from "@/lib/session-cookie";

// POST /api/auth/logout — the backend has no logout endpoint (JWTs simply
// expire after 24 h), so signing out means forgetting the token here.
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return jsonError(403, "forbidden_origin", "This request was blocked for your security.");
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, "", clearedCookie);
  response.cookies.set(PROFILE_COOKIE, "", clearedCookie);
  return response;
}
