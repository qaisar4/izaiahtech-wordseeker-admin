"use client";

import Link from "next/link";

import { useContent } from "@/lib/content-store";
import { activityTypeLabel, type ContentSection } from "@/types/content";
import { LoadError, PageHeader, PrimaryLink, StatusBadge } from "@/components/ui";

export function ActivityIndex({ section }: { section: ContentSection }) {
  const challenge = section === "challenges";
  const { activities, questions, loaded, error } = useContent();
  const ordered = activities
    .filter((activity) => (activity.type === "scripture_challenge") === challenge)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        kicker="Content"
        title={challenge ? "Challenges" : "Activities"}
        description={
          challenge
            ? "Scripture challenges for the Challenges tab. Each one is a set of questions with badges."
            : "Learn, Read & Reflect, True or False, and Who Is This? These appear on Home and the Activities tab."
        }
        action={
          <PrimaryLink href={challenge ? "/challenges/new" : "/activities/new"}>
            {challenge ? "New challenge" : "New activity"}
          </PrimaryLink>
        }
      />
      <LoadError message={error} />

      {!loaded ? <p className="text-muted">Loading {challenge ? "challenges" : "activities"}…</p> : null}
      {loaded && ordered.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-sm text-muted">
          No {challenge ? "challenges" : "activities"} yet.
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
