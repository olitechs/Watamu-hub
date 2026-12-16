import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Languages, MapPin, ThumbsUp } from "lucide-react";

import { fundiInitials, type Fundi } from "@/lib/fundis";

export function FundiCard({ fundi }: { fundi: Fundi }) {
  const initials = fundiInitials(fundi.name);
  return (
    <article className="flex h-full flex-col rounded-2xl border border-night/8 bg-white p-6 shadow-[0_8px_30px_rgb(11_42_60/0.06)] transition-all duration-300 hover:-translate-y-1 hover:border-lagoon/30 hover:shadow-[0_16px_48px_rgb(11_42_60/0.12)]">
      <div className="flex items-start gap-4">
        {fundi.photoUrl ? (
          <Image
            src={fundi.photoUrl}
            alt={`${fundi.name}, ${fundi.trade}`}
            width={72}
            height={72}
            sizes="72px"
            className="size-16 shrink-0 rounded-2xl object-cover"
          />
        ) : (
          <span
            aria-hidden
            className="inline-flex size-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-lagoon to-lagoon-deep font-heading text-xl font-semibold text-white"
          >
            {initials}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="font-heading text-lg font-semibold text-night">
            <Link
              href={`/fundis/${fundi.slug}`}
              className="transition-colors hover:text-lagoon"
            >
              {fundi.name}
            </Link>
          </h3>
          <span className="mt-1.5 inline-flex rounded-full bg-lagoon/10 px-2.5 py-1 text-xs font-semibold text-lagoon">
            {fundi.trade}
          </span>
        </div>
        <span
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sun/20 px-2.5 py-1 text-xs font-semibold text-night"
          title="Neighbours' 'showed up' score"
        >
          <ThumbsUp aria-hidden className="size-3.5 text-lagoon" />
          {fundi.score > 0 ? `+${fundi.score}` : fundi.score}
        </span>
      </div>

      <p className="mt-4 line-clamp-3 flex-1 text-sm leading-relaxed text-night/70">
        {fundi.bio}
      </p>

      <dl className="mt-4 space-y-1.5 text-xs text-night/60">
        {fundi.areas.length > 0 && (
          <div className="flex items-start gap-1.5">
            <MapPin aria-hidden className="mt-0.5 size-3.5 shrink-0 text-lagoon" />
            <dt className="sr-only">Areas covered</dt>
            <dd>{fundi.areas.join(" · ")}</dd>
          </div>
        )}
        {fundi.languages.length > 0 && (
          <div className="flex items-start gap-1.5">
            <Languages aria-hidden className="mt-0.5 size-3.5 shrink-0 text-lagoon" />
            <dt className="sr-only">Languages</dt>
            <dd>{fundi.languages.join(" · ")}</dd>
          </div>
        )}
      </dl>

      <Link
        href={`/fundis/${fundi.slug}`}
        className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-lagoon transition-colors hover:text-lagoon-deep"
      >
        View profile
        <ArrowRight aria-hidden className="size-4" />
      </Link>
    </article>
  );
}
