import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { DEFAULT_PASS_PERCENT, EXAM_QUESTION_COUNT } from "@/lib/constants";
import { PassMarkForm } from "./PassMarkForm";

async function OverviewContent() {
  await requireAdmin();
  const admin = createAdminClient();

  await admin.rpc("finalize_expired");

  const [
    { count: candidateCount },
    { count: activeQuestionCount },
    { count: totalQuestionCount },
    { data: settingsRow },
    { data: attemptsData },
  ] = await Promise.all([
    admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "student"),
    admin
      .from("questions")
      .select("id", { count: "exact", head: true })
      .eq("active", true),
    admin.from("questions").select("id", { count: "exact", head: true }),
    admin.from("settings").select("pass_percent").eq("id", 1).single(),
    admin
      .from("attempts")
      .select("id, score, submitted_at")
      .not("submitted_at", "is", null),
  ]);

  const passPercent = settingsRow?.pass_percent ?? DEFAULT_PASS_PERCENT;
  const completedAttempts = attemptsData ?? [];
  const totalAttempts = completedAttempts.length;

  let avgScorePercent = 0;
  let passRatePercent = 0;

  if (totalAttempts > 0) {
    const sumPct = completedAttempts.reduce((acc, a) => {
      const pct = ((a.score ?? 0) / EXAM_QUESTION_COUNT) * 100;
      return acc + pct;
    }, 0);
    avgScorePercent = sumPct / totalAttempts;

    const passCount = completedAttempts.filter(
      (a) => ((a.score ?? 0) / EXAM_QUESTION_COUNT) * 100 >= passPercent
    ).length;
    passRatePercent = (passCount / totalAttempts) * 100;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Admin Overview</h1>
          <p className="text-xs text-slate-600">
            Summary across candidates, question bank, and completed attempts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/users"
            className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            Manage Users
          </Link>
          <Link
            href="/admin/questions"
            className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            Question Bank
          </Link>
          <Link
            href="/admin/results"
            className="rounded bg-[#0f2c59] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#163d7a]"
          >
            View All Results
          </Link>
        </div>
      </div>

      {(activeQuestionCount ?? 0) < EXAM_QUESTION_COUNT ? (
        <div className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <strong>Question Bank Warning:</strong> Only{" "}
          <span className="font-mono font-semibold">
            {activeQuestionCount ?? 0}
          </span>{" "}
          active questions found. At least{" "}
          <span className="font-mono font-semibold">{EXAM_QUESTION_COUNT}</span>{" "}
          active questions are required before candidates can start an exam.
        </div>
      ) : null}

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded border border-slate-300 bg-white p-4">
          <div className="text-xs uppercase tracking-wide text-slate-500">
            Candidates
          </div>
          <div className="mt-1 text-2xl font-mono font-bold text-slate-900">
            {candidateCount ?? 0}
          </div>
          <div className="mt-1 text-xs text-slate-500">Student accounts</div>
        </div>

        <div className="rounded border border-slate-300 bg-white p-4">
          <div className="text-xs uppercase tracking-wide text-slate-500">
            Completed Attempts
          </div>
          <div className="mt-1 text-2xl font-mono font-bold text-slate-900">
            {totalAttempts}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Submitted or expired
          </div>
        </div>

        <div className="rounded border border-slate-300 bg-white p-4">
          <div className="text-xs uppercase tracking-wide text-slate-500">
            Average Score
          </div>
          <div className="mt-1 text-2xl font-mono font-bold text-slate-900">
            {totalAttempts > 0 ? `${avgScorePercent.toFixed(1)}%` : "—"}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Across completed attempts
          </div>
        </div>

        <div className="rounded border border-slate-300 bg-white p-4">
          <div className="text-xs uppercase tracking-wide text-slate-500">
            Pass Rate
          </div>
          <div className="mt-1 text-2xl font-mono font-bold text-slate-900">
            {totalAttempts > 0 ? `${passRatePercent.toFixed(1)}%` : "—"}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            At {passPercent}% pass threshold
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded border border-slate-300 bg-white p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Settings: Pass Mark
          </h2>
          <p className="text-xs text-slate-600">
            Configure the percentage required to pass an exam. Applies to
            dashboard summaries, result views, and pass-rate calculations.
          </p>
          <PassMarkForm currentPassPercent={passPercent} />
        </div>

        <div className="rounded border border-slate-300 bg-white p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Question Bank Status
          </h2>
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded border border-slate-200 bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">Active Questions</dt>
              <dd className="text-xl font-mono font-bold text-slate-900">
                {activeQuestionCount ?? 0}
              </dd>
            </div>
            <div className="rounded border border-slate-200 bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">Total Questions</dt>
              <dd className="text-xl font-mono font-bold text-slate-900">
                {totalQuestionCount ?? 0}
              </dd>
            </div>
          </dl>
          <p className="text-xs text-slate-600">
            150 active questions are required per attempt; 450+ active questions
            allow three attempts with zero repeats.
          </p>
        </div>
      </section>
    </div>
  );
}

export default function AdminOverviewPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-slate-600">
          Loading admin overview…
        </div>
      }
    >
      <OverviewContent />
    </Suspense>
  );
}
