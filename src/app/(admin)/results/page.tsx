"use client";

import Link from "next/link";

import { useContent } from "@/lib/content-store";
import { activityTypeLabel } from "@/types/content";
import { LoadError, PageHeader, StatusBadge } from "@/components/ui";

export default function ResultsPage() {
  const { activities, questions, loaded, error } = useContent();
  const rows = [...activities]
    .sort((a, b) => a.title_en.localeCompare(b.title_en))
    .map((activity) => {
      const published = questions.filter(
        (question) => question.activity_id === activity.id && question.is_active,
      );
      return {
        activity,
        total: published.length,
        xp: published.reduce((sum, question) => sum + question.xp_value, 0),
      };
    });

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        kicker="After an activity"
        title="Results"
        description="When a learner finishes, the app shows the score, correct answers, total questions, and badges earned. Score is the percent correct. Badges are the sum of each correct question."
      />
      <LoadError message={error} />

      {!loaded ? <p className="text-muted">Loading results preview…</p> : null}
      {loaded && rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-sm text-muted">
          No activities yet.
        </p>
      ) : null}
      {loaded && rows.length > 0 ? (
        <>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white md:hidden">
            {rows.map((row) => (
              <li key={row.activity.id} className="px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/activities/${row.activity.id}`}
                      className="font-semibold break-words text-ink hover:underline"
                    >
                      {row.activity.title_en}
                    </Link>
                    <span className="mt-1 block text-xs font-semibold tracking-wide text-gold uppercase">
                      {activityTypeLabel(row.activity.type)}
                    </span>
                  </div>
                  <StatusBadge active={row.activity.is_active} />
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs font-semibold tracking-wide text-muted uppercase">Questions</dt>
                    <dd className="mt-1 font-semibold text-ink">{row.total}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold tracking-wide text-muted uppercase">Perfect badges</dt>
                    <dd className="mt-1 font-semibold text-ink">{row.xp}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto rounded-2xl border border-line bg-white md:block">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-line bg-paper text-xs tracking-wide text-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Activity</th>
                  <th className="px-4 py-3 font-semibold">Questions</th>
                  <th className="px-4 py-3 font-semibold">Perfect badges</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((row) => (
                  <tr key={row.activity.id}>
                    <td className="px-4 py-4">
                      <Link href={`/activities/${row.activity.id}`} className="font-semibold text-ink hover:underline">
                        {row.activity.title_en}
                      </Link>
                      <span className="mt-1 block text-xs font-semibold tracking-wide text-gold uppercase">
                        {activityTypeLabel(row.activity.type)}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-ink">{row.total}</td>
                    <td className="px-4 py-4 text-ink">{row.xp}</td>
                    <td className="px-4 py-4">
                      <StatusBadge active={row.activity.is_active} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  );
}
