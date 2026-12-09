import assert from "node:assert/strict";
import test from "node:test";

import { pickActiveSeason, type SeasonCandidate } from "./faith-seasons.ts";

const today = "2026-12-08";

function season(patch: Partial<SeasonCandidate> & Pick<SeasonCandidate, "id">): SeasonCandidate {
  return {
    start_date: "2026-12-01",
    end_date: "2026-12-31",
    is_enabled: true,
    is_published: true,
    is_featured: false,
    display_priority: 0,
    created_at: "2026-12-01T00:00:00.000Z",
    ...patch,
  };
}

test("no seasons returns nothing", () => {
  assert.equal(pickActiveSeason([], today), null);
});

test("an enabled published season covering today is active", () => {
  const current = season({ id: "current" });
  assert.equal(pickActiveSeason([current], today)?.id, "current");
});

test("the start and end dates are inclusive", () => {
  const single = season({ id: "single", start_date: today, end_date: today });
  assert.equal(pickActiveSeason([single], today)?.id, "single");
});

test("an upcoming season stays hidden", () => {
  const upcoming = season({ id: "upcoming", start_date: "2026-12-09" });
  assert.equal(pickActiveSeason([upcoming], today), null);
});

test("an expired season stays hidden", () => {
  const expired = season({ id: "expired", end_date: "2026-12-07" });
  assert.equal(pickActiveSeason([expired], today), null);
});

test("a disabled season stays hidden", () => {
  const disabled = season({ id: "disabled", is_enabled: false, is_featured: true, display_priority: 100 });
  assert.equal(pickActiveSeason([disabled], today), null);
});

test("an unpublished season stays hidden", () => {
  const draft = season({ id: "draft", is_published: false, is_featured: true, display_priority: 100 });
  assert.equal(pickActiveSeason([draft], today), null);
});

test("a featured season wins over a higher priority season", () => {
  const featured = season({ id: "featured", is_featured: true, display_priority: 1 });
  const urgent = season({ id: "urgent", display_priority: 50 });
  assert.equal(pickActiveSeason([urgent, featured], today)?.id, "featured");
});

test("a higher priority wins when featured status matches", () => {
  const low = season({ id: "low", display_priority: 1, is_featured: true });
  const high = season({ id: "high", display_priority: 5, is_featured: true });
  assert.equal(pickActiveSeason([low, high], today)?.id, "high");
});

test("a later start date wins when featured status and priority match", () => {
  const earlier = season({ id: "earlier", start_date: "2026-12-01", display_priority: 3 });
  const later = season({ id: "later", start_date: "2026-12-05", display_priority: 3 });
  assert.equal(pickActiveSeason([earlier, later], today)?.id, "later");
});

test("an eligible season wins over disabled, unpublished, upcoming, and expired seasons", () => {
  const eligible = season({ id: "eligible", display_priority: 1 });
  const others = [
    season({ id: "disabled", is_enabled: false, is_featured: true }),
    season({ id: "draft", is_published: false, is_featured: true }),
    season({ id: "upcoming", start_date: "2026-12-20", is_featured: true }),
    season({ id: "expired", end_date: "2026-12-02", is_featured: true }),
    eligible,
  ];
  assert.equal(pickActiveSeason(others, today)?.id, "eligible");
});
