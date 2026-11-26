"use client";

import { useEffect, useSyncExternalStore } from "react";

import type { Activity, ContentState, Question, QuestionOption } from "@/types/content";

const STORAGE_KEY = "wordseeker-admin-content-v1";

const emptyContent: ContentState = {
  activities: [],
  questions: [],
  options: [],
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

function readContent(): ContentState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return emptyContent;
    }

    const parsed = JSON.parse(raw) as Partial<ContentState>;
    return {
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      questions: Array.isArray(parsed.questions) ? parsed.questions : [],
      options: Array.isArray(parsed.options) ? parsed.options : [],
    };
  } catch {
    return emptyContent;
  }
}

function loadLibrary() {
  if (library.loaded || typeof window === "undefined") {
    return;
  }

  library = { loaded: true, content: readContent() };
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
