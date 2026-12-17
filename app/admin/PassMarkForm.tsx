"use client";

import { useActionState } from "react";
import { updatePassPercentAction, type ActionState } from "./actions";

const initialState: ActionState = { ok: false, message: null };

export function PassMarkForm({ currentPassPercent }: { currentPassPercent: number }) {
  const [state, formAction, isPending] = useActionState(
    updatePassPercentAction,
    initialState
  );

  return (
    <form action={formAction} className="space-y-3">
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

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label
            htmlFor="pass_percent"
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Pass Threshold (%)
          </label>
          <input
            id="pass_percent"
            name="pass_percent"
            type="number"
            min={1}
            max={100}
            defaultValue={currentPassPercent}
            required
            className="w-32 rounded border border-slate-300 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:border-[#0f2c59] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="rounded bg-[#0f2c59] px-4 py-2 text-sm font-semibold text-white hover:bg-[#163d7a] disabled:opacity-60 cursor-pointer"
        >
          {isPending ? "Saving…" : "Save Pass Mark"}
        </button>
      </div>
    </form>
  );
}
