import Image from "next/image";
import Link from "next/link";
import { catalog, formatDay, type Edition, type Event } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [edition, events] = await Promise.all([
    catalog<Edition>("editions/current").catch(() => null),
    catalog<Event[]>("events").catch(() => null),
  ]);
  const featured = events?.filter(event => event.featured).slice(0, 3) ?? [];
  return (
    <>
      <section className="spread" aria-labelledby="title">
        <div className="intro">
          <p className="imprint">PSIT Kanpur</p>
          <h1 id="title">Ignitia<br />Festival guide</h1>
          {edition?.startsAt && <p>{formatDay(edition.startsAt)}{edition.venueName && ` · ${edition.venueName}`}</p>}
          {edition?.tagline && <p>{edition.tagline}</p>}
          <Link className="button" href="/events">View programme <span aria-hidden="true">→</span></Link>
        </div>
        <div className="cover" aria-hidden="true">
          <Image src="/ignitia-logo.png" width={715} height={279} alt="" unoptimized preload />
        </div>
      </section>
      <section className="programme" aria-labelledby="programme-heading">
        <h2 id="programme-heading">Programme</h2>
        {featured.length > 0 ? <ul className="index-list">{featured.map(event => (
          <li key={event.slug}><Link href={`/events/${event.slug}`}>{event.title}</Link></li>
        ))}</ul> : <p>{events ? "Festival dates, event listings and registration details are pending announcement." : "The programme is temporarily unavailable."}</p>}
      </section>
    </>
  );
}
