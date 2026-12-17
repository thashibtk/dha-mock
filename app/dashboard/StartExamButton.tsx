"use client";

import { useActionState } from "react";
import { startExamAction, type StartExamState } from "./actions";

const initialState: StartExamState = { error: null };

export function StartExamButton({ hasOpenAttempt }: { hasOpenAttempt: boolean }) {
  const [state, formAction, isPending] = useActionState(
    startExamAction,
    initialState
  );

  return (
    <form action={formAction} className="space-y-3">
      {state.error ? (
        <div
          role="alert"
          className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {state.error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex items-center justify-center rounded bg-[#0f2c59] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#163d7a] disabled:opacity-60 transition-colors cursor-pointer"
      >
        {isPending
          ? hasOpenAttempt
            ? "Opening Exam…"
            : "Preparing 150 Questions…"
          : hasOpenAttempt
            ? "Resume Exam"
            : "Start Exam"}
      </button>
    </form>
  );
}
