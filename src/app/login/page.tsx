import type { Metadata } from "next";

import { LoginForm } from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function LoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section className="flex flex-col justify-between bg-ink px-8 py-10 text-white sm:px-12">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-soft uppercase">
          Izaiah Tech
        </p>
        <div className="py-12">
          <h1 className="max-w-sm font-serif text-5xl leading-tight sm:text-6xl">Word Seeker</h1>
          <p className="mt-4 max-w-sm text-lg text-gold-soft">Learn Scripture. Reflect deeply.</p>
        </div>
        <p className="text-sm text-white/55">Admin account only. Signup is not available.</p>
      </section>
      <section className="flex items-center justify-center bg-paper px-6 py-16">
        <LoginForm />
      </section>
    </div>
  );
}
