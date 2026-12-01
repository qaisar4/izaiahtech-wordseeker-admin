"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { ActivityForm } from "@/components/ActivityForm";
import { useContent } from "@/lib/content-store";
import { activitySection } from "@/types/content";

export default function EditActivityPage() {
  const params = useParams<{ id: string }>();
  const activityId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { loaded, activities, questions } = useContent();

  if (!loaded) {
    return <p className="text-muted">Loading activity…</p>;
  }

  const activity = activities.find((item) => item.id === activityId);
  if (!activity) {
    return (
      <div>
        <p className="font-serif text-3xl text-ink">Activity not found</p>
        <Link href="/activities" className="mt-4 inline-block text-sm font-semibold underline">
          Back to activities
        </Link>
      </div>
    );
  }

  const section = activitySection(activity.type);

  return (
    <ActivityForm
      activity={activity}
      section={section}
      questions={questions.filter((question) => question.activity_id === activity.id)}
    />
  );
}
