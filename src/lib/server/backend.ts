import "server-only";

// 127.0.0.1, not localhost: Node tries IPv6 ::1 first, and Rails in WSL listens on IPv4 only.
export const backendApiBaseUrl = (process.env.BACKEND_API_BASE_URL || "http://127.0.0.1:3000/api/v1").replace(/\/+$/, "");

export type BackendError = { code: string; message: string; messages: string[] };
export type BackendResult = { status: number; json: unknown };

const DEFAULT_TIMEOUT_MS = 20_000;

/**
 * Calls the Rails API from the Next.js server. Only the headers set here are
 * sent: browser cookies and headers are never forwarded.
 * Throws only on network failure or timeout; HTTP errors are returned.
 */
export async function callBackend(
  path: string,
  init: { method?: string; token?: string; body?: unknown; search?: string; timeoutMs?: number } = {},
): Promise<BackendResult> {
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new Error("Backend paths must be relative and start with a single /");
  }
  const method = init.method ?? "GET";
  const headers = new Headers({ Accept: "application/json" });
  if (init.body !== undefined) headers.set("Content-Type", "application/json");
  if (init.token) headers.set("Authorization", `Bearer ${init.token}`);

  const target = `${path}${init.search ?? ""}`;
  const started = performance.now();
  let response: Response;
  try {
    response = await fetch(`${backendApiBaseUrl}${target}`, {
      method,
      headers,
      body: init.body === undefined ? undefined : typeof init.body === "string" ? init.body : JSON.stringify(init.body),
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(init.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
  } catch (error) {
    log(method, target, "failed", started, error instanceof Error ? error.message : String(error));
    throw error;
  }

  const text = await response.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }
  log(method, target, response.status, started, response.status >= 400 ? backendError(json, response.status).message : undefined);
  return { status: response.status, json };
}

/** The backend answers errors as { status: "failure", errors: string | string[], message }. */
export function backendError(json: unknown, status: number): BackendError {
  const body = json as { errors?: unknown; message?: unknown } | null;
  const raw = body?.errors;
  const messages = Array.isArray(raw) ? raw.map(String) : typeof raw === "string" && raw.trim() ? [raw] : [];
  const code = typeof body?.message === "string" ? body.message : `http_${status}`;
  if (status === 404) return { code, messages, message: "That record doesn't exist." };
  if (messages.length) return { code, messages, message: messages.join("\n") };
  if (status >= 500) return { code, messages, message: "The backend hit an error. Try again in a moment." };
  return { code, messages, message: `The request failed (${status}).` };
}

export const BACKEND_UNREACHABLE = `Couldn't reach the backend at ${backendApiBaseUrl}. Check that the Rails server is running.`;

// Calls run on the Next.js server, so they never show in the browser's Network
// tab. In development each one is printed in the `npm run dev` terminal:
//   [backend] GET /admin/bookings?status=all → 200 in 41 ms
function log(method: string, target: string, status: number | string, started: number, note?: string) {
  if (process.env.NODE_ENV === "production" && typeof status === "number" && status < 500) return;
  const ms = Math.round(performance.now() - started);
  console.log(`[backend] ${method} ${target} → ${status} in ${ms} ms${note ? ` (${note})` : ""}`);
}
