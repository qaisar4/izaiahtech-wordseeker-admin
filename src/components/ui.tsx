import type { ReactNode } from "react";
import Link from "next/link";

export const inputClassName =
  "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[15px] text-ink outline-none transition placeholder:text-muted/70 focus:border-ink";

export const urduInputClassName = `${inputClassName} font-urdu text-lg leading-loose`;

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="text-sm font-semibold text-ink">{label}</span>
        {hint ? <span className="text-xs tracking-wide text-muted uppercase">{hint}</span> : null}
      </span>
      {children}
    </label>
  );
}

export function PageHeader({
  kicker,
  title,
  description,
  action,
}: {
  kicker?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {kicker ? (
          <p className="text-xs font-semibold tracking-[0.18em] text-gold uppercase">{kicker}</p>
        ) : null}
        <h1 className="mt-1 font-serif text-4xl tracking-tight text-ink">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold tracking-wide uppercase ${
        active ? "bg-gold-soft text-ink" : "bg-paper text-muted"
      }`}
    >
      {active ? "Published" : "Draft"}
    </span>
  );
}

export function PrimaryLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex h-11 items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-white transition hover:bg-ink/90"
    >
      {children}
    </Link>
  );
}

export function TranslateBar({
  busy,
  error,
  onTranslate,
}: {
  busy: boolean;
  error: string;
  onTranslate: () => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Translate fills the Urdu fields. You can edit them if the wording needs a correction.
        </p>
        <button
          type="button"
          onClick={onTranslate}
          disabled={busy}
          className="inline-flex h-10 items-center rounded-full border border-ink px-4 text-sm font-semibold text-ink disabled:opacity-60"
        >
          {busy ? "Translating…" : "Translate to Urdu"}
        </button>
      </div>
      {error ? <p className="text-sm text-[#7a3e2e]">{error}</p> : null}
    </div>
  );
}

export function StorageNote() {
  return (
    <p className="mb-6 rounded-2xl border border-gold-soft bg-gold-soft/40 px-4 py-3 text-sm text-ink">
      Saved in this browser for now. The phone plays the starter verses, activities, and challenges shipped with the app. Edits here stay in this browser until Supabase is connected.
    </p>
  );
}

export function FormErrors({ errors }: { errors: string[] }) {
  if (errors.length === 0) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-[#e7c7b8] bg-[#fbf1ec] px-4 py-3 text-sm text-[#7a3e2e]">
      <p className="font-semibold">Check these fields</p>
      <ul className="mt-1 list-disc pl-5">
        {errors.map((error) => (
          <li key={error}>{error}</li>
        ))}
      </ul>
    </div>
  );
}
