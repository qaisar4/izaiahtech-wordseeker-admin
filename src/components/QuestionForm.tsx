"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { deleteQuestion, saveQuestion } from "@/lib/content-store";
import { translateToUrdu } from "@/lib/translate";
import {
  ACTIVITY_NOTES,
  CATEGORY_SUGGESTIONS,
  DIFFICULTIES,
  XP_BY_DIFFICULTY,
  activityTypeLabel,
  type Activity,
  type ActivityType,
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
  passage_en: string;
  passage_ur: string;
  bible_reference: string;
  explanation_en: string;
  explanation_ur: string;
  xp_value: number;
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

function trueFalseOptions(questionId: string): QuestionOption[] {
  return [
    {
      id: crypto.randomUUID(),
      question_id: questionId,
      option_text_en: "True",
      option_text_ur: "صحیح",
      is_correct: true,
    },
    {
      id: crypto.randomUUID(),
      question_id: questionId,
      option_text_en: "False",
      option_text_ur: "غلط",
      is_correct: false,
    },
  ];
}

function blankQuestion(activity: Activity): Draft {
  const id = crypto.randomUUID();
  const optionCount = activity.type === "who_is_this" ? 4 : 2;
  return {
    id,
    activity_id: activity.id,
    category: "",
    difficulty: "easy",
    question_text_en: "",
    question_text_ur: "",
    passage_en: "",
    passage_ur: "",
    bible_reference: "",
    explanation_en: "",
    explanation_ur: "",
    xp_value: XP_BY_DIFFICULTY.easy,
    is_active: false,
    created_at: new Date().toISOString(),
    options:
      activity.type === "true_false"
        ? trueFalseOptions(id)
        : Array.from({ length: optionCount }, (_, index) => blankOption(id, index === 0)),
  };
}

function promptLabel(type: ActivityType) {
  if (type === "true_false") return "Statement";
  if (type === "who_is_this") return "Clue";
  if (type === "read_reflect") return "Reflective question";
  return "Question";
}

function optionNoun(type: ActivityType) {
  return type === "who_is_this" ? "Character" : "Option";
}

function validate(draft: Draft, type: ActivityType) {
  const errors: string[] = [];
  if (!draft.category.trim()) {
    errors.push("Category is required.");
  }
  if (!draft.question_text_en.trim()) {
    errors.push(`English ${promptLabel(type).toLowerCase()} is required.`);
  }
  if (!draft.question_text_ur.trim()) {
    errors.push(`Urdu ${promptLabel(type).toLowerCase()} is required.`);
  }
  if (type === "read_reflect" && (!draft.passage_en.trim() || !draft.passage_ur.trim())) {
    errors.push("Read & Reflect needs the passage in English and Urdu.");
  }
  if (!draft.bible_reference.trim()) {
    errors.push("Bible reference is required.");
  }
  if (!draft.explanation_en.trim() || !draft.explanation_ur.trim()) {
    errors.push("English and Urdu explanations are required. Learners see them after they answer.");
  }
  if (!Number.isInteger(draft.xp_value) || draft.xp_value < 0) {
    errors.push("Badges must be a whole number, zero or more.");
  }
  if (type === "true_false" && draft.options.length !== 2) {
    errors.push("True or False needs exactly two options.");
  }
  if (draft.options.length < 2) {
    errors.push("Add at least two options.");
  }
  if (draft.options.length > 0 && !draft.options.some((option) => option.is_correct)) {
    errors.push("Mark one option as the correct answer.");
  }
  draft.options.forEach((option, index) => {
    if (!option.option_text_en.trim() || !option.option_text_ur.trim()) {
      errors.push(`${optionNoun(type)} ${index + 1} needs both English and Urdu text.`);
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
    question
      ? {
          ...question,
          passage_en: question.passage_en ?? "",
          passage_ur: question.passage_ur ?? "",
          xp_value: question.xp_value ?? XP_BY_DIFFICULTY[question.difficulty],
          options,
        }
      : blankQuestion(activity),
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState("");
  const kind = activity.type;
  const lockedChoices = kind === "true_false";

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function updateOption(id: string, patch: Partial<QuestionOption>) {
    setDraft((current) => ({
      ...current,
      options: current.options.map((option) => (option.id === id ? { ...option, ...patch } : option)),
    }));
  }

  function markCorrect(id: string) {
    setDraft((current) => ({
      ...current,
      options: current.options.map((option) => ({
        ...option,
        is_correct: option.id === id,
      })),
    }));
  }

  function addOption() {
    setDraft((current) => ({
      ...current,
      options: [...current.options, blankOption(current.id, current.options.length === 0)],
    }));
  }

  function removeOption(id: string) {
    setDraft((current) => {
      const nextOptions = current.options.filter((option) => option.id !== id);
      if (nextOptions.length > 0 && !nextOptions.some((option) => option.is_correct)) {
        nextOptions[0] = { ...nextOptions[0], is_correct: true };
      }
      return { ...current, options: nextOptions };
    });
  }

  function useTrueFalse() {
    setDraft((current) => ({ ...current, options: trueFalseOptions(current.id) }));
  }

  function onDifficulty(difficulty: Difficulty) {
    setDraft((current) => ({
      ...current,
      difficulty,
      xp_value:
        current.xp_value === XP_BY_DIFFICULTY[current.difficulty]
          ? XP_BY_DIFFICULTY[difficulty]
          : current.xp_value,
    }));
  }

  async function translateEnglish() {
    setTranslating(true);
    setTranslateError("");
    try {
      const translated = await translateToUrdu([
        draft.passage_en,
        draft.question_text_en,
        draft.explanation_en,
        ...draft.options.map((option) => option.option_text_en),
      ]);
      const [passage, questionText, explanation, ...optionTexts] = translated;
      setDraft((current) => ({
        ...current,
        passage_ur: passage || current.passage_ur,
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

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors = validate(draft, kind);
    setErrors(nextErrors);
    if (nextErrors.length > 0) {
      return;
    }
    const saved: Question = {
      id: draft.id,
      activity_id: draft.activity_id,
      category: draft.category.trim(),
      difficulty: draft.difficulty,
      question_text_en: draft.question_text_en.trim(),
      question_text_ur: draft.question_text_ur.trim(),
      passage_en: draft.passage_en.trim(),
      passage_ur: draft.passage_ur.trim(),
      bible_reference: draft.bible_reference.trim(),
      explanation_en: draft.explanation_en.trim(),
      explanation_ur: draft.explanation_ur.trim(),
      xp_value: draft.xp_value,
      is_active: draft.is_active,
      created_at: draft.created_at,
    };
    const nextOptions = draft.options.map((option) => ({
      ...option,
      option_text_en: option.option_text_en.trim(),
      option_text_ur: option.option_text_ur.trim(),
    }));
    try {
      await saveQuestion(saved, nextOptions);
      router.push(`/activities/${activity.id}`);
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "Could not save."]);
    }
  }

  async function onDelete() {
    if (!question) {
      return;
    }
    if (!window.confirm("Delete this question and its options?")) {
      return;
    }
    try {
      await deleteQuestion(draft.id);
      router.push(`/activities/${activity.id}`);
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "Could not delete."]);
    }
  }

  const label = promptLabel(kind);
  const noun = optionNoun(kind);

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-4xl">
      <PageHeader
        kicker={activityTypeLabel(activity.type)}
        title={question ? "Edit question" : "New question"}
        description={activity.title_en}
      />
      <FormErrors errors={errors} />

      <div className="mt-6 space-y-5 rounded-3xl border border-line bg-white p-5 sm:p-7">
        <p className="rounded-2xl bg-paper px-4 py-3 text-sm text-muted">{ACTIVITY_NOTES[kind]}</p>
        <TranslateBar busy={translating} error={translateError} onTranslate={translateEnglish} />

        {kind === "read_reflect" ? (
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Passage" hint="English">
              <textarea
                rows={5}
                value={draft.passage_en}
                onChange={(event) => update("passage_en", event.target.value)}
                className={inputClassName}
              />
            </Field>
            <Field label="Passage" hint="Urdu">
              <textarea
                dir="rtl"
                lang="ur"
                rows={5}
                value={draft.passage_ur}
                onChange={(event) => update("passage_ur", event.target.value)}
                className={urduInputClassName}
              />
            </Field>
          </div>
        ) : null}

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
              onChange={(event) => onDifficulty(event.target.value as Difficulty)}
              className={inputClassName}
            >
              {DIFFICULTIES.map((difficulty) => (
                <option key={difficulty.value} value={difficulty.value}>
                  {difficulty.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label={label} hint="English">
            <textarea
              rows={3}
              value={draft.question_text_en}
              onChange={(event) => update("question_text_en", event.target.value)}
              className={inputClassName}
            />
          </Field>
          <Field label={label} hint="Urdu">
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

        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Bible reference">
            <input
              value={draft.bible_reference}
              onChange={(event) => update("bible_reference", event.target.value)}
              placeholder="Psalm 23:1"
              className={inputClassName}
            />
          </Field>
          <Field label="Badges for a correct answer">
            <input
              type="number"
              min={0}
              step={1}
              value={draft.xp_value}
              onChange={(event) => {
                const next = Number(event.target.value);
                update("xp_value", Number.isFinite(next) ? Math.max(0, Math.round(next)) : 0);
              }}
              className={inputClassName}
            />
          </Field>
        </div>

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

        <label className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-paper px-4 py-3">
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
            <h2 className="font-serif text-2xl text-ink">{kind === "who_is_this" ? "Characters" : "Options"}</h2>
            <p className="mt-1 text-sm text-muted">Mark one option as the correct answer.</p>
          </div>
          <div className="flex gap-3">
            {lockedChoices ? (
              <button type="button" onClick={useTrueFalse} className="text-sm font-semibold text-ink underline">
                Use True / False
              </button>
            ) : (
              <button type="button" onClick={addOption} className="text-sm font-semibold text-ink underline">
                Add {noun.toLowerCase()}
              </button>
            )}
          </div>
        </div>

        {draft.options.length === 0 ? (
          <p className="mt-4 text-sm text-muted">This activity needs answer options.</p>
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
                  {lockedChoices ? null : (
                    <button
                      type="button"
                      onClick={() => removeOption(option.id)}
                      className="text-sm font-semibold text-[#7a3e2e]"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label={`${noun} ${index + 1}`} hint="English">
                    <input
                      value={option.option_text_en}
                      onChange={(event) => updateOption(option.id, { option_text_en: event.target.value })}
                      className={inputClassName}
                    />
                  </Field>
                  <Field label={`${noun} ${index + 1}`} hint="Urdu">
                    <input
                      dir="rtl"
                      lang="ur"
                      value={option.option_text_ur}
                      onChange={(event) => updateOption(option.id, { option_text_ur: event.target.value })}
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
