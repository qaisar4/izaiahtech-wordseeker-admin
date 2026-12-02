"use client";

import Link from "next/link";

import { useContent } from "@/lib/content-store";
import { formatISODate } from "@/lib/dates";
import { LoadError, PageHeader, PrimaryLink } from "@/components/ui";

export default function PrayersPage() {
  const { prayers, loaded, error } = useContent();

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        kicker="Content"
        title="Prayers"
        description="Upload a prayer whenever you want. The phone shows the latest one on Home, and the full list keeps the category beside each prayer."
        action={<PrimaryLink href="/prayers/new">New prayer</PrimaryLink>}
      />
      <LoadError message={error} />

      {!loaded ? <p className="text-muted">Loading prayers…</p> : null}
      {loaded && prayers.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-sm text-muted">
          No prayers yet.
        </p>
      ) : null}
      {loaded && prayers.length > 0 ? (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {prayers.map((prayer) => (
            <li key={prayer.id}>
              <Link href={`/prayers/${prayer.id}`} className="block px-4 py-4 hover:bg-paper">
                <span className="text-xs font-semibold tracking-wide text-gold uppercase">
                  {prayer.category_en} · {formatISODate(prayer.created_at.slice(0, 10))}
                </span>
                <span className="mt-1 block font-semibold text-ink">{prayer.prayer_en}</span>
                <span dir="rtl" lang="ur" className="mt-1 block font-urdu text-muted">
                  {prayer.prayer_ur}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
