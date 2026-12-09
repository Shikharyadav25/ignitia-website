import Link from "next/link";
import { catalog, categories, formatCategory, type Event } from "@/lib/catalog";
import EventCard from "./event-card";

export const metadata = { title: "Events" };

export default async function Events({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const selected = category && categories.includes(category) ? category : null;
  const events = await catalog<Event[]>(selected ? `events?category=${selected}` : "events");
  return (
    <section className="inner event-directory">
      <div className="directory-heading">
        <div>
          <p className="imprint">Ignitia programme</p>
          <h1>Events</h1>
          <p>Explore challenges, workshops and performances. Check the time, venue and fee before you book.</p>
        </div>
        <Link className="text-action" href="/schedule">View schedule <span aria-hidden="true">↗</span></Link>
      </div>
      <nav className="filters category-filters" aria-label="Event categories">
        <Link href="/events" aria-current={!selected ? "page" : undefined}>All events</Link>
        {categories.map(item => <Link key={item} href={`/events?category=${item}`} aria-current={selected === item ? "page" : undefined}>{formatCategory(item)}</Link>)}
      </nav>
      <section aria-labelledby="directory-results">
        <div className="directory-results">
          <h2 id="directory-results">{selected ? formatCategory(selected) : "All events"}</h2>
          {events?.length ? <p className="small">{events.length} {events.length === 1 ? "event" : "events"}</p> : null}
        </div>
        {events?.some(event => event.demo) && <p className="event-preview-note">Demo programme. Event details and fees are illustrative. Photos are from past PSIT events.</p>}
        {events?.length ? <ul className="festival-events">{events.map(event => <EventCard key={event.slug} event={event} />)}</ul> :
          <div className="empty-events">
            <p>{selected ? "No events in this category have been published." : "The festival programme has yet to be announced."}</p>
            {selected && <Link className="text-action" href="/events">Show all events <span aria-hidden="true">↗</span></Link>}
          </div>}
      </section>
    </section>
  );
}
