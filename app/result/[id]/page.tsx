import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { signOutAction } from "@/lib/auth-actions";
import type { ResultPayload } from "@/lib/types";
import { AnswerReviewList } from "@/components/result/AnswerReviewList";

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

async function ResultContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireUser();

  const { data, error } = await supabase.rpc("get_result", { p_attempt: id });

  if (error || !data) {
    // If attempt is open for this user, send back to /exam/[id]
    const { data: openAttempt } = await supabase
      .from("attempts")
      .select("id, submitted_at")
      .eq("id", id)
      .maybeSingle();

    if (openAttempt && openAttempt.submitted_at === null) {
      redirect(`/exam/${id}`);
    }
    redirect("/dashboard");
  }

  const result = data as ResultPayload;
  const total = result.total || 150;
  const score = result.score ?? 0;
  const pct = total > 0 ? (score / total) * 100 : 0;
  const passed = pct >= result.pass_percent;
  const topics = result.topics ?? [];
  const review = result.review ?? [];

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <header className="bg-[#0f2c59] text-white border-b border-[#091d3d]">
        <div className="mx-auto max-w-6xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-semibold text-sm sm:text-base tracking-tight">
              LAB5601 Practice Mock Test — Exam Result
            </div>
            <div className="text-xs text-blue-200">
              {profile.full_name || profile.email}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="rounded border border-blue-300/40 bg-blue-900/40 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800/60"
            >
              Back to Dashboard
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

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6 space-y-6">
        <section className="rounded border border-slate-300 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-wide text-slate-500">
                Submitted {formatDateTime(result.submitted_at)}
              </div>
              <h1 className="mt-1 text-xl font-bold text-slate-900">
                Score: {score} / {total}{" "}
                <span className="font-mono text-slate-700">
                  ({pct.toFixed(1)}%)
                </span>
              </h1>
              <p className="mt-1 text-xs text-slate-600">
                Configured pass threshold: {result.pass_percent}%
              </p>
            </div>

            <div
              className={`rounded border px-4 py-2 text-center ${
                passed
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                  : "border-red-300 bg-red-50 text-red-900"
              }`}
            >
              <div className="text-[11px] uppercase tracking-wider font-semibold opacity-80">
                Outcome
              </div>
              <div className="text-lg font-bold tracking-wide">
                {passed ? "PASS" : "FAIL"}
              </div>
            </div>
          </div>
        </section>

        <section className="rounded border border-slate-300 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Performance by Topic
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-5 py-2.5 font-semibold">Topic</th>
                  <th className="px-5 py-2.5 font-semibold text-right">
                    Correct
                  </th>
                  <th className="px-5 py-2.5 font-semibold text-right">
                    Questions
                  </th>
                  <th className="px-5 py-2.5 font-semibold text-right">
                    Accuracy
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {topics.map((t) => {
                  const topicPct = t.total > 0 ? (t.correct / t.total) * 100 : 0;
                  return (
                    <tr key={t.topic}>
                      <td className="px-5 py-2.5 font-medium text-slate-900">
                        {t.topic}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-slate-800">
                        {t.correct}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-slate-800">
                        {t.total}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-slate-900">
                        {topicPct.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <AnswerReviewList items={review} />
      </main>
    </div>
  );
}

export default function ResultPage({ params }: PageProps<"/result/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-100 text-sm text-slate-600">
          Loading exam results…
        </div>
      }
    >
      <ResultContent params={params} />
    </Suspense>
  );
}
