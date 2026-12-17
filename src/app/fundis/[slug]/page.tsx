import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Languages,
  MapPin,
  MessageCircle,
  ShieldCheck,
  ThumbsUp,
} from "lucide-react";

import { FundiCard } from "@/components/fundis/fundi-card";
import { FundiVote } from "@/components/fundis/fundi-vote";
import { buildFundiJsonLd } from "@/lib/jsonld";
import {
  fetchFundiBySlug,
  fetchFundis,
  fundiInitials,
  fundiTrades,
  mockFundis,
} from "@/lib/fundis";
import { fundiWhatsappMessage, whatsappLink } from "@/lib/whatsapp";

export function generateStaticParams() {
  return mockFundis.map((f) => ({ slug: f.slug }));
}

/** `params` is read per-request for unknown slugs — blocking route opt-out. */
export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const fundi = await fetchFundiBySlug(slug);
  if (!fundi) return { title: "Fundi not found" };
  return {
    title: `${fundi.name} — ${fundi.trade} in Watamu`,
    description: fundi.bio,
    alternates: { canonical: `/fundis/${fundi.slug}` },
    openGraph: {
      title: `${fundi.name} — ${fundi.trade} · Watamu Hub`,
      description: fundi.bio,
      url: `/fundis/${fundi.slug}`,
    },
  };
}

/**
 * Fundi profile page. Profile data comes from the phone-free `fundis_public`
 * view; the WhatsApp number is fetched server-side solely to build the
 * prefilled click-to-chat link and is never rendered as visible text or
 * included in the JSON-LD.
 */
export default async function FundiProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const fundi = await fetchFundiBySlug(slug);
  if (!fundi) notFound();

  const all = await fetchFundis();
  const sameTrade = all.filter(
    (f) => f.slug !== fundi.slug && f.trade === fundi.trade,
  );
  const others = all.filter(
    (f) => f.slug !== fundi.slug && f.trade !== fundi.trade,
  );
  const related = [...sameTrade, ...others].slice(0, 3);

  const initials = fundiInitials(fundi.name);
  const firstName = fundi.name.split(" ")[0];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(buildFundiJsonLd(fundi)),
        }}
      />

      <article className="bg-sand">
        {/* Header */}
        <div className="on-dark relative isolate overflow-hidden bg-night">
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-gradient-to-b from-night via-night to-lagoon-deep/70"
          />
          <div className="mx-auto max-w-4xl px-4 pt-28 pb-12 sm:px-6 sm:pt-36 sm:pb-16">
            <Link
              href="/fundis"
              className="inline-flex items-center gap-2 text-sm font-medium text-white/70 transition-colors hover:text-white"
            >
              <ArrowLeft aria-hidden className="size-4" />
              Back to Fundi Finder
            </Link>

            <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-start">
              {fundi.photoUrl ? (
                <Image
                  src={fundi.photoUrl}
                  alt={`${fundi.name}, ${fundi.trade}`}
                  width={112}
                  height={112}
                  priority
                  sizes="112px"
                  className="size-24 shrink-0 rounded-2xl object-cover ring-2 ring-white/20 sm:size-28"
                />
              ) : (
                <span
                  aria-hidden
                  className="inline-flex size-24 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-lagoon to-lagoon-deep font-heading text-3xl font-semibold text-white ring-2 ring-white/20 sm:size-28"
                >
                  {initials}
                </span>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex rounded-full bg-sun px-3 py-1 text-xs font-semibold text-night">
                    {fundi.trade}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white backdrop-blur"
                    title="Neighbours' 'showed up' score"
                  >
                    <ThumbsUp aria-hidden className="size-3.5 text-sun" />
                    {fundi.score > 0 ? `+${fundi.score}` : fundi.score} showed
                    up
                  </span>
                </div>
                <h1 className="mt-3 font-heading text-3xl font-semibold text-white sm:text-5xl">
                  {fundi.name}
                </h1>
                <div className="mt-4 flex flex-col gap-1.5 text-sm text-white/75">
                  {fundi.areas.length > 0 && (
                    <p className="inline-flex items-start gap-1.5">
                      <MapPin
                        aria-hidden
                        className="mt-0.5 size-4 shrink-0 text-sun"
                      />
                      Covers {fundi.areas.join(" · ")}
                    </p>
                  )}
                  {fundi.languages.length > 0 && (
                    <p className="inline-flex items-start gap-1.5">
                      <Languages
                        aria-hidden
                        className="mt-0.5 size-4 shrink-0 text-sun"
                      />
                      Speaks {fundi.languages.join(" · ")}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="mx-auto grid max-w-4xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-6">
            <section className="rounded-2xl border border-night/8 bg-white p-6 shadow-[0_8px_30px_rgb(11_42_60/0.06)]">
              <h2 className="font-heading text-xl font-semibold text-night">
                About {firstName}
              </h2>
              <p className="mt-3 leading-relaxed text-night/75">{fundi.bio}</p>

              <div className="mt-5 flex flex-wrap gap-2">
                {fundi.areas.map((area) => (
                  <span
                    key={area}
                    className="rounded-full border border-night/10 bg-sand px-3 py-1 text-xs text-night/70"
                  >
                    {area}
                  </span>
                ))}
                {fundi.languages.map((language) => (
                  <span
                    key={language}
                    className="rounded-full border border-lagoon/20 bg-lagoon/10 px-3 py-1 text-xs text-lagoon"
                  >
                    {language}
                  </span>
                ))}
              </div>
            </section>

            <FundiVote
              fundiId={fundi.id}
              fundiName={fundi.name}
              initialScore={fundi.score}
            />
          </div>

          {/* Sidebar: WhatsApp CTA */}
          <aside className="h-fit rounded-2xl border border-night/8 bg-white p-6 shadow-[0_8px_30px_rgb(11_42_60/0.06)]">
            <p className="text-sm font-semibold tracking-wide text-lagoon uppercase">
              Get in touch
            </p>
            {fundi.whatsappNumber ? (
              <>
                <p className="mt-2 text-sm leading-relaxed text-night/70">
                  Message {firstName} directly on WhatsApp. The chat opens with
                  a prefilled hello mentioning {fundi.trade.toLowerCase()}.
                </p>
                <a
                  href={whatsappLink(
                    fundiWhatsappMessage(fundi),
                    fundi.whatsappNumber,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-mangrove px-5 py-3 text-sm font-semibold text-white shadow-[0_8px_24px_rgb(46_158_107/0.35)] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-mangrove/90"
                >
                  <MessageCircle aria-hidden className="size-5" />
                  Chat on WhatsApp
                </a>

                <p className="mt-4 inline-flex items-start gap-2 text-xs leading-relaxed text-night/70">
                  <ShieldCheck
                    aria-hidden
                    className="mt-0.5 size-4 shrink-0 text-lagoon"
                  />
                  The phone number is never shown publicly — it is only used
                  for this click-to-chat button. Agree the scope and price
                  before work starts.
                </p>
              </>
            ) : (
              <p className="mt-2 inline-flex items-start gap-2 text-sm leading-relaxed text-night/70">
                <ShieldCheck
                  aria-hidden
                  className="mt-0.5 size-4 shrink-0 text-lagoon"
                />
                WhatsApp contact for this profile isn&apos;t available right
                now. Please check back soon.
              </p>
            )}

            <p className="mt-4 border-t border-night/10 pt-4 text-xs leading-relaxed text-night/70">
              Know a trade they don&apos;t do?{" "}
              <Link
                href="/fundis"
                className="font-semibold text-lagoon underline underline-offset-4"
              >
                Browse the directory
              </Link>
              .
            </p>
          </aside>
        </div>

        {/* Related */}
        {related.length > 0 && (
          <div className="mx-auto max-w-4xl px-4 pb-16 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-heading text-xl font-semibold text-night">
                  More fundis in Watamu
                </h2>
                <p className="mt-1 text-sm text-night/70">
                  Other tradespeople neighbours recommend.
                </p>
              </div>
              <Link
                href="/fundis"
                className="text-sm font-semibold text-lagoon underline underline-offset-4"
              >
                View all fundis
              </Link>
            </div>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((f) => (
                <FundiCard key={f.id} fundi={f} />
              ))}
            </div>
          </div>
        )}

        {/* Join CTA */}
        <div className="border-t border-night/10 bg-sand-deep px-4 py-10 sm:px-6">
          <div className="mx-auto flex max-w-4xl flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <p className="text-sm text-night/70">
              Are you a {fundiTrades[0].toLowerCase()}, electrician or
              cleaner? Join the directory and get found by neighbours.
            </p>
            <Link
              href="/fundis/join"
              className="inline-flex shrink-0 rounded-full bg-coral px-6 py-3 text-sm font-semibold text-night transition-transform duration-200 hover:-translate-y-0.5 hover:bg-coral-deep hover:text-white"
            >
              Join as a fundi
            </Link>
          </div>
        </div>
      </article>
    </>
  );
}
