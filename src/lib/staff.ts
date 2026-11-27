import type { SupabaseClient, User } from "@supabase/supabase-js";

export const STAFF_ROLES = [
  { value: "admin", label: "Admin" },
  { value: "editor", label: "Editor" },
] as const;

export type StaffRole = (typeof STAFF_ROLES)[number]["value"];

export function isStaffRole(value: unknown): value is StaffRole {
  return value === "admin" || value === "editor";
}

export function roleLabel(role: StaffRole) {
  return STAFF_ROLES.find((item) => item.value === role)?.label ?? role;
}

export async function resolveStaffRole(
  supabase: SupabaseClient,
  user: User | null,
): Promise<StaffRole | null> {
  if (!user) {
    return null;
  }

  const { data, error } = await supabase
    .from("admin_profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  const tableMissing =
    error?.code === "PGRST205" ||
    error?.message?.includes("admin_profiles") === true;

  if (tableMissing) {
    return isStaffRole(user.user_metadata?.role) ? user.user_metadata.role : null;
  }

  if (error || !isStaffRole(data?.role)) {
    return null;
  }

  return data.role;
}
