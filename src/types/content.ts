export const ACTIVITY_TYPES = [
  { value: "learn", label: "Learn" },
  { value: "scripture_challenge", label: "Scripture Challenge" },
  { value: "read_reflect", label: "Read & Reflect" },
  { value: "true_false", label: "True or False" },
  { value: "who_is_this", label: "Who Is This?" },
] as const;

export const DIFFICULTIES = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
] as const;

export const CATEGORY_SUGGESTIONS = [
  "Scripture",
  "People",
  "Places",
  "Teachings",
  "Events",
] as const;

export type ActivityType = (typeof ACTIVITY_TYPES)[number]["value"];
export type Difficulty = (typeof DIFFICULTIES)[number]["value"];

export type Activity = {
  id: string;
  type: ActivityType;
  title_en: string;
  title_ur: string;
  description_en: string;
  description_ur: string;
  is_active: boolean;
  created_at: string;
};

export type Question = {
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
};

export type QuestionOption = {
  id: string;
  question_id: string;
  option_text_en: string;
  option_text_ur: string;
  is_correct: boolean;
};

export type ContentState = {
  activities: Activity[];
  questions: Question[];
  options: QuestionOption[];
};

export function activityTypeLabel(type: ActivityType) {
  return ACTIVITY_TYPES.find((item) => item.value === type)?.label ?? type;
}

export function difficultyLabel(difficulty: Difficulty) {
  return (
    DIFFICULTIES.find((item) => item.value === difficulty)?.label ?? difficulty
  );
}

export function isQuizType(type: ActivityType) {
  return (
    type === "scripture_challenge" ||
    type === "true_false" ||
    type === "who_is_this"
  );
}
