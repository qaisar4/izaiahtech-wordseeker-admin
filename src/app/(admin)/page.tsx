"use client";

import Link from "next/link";

import { useContent } from "@/lib/content-store";
import { ACTIVITY_TYPES, activityTypeLabel } from "@/types/content";
import { LoadError, PageHeader, PrimaryLink, StatusBadge } from "@/components/ui";

export default function OverviewPage() {
  const { activities, questions, verses, prayers, facts, seasons, loaded, error } = useContent();
  const learning = activities.filter((activity) => activity.type !== "scripture_challenge");
  const challenges = activities.filter((activity) => activity.type === "scripture_challenge");
  const publishedVerses = verses.filter((verse) => verse.is_active).length;
  const publishedQuestions = questions.filter((question) => question.is_active).length;
  const recent = [...activities]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 5);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        kicker="Library"
        title="Overview"
        description="Author the daily Bible verse, prayers, Did you know? facts, Faith Seasons, the activities on Home, and the Scripture reflections."
        action={<PrimaryLink href="/bible/new">New verse</PrimaryLink>}
      />
      <LoadError message={error} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Daily verses" value={loaded ? `${publishedVerses}/${verses.length}` : "–"} hint="published / total" />
        <Stat label="Prayers" value={loaded ? prayers.length : "–"} hint="latest on Home" />
        <Stat label="Did you know?" value={loaded ? facts.length : "–"} hint="latest on Home" />
        <Stat label="Faith Seasons" value={loaded ? seasons.length : "–"} hint="one active on Home" />
        <Stat label="Activities" value={loaded ? learning.length : "–"} hint="Home and Activities" />
        <Stat label="Reflect" value={loaded ? challenges.length : "–"} hint="Reflect tab" />
        <Stat label="Questions" value={loaded ? `${publishedQuestions}/${questions.length}` : "–"} hint="published / total" />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ACTIVITY_TYPES.map((type) => {
          const count = activities.filter((activity) => activity.type === type.value).length;
          return <Stat key={type.value} label={type.label} value={loaded ? count : "–"} hint="activities" />;
        })}
      </div>

      <section className="mt-10">
        <h2 className="font-serif text-2xl text-ink">Recent activities</h2>
        {!loaded ? <p className="mt-4 text-muted">Loading library…</p> : null}
        {loaded && recent.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-line px-4 py-8 text-sm text-muted">
            No activities yet. Create the first lesson to add English and Urdu questions.
          </p>
        ) : null}
        {loaded && recent.length > 0 ? (
          <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
            {recent.map((activity) => (
              <li key={activity.id}>
                <Link
                  href={`/activities/${activity.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 hover:bg-paper"
                >
                  <span className="min-w-0 flex-1">
                    <span className="text-xs font-semibold tracking-wide text-gold uppercase">
                      {activityTypeLabel(activity.type)}
                    </span>
                    <span className="mt-1 block font-semibold text-ink">{activity.title_en}</span>
                    <span dir="rtl" lang="ur" className="mt-1 block font-urdu text-muted">
                      {activity.title_ur}
                    </span>
                  </span>
                  <StatusBadge active={activity.is_active} />
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: number | string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-white px-5 py-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 font-serif text-4xl text-ink">{value}</p>
      {hint ? <p className="mt-1 text-xs tracking-wide text-muted uppercase">{hint}</p> : null}
    </div>
  );
}
