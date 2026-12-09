import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Barlow_Condensed, IBM_Plex_Mono, Instrument_Sans, Newsreader } from "next/font/google";
import "./globals.css";

const heading = Newsreader({ subsets: ["latin"], variable: "--heading", style: ["normal", "italic"] });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--body" });
const display = Barlow_Condensed({ subsets: ["latin"], weight: "800", variable: "--display" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: "400", variable: "--mono" });

export const metadata: Metadata = {
  title: { default: "IGNITIA | PSIT festival guide", template: "%s | IGNITIA" },
  description: "Programme, visitor information and past editions of IGNITIA at PSIT, Kanpur.",
};

export const viewport: Viewport = { themeColor: "#30263f", colorScheme: "dark" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable} ${mono.variable} ${display.variable}`}>
      <body>
        <div className="sheet">
          <a className="skip" href="#main">Skip to content</a>
          <header>
            <Link className="brand" href="/" aria-label="IGNITIA home">IGNITIA</Link>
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
