"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { deleteQuestion, saveQuestion } from "@/lib/content-store";
import { translateToUrdu } from "@/lib/translate";
import {
  CATEGORY_SUGGESTIONS,
  DIFFICULTIES,
  activityTypeLabel,
  isQuizType,
  type Activity,
  type Difficulty,
  type Question,
  type QuestionOption,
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
  activity_id: string;
  category: string;
  difficulty: Difficulty;
  question_text_en: string;
  question_text_ur: string;
  bible_reference: string;
  explanation_en: string;
  explanation_ur: string;
  is_active: boolean;
  created_at: string;
  options: QuestionOption[];
};

function blankOption(questionId: string, correct = false): QuestionOption {
  return {
    id: crypto.randomUUID(),
    question_id: questionId,
    option_text_en: "",
    option_text_ur: "",
    is_correct: correct,
  };
}

function blankQuestion(activity: Activity): Draft {
  const id = crypto.randomUUID();
  const quiz = isQuizType(activity.type);
  return {
    id,
    activity_id: activity.id,
    category: "",
    difficulty: "easy",
    question_text_en: "",
    question_text_ur: "",
    bible_reference: "",
    explanation_en: "",
    explanation_ur: "",
    is_active: false,
    created_at: new Date().toISOString(),
    options: quiz ? [blankOption(id, true), blankOption(id)] : [],
  };
}

function validate(draft: Draft, quiz: boolean) {
  const errors: string[] = [];
  if (!draft.category.trim()) {
    errors.push("Category is required.");
  }
  if (!draft.question_text_en.trim()) {
    errors.push("English question is required.");
  }
  if (!draft.question_text_ur.trim()) {
    errors.push("Urdu question is required.");
  }
  if (!draft.bible_reference.trim()) {
    errors.push("Bible reference is required.");
  }
  if (quiz && draft.options.length < 2) {
    errors.push("Add at least two options.");
  }
  if (draft.options.length > 0 && !draft.options.some((option) => option.is_correct)) {
    errors.push("Mark one option as the correct answer.");
  }
  draft.options.forEach((option, index) => {
    if (!option.option_text_en.trim() || !option.option_text_ur.trim()) {
      errors.push(`Option ${index + 1} needs both English and Urdu text.`);
    }
  });
  return errors;
}

export function QuestionForm({
  activity,
  question,
  options = [],
}: {
  activity: Activity;
  question?: Question;
  options?: QuestionOption[];
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(() =>
    question ? { ...question, options } : blankQuestion(activity),
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState("");
  const quiz = isQuizType(activity.type);

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  }

  function updateOption(id: string, patch: Partial<QuestionOption>) {
    setDraft((current) =>
      current
        ? {
            ...current,
            options: current.options.map((option) =>
              option.id === id ? { ...option, ...patch } : option,
            ),
          }
        : current,
    );
  }

  function markCorrect(id: string) {
    setDraft((current) =>
      current
        ? {
            ...current,
            options: current.options.map((option) => ({
              ...option,
              is_correct: option.id === id,
            })),
          }
        : current,
    );
  }

  function addOption() {
    setDraft((current) =>
      current
        ? {
            ...current,
            options: [...current.options, blankOption(current.id, current.options.length === 0)],
          }
        : current,
    );
  }

  function removeOption(id: string) {
    setDraft((current) => {
      if (!current) {
        return current;
      }
      const options = current.options.filter((option) => option.id !== id);
      if (options.length > 0 && !options.some((option) => option.is_correct)) {
        options[0] = { ...options[0], is_correct: true };
      }
      return { ...current, options };
    });
  }

  function useTrueFalse() {
    setDraft((current) => {
      if (!current) {
        return current;
      }
      return {
        ...current,
        options: [
          {
            id: crypto.randomUUID(),
            question_id: current.id,
            option_text_en: "True",
            option_text_ur: "صحیح",
            is_correct: true,
          },
          {
            id: crypto.randomUUID(),
            question_id: current.id,
            option_text_en: "False",
            option_text_ur: "غلط",
            is_correct: false,
          },
        ],
      };
    });
  }

  async function translateEnglish() {
    setTranslating(true);
    setTranslateError("");
    try {
      const translated = await translateToUrdu([
        draft.question_text_en,
        draft.explanation_en,
        ...draft.options.map((option) => option.option_text_en),
      ]);
      const [questionText, explanation, ...optionTexts] = translated;
      setDraft((current) => ({
        ...current,
        question_text_ur: questionText || current.question_text_ur,
        explanation_ur: explanation || current.explanation_ur,
        options: current.options.map((option, index) => ({
          ...option,
          option_text_ur: optionTexts[index] || option.option_text_ur,
        })),
      }));
    } catch (error) {
      setTranslateError(error instanceof Error ? error.message : "Could not translate right now.");
    } finally {
      setTranslating(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!draft) {
      return;
    }
    const nextErrors = validate(draft, quiz);
    setErrors(nextErrors);
    if (nextErrors.length > 0) {
      return;
    }
    const question: Question = {
      id: draft.id,
      activity_id: draft.activity_id,
      category: draft.category.trim(),
      difficulty: draft.difficulty,
      question_text_en: draft.question_text_en.trim(),
      question_text_ur: draft.question_text_ur.trim(),
      bible_reference: draft.bible_reference.trim(),
      explanation_en: draft.explanation_en.trim(),
      explanation_ur: draft.explanation_ur.trim(),
      is_active: draft.is_active,
      created_at: draft.created_at,
    };
    const nextOptions = draft.options.map((option) => ({
      ...option,
      option_text_en: option.option_text_en.trim(),
      option_text_ur: option.option_text_ur.trim(),
    }));
    saveQuestion(question, nextOptions);
    router.push(`/activities/${activity.id}`);
  }

  function onDelete() {
    if (!question) {
      return;
    }
    if (!window.confirm("Delete this question and its options?")) {
      return;
    }
    deleteQuestion(draft.id);
    router.push(`/activities/${activity.id}`);
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-4xl">
      <PageHeader
        kicker={activityTypeLabel(activity.type)}
        title={question ? "Edit question" : "New question"}
        description={activity.title_en}
      />
      <FormErrors errors={errors} />

      <div className="mt-6 space-y-5 rounded-3xl border border-line bg-white p-5 sm:p-7">
        <TranslateBar busy={translating} error={translateError} onTranslate={translateEnglish} />
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Category">
            <input
              list="category-suggestions"
              value={draft.category}
              onChange={(event) => update("category", event.target.value)}
              className={inputClassName}
            />
            <datalist id="category-suggestions">
              {CATEGORY_SUGGESTIONS.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
          </Field>
          <Field label="Difficulty">
            <select
              value={draft.difficulty}
              onChange={(event) => update("difficulty", event.target.value as Difficulty)}
              className={inputClassName}
            >
              {DIFFICULTIES.map((difficulty) => (
                <option key={difficulty.value} value={difficulty.value}>
                  {difficulty.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Question" hint="English">
            <textarea
              rows={3}
              value={draft.question_text_en}
              onChange={(event) => update("question_text_en", event.target.value)}
              className={inputClassName}
            />
          </Field>
          <Field label="Question" hint="Urdu">
            <textarea
              dir="rtl"
              lang="ur"
              rows={3}
              value={draft.question_text_ur}
              onChange={(event) => update("question_text_ur", event.target.value)}
              className={urduInputClassName}
            />
          </Field>
        </div>

        <Field label="Bible reference">
          <input
            value={draft.bible_reference}
            onChange={(event) => update("bible_reference", event.target.value)}
            placeholder="Psalm 23:1"
            className={inputClassName}
          />
        </Field>

        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Explanation" hint="English">
            <textarea
              rows={4}
              value={draft.explanation_en}
              onChange={(event) => update("explanation_en", event.target.value)}
              className={inputClassName}
            />
          </Field>
          <Field label="Explanation" hint="Urdu">
            <textarea
              dir="rtl"
              lang="ur"
              rows={4}
              value={draft.explanation_ur}
              onChange={(event) => update("explanation_ur", event.target.value)}
              className={urduInputClassName}
            />
          </Field>
        </div>

        <label className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-paper px-4 py-3">
          <span>
            <span className="block text-sm font-semibold text-ink">Publish status</span>
            <span className="mt-1 block text-sm text-muted">Draft questions stay hidden from learners.</span>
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

      <section className="mt-6 rounded-3xl border border-line bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl text-ink">Options</h2>
            <p className="mt-1 text-sm text-muted">Mark one option as the correct answer.</p>
          </div>
          <div className="flex gap-3">
            {activity.type === "true_false" ? (
              <button type="button" onClick={useTrueFalse} className="text-sm font-semibold text-ink underline">
                Use True / False
              </button>
            ) : null}
            <button type="button" onClick={addOption} className="text-sm font-semibold text-ink underline">
              Add option
            </button>
          </div>
        </div>

        {draft.options.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            {quiz ? "This activity needs answer options." : "Options are optional for this activity type."}
          </p>
        ) : (
          <ul className="mt-5 space-y-4">
            {draft.options.map((option, index) => (
              <li key={option.id} className="rounded-2xl border border-line p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <input
                      type="radio"
                      name="correct-option"
                      checked={option.is_correct}
                      onChange={() => markCorrect(option.id)}
                      className="accent-ink"
                    />
                    Correct answer
                  </label>
                  <button
                    type="button"
                    onClick={() => removeOption(option.id)}
                    className="text-sm font-semibold text-[#7a3e2e]"
                  >
                    Remove
                  </button>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label={`Option ${index + 1}`} hint="English">
                    <input
                      value={option.option_text_en}
                      onChange={(event) =>
                        updateOption(option.id, { option_text_en: event.target.value })
                      }
                      className={inputClassName}
                    />
                  </Field>
                  <Field label={`Option ${index + 1}`} hint="Urdu">
                    <input
                      dir="rtl"
                      lang="ur"
                      value={option.option_text_ur}
                      onChange={(event) =>
                        updateOption(option.id, { option_text_ur: event.target.value })
                      }
                      className={urduInputClassName}
                    />
                  </Field>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-white"
        >
          Save question
        </button>
        <Link href={`/activities/${activity.id}`} className="text-sm font-semibold text-muted">
          Cancel
        </Link>
        {question ? (
          <button type="button" onClick={onDelete} className="ml-auto text-sm font-semibold text-[#7a3e2e]">
            Delete question
          </button>
        ) : null}
      </div>
    </form>
  );
}
