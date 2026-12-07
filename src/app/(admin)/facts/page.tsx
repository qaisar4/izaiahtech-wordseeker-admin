"use client";

import Link from "next/link";

import { useContent } from "@/lib/content-store";
import { formatISODate } from "@/lib/dates";
import { factCategoryLabel, factKindLabel } from "@/types/content";
import { LoadError, PageHeader, PrimaryLink } from "@/components/ui";

export default function FactsPage() {
  const { facts, loaded, error, notice } = useContent();

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        kicker="Content"
        title="Did you know?"
        description="Upload a fact whenever you want. Choose Did you know? or Faith Fact, then a topic such as history, traditions, symbols, or festivals. The phone shows the latest one on Home."
        action={<PrimaryLink href="/facts/new">New fact</PrimaryLink>}
      />
      <LoadError message={error} />
      {notice ? (
        <p className="mb-4 rounded-2xl border border-line bg-white px-4 py-3 text-sm text-muted">{notice}</p>
      ) : null}

      {!loaded ? <p className="text-muted">Loading facts…</p> : null}
      {loaded && facts.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-sm text-muted">
          No facts yet.
        </p>
      ) : null}
      {loaded && facts.length > 0 ? (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {facts.map((fact) => (
            <li key={fact.id}>
              <Link href={`/facts/${fact.id}`} className="block px-4 py-4 hover:bg-paper">
                <span className="text-xs font-semibold tracking-wide text-gold uppercase">
                  {factKindLabel(fact.kind)} · {factCategoryLabel(fact.category)} ·{" "}
                  {formatISODate(fact.created_at.slice(0, 10))}
                </span>
                <span className="mt-1 block font-semibold text-ink">{fact.body_en}</span>
                <span dir="rtl" lang="ur" className="mt-1 block font-urdu text-muted">
                  {fact.body_ur}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
