"use client";

import { useActionState } from "react";
import { CheckCircle2, Loader2, Mail } from "lucide-react";

import { sendMagicLink, type MagicLinkResult } from "@/app/admin/login/actions";
import { fieldClass } from "@/components/admin/form-ui";

export function LoginForm({
  next,
  configured,
}: {
  next: string;
  configured: boolean;
}) {
  const [state, formAction, pending] = useActionState<MagicLinkResult | null, FormData>(
    sendMagicLink,
    null,
  );
  const emailError = state?.errors?.email?.[0];

  return (
    <div className="space-y-4">
      {state?.ok && state.sent && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-mangrove/25 bg-mangrove/8 px-4 py-3 text-sm text-night"
        >
          <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-mangrove" />
          <p>{state.message}</p>
        </div>
      )}
      {state && !state.ok && state.message && (
        <p
          role="alert"
          className="rounded-xl border border-coral/25 bg-coral/5 px-4 py-3 text-sm text-coral"
        >
          {state.message}
        </p>
      )}

      <form action={formAction} noValidate className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-sm font-semibold text-night">
            Admin email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "email-error" : "email-hint"}
            className={fieldClass(Boolean(emailError))}
            placeholder="you@watamuhub.co.ke"
          />
          {emailError ? (
            <p id="email-error" role="alert" className="text-xs text-coral">
              {emailError}
            </p>
          ) : (
            <p id="email-hint" className="text-xs text-night/50">
              We&apos;ll email you a one-time magic link — no password needed.
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={pending || !configured}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-lagoon px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-lagoon-deep disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? (
            <>
              <Loader2 aria-hidden className="size-4 animate-spin" />
              Sending link…
            </>
          ) : (
            <>
              <Mail aria-hidden className="size-4" />
              Email me a sign-in link
            </>
          )}
        </button>
        {!configured && (
          <p className="text-center text-xs text-night/50">
            Sign-in is disabled until Supabase is configured.
          </p>
        )}
      </form>
    </div>
  );
}
