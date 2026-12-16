import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  MessageCircle,
  ShieldCheck,
  ThumbsUp,
  UserPlus,
} from "lucide-react";

import { FundiCard } from "@/components/fundis/fundi-card";
import { Reveal } from "@/components/reveal";
import {
  fetchFundis,
  filterFundis,
  fundiAreaOptions,
  fundiTradeOptions,
} from "@/lib/fundis";

// searchParams are read below outside <Suspense>; allow the blocking read
// so prerendering/navigation stays instant (same as the other routes).
export const instant = false;

export const metadata: Metadata = {
  title: "Fundi Finder — plumbers, electricians & cleaners in Watamu",
  description:
    "Find a plumber, electrician, cleaner or other tradesperson in Watamu who shows up. Neighbour-voted profiles with a prefilled WhatsApp chat one tap away.",
  alternates: { canonical: "/fundis" },
  openGraph: {
    title: "Fundi Finder — Watamu Hub",
    description:
      "Plumbers, electricians, cleaners and more in Watamu — recommended by neighbours and reachable on WhatsApp.",
    url: "/fundis",
  },
};

const howItWorks = [
  {
    icon: ThumbsUp,
    title: "Neighbours vote",
    body: "After a job, tell everyone whether they showed up. One vote per neighbour, tied to a hashed identifier.",
  },
  {
    icon: ShieldCheck,
    title: "Reviewed before live",
    body: "Every new profile is checked by an admin before it appears in the directory.",
  },
  {
    icon: MessageCircle,
    title: "Chat on WhatsApp",
    body: "Tap through to a prefilled WhatsApp message. No accounts, no booking fees, no middleman.",
  },
];

function filterHref(trade: string, area: string): string {
  const params = new URLSearchParams();
  if (trade) params.set("trade", trade);
  if (area) params.set("area", area);
  const qs = params.toString();
  return qs ? `/fundis?${qs}` : "/fundis";
}

/**
 * Fundi Finder directory. Approved profiles are read from Supabase (the
 * phone-free `fundis_public` view) with a mock fallback for local preview.
 * Filters (?trade=&area=) are server-rendered so results are linkable.
 */
export default async function FundisPage({
  searchParams,
}: {
  searchParams: Promise<{ trade?: string; area?: string }>;
}) {
  const params = await searchParams;
  const all = await fetchFundis();
  const tradeOptions = fundiTradeOptions(all);
  const areaOptions = fundiAreaOptions(all);

  const activeTrade = params.trade
    ? (tradeOptions.find(
        (t) => t.toLowerCase() === params.trade!.toLowerCase(),
      ) ?? "")
    : "";
  const activeArea = params.area
    ? (areaOptions.find(
        (a) => a.toLowerCase() === params.area!.toLowerCase(),
      ) ?? "")
    : "";

  const results = filterFundis(all, {
    trade: activeTrade || undefined,
    area: activeArea || undefined,
  });
  return (
    <>
      {/* Hero */}
      <section className="on-dark relative isolate overflow-hidden bg-night">
        <Image
          src="/images/properties/thatch-cottage.jpg"
          alt="Thatched-roof home among palms on a sandy lane in Watamu"
          width={1400}
          height={880}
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
            Fundi Finder
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl leading-[1.05] font-semibold text-white text-balance sm:text-6xl">
            Find a fundi who actually shows up
          </h1>
          <p className="mt-5 max-w-xl text-lg text-white/85">
            Plumbers, electricians, cleaners and more — recommended by
            neighbours, reviewed before going live, and one WhatsApp tap away.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="#directory"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-coral px-7 py-3.5 font-semibold text-night shadow-[0_12px_36px_rgb(255_107_74/0.45)] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-coral-deep hover:text-white"
            >
              Browse fundis
              <ArrowRight aria-hidden className="size-4" />
            </a>
            <Link
              href="/fundis/join"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/40 bg-white/10 px-7 py-3.5 font-semibold text-white backdrop-blur transition-colors duration-200 hover:bg-white/20"
            >
              <UserPlus aria-hidden className="size-4" />
              Join as a fundi
            </Link>
          </div>
        </div>
      </section>

      {/* Directory + filters */}
      <section
        id="directory"
        className="scroll-mt-20 bg-sand px-4 py-16 sm:px-6 sm:py-20"
      >
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <div className="max-w-2xl">
              <h2 className="text-3xl font-semibold text-night sm:text-4xl">
                Fundis neighbours recommend
              </h2>
              <p className="mt-3 text-night/70">
                Filter by trade or area. Scores come from neighbours&apos;
                &ldquo;showed up&rdquo; votes — every profile is approved before
                it appears here.
              </p>
            </div>
          </Reveal>

          <div className="mt-8 space-y-4 rounded-2xl border border-night/8 bg-white p-5 shadow-[0_8px_30px_rgb(11_42_60/0.06)]">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <span className="w-14 shrink-0 text-xs font-semibold tracking-wide text-night/50 uppercase">
                Trade
              </span>
              <nav
                aria-label="Filter by trade"
                className="flex flex-wrap gap-2"
              >
                <Link
                  href={filterHref("", activeArea)}
                  aria-current={!activeTrade ? "page" : undefined}
                  className={
                    !activeTrade
                      ? "rounded-full bg-night px-3.5 py-1.5 text-xs font-semibold text-white"
                      : "rounded-full border border-night/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-night/70 transition-colors hover:border-night/30 hover:text-night"
                  }
                >
                  All trades
                </Link>
                {tradeOptions.map((trade) => {
                  const active =
                    activeTrade.toLowerCase() === trade.toLowerCase();
                  return (
                    <Link
                      key={trade}
                      href={filterHref(trade, activeArea)}
                      aria-current={active ? "page" : undefined}
                      className={
                        active
                          ? "rounded-full bg-night px-3.5 py-1.5 text-xs font-semibold text-white"
                          : "rounded-full border border-night/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-night/70 transition-colors hover:border-night/30 hover:text-night"
                      }
                    >
                      {trade}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <span className="w-14 shrink-0 text-xs font-semibold tracking-wide text-night/50 uppercase">
                Area
              </span>
              <nav
                aria-label="Filter by area"
                className="flex flex-wrap gap-2"
              >
                <Link
                  href={filterHref(activeTrade, "")}
                  aria-current={!activeArea ? "page" : undefined}
                  className={
                    !activeArea
                      ? "rounded-full bg-lagoon px-3.5 py-1.5 text-xs font-semibold text-white"
                      : "rounded-full border border-night/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-night/70 transition-colors hover:border-night/30 hover:text-night"
                  }
                >
                  All areas
                </Link>
                {areaOptions.map((area) => {
                  const active =
                    activeArea.toLowerCase() === area.toLowerCase();
                  return (
                    <Link
                      key={area}
                      href={filterHref(activeTrade, area)}
                      aria-current={active ? "page" : undefined}
                      className={
                        active
                          ? "rounded-full bg-lagoon px-3.5 py-1.5 text-xs font-semibold text-white"
                          : "rounded-full border border-night/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-night/70 transition-colors hover:border-night/30 hover:text-night"
                      }
                    >
                      {area}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>

          <p className="mt-4 text-xs text-night/50">
            Showing {results.length} of {all.length}{" "}
            {all.length === 1 ? "fundi" : "fundis"}
            {activeTrade && ` · ${activeTrade}`}
            {activeArea && ` · ${activeArea}`}
          </p>

          {results.length > 0 ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((fundi, i) => (
                <Reveal key={fundi.id} delay={(i % 3) * 80}>
                  <FundiCard fundi={fundi} />
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-night/10 bg-white/70 p-10 text-center">
              <h3 className="font-heading text-xl font-semibold text-night">
                No fundis match those filters yet
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-night/70">
                Try a different trade or area — or invite a fundi you trust to
                join the directory.
              </p>
              <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/fundis"
                  className="rounded-full border border-night/15 bg-white px-6 py-3 text-sm font-semibold text-night transition-colors hover:bg-night/5"
                >
                  Clear filters
                </Link>
                <Link
                  href="/fundis/join"
                  className="rounded-full bg-coral px-6 py-3 text-sm font-semibold text-night transition-transform duration-200 hover:-translate-y-0.5 hover:bg-coral-deep hover:text-white"
                >
                  Join as a fundi
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-sand-deep px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <h2 className="text-2xl font-semibold text-night sm:text-3xl">
              How Fundi Finder stays honest
            </h2>
          </Reveal>
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            {howItWorks.map((step, i) => (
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

      {/* Join CTA */}
      <section className="on-dark relative isolate overflow-hidden bg-night px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <Reveal>
            <p className="text-sm font-semibold tracking-[0.2em] text-sun uppercase">
              Are you a fundi?
            </p>
            <h2 className="mt-3 font-heading text-2xl font-semibold text-white sm:text-3xl">
              Get found by neighbours who need a hand
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-white/75">
              Add your trade, the areas you cover and a short bio. We review
              every profile before it goes live, and your phone number stays
              hidden behind a WhatsApp button.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/fundis/join"
                className="inline-flex items-center gap-2 rounded-full bg-sun px-7 py-3.5 font-semibold text-night transition-transform duration-200 hover:-translate-y-0.5"
              >
                <UserPlus aria-hidden className="size-4" />
                Join as a fundi
              </Link>
              <Link
                href="#directory"
                className="inline-flex items-center justify-center rounded-full border border-white/40 bg-white/10 px-7 py-3.5 font-semibold text-white backdrop-blur transition-colors duration-200 hover:bg-white/20"
              >
                Browse the directory
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
