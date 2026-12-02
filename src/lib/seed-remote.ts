import type { SupabaseClient } from "@supabase/supabase-js";

import type { QuestionOption } from "@/types/content";

import { seedContent, seedPrayers } from "./seed";

function withOptionOrder(options: QuestionOption[]) {
  const nextIndex = new Map<string, number>();
  return options.map((option) => {
    const sortOrder = nextIndex.get(option.question_id) ?? 0;
    nextIndex.set(option.question_id, sortOrder + 1);
    return { ...option, sort_order: sortOrder };
  });
}

async function countRows(supabase: SupabaseClient, table: "activities" | "prayers") {
  const { count, error } = await supabase.from(table).select("id", { count: "exact", head: true });
  if (error) {
    throw new Error(error.message);
  }
  return count ?? 0;
}

export async function seedIfEmpty(supabase: SupabaseClient) {
  if ((await countRows(supabase, "activities")) === 0) {
    const steps: [string, unknown[]][] = [
      ["activities", seedContent.activities],
      ["questions", seedContent.questions],
      ["question_options", withOptionOrder(seedContent.options)],
      ["daily_verses", seedContent.verses],
      ["prayers", seedPrayers],
    ];
    for (const [table, rows] of steps) {
      const { error } = await supabase.from(table).upsert(rows);
      if (error) {
        throw new Error(error.message);
      }
    }
  }

  await seedPrayersIfEmpty(supabase);
}

export async function seedPrayersIfEmpty(supabase: SupabaseClient) {
  if ((await countRows(supabase, "prayers")) === 0) {
    const { error } = await supabase.from("prayers").upsert(seedPrayers);
    if (error) {
      throw new Error(error.message);
    }
  }
}
