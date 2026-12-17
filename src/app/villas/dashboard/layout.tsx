import type { ReactNode } from "react";
import Link from "next/link";
import { CalendarDays } from "lucide-react";

import { signOutOwner } from "@/app/villas/login/actions";
import { requireOwnerPage } from "@/lib/villas/dal";

// Auth cookies are read via requireOwnerPage() below.
export const instant = false;

/**
 * Villa Sync owner shell. The secure owner-role check runs here and again in
 * every page and server action; the proxy only redirected anonymous visitors
 * optimistically. The dark top band keeps the fixed white site header legible.
 */
export default async function OwnerDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const owner = await requireOwnerPage();

  return (
    <div className="min-h-screen bg-sand">
      <div className="bg-night pt-16 text-white">
        <div className="mx-auto max-w-6xl px-4 pt-6 pb-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.2em] text-sun uppercase">
                <CalendarDays aria-hidden className="size-3.5" />
                Watamu Hub Villa Sync
              </p>
              <p className="mt-0.5 text-sm text-white/75">
                {owner.email ?? "Villa owner"}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/villas"
                className="rounded-full border border-white/25 px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Villa Sync home
              </Link>
              <form action={signOutOwner}>
                <button
                  type="submit"
                  className="rounded-full border border-white/25 px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  Sign out
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>
    </div>
  );
}
