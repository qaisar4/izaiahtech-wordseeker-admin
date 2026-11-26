"use client";

import Link from "next/link";

import { useContent } from "@/lib/content-store";
import { activityTypeLabel } from "@/types/content";
import { PageHeader, PrimaryLink, StatusBadge, StorageNote } from "@/components/ui";

export default function ActivitiesPage() {
  const { activities, questions, loaded } = useContent();
  const ordered = [...activities].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        kicker="Content"
        title="Activities"
        description="Learn, Scripture Challenge, Read & Reflect, True or False, and Who Is This?"
        action={<PrimaryLink href="/activities/new">New activity</PrimaryLink>}
      />
      <StorageNote />

      {!loaded ? <p className="text-muted">Loading activities…</p> : null}
      {loaded && ordered.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-sm text-muted">
          No activities yet.
        </p>
      ) : null}
      {loaded && ordered.length > 0 ? (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {ordered.map((activity) => {
            const count = questions.filter((question) => question.activity_id === activity.id).length;
            return (
              <li key={activity.id}>
                <Link
                  href={`/activities/${activity.id}`}
                  className="grid gap-3 px-4 py-4 hover:bg-paper sm:grid-cols-[1fr_auto] sm:items-center"
                >
                  <span>
                    <span className="text-xs font-semibold tracking-wide text-gold uppercase">
                      {activityTypeLabel(activity.type)}
                    </span>
                    <span className="mt-1 block font-semibold text-ink">{activity.title_en}</span>
                    <span dir="rtl" lang="ur" className="mt-1 block font-urdu text-muted">
                      {activity.title_ur}
                    </span>
                    <span className="mt-2 block text-xs tracking-wide text-muted uppercase">
                      {count} {count === 1 ? "question" : "questions"}
                    </span>
                  </span>
                  <StatusBadge active={activity.is_active} />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
