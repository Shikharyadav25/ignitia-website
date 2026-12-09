import Image from "next/image";
import Link from "next/link";
import { formatCategory, formatEventTime, formatFee, registrationLabel, type Event } from "@/lib/catalog";
import { eventPhoto } from "@/lib/festival-photos";

export default function EventCard({ event }: { event: Event }) {
  const photo = eventPhoto(event.slug, event.category);
  const href = `/events/${event.slug}`;
  return (
    <li className="festival-event" data-category={event.category}>
      <article>
        <div className="event-photo">
          <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 600px) 94vw, (max-width: 920px) 46vw, 370px" />
          <span>{formatCategory(event.category)}</span>
        </div>
        <div className="event-card-body">
          <div className="event-card-heading">
            <h3><Link href={href}>{event.title}</Link></h3>
            <p className="event-fee">{formatFee(event.feePaise)}</p>
          </div>
          <p className="event-summary">{event.summary}</p>
          <dl className="event-card-facts">
            <div><dt>When</dt><dd>{formatEventTime(event.startsAt, event.endsAt)}</dd></div>
            <div><dt>Venue</dt><dd>{event.venue ?? "To be announced"}</dd></div>
          </dl>
          <div className="event-card-links">
            <Link className="text-action" href={href} aria-label={`View details for ${event.title}`}>View details <span aria-hidden="true">↗</span></Link>
            {event.registrationOpen ? <Link className="text-action booking-link" href={`${href}/register`}
              aria-label={`${event.feePaise ? "Book and pay for" : "Register free for"} ${event.title}`}>
              {event.feePaise ? "Book and pay" : "Register free"} <span aria-hidden="true">→</span>
            </Link> : <span className="small">{registrationLabel(event)}</span>}
          </div>
        </div>
      </article>
    </li>
  );
}
