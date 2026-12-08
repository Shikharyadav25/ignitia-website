"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { bookingRequest } from "@/lib/booking";

export default function RegistrationForm({ slug, demo }: { slug: string; demo: boolean }) {
  const router = useRouter();
  const [account, setAccount] = useState<"loading" | "active" | "signed-out" | "unavailable">("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const last = useRef<{ body: string; key: string } | null>(null);

  useEffect(() => {
    const request = new AbortController();
    fetch("/api/account", {
      cache: "no-store", signal: AbortSignal.any([request.signal, AbortSignal.timeout(45_000)]),
    }).then(response => {
      if (request.signal.aborted) return;
      setAccount(response.ok ? "active" : response.status === 401 ? "signed-out" : "unavailable");
    }).catch(() => {
      if (!request.signal.aborted) setAccount("unavailable");
    });
    return () => request.abort();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    if (demo) {
      if (!last.current) {
        const key = crypto.randomUUID();
        last.current = {
          key,
          body: JSON.stringify({
            eventSlug: slug, fullName: "Demo attendee", email: `demo-${key}@example.invalid`,
            phone: "9999999999", college: "Demo college", studyYear: 2,
          }),
        };
      }
    } else {
      const body = JSON.stringify({
        ...Object.fromEntries(fields), eventSlug: slug, studyYear: Number(fields.get("studyYear")),
        rollNo: fields.get("rollNo") || null,
      });
      if (last.current?.body !== body) last.current = { body, key: crypto.randomUUID() };
    }
    const { body, key } = last.current;
    setBusy(true);
    setError("");
    try {
      const booking = await bookingRequest("registrations", {
        method: "POST", body, headers: { "Idempotency-Key": key },
      });
      router.replace(`/booking/${booking.token}`);
    } catch (failure) {
      if (failure instanceof Error && failure.message === "Sign in to continue.") setAccount("signed-out");
      setError(failure instanceof Error ? failure.message : "Registration could not be submitted.");
      setBusy(false);
    }
  }

  if (account === "loading") return <p role="status">Checking your account…</p>;
  if (account === "unavailable") return <p role="alert">The account service is unavailable. Refresh to try again.</p>;
  if (account === "signed-out") return (
    <Link className="button" href={`/login?next=${encodeURIComponent(`/events/${slug}/register`)}`}>Log in to book</Link>
  );

  return (
    <form className="registration" onSubmit={submit}>
      {demo ? <p>Try the booking with sample attendee details. Paid events use Razorpay Test Mode.</p> : <>
        <p>Your details are used to manage your registration. Save the private booking link after you submit.</p>
        <label>Full name<input required name="fullName" autoComplete="name" minLength={2} maxLength={80} /></label>
        <label>Email<input required name="email" type="email" autoComplete="email" maxLength={254} /></label>
        <label>Mobile number<input required name="phone" type="tel" autoComplete="tel" minLength={10} maxLength={24} /></label>
        <label>College<input required name="college" autoComplete="organization" minLength={2} maxLength={120} /></label>
        <label>Year of study<select required name="studyYear" defaultValue=""><option value="" disabled>Select year</option>
          {[1, 2, 3, 4].map(year => <option key={year} value={year}>Year {year}</option>)}
        </select></label>
        <label>Roll number (optional)<input name="rollNo" pattern="[A-Za-z0-9]{3,20}" maxLength={20} /></label>
      </>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button" disabled={busy}>{busy ? "Saving registration…" : demo ? "Create demo booking" : "Continue"}</button>
    </form>
  );
}
