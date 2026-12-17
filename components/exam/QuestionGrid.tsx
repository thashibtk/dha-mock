"use client";

import type { ExamQuestion } from "@/lib/types";

interface QuestionGridProps {
  questions: ExamQuestion[];
  currentPosition: number;
  onSelectPosition: (position: number) => void;
  isDrawerOpen: boolean;
  onCloseDrawer: () => void;
}

function GridContent({
  questions,
  currentPosition,
  onSelectPosition,
}: {
  questions: ExamQuestion[];
  currentPosition: number;
  onSelectPosition: (position: number) => void;
}) {
  const answeredCount = questions.filter((q) => q.selected !== null).length;
  const markedCount = questions.filter((q) => q.marked).length;
  const unansweredCount = questions.length - answeredCount;

  return (
    <div className="flex flex-col h-full">
      <div className="border-b border-slate-200 px-3 py-2.5 bg-slate-50">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-700">
          Question Navigator
        </div>
        <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] text-slate-600">
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-xs border border-slate-300 bg-white inline-block" />
            <span>Unanswered ({unansweredCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-xs bg-[#0f2c59] inline-block" />
            <span>Answered ({answeredCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-xs bg-amber-400 border border-amber-600 inline-block" />
            <span>Marked ({markedCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-xs border-2 border-blue-600 ring-1 ring-blue-300 bg-white inline-block" />
            <span>Current</span>
          </div>
        </div>
      </div>

      <div className="p-3 overflow-y-auto flex-1">
        <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-1.5">
          {questions.map((q) => {
            const isCurrent = q.position === currentPosition;
            const isAnswered = q.selected !== null;
            const isMarked = q.marked;

            let colorClasses =
              "border-slate-300 bg-white text-slate-800 hover:bg-slate-100";
            if (isMarked && isAnswered) {
              colorClasses =
                "border-amber-600 bg-[#0f2c59] text-white ring-2 ring-amber-400";
            } else if (isMarked) {
              colorClasses =
                "border-amber-600 bg-amber-300 text-amber-950 hover:bg-amber-400";
            } else if (isAnswered) {
              colorClasses =
                "border-[#0f2c59] bg-[#0f2c59] text-white hover:bg-[#163d7a]";
            }

            return (
              <button
                key={q.position}
                type="button"
                onClick={() => onSelectPosition(q.position)}
                aria-label={`Question ${q.position}${
                  isAnswered ? ", answered" : ", unanswered"
                }${isMarked ? ", marked for review" : ""}${
                  isCurrent ? ", current" : ""
                }`}
                className={`relative h-8 rounded border text-xs font-mono font-semibold transition-colors cursor-pointer ${colorClasses} ${
                  isCurrent ? "outline-2 outline-offset-1 outline-blue-600" : ""
                }`}
              >
                {q.position}
                {isMarked ? (
                  <span
                    aria-hidden="true"
                    className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-amber-500 border border-white"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function QuestionGrid({
  questions,
  currentPosition,
  onSelectPosition,
  isDrawerOpen,
  onCloseDrawer,
}: QuestionGridProps) {
  return (
    <>
      <aside className="hidden lg:block w-72 shrink-0 rounded border border-slate-300 bg-white max-h-[calc(100vh-7rem)] sticky top-16 overflow-hidden">
        <GridContent
          questions={questions}
          currentPosition={currentPosition}
          onSelectPosition={onSelectPosition}
        />
      </aside>

      {isDrawerOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden flex justify-end bg-slate-900/50"
          role="dialog"
          aria-modal="true"
          aria-label="Question navigator"
        >
          <div className="fixed inset-0" onClick={onCloseDrawer} />
          <div className="relative z-10 w-80 max-w-[85vw] bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 bg-[#0f2c59] text-white">
              <span className="text-sm font-semibold">Questions (1–150)</span>
              <button
                type="button"
                onClick={onCloseDrawer}
                className="rounded border border-white/30 px-2.5 py-1 text-xs font-medium hover:bg-white/10 cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <GridContent
                questions={questions}
                currentPosition={currentPosition}
                onSelectPosition={(pos) => {
                  onSelectPosition(pos);
                  onCloseDrawer();
                }}
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
