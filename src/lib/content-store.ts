"use client";

import { useEffect, useSyncExternalStore } from "react";

import {
  XP_BY_DIFFICULTY,
  type Activity,
  type ContentState,
  type DailyVerse,
  type Difficulty,
  type Fact,
  type Prayer,
  type Question,
  type QuestionOption,
} from "@/types/content";

import { seedIfEmpty, seedPrayersIfEmpty } from "./seed-remote";
import { createClient } from "./supabase/client";
import { preferYasu } from "./yasu";

const LOCAL_KEY = "wordseeker-admin-content-v1";
const MIGRATED_KEY = "wordseeker-admin-supabase-migrated";

const emptyContent: ContentState = {
  activities: [],
  questions: [],
  options: [],
  verses: [],
  prayers: [],
  facts: [],
};

type Library = {
  loaded: boolean;
  error: string | null;
  notice: string | null;
  content: ContentState;
};

const initialLibrary: Library = { loaded: false, error: null, notice: null, content: emptyContent };
let library = initialLibrary;
let request: Promise<void> | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function isDifficulty(value: string): value is Difficulty {
  return value === "easy" || value === "medium" || value === "hard";
}

function failure(error: { message: string; code?: string } | null, fallback: string) {
  if (error?.code === "PGRST205" || error?.message?.includes("schema cache")) {
    return new Error(
      "Supabase does not have the content tables yet. Run supabase/content.sql in the SQL editor, then reload.",
    );
  }
  return new Error(error?.message || fallback);
}

function normalizeQuestion(question: Question): Question {
  const difficulty = isDifficulty(question.difficulty) ? question.difficulty : "easy";
  const xp = question.xp_value;
  return {
    ...question,
    difficulty,
    passage_en: question.passage_en ?? "",
    passage_ur: preferYasu(question.passage_ur ?? ""),
    question_text_ur: preferYasu(question.question_text_ur ?? ""),
    explanation_ur: preferYasu(question.explanation_ur ?? ""),
    xp_value: typeof xp === "number" && Number.isFinite(xp) ? Math.max(0, Math.round(xp)) : XP_BY_DIFFICULTY[difficulty],
  };
}

function publishedActivity(activity: Activity) {
  if (activity.title_en.trim() !== "Teachings of Jesus") {
    return activity;
  }
  return {
    ...activity,
    title_en: "Teaching of Bible",
    title_ur: "بائبل کی تعلیم",
  };
}

function normalizeContent(content: ContentState): ContentState {
  return {
    activities: content.activities.map((activity) => {
      const titled = publishedActivity(activity);
      return {
        ...titled,
        title_ur: preferYasu(titled.title_ur),
        description_ur: preferYasu(activity.description_ur),
      };
    }),
    questions: content.questions.map((question) => normalizeQuestion(question)),
    options: content.options
      .map((option) => ({
        ...option,
        option_text_ur: preferYasu(option.option_text_ur),
        sort_order: option.sort_order ?? 0,
      }))
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
    verses: content.verses.map((verse) => ({
      ...verse,
      verse_date: String(verse.verse_date).slice(0, 10),
      reference_ur: preferYasu(verse.reference_ur ?? ""),
      verse_ur: preferYasu(verse.verse_ur ?? ""),
      explanation_ur: preferYasu(verse.explanation_ur ?? ""),
    })),
    prayers: content.prayers.map((prayer) => ({
      ...prayer,
      category_ur: preferYasu(prayer.category_ur ?? ""),
      prayer_ur: preferYasu(prayer.prayer_ur ?? ""),
    })),
    facts: content.facts.map((fact) => ({
      ...fact,
      body_ur: preferYasu(fact.body_ur ?? ""),
    })),
  };
}

function missingTable(error: { message: string; code?: string }) {
  return error.code === "PGRST205" || error.message.includes("schema cache");
}

async function readContent(): Promise<{ content: ContentState; notice: string | null }> {
  const supabase = createClient();
  const [activities, questions, options, verses, prayers, facts] = await Promise.all([
    supabase.from("activities").select("*").order("created_at", { ascending: false }),
    supabase.from("questions").select("*").order("created_at", { ascending: true }),
    supabase.from("question_options").select("*").order("sort_order", { ascending: true }),
    supabase.from("daily_verses").select("*").order("verse_date", { ascending: false }),
    supabase.from("prayers").select("*").order("created_at", { ascending: false }),
    supabase.from("facts").select("*").order("created_at", { ascending: false }),
  ]);
  const error = activities.error || questions.error || options.error || verses.error || prayers.error;
  if (error) {
    throw failure(error, "Could not load content.");
  }
  let factRows: Fact[] = [];
  let notice: string | null = null;
  if (facts.error) {
    if (missingTable(facts.error)) {
      notice =
        "Did you know? is not in Supabase yet. Run supabase/facts.sql in the SQL editor, then reload.";
    } else {
      throw failure(facts.error, "Could not load facts.");
    }
  } else {
    factRows = (facts.data ?? []) as Fact[];
  }
  return {
    content: normalizeContent({
      activities: (activities.data ?? []) as Activity[],
      questions: (questions.data ?? []) as Question[],
      options: (options.data ?? []) as QuestionOption[],
      verses: (verses.data ?? []) as DailyVerse[],
      prayers: (prayers.data ?? []) as Prayer[],
      facts: factRows,
    }),
    notice,
  };
}

function optionOrder(options: QuestionOption[]) {
  const nextIndex = new Map<string, number>();
  return options.map((option) => {
    const sortOrder = nextIndex.get(option.question_id) ?? option.sort_order ?? 0;
    nextIndex.set(option.question_id, sortOrder + 1);
    return { ...option, sort_order: sortOrder };
  });
}

async function importBrowserLibrary() {
  const raw = localStorage.getItem(LOCAL_KEY);
  if (!raw) {
    return false;
  }
  const parsed = JSON.parse(raw) as Partial<ContentState>;
  const activities = Array.isArray(parsed.activities) ? parsed.activities : [];
  const questions = Array.isArray(parsed.questions) ? parsed.questions : [];
  const options = Array.isArray(parsed.options) ? parsed.options : [];
  const verses = Array.isArray(parsed.verses) ? parsed.verses : [];
  if (activities.length + questions.length + verses.length === 0) {
    return false;
  }
  const supabase = createClient();
  const steps: [string, unknown[]][] = [
    ["activities", activities],
    ["questions", questions],
    ["question_options", optionOrder(options)],
    ["daily_verses", verses],
  ];
  for (const [table, rows] of steps) {
    if (rows.length === 0) {
      continue;
    }
    const { error } = await supabase.from(table).upsert(rows);
    if (error) {
      throw failure(error, "Could not move the saved browser content into Supabase.");
    }
  }
  return true;
}

async function reload() {
  try {
    let loaded = await readContent();
    let content = loaded.content;
    const empty = content.activities.length === 0 && content.verses.length === 0 && content.prayers.length === 0;
    if (empty && !localStorage.getItem(MIGRATED_KEY)) {
      const imported = await importBrowserLibrary();
      if (!imported) {
        await seedIfEmpty(createClient());
      } else {
        await seedPrayersIfEmpty(createClient());
      }
      localStorage.setItem(MIGRATED_KEY, "1");
      loaded = await readContent();
      content = loaded.content;
    }
    library = { loaded: true, error: null, notice: loaded.notice, content };
  } catch (error) {
    library = {
      loaded: true,
      error: error instanceof Error ? error.message : "Could not load content.",
      notice: library.notice,
      content: library.content,
    };
  }
  notify();
}

export function loadContent() {
  if (!request) {
    request = reload().finally(() => {
      request = null;
    });
  }
  return request;
}

export function useContent() {
  const snapshot = useSyncExternalStore(subscribe, () => library, () => initialLibrary);

  useEffect(() => {
    void loadContent();
  }, []);

  return {
    loaded: snapshot.loaded,
    error: snapshot.error,
    activities: snapshot.content.activities,
    questions: snapshot.content.questions,
    options: snapshot.content.options,
    verses: snapshot.content.verses,
    prayers: snapshot.content.prayers,
    facts: snapshot.content.facts,
    notice: snapshot.notice,
  };
}

export async function saveActivity(activity: Activity) {
  const { error } = await createClient().from("activities").upsert(activity);
  if (error) {
    throw failure(error, "Could not save the activity.");
  }
  await reload();
}

export async function deleteActivity(id: string) {
  const { error } = await createClient().from("activities").delete().eq("id", id);
  if (error) {
    throw failure(error, "Could not delete the activity.");
  }
  await reload();
}

export async function saveVerse(verse: DailyVerse) {
  const { error } = await createClient().from("daily_verses").upsert(verse);
  if (error) {
    throw failure(error, "Could not save the verse.");
  }
  await reload();
}

export async function deleteVerse(id: string) {
  const { error } = await createClient().from("daily_verses").delete().eq("id", id);
  if (error) {
    throw failure(error, "Could not delete the verse.");
  }
  await reload();
}

export async function saveQuestion(question: Question, options: QuestionOption[]) {
  const supabase = createClient();
  const { error } = await supabase.from("questions").upsert(question);
  if (error) {
    throw failure(error, "Could not save the question.");
  }
  const ranked = options.map((option, index) => ({ ...option, sort_order: index }));
  const { error: optionError } = await supabase.from("question_options").upsert(ranked);
  if (optionError) {
    throw failure(optionError, "Could not save the options.");
  }
  const { data: existing, error: readError } = await supabase
    .from("question_options")
    .select("id")
    .eq("question_id", question.id);
  if (readError) {
    throw failure(readError, "Could not save the options.");
  }
  const keep = new Set(ranked.map((option) => option.id));
  const remove = (existing ?? []).map((option) => option.id).filter((id) => !keep.has(id));
  if (remove.length > 0) {
    const { error: deleteError } = await supabase.from("question_options").delete().in("id", remove);
    if (deleteError) {
      throw failure(deleteError, "Could not save the options.");
    }
  }
  await reload();
}

export async function deleteQuestion(id: string) {
  const { error } = await createClient().from("questions").delete().eq("id", id);
  if (error) {
    throw failure(error, "Could not delete the question.");
  }
  await reload();
}

export async function savePrayer(prayer: Pick<Prayer, "id" | "category_en" | "category_ur" | "prayer_en" | "prayer_ur">) {
  const { error } = await createClient().from("prayers").upsert(prayer);
  if (error) {
    throw failure(error, "Could not save the prayer.");
  }
  await reload();
}

export async function deletePrayer(id: string) {
  const { error } = await createClient().from("prayers").delete().eq("id", id);
  if (error) {
    throw failure(error, "Could not delete the prayer.");
  }
  await reload();
}

export async function saveFact(
  fact: Pick<Fact, "id" | "kind" | "category" | "body_en" | "body_ur">,
) {
  const { error } = await createClient().from("facts").upsert(fact);
  if (error) {
    throw failure(error, "Could not save the fact.");
  }
  await reload();
}

export async function deleteFact(id: string) {
  const { error } = await createClient().from("facts").delete().eq("id", id);
  if (error) {
    throw failure(error, "Could not delete the fact.");
  }
  await reload();
}
