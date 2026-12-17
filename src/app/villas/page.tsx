import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarDays,
  CalendarPlus,
  Layers,
  RefreshCw,
  Share2,
  ShieldCheck,
} from "lucide-react";

import { Reveal } from "@/components/reveal";
import { getOwnerAuthState } from "@/lib/villas/dal";

// Auth cookies are read below to show the owner their dashboard shortcut.
export const instant = false;

export const metadata: Metadata = {
  title: "Villa Sync — one live calendar for your Watamu villa",
  description:
    "Merge Airbnb, Booking.com and manual bookings into one live calendar for your Watamu villa, with overlap warnings and a private iCal export link. Part of Watamu Hub.",
};

const WAITLIST_URL =
  "https://wa.me/254745043121?text=Hello%20Watamu%20Hub%20%F0%9F%91%8B%20I%27d%20like%20to%20set%20up%20Villa%20Sync%20for%20my%20villa.";

const features = [
  {
    icon: Layers,
    title: "One merged calendar",
    body: "Airbnb, Booking.com, other iCal feeds and manual bookings on one month calendar, colour-coded by source.",
  },
  {
    icon: AlertTriangle,
    title: "Overlap warnings",
    body: "If two stays share a night, the dashboard flags the conflict and highlights those dates before a guest turns up.",
  },
  {
    icon: Share2,
    title: "Private export link",
    body: "A revocable secret link exports your merged unavailable dates as iCal so you can subscribe Airbnb and Booking.com to it.",
  },
  {
    icon: CalendarPlus,
    title: "Manual bookings",
    body: "Block dates for direct guests, owner stays or maintenance. Private notes stay on your dashboard and never leave it.",
  },
  {
    icon: RefreshCw,
    title: "Self-running sync",
    body: "Refreshes when you open the dashboard (at most every 10 minutes), on demand with Sync now, and on a background schedule.",
  },
  {
    icon: ShieldCheck,
    title: "Locked to you",
    body: "Email magic-link sign-in, owner-only access enforced by row-level security, and safe feed fetching over https only.",
  },
];

const steps = [
  {
    title: "Create your villa",
    body: "Sign in with your email link and give your villa a name. Your dashboard and calendar are ready straight away.",
  },
  {
    title: "Connect your calendars",
    body: "Paste your Airbnb and Booking.com export links. Watamu Hub fetches them safely and merges every stay into one live calendar.",
  },
  {
    title: "Share your availability",
    body: "Copy your private export link into Airbnb and Booking.com so direct and manual bookings block those dates too.",
  },
];

const safeguards = [
  {
    title: "Owner-only dashboard",
    body: "Only signed-in accounts with the owner role can open the dashboard, and row-level security means an owner can only ever read or write their own villa.",
  },
  {
    title: "Dates only on the export link",
    body: "The subscription feed is all-day “Unavailable” blocks — no guest names, private notes, sources or booking ids. Rotate the link to revoke it instantly.",
  },
  {
    title: "Safe feed fetching",
    body: "Calendar links must be https on the public internet. Private, loopback and link-local addresses are rejected, with timeouts, redirect re-checks and a 1 MB size cap.",
  },
];

/**
 * Villa Sync marketing page. Villa Sync is live: signed-in owners get a
 * shortcut into /villas/dashboard, while everyone else can sign in or join
 * the waitlist on WhatsApp. Links into the live /properties experience too.
 */
export default async function VillasPage() {
  const authState = await getOwnerAuthState();
  const isOwner = authState.status === "owner";

  return (
    <>
      <section className="on-dark relative isolate overflow-hidden bg-night">
        <Image
          src="/images/properties/lagoon-bungalow.jpg"
          alt="Thatched bungalow beside calm turquoise water"
          width={1400}
          height={788}
          priority
          sizes="100vw"
          className="absolute inset-0 -z-10 size-full object-cover opacity-60"
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-b from-night/75 via-night/50 to-night/95"
        />
        <div className="mx-auto max-w-6xl px-4 pt-36 pb-20 sm:px-6 sm:pt-44 sm:pb-28">
          <p className="text-sm font-semibold tracking-[0.2em] text-sun uppercase">
            Villa Sync · Live
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl leading-[1.05] font-semibold text-white text-balance sm:text-6xl">
            One live calendar for your Watamu villa
          </h1>
          <p className="mt-5 max-w-xl text-lg text-white/85">
            Merge Airbnb, Booking.com and manual bookings into a single source
            of truth — so your villa never gets double booked again.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            {isOwner ? (
              <Link
                href="/villas/dashboard"
                className="inline-flex items-center justify-center rounded-full bg-coral px-7 py-3.5 font-semibold text-night shadow-[0_12px_36px_rgb(255_107_74/0.45)] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-coral-deep hover:text-white"
              >
                Open your dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/villas/login"
                  className="inline-flex items-center justify-center rounded-full bg-coral px-7 py-3.5 font-semibold text-night shadow-[0_12px_36px_rgb(255_107_74/0.45)] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-coral-deep hover:text-white"
                >
                  Owner sign in
                </Link>
                <a
                  href={WAITLIST_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center rounded-full border border-white/40 bg-white/10 px-7 py-3.5 font-semibold text-white backdrop-blur transition-colors duration-200 hover:bg-white/20"
                >
                  Join the waitlist
                </a>
              </>
            )}
            {isOwner && (
              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center rounded-full border border-white/40 bg-white/10 px-7 py-3.5 font-semibold text-white backdrop-blur transition-colors duration-200 hover:bg-white/20"
              >
                How it works
              </a>
            )}
          </div>
          <p className="mt-5 flex items-center gap-2 text-sm text-white/70">
            <CalendarDays aria-hidden className="size-4 text-sun" />
            For villa owners in Watamu — included with Watamu Hub.
          </p>
        </div>
      </section>

      <section className="bg-sand px-4 py-20 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <h2 className="max-w-2xl text-3xl font-semibold text-night sm:text-4xl">
              Built for owners, not spreadsheets
            </h2>
            <p className="mt-3 max-w-xl text-night/70">
              One dashboard for the whole villa: every booking source merged,
              every overlap surfaced, and one private link to keep the booking
              sites in step.
            </p>
          </Reveal>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, i) => (
              <Reveal key={feature.title} delay={(i % 3) * 100}>
                <div className="h-full rounded-2xl border border-night/8 bg-white p-6 shadow-[0_8px_30px_rgb(11_42_60/0.04)]">
                  <span className="inline-flex size-11 items-center justify-center rounded-xl bg-lagoon/12 text-lagoon">
                    <feature.icon aria-hidden className="size-5" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-night">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-night/70">
                    {feature.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="scroll-mt-24 bg-white px-4 py-20 sm:px-6 sm:py-24"
      >
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <p className="text-sm font-semibold tracking-[0.2em] text-lagoon uppercase">
              How it works
            </p>
            <h2 className="mt-2 max-w-2xl text-3xl font-semibold text-night sm:text-4xl">
              Live in three steps
            </h2>
          </Reveal>
          <ol className="mt-12 grid gap-6 sm:grid-cols-3">
            {steps.map((step, i) => (
              <Reveal key={step.title} delay={i * 100}>
                <li className="h-full rounded-2xl border border-night/8 bg-sand/60 p-6">
                  <span className="inline-flex size-9 items-center justify-center rounded-full bg-night font-heading text-sm font-semibold text-sun">
                    {i + 1}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-night">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-night/70">
                    {step.body}
                  </p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="on-dark bg-night px-4 py-20 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <p className="text-sm font-semibold tracking-[0.2em] text-sun uppercase">
              Private by design
            </p>
            <h2 className="mt-2 max-w-2xl text-3xl font-semibold text-white sm:text-4xl">
              Your calendar stays yours
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-6 sm:grid-cols-3">
            {safeguards.map((item, i) => (
              <Reveal key={item.title} delay={i * 100}>
                <div className="h-full rounded-2xl border border-white/10 bg-white/5 p-6">
                  <span className="inline-flex size-11 items-center justify-center rounded-xl bg-sun/20 text-sun">
                    <ShieldCheck aria-hidden className="size-5" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/70">
                    {item.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
          {!isOwner && (
            <Reveal>
              <p className="mt-10 text-sm text-white/70">
                Not ready to sign in yet?{" "}
                <a
                  href={WAITLIST_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-sun underline underline-offset-4 hover:text-white"
                >
                  Join the waitlist
                </a>{" "}
                and we&apos;ll help set up your villa on WhatsApp.
              </p>
            </Reveal>
          )}
        </div>
      </section>

      <section className="bg-sand px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          {/* Cross-link into the properties module */}
          <Reveal>
            <div className="rounded-3xl bg-night px-8 py-12 text-center sm:px-12">
              <h2 className="font-heading text-2xl font-semibold text-white sm:text-3xl">
                Looking to buy or rent instead?
              </h2>
              <p className="mx-auto mt-3 max-w-md text-white/75">
                The properties page lists verified villas, beachfront homes and
                land across Watamu — with virtual tours and local agents.
              </p>
              <Link
                href="/properties"
                className="mt-8 inline-flex items-center gap-2 rounded-full bg-sun px-7 py-3.5 font-semibold text-night transition-transform duration-200 hover:-translate-y-0.5"
              >
                View properties
                <span aria-hidden>→</span>
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
