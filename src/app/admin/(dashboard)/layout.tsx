import type { ReactNode } from "react";

import { AdminNav } from "@/components/admin/admin-nav";
import { signOut } from "@/app/admin/login/actions";
import { requireAdminPage } from "@/lib/admin/dal";

// Auth cookies are read via requireAdminPage() below.
export const instant = false;

/**
 * Admin dashboard shell. The secure admin-role check runs here and again in
 * every page and server action; the proxy only redirected anonymous visitors
 * optimistically. The dark night band keeps the fixed white site header
 * legible over admin pages.
 */
export default async function AdminDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const admin = await requireAdminPage();

  return (
    <div className="min-h-screen bg-sand">
      <div className="bg-night pt-16 text-white">
        <div className="mx-auto max-w-6xl px-4 pt-6 pb-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-[0.2em] text-sun uppercase">
                Watamu Hub Admin
              </p>
              <p className="mt-0.5 text-sm text-white/75">
                {admin.email ?? "Signed in"}
              </p>
            </div>
            <form action={signOut}>
              <button
                type="submit"
                className="rounded-full border border-white/25 px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Sign out
              </button>
            </form>
          </div>
          <div className="mt-4">
            <AdminNav />
          </div>
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>
    </div>
  );
}
