import Link from "next/link";
import { catalog, categories, formatCategory, formatDay, formatFee, formatTime, type Event } from "@/lib/catalog";

export const metadata = { title: "Events" };

export default async function Events({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const selected = category && categories.includes(category) ? category : null;
  const events = await catalog<Event[]>(selected ? `events?category=${selected}` : "events");
  return (
    <section className="inner">
      <h1>Events</h1>
      {events?.some(event => event.demo) && <p>Demo programme. Event details and fees are illustrative.</p>}
      <nav className="filters" aria-label="Event categories">
        <Link href="/events" aria-current={!selected ? "page" : undefined}>All</Link>
        {categories.map(item => <Link key={item} href={`/events?category=${item}`} aria-current={selected === item ? "page" : undefined}>{formatCategory(item)}</Link>)}
      </nav>
      {events?.length ? <ul className="index-list">{events.map(event => (
        <li className="event-row" key={event.slug}>
          <div className="small">{event.startsAt ? <time dateTime={event.startsAt}>{formatDay(event.startsAt)}<br />{formatTime(event.startsAt)}</time> : "Time TBA"}</div>
          <div><Link className="event-title" href={`/events/${event.slug}`}>{event.title}</Link><p>{event.summary}</p></div>
          <div>{event.venue ?? "Venue TBA"}</div>
          <div className="small">{formatFee(event.feePaise)}<br />{event.registrationOpen ? "Registration open" : event.registrationStatus === "CLOSED" ? "Registration closed" : "Registration pending"}
            {event.registrationOpen && <><br /><Link href={`/events/${event.slug}/register`}>{event.feePaise ? "Book and pay" : "Register free"}</Link></>}
          </div>
        </li>
      ))}</ul> : <p>{selected ? "No events in this category have been published." : "The festival programme has yet to be announced."}</p>}
    </section>
  );
}
