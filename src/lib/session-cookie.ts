// Shared by proxy.ts, route handlers and server data loaders.
// `__Host-` in production: Secure, Path=/, no Domain, so no subdomain can overwrite it.
const prefix = process.env.NODE_ENV === "production" ? "__Host-" : "";

/** The backend JWT (httpOnly: the browser never reads it). */
export const SESSION_COOKIE = `${prefix}ls_admin`;

/** Name and email of the signed-in admin, for the sidebar (the API has no /me). */
export const PROFILE_COOKIE = `${prefix}ls_admin_profile`;

/** Backend tokens last 24 hours and can't be refreshed. */
export const SESSION_MAX_AGE_SECONDS = 24 * 60 * 60;

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_MAX_AGE_SECONDS,
};

export const clearedCookie = { ...sessionCookieOptions, maxAge: 0 };
