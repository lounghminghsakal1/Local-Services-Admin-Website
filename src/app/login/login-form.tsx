"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type FormEvent } from "react";
import { api, errorMessage } from "@/lib/client/api";
import { buttonClass } from "@/components/ui";

export function LoginForm({ next, demo }: { next: string; demo: { email: string; password: string } | null }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/auth/login", { body: { email, password } });
      // Full page load so the console renders with the new session cookie.
      window.location.assign(next);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <label className="block text-sm font-medium">
        Email
        <input
          type="email"
          name="email"
          autoComplete="username"
          required
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@homeserve.com"
          className="field-input mt-1 h-10 text-base"
        />
      </label>
      <label className="block text-sm font-medium">
        Password
        <span className="relative mt-1 block">
          <input
            type={show ? "text" : "password"}
            name="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field-input h-10 pr-10 text-base"
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 grid w-10 place-items-center text-steel hover:text-ink"
          >
            {show ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          </button>
        </span>
      </label>
      {error && (
        <p role="alert" className="text-sm whitespace-pre-line text-stop">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className={buttonClass("primary", "md", "h-10 w-full")}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
      {demo && (
        <button
          type="button"
          onClick={() => {
            setEmail(demo.email);
            setPassword(demo.password);
          }}
          className="text-sm text-van hover:underline"
        >
          Use the demo admin ({demo.email})
        </button>
      )}
    </form>
  );
}
