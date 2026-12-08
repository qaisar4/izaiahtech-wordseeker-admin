"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { deleteActivity, saveActivity } from "@/lib/content-store";
import { translateToUrdu } from "@/lib/translate";
import {
  ACTIVITY_NOTES,
  CHALLENGE_ACTIVITY_TYPES,
  LEARNING_ACTIVITY_TYPES,
  activitySection,
  activityTypeLabel,
  difficultyLabel,
  type Activity,
  type ActivityType,
  type ContentSection,
  type Question,
} from "@/types/content";
import {
  Field,
  FormErrors,
  PageHeader,
  StatusBadge,
  TranslateBar,
  inputClassName,
  urduInputClassName,
} from "@/components/ui";

type Draft = {
  id: string;
  type: ActivityType;
  title_en: string;
  title_ur: string;
  description_en: string;
  description_ur: string;
  is_active: boolean;
  created_at: string;
};

const emptyActivity: Draft = {
  id: "",
  type: "learn",
  title_en: "",
  title_ur: "",
  description_en: "",
  description_ur: "",
  is_active: false,
  created_at: "",
};

function validate(draft: Draft) {
  const errors: string[] = [];
  if (!draft.title_en.trim()) {
    errors.push("English title is required.");
  }
  if (!draft.title_ur.trim()) {
    errors.push("Urdu title is required.");
  }
  return errors;
}

export function ActivityForm({
  activity,
  questions = [],
  section,
}: {
  activity?: Activity;
  questions?: Question[];
  section?: ContentSection;
}) {
  const resolvedSection = section ?? (activity ? activitySection(activity.type) : "activities");
  const challenge = resolvedSection === "challenges";
  const listHref = challenge ? "/challenges" : "/activities";
  const typeOptions = challenge ? CHALLENGE_ACTIVITY_TYPES : LEARNING_ACTIVITY_TYPES;
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(
    activity ?? { ...emptyActivity, type: challenge ? "scripture_challenge" : "learn" },
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState("");

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  async function translateEnglish() {
    setTranslating(true);
    setTranslateError("");
    try {
      const [title, description] = await translateToUrdu([
        draft.title_en,
        draft.description_en,
      ]);
      setDraft((current) => ({
        ...current,
        title_ur: title || current.title_ur,
        description_ur: description || current.description_ur,
      }));
    } catch (error) {
      setTranslateError(error instanceof Error ? error.message : "Could not translate right now.");
    } finally {
      setTranslating(false);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors = validate(draft);
    setErrors(nextErrors);
    if (nextErrors.length > 0) {
      return;
    }

    const saved: Activity = {
      ...draft,
      id: draft.id || crypto.randomUUID(),
      created_at: draft.created_at || new Date().toISOString(),
      title_en: draft.title_en.trim(),
      title_ur: draft.title_ur.trim(),
      description_en: draft.description_en.trim(),
      description_ur: draft.description_ur.trim(),
    };
    try {
      await saveActivity(saved);
      router.push(`/activities/${saved.id}`);
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "Could not save."]);
    }
  }

  async function onDelete() {
    if (!activity) {
      return;
    }
    if (!window.confirm("Delete this activity and its questions?")) {
      return;
    }
    try {
      await deleteActivity(activity.id);
      router.push(listHref);
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "Could not delete."]);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-4xl">
      <PageHeader
        kicker={activity ? activityTypeLabel(draft.type) : challenge ? "New reflection" : "New activity"}
        title={
          activity
            ? draft.title_en || (challenge ? "Edit reflection" : "Edit activity")
            : challenge
              ? "New reflection"
              : "New activity"
        }
        description="English and Urdu are stored as separate fields."
      />
      <FormErrors errors={errors} />

      <div className="mt-6 space-y-5 rounded-3xl border border-line bg-white p-5 sm:p-7">
        <Field label="Type">
          <select
            value={draft.type}
            onChange={(event) => update("type", event.target.value as ActivityType)}
            className={inputClassName}
          >
            {typeOptions.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </Field>
        <p className="rounded-2xl bg-paper px-4 py-3 text-sm text-muted">{ACTIVITY_NOTES[draft.type]}</p>

        <TranslateBar busy={translating} error={translateError} onTranslate={translateEnglish} />

        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Title" hint="English">
            <input
              value={draft.title_en}
              onChange={(event) => update("title_en", event.target.value)}
              className={inputClassName}
            />
          </Field>
          <Field label="Title" hint="Urdu">
            <input
              dir="rtl"
              lang="ur"
              value={draft.title_ur}
              onChange={(event) => update("title_ur", event.target.value)}
              className={urduInputClassName}
            />
          </Field>
          <Field label="Description" hint="English">
            <textarea
              rows={4}
              value={draft.description_en}
              onChange={(event) => update("description_en", event.target.value)}
              className={inputClassName}
            />
          </Field>
          <Field label="Description" hint="Urdu">
            <textarea
              dir="rtl"
              lang="ur"
              rows={4}
              value={draft.description_ur}
              onChange={(event) => update("description_ur", event.target.value)}
              className={urduInputClassName}
            />
          </Field>
        </div>

        <label className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-paper px-4 py-3">
          <span>
            <span className="block text-sm font-semibold text-ink">Publish status</span>
            <span className="mt-1 block text-sm text-muted">
              Published activities appear in the mobile app.
            </span>
          </span>
          <span className="flex items-center gap-3">
            <StatusBadge active={draft.is_active} />
            <input
              type="checkbox"
              checked={draft.is_active}
              onChange={(event) => update("is_active", event.target.checked)}
              className="size-5 accent-ink"
            />
          </span>
        </label>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-white"
        >
          {challenge ? "Save reflection" : "Save activity"}
        </button>
        <Link href={listHref} className="text-sm font-semibold text-muted">
          Cancel
        </Link>
        {activity ? (
          <button
            type="button"
            onClick={onDelete}
            className="ml-auto text-sm font-semibold text-[#7a3e2e]"
          >
            {challenge ? "Delete reflection" : "Delete activity"}
          </button>
        ) : null}
      </div>

      {activity ? (
        <section className="mt-10">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl text-ink">Questions</h2>
              <p className="mt-1 text-sm text-muted">
                A correct answer earns the question&apos;s badges. The app totals that into the results screen.
              </p>
            </div>
            <Link
              href={`/activities/${activity.id}/questions/new`}
              className="shrink-0 text-sm font-semibold text-ink underline"
            >
              Add question
            </Link>
          </div>
          {questions.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-sm text-muted">
              No questions yet.
            </p>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
              {questions.map((question) => (
                <li key={question.id}>
                  <Link
                    href={`/activities/${activity.id}/questions/${question.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 hover:bg-paper"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-ink">{question.question_text_en}</span>
                      <span dir="rtl" lang="ur" className="mt-1 block font-urdu text-muted">
                        {question.question_text_ur}
                      </span>
                      <span className="mt-2 block text-xs tracking-wide text-muted uppercase">
                        {question.bible_reference} · {difficultyLabel(question.difficulty)} · {question.xp_value} badges
                      </span>
                    </span>
                    <StatusBadge active={question.is_active} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </form>
  );
}
