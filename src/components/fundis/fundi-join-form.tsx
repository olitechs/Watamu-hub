"use client";

import { useActionState, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Send, Upload } from "lucide-react";

import {
  submitFundi,
  type SubmitFundiResult,
} from "@/app/fundis/actions";
import {
  FUNDI_PHOTO_TYPES,
  MAX_FUNDI_PHOTO_BYTES,
  fundiJoinSchema,
  type FundiJoinFallback,
} from "@/lib/fundi-schema";
import { fundiJoinWhatsappMessage, whatsappLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

interface FundiJoinFormProps {
  /** Suggested trades passed from the server page (keeps this component client-only). */
  trades: readonly string[];
}

type FormState = (SubmitFundiResult & { values: FundiJoinFallback }) | null;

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
 * "Join as a fundi" application form.
 *
 * Mirrors the server schema for instant feedback, validates the optional
 * photo client-side (JPG/PNG/WebP, 5 MB max), and submits to the
 * `submitFundi` server action — the server re-validates everything and
 * enforces the same limits. Without Supabase, the success state offers a
 * prefilled WhatsApp fallback so the application is never lost.
 */
export function FundiJoinForm({ trades }: FundiJoinFormProps) {
  const [state, formAction, pending] = useActionState(submitFundi, null);
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<FormState>(null);

  const result = state as SubmitFundiResult | null;
  const valuesForWhatsApp = submitted?.values;

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    const form = e.currentTarget;
    const fd = new FormData(form);
    const get = (k: string) => String(fd.get(k) ?? "");

    const parsed = fundiJoinSchema.safeParse({
      name: get("name"),
      trade: get("trade"),
      areas: get("areas"),
      languages: get("languages"),
      bio: get("bio"),
      phone: get("phone"),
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
      if (!FUNDI_PHOTO_TYPES.includes(photo.type as never)) {
        errs.photo = "Photo must be a JPG, PNG or WebP image";
      } else if (photo.size > MAX_FUNDI_PHOTO_BYTES) {
        errs.photo = "Photo must be 5 MB or smaller";
      }
    }

    setClientErrors(errs);
    setSubmitted({
      ok: false,
      saved: false,
      values: {
        name: get("name"),
        trade: get("trade"),
        areas: get("areas"),
        languages: get("languages"),
        bio: get("bio"),
        phone: get("phone"),
      },
    });

    // Stop a doomed submission (e.g. oversized photo) from uploading; the
    // server still validates authoritatively for anything that gets through.
    if (Object.keys(errs).length > 0) e.preventDefault();
  }

  const serverErrors = result?.errors;
  const errorFor = (field: string) =>
    clientErrors[field] ?? serverErrors?.[field]?.[0];

  const fieldKeys = [
    "name",
    "trade",
    "areas",
    "languages",
    "bio",
    "phone",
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
          {result.saved ? "Application received!" : "Thanks — almost there!"}
        </h3>
        <p className="mx-auto mt-2 max-w-md text-night/70">
          {result.saved
            ? "We review every profile before it goes live. Once approved, your profile will appear in the Fundi Finder directory."
            : "We couldn't reach our database just now, so send your details on WhatsApp instead — everything is prefilled."}
        </p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {!result.saved && valuesForWhatsApp && (
            <a
              href={whatsappLink(fundiJoinWhatsappMessage(valuesForWhatsApp))}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-mangrove px-6 py-3 font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5"
            >
              Continue on WhatsApp
            </a>
          )}
          <Link
            href="/fundis"
            className="rounded-full border border-night/15 px-6 py-3 font-semibold text-night transition-colors hover:bg-night/5"
          >
            Back to Fundi Finder
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      id="fundi-join-form"
      action={formAction}
      onSubmit={onSubmit}
      noValidate
      encType="multipart/form-data"
      className="rounded-2xl border border-night/8 bg-white p-6 shadow-[0_8px_30px_rgb(11_42_60/0.06)] sm:p-8"
      aria-describedby="fundi-join-intro"
    >
      {formError && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-coral/20 bg-coral/5 px-4 py-3 text-sm text-coral"
        >
          {formError}
        </p>
      )}
      <p id="fundi-join-intro" className="sr-only">
        Join Fundi Finder. Name, trade, areas, bio and phone are required. Your
        phone number is normalised to +254 and used only for the WhatsApp chat
        button; it is never shown publicly. An optional photo can be uploaded
        as JPG, PNG or WebP up to 5 MB.
      </p>

      <div className="grid gap-5 sm:grid-cols-2">
        {/* Name */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="name" className="text-sm font-semibold text-night">
            Full name <span aria-hidden className="text-coral">*</span>
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            required
            aria-invalid={Boolean(errorFor("name"))}
            aria-describedby={errorFor("name") ? "fundi-name-error" : undefined}
            className={fieldClass(Boolean(errorFor("name")))}
            placeholder="e.g. Juma Kaingu"
          />
          {errorFor("name") && (
            <p id="fundi-name-error" role="alert" className="text-sm text-coral">
              {errorFor("name")}
            </p>
          )}
        </div>

        {/* Trade */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="trade" className="text-sm font-semibold text-night">
            Trade <span aria-hidden className="text-coral">*</span>
          </label>
          <input
            id="trade"
            name="trade"
            type="text"
            list="fundi-trades"
            required
            aria-invalid={Boolean(errorFor("trade"))}
            aria-describedby={errorFor("trade") ? "fundi-trade-error" : "fundi-trade-hint"}
            className={fieldClass(Boolean(errorFor("trade")))}
            placeholder="Plumber, electrician, cleaner…"
          />
          <datalist id="fundi-trades">
            {trades.map((trade) => (
              <option key={trade} value={trade} />
            ))}
          </datalist>
          {errorFor("trade") ? (
            <p id="fundi-trade-error" role="alert" className="text-sm text-coral">
              {errorFor("trade")}
            </p>
          ) : (
            <p id="fundi-trade-hint" className="text-xs text-night/50">
              Pick a suggestion or type your own trade.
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
            aria-describedby={errorFor("phone") ? "fundi-phone-error" : "fundi-phone-hint"}
            className={fieldClass(Boolean(errorFor("phone")))}
            placeholder="0712 345 678"
          />
          {errorFor("phone") ? (
            <p id="fundi-phone-error" role="alert" className="text-sm text-coral">
              {errorFor("phone")}
            </p>
          ) : (
            <p id="fundi-phone-hint" className="text-xs text-night/50">
              Saved as +254 format. Used only for the WhatsApp button — never
              shown publicly.
            </p>
          )}
        </div>

        {/* Languages */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="languages" className="text-sm font-semibold text-night">
            Languages{" "}
            <span className="text-xs font-normal text-night/50">(optional)</span>
          </label>
          <input
            id="languages"
            name="languages"
            type="text"
            aria-invalid={Boolean(errorFor("languages"))}
            aria-describedby={errorFor("languages") ? "fundi-languages-error" : undefined}
            className={fieldClass(Boolean(errorFor("languages")))}
            placeholder="English, Kiswahili"
          />
          {errorFor("languages") && (
            <p id="fundi-languages-error" role="alert" className="text-sm text-coral">
              {errorFor("languages")}
            </p>
          )}
        </div>
      </div>

      {/* Areas */}
      <div className="mt-5 flex flex-col gap-1.5">
        <label htmlFor="areas" className="text-sm font-semibold text-night">
          Areas you cover <span aria-hidden className="text-coral">*</span>
        </label>
        <input
          id="areas"
          name="areas"
          type="text"
          required
          aria-invalid={Boolean(errorFor("areas"))}
          aria-describedby={errorFor("areas") ? "fundi-areas-error" : "fundi-areas-hint"}
          className={fieldClass(Boolean(errorFor("areas")))}
          placeholder="Watamu town, Turtle Bay, Jacaranda"
        />
        {errorFor("areas") ? (
          <p id="fundi-areas-error" role="alert" className="text-sm text-coral">
            {errorFor("areas")}
          </p>
        ) : (
          <p id="fundi-areas-hint" className="text-xs text-night/50">
            Separate areas with commas.
          </p>
        )}
      </div>

      {/* Bio */}
      <div className="mt-5 flex flex-col gap-1.5">
        <label htmlFor="bio" className="text-sm font-semibold text-night">
          About you <span aria-hidden className="text-coral">*</span>
        </label>
        <textarea
          id="bio"
          name="bio"
          rows={4}
          required
          aria-invalid={Boolean(errorFor("bio"))}
          aria-describedby={errorFor("bio") ? "fundi-bio-error" : "fundi-bio-hint"}
          className={cn(fieldClass(Boolean(errorFor("bio"))), "resize-y")}
          placeholder="What do you fix, where have you worked, and how do you like to be contacted?"
        />
        {errorFor("bio") ? (
          <p id="fundi-bio-error" role="alert" className="text-sm text-coral">
            {errorFor("bio")}
          </p>
        ) : (
          <p id="fundi-bio-hint" className="text-xs text-night/50">
            30–600 characters. Plain, honest details work best.
          </p>
        )}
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
            accept={FUNDI_PHOTO_TYPES.join(",")}
            aria-invalid={Boolean(errorFor("photo"))}
            aria-describedby={errorFor("photo") ? "fundi-photo-error" : "fundi-photo-hint"}
            className="w-full min-w-0 text-sm text-night/80 file:mr-3 file:rounded-full file:border-0 file:bg-lagoon/10 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-lagoon"
          />
        </div>
        {errorFor("photo") ? (
          <p id="fundi-photo-error" role="alert" className="text-sm text-coral">
            {errorFor("photo")}
          </p>
        ) : (
          <p id="fundi-photo-hint" className="text-xs text-night/50">
            JPG, PNG or WebP, up to 5 MB. No photo? We&apos;ll show your initials.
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
              Sending…
            </>
          ) : (
            <>
              <Send aria-hidden className="size-5" />
              Apply to join
            </>
          )}
        </button>
        <p className="text-xs text-night/50">
          Profiles are reviewed by an admin before they appear.
        </p>
      </div>
    </form>
  );
}
