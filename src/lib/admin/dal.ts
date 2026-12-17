import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { createSupabaseServerAuthClient } from "@/lib/supabase/ssr";

export interface AdminUser {
  id: string;
  email: string | null;
}

export type AdminAuthState =
  | { status: "admin"; user: AdminUser }
  | { status: "not-admin"; email: string | null }
  | { status: "anonymous" }
  | { status: "unconfigured" };

/**
 * Data Access Layer (DAL) for /admin.
 *
 * Authentication is Supabase Auth (email magic link). Authorization is a
 * secure database check: the signed-in user's `profiles.role` must be
 * `'admin'`. This is the authoritative check recommended by the Next.js
 * auth guide — the proxy only does an optimistic session check, and every
 * admin page, data loader and server action calls this module.
 *
 * Reads the role with the cookie-bound anon/authenticated client (RLS on
 * profiles lets a user read their own row). The service-role client is only
 * created after this check succeeds.
 */
export const getAdminAuthState = cache(async (): Promise<AdminAuthState> => {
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
      "[admin/dal] profile lookup failed",
      JSON.stringify({
        code: profileError.code,
        message: profileError.message,
      }),
    );
    return { status: "not-admin", email: user.email ?? null };
  }

  if (!profile || (profile as { role?: string }).role !== "admin") {
    return { status: "not-admin", email: user.email ?? null };
  }

  return { status: "admin", user: { id: user.id, email: user.email ?? null } };
});

/** Returns the signed-in admin, or null for anyone else. */
export async function getAdminUser(): Promise<AdminUser | null> {
  const state = await getAdminAuthState();
  return state.status === "admin" ? state.user : null;
}

/**
 * Page-level guard: only profiles.role = 'admin' may render admin screens.
 * Redirects anonymous visitors to the login page and non-admins to the
 * "not an admin" notice. Every admin page calls this (not just the layout).
 */
export async function requireAdminPage(): Promise<AdminUser> {
  const state = await getAdminAuthState();
  if (state.status === "admin") return state.user;
  if (state.status === "not-admin") redirect("/admin/login?error=not-admin");
  if (state.status === "unconfigured") redirect("/admin/login?error=unconfigured");
  redirect("/admin/login");
}

/**
 * Action-level guard. Returns the admin user or null; server actions return
 * an error result on null and only then proceed to create the service-role
 * client. Not wrapped in `cache` in practice for actions, so every action
 * call re-verifies against Supabase Auth + profiles.
 */
export async function requireAdminAction(): Promise<AdminUser | null> {
  return getAdminUser();
}
