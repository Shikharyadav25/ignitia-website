"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatDay, type Edition, type Event } from "@/lib/catalog";

async function loadProgramme<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(`/api/${path}`, { signal });
  if (!response.ok) throw new Error("Programme unavailable");
  return response.json() as Promise<T>;
}

export default function Home() {
  const [edition, setEdition] = useState<Edition>();
  const [events, setEvents] = useState<Event[] | null>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    let active = true;
    const timeout = window.setTimeout(() => request.abort(), 25_000);

    void Promise.allSettled([
      loadProgramme<Edition>("editions/current", request.signal),
      loadProgramme<Event[]>("events", request.signal),
    ]).then(([editionResult, eventsResult]) => {
      window.clearTimeout(timeout);
      if (!active) return;
      if (editionResult.status === "fulfilled") setEdition(editionResult.value);
      setEvents(eventsResult.status === "fulfilled" ? eventsResult.value : null);
    });

    return () => {
      active = false;
      window.clearTimeout(timeout);
      request.abort();
    };
  }, [attempt]);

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
        ))}</ul> : <div role="status">
          {events === undefined ? <p>Loading the programme…</p> : events === null ? (
            <>
              <p>The programme is temporarily unavailable.</p>
              <button className="button secondary" onClick={() => {
                setEvents(undefined);
                setAttempt(attempt + 1);
              }}>Try again</button>
            </>
          ) : <p>Festival dates, event listings and registration details are pending announcement.</p>}
        </div>}
      </section>
    </>
  );
}
