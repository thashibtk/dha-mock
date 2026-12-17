import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getOptionalSession } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

async function RedirectIfAuthenticated() {
  const session = await getOptionalSession();
  if (session) {
    redirect(session.profile.role === "admin" ? "/admin" : "/dashboard");
  }
  return null;
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <Suspense fallback={null}>
        <RedirectIfAuthenticated />
      </Suspense>

      <header className="bg-[#0f2c59] text-white border-b border-[#091d3d]">
        <div className="mx-auto max-w-5xl px-4 py-3 flex items-center justify-between">
          <div className="font-semibold tracking-tight text-sm sm:text-base">
            LAB5601 Practice Mock Test
          </div>
          <span className="text-xs text-blue-200">
            Independent CBT Simulation
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded border border-slate-300 bg-white p-6 shadow-sm">
          <h1 className="text-lg font-semibold text-slate-900">Sign in</h1>
          <p className="mt-1 text-xs text-slate-600">
            Use the candidate or administrator credentials issued by your test
            coordinator. Public registration is disabled.
          </p>

          <div className="mt-5">
            <LoginForm />
          </div>

          <p className="mt-5 border-t border-slate-200 pt-3 text-[11px] text-slate-500">
            Unofficial practice environment for Laboratory Technician (LAB5601)
            exam preparation.
          </p>
        </div>
      </main>
    </div>
  );
}
