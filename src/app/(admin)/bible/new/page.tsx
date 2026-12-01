"use client";

import { VerseForm } from "@/components/VerseForm";
import { useContent } from "@/lib/content-store";

export default function NewVersePage() {
  const { verses, loaded } = useContent();

  if (!loaded) {
    return <p className="text-muted">Loading…</p>;
  }

  return <VerseForm verses={verses} />;
}
