export type Checkout = { keyId: string; orderId: string; amountPaise: number; currency: string; merchantName: string; description: string };
export type Booking = {
  token: string;
  status: "PENDING_PAYMENT" | "CONFIRMED";
  requiresPayment: boolean;
  amountPaise: number;
  currency: string;
  confirmationRef: string | null;
  eventTitle: string;
  demo: boolean;
  checkoutAvailable: boolean;
  checkout: Checkout | null;
};

export async function bookingRequest(path: string, options?: RequestInit): Promise<Booking> {
  const response = await fetch("/api/" + path, {
    cache: "no-store", ...options,
    signal: AbortSignal.any([AbortSignal.timeout(45_000), ...(options?.signal ? [options.signal] : [])]),
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.detail ?? "The booking service is unavailable. Try again shortly.");
  return body as Booking;
}
