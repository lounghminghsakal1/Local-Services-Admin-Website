import { NextResponse, type NextRequest } from "next/server";
import { BACKEND_UNREACHABLE, callBackend } from "@/lib/server/backend";
import { isSameOrigin, jsonError, readJsonBody } from "@/lib/server/http";
import { PROFILE_COOKIE, SESSION_COOKIE, clearedCookie } from "@/lib/session-cookie";

/**
 * BFF proxy: /api/admin/... → BACKEND_API_BASE_URL/admin/...
 *
 * - Only admin endpoints are reachable through it.
 * - Attaches the token from the httpOnly cookie; the browser never sees it.
 * - Blocks cross-site writes and non-JSON bodies.
 * - Clears the cookies when the backend says the session is gone (401).
 * - Passes the backend's { status, data, errors, message } envelope through.
 */
const ALLOWED_ROOTS = new Set(["admin"]);

async function forward(request: NextRequest, context: RouteContext<"/api/[...path]">) {
  const { path } = await context.params;
  const safe = path.length > 0 && ALLOWED_ROOTS.has(path[0]) && path.every((s) => s && s !== "." && s !== ".." && !/[\\/]/.test(s));
  if (!safe) return jsonError(404, "not_found", "This API route doesn't exist.");

  const method = request.method.toUpperCase();
  if (method !== "GET" && !isSameOrigin(request)) {
    return jsonError(403, "forbidden_origin", "This request was blocked for your security.");
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return jsonError(401, "unauthorized", "Please sign in again.");

  let body: string | undefined;
  if (method !== "GET" && method !== "HEAD") {
    const read = await readJsonBody(request);
    if (read.error) return read.error;
    body = read.body;
  }

  let result;
  try {
    result = await callBackend(`/${path.map(encodeURIComponent).join("/")}`, {
      method,
      token,
      body,
      search: request.nextUrl.search,
    });
  } catch {
    return jsonError(503, "backend_unreachable", BACKEND_UNREACHABLE);
  }

  const response =
    result.status === 204 || result.json === null
      ? new NextResponse(null, { status: result.status === 200 ? 204 : result.status })
      : NextResponse.json(result.json, { status: result.status });
  if (result.status === 401) {
    response.cookies.set(SESSION_COOKIE, "", clearedCookie);
    response.cookies.set(PROFILE_COOKIE, "", clearedCookie);
  }
  return response;
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const PUT = forward;
export const DELETE = forward;
