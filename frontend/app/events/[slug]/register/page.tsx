import Link from "next/link";
import { notFound } from "next/navigation";
import { catalog, formatFee, type Event } from "@/lib/catalog";
import RegistrationForm from "./registration-form";

export const metadata = { title: "Registration" };

export default async function Register({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await catalog<Event>(`events/${encodeURIComponent(slug)}`);
  if (!event) notFound();
  return (
    <section className="inner prose-page">
      <Link href={`/events/${slug}`}>Back to event</Link>
      <h1>Register for {event.title}</h1>
      <p>{event.demo ? "Demo fee" : "Entry fee"} · {formatFee(event.feePaise)}</p>
      {event.registrationOpen ? <RegistrationForm slug={slug} demo={event.demo} /> : <p>Registration is currently unavailable.</p>}
    </section>
  );
}
