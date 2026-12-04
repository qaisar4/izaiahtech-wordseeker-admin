"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { deleteVerse, saveVerse } from "@/lib/content-store";
import { todayISO } from "@/lib/dates";
import { translateToUrdu } from "@/lib/translate";
import type { DailyVerse } from "@/types/content";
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
  verse_date: string;
  reference_en: string;
  reference_ur: string;
  verse_en: string;
  verse_ur: string;
  explanation_en: string;
  explanation_ur: string;
  is_active: boolean;
  created_at: string;
};

function emptyVerse(): Draft {
  return {
    id: "",
    verse_date: todayISO(),
    reference_en: "",
    reference_ur: "",
    verse_en: "",
    verse_ur: "",
    explanation_en: "",
    explanation_ur: "",
    is_active: false,
    created_at: "",
  };
}

function validate(draft: Draft, verses: DailyVerse[]) {
  const errors: string[] = [];
  if (!draft.verse_date) {
    errors.push("Choose the day this verse appears.");
  }
  if (!draft.reference_en.trim() || !draft.reference_ur.trim()) {
    errors.push("Reference is required in English and Urdu.");
  }
  if (!draft.verse_en.trim() || !draft.verse_ur.trim()) {
    errors.push("Verse text is required in English and Urdu.");
  }
  if (!draft.explanation_en.trim() || !draft.explanation_ur.trim()) {
    errors.push("Explanation is required in English and Urdu.");
  }
  const taken = verses.some(
    (verse) => verse.verse_date === draft.verse_date && verse.id !== draft.id,
  );
  if (draft.verse_date && taken) {
    errors.push("Another verse is already set for this date.");
  }
  return errors;
}

export function VerseForm({
  verse,
  verses,
}: {
  verse?: DailyVerse;
  verses: DailyVerse[];
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(verse ?? emptyVerse());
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
      const [reference, text, explanation] = await translateToUrdu([
        draft.reference_en,
        draft.verse_en,
        draft.explanation_en,
      ]);
      setDraft((current) => ({
        ...current,
        reference_ur: reference || current.reference_ur,
        verse_ur: text || current.verse_ur,
        explanation_ur: explanation || current.explanation_ur,
      }));
    } catch (error) {
      setTranslateError(error instanceof Error ? error.message : "Could not translate right now.");
    } finally {
      setTranslating(false);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors = validate(draft, verses);
    setErrors(nextErrors);
    if (nextErrors.length > 0) {
      return;
    }

    const saved: DailyVerse = {
      ...draft,
      id: draft.id || crypto.randomUUID(),
      created_at: draft.created_at || new Date().toISOString(),
      reference_en: draft.reference_en.trim(),
      reference_ur: draft.reference_ur.trim(),
      verse_en: draft.verse_en.trim(),
      verse_ur: draft.verse_ur.trim(),
      explanation_en: draft.explanation_en.trim(),
      explanation_ur: draft.explanation_ur.trim(),
    };
    try {
      await saveVerse(saved);
      router.push("/bible");
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "Could not save."]);
    }
  }

  async function onDelete() {
    if (!verse) {
      return;
    }
    if (!window.confirm("Delete this daily verse?")) {
      return;
    }
    try {
      await deleteVerse(verse.id);
      router.push("/bible");
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "Could not delete."]);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-4xl">
      <PageHeader
        kicker="Bible"
        title={verse ? draft.reference_en || "Edit verse" : "New daily verse"}
        description="One verse and its explanation for a single day. Published days stay in the Bible list."
      />
      <FormErrors errors={errors} />

      <div className="mt-6 space-y-5 rounded-3xl border border-line bg-white p-5 sm:p-7">
        <Field label="Date" hint="The day it appears">
          <input
            type="date"
            value={draft.verse_date}
            onChange={(event) => update("verse_date", event.target.value)}
            className={inputClassName}
          />
        </Field>
        <p className="rounded-2xl bg-paper px-4 py-3 text-sm text-muted">
          On that date the Bible tab leads with this verse and its explanation. Earlier published days remain in the list.
        </p>

        <TranslateBar busy={translating} error={translateError} onTranslate={translateEnglish} />

        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Reference" hint="English">
            <input
              value={draft.reference_en}
              onChange={(event) => update("reference_en", event.target.value)}
              placeholder="Psalm 23:1"
              className={inputClassName}
            />
          </Field>
          <Field label="Reference" hint="Urdu">
            <input
              dir="rtl"
              lang="ur"
              value={draft.reference_ur}
              onChange={(event) => update("reference_ur", event.target.value)}
              className={urduInputClassName}
            />
          </Field>
          <Field label="Verse" hint="English">
            <textarea
              rows={5}
              value={draft.verse_en}
              onChange={(event) => update("verse_en", event.target.value)}
              className={inputClassName}
            />
          </Field>
          <Field label="Verse" hint="Urdu">
            <textarea
              dir="rtl"
              lang="ur"
              rows={5}
              value={draft.verse_ur}
              onChange={(event) => update("verse_ur", event.target.value)}
              className={urduInputClassName}
            />
          </Field>
          <Field label="Explanation" hint="English">
            <textarea
              rows={5}
              value={draft.explanation_en}
              onChange={(event) => update("explanation_en", event.target.value)}
              className={inputClassName}
            />
          </Field>
          <Field label="Explanation" hint="Urdu">
            <textarea
              dir="rtl"
              lang="ur"
              rows={5}
              value={draft.explanation_ur}
              onChange={(event) => update("explanation_ur", event.target.value)}
              className={urduInputClassName}
            />
          </Field>
        </div>

        <label className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-paper px-4 py-3">
          <span>
            <span className="block text-sm font-semibold text-ink">Publish status</span>
            <span className="mt-1 block text-sm text-muted">
              Published verses appear on the Bible tab.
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
          Save verse
        </button>
        <Link href="/bible" className="text-sm font-semibold text-muted">
          Cancel
        </Link>
        {verse ? (
          <button
            type="button"
            onClick={onDelete}
            className="ml-auto text-sm font-semibold text-[#7a3e2e]"
          >
            Delete verse
          </button>
        ) : null}
      </div>
    </form>
  );
}
