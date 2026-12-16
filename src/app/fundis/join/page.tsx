import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  MessageCircle,
  ShieldCheck,
  ThumbsUp,
  UserPlus,
} from "lucide-react";

import { FundiJoinForm } from "@/components/fundis/fundi-join-form";
import { Reveal } from "@/components/reveal";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { fundiTrades } from "@/lib/fundis";

export const metadata: Metadata = {
  title: "Join as a fundi — get found in Watamu",
  description:
    "Plumber, electrician, cleaner or other trade in Watamu? Add your profile to Fundi Finder. Free to join, reviewed before going live, and your phone number stays hidden behind a WhatsApp button.",
  alternates: { canonical: "/fundis/join" },
  openGraph: {
    title: "Join Fundi Finder — Watamu Hub",
    description:
      "Get found by neighbours who need a plumber, electrician, cleaner or other trusted trade in Watamu.",
    url: "/fundis/join",
  },
};

const steps = [
  {
    icon: UserPlus,
    title: "Tell us about your work",
    body: "Your name, trade, the areas you cover, languages and a short bio. Add a photo if you have one.",
  },
  {
    icon: ShieldCheck,
    title: "We review your profile",
    body: "Every application is checked by an admin before it goes live. New profiles start hidden from the directory.",
  },
  {
    icon: MessageCircle,
    title: "Neighbours reach you on WhatsApp",
    body: "Your phone number is never shown publicly. Visitors tap “Chat on WhatsApp” to open a prefilled message.",
  },
  {
    icon: ThumbsUp,
    title: "Build a reputation",
    body: "After each job, neighbours vote whether you showed up. One vote per person, tied to a hashed identifier.",
  },
];

/**
 * "Join as a fundi" page: explains the process and hosts the application
 * form. Kept server-rendered except the form itself, which validates with
 * the shared Zod schema and handles client photo checks.
 */
export default function FundiJoinPage() {
  return (
    <>
      {/* Hero */}
      <section className="on-dark relative isolate overflow-hidden bg-night">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-b from-night via-night to-lagoon-deep/70"
        />
        <div className="mx-auto max-w-4xl px-4 pt-32 pb-14 sm:px-6 sm:pt-40 sm:pb-16">
          <Link
            href="/fundis"
            className="inline-flex items-center gap-2 text-sm font-medium text-white/70 transition-colors hover:text-white"
          >
            <ArrowLeft aria-hidden className="size-4" />
            Back to Fundi Finder
          </Link>
          <p className="mt-8 text-sm font-semibold tracking-[0.2em] text-sun uppercase">
            Join Fundi Finder
          </p>
          <h1 className="mt-4 max-w-2xl text-4xl leading-[1.05] font-semibold text-white text-balance sm:text-5xl">
            Get found by neighbours who need a hand
          </h1>
          <p className="mt-5 max-w-xl text-lg text-white/85">
            Add your profile to Watamu&apos;s neighbour-vetted directory of
            plumbers, electricians, cleaners and other trades.
          </p>
        </div>
      </section>

      {/* Form + explainer */}
      <section className="bg-sand px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1.25fr]">
          <Reveal>
            <div>
              <p className="text-sm font-semibold tracking-[0.2em] text-lagoon uppercase">
                How it works
              </p>
              <h2 className="mt-3 text-3xl font-semibold text-night sm:text-4xl">
                A profile that works for you
              </h2>
              <p className="mt-4 text-night/70">
                It takes a couple of minutes. No account needed — just your
                details and the trade you do.
              </p>

              <ul className="mt-8 space-y-4">
                {steps.map((step) => (
                  <li key={step.title} className="flex gap-4">
                    <span className="mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-lagoon/15 text-lagoon">
                      <step.icon aria-hidden className="size-5" />
                    </span>
                    <div>
                      <h3 className="font-heading text-base font-semibold text-night">
                        {step.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-night/70">
                        {step.body}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-8 rounded-2xl border border-night/10 bg-white/70 p-5 text-sm text-night/70">
                <p className="font-semibold text-night">Before you apply</p>
                <p className="mt-1.5">
                  Your phone number must be a Kenyan mobile number — we
                  normalise it to +254 format automatically.
                </p>
                <ul className="mt-3 space-y-1.5">
                  <li className="inline-flex items-center gap-2">
                    <CheckCircle2 aria-hidden className="size-4 text-mangrove" />
                    Free to be listed — no listing fee.
                  </li>
                  <li className="inline-flex items-center gap-2">
                    <CheckCircle2 aria-hidden className="size-4 text-mangrove" />
                    Photo must be JPG, PNG or WebP under 5 MB.
                  </li>
                  <li className="inline-flex items-center gap-2">
                    <CheckCircle2 aria-hidden className="size-4 text-mangrove" />
                    Your number is never published.
                  </li>
                </ul>
                <div className="mt-5">
                  <WhatsAppButton
                    message="Hello Watamu Hub 👋 I'd like to join Fundi Finder."
                    size="sm"
                  >
                    Prefer to apply on WhatsApp?
                  </WhatsAppButton>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={100}>
            <FundiJoinForm trades={fundiTrades} />
          </Reveal>
        </div>
      </section>
    </>
  );
}
