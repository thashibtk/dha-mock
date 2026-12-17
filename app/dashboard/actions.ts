"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";

export interface StartExamState {
  error: string | null;
}

export async function startExamAction(
  _prevState: StartExamState
): Promise<StartExamState> {
  void _prevState;
  const { supabase } = await requireUser();

  const { data, error } = await supabase.rpc("start_exam");

  if (error || !data) {
    return {
      error:
        error?.message ??
        "Unable to start exam. Ensure at least 150 active questions exist.",
    };
  }

  redirect(`/exam/${data}`);
}
