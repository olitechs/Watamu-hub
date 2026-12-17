"use client";

import { useActionState } from "react";
import { Loader2, Plus } from "lucide-react";

import { addSourceAction, type VillaActionResult } from "@/app/villas/actions";
import { fieldClass } from "@/components/admin/form-ui";

export function AddSourceForm() {
  const [state, formAction, pending] = useActionState<
    VillaActionResult | null,
    FormData
  >(addSourceAction, null);
  const sourceError = state?.errors?.source?.[0];
  const urlError = state?.errors?.url?.[0];
  const defaultSource = state?.ok ? "airbnb" : (state?.values?.source ?? "airbnb");
  const defaultUrl = state?.ok ? "" : (state?.values?.url ?? "");

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)]">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="source-type"
            className="text-sm font-semibold text-night"
          >
            Source
          </label>
          <select
            key={`source-${defaultSource}`}
            id="source-type"
            name="source"
            defaultValue={defaultSource}
            disabled={pending}
            aria-invalid={Boolean(sourceError)}
            className={fieldClass(Boolean(sourceError))}
          >
            <option value="airbnb">Airbnb</option>
            <option value="booking">Booking.com</option>
            <option value="other">Other iCal</option>
          </select>
          {sourceError && (
            <p role="alert" className="text-xs text-coral">
              {sourceError}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="source-url"
            className="text-sm font-semibold text-night"
          >
            iCal URL
          </label>
          <input
            key={`url-${defaultUrl}`}
            id="source-url"
            name="url"
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            placeholder="https://…/calendar.ics"
            defaultValue={defaultUrl}
            required
            disabled={pending}
            aria-invalid={Boolean(urlError)}
            aria-describedby={urlError ? "source-url-error" : "source-url-hint"}
            className={fieldClass(Boolean(urlError))}
          />
          {urlError ? (
            <p id="source-url-error" role="alert" className="text-xs text-coral">
              {urlError}
            </p>
          ) : (
            <p id="source-url-hint" className="text-xs text-night/50">
              Must be an https:// link. In Airbnb: Calendar → Sync calendars →
              Export calendar. In Booking.com: Calendar → Export calendar.
            </p>
          )}
        </div>
      </div>

      {state?.message && (
        <p
          role={state.ok ? "status" : "alert"}
          className={
            state.ok
              ? "rounded-xl border border-mangrove/25 bg-mangrove/8 px-4 py-3 text-sm text-night"
              : "rounded-xl border border-coral/25 bg-coral/5 px-4 py-3 text-sm text-night"
          }
        >
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-lagoon px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lagoon-deep disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? (
          <Loader2 aria-hidden className="size-4 animate-spin" />
        ) : (
          <Plus aria-hidden className="size-4" />
        )}
        {pending ? "Connecting & syncing…" : "Connect calendar"}
      </button>
    </form>
  );
}
