"use server";

import { redirect } from "next/navigation";

import { safeAdminNext } from "@/lib/admin/next";
import { adminEmailSchema } from "@/lib/admin/schemas";
import { checkRateLimit } from "@/lib/ratelimit";
import { RATE_LIMITS } from "@/lib/rate-limits";
import { clientIp, requestOrigin } from "@/lib/request";
import { createSupabaseServerAuthClient } from "@/lib/supabase/ssr";

export interface MagicLinkResult {
  ok: boolean;
  sent?: boolean;
  message?: string;
  errors?: Record<string, string[]>;
}

/**
 * Email a Supabase Auth magic link to the address entered on /admin/login.
 *
 * Free (Supabase Auth built-in email), rate-limited per hashed IP, and
 * deliberately generic in its responses so the form can't be used to probe
 * which emails are admins. The link redirects to `/auth/confirm?next=/admin`.
 */
export async function sendMagicLink(
  _prev: MagicLinkResult | null,
  formData: FormData,
): Promise<MagicLinkResult> {
  const emailRaw = formData.get("email");
  const parsed = adminEmailSchema.safeParse({
    email: typeof emailRaw === "string" ? emailRaw : "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please check the highlighted fields.",
      errors: {
        email: [
          parsed.error.issues[0]?.message ?? "Enter a valid email address",
        ],
      },
    };
  }

  const ip = await clientIp();
  const { allowed } = await checkRateLimit({
    ...RATE_LIMITS.adminMagicLink,
    key: ip,
  });
  if (!allowed) {
    return {
      ok: false,
      message: "Too many sign-in attempts. Please wait a few minutes and try again.",
    };
  }

  const supabase = await createSupabaseServerAuthClient();
  if (!supabase) {
    return {
      ok: false,
      message:
        "Admin sign-in is not configured on this deployment yet. Add the Supabase environment variables and reload.",
    };
  }

  const origin = await requestOrigin();
  const nextRaw = formData.get("next");
  const next = safeAdminNext(typeof nextRaw === "string" ? nextRaw : null);
  const emailRedirectTo = `${origin}/auth/confirm?next=${encodeURIComponent(next)}`;

  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { emailRedirectTo },
  });

  if (error) {
    console.error(
      "[admin/login] magic link request failed",
      JSON.stringify({ code: error.code, message: error.message }),
    );
    return {
      ok: false,
      message:
        "We couldn't send the sign-in link just now. Please try again in a minute.",
    };
  }

  return {
    ok: true,
    sent: true,
    message:
      "If that email can sign in, a magic link is on its way. Check your inbox and spam folder.",
  };
}

/** Sign the admin out of Supabase Auth and return to the login page. */
export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerAuthClient();
  if (supabase) {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error(
        "[admin/login] sign out failed",
        JSON.stringify({ code: error.code, message: error.message }),
      );
    }
  }
  redirect("/admin/login?signedout=1");
}
