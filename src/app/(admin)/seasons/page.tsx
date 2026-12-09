"use client";

import Link from "next/link";

import { useContent } from "@/lib/content-store";
import { formatISODate, todayISO } from "@/lib/dates";
import { pickActiveSeason } from "@/lib/faith-seasons";
import { LoadError, PageHeader, PrimaryLink } from "@/components/ui";

export default function SeasonsPage() {
  const { seasons, loaded, error, notice } = useContent();
  const active = loaded ? pickActiveSeason(seasons, todayISO()) : null;
  const ordered = [...seasons].sort((left, right) => right.start_date.localeCompare(left.start_date));

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        kicker="Content"
        title="Faith Seasons"
        description="Create a season, keep it as a draft, or publish it for the phone. Home shows one enabled and published season whose dates include today."
        action={<PrimaryLink href="/seasons/new">New season</PrimaryLink>}
      />
      <LoadError message={error} />
      {notice ? (
        <p className="mb-4 rounded-2xl border border-line bg-white px-4 py-3 text-sm text-muted">{notice}</p>
      ) : null}
      {loaded ? (
        <p className="mb-4 text-sm text-muted">
          {active
            ? `Showing on Home today: ${active.title_en}.`
            : "No season is on Home today."}
        </p>
      ) : null}
      {!loaded ? <p className="text-muted">Loading seasons…</p> : null}
      {loaded && ordered.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-sm text-muted">No seasons yet.</p>
      ) : null}
      {loaded && ordered.length > 0 ? (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {ordered.map((season) => (
            <li key={season.id}>
              <Link href={`/seasons/${season.id}`} className="flex items-center gap-4 px-4 py-4 hover:bg-paper">
                {season.cover_image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={season.cover_image_url} alt="" className="h-16 w-24 shrink-0 rounded-xl object-cover" />
                ) : (
                  <span className="h-16 w-24 shrink-0 rounded-xl bg-[#F8EBD2]" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="text-xs font-semibold tracking-wide text-gold uppercase">
                    {formatISODate(season.start_date)} – {formatISODate(season.end_date)} · Priority {season.display_priority}
                  </span>
                  <span className="mt-1 block font-semibold text-ink">{season.title_en}</span>
                  <span dir="rtl" lang="ur" className="mt-1 block font-urdu text-muted">
                    {season.title_ur}
                  </span>
                  <span className="mt-2 flex flex-wrap gap-2">
                    <Pill active={season.is_published}>{season.is_published ? "Published" : "Draft"}</Pill>
                    <Pill active={season.is_enabled}>{season.is_enabled ? "Enabled" : "Disabled"}</Pill>
                    {season.is_featured ? <Pill active>Featured</Pill> : null}
                    {active?.id === season.id ? <Pill active>On Home</Pill> : null}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function Pill({ active, children }: { active: boolean; children: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold tracking-wide uppercase ${
        active ? "bg-gold-soft text-ink" : "bg-paper text-muted"
      }`}
    >
      {children}
    </span>
  );
}
