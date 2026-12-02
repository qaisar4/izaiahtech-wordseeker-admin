"use client";

import Link from "next/link";

import { useContent } from "@/lib/content-store";
import { formatISODate, todayISO } from "@/lib/dates";
import { LoadError, PageHeader, PrimaryLink, StatusBadge } from "@/components/ui";

export default function BiblePage() {
  const { verses, loaded, error } = useContent();
  const today = todayISO();
  const ordered = [...verses].sort((a, b) => b.verse_date.localeCompare(a.verse_date));

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        kicker="Content"
        title="Bible"
        description="One verse and explanation each day. Published days build the list on the Bible tab."
        action={<PrimaryLink href="/bible/new">New verse</PrimaryLink>}
      />
      <LoadError message={error} />

      {!loaded ? <p className="text-muted">Loading verses…</p> : null}
      {loaded && ordered.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-sm text-muted">
          No daily verses yet.
        </p>
      ) : null}
      {loaded && ordered.length > 0 ? (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {ordered.map((verse) => {
            const when =
              verse.verse_date === today ? "Today" : verse.verse_date > today ? "Scheduled" : "Earlier";
            return (
              <li key={verse.id}>
                <Link
                  href={`/bible/${verse.id}`}
                  className="grid gap-3 px-4 py-4 hover:bg-paper sm:grid-cols-[1fr_auto] sm:items-center"
                >
                  <span>
                    <span className="text-xs font-semibold tracking-wide text-gold uppercase">
                      {formatISODate(verse.verse_date)} · {when}
                    </span>
                    <span className="mt-1 block font-semibold text-ink">{verse.reference_en}</span>
                    <span dir="rtl" lang="ur" className="mt-1 block font-urdu text-muted">
                      {verse.reference_ur}
                    </span>
                    <span className="mt-2 block text-sm text-muted">{verse.verse_en}</span>
                  </span>
                  <StatusBadge active={verse.is_active} />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
