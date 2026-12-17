import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarCheck } from "lucide-react";

import { signOutOwner } from "@/app/villas/login/actions";
import { OwnerLoginForm } from "@/components/villas/owner-login-form";
import { getOwnerAuthState } from "@/lib/villas/dal";

// searchParams + auth cookies are read below outside <Suspense>.
export const instant = false;

export const metadata: Metadata = {
  title: "Villa owner sign in",
  robots: { index: false, follow: false },
};

type LoginSearchParams = {
  error?: string;
  signedout?: string;
};

/**
 * Villa owner sign-in. Supabase Auth emails a free magic link; /auth/confirm
 * exchanges it for a session and redirects to /villas/dashboard. Being signed
 * in is not enough — the owner DAL requires `profiles.role` to be 'owner'
 * (or admin).
 */
export default async function OwnerLoginPage({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  const params = await searchParams;
  const state = await getOwnerAuthState();
  if (state.status === "owner") redirect("/villas/dashboard");

  const errorCode =
    params.error ??
    (state.status === "not-owner"
      ? "not-owner"
      : state.status === "unconfigured"
        ? "unconfigured"
        : undefined);

  const notice =
    errorCode === "unconfigured"
      ? {
          tone: "error" as const,
          text: "Villa owner sign-in isn't set up on this deployment yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to the environment, run migrations 0001–0009, then reload.",
        }
      : errorCode === "not-owner"
        ? {
            tone: "error" as const,
            text:
              state.status === "not-owner" && state.email
                ? `${state.email} is signed in but isn't a villa owner yet. Ask a Watamu Hub admin to set your profile role to 'owner', then sign in again.`
                : "That account is signed in but isn't a villa owner yet. Ask a Watamu Hub admin to set your profile role to 'owner', then sign in again.",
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

  return (
    <div className="min-h-screen bg-sand">
      <div className="bg-night pt-16">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <p className="text-xs font-semibold tracking-[0.2em] text-sun uppercase">
            Watamu Hub · Villa Sync
          </p>
          <h1 className="mt-1 font-heading text-2xl font-semibold text-white">
            Villa owner sign in
          </h1>
        </div>
      </div>

      <main className="mx-auto w-full max-w-md px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-night/8 bg-white p-6 shadow-[0_8px_30px_rgb(11_42_60/0.06)] sm:p-8">
          <div className="mb-5 flex items-start gap-3">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-lagoon/10 text-lagoon">
              <CalendarCheck aria-hidden className="size-5" />
            </span>
            <div>
              <h2 className="font-heading text-lg font-semibold text-night">
                Owner access
              </h2>
              <p className="mt-0.5 text-sm text-night/70">
                Enter the email attached to your owner account and we&apos;ll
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

          <OwnerLoginForm configured={state.status !== "unconfigured"} />

          {state.status === "not-owner" && (
            <form action={signOutOwner} className="mt-4">
              <button
                type="submit"
                className="w-full rounded-full border border-night/15 px-5 py-2.5 text-sm font-semibold text-night transition-colors hover:bg-night/5"
              >
                Sign out and use another email
              </button>
            </form>
          )}

          <p className="mt-6 border-t border-night/8 pt-4 text-center text-xs text-night/70">
            Not set up yet?{" "}
            <a
              href="https://wa.me/254745043121?text=Hello%20Watamu%20Hub%20%F0%9F%91%8B%20I%27d%20like%20to%20set%20up%20Villa%20Sync%20for%20my%20villa."
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-lagoon underline underline-offset-4"
            >
              Join the waitlist
            </a>
          </p>
          <p className="mt-2 text-center text-xs text-night/70">
            <Link
              href="/villas"
              className="font-semibold text-lagoon underline underline-offset-4"
            >
              ← Back to Villa Sync
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
