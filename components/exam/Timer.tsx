"use client";

import { useEffect, useRef, useState } from "react";
import { WARNING_THRESHOLD_SECONDS } from "@/lib/constants";

interface TimerProps {
  expiresAt: string;
  serverNow: string;
  onTimeUp: () => void;
}

function formatDuration(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  return [hours, minutes, seconds]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}

export function Timer({ expiresAt, serverNow, onTimeUp }: TimerProps) {
  const onTimeUpRef = useRef(onTimeUp);
  useEffect(() => {
    onTimeUpRef.current = onTimeUp;
  }, [onTimeUp]);

  const firedRef = useRef(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    const serverNowMs = new Date(serverNow).getTime();
    const expiresAtMs = new Date(expiresAt).getTime();
    const clientOffsetMs = serverNowMs - Date.now();

    const updateRemaining = () => {
      const estimatedServerNow = Date.now() + clientOffsetMs;
      const remaining = Math.max(
        0,
        Math.ceil((expiresAtMs - estimatedServerNow) / 1000)
      );
      setSecondsLeft(remaining);

      if (remaining <= 0 && !firedRef.current) {
        firedRef.current = true;
        onTimeUpRef.current();
      }
    };

    updateRemaining();
    const timer = window.setInterval(updateRemaining, 500);
    return () => window.clearInterval(timer);
  }, [expiresAt, serverNow]);

  const isWarning =
    secondsLeft !== null && secondsLeft <= WARNING_THRESHOLD_SECONDS;
  const isCritical = secondsLeft !== null && secondsLeft <= 60;

  return (
    <div
      className={`flex items-center gap-2 rounded border px-3 py-1.5 font-mono text-sm font-semibold transition-colors ${
        isCritical
          ? "border-red-400 bg-red-600/30 text-red-100 animate-pulse"
          : isWarning
            ? "border-amber-400 bg-amber-500/25 text-amber-100"
            : "border-blue-300/30 bg-[#0a1f40] text-white"
      }`}
      aria-live="polite"
      aria-label="Time remaining"
    >
      <span className="text-[11px] font-sans uppercase tracking-wider opacity-80">
        {isWarning ? "Low Time" : "Time Left"}
      </span>
      <span>{secondsLeft === null ? "--:--:--" : formatDuration(secondsLeft)}</span>
    </div>
  );
}
