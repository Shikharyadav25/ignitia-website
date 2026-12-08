import { notFound } from "next/navigation";
import BookingStatus from "./status";

export const metadata = { title: "Booking", robots: { index: false, follow: false }, referrer: "no-referrer" as const };

export default async function BookingPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) notFound();
  return <section className="inner prose-page"><h1>Your booking</h1><BookingStatus token={token} /></section>;
}
