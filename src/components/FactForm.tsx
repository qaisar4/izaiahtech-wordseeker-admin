"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { deleteFact, saveFact } from "@/lib/content-store";
import { translateToUrdu } from "@/lib/translate";
import {
  FACT_CATEGORIES,
  FACT_KINDS,
  type Fact,
  type FactCategory,
  type FactKind,
} from "@/types/content";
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
  kind: FactKind;
  category: FactCategory;
  body_en: string;
  body_ur: string;
};

function emptyFact(): Draft {
  return {
    id: "",
    kind: "did_you_know",
    category: "bible_facts",
    body_en: "",
    body_ur: "",
  };
}

function isKind(value: string): value is FactKind {
  return FACT_KINDS.some((item) => item.value === value);
}

function isCategory(value: string): value is FactCategory {
  return FACT_CATEGORIES.some((item) => item.value === value);
}

function validate(draft: Draft) {
  const errors: string[] = [];
  if (!isKind(draft.kind)) {
    errors.push("Choose Did you know? or Faith Fact.");
  }
  if (!isCategory(draft.category)) {
    errors.push("Choose a topic.");
  }
  if (!draft.body_en.trim() || !draft.body_ur.trim()) {
    errors.push("The fact is required in English and Urdu.");
  }
  return errors;
}

export function FactForm({ fact }: { fact?: Fact }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(fact ?? emptyFact());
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
      const [body] = await translateToUrdu([draft.body_en]);
      setDraft((current) => ({
        ...current,
        body_ur: body || current.body_ur,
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
      await saveFact({
        id: draft.id || crypto.randomUUID(),
        kind: draft.kind,
        category: draft.category,
        body_en: draft.body_en.trim(),
        body_ur: draft.body_ur.trim(),
      });
      router.push("/facts");
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "Could not save."]);
    }
  }

  async function onDelete() {
    if (!fact) {
      return;
    }
    if (!window.confirm("Delete this fact?")) {
      return;
    }
    try {
      await deleteFact(fact.id);
      router.push("/facts");
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "Could not delete."]);
    }
  }

  const title = FACT_KINDS.find((item) => item.value === draft.kind)?.label ?? "Did you know?";

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-4xl">
      <PageHeader
        kicker="Did you know?"
        title={fact ? title : "New fact"}
        description="A heading, a topic, and the fact, in English and Urdu. Topics cover the Bible and the wider Christian faith. The newest upload appears on the phone's Home screen."
      />
      <FormErrors errors={errors} />

      <div className="mt-6 space-y-5 rounded-3xl border border-line bg-white p-5 sm:p-7">
        <TranslateBar busy={translating} error={translateError} onTranslate={translateEnglish} />

        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Heading" hint="Shown above the fact">
            <select
              value={draft.kind}
              onChange={(event) => {
                if (isKind(event.target.value)) {
                  update("kind", event.target.value);
                }
              }}
              className={inputClassName}
            >
              {FACT_KINDS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Topic" hint="Bible and beyond">
            <select
              value={draft.category}
              onChange={(event) => {
                if (isCategory(event.target.value)) {
                  update("category", event.target.value);
                }
              }}
              className={inputClassName}
            >
              {FACT_CATEGORIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Fact" hint="English">
            <textarea
              rows={8}
              value={draft.body_en}
              onChange={(event) => update("body_en", event.target.value)}
              placeholder="Santa was originally remembered as Saint Nicholas, a Christian bishop known for secret gifts."
              className={inputClassName}
            />
          </Field>
          <Field label="Fact" hint="Urdu">
            <textarea
              dir="rtl"
              lang="ur"
              rows={8}
              value={draft.body_ur}
              onChange={(event) => update("body_ur", event.target.value)}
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
          Save fact
        </button>
        <Link href="/facts" className="text-sm font-semibold text-muted">
          Cancel
        </Link>
        {fact ? (
          <button
            type="button"
            onClick={onDelete}
            className="ml-auto text-sm font-semibold text-[#7a3e2e]"
          >
            Delete fact
          </button>
        ) : null}
      </div>
    </form>
  );
}
