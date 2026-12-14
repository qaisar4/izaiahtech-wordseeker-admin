"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { inputClassName, LoadError, PageHeader } from "@/components/ui";
import { accountStatus, formatWhen, loadLearners, type Learner } from "@/lib/learners";

export default function UsersPage() {
  const [rows, setRows] = useState<Learner[]>([]);
  const [query, setQuery] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const needle = query.trim().toLowerCase();
  const visible = needle
    ? rows.filter((learner) => {
        const name = learner.display_name || "";
        const email = learner.email || "";
        return (
          name.toLowerCase().includes(needle) ||
          email.toLowerCase().includes(needle) ||
          accountStatus(learner).toLowerCase().includes(needle)
        );
      })
    : rows;

  useEffect(() => {
    let active = true;
    void loadLearners().then((result) => {
      if (!active) {
        return;
      }
      setRows(result.rows);
      setError(result.error);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        kicker="Accounts"
        title="Users"
        description="Signed-up accounts. Guest progress shows up here after it is synced into an account. Badges are stored on the account and are not shown in the app. Purchases stay empty until in-app purchases are added."
      />
      <LoadError message={error} />

      <label className="mb-4 block">
        <span className="sr-only">Search users</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name or email"
          className={inputClassName}
        />
      </label>

      {!loaded ? <p className="text-muted">Loading users…</p> : null}
      {loaded && !error && rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-sm text-muted">
          No accounts yet.
        </p>
      ) : null}
      {loaded && rows.length > 0 && visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-sm text-muted">
          No accounts match that search.
        </p>
      ) : null}
      {loaded && visible.length > 0 ? (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {visible.map((learner) => {
            const name = learner.display_name || learner.email || "Account";
            return (
              <li key={learner.id}>
                <Link
                  href={`/users/${learner.id}`}
                  className="grid gap-3 px-4 py-4 hover:bg-paper sm:grid-cols-[1fr_auto] sm:items-center"
                >
                  <span className="min-w-0">
                    <span className="text-xs font-semibold tracking-wide text-gold uppercase">
                      {accountStatus(learner)}
                    </span>
                    <span className="mt-1 block truncate font-semibold text-ink">{name}</span>
                    {learner.email ? (
                      <span className="mt-1 block truncate text-sm text-muted">{learner.email}</span>
                    ) : null}
                    <span className="mt-2 block text-xs tracking-wide text-muted uppercase">
                      {learner.activities_completed} activities · {learner.reflects_completed} reflects ·{" "}
                      {learner.badges} badges · {learner.purchases} purchases
                    </span>
                  </span>
                  <span className="text-sm text-muted">{formatWhen(learner.created_at)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
