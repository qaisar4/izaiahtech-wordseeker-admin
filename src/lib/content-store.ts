"use client";

import { useEffect, useSyncExternalStore } from "react";

import {
  XP_BY_DIFFICULTY,
  type Activity,
  type ContentState,
  type DailyVerse,
  type Difficulty,
  type Question,
  type QuestionOption,
} from "@/types/content";

import { seedContent } from "./seed";
import { preferYasu } from "./yasu";

const STORAGE_KEY = "wordseeker-admin-content-v1";
const SEED_FLAG = "wordseeker-admin-seeded-v1";
const VERSE_SEED_FLAG = "wordseeker-admin-verses-seeded-v1";

const emptyContent: ContentState = {
  activities: [],
  questions: [],
  options: [],
  verses: [],
};

type Library = {
  loaded: boolean;
  content: ContentState;
};

const initialLibrary: Library = { loaded: false, content: emptyContent };
let library = initialLibrary;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

function isDifficulty(value: string): value is Difficulty {
  return value === "easy" || value === "medium" || value === "hard";
}

function normalizeQuestion(question: Question): Question {
  const difficulty = isDifficulty(question.difficulty) ? question.difficulty : "easy";
  const xp = question.xp_value;
  return {
    ...question,
    difficulty,
    passage_en: question.passage_en ?? "",
    passage_ur: question.passage_ur ?? "",
    xp_value: typeof xp === "number" && Number.isFinite(xp) ? Math.max(0, Math.round(xp)) : XP_BY_DIFFICULTY[difficulty],
  };
}

function isVerseDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function normalizeVerse(verse: DailyVerse): DailyVerse | null {
  if (!verse || typeof verse.id !== "string" || !isVerseDate(verse.verse_date ?? "")) {
    return null;
  }
  return {
    ...verse,
    reference_en: verse.reference_en ?? "",
    reference_ur: preferYasu(verse.reference_ur ?? ""),
    verse_en: verse.verse_en ?? "",
    verse_ur: preferYasu(verse.verse_ur ?? ""),
    explanation_en: verse.explanation_en ?? "",
    explanation_ur: preferYasu(verse.explanation_ur ?? ""),
    is_active: Boolean(verse.is_active),
  };
}

function normalizeContent(content: ContentState): ContentState {
  return {
    activities: content.activities.map((activity) => ({
      ...activity,
      title_ur: preferYasu(activity.title_ur),
      description_ur: preferYasu(activity.description_ur),
    })),
    questions: content.questions.map((question) => {
      const normalized = normalizeQuestion(question);
      return {
        ...normalized,
        question_text_ur: preferYasu(normalized.question_text_ur),
        explanation_ur: preferYasu(normalized.explanation_ur),
        passage_ur: preferYasu(normalized.passage_ur),
      };
    }),
    options: content.options.map((option) => ({
      ...option,
      option_text_ur: preferYasu(option.option_text_ur),
    })),
    verses: content.verses.flatMap((verse) => {
      const normalized = normalizeVerse(verse);
      return normalized ? [normalized] : [];
    }),
  };
}

function mergeMissingVerses(content: ContentState): ContentState {
  const ids = new Set(content.verses.map((verse) => verse.id));
  const missing = seedContent.verses.filter((verse) => !ids.has(verse.id));
  if (missing.length === 0) {
    return content;
  }
  return {
    ...content,
    verses: [...missing, ...content.verses],
  };
}

function mergeMissingSeed(content: ContentState): ContentState {
  const ids = new Set(content.activities.map((activity) => activity.id));
  const missing = seedContent.activities.filter((activity) => !ids.has(activity.id));
  if (missing.length === 0) {
    return content;
  }
  const missingIds = new Set(missing.map((activity) => activity.id));
  const questions = seedContent.questions.filter((item) => missingIds.has(item.activity_id));
  const questionIds = new Set(questions.map((item) => item.id));
  return {
    activities: [...missing, ...content.activities],
    questions: [...questions, ...content.questions],
    options: [
      ...seedContent.options.filter((item) => questionIds.has(item.question_id)),
      ...content.options,
    ],
    verses: content.verses,
  };
}

function readContent(): ContentState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return emptyContent;
    }

    const parsed = JSON.parse(raw) as Partial<ContentState>;
    return normalizeContent({
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      questions: Array.isArray(parsed.questions) ? parsed.questions : [],
      options: Array.isArray(parsed.options) ? parsed.options : [],
      verses: Array.isArray(parsed.verses) ? parsed.verses : [],
    });
  } catch {
    return null;
  }
}

function loadLibrary() {
  if (library.loaded || typeof window === "undefined") {
    return;
  }

  const stored = readContent();
  if (!stored) {
    library = { loaded: true, content: emptyContent };
    notify();
    return;
  }

  let content = stored;
  const seeding = !localStorage.getItem(SEED_FLAG);
  if (seeding) {
    content = mergeMissingSeed(content);
    localStorage.setItem(SEED_FLAG, "1");
  }
  if (!localStorage.getItem(VERSE_SEED_FLAG)) {
    content = mergeMissingVerses(content);
    localStorage.setItem(VERSE_SEED_FLAG, "1");
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(content));

  library = { loaded: true, content };
  notify();
}

function writeLibrary(content: ContentState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(content));
  library = { loaded: true, content };
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useContent() {
  const snapshot = useSyncExternalStore(subscribe, () => library, () => initialLibrary);

  useEffect(() => {
    loadLibrary();
  }, []);

  return {
    loaded: snapshot.loaded,
    activities: snapshot.content.activities,
    questions: snapshot.content.questions,
    options: snapshot.content.options,
    verses: snapshot.content.verses,
  };
}

export function saveActivity(activity: Activity) {
  loadLibrary();
  const current = library.content;
  const exists = current.activities.some((item) => item.id === activity.id);
  writeLibrary({
    ...current,
    activities: exists
      ? current.activities.map((item) => (item.id === activity.id ? activity : item))
      : [activity, ...current.activities],
  });
}

export function deleteActivity(id: string) {
  loadLibrary();
  const current = library.content;
  const questionIds = new Set(
    current.questions.filter((question) => question.activity_id === id).map((question) => question.id),
  );
  writeLibrary({
    activities: current.activities.filter((activity) => activity.id !== id),
    questions: current.questions.filter((question) => question.activity_id !== id),
    options: current.options.filter((option) => !questionIds.has(option.question_id)),
    verses: current.verses,
  });
}

export function saveVerse(verse: DailyVerse) {
  loadLibrary();
  const current = library.content;
  const exists = current.verses.some((item) => item.id === verse.id);
  writeLibrary({
    ...current,
    verses: exists
      ? current.verses.map((item) => (item.id === verse.id ? verse : item))
      : [verse, ...current.verses],
  });
}

export function deleteVerse(id: string) {
  loadLibrary();
  const current = library.content;
  writeLibrary({
    ...current,
    verses: current.verses.filter((verse) => verse.id !== id),
  });
}

export function saveQuestion(question: Question, options: QuestionOption[]) {
  loadLibrary();
  const current = library.content;
  const exists = current.questions.some((item) => item.id === question.id);
  writeLibrary({
    ...current,
    questions: exists
      ? current.questions.map((item) => (item.id === question.id ? question : item))
      : [question, ...current.questions],
    options: [
      ...options,
      ...current.options.filter((option) => option.question_id !== question.id),
    ],
  });
}

export function deleteQuestion(id: string) {
  loadLibrary();
  const current = library.content;
  writeLibrary({
    ...current,
    questions: current.questions.filter((question) => question.id !== id),
    options: current.options.filter((option) => option.question_id !== id),
  });
}
