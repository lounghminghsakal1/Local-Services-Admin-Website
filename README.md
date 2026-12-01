# HomeServe Dispatch (admin website)

Next.js console for HomeServe admins: review new bookings, assign partners by hand or broadcast to
nearby partners, and see every booking and partner. Customers and partners use the Flutter app.

Backend: Rails API `local_services_bd` (`docs/frontend/partner-admin-app.md`, part B).

## Run

```bash
npm install
npm run dev          # http://localhost:3001
```

`.env.local`:

```
BACKEND_API_BASE_URL=http://127.0.0.1:3000/api/v1
```

Use `127.0.0.1`, not `localhost`: Node resolves `localhost` to IPv6 `::1` first, and Rails running in WSL
(`bin/rails s -b 0.0.0.0`) only listens on IPv4. Restart `npm run dev` after changing `.env.local`.

Seeded admin (development): `mingh@example.com` / `Mingh@123` (the sign-in page has a "Use the demo admin" button).

## How it works

- The browser only talks to this site's `/api/*` routes (a small BFF). They call Rails from the server and keep
  the admin JWT in an httpOnly cookie, so the token never reaches browser JavaScript.
- `POST /api/auth/login` → `POST /admin/login`. Tokens last 24 hours; there is no refresh or backend logout,
  so signing out just clears the cookies.
- `/api/admin/*` is proxied as-is to `/admin/*` (bookings, broadcast, manual_assign, partners).

Pages: Overview (pipeline + review queue), Bookings (Needs review / Finding a partner / Booked / History),
Booking detail (Assign partners, Broadcast), Partners.

```bash
npm run lint
npm run typecheck
```
