import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { EXAM_TOPICS } from "@/lib/constants";
import type { QuestionRow } from "@/lib/types";
import { QuestionsManager } from "./QuestionsManager";

async function QuestionsContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; topic?: string }>;
}) {
  await requireAdmin();
  const admin = createAdminClient();
  const params = await searchParams;
  const search = (params.q ?? "").trim();
  const topicFilter = (params.topic ?? "").trim();

  let query = admin
    .from("questions")
    .select("id, topic, stem, options, correct, explanation, active")
    .order("id", { ascending: false })
    .limit(500);

  if (topicFilter) {
    query = query.eq("topic", topicFilter);
  }
  if (search) {
    query = query.or(
      `stem.ilike.%${search}%,explanation.ilike.%${search}%`
    );
  }

  const [{ data: rows }, { data: topicRows }] = await Promise.all([
    query,
    admin.from("questions").select("topic"),
  ]);

  const distinctTopics = Array.from(
    new Set([
      ...EXAM_TOPICS,
      ...((topicRows ?? []).map((r) => r.topic).filter(Boolean) as string[]),
    ])
  ).sort();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Question Bank</h1>
        <p className="text-xs text-slate-600">
          Add, edit, deactivate, or bulk-import questions via CSV. Used
          questions cannot be hard-deleted.
        </p>
      </div>

      <QuestionsManager
        questions={(rows ?? []) as QuestionRow[]}
        topics={distinctTopics}
        initialSearch={search}
        initialTopic={topicFilter}
      />
    </div>
  );
}

export default function AdminQuestionsPage({
  searchParams,
}: PageProps<"/admin/questions">) {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-slate-600">
          Loading question bank…
        </div>
      }
    >
      <QuestionsContent searchParams={searchParams} />
    </Suspense>
  );
}
