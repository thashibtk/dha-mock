import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import type { ExamPayload } from "@/lib/types";
import { ExamShell } from "@/components/exam/ExamShell";

async function ExamLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireUser();

  // Verify attempt belongs to current user before acting on null get_exam.
  const { data: ownAttempt } = await supabase
    .from("attempts")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (!ownAttempt) {
    redirect("/dashboard");
  }

  const { data: examData, error } = await supabase.rpc("get_exam", {
    p_attempt: id,
  });

  if (error || !examData) {
    await supabase.rpc("submit_exam", { p_attempt: id });
    redirect(`/result/${id}`);
  }

  const exam = examData as ExamPayload;

  return (
    <ExamShell
      attemptId={id}
      candidateName={profile.full_name || profile.email || "Candidate"}
      initialExam={exam}
    />
  );
}

export default function ExamPage({ params }: PageProps<"/exam/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-100 text-sm text-slate-700">
          Loading exam session…
        </div>
      }
    >
      <ExamLoader params={params} />
    </Suspense>
  );
}
