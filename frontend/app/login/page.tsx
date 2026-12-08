import LoginForm from "./login-form";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const destination = typeof next === "string" && /^\/events\/[a-z0-9-]{1,100}\/register$/.test(next) ? next : "/account";
  return <section className="inner prose-page"><LoginForm destination={destination} /></section>;
}
