import Link from "next/link";
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Shared form styling helpers for the admin edit forms (client-safe). */

export const inputBase =
  "w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-night placeholder:text-night/40 transition-colors focus:outline-none";

export function fieldClass(invalid: boolean): string {
  return cn(
    inputBase,
    invalid
      ? "border-coral focus-visible:border-coral focus-visible:ring-2 focus-visible:ring-coral/25"
      : "border-night/15 focus-visible:border-lagoon focus-visible:ring-2 focus-visible:ring-lagoon/25",
  );
}

export function AdminField({
  id,
  label,
  error,
  hint,
  required,
  className,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-semibold text-night">
        {label}
        {required && (
          <span aria-hidden className="text-coral">
            {" "}
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-coral">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-night/50">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function AdminCheckbox({
  id,
  label,
  defaultChecked,
  hint,
  error,
}: {
  id: string;
  label: string;
  defaultChecked?: boolean;
  hint?: string;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-start gap-2.5">
        <input
          id={id}
          name={id}
          type="checkbox"
          defaultChecked={defaultChecked}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className="mt-0.5 size-4 shrink-0 rounded border-night/25 accent-lagoon"
        />
        <div>
          <label htmlFor={id} className="text-sm font-semibold text-night">
            {label}
          </label>
          {hint && !error && (
            <p id={`${id}-hint`} className="text-xs text-night/50">
              {hint}
            </p>
          )}
        </div>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-coral">
          {error}
        </p>
      )}
    </div>
  );
}

export function AdminFormActions({
  pending,
  submitLabel,
  pendingLabel = "Saving…",
  cancelHref,
  cancelLabel = "Cancel",
}: {
  pending: boolean;
  submitLabel: string;
  pendingLabel?: string;
  cancelHref: string;
  cancelLabel?: string;
}) {
  return (
    <div className="flex flex-col-reverse gap-3 border-t border-night/8 pt-5 sm:flex-row sm:items-center">
      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-lagoon px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lagoon-deep disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending && <Loader2 aria-hidden className="size-4 animate-spin" />}
        {pending ? pendingLabel : submitLabel}
      </button>
      <Link
        href={cancelHref}
        className="inline-flex items-center justify-center rounded-full border border-night/15 px-5 py-2.5 text-sm font-semibold text-night transition-colors hover:bg-night/5"
      >
        {cancelLabel}
      </Link>
    </div>
  );
}
