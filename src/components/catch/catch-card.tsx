import Image from "next/image";
import { Fish, MapPin, Timer } from "lucide-react";

import { WhatsAppButton } from "@/components/whatsapp-button";
import {
  expiresLabel,
  formatKes,
  formatKg,
  freshnessLabel,
  isVeryFresh,
  type CatchListingWithContact,
} from "@/lib/catch";
import { catchWhatsappMessage } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

/**
 * One live Catch Board listing. The seller's phone number is never rendered
 * as text — it is only passed to the click-to-chat link builder.
 */
export function CatchCard({ listing }: { listing: CatchListingWithContact }) {
  const veryFresh = isVeryFresh(listing.ageHours);
  const whatsappNumber = listing.whatsappNumber;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-night/8 bg-white shadow-[0_8px_30px_rgb(11_42_60/0.06)] transition-all duration-300 hover:-translate-y-1 hover:border-lagoon/30 hover:shadow-[0_16px_48px_rgb(11_42_60/0.12)]">
      <div className="relative aspect-[4/3] w-full bg-gradient-to-br from-lagoon/15 via-sand-deep to-sun/20">
        {listing.photoUrl ? (
          <Image
            src={listing.photoUrl}
            alt={`${listing.species} catch at ${listing.landingSite}`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover"
          />
        ) : (
          <span
            aria-hidden
            className="absolute inset-0 flex items-center justify-center text-lagoon/50"
          >
            <Fish className="size-14" />
          </span>
        )}
        <span
          className={cn(
            "absolute top-3 left-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm backdrop-blur",
            veryFresh
              ? "bg-mangrove/90 text-white"
              : "bg-white/90 text-night/75",
          )}
        >
          <Timer aria-hidden className="size-3.5" />
          Posted {freshnessLabel(listing.ageHours)}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-heading text-xl font-semibold text-night">
            {listing.species}
          </h3>
          <p className="shrink-0 rounded-full bg-sun/25 px-3 py-1 text-sm font-semibold text-night">
            {formatKes(listing.pricePerKg)}
            <span className="text-xs font-medium text-night/70"> / kg</span>
          </p>
        </div>

        <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-night/70">
          <MapPin aria-hidden className="size-4 shrink-0 text-lagoon" />
          {listing.landingSite}
        </p>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-sand px-3 py-2">
            <dt className="text-xs text-night/70">Available</dt>
            <dd className="font-semibold text-night">
              {formatKg(listing.quantityKg)}
            </dd>
          </div>
          <div className="rounded-xl bg-sand px-3 py-2">
            <dt className="text-xs text-night/70">Seller</dt>
            <dd className="truncate font-semibold text-night">
              {listing.sellerName}
            </dd>
          </div>
        </dl>

        <p className="mt-3 text-xs text-night/70">
          Listed {freshnessLabel(listing.ageHours)} · {expiresLabel(listing.hoursLeft)}
        </p>

        <div className="mt-5 flex-1" />

        {whatsappNumber ? (
          <WhatsAppButton
            size="sm"
            number={whatsappNumber}
            message={catchWhatsappMessage(listing)}
            className="w-full"
          >
            Chat on WhatsApp
          </WhatsAppButton>
        ) : (
          <p className="rounded-full bg-night/5 px-4 py-2 text-center text-xs font-medium text-night/70">
            WhatsApp contact unavailable right now
          </p>
        )}
      </div>
    </article>
  );
}
