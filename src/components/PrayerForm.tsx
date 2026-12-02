"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { deletePrayer, savePrayer } from "@/lib/content-store";
import { translateToUrdu } from "@/lib/translate";
import type { Prayer } from "@/types/content";
import {
  Field,
  FormErrors,
  PageHeader,
  TranslateBar,
  inputClassName,
  urduInputClassName,
} from "@/components/ui";

type Draft = {
  id: string;
  category_en: string;
  category_ur: string;
  prayer_en: string;
  prayer_ur: string;
};

function emptyPrayer(): Draft {
  return {
    id: "",
    category_en: "",
    category_ur: "",
    prayer_en: "",
    prayer_ur: "",
  };
}

function validate(draft: Draft) {
  const errors: string[] = [];
  if (!draft.category_en.trim() || !draft.category_ur.trim()) {
    errors.push("Category is required in English and Urdu.");
  }
  if (!draft.prayer_en.trim() || !draft.prayer_ur.trim()) {
    errors.push("Prayer is required in English and Urdu.");
  }
  return errors;
}

export function PrayerForm({ prayer }: { prayer?: Prayer }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(prayer ?? emptyPrayer());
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
      const [category, text] = await translateToUrdu([draft.category_en, draft.prayer_en]);
      setDraft((current) => ({
        ...current,
        category_ur: category || current.category_ur,
        prayer_ur: text || current.prayer_ur,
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

    try {
      await savePrayer({
        id: draft.id || crypto.randomUUID(),
        category_en: draft.category_en.trim(),
        category_ur: draft.category_ur.trim(),
        prayer_en: draft.prayer_en.trim(),
        prayer_ur: draft.prayer_ur.trim(),
      });
      router.push("/prayers");
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "Could not save."]);
    }
  }

  async function onDelete() {
    if (!prayer) {
      return;
    }
    if (!window.confirm("Delete this prayer?")) {
      return;
    }
    try {
      await deletePrayer(prayer.id);
      router.push("/prayers");
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "Could not delete."]);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-4xl">
      <PageHeader
        kicker="Prayers"
        title={prayer ? draft.category_en || "Edit prayer" : "New prayer"}
        description="A category and the prayer, in English and Urdu. The newest upload appears on the phone's Home screen."
      />
      <FormErrors errors={errors} />

      <div className="mt-6 space-y-5 rounded-3xl border border-line bg-white p-5 sm:p-7">
        <TranslateBar busy={translating} error={translateError} onTranslate={translateEnglish} />

        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Category" hint="English">
            <input
              value={draft.category_en}
              onChange={(event) => update("category_en", event.target.value)}
              placeholder="Morning"
              className={inputClassName}
            />
          </Field>
          <Field label="Category" hint="Urdu">
            <input
              dir="rtl"
              lang="ur"
              value={draft.category_ur}
              onChange={(event) => update("category_ur", event.target.value)}
              className={urduInputClassName}
            />
          </Field>
          <Field label="Prayer" hint="English">
            <textarea
              rows={8}
              value={draft.prayer_en}
              onChange={(event) => update("prayer_en", event.target.value)}
              className={inputClassName}
            />
          </Field>
          <Field label="Prayer" hint="Urdu">
            <textarea
              dir="rtl"
              lang="ur"
              rows={8}
              value={draft.prayer_ur}
              onChange={(event) => update("prayer_ur", event.target.value)}
              className={urduInputClassName}
            />
          </Field>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-white"
        >
          Save prayer
        </button>
        <Link href="/prayers" className="text-sm font-semibold text-muted">
          Cancel
        </Link>
        {prayer ? (
          <button
            type="button"
            onClick={onDelete}
            className="ml-auto text-sm font-semibold text-[#7a3e2e]"
          >
            Delete prayer
          </button>
        ) : null}
      </div>
    </form>
  );
}
