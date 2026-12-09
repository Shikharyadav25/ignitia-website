"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { readBookingService } from "@/lib/booking-service";

export default function LoginForm({ destination }: { destination: string }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [progress, setProgress] = useState("");
  const busy = progress !== "";
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    setProgress("Connecting to the booking service…");
    setError("");
    try {
      const health = await readBookingService("health");
      if (!health.ok) throw new Error("The booking service is unavailable. Try again.");
      setProgress(mode === "login" ? "Logging in…" : "Creating your account…");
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
      window.location.replace(destination);
    } catch (failure) {
      setError(failure instanceof DOMException || failure instanceof TypeError
        ? "The connection was interrupted. If you just created an account, try logging in."
        : failure instanceof Error ? failure.message : "Try again in a moment.");
      setProgress("");
    }
  }

  return (
    <>
      <h1>{mode === "login" ? "Log in" : "Create an account"}</h1>
      <p>{mode === "login" ? "Log in with your IGNITIA username to register for events and see your bookings." : "Create your IGNITIA account to register for events and keep your bookings in one place."}</p>
      <form className="registration" onSubmit={submit}>
        <label>Username<input name="username" autoComplete="username" required pattern="[A-Za-z0-9_\-]{3,32}" minLength={3} maxLength={32} /></label>
        <label>Password<input name="password" type="password" required minLength={12} maxLength={128}
          autoComplete={mode === "login" ? "current-password" : "new-password"} /></label>
        {mode === "signup" && <p>Choose a username with 3–32 letters, numbers, underscores or hyphens and a password with at least 12 characters.</p>}
        {progress && <p role="status">{progress}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button" disabled={busy}>{mode === "login" ? "Log in" : "Create account"}</button>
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
