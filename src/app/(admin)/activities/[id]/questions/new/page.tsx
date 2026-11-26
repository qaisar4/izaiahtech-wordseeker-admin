"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { QuestionForm } from "@/components/QuestionForm";
import { useContent } from "@/lib/content-store";

export default function NewQuestionPage() {
  const params = useParams<{ id: string }>();
  const activityId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { loaded, activities } = useContent();

  if (!loaded) {
    return <p className="text-muted">Loading question…</p>;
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

  return <QuestionForm activity={activity} />;
}
