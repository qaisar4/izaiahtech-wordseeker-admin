"use client";

import { useActionState } from "react";
import Link from "next/link";

import { signup, type AuthState } from "@/app/actions/auth";
import { STAFF_ROLES } from "@/lib/staff";
import { inputClassName } from "@/components/ui";

const initialState: AuthState = { error: "", notice: "" };

export function SignupForm() {
  const [state, formAction, pending] = useActionState(signup, initialState);

  return (
    <form action={formAction} className="w-full min-w-0 max-w-full">
      <p className="text-xs font-semibold tracking-[0.18em] text-gold uppercase">Staff</p>
      <h2 className="mt-2 font-serif text-4xl text-ink">Create account</h2>
      <p className="mt-3 max-w-full text-sm leading-6 break-words text-muted">
        Add an email, a password, and a role. Use this again whenever you need another admin or editor.
      </p>

      <div className="mt-8 space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Email</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            className={inputClassName}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Password</span>
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            className={inputClassName}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Confirm password</span>
          <input
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            className={inputClassName}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Role</span>
          <select name="role" required defaultValue="admin" className={inputClassName}>
            {STAFF_ROLES.map((role) => (
              <option key={role.value} value={role.value}>
                {role.label}
              </option>
            ))}
          </select>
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
        {pending ? "Creating account…" : "Create account"}
      </button>
      <p className="mt-5 text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-ink underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
