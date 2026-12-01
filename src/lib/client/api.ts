// Browser → this site's own /api (the BFF). The session token lives in an
// httpOnly cookie the browser can't read; the BFF attaches it server-side.

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message);
  }
}

let redirecting = false;

type ErrorBody = {
  // The BFF's own errors.
  error?: { code?: string; message?: string };
  // The backend envelope: errors is a string or a list.
  errors?: string | string[] | null;
  message?: string | null;
};

/**
 * Calls the BFF. Backend responses come wrapped as { status, data, errors, message };
 * this returns `data` (or the whole body when there is no envelope).
 */
export async function api<T = unknown>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  if (!path.startsWith("/") || path.startsWith("//")) throw new Error("API paths must start with a single /");
  const method = options.method ?? (options.body === undefined ? "GET" : "POST");
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: "same-origin",
      headers: { Accept: "application/json", ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError("Couldn't reach the admin server. Check your connection and try again.", 0);
  }

  if (response.status === 204) return undefined as T;
  const json = (await response.json().catch(() => null)) as (ErrorBody & { data?: unknown; status?: unknown }) | null;

  if (response.status === 401 && !path.startsWith("/auth/") && !redirecting) {
    redirecting = true;
    const next = `${window.location.pathname}${window.location.search}`;
    window.location.assign(`/login?${new URLSearchParams({ reason: "expired", next })}`);
  }
  if (!response.ok) {
    throw new ApiError(messageFrom(json, response.status), response.status, json?.error?.code ?? json?.message ?? undefined);
  }
  if (json && typeof json === "object" && "status" in json && "data" in json) return json.data as T;
  return json as T;
}

function messageFrom(json: ErrorBody | null, status: number): string {
  if (json?.error?.message) return json.error.message;
  const errors = json?.errors;
  if (Array.isArray(errors) && errors.length) return errors.join("\n");
  if (typeof errors === "string" && errors.trim()) return errors;
  if (status === 404) return "That record doesn't exist.";
  return `The request failed (${status}).`;
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Something went wrong. Try again.";
}
