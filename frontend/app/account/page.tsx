"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Booking } from "@/lib/booking";
import { formatFee } from "@/lib/catalog";

export default function AccountPage() {
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>();
  const [message, setMessage] = useState("");
  const [signedOut, setSignedOut] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const request = new AbortController();
    const timeout = window.setTimeout(() => request.abort("timeout"), 45_000);
    fetch("/api/account/bookings", { cache: "no-store", signal: request.signal }).then(async response => {
      if (request.signal.aborted) return;
      if (response.status === 401) return setSignedOut(true);
      if (!response.ok) throw new Error();
      setBookings(await response.json() as Booking[]);
    }).catch(() => {
      if (!request.signal.aborted || request.signal.reason === "timeout") setMessage("Your bookings could not load. Refresh to try again.");
    }).finally(() => window.clearTimeout(timeout));
    return () => { window.clearTimeout(timeout); request.abort(); };
  }, []);

  async function logout() {
    setBusy(true);
    try {
      const response = await fetch("/api/account/logout", {
        method: "POST", headers: { "X-Ignitia-Request": "1" }, signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) throw new Error();
      router.replace("/login");
    } catch {
      setMessage("We could not sign you out. Try again.");
      setBusy(false);
    }
  }

  return (
    <section className="inner prose-page">
      <h1>My bookings</h1>
      {signedOut && <Link className="button" href="/login">Log in</Link>}
      {!bookings && !signedOut && !message && <p role="status">Loading your bookings…</p>}
      {message && <p className="form-error" role="alert">{message}</p>}
      {bookings && (
        <>
          {bookings.length ? <ul className="index-list">{bookings.map(booking => (
            <li key={booking.token}>
              <Link href={`/booking/${booking.token}`}>{booking.eventTitle}</Link>
              <p>{formatFee(booking.amountPaise)} · {booking.status === "CONFIRMED" ? "Confirmed" : "Payment pending"}</p>
            </li>
          ))}</ul> : <p>You haven’t booked any events yet.</p>}
          <div className="account-links">
            <Link href="/events">Browse events</Link>
            <button className="button secondary" onClick={logout} disabled={busy}>Log out</button>
          </div>
        </>
      )}
    </section>
  );
}
