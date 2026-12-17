import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Shared presentational bits for the /admin screens (server-safe). */

export function AdminPageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-heading text-2xl font-semibold text-night sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-2xl text-sm text-night/65">{description}</p>
        )}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export type BadgeTone = "green" | "coral" | "sun" | "lagoon" | "muted";

const badgeTones: Record<BadgeTone, string> = {
  green: "border-mangrove/25 bg-mangrove/10 text-mangrove",
  coral: "border-coral/25 bg-coral/10 text-coral",
  sun: "border-sun/50 bg-sun/20 text-night",
  lagoon: "border-lagoon/25 bg-lagoon/10 text-lagoon",
  muted: "border-night/10 bg-night/5 text-night/60",
};

export function AdminBadge({
  tone = "muted",
  children,
}: {
  tone?: BadgeTone;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize",
        badgeTones[tone],
      )}
    >
      {children}
    </span>
  );
}

/** Colour an audit action badge by intent. */
export function auditTone(action: string): BadgeTone {
  if (
    action.endsWith(".approved") ||
    action.endsWith(".activated") ||
    action.endsWith(".contacted")
  ) {
    return "green";
  }
  if (
    action.endsWith(".rejected") ||
    action.endsWith(".deactivated") ||
    action.endsWith(".deleted")
  ) {
    return "coral";
  }
  if (action.endsWith(".edited")) return "lagoon";
  return "muted";
}

export function AdminTabs({
  items,
  label = "Filter",
}: {
  items: Array<{ href: string; label: string; active: boolean }>;
  label?: string;
}) {
  return (
    <nav aria-label={label} className="mb-5 flex flex-wrap gap-2">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
            item.active
              ? "border-night bg-night text-white"
              : "border-night/10 bg-white text-night/70 hover:border-night/25 hover:text-night",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function AdminNotice({
  tone = "success",
  children,
}: {
  tone?: "success" | "error" | "info";
  children: ReactNode;
}) {
  const tones = {
    success: "border-mangrove/25 bg-mangrove/8 text-night",
    error: "border-coral/25 bg-coral/5 text-night",
    info: "border-lagoon/25 bg-lagoon/5 text-night",
  } as const;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("mb-5 rounded-xl border px-4 py-3 text-sm", tones[tone])}
    >
      {children}
    </div>
  );
}

export function AdminEmpty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-night/15 bg-white/60 px-6 py-10 text-center">
      <p className="font-semibold text-night">{title}</p>
      {children && <p className="mt-1 text-sm text-night/60">{children}</p>}
    </div>
  );
}

export function AdminDataError({
  result,
}: {
  result: { reason: string; message: string };
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-coral/25 bg-coral/5 p-6 text-sm text-night"
    >
      <p className="font-semibold text-coral">Couldn&apos;t load this screen</p>
      <p className="mt-1 text-night/75">{result.message}</p>
      {result.reason === "unauthorized" && (
        <Link
          href="/admin/login"
          className="mt-3 inline-block font-semibold text-lagoon underline underline-offset-4"
        >
          Sign in again
        </Link>
      )}
    </div>
  );
}

/** Small card wrapper shared by the admin list screens. */
export function AdminCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <li
      className={cn(
        "rounded-2xl border border-night/8 bg-white p-5 shadow-[0_4px_20px_rgb(11_42_60/0.04)]",
        className,
      )}
    >
      {children}
    </li>
  );
}
