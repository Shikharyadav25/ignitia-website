import Link from "next/link";
import { notFound } from "next/navigation";
import { catalog, formatCategory, formatDay, formatFee, formatTime, type Event } from "@/lib/catalog";

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await catalog<Event>(`events/${encodeURIComponent(slug)}`);
  if (!event) notFound();
  return (
    <section className="inner prose-page">
      <Link href="/events">All events</Link>
      <p className="imprint">{formatCategory(event.category)}</p>
      <h1>{event.title}</h1>
      {event.demo && <p>Demo event. Dates, venues and fees are illustrative.</p>}
      <p>{event.description}</p>
      <dl className="facts">
        <div><dt>When</dt><dd>{event.startsAt ? `${formatDay(event.startsAt)}, ${formatTime(event.startsAt)}` : "TBA"}</dd></div>
        <div><dt>Venue</dt><dd>{event.venue ?? "TBA"}</dd></div>
        <div><dt>Fee</dt><dd>{formatFee(event.feePaise)}</dd></div>
      </dl>
      {event.rules.length > 0 && <section><h2>Rules</h2><ul>{event.rules.map((rule, index) => <li key={index}>{rule}</li>)}</ul></section>}
      {event.contactNote && <p>{event.contactNote}</p>}
      {event.registrationOpen ? <Link className="button" href={`/events/${slug}/register`}>{event.feePaise ? "Book and pay" : "Register free"}</Link> :
        <p>{event.registrationStatus === "CLOSED" ? "Registration is closed." : "Registration has yet to open."}</p>}
    </section>
  );
}
