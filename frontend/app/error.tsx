"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <section className="inner"><h1>Page unavailable</h1><p>Try again in a moment.</p><button className="button" onClick={reset}>Try again</button></section>;
}
