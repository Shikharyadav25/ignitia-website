"use client";

import Script from "next/script";
import { useCallback, useEffect, useState } from "react";
import { bookingRequest, type Booking } from "@/lib/booking";
import { formatFee } from "@/lib/catalog";

type Result = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayOptions = {
  key: string; order_id: string; amount: number; currency: string; name: string; description: string;
  handler: (payment: Result) => void;
  modal: { ondismiss: () => void };
};
type RazorpayWindow = Window & { Razorpay?: new (options: RazorpayOptions) => { open: () => void } };

export default function BookingStatus({ token }: { token: string }) {
  const [booking, setBooking] = useState<Booking>();
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [polling, setPolling] = useState(false);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    try {
      const next = await bookingRequest(`bookings/${token}`, signal ? { signal } : undefined);
      if (signal?.aborted) return;
      setBooking(next);
      if (next.status === "CONFIRMED") {
        setPolling(false);
        setError("");
      }
    } catch (failure) {
      if (!(failure instanceof DOMException && failure.name === "AbortError")) setError(failure instanceof Error ? failure.message : "Unable to check this booking.");
    }
  }, [token]);

  useEffect(() => {
    const request = new AbortController();
    const timer = setTimeout(() => void refresh(request.signal), 0);
    return () => { clearTimeout(timer); request.abort(); };
  }, [refresh]);

  useEffect(() => {
    if (!polling) return;
    const request = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const until = Date.now() + 60_000;
    async function check() {
      await refresh(AbortSignal.any([request.signal, AbortSignal.timeout(8000)]));
      if (request.signal.aborted) return;
      if (Date.now() < until) timer = setTimeout(check, 5000);
      else setPolling(false);
    }
    timer = setTimeout(check, 3000);
    return () => { clearTimeout(timer); request.abort(); };
  }, [polling, refresh]);

  async function pay() {
    const Razorpay = (window as RazorpayWindow).Razorpay;
    if (!Razorpay || busy) return;
    setError("");
    setBusy(true);
    try {
      const next = await bookingRequest("checkout/retry", { method: "POST", body: JSON.stringify({ token }) });
      setBooking(next);
      if (next.status === "CONFIRMED") {
        setBusy(false);
        return;
      }
      const checkout = next.checkout;
      if (!checkout) throw new Error("Checkout is temporarily unavailable. Keep your booking link and try again later.");
      new Razorpay({
        key: checkout.keyId, order_id: checkout.orderId, amount: checkout.amountPaise, currency: checkout.currency,
        name: checkout.merchantName.toUpperCase(), description: checkout.description,
        modal: { ondismiss: () => { setBusy(false); setPolling(true); } },
        handler: async payment => {
          try {
            const result = await bookingRequest("checkout/verify", { method: "POST", body: JSON.stringify({
              token, orderId: payment.razorpay_order_id, paymentId: payment.razorpay_payment_id,
              signature: payment.razorpay_signature,
            }) });
            setBooking(result);
            setPolling(result.status !== "CONFIRMED");
          } catch {
            setError("Payment is awaiting verification. Use Check status before paying again.");
            setPolling(true);
          } finally {
            setBusy(false);
          }
        },
      }).open();
    } catch (failure) {
      setBusy(false);
      setError(failure instanceof Error ? failure.message : "Checkout could not be started.");
    }
  }

  return (
    <>
      {booking?.eventTitle && <h2>{booking.eventTitle}</h2>}
      {booking?.demo && <p>Demo booking</p>}
      <div role="status">
        {!booking && !error && <p>Checking your booking…</p>}
        {booking?.status === "CONFIRMED" && <p>Confirmed · <strong>{booking.confirmationRef}</strong></p>}
        {booking?.status === "PENDING_PAYMENT" && <p>Payment pending · {formatFee(booking.amountPaise)}</p>}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {booking?.status === "PENDING_PAYMENT" && !booking.checkoutAvailable && <p>Test checkout opens once Razorpay is connected.</p>}
      {booking?.status === "PENDING_PAYMENT" && booking.checkoutAvailable && <>
        <Script src="https://checkout.razorpay.com/v1/checkout.js" onReady={() => setReady(true)}
          onError={() => setError("Razorpay could not load. Reload this booking to try again.")} />
        <div className="booking-actions">
          <button className="button" onClick={pay} disabled={!ready || busy || polling}>{busy ? "Opening checkout…" : "Pay in Razorpay Test Mode"}</button>
          <button className="button secondary" onClick={() => { setError(""); void refresh(); }}>Check status</button>
        </div>
      </>}
      {(booking || error) && <p>Keep this link private. You can use it to return to your booking.</p>}
    </>
  );
}
