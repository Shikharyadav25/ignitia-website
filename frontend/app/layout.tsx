import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { IBM_Plex_Mono, Instrument_Sans, Newsreader } from "next/font/google";
import "./globals.css";

const heading = Newsreader({ subsets: ["latin"], variable: "--heading", style: ["normal", "italic"] });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--body" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: "400", variable: "--mono" });

export const metadata: Metadata = {
  title: { default: "Ignitia | PSIT festival guide", template: "%s | Ignitia" },
  description: "Programme, visitor information and past editions of Ignitia at PSIT, Kanpur.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable} ${mono.variable}`}>
      <body>
        <div className="sheet">
          <a className="skip" href="#main">Skip to content</a>
          <header>
            <Link className="brand" href="/" aria-label="Ignitia home">Ignitia</Link>
            <nav aria-label="Main navigation">
              <Link href="/events">Events</Link>
              <Link href="/schedule">Schedule</Link>
              <Link href="/gallery">Gallery</Link>
              <Link className="login-link" href="/login">Log in <span aria-hidden="true">↗</span></Link>
            </nav>
          </header>
          <main id="main" tabIndex={-1}>{children}</main>
        </div>
      </body>
    </html>
  );
}
