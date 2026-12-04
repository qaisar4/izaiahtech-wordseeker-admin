"use client";

import { useActionState } from "react";
import Link from "next/link";

import { login, type AuthState } from "@/app/actions/auth";
import { inputClassName } from "@/components/ui";

const initialState: AuthState = { error: "", notice: "" };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    <form action={formAction} className="w-full min-w-0 max-w-full">
      <p className="text-xs font-semibold tracking-[0.18em] text-gold uppercase">Admin</p>
      <h2 className="mt-2 font-serif text-4xl text-ink">Sign in</h2>
      <p className="mt-3 max-w-full text-sm leading-6 break-words text-muted">
        Use the email and password saved in Supabase. Admin and editor accounts can enter.
      </p>

      <div className="mt-8 space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Email</span>
          <input
            name="email"
            type="email"
            autoComplete="username"
            required
            className={inputClassName}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Password</span>
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className={inputClassName}
          />
        </label>
      </div>

      {state.error ? (
        <p className="mt-4 rounded-xl border border-[#e7c7b8] bg-[#fbf1ec] px-3 py-2 text-sm text-[#7a3e2e]">
          {state.error}
        </p>
      ) : null}
      {state.notice ? (
        <p className="mt-4 rounded-xl border border-gold-soft bg-gold-soft/40 px-3 py-2 text-sm text-ink">
          {state.notice}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="mt-6 flex h-12 w-full items-center justify-center rounded-full bg-ink text-sm font-semibold text-white transition hover:bg-ink/90 disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <p className="mt-5 text-sm text-muted">
        Need another staff account?{" "}
        <Link href="/signup" className="font-semibold text-ink underline">
          Create one
        </Link>
      </p>
    </form>
  );
}
