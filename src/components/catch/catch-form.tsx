"use client";

import { useActionState, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Send, Upload } from "lucide-react";

import { submitCatch, type SubmitCatchResult } from "@/app/catch/actions";
import {
  CATCH_PHOTO_TYPES,
  MAX_CATCH_PHOTO_BYTES,
  catchSchema,
  type CatchFallback,
} from "@/lib/catch-schema";
import { catchPostWhatsappMessage, whatsappLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

interface CatchFormProps {
  /** Suggested species passed from the server page (keeps this component client-only). */
  speciesSuggestions: readonly string[];
  /** Suggested landing sites passed from the server page. */
  landingSites: readonly string[];
}

type FormState = (SubmitCatchResult & { values: CatchFallback }) | null;

const inputBase =
  "w-full rounded-xl border bg-white px-4 py-3 text-base text-night placeholder:text-night/40 transition-colors focus:outline-none";

function fieldClass(invalid: boolean) {
  return cn(
    inputBase,
    invalid
      ? "border-coral focus-visible:border-coral focus-visible:ring-2 focus-visible:ring-coral/30"
      : "border-night/15 focus-visible:border-lagoon focus-visible:ring-2 focus-visible:ring-lagoon/25",
  );
}

/**
 * "Post today's catch" form.
 *
 * Mirrors the server schema for instant feedback, validates the optional
 * photo client-side (JPG/PNG/WebP, 5 MB max), and submits to the `submitCatch`
 * server action — the server re-validates everything, rate-limits by hashed
 * IP, and enforces the same photo limits. Without Supabase, the success state
 * offers a prefilled WhatsApp fallback so the listing is never lost.
 */
export function CatchForm({ speciesSuggestions, landingSites }: CatchFormProps) {
  const [state, formAction, pending] = useActionState(submitCatch, null);
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<FormState>(null);

  const result = state as SubmitCatchResult | null;
  const valuesForWhatsApp = submitted?.values;

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    const form = e.currentTarget;
    const fd = new FormData(form);
    const get = (k: string) => String(fd.get(k) ?? "");

    const parsed = catchSchema.safeParse({
      sellerName: get("sellerName"),
      phone: get("phone"),
      species: get("species"),
      pricePerKg: get("pricePerKg"),
      quantityKg: get("quantityKg"),
      landingSite: get("landingSite"),
    });

    const errs: Record<string, string> = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!errs[key]) errs[key] = issue.message;
      }
    }

    const photo = fd.get("photo");
    if (photo instanceof File && photo.size > 0) {
      if (!CATCH_PHOTO_TYPES.includes(photo.type as never)) {
        errs.photo = "Photo must be a JPG, PNG or WebP image";
      } else if (photo.size > MAX_CATCH_PHOTO_BYTES) {
        errs.photo = "Photo must be 5 MB or smaller";
      }
    }

    setClientErrors(errs);
    setSubmitted({
      ok: false,
      saved: false,
      values: {
        sellerName: get("sellerName"),
        phone: get("phone"),
        species: get("species"),
        pricePerKg: get("pricePerKg"),
        quantityKg: get("quantityKg"),
        landingSite: get("landingSite"),
      },
    });

    if (Object.keys(errs).length > 0) e.preventDefault();
  }

  const serverErrors = result?.errors;
  const errorFor = (field: string) =>
    clientErrors[field] ?? serverErrors?.[field]?.[0];

  const fieldKeys = [
    "sellerName",
    "phone",
    "species",
    "pricePerKg",
    "quantityKg",
    "landingSite",
    "photo",
  ];
  const formErrors = Object.keys(serverErrors ?? {}).filter(
    (k) => !fieldKeys.includes(k),
  );
  const formError = formErrors.flatMap((k) => serverErrors![k]).join(" ");

  if (result?.ok) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-mangrove/30 bg-mangrove/8 p-8 text-center"
      >
        <CheckCircle2 aria-hidden className="mx-auto size-12 text-mangrove" />
        <h3 className="mt-4 font-heading text-2xl font-semibold text-night">
          {result.saved ? "Catch posted!" : "Thanks — almost there!"}
        </h3>
        <p className="mx-auto mt-2 max-w-md text-night/70">
          {result.saved
            ? "Your listing is live on today's board and will drop off automatically after 24 hours."
            : "We couldn't reach our database just now, so send your catch details on WhatsApp instead — everything is prefilled."}
        </p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {!result.saved && valuesForWhatsApp && (
            <a
              href={whatsappLink(catchPostWhatsappMessage(valuesForWhatsApp))}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-mangrove px-6 py-3 font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5"
            >
              Continue on WhatsApp
            </a>
          )}
          <Link
            href="/catch"
            className="rounded-full border border-night/15 px-6 py-3 font-semibold text-night transition-colors hover:bg-night/5"
          >
            Back to the board
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      id="catch-form"
      action={formAction}
      onSubmit={onSubmit}
      noValidate
      encType="multipart/form-data"
      className="rounded-2xl border border-night/8 bg-white p-6 shadow-[0_8px_30px_rgb(11_42_60/0.06)] sm:p-8"
      aria-describedby="catch-form-intro"
    >
      {formError && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-coral/20 bg-coral/5 px-4 py-3 text-sm text-coral"
        >
          {formError}
        </p>
      )}
      <p id="catch-form-intro" className="sr-only">
        Post today&apos;s catch. Name, phone, species, price per kg, quantity,
        and landing site are required. Your phone number is normalised to +254
        and used only for the WhatsApp chat button; it is never shown publicly.
        Listings expire after 24 hours. An optional photo can be uploaded as
        JPG, PNG or WebP up to 5 MB.
      </p>

      <div className="grid gap-5 sm:grid-cols-2">
        {/* Name */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="sellerName" className="text-sm font-semibold text-night">
            Your name <span aria-hidden className="text-coral">*</span>
          </label>
          <input
            id="sellerName"
            name="sellerName"
            type="text"
            autoComplete="name"
            required
            aria-invalid={Boolean(errorFor("sellerName"))}
            aria-describedby={errorFor("sellerName") ? "catch-name-error" : undefined}
            className={fieldClass(Boolean(errorFor("sellerName")))}
            placeholder="e.g. Ali Bakari"
          />
          {errorFor("sellerName") && (
            <p id="catch-name-error" role="alert" className="text-sm text-coral">
              {errorFor("sellerName")}
            </p>
          )}
        </div>

        {/* Phone */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="phone" className="text-sm font-semibold text-night">
            WhatsApp phone <span aria-hidden className="text-coral">*</span>
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            aria-invalid={Boolean(errorFor("phone"))}
            aria-describedby={errorFor("phone") ? "catch-phone-error" : "catch-phone-hint"}
            className={fieldClass(Boolean(errorFor("phone")))}
            placeholder="0712 345 678"
          />
          {errorFor("phone") ? (
            <p id="catch-phone-error" role="alert" className="text-sm text-coral">
              {errorFor("phone")}
            </p>
          ) : (
            <p id="catch-phone-hint" className="text-xs text-night/50">
              Saved as +254 format. Used only for the WhatsApp button — never
              shown publicly.
            </p>
          )}
        </div>

        {/* Species */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="species" className="text-sm font-semibold text-night">
            Species <span aria-hidden className="text-coral">*</span>
          </label>
          <input
            id="species"
            name="species"
            type="text"
            list="catch-species"
            required
            aria-invalid={Boolean(errorFor("species"))}
            aria-describedby={errorFor("species") ? "catch-species-error" : "catch-species-hint"}
            className={fieldClass(Boolean(errorFor("species")))}
            placeholder="Red snapper, kingfish, octopus…"
          />
          <datalist id="catch-species">
            {speciesSuggestions.map((species) => (
              <option key={species} value={species} />
            ))}
          </datalist>
          {errorFor("species") ? (
            <p id="catch-species-error" role="alert" className="text-sm text-coral">
              {errorFor("species")}
            </p>
          ) : (
            <p id="catch-species-hint" className="text-xs text-night/50">
              Pick a suggestion or type your own.
            </p>
          )}
        </div>

        {/* Landing site */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="landingSite" className="text-sm font-semibold text-night">
            Landing site <span aria-hidden className="text-coral">*</span>
          </label>
          <input
            id="landingSite"
            name="landingSite"
            type="text"
            list="catch-landing-sites"
            required
            aria-invalid={Boolean(errorFor("landingSite"))}
            aria-describedby={
              errorFor("landingSite") ? "catch-site-error" : "catch-site-hint"
            }
            className={fieldClass(Boolean(errorFor("landingSite")))}
            placeholder="Watamu Fish Market, Mida Creek…"
          />
          <datalist id="catch-landing-sites">
            {landingSites.map((site) => (
              <option key={site} value={site} />
            ))}
          </datalist>
          {errorFor("landingSite") ? (
            <p id="catch-site-error" role="alert" className="text-sm text-coral">
              {errorFor("landingSite")}
            </p>
          ) : (
            <p id="catch-site-hint" className="text-xs text-night/50">
              Where buyers can find you.
            </p>
          )}
        </div>

        {/* Price per kg */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="pricePerKg" className="text-sm font-semibold text-night">
            Price per kg (KES) <span aria-hidden className="text-coral">*</span>
          </label>
          <input
            id="pricePerKg"
            name="pricePerKg"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            required
            aria-invalid={Boolean(errorFor("pricePerKg"))}
            aria-describedby={
              errorFor("pricePerKg") ? "catch-price-error" : "catch-price-hint"
            }
            className={fieldClass(Boolean(errorFor("pricePerKg")))}
            placeholder="e.g. 900"
          />
          {errorFor("pricePerKg") ? (
            <p id="catch-price-error" role="alert" className="text-sm text-coral">
              {errorFor("pricePerKg")}
            </p>
          ) : (
            <p id="catch-price-hint" className="text-xs text-night/50">
              Whole shillings, set by you.
            </p>
          )}
        </div>

        {/* Quantity */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="quantityKg" className="text-sm font-semibold text-night">
            Quantity available (kg) <span aria-hidden className="text-coral">*</span>
          </label>
          <input
            id="quantityKg"
            name="quantityKg"
            type="number"
            inputMode="decimal"
            min={0.1}
            step={0.1}
            required
            aria-invalid={Boolean(errorFor("quantityKg"))}
            aria-describedby={
              errorFor("quantityKg") ? "catch-quantity-error" : "catch-quantity-hint"
            }
            className={fieldClass(Boolean(errorFor("quantityKg")))}
            placeholder="e.g. 12"
          />
          {errorFor("quantityKg") ? (
            <p id="catch-quantity-error" role="alert" className="text-sm text-coral">
              {errorFor("quantityKg")}
            </p>
          ) : (
            <p id="catch-quantity-hint" className="text-xs text-night/50">
              Decimals are fine — e.g. 2.5 kg.
            </p>
          )}
        </div>
      </div>

      {/* Photo */}
      <div className="mt-5 flex flex-col gap-1.5">
        <label htmlFor="photo" className="text-sm font-semibold text-night">
          Photo{" "}
          <span className="text-xs font-normal text-night/50">(optional)</span>
        </label>
        <div
          className={cn(
            "flex items-center gap-3 rounded-xl border bg-white px-4 py-3",
            errorFor("photo") ? "border-coral" : "border-night/15",
          )}
        >
          <Upload aria-hidden className="size-4 shrink-0 text-lagoon" />
          <input
            id="photo"
            name="photo"
            type="file"
            accept={CATCH_PHOTO_TYPES.join(",")}
            aria-invalid={Boolean(errorFor("photo"))}
            aria-describedby={errorFor("photo") ? "catch-photo-error" : "catch-photo-hint"}
            className="w-full min-w-0 text-sm text-night/80 file:mr-3 file:rounded-full file:border-0 file:bg-lagoon/10 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-lagoon"
          />
        </div>
        {errorFor("photo") ? (
          <p id="catch-photo-error" role="alert" className="text-sm text-coral">
            {errorFor("photo")}
          </p>
        ) : (
          <p id="catch-photo-hint" className="text-xs text-night/50">
            JPG, PNG or WebP, up to 5 MB. A clear photo of the catch helps it
            sell.
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-full bg-coral px-7 py-3.5 font-semibold text-night shadow-[0_10px_30px_rgb(255_107_74/0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-coral-deep hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? (
            <>
              <Loader2 aria-hidden className="size-5 animate-spin" />
              Posting…
            </>
          ) : (
            <>
              <Send aria-hidden className="size-5" />
              Post today&apos;s catch
            </>
          )}
        </button>
        <p className="text-xs text-night/50">
          Goes live straight away · drops off after 24 hours.
        </p>
      </div>
    </form>
  );
}
