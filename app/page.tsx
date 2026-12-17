import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getOptionalSession } from "@/lib/auth";

async function RootRedirect() {
  const session = await getOptionalSession();
  if (!session) {
    redirect("/login");
  }
  if (session.profile.role === "admin") {
    redirect("/admin");
  }
  redirect("/dashboard");
  return null;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-700 text-sm">
          Loading LAB5601 Mock Test Portal…
        </div>
      }
    >
      <RootRedirect />
    </Suspense>
  );
}
