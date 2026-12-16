import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock, Fish, MapPin, MessageCircle, ShieldCheck } from "lucide-react";

import { CatchCard } from "@/components/catch/catch-card";
import { CatchForm } from "@/components/catch/catch-form";
import { Reveal } from "@/components/reveal";
import { WhatsAppButton } from "@/components/whatsapp-button";
import {
  catchLandingSiteSuggestions,
  catchSpeciesSuggestions,
  fetchCatchListings,
  groupCatchListings,
  type CatchGroupBy,
} from "@/lib/catch";

// searchParams are read below outside <Suspense>; allow the blocking read
// so prerendering/navigation stays instant (same as the other routes).
export const instant = false;

export const metadata: Metadata = {
  title: "Catch Board — today's fresh fish & market prices in Watamu",
  description:
    "Today's fresh fish and market prices from Watamu landing sites — posted by local sellers, live for 24 hours, and one WhatsApp tap away.",
  alternates: { canonical: "/catch" },
  openGraph: {
    title: "Catch Board — Watamu Hub",
    description:
      "Fresh fish and market prices landed in Watamu today. Listings update daily and drop off automatically after 24 hours.",
    url: "/catch",
  },
};

const steps = [
  {
    icon: Fish,
    title: "Post today's catch",
    body: "Name the species, price per kg, quantity and landing site. Add a photo if you have one.",
  },
  {
    icon: MessageCircle,
    title: "Buyers message on WhatsApp",
    body: "Each listing has a prefilled chat button. Phone numbers stay private and are never shown on the board.",
  },
  {
    icon: Clock,
    title: "Gone after 24 hours",
    body: "Every listing expires automatically a day after posting — the board only ever shows today's catch.",
  },
];

/**
 * Catch Board. Listings come from the phone-free, non-expired
 * `catch_listings_public` view (mock fallback for local preview). The board
 * can be grouped by landing site (default) or species via `?group=species`.
 */
export default async function CatchPage({
  searchParams,
}: {
  searchParams: Promise<{ group?: string }>;
}) {
  const { group } = await searchParams;
  const groupBy: CatchGroupBy = group === "species" ? "species" : "site";
  const listings = await fetchCatchListings();
  const groups = groupCatchListings(listings, groupBy);

  return (
    <>
      {/* Hero */}
      <section className="on-dark relative isolate overflow-hidden bg-night">
        <Image
          src="/images/activities/deep-sea-fishing/1.jpg"
          alt="Fishing boat heading into open water off the Watamu coast"
          width={1400}
          height={934}
          priority
          sizes="100vw"
          className="absolute inset-0 -z-10 size-full object-cover opacity-50"
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-b from-night/80 via-night/55 to-night/95"
        />
        <div className="mx-auto max-w-6xl px-4 pt-36 pb-16 sm:px-6 sm:pt-44 sm:pb-20">
          <p className="text-sm font-semibold tracking-[0.2em] text-sun uppercase">
            Catch Board
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl leading-[1.05] font-semibold text-white text-balance sm:text-6xl">
            Today&apos;s catch, straight off the boat
          </h1>
          <p className="mt-5 max-w-xl text-lg text-white/85">
            Fresh fish and market prices from Watamu landing sites — posted by
            local sellers, live for 24 hours, then gone.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="#board"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-coral px-7 py-3.5 font-semibold text-night shadow-[0_12px_36px_rgb(255_107_74/0.45)] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-coral-deep hover:text-white"
            >
              See today&apos;s catch
              <ArrowRight aria-hidden className="size-4" />
            </a>
            <a
              href="#post-catch"
              className="inline-flex items-center justify-center rounded-full border border-white/40 bg-white/10 px-7 py-3.5 font-semibold text-white backdrop-blur transition-colors duration-200 hover:bg-white/20"
            >
              Post your catch
            </a>
          </div>
        </div>
      </section>

      {/* Today's board */}
      <section id="board" className="scroll-mt-20 bg-sand px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-3xl font-semibold text-night sm:text-4xl">
                  Today&apos;s board
                </h2>
                <p className="mt-3 max-w-xl text-night/70">
                  Every listing shows who is selling, where it landed and when
                  it was posted. Old listings drop off by themselves after 24
                  hours.
                </p>
              </div>
              <nav aria-label="Group listings by" className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold tracking-wide text-night/50 uppercase">
                  Group by
                </span>
                <Link
                  href="/catch?group=site"
                  aria-current={groupBy === "site" ? "page" : undefined}
                  className={
                    groupBy === "site"
                      ? "rounded-full bg-night px-4 py-2 text-sm font-semibold text-white"
                      : "rounded-full border border-night/15 bg-white px-4 py-2 text-sm font-semibold text-night/70 transition-colors hover:border-night/30 hover:text-night"
                  }
                >
                  Landing site
                </Link>
                <Link
                  href="/catch?group=species"
                  aria-current={groupBy === "species" ? "page" : undefined}
                  className={
                    groupBy === "species"
                      ? "rounded-full bg-night px-4 py-2 text-sm font-semibold text-white"
                      : "rounded-full border border-night/15 bg-white px-4 py-2 text-sm font-semibold text-night/70 transition-colors hover:border-night/30 hover:text-night"
                  }
                >
                  Species
                </Link>
              </nav>
            </div>
          </Reveal>

          <p className="mt-4 text-xs text-night/50">
            Showing {listings.length} live{" "}
            {listings.length === 1 ? "listing" : "listings"} · newest first
          </p>

          {listings.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-night/10 bg-white/70 p-10 text-center">
              <Fish aria-hidden className="mx-auto size-10 text-lagoon/60" />
              <h3 className="mt-4 font-heading text-xl font-semibold text-night">
                Nothing landed yet today
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-night/70">
                No catch has been posted in the last 24 hours. If you have fresh
                fish to sell, put it on the board — it takes less than a minute.
              </p>
              <a
                href="#post-catch"
                className="mt-6 inline-flex rounded-full bg-coral px-6 py-3 text-sm font-semibold text-night transition-transform duration-200 hover:-translate-y-0.5 hover:bg-coral-deep hover:text-white"
              >
                Post today&apos;s catch
              </a>
            </div>
          ) : (
            <div className="mt-8 space-y-12">
              {groups.map((catchGroup) => {
                const GroupIcon = groupBy === "site" ? MapPin : Fish;
                return (
                  <section key={catchGroup.key} aria-label={catchGroup.label}>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex size-10 items-center justify-center rounded-xl bg-lagoon/15 text-lagoon">
                        <GroupIcon aria-hidden className="size-5" />
                      </span>
                      <div>
                        <h3 className="font-heading text-xl font-semibold text-night">
                          {catchGroup.label}
                        </h3>
                        <p className="text-xs text-night/50">
                          {catchGroup.listings.length}{" "}
                          {catchGroup.listings.length === 1 ? "listing" : "listings"}
                        </p>
                      </div>
                    </div>
                    <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {catchGroup.listings.map((listing, i) => (
                        <Reveal key={listing.id} delay={(i % 3) * 80}>
                          <CatchCard listing={listing} />
                        </Reveal>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          <p className="mt-8 inline-flex items-start gap-2 text-xs leading-relaxed text-night/55">
            <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-lagoon" />
            Prices are set by the seller, not by Watamu Hub. Confirm freshness,
            weight and the final price on WhatsApp before you pay.
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-sand-deep px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <h2 className="text-2xl font-semibold text-night sm:text-3xl">
              A board that keeps itself fresh
            </h2>
          </Reveal>
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            {steps.map((step, i) => (
              <Reveal key={step.title} delay={i * 80}>
                <div className="h-full rounded-2xl border border-night/8 bg-white/70 p-5">
                  <span className="inline-flex size-10 items-center justify-center rounded-xl bg-lagoon/15 text-lagoon">
                    <step.icon aria-hidden className="size-5" />
                  </span>
                  <h3 className="mt-4 font-heading text-lg font-semibold text-night">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-night/70">
                    {step.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Post form */}
      <section id="post-catch" className="scroll-mt-20 bg-sand px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1.2fr]">
          <Reveal>
            <div>
              <p className="text-sm font-semibold tracking-[0.2em] text-lagoon uppercase">
                Selling today?
              </p>
              <h2 className="mt-3 text-3xl font-semibold text-night sm:text-4xl">
                Post today&apos;s catch
              </h2>
              <p className="mt-4 text-night/70">
                No account needed. Add the species, your price per kg, how much
                you have and where it landed. Listings go live straight away
                and drop off the board automatically after 24 hours.
              </p>

              <ul className="mt-6 space-y-2 text-sm text-night/70">
                <li className="inline-flex items-start gap-2">
                  <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-mangrove" />
                  Your phone number is never shown publicly — buyers tap the
                  WhatsApp button to reach you.
                </li>
                <li className="inline-flex items-start gap-2">
                  <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-mangrove" />
                  Set a fair price per kg. You can repost tomorrow if you still
                  have stock.
                </li>
                <li className="inline-flex items-start gap-2">
                  <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-mangrove" />
                  Optional photo, JPG / PNG / WebP under 5 MB.
                </li>
              </ul>

              <div className="mt-8">
                <WhatsAppButton
                  message="Hello Watamu Hub 👋 I'd like to post today's catch on the Catch Board."
                  variant="solid"
                  size="sm"
                >
                  Prefer to post on WhatsApp?
                </WhatsAppButton>
              </div>
            </div>
          </Reveal>

          <Reveal delay={100}>
            <CatchForm
              speciesSuggestions={catchSpeciesSuggestions}
              landingSites={catchLandingSiteSuggestions}
            />
          </Reveal>
        </div>
      </section>
    </>
  );
}
