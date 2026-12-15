import { createClient } from "@/lib/supabase/client";

export type Learner = {
  id: string;
  email: string;
  display_name: string;
  age: number;
  onboarded_at: string | null;
  created_at: string;
  badges: number;
  activities_completed: number;
  reflects_completed: number;
  purchases: number;
  deleted_at?: string | null;
  faith_responses?: string[] | null;
};

export type LearnerResult = {
  activity_id: string;
  title_en: string;
  activity_type: string;
  score: number;
  correct_answers: number;
  total_questions: number;
  badges: number;
  completed_at: string;
  deleted_at?: string | null;
};

export type LearnerPurchase = {
  product_id: string;
  purchased_at: string;
};

export type LearnerAnswer = {
  activity_id: string;
  question_id: string;
  prompt_en: string;
  chosen_en: string;
  correct_en: string;
  correct: boolean;
};

type RpcError = { message: string; code?: string } | null;

export function learnerError(error: RpcError, missing: string) {
  if (!error) {
    return null;
  }
  if (
    error.code === "PGRST202" ||
    error.message.includes(missing) ||
    error.message.includes("schema cache")
  ) {
    return "Run supabase/learners.sql in the SQL editor, then reload.";
  }
  return error.message;
}

const faithChoiceLabels: Record<string, string> = {
  believe_god: "Believes in God",
  believe_jesus: "Believes Jesus is the Son of God",
  christian: "Considers themselves a Christian",
  exploring: "Exploring Christianity",
  not_believer: "Does not consider themselves a believer",
};

export function accountStatus(learner: Pick<Learner, "onboarded_at" | "deleted_at">) {
  if (learner.deleted_at) {
    return "Deleted";
  }
  return learner.onboarded_at ? "Onboarded" : "Signed up";
}

export function faithAnswerLabels(responses: string[] | null | undefined) {
  if (responses == null) {
    return null;
  }
  return responses.map((item) => faithChoiceLabels[item] ?? item);
}

export function formatWhen(value: string | null) {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return date.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });
}

export async function loadLearners() {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("list_learners");
  return { rows: (data ?? []) as Learner[], error: learnerError(error, "list_learners") };
}

export async function loadLearnerDetail(id: string) {
  const supabase = createClient();
  const [accounts, results, purchases, answers] = await Promise.all([
    supabase.rpc("list_learners"),
    supabase.rpc("list_learner_results", { p_learner_id: id }),
    supabase.rpc("list_learner_purchases", { p_learner_id: id }),
    supabase.rpc("list_learner_answers", { p_learner_id: id }),
  ]);
  const error =
    learnerError(accounts.error, "list_learners") ??
    learnerError(results.error, "list_learner_results") ??
    learnerError(purchases.error, "list_learner_purchases") ??
    learnerError(answers.error, "list_learner_answers");
  const learner = ((accounts.data ?? []) as Learner[]).find((item) => item.id === id) ?? null;
  return {
    learner,
    results: (results.data ?? []) as LearnerResult[],
    purchases: (purchases.data ?? []) as LearnerPurchase[],
    answers: (answers.data ?? []) as LearnerAnswer[],
    error,
  };
}
