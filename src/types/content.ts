export const ACTIVITY_TYPES = [
  { value: "learn", label: "Learn" },
  { value: "scripture_challenge", label: "Scripture reflection" },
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
  passage_en: string;
  passage_ur: string;
  bible_reference: string;
  explanation_en: string;
  explanation_ur: string;
  xp_value: number;
  is_active: boolean;
  created_at: string;
};

export type QuestionOption = {
  id: string;
  question_id: string;
  option_text_en: string;
  option_text_ur: string;
  is_correct: boolean;
  sort_order?: number;
};

export type Prayer = {
  id: string;
  category_en: string;
  category_ur: string;
  prayer_en: string;
  prayer_ur: string;
  created_at: string;
  updated_at: string;
};

export const FACT_KINDS = [
  { value: "did_you_know", label: "Did you know?" },
  { value: "faith_fact", label: "Faith Fact" },
] as const;

export const FACT_CATEGORIES = [
  { value: "bible_facts", label: "Bible Facts" },
  { value: "beliefs", label: "Christianity & Beliefs" },
  { value: "history", label: "Christian History" },
  { value: "traditions", label: "Christian Traditions" },
  { value: "characters", label: "Biblical Characters" },
  { value: "symbols", label: "Symbols & Their Meanings" },
  { value: "festivals", label: "Festivals & Celebrations" },
] as const;

export type FactKind = (typeof FACT_KINDS)[number]["value"];
export type FactCategory = (typeof FACT_CATEGORIES)[number]["value"];

export type Fact = {
  id: string;
  kind: FactKind;
  category: FactCategory;
  body_en: string;
  body_ur: string;
  created_at: string;
  updated_at: string;
};

export function factKindLabel(kind: string) {
  return FACT_KINDS.find((item) => item.value === kind)?.label ?? kind;
}

export function factCategoryLabel(category: string) {
  return FACT_CATEGORIES.find((item) => item.value === category)?.label ?? category;
}

export type DailyVerse = {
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

export type FaithSeason = {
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
  display_priority: number;
  created_at: string;
  updated_at: string;
};

export type FaithSeasonTopic = {
  id: string;
  season_id: string;
  title_en: string;
  title_ur: string;
  description_en: string;
  description_ur: string;
  content_en: string;
  content_ur: string;
  /** Always empty. The phone uses one bundled picture for every topic. */
  image_url: string;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

export type ContentState = {
  activities: Activity[];
  questions: Question[];
  options: QuestionOption[];
  verses: DailyVerse[];
  prayers: Prayer[];
  facts: Fact[];
  seasons: FaithSeason[];
  seasonTopics: FaithSeasonTopic[];
};

export const LEARNING_ACTIVITY_TYPES = ACTIVITY_TYPES.filter(
  (type) => type.value !== "scripture_challenge",
);

export const CHALLENGE_ACTIVITY_TYPES = ACTIVITY_TYPES.filter(
  (type) => type.value === "scripture_challenge",
);

export type ContentSection = "activities" | "challenges";

export function activitySection(type: ActivityType): ContentSection {
  return type === "scripture_challenge" ? "challenges" : "activities";
}

export function activityTypeLabel(type: ActivityType) {
  return ACTIVITY_TYPES.find((item) => item.value === type)?.label ?? type;
}

export function difficultyLabel(difficulty: Difficulty) {
  return (
    DIFFICULTIES.find((item) => item.value === difficulty)?.label ?? difficulty
  );
}

export const XP_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 10,
  medium: 15,
  hard: 20,
};

export const ACTIVITY_NOTES: Record<ActivityType, string> = {
  learn:
    "A learning activity. Each question needs a prompt, answer options, one correct answer, and the badges a correct answer earns.",
  scripture_challenge:
    "A Scripture reflection. Finishing saves the score and the badges on the learner account. The app does not show the badge total.",
  read_reflect:
    "Learners read the passage, then answer a reflective question. Add the verse in English and Urdu, a prompt, options, and one best answer.",
  true_false:
    "Each question is a statement. The app shows True and False. Mark which one is correct, and set the badges.",
  who_is_this:
    "Write a clue about a Bible character. Options are names. Mark the correct person.",
};
