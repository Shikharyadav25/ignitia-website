"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginForm({ destination }: { destination: string }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/account/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(fields)),
        signal: AbortSignal.timeout(45_000),
      });
      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        throw new Error(problem?.detail ?? "The account service is unavailable. Try again.");
      }
      router.replace(destination);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Try again in a moment.");
      setBusy(false);
    }
  }

  return (
    <>
      <h1>{mode === "login" ? "Log in" : "Create an account"}</h1>
      <p>Use an Ignitia account to register for events and find your bookings.</p>
      <form className="registration" onSubmit={submit}>
        <label>Username<input name="username" autoComplete="username" required pattern="[A-Za-z0-9_\-]{3,32}" minLength={3} maxLength={32} /></label>
        <label>Password<input name="password" type="password" required minLength={12} maxLength={128}
          autoComplete={mode === "login" ? "current-password" : "new-password"} /></label>
        {mode === "signup" && <p>Use at least 12 characters for your password.</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}</button>
      </form>
      <div className="account-links">
        <button type="button" className="button secondary" disabled={busy} onClick={() => {
          setError("");
          setMode(mode === "login" ? "signup" : "login");
        }}>{mode === "login" ? "Create an account" : "Back to log in"}</button>
        <Link href="/account">My bookings</Link>
      </div>
    </>
  );
}
