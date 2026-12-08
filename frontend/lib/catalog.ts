export const categories = ["TECHNICAL", "CULTURAL", "LITERARY", "SPORTS", "WORKSHOP"];

export type Event = {
  slug: string;
  title: string;
  category: string;
  summary: string;
  description: string;
  venue: string | null;
  startsAt: string | null;
  endsAt: string | null;
  feePaise: number;
  registrationOpen: boolean;
  registrationStatus: "OPEN" | "CLOSED" | "COMING_SOON";
  featured: boolean;
  demo: boolean;
  rules: string[];
  contactNote: string | null;
};

export type Schedule = {
  days: { date: string; items: { eventSlug: string; title: string; venue: string | null; startsAt: string; category: string; demo: boolean }[] }[];
  venues: string[];
};

export type Album = {
  slug: string;
  name: string;
  assets: { id: number; src: string; thumbSrc: string; alt: string; caption: string | null; width: number; height: number }[];
};

export type Edition = { name: string; tagline: string | null; venueName: string | null; startsAt: string | null };

export async function catalog<T>(path: string): Promise<T | null> {
  const origin = process.env.API_INTERNAL_URL ?? "http://localhost:8080";
  const response = await fetch(new URL("/api/" + path, origin), {
    cache: "no-store",
    signal: AbortSignal.timeout(40_000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Programme unavailable");
  return response.json() as Promise<T>;
}

const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
const time = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Kolkata" });
const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0 });

export const formatDay = (value: string) => date.format(new Date(value));
export const formatTime = (value: string) => time.format(new Date(value)) + " IST";
export const formatFee = (value: number) => value === 0 ? "Free" : inr.format(value / 100);
export const formatCategory = (value: string) => value[0] + value.slice(1).toLowerCase();
