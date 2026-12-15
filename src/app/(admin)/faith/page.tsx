"use client";

import { useEffect, useState } from "react";

import { LoadError, PageHeader } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

const labels: Record<string, string> = {
  believe_god: "I believe in God",
  believe_jesus: "I believe Jesus Christ is the Son of God",
  christian: "I consider myself a Christian",
  exploring: "I am exploring Christianity",
  not_believer: "I do not consider myself a believer",
};

type FaithOption = {
  id: string;
  sort_order: number;
  is_visible: boolean;
};

export default function FaithOptionsPage() {
  const [rows, setRows] = useState<FaithOption[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void createClient()
      .from("faith_options")
      .select("id, sort_order, is_visible")
      .order("sort_order")
      .then(({ data, error: readError }) => {
        if (!active) {
          return;
        }
        if (readError) {
          const missing =
            readError.code === "PGRST205" ||
            readError.message.includes("faith_options") ||
            readError.message.includes("schema cache");
          setError(
            missing
              ? "Run word-seeker/supabase/faith_options.sql in the SQL editor, then reload."
              : readError.message,
          );
          setRows([]);
        } else {
          setRows((data ?? []) as FaithOption[]);
          setError(null);
        }
        setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  async function setVisible(option: FaithOption, isVisible: boolean) {
    if (pendingId) {
      return;
    }
    setPendingId(option.id);
    setRows((current) => current.map((row) => (row.id === option.id ? { ...row, is_visible: isVisible } : row)));
    const { error: writeError } = await createClient().from("faith_options").update({ is_visible: isVisible }).eq("id", option.id);
    if (writeError) {
      setRows((current) => current.map((row) => (row.id === option.id ? option : row)));
      setError(writeError.message);
    }
    setPendingId(null);
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        kicker="Onboarding"
        title="Faith questions"
        description="Choose which optional checkboxes appear on the last onboarding screen. Hidden questions stay off the phone. Answers already saved on an account stay on that account."
      />
      <LoadError message={error} />
      {!loaded ? <p className="text-muted">Loading questions…</p> : null}
      {loaded && !error && rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-sm text-muted">No faith questions yet.</p>
      ) : null}
      {loaded && rows.length > 0 ? (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {rows.map((option) => (
            <li key={option.id} className="flex items-center justify-between gap-4 px-4 py-4">
              <span className="min-w-0">
                <span className="block font-semibold text-ink">{labels[option.id] ?? option.id}</span>
                <span className="mt-1 block text-sm text-muted">{option.is_visible ? "Shown in the app" : "Hidden from the app"}</span>
              </span>
              <label className="flex shrink-0 items-center gap-3">
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold tracking-wide uppercase ${
                    option.is_visible ? "bg-gold-soft text-ink" : "bg-paper text-muted"
                  }`}
                >
                  {option.is_visible ? "Shown" : "Hidden"}
                </span>
                <input
                  type="checkbox"
                  checked={option.is_visible}
                  disabled={pendingId === option.id}
                  aria-label={option.is_visible ? `Hide ${labels[option.id] ?? option.id}` : `Show ${labels[option.id] ?? option.id}`}
                  onChange={(event) => void setVisible(option, event.target.checked)}
                  className="size-5 accent-ink"
                />
              </label>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
