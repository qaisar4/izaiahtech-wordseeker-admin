"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { LoadError, PageHeader } from "@/components/ui";
import {
  accountStatus,
  faithAnswerLabels,
  formatWhen,
  loadLearnerDetail,
  type Learner,
  type LearnerAnswer,
  type LearnerPurchase,
  type LearnerResult,
} from "@/lib/learners";
import { activityTypeLabel, type ActivityType } from "@/types/content";

const activityTypes = new Set<ActivityType>([
  "learn",
  "scripture_challenge",
  "read_reflect",
  "true_false",
  "who_is_this",
]);

function typeLabel(type: string) {
  if (activityTypes.has(type as ActivityType)) {
    return activityTypeLabel(type as ActivityType);
  }
  return "Activity";
}

export default function UserPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const [learner, setLearner] = useState<Learner | null>(null);
  const [results, setResults] = useState<LearnerResult[]>([]);
  const [answers, setAnswers] = useState<LearnerAnswer[]>([]);
  const [purchases, setPurchases] = useState<LearnerPurchase[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void loadLearnerDetail(id).then((result) => {
      if (!active) {
        return;
      }
      setLearner(result.learner);
      setResults(result.results);
      setAnswers(result.answers);
      setPurchases(result.purchases);
      setError(result.error);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [id]);

  if (!loaded) {
    return <p className="text-muted">Loading account…</p>;
  }

  if (!learner) {
    return (
      <div className="mx-auto max-w-5xl">
        <LoadError message={error} />
        <p className="font-serif text-3xl text-ink">Account not found</p>
        <Link href="/users" className="mt-4 inline-block text-sm font-semibold underline">
          Back to users
        </Link>
      </div>
    );
  }

  const activities = results.filter((item) => item.activity_type !== "scripture_challenge");
  const reflects = results.filter((item) => item.activity_type === "scripture_challenge");
  const name = learner.display_name || learner.email || "Account";
  const faithAnswers = faithAnswerLabels(learner.faith_responses);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        kicker={accountStatus(learner)}
        title={name}
        description={learner.email || undefined}
        action={
          <Link href="/users" className="text-sm font-semibold text-ink underline">
            All users
          </Link>
        }
      />
      <LoadError message={error} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Badges" value={learner.badges} hint="saved on the account" />
        <Stat label="Activities" value={learner.activities_completed} hint="completed" />
        <Stat label="Reflect" value={learner.reflects_completed} hint="completed" />
        <Stat label="Purchases" value={learner.purchases} hint="in-app purchases" />
      </div>

      <section className="mt-8 rounded-2xl border border-line bg-white px-5 py-4">
        <h2 className="font-serif text-2xl text-ink">Account</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <Detail label="Name" value={learner.display_name || "—"} />
          <Detail label="Email" value={learner.email || "—"} />
          <Detail label="Age" value={String(learner.age)} />
          <Detail label="Status" value={accountStatus(learner)} />
          <Detail label="Signed up" value={formatWhen(learner.created_at)} />
          <Detail label="Onboarded" value={formatWhen(learner.onboarded_at)} />
          <Detail label="Deleted" value={formatWhen(learner.deleted_at ?? null)} />
        </dl>
      </section>

      <section className="mt-8 rounded-2xl border border-line bg-white px-5 py-4">
        <h2 className="font-serif text-2xl text-ink">Faith</h2>
        {faithAnswers == null ? (
          <p className="mt-4 text-sm text-muted">Not answered. They skipped onboarding or left this step.</p>
        ) : faithAnswers.length === 0 ? (
          <p className="mt-4 text-sm text-muted">Left blank.</p>
        ) : (
          <ul className="mt-4 space-y-2">
            {faithAnswers.map((answer) => (
              <li key={answer} className="text-sm text-ink">
                {answer}
              </li>
            ))}
          </ul>
        )}
      </section>

      <ResultList title="Activities" empty="No activities completed." rows={activities} answers={answers} />
      <ResultList title="Reflect" empty="No reflections completed." rows={reflects} answers={answers} />

      <section className="mt-8">
        <h2 className="font-serif text-2xl text-ink">Purchases</h2>
        {purchases.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-line px-4 py-8 text-sm text-muted">
            Nothing purchased yet. In-app purchases will be stored on this account.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
            {purchases.map((purchase) => (
              <li key={purchase.product_id} className="flex items-center justify-between gap-3 px-4 py-4">
                <span className="font-semibold text-ink">{purchase.product_id}</span>
                <span className="text-sm text-muted">{formatWhen(purchase.purchased_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function ResultList({
  title,
  empty,
  rows,
  answers,
}: {
  title: string;
  empty: string;
  rows: LearnerResult[];
  answers: LearnerAnswer[];
}) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section className="mt-8">
      <h2 className="font-serif text-2xl text-ink">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-line px-4 py-8 text-sm text-muted">{empty}</p>
      ) : (
        <ul className="mt-4 space-y-4">
          {rows.map((row) => {
            const open = openId === row.activity_id;
            const questions = answers.filter((answer) => answer.activity_id === row.activity_id);
            return (
              <li key={row.activity_id} className="overflow-hidden rounded-2xl border border-line bg-white">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenId(open ? null : row.activity_id)}
                  className="w-full px-4 py-4 text-left hover:bg-paper"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-xs font-semibold tracking-wide text-gold uppercase">
                        {typeLabel(row.activity_type)}
                      </span>
                      <span className="mt-1 block font-semibold text-ink">{row.title_en}</span>
                    </div>
                    <span className="text-sm font-semibold text-ink">{row.badges} badges</span>
                  </div>
                  <p className="mt-2 text-sm text-muted">
                    Score {row.score}% · {row.correct_answers}/{row.total_questions} correct · {formatWhen(row.completed_at)}
                    {row.deleted_at ? " · Hidden after account delete" : ""}
                  </p>
                </button>
                {open ? (
                  questions.length === 0 ? (
                    <p className="border-t border-line px-4 py-3 text-sm text-muted">
                      Question answers were not saved for this completion.
                    </p>
                  ) : (
                    <ol className="divide-y divide-line border-t border-line">
                      {questions.map((question, index) => (
                        <li key={question.question_id} className="px-4 py-3">
                          <p className="text-sm font-semibold text-ink">
                            {index + 1}. {question.prompt_en}
                          </p>
                          <p className={`mt-1 text-sm font-semibold ${question.correct ? "text-ink" : "text-[#7a3e2e]"}`}>
                            {question.correct ? "Correct" : "Incorrect"}
                          </p>
                          {question.chosen_en ? (
                            <p className="mt-1 text-sm text-muted">Chose: {question.chosen_en}</p>
                          ) : null}
                          {!question.correct && question.correct_en ? (
                            <p className="mt-1 text-sm text-muted">Correct answer: {question.correct_en}</p>
                          ) : null}
                        </li>
                      ))}
                    </ol>
                  )
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Stat({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div className="rounded-2xl border border-line bg-white px-5 py-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 font-serif text-4xl text-ink">{value}</p>
      <p className="mt-1 text-xs tracking-wide text-muted uppercase">{hint}</p>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</dt>
      <dd className="mt-1 text-ink">{value}</dd>
    </div>
  );
}
