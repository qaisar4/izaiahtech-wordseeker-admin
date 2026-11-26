"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { QuestionForm } from "@/components/QuestionForm";
import { useContent } from "@/lib/content-store";

export default function EditQuestionPage() {
  const params = useParams<{ id: string; questionId: string }>();
  const activityId = Array.isArray(params.id) ? params.id[0] : params.id;
  const questionId = Array.isArray(params.questionId) ? params.questionId[0] : params.questionId;
  const { loaded, activities, questions, options } = useContent();

  if (!loaded) {
    return <p className="text-muted">Loading question…</p>;
  }

  const activity = activities.find((item) => item.id === activityId);
  const question = questions.find((item) => item.id === questionId);
  if (!activity || !question) {
    return (
      <div>
        <p className="font-serif text-3xl text-ink">Question not found</p>
        <Link href="/activities" className="mt-4 inline-block text-sm font-semibold underline">
          Back to activities
        </Link>
      </div>
    );
  }

  return (
    <QuestionForm
      activity={activity}
      question={question}
      options={options.filter((option) => option.question_id === question.id)}
    />
  );
}
