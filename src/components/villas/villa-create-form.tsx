"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";

import { createVillaAction, type VillaActionResult } from "@/app/villas/actions";
import { fieldClass } from "@/components/admin/form-ui";

export function VillaCreateForm() {
  const [state, formAction, pending] = useActionState<
    VillaActionResult | null,
    FormData
  >(createVillaAction, null);
  const nameError = state?.errors?.name?.[0];
  const defaultName = state?.ok ? "" : (state?.values?.name ?? "");

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="villa-name" className="text-sm font-semibold text-night">
          Villa name
        </label>
        <input
          key={defaultName}
          id="villa-name"
          name="name"
          type="text"
          maxLength={120}
          defaultValue={defaultName}
          placeholder="e.g. Bahari House, Watamu"
          required
          disabled={pending}
          aria-invalid={Boolean(nameError)}
          aria-describedby={nameError ? "villa-name-error" : "villa-name-hint"}
          className={fieldClass(Boolean(nameError))}
        />
        {nameError ? (
          <p id="villa-name-error" role="alert" className="text-xs text-coral">
            {nameError}
          </p>
        ) : (
          <p id="villa-name-hint" className="text-xs text-night/50">
            Used for your calendar name and a public availability URL slug.
          </p>
        )}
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
        className="inline-flex items-center justify-center gap-2 rounded-full bg-lagoon px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lagoon-deep disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending && <Loader2 aria-hidden className="size-4 animate-spin" />}
        {pending ? "Creating…" : "Create my villa"}
      </button>
    </form>
  );
}
