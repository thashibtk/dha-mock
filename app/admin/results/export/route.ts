import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchFilteredAdminResults } from "@/lib/admin-results";
import { toCsvCell } from "@/lib/csv";
import { EXAM_QUESTION_COUNT } from "@/lib/constants";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = request.nextUrl;
  const candidate = searchParams.get("candidate") ?? undefined;
  const from = searchParams.get("from") ?? undefined;
  const to = searchParams.get("to") ?? undefined;

  const { rows } = await fetchFilteredAdminResults({ candidate, from, to });

  const header = [
    "attempt_id",
    "candidate_name",
    "candidate_email",
    "started_at",
    "submitted_at",
    "score",
    "total",
    "percentage",
    "result",
  ];

  const lines = [
    header.join(","),
    ...rows.map((r) =>
      [
        toCsvCell(r.id),
        toCsvCell(r.candidate_name ?? ""),
        toCsvCell(r.candidate_email ?? ""),
        toCsvCell(r.started_at),
        toCsvCell(r.submitted_at ?? ""),
        toCsvCell(r.score ?? ""),
        toCsvCell(EXAM_QUESTION_COUNT),
        toCsvCell(r.percentage !== null ? r.percentage.toFixed(1) : ""),
        toCsvCell(
          r.passed === null ? "IN_PROGRESS" : r.passed ? "PASS" : "FAIL"
        ),
      ].join(",")
    ),
  ];

  return new NextResponse(lines.join("\r\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="lab5601-results.csv"',
      "Cache-Control": "no-store",
    },
  });
}
