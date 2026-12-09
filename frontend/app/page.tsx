"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatEditionDates, type Edition, type Event } from "@/lib/catalog";
import { archiveUrl, festivalPhotos } from "@/lib/festival-photos";
import EventCard from "./events/event-card";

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
  const hero = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLElement>(null);

  useEffect(() => {
    const sections = landing.current?.querySelectorAll<HTMLElement>("[data-reveal]");
    const picture = scene.current;
    const stage = hero.current;
    if (!sections || !picture || !stage || !("IntersectionObserver" in window)) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.removeAttribute("data-pending");
        reveal.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px -6% 0px" });

    function updateScene() {
      frame = 0;
      if (!picture || !stage || motion.matches) return;
      const stageBounds = stage.getBoundingClientRect();
      const heroProgress = Math.max(0, Math.min(1, -stageBounds.top / (stageBounds.height * .65)));
      stage.style.setProperty("--hero-progress", heroProgress.toFixed(3));
      const { top, height } = picture.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (window.innerHeight - top) / (window.innerHeight + height)));
      picture.style.setProperty("--scene-progress", progress.toFixed(3));
    }
    function requestUpdate() {
      if (!frame) frame = window.requestAnimationFrame(updateScene);
    }

    if (!motion.matches) {
      for (const section of sections) {
        if (section.getBoundingClientRect().top < window.innerHeight * .94) continue;
        section.setAttribute("data-pending", "");
        reveal.observe(section);
      }
      requestUpdate();
    }
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    motion.addEventListener("change", requestUpdate);
    return () => {
      reveal.disconnect();
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
      motion.removeEventListener("change", requestUpdate);
      for (const section of sections) section.removeAttribute("data-pending");
    };
  }, []);

  useEffect(() => {
    const request = new AbortController();
    const timeout = window.setTimeout(() => request.abort(new DOMException("Programme timed out", "TimeoutError")), 35_000);
    void loadProgramme<Edition>("editions/current", request.signal).then(setEdition).catch(() => {});
    void loadProgramme<Event[]>("events", request.signal).then(setEvents).catch(() => {
      if (!request.signal.aborted || request.signal.reason?.name === "TimeoutError") setEvents(null);
    });
    return () => {
      window.clearTimeout(timeout);
      request.abort();
    };
  }, [attempt]);

  const featured = events?.filter(event => event.featured).slice(0, 3) ?? [];
  const highlights = featured.length ? featured : events?.slice(0, 3) ?? [];

  return (
    <div className="landing" ref={landing}>
      <section className="festival-hero" aria-labelledby="festival-title">
        <div className="hero-stage" ref={hero}>
          <div className="hero-media">
            <Image src={festivalPhotos.hero.src} alt={festivalPhotos.hero.alt} fill preload sizes="(max-width: 760px) 100vw, 64vw" />
          </div>
          <div className="hero-copy">
            <p className="imprint">PSIT Kanpur <span aria-hidden="true">/</span> Tech &amp; culture festival</p>
            <h1 id="festival-title"><span>Ignitia</span></h1>
            <p className="hero-lede">Coding challenges, hands-on workshops and live performances on the PSIT campus.</p>
            <dl className="hero-facts">
              <div><dt>When</dt><dd>{edition ? formatEditionDates(edition.startsAt, edition.endsAt) : "See the programme"}</dd></div>
              <div><dt>Where</dt><dd>{edition?.venueName ?? "PSIT campus, Kanpur"}</dd></div>
            </dl>
            {edition?.tagline && <p className="hero-note">{edition.tagline}</p>}
            <div className="hero-actions">
              <Link className="button hero-primary" href="/events">Explore events <span aria-hidden="true">↗</span></Link>
              <Link className="hero-secondary" href="/schedule">View schedule <span aria-hidden="true">→</span></Link>
            </div>
          </div>
          <Image className="hero-wordmark" src="/ignitia-logo.png" width={715} height={279} alt="" unoptimized />
          <p className="hero-credit">PSIT festival archive</p>
        </div>
        <div className="opening-curtain" aria-hidden="true"><span /><span /></div>
      </section>

      <section className="festival-section" data-reveal aria-labelledby="showcase-programme">
        <div className="section-heading">
          <div><h2 id="showcase-programme">Find your event</h2><p>See what’s on, pick an event and register from its details page.</p></div>
          <Link className="text-action" href="/events">Browse all events <span aria-hidden="true">↗</span></Link>
        </div>
        {highlights.length ? <ul className="festival-events">{highlights.map(event => <EventCard key={event.slug} event={event} />)}</ul> :
          <div role="status">{events === undefined ? <p>Loading events…</p> : events === null ? (
            <><p>The event list is temporarily unavailable.</p>
              <button className="button secondary" onClick={() => { setEvents(undefined); setAttempt(value => value + 1); }}>Try again</button></>
          ) : <p>Events will appear here once the programme is published.</p>}</div>}
      </section>

      <section className="festival-section festival-story" aria-labelledby="festival-story-title">
        <div className="story-copy" data-reveal>
          <p className="imprint">Past editions</p>
          <h2 id="festival-story-title">Around campus</h2>
          <p>See the stages, student showcases and performances from past editions at PSIT.</p>
          <Link className="text-action" href={archiveUrl}>Browse the photo archive <span aria-hidden="true">↗</span></Link>
        </div>
        <figure className="motion-scene" ref={scene}>
          <div className="scene-picture">
            <Image src={festivalPhotos.campus.src} alt={festivalPhotos.campus.alt} fill sizes="(max-width: 760px) 94vw, 720px" />
            <div className="scene-spotlight" aria-hidden="true">
              <Image src={festivalPhotos.spotlight} alt="" fill sizes="(max-width: 760px) 94vw, 720px" />
            </div>
          </div>
          <figcaption>Stage and audience from the PSIT festival archive</figcaption>
        </figure>
      </section>

      <section className="festival-section visitor-section" data-reveal aria-labelledby="visit-title">
        <h2 id="visit-title">Plan your visit</h2>
        <div>
          <p>Check session times and venues before you head to campus. Sign in to see your bookings.</p>
          <div className="visitor-actions">
            <Link className="text-action" href="/schedule">View full schedule <span aria-hidden="true">↗</span></Link>
            <Link className="text-action" href="/account">My bookings <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
