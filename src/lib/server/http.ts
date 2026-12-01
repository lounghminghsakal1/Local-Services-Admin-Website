import "server-only";

import { NextResponse, type NextRequest } from "next/server";

export function jsonError(status: number, code: string, message: string, details?: unknown) {
  return NextResponse.json({ error: { code, message, ...(details ? { details } : {}) } }, { status });
}

/**
 * Blocks cross-site writes (CSRF): the Origin header, when present, must be this
 * site. Browsers always send Origin on cross-site POST/PATCH/DELETE.
 */
export function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") !== "cross-site";
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

const MAX_BODY_BYTES = 1_000_000;

/** Reads a JSON request body (as text, for forwarding). Returns a response on bad input. */
export async function readJsonBody(request: NextRequest): Promise<{ body?: string; error?: NextResponse }> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return { error: jsonError(413, "payload_too_large", "That request is too large.") };
  const text = await request.text();
  if (!text) return {};
  if (text.length > MAX_BODY_BYTES) return { error: jsonError(413, "payload_too_large", "That request is too large.") };
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return { error: jsonError(415, "unsupported_media_type", "Send JSON to this API.") };
  }
  try {
    JSON.parse(text);
  } catch {
    return { error: jsonError(400, "bad_json", "The request body isn't valid JSON.") };
  }
  return { body: text };
}
