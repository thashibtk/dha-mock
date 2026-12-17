import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { signOutAction } from "@/lib/auth-actions";
import {
  DEFAULT_PASS_PERCENT,
  EXAM_DURATION_MINUTES,
  EXAM_QUESTION_COUNT,
} from "@/lib/constants";
import type { AttemptSummary } from "@/lib/types";
import { StartExamButton } from "./StartExamButton";

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

async function DashboardContent() {
  const { supabase, profile } = await requireUser();

  const [{ data: settingsData }, { data: attemptsData }] = await Promise.all([
    supabase.from("settings").select("pass_percent").eq("id", 1).single(),
    supabase
      .from("attempts")
      .select("id, user_id, started_at, expires_at, submitted_at, score")
      .eq("user_id", profile.id)
      .order("started_at", { ascending: false }),
  ]);

  const passPercent = settingsData?.pass_percent ?? DEFAULT_PASS_PERCENT;
  let attempts = (attemptsData ?? []) as AttemptSummary[];

  // Finalize any expired open attempt using server-side get_exam check.
  const maybeOpen = attempts.find((a) => a.submitted_at === null);
  if (maybeOpen) {
    const { data: activeExam } = await supabase.rpc("get_exam", {
      p_attempt: maybeOpen.id,
    });
    if (!activeExam) {
      await supabase.rpc("submit_exam", { p_attempt: maybeOpen.id });
      const { data: refreshed } = await supabase
        .from("attempts")
        .select("id, user_id, started_at, expires_at, submitted_at, score")
        .eq("user_id", profile.id)
        .order("started_at", { ascending: false });
      attempts = (refreshed ?? []) as AttemptSummary[];
    }
  }

  const openAttempt = attempts.find((a) => a.submitted_at === null) ?? null;
  const completedAttempts = attempts.filter((a) => a.submitted_at !== null);

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <header className="bg-[#0f2c59] text-white border-b border-[#091d3d]">
        <div className="mx-auto max-w-6xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-semibold text-sm sm:text-base tracking-tight">
              LAB5601 Practice Mock Test
            </div>
            <div className="text-xs text-blue-200">
              Candidate Portal — {profile.full_name || profile.email}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {profile.role === "admin" ? (
              <Link
                href="/admin"
                className="rounded border border-blue-300/40 bg-blue-900/40 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800/60"
              >
                Admin Console
              </Link>
            ) : null}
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

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6 space-y-6">
        <section className="rounded border border-slate-300 bg-white p-5">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div className="space-y-3 max-w-3xl">
              <h1 className="text-lg font-semibold text-slate-900">
                Laboratory Technician (LAB5601) Timed Mock Exam
              </h1>
              <p className="text-sm text-slate-700">
                This simulation follows computer-based testing format. New
                attempts prioritize unseen questions and shuffle both question
                and option order.
              </p>

              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2">
                  <dt className="text-[11px] uppercase tracking-wide text-slate-500">
                    Questions
                  </dt>
                  <dd className="text-sm font-semibold text-slate-900">
                    {EXAM_QUESTION_COUNT} MCQs
                  </dd>
                </div>
                <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2">
                  <dt className="text-[11px] uppercase tracking-wide text-slate-500">
                    Duration
                  </dt>
                  <dd className="text-sm font-semibold text-slate-900">
                    {EXAM_DURATION_MINUTES} minutes
                  </dd>
                </div>
                <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2">
                  <dt className="text-[11px] uppercase tracking-wide text-slate-500">
                    Pass Mark
                  </dt>
                  <dd className="text-sm font-semibold text-slate-900">
                    {passPercent}%
                  </dd>
                </div>
                <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2">
                  <dt className="text-[11px] uppercase tracking-wide text-slate-500">
                    Negative Marking
                  </dt>
                  <dd className="text-sm font-semibold text-slate-900">None</dd>
                </div>
              </dl>

              <ul className="list-disc pl-5 text-xs text-slate-600 space-y-1">
                <li>
                  The countdown timer runs on server time and continues even if
                  you refresh or close the browser.
                </li>
                <li>
                  Answers save automatically on selection. You can mark
                  questions for review and jump between questions using the
                  navigator grid.
                </li>
                <li>
                  When the timer reaches 00:00:00, your attempt is automatically
                  submitted.
                </li>
              </ul>
            </div>

            <div className="shrink-0 rounded border border-slate-200 bg-slate-50 p-4 md:w-64">
              {openAttempt ? (
                <div className="space-y-3">
                  <div className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">
                    Exam in progress (expires{" "}
                    {formatDateTime(openAttempt.expires_at)})
                  </div>
                  <StartExamButton hasOpenAttempt={true} />
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="text-xs text-slate-600">
                    Ready to begin a new 180-minute timed attempt?
                  </div>
                  <StartExamButton hasOpenAttempt={false} />
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="rounded border border-slate-300 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Past Attempts
            </h2>
            <span className="text-xs text-slate-500">
              {completedAttempts.length} completed
            </span>
          </div>

          {completedAttempts.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-slate-500">
              No completed attempts yet. Click{" "}
              <span className="font-medium text-slate-700">Start Exam</span>{" "}
              above to begin your first mock test.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-5 py-2.5 font-semibold">Submitted</th>
                    <th className="px-5 py-2.5 font-semibold">Score</th>
                    <th className="px-5 py-2.5 font-semibold">Percentage</th>
                    <th className="px-5 py-2.5 font-semibold">Result</th>
                    <th className="px-5 py-2.5 font-semibold text-right">
                      Review
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {completedAttempts.map((attempt) => {
                    const score = attempt.score ?? 0;
                    const pct = (score / EXAM_QUESTION_COUNT) * 100;
                    const passed = pct >= passPercent;

                    return (
                      <tr key={attempt.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3 text-slate-800 whitespace-nowrap">
                          {formatDateTime(
                            attempt.submitted_at ?? attempt.started_at
                          )}
                        </td>
                        <td className="px-5 py-3 font-mono text-slate-900">
                          {score} / {EXAM_QUESTION_COUNT}
                        </td>
                        <td className="px-5 py-3 font-mono text-slate-900">
                          {pct.toFixed(1)}%
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-semibold ${
                              passed
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {passed ? "PASS" : "FAIL"}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Link
                            href={`/result/${attempt.id}`}
                            className="text-xs font-semibold text-[#0f2c59] hover:underline"
                          >
                            View Result
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-100 text-sm text-slate-600">
          Loading candidate dashboard…
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
