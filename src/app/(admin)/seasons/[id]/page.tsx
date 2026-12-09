"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { SeasonForm } from "@/components/SeasonForm";
import { useContent } from "@/lib/content-store";

export default function EditSeasonPage() {
  const params = useParams<{ id: string }>();
  const seasonId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { loaded, seasons, seasonTopics } = useContent();

  if (!loaded) {
    return <p className="text-muted">Loading season…</p>;
  }

  const season = seasons.find((item) => item.id === seasonId);
  if (!season) {
    return (
      <div>
        <p className="font-serif text-3xl text-ink">Season not found</p>
        <Link href="/seasons" className="mt-4 inline-block text-sm font-semibold underline">
          Back to Faith Seasons
        </Link>
      </div>
    );
  }

  return <SeasonForm season={season} topics={seasonTopics} />;
}
