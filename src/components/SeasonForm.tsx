"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { deleteSeason, saveSeason, uploadSeasonImage } from "@/lib/content-store";
import { todayISO } from "@/lib/dates";
import { FAITH_SEASON_TITLES, faithSeasonTitle } from "@/lib/faith-season-titles";
import { translateToUrdu } from "@/lib/translate";
import type { FaithSeason, FaithSeasonTopic } from "@/types/content";
import {
  Field,
  FormErrors,
  PageHeader,
  TranslateBar,
  inputClassName,
  urduInputClassName,
} from "@/components/ui";

type TopicDraft = {
  id: string;
  title_en: string;
  title_ur: string;
  description_en: string;
  description_ur: string;
  content_en: string;
  content_ur: string;
  is_published: boolean;
};

type Draft = {
  id: string;
  title_en: string;
  title_ur: string;
  description_en: string;
  description_ur: string;
  cover_image_url: string;
  start_date: string;
  end_date: string;
  is_enabled: boolean;
  is_published: boolean;
  is_featured: boolean;
  display_priority: string;
  topics: TopicDraft[];
};

function emptyTopic(): TopicDraft {
  return {
    id: crypto.randomUUID(),
    title_en: "",
    title_ur: "",
    description_en: "",
    description_ur: "",
    content_en: "",
    content_ur: "",
    is_published: true,
  };
}

function emptySeason(): Draft {
  const today = todayISO();
  return {
    id: "",
    title_en: "",
    title_ur: "",
    description_en: "",
    description_ur: "",
    cover_image_url: "",
    start_date: today,
    end_date: today,
    is_enabled: true,
    is_published: false,
    is_featured: false,
    display_priority: "0",
    topics: [],
  };
}

function fromSeason(season: FaithSeason, topics: FaithSeasonTopic[]): Draft {
  return {
    id: season.id,
    title_en: season.title_en,
    title_ur: season.title_ur,
    description_en: season.description_en,
    description_ur: season.description_ur,
    cover_image_url: season.cover_image_url,
    start_date: season.start_date,
    end_date: season.end_date,
    is_enabled: season.is_enabled,
    is_published: season.is_published,
    is_featured: season.is_featured,
    display_priority: String(season.display_priority),
    topics: topics
      .filter((topic) => topic.season_id === season.id)
      .sort((left, right) => left.display_order - right.display_order)
      .map((topic) => ({
        id: topic.id,
        title_en: topic.title_en,
        title_ur: topic.title_ur,
        description_en: topic.description_en,
        description_ur: topic.description_ur,
        content_en: topic.content_en,
        content_ur: topic.content_ur,
        is_published: topic.is_published,
      })),
  };
}

function validate(draft: Draft) {
  const errors: string[] = [];
  if (!draft.title_en.trim() || !draft.title_ur.trim()) {
    errors.push("The title is required in English and Urdu.");
  }
  if (!draft.description_en.trim() || !draft.description_ur.trim()) {
    errors.push("The description is required in English and Urdu.");
  }
  if (!draft.start_date || !draft.end_date) {
    errors.push("Start and end dates are required.");
  } else if (draft.end_date < draft.start_date) {
    errors.push("The end date must be on or after the start date.");
  }
  const priority = Number(draft.display_priority);
  if (!Number.isFinite(priority) || priority < 0) {
    errors.push("Priority must be 0 or higher.");
  }
  draft.topics.forEach((topic, index) => {
    if (!topic.title_en.trim() || !topic.title_ur.trim()) {
      errors.push(`Topic ${index + 1} needs a title in English and Urdu.`);
    }
  });
  return errors;
}

export function SeasonForm({
  season,
  topics = [],
}: {
  season?: FaithSeason;
  topics?: FaithSeasonTopic[];
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(season ? fromSeason(season, topics) : emptySeason());
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState(season?.cover_image_url ?? "");
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState("");
  const [translatingTopicId, setTranslatingTopicId] = useState<string | null>(null);
  const [topicTranslateError, setTopicTranslateError] = useState<{ id: string; message: string } | null>(null);

  useEffect(() => {
    if (!coverFile) {
      return;
    }
    const url = URL.createObjectURL(coverFile);
    setCoverPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [coverFile]);

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function updateTopic(id: string, patch: Partial<TopicDraft>) {
    setDraft((current) => ({
      ...current,
      topics: current.topics.map((topic) => (topic.id === id ? { ...topic, ...patch } : topic)),
    }));
  }

  function moveTopic(index: number, direction: -1 | 1) {
    setDraft((current) => {
      const next = current.topics.slice();
      const target = index + direction;
      if (target < 0 || target >= next.length) {
        return current;
      }
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return { ...current, topics: next };
    });
  }

  async function translateEnglish() {
    setTranslating(true);
    setTranslateError("");
    try {
      const source = [
        draft.description_en,
        ...draft.topics.flatMap((topic) => [topic.title_en, topic.description_en, topic.content_en]),
      ];
      const translated = await translateToUrdu(source);
      setDraft((current) => {
        const topics = current.topics.map((topic, index) => {
          const offset = 1 + index * 3;
          return {
            ...topic,
            title_ur: translated[offset] || topic.title_ur,
            description_ur: translated[offset + 1] || topic.description_ur,
            content_ur: translated[offset + 2] || topic.content_ur,
          };
        });
        return {
          ...current,
          title_ur: faithSeasonTitle(current.title_en)?.ur || current.title_ur,
          description_ur: translated[0] || current.description_ur,
          topics,
        };
      });
    } catch (error) {
      setTranslateError(error instanceof Error ? error.message : "Could not translate right now.");
    } finally {
      setTranslating(false);
    }
  }

  async function translateTopic(topic: TopicDraft) {
    setTranslatingTopicId(topic.id);
    setTopicTranslateError(null);
    try {
      const [title, description, content] = await translateToUrdu([
        topic.title_en,
        topic.description_en,
        topic.content_en,
      ]);
      updateTopic(topic.id, {
        title_ur: title || topic.title_ur,
        description_ur: description || topic.description_ur,
        content_ur: content || topic.content_ur,
      });
    } catch (error) {
      setTopicTranslateError({
        id: topic.id,
        message: error instanceof Error ? error.message : "Could not translate right now.",
      });
    } finally {
      setTranslatingTopicId(null);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors = validate(draft);
    setErrors(nextErrors);
    if (nextErrors.length > 0) {
      return;
    }
    setSaving(true);
    try {
      const id = draft.id || crypto.randomUUID();
      const cover = coverFile ? await uploadSeasonImage(coverFile) : draft.cover_image_url.trim();
      const topics: Array<Omit<FaithSeasonTopic, "created_at" | "updated_at">> = draft.topics.map((topic) => ({
        id: topic.id,
        season_id: id,
        title_en: topic.title_en.trim(),
        title_ur: topic.title_ur.trim(),
        description_en: topic.description_en.trim(),
        description_ur: topic.description_ur.trim(),
        content_en: topic.content_en.trim(),
        content_ur: topic.content_ur.trim(),
        image_url: "",
        display_order: 0,
        is_published: topic.is_published,
      }));
      await saveSeason(
        {
          id,
          title_en: draft.title_en.trim(),
          title_ur: draft.title_ur.trim(),
          description_en: draft.description_en.trim(),
          description_ur: draft.description_ur.trim(),
          cover_image_url: cover,
          start_date: draft.start_date,
          end_date: draft.end_date,
          is_enabled: draft.is_enabled,
          is_published: draft.is_published,
          is_featured: draft.is_featured,
          display_priority: Math.max(0, Math.round(Number(draft.display_priority) || 0)),
        },
        topics,
      );
      router.push("/seasons");
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "Could not save."]);
      setSaving(false);
    }
  }

  async function onDelete() {
    if (!season) {
      return;
    }
    if (!window.confirm("Delete this Faith Season and its topics?")) {
      return;
    }
    try {
      await deleteSeason(season.id);
      router.push("/seasons");
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "Could not delete."]);
    }
  }

  const explore = draft.title_en.trim() ? `Explore ${draft.title_en.trim()}` : "Explore";
  const titleChoices = FAITH_SEASON_TITLES.some((season) => season.en === draft.title_en)
    ? FAITH_SEASON_TITLES
    : draft.title_en.trim()
      ? [{ en: draft.title_en, ur: draft.title_ur }, ...FAITH_SEASON_TITLES]
      : FAITH_SEASON_TITLES;

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-4xl">
      <PageHeader
        kicker="Faith Seasons"
        title={season ? draft.title_en || "Edit season" : "New season"}
        description="Save a draft without publishing it. The phone shows one enabled, published season whose dates include today. Featured seasons are chosen first, then the higher priority."
      />
      <FormErrors errors={errors} />

      <div className="mt-6 space-y-5 rounded-3xl border border-line bg-white p-5 sm:p-7">
        <TranslateBar busy={translating} error={translateError} onTranslate={translateEnglish} />
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Title" hint="Choose a season">
            <select
              value={draft.title_en}
              onChange={(event) => {
                const next = event.target.value;
                const title = titleChoices.find((season) => season.en === next);
                setDraft((current) => ({
                  ...current,
                  title_en: next,
                  title_ur: title?.ur ?? "",
                }));
              }}
              className={inputClassName}
            >
              <option value="">Choose a season</option>
              {titleChoices.map((season) => (
                <option key={season.en} value={season.en}>
                  {season.en}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Title" hint="Urdu, filled from the list">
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
          <Field label="Start date">
            <input
              type="date"
              value={draft.start_date}
              onChange={(event) => update("start_date", event.target.value)}
              className={inputClassName}
            />
          </Field>
          <Field label="End date">
            <input
              type="date"
              value={draft.end_date}
              onChange={(event) => update("end_date", event.target.value)}
              className={inputClassName}
            />
          </Field>
          <Field label="Priority" hint="0 or higher. Higher numbers win">
            <input
              type="number"
              min={0}
              step={1}
              value={draft.display_priority}
              onChange={(event) => {
                const next = event.target.value;
                if (next === "") {
                  update("display_priority", "");
                  return;
                }
                const value = Number(next);
                if (!Number.isFinite(value)) {
                  return;
                }
                update("display_priority", String(Math.max(0, Math.trunc(value))));
              }}
              onBlur={() => {
                const value = Number(draft.display_priority);
                update("display_priority", String(Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0));
              }}
              className={inputClassName}
            />
          </Field>
          <Field label="Cover image" hint="Optional">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(event) => setCoverFile(event.target.files?.[0] ?? null)}
              className="block w-full text-sm text-muted"
            />
          </Field>
        </div>
        <div className="flex flex-wrap gap-4">
          <Toggle
            label="Enabled"
            hint="Off hides the season even during its dates."
            checked={draft.is_enabled}
            onChange={(value) => update("is_enabled", value)}
          />
          <Toggle
            label="Published"
            hint="Off keeps this as a draft."
            checked={draft.is_published}
            onChange={(value) => update("is_published", value)}
          />
          <Toggle
            label="Featured"
            hint="Chosen ahead of other overlapping seasons."
            checked={draft.is_featured}
            onChange={(value) => update("is_featured", value)}
          />
        </div>
      </div>

      <section className="mt-6 rounded-3xl border border-line bg-white p-5 sm:p-7">
        <h2 className="font-serif text-2xl text-ink">Preview</h2>
        <p className="mt-1 text-sm text-muted">This is the card the phone shows when this season is the active one.</p>
        <article className="mt-4 max-w-sm overflow-hidden rounded-3xl border border-line bg-[#FBF6EE]">
          {coverPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={coverPreview} alt="" className="h-40 w-full object-cover" />
          ) : (
            <div className="h-40 bg-[#F8EBD2]" />
          )}
          <div className="space-y-2 p-4">
            <h3 className="font-serif text-xl text-ink">{draft.title_en.trim() || "Season title"}</h3>
            <p className="text-sm text-[#8A7B68]">{draft.description_en.trim() || "Short description"}</p>
            <p className="inline-flex rounded-full bg-[#E6A117] px-4 py-2 text-sm font-semibold text-white">{explore}</p>
          </div>
        </article>
      </section>

      <section className="mt-6 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl text-ink">Topics</h2>
            <p className="mt-1 text-sm text-muted">These appear on the season screen, in this order. Unpublished topics stay hidden on the phone. Every topic uses the same picture already in the app.</p>
          </div>
          <button
            type="button"
            onClick={() => update("topics", [...draft.topics, emptyTopic()])}
            className="inline-flex h-10 items-center rounded-full border border-ink px-4 text-sm font-semibold text-ink"
          >
            Add topic
          </button>
        </div>
        {draft.topics.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-sm text-muted">No topics yet.</p>
        ) : null}
        {draft.topics.map((topic, index) => (
          <div key={topic.id} className="space-y-4 rounded-3xl border border-line bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-ink">Topic {index + 1}</p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void translateTopic(topic)}
                  disabled={translating || translatingTopicId !== null}
                  className="inline-flex h-9 items-center rounded-full border border-ink px-3 text-sm font-semibold text-ink disabled:opacity-60"
                >
                  {translatingTopicId === topic.id ? "Translating…" : "Translate to Urdu"}
                </button>
                <button type="button" onClick={() => moveTopic(index, -1)} className="text-sm font-semibold text-muted">
                  Move up
                </button>
                <button type="button" onClick={() => moveTopic(index, 1)} className="text-sm font-semibold text-muted">
                  Move down
                </button>
                <button
                  type="button"
                  onClick={() => update("topics", draft.topics.filter((item) => item.id !== topic.id))}
                  className="text-sm font-semibold text-[#7a3e2e]"
                >
                  Remove
                </button>
              </div>
            </div>
            {topicTranslateError?.id === topic.id ? (
              <p className="text-sm text-[#7a3e2e]">{topicTranslateError.message}</p>
            ) : null}
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Title" hint="English">
                <input
                  value={topic.title_en}
                  onChange={(event) => updateTopic(topic.id, { title_en: event.target.value })}
                  className={inputClassName}
                />
              </Field>
              <Field label="Title" hint="Urdu">
                <input
                  dir="rtl"
                  lang="ur"
                  value={topic.title_ur}
                  onChange={(event) => updateTopic(topic.id, { title_ur: event.target.value })}
                  className={urduInputClassName}
                />
              </Field>
              <Field label="Description" hint="English">
                <textarea
                  rows={3}
                  value={topic.description_en}
                  onChange={(event) => updateTopic(topic.id, { description_en: event.target.value })}
                  className={inputClassName}
                />
              </Field>
              <Field label="Description" hint="Urdu">
                <textarea
                  dir="rtl"
                  lang="ur"
                  rows={3}
                  value={topic.description_ur}
                  onChange={(event) => updateTopic(topic.id, { description_ur: event.target.value })}
                  className={urduInputClassName}
                />
              </Field>
              <Field label="Content" hint="English">
                <textarea
                  rows={5}
                  value={topic.content_en}
                  onChange={(event) => updateTopic(topic.id, { content_en: event.target.value })}
                  className={inputClassName}
                />
              </Field>
              <Field label="Content" hint="Urdu">
                <textarea
                  dir="rtl"
                  lang="ur"
                  rows={5}
                  value={topic.content_ur}
                  onChange={(event) => updateTopic(topic.id, { content_ur: event.target.value })}
                  className={urduInputClassName}
                />
              </Field>
            </div>
            <Toggle
              label="Published"
              checked={topic.is_published}
              onChange={(value) => updateTopic(topic.id, { is_published: value })}
            />
          </div>
        ))}
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save season"}
        </button>
        <Link href="/seasons" className="text-sm font-semibold text-muted">
          Cancel
        </Link>
        {season ? (
          <button type="button" onClick={onDelete} className="ml-auto text-sm font-semibold text-[#7a3e2e]">
            Delete season
          </button>
        ) : null}
      </div>
    </form>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex min-w-40 items-start gap-2 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1"
      />
      <span>
        <span className="block font-semibold text-ink">{label}</span>
        {hint ? <span className="block text-xs text-muted">{hint}</span> : null}
      </span>
    </label>
  );
}
