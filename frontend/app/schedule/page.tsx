import Link from "next/link";
import { catalog, formatDay, formatTime, type Schedule } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const metadata = { title: "Schedule" };

export default async function SchedulePage() {
  const schedule = await catalog<Schedule>("schedule");
  return (
    <section className="inner">
      <h1>Schedule</h1>
      {schedule?.days.some(day => day.items.some(event => event.demo)) && <p>Demo schedule. Dates and venues are illustrative.</p>}
      {schedule?.days.length ? schedule.days.map(day => (
        <section className="schedule-day" key={day.date}>
          <h2>{formatDay(day.date + "T00:00:00+05:30")}</h2>
          <ul className="index-list">{day.items.map(event => <li className="schedule-row" key={event.eventSlug}>
            <time className="small" dateTime={event.startsAt}>{formatTime(event.startsAt)}</time>
            <Link href={`/events/${event.eventSlug}`}>{event.title}</Link><span>{event.venue ?? "Venue TBA"}</span>
          </li>)}</ul>
        </section>
      )) : <p>Session times and venues are pending announcement.</p>}
    </section>
  );
}
