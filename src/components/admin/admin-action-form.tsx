"use client";

import { useActionState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";

import type { AdminActionResult } from "@/app/admin/actions";
import { cn } from "@/lib/utils";

type AdminAction = (
  prev: AdminActionResult | null,
  formData: FormData,
) => Promise<AdminActionResult>;

const variantClasses = {
  approve:
    "bg-mangrove text-white hover:bg-mangrove/90 disabled:bg-mangrove/60",
  danger:
    "border border-coral/30 bg-coral/5 text-coral hover:bg-coral/10 disabled:opacity-60",
  neutral:
    "border border-night/15 bg-white text-night hover:bg-night/5 disabled:opacity-60",
} as const;

const buttonBase =
  "inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed";

/**
 * Compact action button (approve / reject / delete / mark contacted) backed by
 * a server action. The server re-verifies the admin role on every call.
 */
export function AdminActionForm({
  action,
  fields,
  label,
  pendingLabel = "Working…",
  variant = "neutral",
  confirm,
  className,
}: {
  action: AdminAction;
  fields?: Record<string, string>;
  label: string;
  pendingLabel?: string;
  variant?: keyof typeof variantClasses;
  confirm?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);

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
            "max-w-[14rem] text-xs leading-snug",
            state.ok ? "text-mangrove" : "text-coral",
          )}
        >
          {state.message}
        </p>
      )}
    </form>
  );
}
