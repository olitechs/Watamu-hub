import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { createSupabaseServerAuthClient } from "@/lib/supabase/ssr";

export interface OwnerUser {
  id: string;
  email: string | null;
  role: "owner" | "admin";
}

export type OwnerAuthState =
  | { status: "owner"; user: OwnerUser }
  | { status: "not-owner"; email: string | null; role: string | null }
  | { status: "anonymous" }
  | { status: "unconfigured" };

/**
 * Data Access Layer for the Villa Sync owner dashboard.
 *
 * Authentication is Supabase Auth (email magic link). Authorization is the
 * database check `profiles.role in ('owner', 'admin')`; roles are assigned
 * only via SQL/service role, never by the user. `src/proxy.ts` only performs
 * an optimistic session redirect for `/villas/dashboard`; every owner page,
 * loader and server action calls this module, and RLS on villas / sources /
 * bookings is a second boundary that only lets owners touch their own rows.
 */
export const getOwnerAuthState = cache(async (): Promise<OwnerAuthState> => {
  const supabase = await createSupabaseServerAuthClient();
  if (!supabase) return { status: "unconfigured" };

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) return { status: "anonymous" };

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error(
      "[villas/dal] profile lookup failed",
      JSON.stringify({
        code: profileError.code,
        message: profileError.message,
      }),
    );
    return { status: "not-owner", email: user.email ?? null, role: null };
  }

  const role = (profile as { role?: string } | null)?.role ?? null;
  if (role === "owner" || role === "admin") {
    return {
      status: "owner",
      user: { id: user.id, email: user.email ?? null, role },
    };
  }

  return { status: "not-owner", email: user.email ?? null, role };
});

/** Returns the signed-in owner/admin, or null for anyone else. */
export async function getOwnerUser(): Promise<OwnerUser | null> {
  const state = await getOwnerAuthState();
  return state.status === "owner" ? state.user : null;
}

/**
 * Page-level guard for /villas/dashboard. Redirects anonymous visitors to
 * the owner login and signed-in non-owners to the "not an owner" notice.
 */
export async function requireOwnerPage(): Promise<OwnerUser> {
  const state = await getOwnerAuthState();
  if (state.status === "owner") return state.user;
  if (state.status === "not-owner") redirect("/villas/login?error=not-owner");
  if (state.status === "unconfigured") {
    redirect("/villas/login?error=unconfigured");
  }
  redirect("/villas/login");
}

/** Action-level guard. Every owner server action re-checks this first. */
export async function requireOwnerAction(): Promise<OwnerUser | null> {
  return getOwnerUser();
}
