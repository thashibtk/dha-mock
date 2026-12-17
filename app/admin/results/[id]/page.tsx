import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { DEFAULT_PASS_PERCENT, EXAM_QUESTION_COUNT } from "@/lib/constants";

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

const LABELS = ["A", "B", "C", "D"] as const;

interface AttemptQuestionJoined {
  position: number;
  selected: number | null;
  marked: boolean;
  questions: {
    id: number;
    topic: string;
    stem: string;
    options: [string, string, string, string];
    correct: number;
    explanation: string | null;
  } | null;
}

async function AdminResultDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const admin = createAdminClient();

  await admin.rpc("finalize_expired");

  const [{ data: attempt }, { data: settingsRow }] = await Promise.all([
    admin
      .from("attempts")
      .select("id, user_id, started_at, expires_at, submitted_at, score")
      .eq("id", id)
      .maybeSingle(),
    admin.from("settings").select("pass_percent").eq("id", 1).single(),
  ]);

  if (!attempt) {
    notFound();
  }

  const passPercent = settingsRow?.pass_percent ?? DEFAULT_PASS_PERCENT;

  const [{ data: candidate }, { data: trendAttempts }, { data: aqRows }] =
    await Promise.all([
      admin
        .from("profiles")
        .select("id, email, full_name")
        .eq("id", attempt.user_id)
        .single(),
      admin
        .from("attempts")
        .select("id, started_at, submitted_at, score")
        .eq("user_id", attempt.user_id)
        .not("submitted_at", "is", null)
        .order("submitted_at", { ascending: true }),
      admin
        .from("attempt_questions")
        .select(
          "position, selected, marked, questions ( id, topic, stem, options, correct, explanation )"
        )
        .eq("attempt_id", attempt.id)
        .order("position", { ascending: true }),
    ]);

  const items = (aqRows ?? []) as unknown as AttemptQuestionJoined[];
  const total = items.length || EXAM_QUESTION_COUNT;
  const score = attempt.score ?? 0;
  const pct = total > 0 ? (score / total) * 100 : 0;
  const passed = attempt.submitted_at !== null && pct >= passPercent;

  // Compute topic breakdown
  const topicMap = new Map<string, { total: number; correct: number }>();
  for (const row of items) {
    const q = row.questions;
    if (!q) continue;
    const cur = topicMap.get(q.topic) ?? { total: 0, correct: 0 };
    cur.total += 1;
    if (row.selected === q.correct) cur.correct += 1;
    topicMap.set(q.topic, cur);
  }
  const topics = Array.from(topicMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([topic, stats]) => ({ topic, ...stats }));

  const trend = (trendAttempts ?? []).map((t, index) => {
    const tPct = ((t.score ?? 0) / EXAM_QUESTION_COUNT) * 100;
    return {
      ...t,
      attemptNumber: index + 1,
      pct: tPct,
      passed: tPct >= passPercent,
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link
            href="/admin/results"
            className="text-xs font-medium text-[#0f2c59] hover:underline"
          >
            ← Back to Results
          </Link>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            Attempt Detail:{" "}
            {candidate?.full_name || candidate?.email || attempt.user_id}
          </h1>
          <p className="text-xs text-slate-600">
            {candidate?.email} · Started {formatDateTime(attempt.started_at)}
            {attempt.submitted_at
              ? ` · Submitted ${formatDateTime(attempt.submitted_at)}`
              : " · In Progress"}
          </p>
        </div>

        <div
          className={`rounded border px-4 py-2 text-center ${
            attempt.submitted_at === null
              ? "border-amber-300 bg-amber-50 text-amber-900"
              : passed
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          <div className="text-[11px] uppercase font-semibold opacity-80">
            {attempt.submitted_at === null
              ? "In Progress"
              : passed
                ? "PASS"
                : "FAIL"}
          </div>
          <div className="text-lg font-mono font-bold">
            {attempt.submitted_at === null
              ? "—"
              : `${score}/${total} (${pct.toFixed(1)}%)`}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded border border-slate-300 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Topic Performance
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-2 font-semibold">Topic</th>
                  <th className="px-4 py-2 font-semibold text-right">
                    Correct
                  </th>
                  <th className="px-4 py-2 font-semibold text-right">Total</th>
                  <th className="px-4 py-2 font-semibold text-right">%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {topics.map((t) => {
                  const tPct = t.total > 0 ? (t.correct / t.total) * 100 : 0;
                  return (
                    <tr key={t.topic}>
                      <td className="px-4 py-2 text-xs font-medium text-slate-900">
                        {t.topic}
                      </td>
                      <td className="px-4 py-2 text-right font-mono text-xs">
                        {t.correct}
                      </td>
                      <td className="px-4 py-2 text-right font-mono text-xs">
                        {t.total}
                      </td>
                      <td className="px-4 py-2 text-right font-mono text-xs font-semibold">
                        {tPct.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded border border-slate-300 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Candidate Score Trend ({trend.length} completed)
            </h2>
            <span className="text-xs text-slate-500">
              Pass mark: {passPercent}%
            </span>
          </div>

          {trend.length === 0 ? (
            <p className="text-xs text-slate-500">
              No completed attempts recorded for this candidate yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {trend.map((t) => (
                <div key={t.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <Link
                      href={`/admin/results/${t.id}`}
                      className={`hover:underline ${
                        t.id === attempt.id
                          ? "font-bold text-[#0f2c59]"
                          : "text-slate-700"
                      }`}
                    >
                      Attempt #{t.attemptNumber} ·{" "}
                      {formatDateTime(t.submitted_at ?? t.started_at)}
                      {t.id === attempt.id ? " (Current)" : ""}
                    </Link>
                    <span className="font-mono font-semibold text-slate-900">
                      {t.score}/{EXAM_QUESTION_COUNT} ({t.pct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded bg-slate-100 overflow-hidden relative border border-slate-200">
                    <div
                      className={`h-full ${
                        t.passed ? "bg-emerald-600" : "bg-red-500"
                      }`}
                      style={{ width: `${Math.min(100, Math.max(2, t.pct))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="rounded border border-slate-300 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-semibold text-slate-900">
            All Answers ({items.length})
          </h2>
        </div>

        <div className="divide-y divide-slate-200">
          {items.map((row) => {
            const q = row.questions;
            if (!q) return null;
            const isCorrect = row.selected === q.correct;
            const isUnanswered = row.selected === null;

            return (
              <div key={row.position} className="p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-slate-800">
                      Q{row.position}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700 font-medium">
                      {q.topic}
                    </span>
                    {row.marked ? (
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-800 font-medium">
                        Marked
                      </span>
                    ) : null}
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-semibold ${
                      isCorrect
                        ? "bg-emerald-100 text-emerald-800"
                        : isUnanswered
                          ? "bg-slate-200 text-slate-700"
                          : "bg-red-100 text-red-800"
                    }`}
                  >
                    {isCorrect
                      ? "Correct"
                      : isUnanswered
                        ? "Unanswered"
                        : "Incorrect"}
                  </span>
                </div>

                <p className="text-sm text-slate-900">{q.stem}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                  {q.options.map((optText, idx) => {
                    const num = idx + 1;
                    const isRight = num === q.correct;
                    const isPicked = num === row.selected;
                    return (
                      <div
                        key={num}
                        className={`rounded border px-2.5 py-1.5 ${
                          isRight
                            ? "border-emerald-400 bg-emerald-50 text-emerald-950 font-medium"
                            : isPicked
                              ? "border-red-300 bg-red-50 text-red-950"
                              : "border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        <span className="font-mono font-bold mr-1.5">
                          {LABELS[idx]}.
                        </span>
                        {optText}
                        {isPicked ? " [Selected]" : ""}
                        {isRight ? " [Correct]" : ""}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default function AdminResultDetailPage({
  params,
}: PageProps<"/admin/results/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-slate-600">
          Loading attempt details…
        </div>
      }
    >
      <AdminResultDetailContent params={params} />
    </Suspense>
  );
}
