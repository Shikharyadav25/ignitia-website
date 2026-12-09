import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { catalog, formatCategory, formatEventTime, formatFee, registrationLabel, type Event } from "@/lib/catalog";
import { eventPhoto } from "@/lib/festival-photos";

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await catalog<Event>(`events/${encodeURIComponent(slug)}`);
  if (!event) notFound();

  const photo = eventPhoto(event.slug, event.category);
  return (
    <article className="inner event-details" data-category={event.category}>
      <Link className="text-action" href="/events"><span aria-hidden="true">←</span> All events</Link>
      <div className="event-detail-intro">
        <div>
          <p className="imprint">{formatCategory(event.category)}</p>
          <h1>{event.title}</h1>
          <p className="detail-summary">{event.summary}</p>
          {event.demo && <p className="event-preview-note">Demo event. Dates, venues and fees are illustrative.</p>}
        </div>
        <figure>
          <div className="detail-photo"><Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 760px) 94vw, 54vw" /></div>
          <figcaption>Sample event image</figcaption>
        </figure>
      </div>
      <div className="event-detail-body">
        <div className="event-description">
          <section><h2>What to expect</h2><p>{event.description || event.summary}</p></section>
          {event.rules.length > 0 && <section><h2>Event rules</h2><ul>{event.rules.map((rule, index) => <li key={index}>{rule}</li>)}</ul></section>}
          {event.contactNote && <section><h2>Event contact</h2><p>{event.contactNote}</p></section>}
        </div>
        <aside className="event-booking-box" aria-labelledby="booking-heading">
          <p className="small">{registrationLabel(event)}</p>
          <h2 id="booking-heading">Registration</h2>
          <dl>
            <div><dt>When</dt><dd>{formatEventTime(event.startsAt, event.endsAt)}</dd></div>
            <div><dt>Venue</dt><dd>{event.venue ?? "To be announced"}</dd></div>
            <div><dt>Fee</dt><dd>{formatFee(event.feePaise)}</dd></div>
          </dl>
          {event.registrationOpen && <>
            <Link className="button" href={`/events/${slug}/register`}>{event.feePaise ? "Book and pay" : "Register free"} <span aria-hidden="true">↗</span></Link>
            <p>{event.demo && event.feePaise ? "Sign in to book. Payment uses Razorpay Test Mode." : "Sign in to complete your registration."}</p>
          </>}
        </aside>
      </div>
    </article>
  );
}
