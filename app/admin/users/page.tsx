import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/lib/types";
import { UsersManager } from "./UsersManager";

async function UsersContent() {
  const { user: currentUser } = await requireAdmin();
  const admin = createAdminClient();

  const [{ data: profiles }, { data: attempts }] = await Promise.all([
    admin
      .from("profiles")
      .select("id, email, full_name, role")
      .order("email", { ascending: true }),
    admin.from("attempts").select("user_id"),
  ]);

  const attemptCounts = new Map<string, number>();
  for (const a of attempts ?? []) {
    attemptCounts.set(a.user_id, (attemptCounts.get(a.user_id) ?? 0) + 1);
  }

  const users = ((profiles ?? []) as Profile[]).map((p) => ({
    ...p,
    attemptCount: attemptCounts.get(p.id) ?? 0,
  }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">User Management</h1>
        <p className="text-xs text-slate-600">
          Create candidate logins, reset passwords, or remove accounts.
        </p>
      </div>

      <UsersManager users={users} currentUserId={currentUser.id} />
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-slate-600">
          Loading users…
        </div>
      }
    >
      <UsersContent />
    </Suspense>
  );
}
