"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { VerseForm } from "@/components/VerseForm";
import { useContent } from "@/lib/content-store";

export default function EditVersePage() {
  const params = useParams<{ id: string }>();
  const verseId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { loaded, verses } = useContent();

  if (!loaded) {
    return <p className="text-muted">Loading verse…</p>;
  }

  const verse = verses.find((item) => item.id === verseId);
  if (!verse) {
    return (
      <div>
        <p className="font-serif text-3xl text-ink">Verse not found</p>
        <Link href="/bible" className="mt-4 inline-block text-sm font-semibold underline">
          Back to Bible
        </Link>
      </div>
    );
  }

  return <VerseForm verse={verse} verses={verses} />;
}
