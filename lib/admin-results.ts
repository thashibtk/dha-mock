import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { DEFAULT_PASS_PERCENT, EXAM_QUESTION_COUNT } from "@/lib/constants";

export interface AdminResultRow {
  id: string;
  user_id: string;
  candidate_name: string | null;
  candidate_email: string | null;
  started_at: string;
  expires_at: string;
  submitted_at: string | null;
  score: number | null;
  percentage: number | null;
  passed: boolean | null;
}

export async function fetchFilteredAdminResults({
  candidate,
  from,
  to,
}: {
  candidate?: string;
  from?: string;
  to?: string;
}) {
  const admin = createAdminClient();
  await admin.rpc("finalize_expired");

  const [{ data: settingsRow }, { data: profilesData }, { data: attemptsData }] =
    await Promise.all([
      admin.from("settings").select("pass_percent").eq("id", 1).single(),
      admin
        .from("profiles")
        .select("id, email, full_name, role")
        .order("email", { ascending: true }),
      admin
        .from("attempts")
        .select("id, user_id, started_at, expires_at, submitted_at, score")
        .order("started_at", { ascending: false }),
    ]);

  const passPercent = settingsRow?.pass_percent ?? DEFAULT_PASS_PERCENT;
  const profileMap = new Map(
    (profilesData ?? []).map((p) => [p.id, p])
  );

  const candidateFilter = (candidate ?? "").trim().toLowerCase();
  const fromMs = from ? new Date(`${from}T00:00:00.000Z`).getTime() : null;
  const toMs = to ? new Date(`${to}T23:59:59.999Z`).getTime() : null;

  const rows: AdminResultRow[] = [];

  for (const a of attemptsData ?? []) {
    const prof = profileMap.get(a.user_id);
    const name = prof?.full_name ?? null;
    const email = prof?.email ?? null;

    if (candidateFilter) {
      const matchesId = a.user_id.toLowerCase() === candidateFilter;
      const matchesEmail = (email ?? "").toLowerCase().includes(candidateFilter);
      const matchesName = (name ?? "").toLowerCase().includes(candidateFilter);
      if (!matchesId && !matchesEmail && !matchesName) {
        continue;
      }
    }

    const refDateMs = new Date(a.submitted_at ?? a.started_at).getTime();
    if (fromMs !== null && !Number.isNaN(fromMs) && refDateMs < fromMs) {
      continue;
    }
    if (toMs !== null && !Number.isNaN(toMs) && refDateMs > toMs) {
      continue;
    }

    const score = a.score;
    const pct =
      a.submitted_at !== null && score !== null
        ? (score / EXAM_QUESTION_COUNT) * 100
        : null;
    const passed = pct !== null ? pct >= passPercent : null;

    rows.push({
      id: a.id,
      user_id: a.user_id,
      candidate_name: name,
      candidate_email: email,
      started_at: a.started_at,
      expires_at: a.expires_at,
      submitted_at: a.submitted_at,
      score,
      percentage: pct,
      passed,
    });
  }

  return {
    rows,
    passPercent,
    candidates: (profilesData ?? []).filter((p) => p.role === "student"),
  };
}
