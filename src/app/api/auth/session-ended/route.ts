import { NextResponse, type NextRequest } from "next/server";
import { PROFILE_COOKIE, SESSION_COOKIE, clearedCookie } from "@/lib/session-cookie";

// GET /api/auth/session-ended?reason=expired|forbidden
// Server Components can't clear cookies, so they redirect here when the backend
// rejects the token; this clears it and goes to the sign-in page.
export function GET(request: NextRequest) {
  const reason = request.nextUrl.searchParams.get("reason") === "forbidden" ? "forbidden" : "expired";
  const response = NextResponse.redirect(new URL(`/login?reason=${reason}`, request.url));
  response.cookies.set(SESSION_COOKIE, "", clearedCookie);
  response.cookies.set(PROFILE_COOKIE, "", clearedCookie);
  return response;
}
