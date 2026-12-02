"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { PrayerForm } from "@/components/PrayerForm";
import { useContent } from "@/lib/content-store";

export default function EditPrayerPage() {
  const params = useParams<{ id: string }>();
  const prayerId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { loaded, prayers } = useContent();

  if (!loaded) {
    return <p className="text-muted">Loading prayer…</p>;
  }

  const prayer = prayers.find((item) => item.id === prayerId);
  if (!prayer) {
    return (
      <div>
        <p className="font-serif text-3xl text-ink">Prayer not found</p>
        <Link href="/prayers" className="mt-4 inline-block text-sm font-semibold underline">
          Back to prayers
        </Link>
      </div>
    );
  }

  return <PrayerForm prayer={prayer} />;
}
