"use client";

import { useActionState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";

import type { VillaActionResult } from "@/app/villas/actions";
import { cn } from "@/lib/utils";

type VillaAction = (
  prev: VillaActionResult | null,
  formData: FormData,
) => Promise<VillaActionResult>;

const variantClasses = {
  primary:
    "bg-lagoon text-white hover:bg-lagoon-deep disabled:bg-lagoon/60",
  danger:
    "border border-coral/30 bg-coral/5 text-coral hover:bg-coral/10 disabled:opacity-60",
  neutral:
    "border border-night/15 bg-white text-night hover:bg-night/5 disabled:opacity-60",
} as const;

const buttonBase =
  "inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed";

/**
 * Small server-action button for the owner dashboard (sync now, remove
 * source, remove manual booking, rotate export link). The server re-checks
 * the owner role and RLS scopes the write on every call.
 */
export function VillaActionForm({
  action,
  fields,
  label,
  pendingLabel = "Working…",
  variant = "neutral",
  confirm,
  className,
}: {
  action: VillaAction;
  fields?: Record<string, string>;
  label: string;
  pendingLabel?: string;
  variant?: keyof typeof variantClasses;
  confirm?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState<VillaActionResult | null, FormData>(
    action,
    null,
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (confirm && !window.confirm(confirm)) event.preventDefault();
  }

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      className={cn("inline-flex flex-col items-start gap-1", className)}
    >
      {Object.entries(fields ?? {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button
        type="submit"
        disabled={pending}
        className={cn(buttonBase, variantClasses[variant])}
      >
        {pending && <Loader2 aria-hidden className="size-3.5 animate-spin" />}
        {pending ? pendingLabel : label}
      </button>
      {state?.message && (
        <p
          role={state.ok ? "status" : "alert"}
          className={cn(
            "max-w-[20rem] text-xs leading-snug",
            state.ok ? "text-mangrove" : "text-coral",
          )}
        >
          {state.message}
        </p>
      )}
    </form>
  );
}
