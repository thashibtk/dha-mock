"use client";

import { useMemo, useState } from "react";
import type { ResultReviewItem } from "@/lib/types";

type ReviewFilter = "all" | "incorrect" | "unanswered" | "correct";

const LABELS = ["A", "B", "C", "D"] as const;

export function AnswerReviewList({ items }: { items: ResultReviewItem[] }) {
  const [filter, setFilter] = useState<ReviewFilter>("all");

  const counts = useMemo(() => {
    let correct = 0;
    let incorrect = 0;
    let unanswered = 0;
    for (const item of items) {
      if (item.selected === null) unanswered++;
      else if (item.selected === item.correct) correct++;
      else incorrect++;
    }
    return { all: items.length, correct, incorrect, unanswered };
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (filter === "correct") return item.selected === item.correct;
      if (filter === "incorrect")
        return item.selected !== null && item.selected !== item.correct;
      if (filter === "unanswered") return item.selected === null;
      return true;
    });
  }, [filter, items]);

  return (
    <section className="rounded border border-slate-300 bg-white">
      <div className="border-b border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Answer Review (Original Option Order)
          </h2>
          <p className="text-xs text-slate-500">
            Showing {filtered.length} of {items.length} questions
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", `All (${counts.all})`],
              ["incorrect", `Incorrect (${counts.incorrect})`],
              ["unanswered", `Unanswered (${counts.unanswered})`],
              ["correct", `Correct (${counts.correct})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                filter === key
                  ? "border-[#0f2c59] bg-[#0f2c59] text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-slate-200">
        {filtered.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-slate-500">
            No questions match this filter.
          </div>
        ) : (
          filtered.map((item) => {
            const isCorrect = item.selected === item.correct;
            const isUnanswered = item.selected === null;

            return (
              <article key={item.position} className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-mono font-semibold text-slate-700">
                    Question {item.position}
                  </span>
                  <span
                    className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-semibold ${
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

                <p className="text-sm font-medium text-slate-900 whitespace-pre-wrap">
                  {item.stem}
                </p>

                <ul className="space-y-1.5">
                  {item.options.map((optText, idx) => {
                    const optionNum = idx + 1;
                    const isRightOption = optionNum === item.correct;
                    const isUserPick = optionNum === item.selected;

                    let rowStyle = "border-slate-200 bg-white text-slate-800";
                    if (isRightOption) {
                      rowStyle =
                        "border-emerald-400 bg-emerald-50 text-emerald-950";
                    } else if (isUserPick) {
                      rowStyle = "border-red-300 bg-red-50 text-red-950";
                    }

                    return (
                      <li
                        key={optionNum}
                        className={`rounded border px-3 py-2 text-sm flex items-start justify-between gap-3 ${rowStyle}`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="font-mono text-xs font-bold pt-0.5">
                            {LABELS[idx]}.
                          </span>
                          <span>{optText}</span>
                        </div>
                        <div className="shrink-0 flex items-center gap-1.5 text-[11px] font-semibold">
                          {isUserPick ? (
                            <span
                              className={`rounded px-1.5 py-0.5 ${
                                isRightOption
                                  ? "bg-emerald-200 text-emerald-900"
                                  : "bg-red-200 text-red-900"
                              }`}
                            >
                              Your answer
                            </span>
                          ) : null}
                          {isRightOption ? (
                            <span className="rounded bg-emerald-200 text-emerald-900 px-1.5 py-0.5">
                              Correct answer
                            </span>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {item.explanation ? (
                  <div className="rounded border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-slate-800">
                    <span className="font-semibold text-[#0f2c59]">
                      Explanation:{" "}
                    </span>
                    {item.explanation}
                  </div>
                ) : null}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
