export type SeasonCandidate = {
  id: string;
  start_date: string;
  end_date: string;
  is_enabled: boolean;
  is_published: boolean;
  is_featured: boolean;
  display_priority: number;
  created_at: string;
};

// Keep this order identical to public.active_faith_season in supabase/faith_seasons.sql.
export function pickActiveSeason<T extends SeasonCandidate>(seasons: T[], today: string): T | null {
  const eligible = seasons.filter(
    (season) =>
      season.is_enabled &&
      season.is_published &&
      season.start_date <= today &&
      season.end_date >= today,
  );
  eligible.sort((left, right) => {
    if (left.is_featured !== right.is_featured) {
      return left.is_featured ? -1 : 1;
    }
    if (left.display_priority !== right.display_priority) {
      return right.display_priority - left.display_priority;
    }
    if (left.start_date !== right.start_date) {
      return right.start_date.localeCompare(left.start_date);
    }
    return right.created_at.localeCompare(left.created_at);
  });
  return eligible[0] ?? null;
}
