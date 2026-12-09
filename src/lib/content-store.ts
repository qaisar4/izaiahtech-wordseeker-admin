"use client";

import { useEffect, useSyncExternalStore } from "react";

import {
  XP_BY_DIFFICULTY,
  type Activity,
  type ContentState,
  type DailyVerse,
  type Difficulty,
  type Fact,
  type FaithSeason,
  type FaithSeasonTopic,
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
  seasons: [],
  seasonTopics: [],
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
    seasons: content.seasons.map((season) => ({
      ...season,
      title_ur: preferYasu(season.title_ur ?? ""),
      description_ur: preferYasu(season.description_ur ?? ""),
      cover_image_url: season.cover_image_url ?? "",
      start_date: String(season.start_date).slice(0, 10),
      end_date: String(season.end_date).slice(0, 10),
      display_priority: Number.isFinite(season.display_priority) ? Math.max(0, season.display_priority) : 0,
    })),
    seasonTopics: content.seasonTopics.map((topic) => ({
      ...topic,
      title_ur: preferYasu(topic.title_ur ?? ""),
      description_ur: preferYasu(topic.description_ur ?? ""),
      content_ur: preferYasu(topic.content_ur ?? ""),
      image_url: topic.image_url ?? "",
      display_order: topic.display_order ?? 0,
    })),
  };
}

function missingTable(error: { message: string; code?: string }) {
  return error.code === "PGRST205" || error.message.includes("schema cache");
}

async function readContent(): Promise<{ content: ContentState; notice: string | null }> {
  const supabase = createClient();
  const [activities, questions, options, verses, prayers, facts, seasons, seasonTopics] = await Promise.all([
    supabase.from("activities").select("*").order("created_at", { ascending: false }),
    supabase.from("questions").select("*").order("created_at", { ascending: true }),
    supabase.from("question_options").select("*").order("sort_order", { ascending: true }),
    supabase.from("daily_verses").select("*").order("verse_date", { ascending: false }),
    supabase.from("prayers").select("*").order("created_at", { ascending: false }),
    supabase.from("facts").select("*").order("created_at", { ascending: false }),
    supabase.from("faith_seasons").select("*").order("start_date", { ascending: false }),
    supabase.from("faith_season_content").select("*").order("display_order", { ascending: true }),
  ]);
  const error = activities.error || questions.error || options.error || verses.error || prayers.error;
  if (error) {
    throw failure(error, "Could not load content.");
  }
  let factRows: Fact[] = [];
  let seasonRows: FaithSeason[] = [];
  let topicRows: FaithSeasonTopic[] = [];
  const notices: string[] = [];
  if (facts.error) {
    if (missingTable(facts.error)) {
      notices.push("Did you know? is not in Supabase yet. Run supabase/facts.sql in the SQL editor, then reload.");
    } else {
      throw failure(facts.error, "Could not load facts.");
    }
  } else {
    factRows = (facts.data ?? []) as Fact[];
  }
  if (seasons.error || seasonTopics.error) {
    const seasonError = seasons.error ?? seasonTopics.error;
    if (seasonError && missingTable(seasonError)) {
      notices.push("Faith Seasons is not in Supabase yet. Run supabase/faith_seasons.sql in the SQL editor, then reload.");
    } else if (seasonError) {
      throw failure(seasonError, "Could not load Faith Seasons.");
    }
  } else {
    seasonRows = (seasons.data ?? []) as FaithSeason[];
    topicRows = (seasonTopics.data ?? []) as FaithSeasonTopic[];
  }
  return {
    content: normalizeContent({
      activities: (activities.data ?? []) as Activity[],
      questions: (questions.data ?? []) as Question[],
      options: (options.data ?? []) as QuestionOption[],
      verses: (verses.data ?? []) as DailyVerse[],
      prayers: (prayers.data ?? []) as Prayer[],
      facts: factRows,
      seasons: seasonRows,
      seasonTopics: topicRows,
    }),
    notice: notices.length > 0 ? notices.join(" ") : null,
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
    let cleanupNotice: string | null = null;
    try {
      const cleared = await clearStoredTopicImages(content.seasonTopics, content.seasons);
      if (cleared) {
        loaded = await readContent();
        content = loaded.content;
      }
    } catch (error) {
      cleanupNotice = error instanceof Error ? error.message : "Could not remove old topic images.";
    }
    const notice = [loaded.notice, cleanupNotice].filter(Boolean).join(" ");
    library = { loaded: true, error: null, notice: notice || null, content };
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
    seasons: snapshot.content.seasons,
    seasonTopics: snapshot.content.seasonTopics,
    notice: snapshot.notice,
  };
}

export async function saveActivity(activity: Activity) {
  const { error } = await createClient()
    .from("activities")
    .upsert({
      ...activity,
      title_ur: preferYasu(activity.title_ur),
      description_ur: preferYasu(activity.description_ur),
    });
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
  const { error } = await createClient()
    .from("daily_verses")
    .upsert({
      ...verse,
      reference_ur: preferYasu(verse.reference_ur),
      verse_ur: preferYasu(verse.verse_ur),
      explanation_ur: preferYasu(verse.explanation_ur),
    });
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
  const { error } = await supabase.from("questions").upsert({
    ...question,
    question_text_ur: preferYasu(question.question_text_ur),
    passage_ur: preferYasu(question.passage_ur),
    explanation_ur: preferYasu(question.explanation_ur),
  });
  if (error) {
    throw failure(error, "Could not save the question.");
  }
  const ranked = options.map((option, index) => ({
    ...option,
    option_text_ur: preferYasu(option.option_text_ur),
    sort_order: index,
  }));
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
  const { error } = await createClient()
    .from("prayers")
    .upsert({
      ...prayer,
      category_ur: preferYasu(prayer.category_ur),
      prayer_ur: preferYasu(prayer.prayer_ur),
    });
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
  const { error } = await createClient()
    .from("facts")
    .upsert({ ...fact, body_ur: preferYasu(fact.body_ur) });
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

const SEASON_BUCKET = "faith-seasons";

function topicImagePath(url: string) {
  const marker = `/${SEASON_BUCKET}/`;
  const start = url.indexOf(marker);
  if (start < 0) {
    return "";
  }
  const path = url.slice(start + marker.length).split("?")[0];
  if (!path || path.includes("/")) {
    return "";
  }
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

async function removeTopicImages(urls: string[], keepUrl: string | string[] = "") {
  const keepList = Array.isArray(keepUrl) ? keepUrl : [keepUrl];
  const keep = new Set(keepList.map(topicImagePath).filter(Boolean));
  const paths = [...new Set(urls.map(topicImagePath).filter((path) => path && !keep.has(path)))];
  if (paths.length === 0) {
    return;
  }
  const { error } = await createClient().storage.from(SEASON_BUCKET).remove(paths);
  if (error) {
    throw new Error(error.message);
  }
}

async function clearStoredTopicImages(topics: FaithSeasonTopic[], seasons: FaithSeason[]) {
  const stored = topics.filter((topic) => topic.image_url.trim());
  if (stored.length === 0) {
    return false;
  }
  await removeTopicImages(
    stored.map((topic) => topic.image_url),
    seasons.map((season) => season.cover_image_url),
  );
  const { error } = await createClient()
    .from("faith_season_content")
    .update({ image_url: "" })
    .in(
      "id",
      stored.map((topic) => topic.id),
    );
  if (error) {
    throw failure(error, "Could not clear topic images.");
  }
  return true;
}

export async function uploadSeasonImage(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${crypto.randomUUID()}.${extension}`;
  const supabase = createClient();
  const { error } = await supabase.storage.from(SEASON_BUCKET).upload(path, file, {
    cacheControl: "3600",
    contentType: file.type || undefined,
    upsert: false,
  });
  if (error) {
    const missing = /bucket/i.test(error.message);
    throw new Error(
      missing
        ? "The faith-seasons storage bucket is missing. Run supabase/faith_seasons.sql in the SQL editor, then try again."
        : error.message,
    );
  }
  return supabase.storage.from(SEASON_BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function saveSeason(
  season: Omit<FaithSeason, "created_at" | "updated_at">,
  topics: Array<Omit<FaithSeasonTopic, "created_at" | "updated_at">>,
) {
  const supabase = createClient();
  const { data: previousTopics, error: previousError } = await supabase
    .from("faith_season_content")
    .select("image_url")
    .eq("season_id", season.id);
  if (previousError) {
    throw failure(previousError, "Could not save the season topics.");
  }
  await removeTopicImages(
    (previousTopics ?? []).map((topic) => topic.image_url ?? ""),
    season.cover_image_url,
  );
  const { error } = await supabase.from("faith_seasons").upsert({
    ...season,
    title_ur: preferYasu(season.title_ur),
    description_ur: preferYasu(season.description_ur),
  });
  if (error) {
    throw failure(error, "Could not save the season.");
  }
  const ranked = topics.map((topic, index) => ({
    ...topic,
    season_id: season.id,
    title_ur: preferYasu(topic.title_ur),
    description_ur: preferYasu(topic.description_ur),
    content_ur: preferYasu(topic.content_ur),
    display_order: index,
  }));
  if (ranked.length > 0) {
    const { error: topicError } = await supabase.from("faith_season_content").upsert(ranked);
    if (topicError) {
      throw failure(topicError, "Could not save the season topics.");
    }
  }
  const { data: existing, error: readError } = await supabase
    .from("faith_season_content")
    .select("id")
    .eq("season_id", season.id);
  if (readError) {
    throw failure(readError, "Could not save the season topics.");
  }
  const keep = new Set(ranked.map((topic) => topic.id));
  const remove = (existing ?? []).map((topic) => topic.id).filter((id) => !keep.has(id));
  if (remove.length > 0) {
    const { error: deleteError } = await supabase.from("faith_season_content").delete().in("id", remove);
    if (deleteError) {
      throw failure(deleteError, "Could not save the season topics.");
    }
  }
  await reload();
}

export async function deleteSeason(id: string) {
  const supabase = createClient();
  const [topics, season] = await Promise.all([
    supabase.from("faith_season_content").select("image_url").eq("season_id", id),
    supabase.from("faith_seasons").select("cover_image_url").eq("id", id).maybeSingle(),
  ]);
  if (topics.error) {
    throw failure(topics.error, "Could not delete the season.");
  }
  if (season.error) {
    throw failure(season.error, "Could not delete the season.");
  }
  await removeTopicImages(
    (topics.data ?? []).map((topic) => topic.image_url ?? ""),
    season.data?.cover_image_url ?? "",
  );
  const { error } = await supabase.from("faith_seasons").delete().eq("id", id);
  if (error) {
    throw failure(error, "Could not delete the season.");
  }
  await reload();
}
