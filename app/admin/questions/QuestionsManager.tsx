"use client";

import { useActionState, useState } from "react";
import { EXAM_TOPICS } from "@/lib/constants";
import type { QuestionRow } from "@/lib/types";
import {
  deleteQuestionAction,
  importQuestionsCsvAction,
  saveQuestionAction,
  toggleQuestionActiveAction,
  type ActionState,
} from "../actions";

const emptyState: ActionState = { ok: false, message: null };

function QuestionForm({
  editing,
  onDone,
}: {
  editing: QuestionRow | null;
  onDone: () => void;
}) {
  const [state, formAction, isPending] = useActionState(
    saveQuestionAction,
    emptyState
  );

  return (
    <div className="rounded border border-slate-300 bg-white p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">
          {editing ? `Edit Question #${editing.id}` : "Add New Question"}
        </h2>
        {editing ? (
          <button
            type="button"
            onClick={onDone}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Cancel Edit
          </button>
        ) : null}
      </div>

      {state.message ? (
        <div
          role="status"
          className={`rounded border px-3 py-2 text-xs ${
            state.ok
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-800"
          }`}
        >
          {state.message}
        </div>
      ) : null}

      <form
        key={editing?.id ?? "new"}
        action={formAction}
        className="space-y-3"
      >
        {editing ? (
          <input type="hidden" name="id" value={editing.id} />
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="q-topic"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Topic *
            </label>
            <input
              id="q-topic"
              name="topic"
              list="exam-topics-list"
              required
              defaultValue={editing?.topic ?? EXAM_TOPICS[0]}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0f2c59] focus:outline-none"
            />
            <datalist id="exam-topics-list">
              {EXAM_TOPICS.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </div>

          <div>
            <label
              htmlFor="q-correct"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Correct Option (1–4) *
            </label>
            <select
              id="q-correct"
              name="correct"
              defaultValue={editing?.correct ?? 1}
              className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0f2c59] focus:outline-none"
            >
              <option value={1}>Option 1</option>
              <option value={2}>Option 2</option>
              <option value={3}>Option 3</option>
              <option value={4}>Option 4</option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="q-stem"
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Question Stem *
          </label>
          <textarea
            id="q-stem"
            name="stem"
            required
            rows={3}
            defaultValue={editing?.stem ?? ""}
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0f2c59] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx}>
              <label
                htmlFor={`q-opt-${idx + 1}`}
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Option {idx + 1} *
              </label>
              <input
                id={`q-opt-${idx + 1}`}
                name={`option${idx + 1}`}
                type="text"
                required
                defaultValue={editing?.options[idx] ?? ""}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0f2c59] focus:outline-none"
              />
            </div>
          ))}
        </div>

        <div>
          <label
            htmlFor="q-explanation"
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Explanation (shown on review)
          </label>
          <textarea
            id="q-explanation"
            name="explanation"
            rows={2}
            defaultValue={editing?.explanation ?? ""}
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0f2c59] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              name="active"
              defaultChecked={editing ? editing.active : true}
              className="h-4 w-4 accent-[#0f2c59]"
            />
            Active in exam pool
          </label>

          <button
            type="submit"
            disabled={isPending}
            className="rounded bg-[#0f2c59] px-4 py-2 text-sm font-semibold text-white hover:bg-[#163d7a] disabled:opacity-60 cursor-pointer"
          >
            {isPending
              ? "Saving…"
              : editing
                ? "Update Question"
                : "Add Question"}
          </button>
        </div>
      </form>
    </div>
  );
}

function CsvImportCard() {
  const [state, formAction, isPending] = useActionState(
    importQuestionsCsvAction,
    emptyState
  );

  const sampleCsv =
    'topic,stem,option1,option2,option3,option4,correct,explanation\n' +
    '"Hematology","Example question stem?","Choice 1","Choice 2","Choice 3","Choice 4",2,"Short explanation."\n';

  return (
    <div className="rounded border border-slate-300 bg-white p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Import Questions from CSV
          </h2>
          <p className="text-xs text-slate-600">
            Required columns:{" "}
            <code className="font-mono bg-slate-100 px-1 rounded">
              topic,stem,option1,option2,option3,option4,correct,explanation
            </code>
          </p>
        </div>
        <a
          href={`data:text/csv;charset=utf-8,${encodeURIComponent(sampleCsv)}`}
          download="questions-template.csv"
          className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Download Template
        </a>
      </div>

      {state.message ? (
        <div
          role="status"
          className={`rounded border px-3 py-2 text-xs space-y-1 ${
            state.ok
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-800"
          }`}
        >
          <div className="font-semibold">{state.message}</div>
          {state.errors && state.errors.length > 0 ? (
            <ul className="list-disc pl-4 space-y-0.5 max-h-40 overflow-y-auto font-mono text-[11px]">
              {state.errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <form action={formAction} className="flex flex-wrap items-center gap-3">
        <input
          type="file"
          name="file"
          accept=".csv,text/csv"
          required
          className="text-xs text-slate-700 file:mr-3 file:rounded file:border file:border-slate-300 file:bg-slate-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-800 hover:file:bg-slate-100"
        />
        <button
          type="submit"
          disabled={isPending}
          className="rounded bg-[#0f2c59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163d7a] disabled:opacity-60 cursor-pointer"
        >
          {isPending ? "Validating & Importing…" : "Import CSV"}
        </button>
      </form>
    </div>
  );
}

function QuestionRowActions({
  q,
  onEdit,
}: {
  q: QuestionRow;
  onEdit: (q: QuestionRow) => void;
}) {
  const [toggleState, toggleAction, isToggling] = useActionState(
    toggleQuestionActiveAction,
    emptyState
  );
  const [delState, delAction, isDeleting] = useActionState(
    deleteQuestionAction,
    emptyState
  );

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={() => onEdit(q)}
          className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Edit
        </button>

        <form action={toggleAction}>
          <input type="hidden" name="id" value={q.id} />
          <input type="hidden" name="next_active" value={String(!q.active)} />
          <button
            type="submit"
            disabled={isToggling}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {q.active ? "Deactivate" : "Activate"}
          </button>
        </form>

        <form
          action={delAction}
          onSubmit={(e) => {
            if (
              !window.confirm(
                `Hard-delete question #${q.id}? (Blocked automatically if already used in an attempt.)`
              )
            ) {
              e.preventDefault();
            }
          }}
        >
          <input type="hidden" name="id" value={q.id} />
          <button
            type="submit"
            disabled={isDeleting}
            className="rounded border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 cursor-pointer"
          >
            Delete
          </button>
        </form>
      </div>

      {toggleState.message && !toggleState.ok ? (
        <div className="text-[11px] text-red-700 text-right">
          {toggleState.message}
        </div>
      ) : null}
      {delState.message && !delState.ok ? (
        <div className="text-[11px] text-red-700 text-right">
          {delState.message}
        </div>
      ) : null}
    </div>
  );
}

export function QuestionsManager({
  questions,
  topics,
  initialSearch,
  initialTopic,
}: {
  questions: QuestionRow[];
  topics: string[];
  initialSearch: string;
  initialTopic: string;
}) {
  const [editing, setEditing] = useState<QuestionRow | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setShowAddForm((v) => !v);
          }}
          className="rounded bg-[#0f2c59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163d7a] cursor-pointer"
        >
          {showAddForm && !editing ? "Hide Question Form" : "+ Add Question"}
        </button>
      </div>

      {showAddForm || editing ? (
        <QuestionForm
          editing={editing}
          onDone={() => {
            setEditing(null);
            setShowAddForm(false);
          }}
        />
      ) : null}

      <CsvImportCard />

      <section className="rounded border border-slate-300 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Questions ({questions.length} matching)
          </h2>

          <form
            method="GET"
            className="flex flex-wrap items-center gap-2"
          >
            <input
              type="search"
              name="q"
              defaultValue={initialSearch}
              placeholder="Search stem or explanation…"
              className="w-56 rounded border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#0f2c59] focus:outline-none"
            />
            <select
              name="topic"
              defaultValue={initialTopic}
              className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#0f2c59] focus:outline-none"
            >
              <option value="">All Topics</option>
              {topics.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="rounded border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
            >
              Filter
            </button>
          </form>
        </div>

        {questions.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-slate-500">
            No questions match the current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">ID</th>
                  <th className="px-4 py-2.5 font-semibold">Topic</th>
                  <th className="px-4 py-2.5 font-semibold">Question Stem</th>
                  <th className="px-4 py-2.5 font-semibold">Correct</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 font-semibold text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {questions.map((q) => (
                  <tr key={q.id} className="align-top hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      #{q.id}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-800 whitespace-nowrap">
                      {q.topic}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-800 max-w-md">
                      <div className="line-clamp-2 font-medium">{q.stem}</div>
                      <div className="mt-1 text-[11px] text-slate-500">
                        Correct: {q.options[q.correct - 1]}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      Opt {q.correct}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-xs font-semibold ${
                          q.active
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {q.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <QuestionRowActions
                        q={q}
                        onEdit={(item) => {
                          setEditing(item);
                          setShowAddForm(true);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
