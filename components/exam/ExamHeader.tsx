"use client";

import { Timer } from "./Timer";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

interface ExamHeaderProps {
  candidateName: string;
  currentPosition: number;
  totalQuestions: number;
  expiresAt: string;
  serverNow: string;
  saveStatus: SaveStatus;
  failedCount: number;
  onRetrySaves: () => void;
  onTimeUp: () => void;
  onOpenGridDrawer: () => void;
}

export function ExamHeader({
  candidateName,
  currentPosition,
  totalQuestions,
  expiresAt,
  serverNow,
  saveStatus,
  failedCount,
  onRetrySaves,
  onTimeUp,
  onOpenGridDrawer,
}: ExamHeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#0f2c59] text-white border-b border-[#091d3d] shadow-sm">
      <div className="mx-auto max-w-7xl px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="font-semibold text-sm sm:text-base tracking-tight whitespace-nowrap">
            Mock Test
          </div>
          <span className="hidden sm:inline text-blue-300">|</span>
          <div className="text-xs sm:text-sm text-blue-100 truncate max-w-[180px] sm:max-w-[260px]">
            {candidateName}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="rounded bg-[#0a1f40] border border-blue-300/20 px-2.5 py-1 text-xs font-medium text-blue-100 whitespace-nowrap">
            Question <span className="font-mono font-semibold text-white">{currentPosition}</span> of{" "}
            <span className="font-mono">{totalQuestions}</span>
          </div>

          {saveStatus === "saving" ? (
            <span className="text-xs text-blue-200 whitespace-nowrap">
              Saving…
            </span>
          ) : saveStatus === "error" ? (
            <button
              type="button"
              onClick={onRetrySaves}
              className="rounded border border-red-300 bg-red-600/30 px-2 py-1 text-xs font-medium text-red-100 hover:bg-red-600/50 cursor-pointer whitespace-nowrap"
            >
              Save failed ({failedCount}) — Retry
            </button>
          ) : saveStatus === "saved" ? (
            <span className="hidden sm:inline text-xs text-emerald-200 whitespace-nowrap">
              Saved
            </span>
          ) : null}

          <Timer
            expiresAt={expiresAt}
            serverNow={serverNow}
            onTimeUp={onTimeUp}
          />

          <button
            type="button"
            onClick={onOpenGridDrawer}
            className="lg:hidden rounded border border-blue-300/40 bg-blue-900/50 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800/70 cursor-pointer"
          >
            Grid
          </button>
        </div>
      </div>
    </header>
  );
}
