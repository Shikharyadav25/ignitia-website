"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readBookingService } from "@/lib/booking-service";
import type { Booking } from "@/lib/booking";
import { formatFee } from "@/lib/catalog";

export default function AccountPage() {
  const [username, setUsername] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [bookings, setBookings] = useState<Booking[]>();
  const [message, setMessage] = useState("");
  const [signedOut, setSignedOut] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const request = new AbortController();
    async function loadAccount() {
      try {
        const account = await readBookingService("account", request.signal);
        if (account.status === 401) return setSignedOut(true);
        if (!account.ok) throw new Error("Your account could not load.");
        const profile = await account.json() as { username: string };
        const response = await readBookingService("account/bookings", request.signal);
        if (response.status === 401) return setSignedOut(true);
        if (!response.ok) throw new Error("Your bookings could not load.");
        const nextBookings = await response.json() as Booking[];
        if (request.signal.aborted) return;
        setUsername(profile.username);
        setBookings(nextBookings);
      } catch (failure) {
        if (!request.signal.aborted) setMessage(failure instanceof Error ? failure.message : "Your bookings could not load.");
      }
    }
    void loadAccount();
    return () => request.abort();
  }, [attempt]);

  async function logout() {
    setBusy(true);
    try {
      const response = await fetch("/api/account/logout", {
        method: "POST", headers: { "X-Ignitia-Request": "1" }, signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) throw new Error();
      window.location.replace("/login");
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
      {message && !bookings && <button className="button secondary" onClick={() => {
        setMessage("");
        setAttempt(value => value + 1);
      }}>Try again</button>}
      {bookings && (
        <>
          <p>Signed in as <strong>{username}</strong></p>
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
