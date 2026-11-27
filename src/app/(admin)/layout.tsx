import type { ReactNode } from "react";

import { AdminShell } from "@/components/AdminShell";
import { resolveStaffRole } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const role = await resolveStaffRole(supabase, data.user);

  return (
    <AdminShell email={data.user?.email ?? ""} role={role}>
      {children}
    </AdminShell>
  );
}
