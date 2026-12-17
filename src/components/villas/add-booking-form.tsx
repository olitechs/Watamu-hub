"use client";

import { useActionState } from "react";
import { Loader2, Plus } from "lucide-react";

import {
  addManualBookingAction,
  type VillaActionResult,
} from "@/app/villas/actions";
import { fieldClass } from "@/components/admin/form-ui";

export function AddBookingForm() {
  const [state, formAction, pending] = useActionState<
    VillaActionResult | null,
    FormData
  >(addManualBookingAction, null);
  const errors = state?.errors ?? {};
  const startError = errors.startDate?.[0];
  const endError = errors.endDate?.[0];
  const summaryError = errors.summary?.[0];
  const values = state?.ok
    ? { startDate: "", endDate: "", summary: "" }
    : {
        startDate: state?.values?.startDate ?? "",
        endDate: state?.values?.endDate ?? "",
        summary: state?.values?.summary ?? "",
      };

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="booking-start"
            className="text-sm font-semibold text-night"
          >
            Check-in
          </label>
          <input
            key={`start-${values.startDate}`}
            id="booking-start"
            name="startDate"
            type="date"
            defaultValue={values.startDate}
            required
            disabled={pending}
            aria-invalid={Boolean(startError)}
            aria-describedby={startError ? "booking-start-error" : undefined}
            className={fieldClass(Boolean(startError))}
          />
          {startError && (
            <p id="booking-start-error" role="alert" className="text-xs text-coral">
              {startError}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="booking-end"
            className="text-sm font-semibold text-night"
          >
            Check-out
          </label>
          <input
            key={`end-${values.endDate}`}
            id="booking-end"
            name="endDate"
            type="date"
            defaultValue={values.endDate}
            required
            disabled={pending}
            aria-invalid={Boolean(endError)}
            aria-describedby={endError ? "booking-end-error" : "booking-end-hint"}
            className={fieldClass(Boolean(endError))}
          />
          {endError ? (
            <p id="booking-end-error" role="alert" className="text-xs text-coral">
              {endError}
            </p>
          ) : (
            <p id="booking-end-hint" className="text-xs text-night/70">
              The check-out day is free for the next guest.
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="booking-summary"
          className="text-sm font-semibold text-night"
        >
          Private note <span className="font-normal text-night/70">(optional)</span>
        </label>
        <input
          key={`summary-${values.summary}`}
          id="booking-summary"
          name="summary"
          type="text"
          maxLength={200}
          defaultValue={values.summary}
          placeholder="e.g. Direct guest — deposit paid"
          disabled={pending}
          aria-invalid={Boolean(summaryError)}
          className={fieldClass(Boolean(summaryError))}
        />
        {summaryError && (
          <p role="alert" className="text-xs text-coral">
            {summaryError}
          </p>
        )}
        <p className="text-xs text-night/70">
          Only you can see this. Never included in the exported calendar.
        </p>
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
        className="inline-flex items-center justify-center gap-2 rounded-full bg-mangrove px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-mangrove/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? (
          <Loader2 aria-hidden className="size-4 animate-spin" />
        ) : (
          <Plus aria-hidden className="size-4" />
        )}
        {pending ? "Adding…" : "Add manual booking"}
      </button>
    </form>
  );
}
