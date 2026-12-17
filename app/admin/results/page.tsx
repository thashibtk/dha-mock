import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { EXAM_QUESTION_COUNT } from "@/lib/constants";
import { fetchFilteredAdminResults } from "@/lib/admin-results";

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

async function ResultsContent({
  searchParams,
}: {
  searchParams: Promise<{ candidate?: string; from?: string; to?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const candidate = (params.candidate ?? "").trim();
  const from = (params.from ?? "").trim();
  const to = (params.to ?? "").trim();

  const { rows, passPercent, candidates } = await fetchFilteredAdminResults({
    candidate,
    from,
    to,
  });

  const exportParams = new URLSearchParams();
  if (candidate) exportParams.set("candidate", candidate);
  if (from) exportParams.set("from", from);
  if (to) exportParams.set("to", to);
  const exportHref = `/admin/results/export${
    exportParams.toString() ? `?${exportParams.toString()}` : ""
  }`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Candidate Results
          </h1>
          <p className="text-xs text-slate-600">
            Filter attempts by candidate and date, inspect topic breakdowns, or
            export CSV (Pass threshold: {passPercent}%).
          </p>
        </div>

        <a
          href={exportHref}
          className="rounded bg-[#0f2c59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163d7a]"
        >
          Export CSV
        </a>
      </div>

      <section className="rounded border border-slate-300 bg-white p-4">
        <form
          method="GET"
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label
              htmlFor="filter-candidate"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Candidate (Name, Email, or Select)
            </label>
            <input
              id="filter-candidate"
              name="candidate"
              list="candidates-datalist"
              defaultValue={candidate}
              placeholder="All candidates"
              className="w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#0f2c59] focus:outline-none"
            />
            <datalist id="candidates-datalist">
              {candidates.map((c) => (
                <option key={c.id} value={c.email ?? c.id}>
                  {c.full_name ? `${c.full_name} (${c.email})` : c.email}
                </option>
              ))}
            </datalist>
          </div>

          <div>
            <label
              htmlFor="filter-from"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              From Date
            </label>
            <input
              id="filter-from"
              name="from"
              type="date"
              defaultValue={from}
              className="w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#0f2c59] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="filter-to"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              To Date
            </label>
            <input
              id="filter-to"
              name="to"
              type="date"
              defaultValue={to}
              className="w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#0f2c59] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="rounded bg-[#0f2c59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163d7a] cursor-pointer"
            >
              Apply Filter
            </button>
            <Link
              href="/admin/results"
              className="rounded border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Reset
            </Link>
          </div>
        </form>
      </section>

      <section className="rounded border border-slate-300 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Attempts ({rows.length})
          </h2>
        </div>

        {rows.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-slate-500">
            No exam attempts match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Candidate</th>
                  <th className="px-4 py-2.5 font-semibold">Started</th>
                  <th className="px-4 py-2.5 font-semibold">Submitted</th>
                  <th className="px-4 py-2.5 font-semibold text-right">
                    Score
                  </th>
                  <th className="px-4 py-2.5 font-semibold text-right">%</th>
                  <th className="px-4 py-2.5 font-semibold">Outcome</th>
                  <th className="px-4 py-2.5 font-semibold text-right">
                    Detail
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {r.candidate_name || r.candidate_email || r.user_id}
                      </div>
                      {r.candidate_name && r.candidate_email ? (
                        <div className="text-xs text-slate-500">
                          {r.candidate_email}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                      {formatDateTime(r.started_at)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                      {r.submitted_at ? formatDateTime(r.submitted_at) : "Open"}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-900">
                      {r.submitted_at !== null && r.score !== null
                        ? `${r.score} / ${EXAM_QUESTION_COUNT}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-900">
                      {r.percentage !== null
                        ? `${r.percentage.toFixed(1)}%`
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {r.passed === null ? (
                        <span className="inline-flex rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                          In Progress
                        </span>
                      ) : (
                        <span
                          className={`inline-flex rounded px-2 py-0.5 text-xs font-semibold ${
                            r.passed
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {r.passed ? "PASS" : "FAIL"}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/results/${r.id}`}
                        className="text-xs font-semibold text-[#0f2c59] hover:underline"
                      >
                        Inspect
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default function AdminResultsPage({
  searchParams,
}: PageProps<"/admin/results">) {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-slate-600">
          Loading results…
        </div>
      }
    >
      <ResultsContent searchParams={searchParams} />
    </Suspense>
  );
}
