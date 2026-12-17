"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { ExamPayload, ExamQuestion } from "@/lib/types";
import { ExamHeader, type SaveStatus } from "./ExamHeader";
import { QuestionPanel } from "./QuestionPanel";
import { QuestionGrid } from "./QuestionGrid";
import { SubmitDialog } from "./SubmitDialog";

interface ExamShellProps {
  attemptId: string;
  candidateName: string;
  initialExam: ExamPayload;
}

interface PendingState {
  selected: number | null;
  marked: boolean;
}

export function ExamShell({
  attemptId,
  candidateName,
  initialExam,
}: ExamShellProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [questions, setQuestions] = useState<ExamQuestion[]>(() =>
    [...initialExam.questions].sort((a, b) => a.position - b.position)
  );
  const [currentPosition, setCurrentPosition] = useState<number>(
    initialExam.questions[0]?.position ?? 1
  );
  const [isGridDrawerOpen, setIsGridDrawerOpen] = useState(false);
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [failedCount, setFailedCount] = useState(0);

  const latestDesiredRef = useRef<Map<number, PendingState>>(new Map());
  const inFlightPromisesRef = useRef<Map<number, Promise<void>>>(new Map());
  const failedMapRef = useRef<Map<number, PendingState>>(new Map());
  const allowLeaveRef = useRef(false);

  const currentQuestion = useMemo(
    () =>
      questions.find((q) => q.position === currentPosition) ?? questions[0],
    [questions, currentPosition]
  );

  const answeredCount = useMemo(
    () => questions.filter((q) => q.selected !== null).length,
    [questions]
  );
  const markedCount = useMemo(
    () => questions.filter((q) => q.marked).length,
    [questions]
  );
  const unansweredCount = questions.length - answeredCount;

  const refreshSaveIndicators = useCallback(() => {
    const failed = failedMapRef.current.size;
    const inFlight = inFlightPromisesRef.current.size;
    setFailedCount(failed);
    if (failed > 0) {
      setSaveStatus("error");
    } else if (inFlight > 0) {
      setSaveStatus("saving");
    } else {
      setSaveStatus("saved");
    }
  }, []);

  const finalizeAndRedirect = useCallback(async () => {
    allowLeaveRef.current = true;
    await supabase.rpc("submit_exam", { p_attempt: attemptId });
    router.replace(`/result/${attemptId}`);
  }, [attemptId, router, supabase]);

  const flushPosition = useCallback(
    (position: number): Promise<void> => {
      const existing = inFlightPromisesRef.current.get(position);
      if (existing) {
        return existing;
      }

      const promise = (async () => {
        try {
          while (latestDesiredRef.current.has(position)) {
            const payload = latestDesiredRef.current.get(position)!;
            latestDesiredRef.current.delete(position);
            refreshSaveIndicators();

            const { error } = await supabase.rpc("save_answer", {
              p_attempt: attemptId,
              p_position: position,
              p_selected: payload.selected,
              p_marked: payload.marked,
            });

            if (error) {
              if (error.message.toLowerCase().includes("exam closed")) {
                await finalizeAndRedirect();
                return;
              }
              if (!latestDesiredRef.current.has(position)) {
                failedMapRef.current.set(position, payload);
              }
              break;
            } else {
              failedMapRef.current.delete(position);
            }
          }
        } finally {
          inFlightPromisesRef.current.delete(position);
          refreshSaveIndicators();
        }
      })();

      inFlightPromisesRef.current.set(position, promise);
      refreshSaveIndicators();
      return promise;
    },
    [attemptId, finalizeAndRedirect, refreshSaveIndicators, supabase]
  );

  const scheduleSave = useCallback(
    (position: number, selected: number | null, marked: boolean) => {
      failedMapRef.current.delete(position);
      latestDesiredRef.current.set(position, { selected, marked });
      void flushPosition(position);
    },
    [flushPosition]
  );

  const retryFailedSaves = useCallback(async (): Promise<boolean> => {
    // Wait for any in-flight saves first.
    if (inFlightPromisesRef.current.size > 0) {
      await Promise.all(Array.from(inFlightPromisesRef.current.values()));
    }

    const failedEntries = Array.from(failedMapRef.current.entries());
    for (const [pos, state] of failedEntries) {
      if (!latestDesiredRef.current.has(pos)) {
        latestDesiredRef.current.set(pos, state);
      }
      failedMapRef.current.delete(pos);
    }

    if (latestDesiredRef.current.size > 0) {
      await Promise.all(
        Array.from(latestDesiredRef.current.keys()).map((pos) =>
          flushPosition(pos)
        )
      );
    }

    return failedMapRef.current.size === 0;
  }, [flushPosition]);

  const handleSelectOption = useCallback(
    (optionKey: number) => {
      if (!currentQuestion) return;
      const pos = currentQuestion.position;
      const nextMarked = currentQuestion.marked;
      setQuestions((prev) =>
        prev.map((q) =>
          q.position === pos ? { ...q, selected: optionKey } : q
        )
      );
      scheduleSave(pos, optionKey, nextMarked);
    },
    [currentQuestion, scheduleSave]
  );

  const handleClearAnswer = useCallback(() => {
    if (!currentQuestion || currentQuestion.selected === null) return;
    const pos = currentQuestion.position;
    const nextMarked = currentQuestion.marked;
    setQuestions((prev) =>
      prev.map((q) => (q.position === pos ? { ...q, selected: null } : q))
    );
    scheduleSave(pos, null, nextMarked);
  }, [currentQuestion, scheduleSave]);

  const handleToggleMark = useCallback(() => {
    if (!currentQuestion) return;
    const pos = currentQuestion.position;
    const nextMarked = !currentQuestion.marked;
    const currentSelected = currentQuestion.selected;
    setQuestions((prev) =>
      prev.map((q) => (q.position === pos ? { ...q, marked: nextMarked } : q))
    );
    scheduleSave(pos, currentSelected, nextMarked);
  }, [currentQuestion, scheduleSave]);

  const handleSubmitExam = useCallback(
    async (isAutoSubmit = false) => {
      if (isSubmitting) return;
      setIsSubmitting(true);
      setSubmitError(null);

      try {
        const allSaved = await retryFailedSaves();
        if (!allSaved && !isAutoSubmit) {
          setSubmitError(
            "Some answers failed to save due to a connection issue. Please check your connection and try again."
          );
          setIsSubmitting(false);
          return;
        }

        allowLeaveRef.current = true;
        const { error } = await supabase.rpc("submit_exam", {
          p_attempt: attemptId,
        });

        if (error) {
          allowLeaveRef.current = false;
          setSubmitError(error.message);
          setIsSubmitting(false);
          return;
        }

        router.replace(`/result/${attemptId}`);
      } catch (err) {
        allowLeaveRef.current = false;
        setSubmitError(
          err instanceof Error ? err.message : "Failed to submit exam."
        );
        setIsSubmitting(false);
      }
    },
    [attemptId, isSubmitting, retryFailedSaves, router, supabase]
  );

  // Warn before closing or refreshing while exam is active.
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (allowLeaveRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  // Keyboard shortcuts for dense CBT navigation.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (isSubmitOpen) {
        if (e.key === "Escape" && !isSubmitting) {
          setIsSubmitOpen(false);
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "TEXTAREA" ||
          (target.tagName === "INPUT" &&
            (target as HTMLInputElement).type !== "radio"))
      ) {
        return;
      }

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setCurrentPosition((p) => Math.max(1, p - 1));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setCurrentPosition((p) => Math.min(questions.length, p + 1));
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        handleToggleMark();
      } else if (e.key === "c" || e.key === "C") {
        e.preventDefault();
        handleClearAnswer();
      } else if (["1", "2", "3", "4"].includes(e.key) && currentQuestion) {
        e.preventDefault();
        const opt = currentQuestion.options[Number(e.key) - 1];
        if (opt) handleSelectOption(opt.key);
      } else if (
        ["a", "b", "c", "d", "A", "B", "D"].includes(e.key) &&
        currentQuestion
      ) {
        // Note: lowercase 'c' is Clear Answer above; uppercase 'A','B','D' or 1-4 selects options.
        const idxMap: Record<string, number> = {
          a: 0,
          A: 0,
          b: 1,
          B: 1,
          D: 3,
        };
        const idx = idxMap[e.key];
        if (idx !== undefined && currentQuestion.options[idx]) {
          e.preventDefault();
          handleSelectOption(currentQuestion.options[idx].key);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    currentQuestion,
    handleClearAnswer,
    handleSelectOption,
    handleToggleMark,
    isSubmitOpen,
    isSubmitting,
    questions.length,
  ]);

  if (!currentQuestion) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <ExamHeader
        candidateName={candidateName}
        currentPosition={currentQuestion.position}
        totalQuestions={questions.length}
        expiresAt={initialExam.expires_at}
        serverNow={initialExam.server_now}
        saveStatus={saveStatus}
        failedCount={failedCount}
        onRetrySaves={() => void retryFailedSaves()}
        onTimeUp={() => void handleSubmitExam(true)}
        onOpenGridDrawer={() => setIsGridDrawerOpen(true)}
      />

      <main className="flex-1 mx-auto w-full max-w-7xl px-3 sm:px-4 py-4 flex items-start gap-4">
        <div className="flex-1 min-w-0 flex flex-col gap-3">
          <QuestionPanel
            question={currentQuestion}
            totalQuestions={questions.length}
            onSelectOption={handleSelectOption}
          />

          <div className="rounded border border-slate-300 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={currentQuestion.position <= 1}
                onClick={() =>
                  setCurrentPosition((p) => Math.max(1, p - 1))
                }
                className="rounded border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={currentQuestion.position >= questions.length}
                onClick={() =>
                  setCurrentPosition((p) => Math.min(questions.length, p + 1))
                }
                className="rounded border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Next
              </button>
              <button
                type="button"
                onClick={handleToggleMark}
                className={`rounded border px-3.5 py-2 text-sm font-medium cursor-pointer transition-colors ${
                  currentQuestion.marked
                    ? "border-amber-500 bg-amber-100 text-amber-950 hover:bg-amber-200"
                    : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                }`}
              >
                {currentQuestion.marked ? "Unmark Review" : "Mark for Review"}
              </button>
              <button
                type="button"
                disabled={currentQuestion.selected === null}
                onClick={handleClearAnswer}
                className="rounded border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Clear Answer
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setSubmitError(null);
                setIsSubmitOpen(true);
              }}
              className="rounded bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 cursor-pointer"
            >
              End Exam
            </button>
          </div>

          <p className="text-[11px] text-slate-500 px-1">
            Shortcuts: <kbd className="font-mono">←</kbd>/<kbd className="font-mono">→</kbd> Previous/Next ·{" "}
            <kbd className="font-mono">1</kbd>–<kbd className="font-mono">4</kbd> Select option ·{" "}
            <kbd className="font-mono">M</kbd> Mark · <kbd className="font-mono">C</kbd> Clear
          </p>
        </div>

        <QuestionGrid
          questions={questions}
          currentPosition={currentQuestion.position}
          onSelectPosition={setCurrentPosition}
          isDrawerOpen={isGridDrawerOpen}
          onCloseDrawer={() => setIsGridDrawerOpen(false)}
        />
      </main>

      <SubmitDialog
        isOpen={isSubmitOpen}
        answeredCount={answeredCount}
        unansweredCount={unansweredCount}
        markedCount={markedCount}
        failedCount={failedCount}
        isSubmitting={isSubmitting}
        submitError={submitError}
        onCancel={() => setIsSubmitOpen(false)}
        onConfirm={() => void handleSubmitExam(false)}
      />
    </div>
  );
}
