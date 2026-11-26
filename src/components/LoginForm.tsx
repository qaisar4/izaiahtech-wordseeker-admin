"use client";

import { useActionState } from "react";

import { login, type LoginState } from "@/app/actions/auth";
import { inputClassName } from "@/components/ui";

const initialState: LoginState = { error: "" };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    <form action={formAction} className="w-full max-w-md">
      <p className="text-xs font-semibold tracking-[0.18em] text-gold uppercase">Admin</p>
      <h2 className="mt-2 font-serif text-4xl text-ink">Sign in</h2>
      <p className="mt-3 text-sm leading-6 text-muted">
        Only the admin account can enter. There is no signup for this panel.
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

      <button
        type="submit"
        disabled={pending}
        className="mt-6 flex h-12 w-full items-center justify-center rounded-full bg-ink text-sm font-semibold text-white transition hover:bg-ink/90 disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
