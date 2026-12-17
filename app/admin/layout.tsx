import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { signOutAction } from "@/lib/auth-actions";

async function AdminGuard({ children }: { children: ReactNode }) {
  const { profile } = await requireAdmin();

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <header className="bg-[#0f2c59] text-white border-b border-[#091d3d]">
        <div className="mx-auto max-w-7xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <div className="font-semibold text-sm sm:text-base tracking-tight">
                LAB5601 Admin Console
              </div>
              <div className="text-xs text-blue-200">
                {profile.full_name || profile.email}
              </div>
            </div>

            <nav
              aria-label="Admin navigation"
              className="flex flex-wrap items-center gap-1 text-xs font-medium"
            >
              <Link
                href="/admin"
                className="rounded px-2.5 py-1.5 hover:bg-white/10 text-blue-100 hover:text-white"
              >
                Overview
              </Link>
              <Link
                href="/admin/users"
                className="rounded px-2.5 py-1.5 hover:bg-white/10 text-blue-100 hover:text-white"
              >
                Users
              </Link>
              <Link
                href="/admin/questions"
                className="rounded px-2.5 py-1.5 hover:bg-white/10 text-blue-100 hover:text-white"
              >
                Questions
              </Link>
              <Link
                href="/admin/results"
                className="rounded px-2.5 py-1.5 hover:bg-white/10 text-blue-100 hover:text-white"
              >
                Results
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="rounded border border-blue-300/40 bg-blue-900/40 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800/60"
            >
              Candidate View
            </Link>
            <form action={signOutAction}>
              <button
                type="submit"
                className="rounded border border-white/25 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10 cursor-pointer"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6">
        {children}
      </main>
    </div>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-100 text-sm text-slate-600">
          Verifying administrator session…
        </div>
      }
    >
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
