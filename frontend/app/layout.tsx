import type { Metadata } from "next";
import type { ReactNode } from "react";
import { IBM_Plex_Mono, Instrument_Sans, Newsreader } from "next/font/google";
import "./globals.css";

const heading = Newsreader({ subsets: ["latin"], variable: "--heading", style: ["normal", "italic"] });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--body" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: "400", variable: "--mono" });

export const metadata: Metadata = {
  title: "Ignitia | PSIT festival guide",
  description: "Programme, visitor information and past editions of Ignitia at PSIT, Kanpur.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" className={`${heading.variable} ${body.variable} ${mono.variable}`}><body>{children}</body></html>;
}
