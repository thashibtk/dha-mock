"use client";

import type { ExamQuestion } from "@/lib/types";

interface QuestionPanelProps {
  question: ExamQuestion;
  totalQuestions: number;
  onSelectOption: (optionKey: number) => void;
}

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

export function QuestionPanel({
  question,
  totalQuestions,
  onSelectOption,
}: QuestionPanelProps) {
  return (
    <div className="rounded border border-slate-300 bg-white flex flex-col">
      <div className="border-b border-slate-200 bg-slate-50 px-4 sm:px-6 py-3 flex items-center justify-between gap-2">
        <div className="text-sm font-semibold text-slate-900">
          Question {question.position} of {totalQuestions}
        </div>
        {question.marked ? (
          <span className="inline-flex items-center rounded border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
            Marked for Review
          </span>
        ) : null}
      </div>

      <div className="p-4 sm:p-6 space-y-5">
        <p className="text-base leading-relaxed text-slate-900 whitespace-pre-wrap">
          {question.stem}
        </p>

        <fieldset className="space-y-2.5" aria-label={`Question ${question.position} options`}>
          <legend className="sr-only">Select one answer</legend>
          {question.options.map((opt, idx) => {
            const letter = OPTION_LETTERS[idx] ?? String(idx + 1);
            const isSelected = question.selected === opt.key;

            return (
              <label
                key={opt.key}
                className={`flex items-start gap-3.5 rounded border p-3.5 sm:p-4 cursor-pointer transition-colors select-none ${
                  isSelected
                    ? "border-[#0f2c59] bg-blue-50/80 ring-1 ring-[#0f2c59]"
                    : "border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name={`q-${question.position}`}
                  value={opt.key}
                  checked={isSelected}
                  onChange={() => onSelectOption(opt.key)}
                  className="mt-1 h-4 w-4 shrink-0 accent-[#0f2c59] cursor-pointer"
                />
                <span
                  className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border text-xs font-bold ${
                    isSelected
                      ? "border-[#0f2c59] bg-[#0f2c59] text-white"
                      : "border-slate-300 bg-slate-100 text-slate-700"
                  }`}
                >
                  {letter}
                </span>
                <span className="text-sm sm:text-base text-slate-900 leading-snug pt-0.5">
                  {opt.text}
                </span>
              </label>
            );
          })}
        </fieldset>
      </div>
    </div>
  );
}
