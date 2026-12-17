"use client";

import { useActionState } from "react";
import { Loader2, Mail } from "lucide-react";

import {
  sendOwnerMagicLink,
  type OwnerMagicLinkResult,
} from "@/app/villas/login/actions";
import { fieldClass } from "@/components/admin/form-ui";

export function OwnerLoginForm({ configured }: { configured: boolean }) {
  const [state, formAction, pending] = useActionState<
    OwnerMagicLinkResult | null,
    FormData
  >(sendOwnerMagicLink, null);
  const emailError = state?.errors?.email?.[0];

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="owner-email" className="text-sm font-semibold text-night">
          Email address
        </label>
        <input
          id="owner-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          disabled={!configured || pending}
          aria-invalid={Boolean(emailError)}
          aria-describedby={emailError ? "owner-email-error" : undefined}
          className={fieldClass(Boolean(emailError))}
        />
        {emailError && (
          <p id="owner-email-error" role="alert" className="text-xs text-coral">
            {emailError}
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
        disabled={!configured || pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-lagoon px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-lagoon-deep disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? (
          <Loader2 aria-hidden className="size-4 animate-spin" />
        ) : (
          <Mail aria-hidden className="size-4" />
        )}
        {pending ? "Sending link…" : "Email me a sign-in link"}
      </button>

      {!configured && (
        <p className="text-xs text-night/70">
          Sign-in is unavailable until Supabase is configured.
        </p>
      )}
    </form>
  );
}
