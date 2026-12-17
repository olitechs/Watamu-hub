import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";

import { LoginForm } from "@/components/admin/login-form";
import { getAdminAuthState } from "@/lib/admin/dal";
import { safeAdminNext } from "@/lib/admin/next";

// searchParams + auth cookies are read below outside <Suspense>; allow the
// blocking read so navigation stays simple (same pattern as /catch, /status).
export const instant = false;

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

type LoginSearchParams = {
  error?: string;
  next?: string;
  signedout?: string;
};

/**
 * Admin sign-in. Supabase Auth emails a free magic link; /auth/confirm
 * exchanges it for a session. Being signed in is not enough — the DAL
 * requires `profiles.role = 'admin'` before any admin screen renders.
 */
export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  const params = await searchParams;
  const state = await getAdminAuthState();
  if (state.status === "admin") redirect("/admin");

  const errorCode =
    params.error ??
    (state.status === "not-admin"
      ? "not-admin"
      : state.status === "unconfigured"
        ? "unconfigured"
        : undefined);

  const notice =
    errorCode === "unconfigured"
      ? {
          tone: "error" as const,
          text: "Admin sign-in isn't set up on this deployment yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to the environment, run the migrations, then reload.",
        }
      : errorCode === "not-admin"
        ? {
            tone: "error" as const,
            text: "That account is signed in but is not an admin. Only profiles with role = 'admin' can enter. Ask an existing admin to promote your profile.",
          }
        : errorCode === "auth"
          ? {
              tone: "error" as const,
              text: "That sign-in link is invalid or has expired. Request a new one below.",
            }
          : params.signedout === "1"
            ? { tone: "info" as const, text: "You have been signed out." }
            : null;

  const noticeClasses =
    notice?.tone === "error"
      ? "border-coral/25 bg-coral/5 text-night"
      : "border-lagoon/25 bg-lagoon/5 text-night";

  const next = safeAdminNext(params.next);

  return (
    <div className="min-h-screen bg-sand">
      <div className="bg-night pt-16">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <p className="text-xs font-semibold tracking-[0.2em] text-sun uppercase">
            Watamu Hub Admin
          </p>
          <h1 className="mt-1 font-heading text-2xl font-semibold text-white">
            Staff sign in
          </h1>
        </div>
      </div>

      <main className="mx-auto w-full max-w-md px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-night/8 bg-white p-6 shadow-[0_8px_30px_rgb(11_42_60/0.06)] sm:p-8">
          <div className="mb-5 flex items-start gap-3">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-lagoon/10 text-lagoon">
              <ShieldCheck aria-hidden className="size-5" />
            </span>
            <div>
              <h2 className="font-heading text-lg font-semibold text-night">
                Admin access
              </h2>
              <p className="mt-0.5 text-sm text-night/60">
                Enter the email attached to your admin account and we&apos;ll
                send a one-time sign-in link.
              </p>
            </div>
          </div>

          {notice && (
            <div
              role={notice.tone === "error" ? "alert" : "status"}
              className={`mb-5 rounded-xl border px-4 py-3 text-sm ${noticeClasses}`}
            >
              {notice.text}
            </div>
          )}

          <LoginForm
            next={next}
            configured={state.status !== "unconfigured"}
          />

          <p className="mt-6 border-t border-night/8 pt-4 text-center text-xs text-night/50">
            <Link
              href="/"
              className="font-semibold text-lagoon underline underline-offset-4"
            >
              ← Back to Watamu Hub
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
