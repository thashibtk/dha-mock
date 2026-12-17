"use client";

interface SubmitDialogProps {
  isOpen: boolean;
  answeredCount: number;
  unansweredCount: number;
  markedCount: number;
  failedCount: number;
  isSubmitting: boolean;
  submitError: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function SubmitDialog({
  isOpen,
  answeredCount,
  unansweredCount,
  markedCount,
  failedCount,
  isSubmitting,
  submitError,
  onCancel,
  onConfirm,
}: SubmitDialogProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-dialog-title"
    >
      <div className="w-full max-w-md rounded border border-slate-300 bg-white shadow-xl">
        <div className="border-b border-slate-200 bg-[#0f2c59] px-5 py-3 text-white rounded-t">
          <h2 id="submit-dialog-title" className="text-base font-semibold">
            End Exam and Submit?
          </h2>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-slate-700">
            Once submitted, you cannot change your answers. Review your summary
            below before confirming.
          </p>

          <dl className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded border border-slate-200 bg-slate-50 p-2.5">
              <dt className="text-[11px] uppercase text-slate-500">Answered</dt>
              <dd className="text-lg font-mono font-bold text-[#0f2c59]">
                {answeredCount}
              </dd>
            </div>
            <div className="rounded border border-slate-200 bg-slate-50 p-2.5">
              <dt className="text-[11px] uppercase text-slate-500">
                Unanswered
              </dt>
              <dd className="text-lg font-mono font-bold text-slate-700">
                {unansweredCount}
              </dd>
            </div>
            <div className="rounded border border-slate-200 bg-slate-50 p-2.5">
              <dt className="text-[11px] uppercase text-slate-500">Marked</dt>
              <dd className="text-lg font-mono font-bold text-amber-700">
                {markedCount}
              </dd>
            </div>
          </dl>

          {unansweredCount > 0 ? (
            <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              You still have {unansweredCount} unanswered question
              {unansweredCount === 1 ? "" : "s"}. There is no negative marking.
            </div>
          ) : null}

          {failedCount > 0 ? (
            <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              {failedCount} answer change{failedCount === 1 ? "" : "s"} failed
              to sync. Submitting will retry saving them first.
            </div>
          ) : null}

          {submitError ? (
            <div
              role="alert"
              className="rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800"
            >
              {submitError}
            </div>
          ) : null}
        </div>

        <div className="border-t border-slate-200 px-5 py-3 flex items-center justify-end gap-2 bg-slate-50 rounded-b">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
          >
            Return to Exam
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirm}
            className="rounded bg-[#0f2c59] px-4 py-2 text-sm font-semibold text-white hover:bg-[#163d7a] disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? "Submitting…" : "Confirm Submit"}
          </button>
        </div>
      </div>
    </div>
  );
}
