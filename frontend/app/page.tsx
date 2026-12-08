"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatCategory, formatDay, formatFee, formatTime, type Edition, type Event } from "@/lib/catalog";

async function loadProgramme<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(`/api/${path}`, { signal });
  if (!response.ok) throw new Error("Programme unavailable");
  return response.json() as Promise<T>;
}

export default function Home() {
  const [edition, setEdition] = useState<Edition>();
  const [events, setEvents] = useState<Event[] | null>();
  const [attempt, setAttempt] = useState(0);
  const landing = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sections = landing.current?.querySelectorAll<HTMLElement>("[data-reveal]");
    if (!sections || !("IntersectionObserver" in window)) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;

    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.reveal = "visible";
        observer.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px -5% 0px" });

    for (const section of sections) {
      if (section.getBoundingClientRect().top < window.innerHeight * 0.95) continue;
      section.dataset.reveal = "pending";
      observer.observe(section);
    }
    return () => {
      observer.disconnect();
      for (const section of sections) section.dataset.reveal = "visible";
    };
  }, []);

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
  const previewDays = new Map<string, Event[]>();
  for (const event of events ?? []) {
    if (!event.startsAt) continue;
    const day = formatDay(event.startsAt);
    previewDays.set(day, [...(previewDays.get(day) ?? []), event]);
  }

  return (
    <div className="landing" ref={landing}>
      <section className="showcase-hero" aria-labelledby="title">
        <div className="hero-frame">
          <div className="hero-copy">
            <p className="imprint">PSIT Kanpur</p>
            <h1 id="title">Ignitia<span>Festival guide</span></h1>
            <p className="hero-lede">Coding challenges, design workshops and live performances.</p>
            {edition?.startsAt && <p className="hero-date">{formatDay(edition.startsAt)}{edition.venueName && ` · ${edition.venueName}`}</p>}
            {edition?.tagline && <p className="hero-note">{edition.tagline}</p>}
            <Link className="button hero-button" href="/events">View programme <span aria-hidden="true">↗</span></Link>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="hero-rings" />
            <div className="cover">
              <Image src="/ignitia-logo.png" width={715} height={279} alt="" unoptimized preload />
            </div>
          </div>
        </div>
        <div className="hero-opening" aria-hidden="true">
          <Image src="/ignitia-logo.png" width={715} height={279} alt="" unoptimized />
        </div>
      </section>

      <section className="showcase-section" data-reveal aria-labelledby="programme-heading">
        <div className="showcase-heading">
          <h2 id="programme-heading">Programme highlights</h2>
          <Link className="showcase-link" href="/events">All events <span aria-hidden="true">↗</span></Link>
        </div>
        {featured.length > 0 ? <ul className="highlight-list">{featured.map(event => (
          <li key={event.slug}>
            <p className="small">{formatCategory(event.category)} · {formatFee(event.feePaise)}</p>
            <h3><Link href={`/events/${event.slug}`}>{event.title}</Link></h3>
            <p>{event.summary}</p>
          </li>
        ))}</ul> : <div role="status">
          {events === undefined ? <p>Loading the programme…</p> : events === null ? (
            <>
              <p>The programme is temporarily unavailable.</p>
              <button className="button secondary" onClick={() => {
                setEvents(undefined);
                setAttempt(value => value + 1);
              }}>Try again</button>
            </>
          ) : <p>Festival dates, event listings and registration details are pending announcement.</p>}
        </div>}
      </section>

      <section className="showcase-section schedule-preview" data-reveal aria-labelledby="preview-heading">
        <div className="showcase-heading">
          <div>
            <h2 id="preview-heading">Plan your day</h2>
            {events?.some(event => event.demo) && <p>Demo schedule. Session times and venues are illustrative.</p>}
          </div>
          <Link className="showcase-link" href="/schedule">Full schedule <span aria-hidden="true">↗</span></Link>
        </div>
        {previewDays.size ? <div className="preview-days">{[...previewDays].slice(0, 2).map(([day, sessions]) => (
          <div className="preview-day" key={day}>
            <h3>{day}</h3>
            <ul>{sessions.slice(0, 3).map(event => (
              <li key={event.slug}>
                <time className="small" dateTime={event.startsAt ?? undefined}>{event.startsAt && formatTime(event.startsAt)}</time>
                <div>
                  <Link href={`/events/${event.slug}`}>{event.title}</Link>
                  {event.venue && <p>{event.venue}</p>}
                </div>
              </li>
            ))}</ul>
          </div>
        ))}</div> : <p>Session times and venues appear in the festival schedule.</p>}
      </section>

      <section className="showcase-section showcase-archive" data-reveal aria-labelledby="archive-heading">
        <div>
          <h2 id="archive-heading">Past editions</h2>
          <p>Browse the festival photo archive from PSIT.</p>
          <Link className="button" href="/gallery">Explore the gallery <span aria-hidden="true">↗</span></Link>
        </div>
        <div className="archive-art" aria-hidden="true"><span>Ignitia</span></div>
      </section>
    </div>
  );
}
