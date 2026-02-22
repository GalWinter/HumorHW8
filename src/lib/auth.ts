import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Verifies the current user is authenticated and has admin privileges.
 * Checks for is_superadmin == true OR is_matrix_admin == true.
 * Redirects to login if either check fails.
 */
export async function requireAdmin() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (
    !profile ||
    (profile.is_superadmin !== true && profile.is_matrix_admin !== true)
  ) {
    redirect("/auth/login?error=unauthorized");
  }

  return profile;
}
