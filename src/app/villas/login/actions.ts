"use server";

import { redirect } from "next/navigation";

import { checkRateLimit } from "@/lib/ratelimit";
import { RATE_LIMITS } from "@/lib/rate-limits";
import { clientIp, requestOrigin } from "@/lib/request";
import { createSupabaseServerAuthClient } from "@/lib/supabase/ssr";
import { ownerEmailSchema } from "@/lib/villas/schemas";

export interface OwnerMagicLinkResult {
  ok: boolean;
  sent?: boolean;
  message?: string;
  errors?: Record<string, string[]>;
}

/**
 * Email a Supabase Auth magic link to a villa owner. Same pattern as the
 * admin sign-in: rate-limited per hashed IP, generic response so the form
 * cannot be used to probe accounts, and the callback only allows the owner
 * dashboard as a post-login destination. Being signed in still isn't enough —
 * the DAL requires `profiles.role in ('owner','admin')`.
 */
export async function sendOwnerMagicLink(
  _prev: OwnerMagicLinkResult | null,
  formData: FormData,
): Promise<OwnerMagicLinkResult> {
  const emailRaw = formData.get("email");
  const parsed = ownerEmailSchema.safeParse({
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
    ...RATE_LIMITS.ownerMagicLink,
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
        "Villa owner sign-in isn't configured on this deployment yet. Add the Supabase environment variables and reload.",
    };
  }

  const origin = await requestOrigin();
  const emailRedirectTo = `${origin}/auth/confirm?next=${encodeURIComponent("/villas/dashboard")}`;

  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { emailRedirectTo },
  });

  if (error) {
    console.error(
      "[villas/login] magic link request failed",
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

/** Sign the owner out of Supabase Auth and return to the owner login page. */
export async function signOutOwner(): Promise<void> {
  const supabase = await createSupabaseServerAuthClient();
  if (supabase) {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error(
        "[villas/login] sign out failed",
        JSON.stringify({ code: error.code, message: error.message }),
      );
    }
  }
  redirect("/villas/login?signedout=1");
}
