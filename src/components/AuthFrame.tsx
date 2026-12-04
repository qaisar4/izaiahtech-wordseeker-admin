import type { ReactNode } from "react";

export function AuthFrame({
  footer,
  children,
}: {
  footer: string;
  children: ReactNode;
}) {
  return (
    <div className="w-full min-w-0 lg:grid lg:min-h-screen lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section className="w-full min-w-0 bg-ink px-5 py-8 text-white sm:px-12 sm:py-10">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-soft uppercase">
          Izaiah Tech
        </p>
        <div className="max-w-sm py-6 sm:py-12">
          <h1 className="font-serif text-4xl leading-tight break-words sm:text-6xl">Word Seeker</h1>
          <p className="mt-3 text-base text-gold-soft sm:mt-4 sm:text-lg">
            Learn Scripture. Reflect deeply.
          </p>
        </div>
        <p className="text-sm text-white/55">{footer}</p>
      </section>
      <section className="w-full min-w-0 bg-paper px-5 py-8 sm:px-8 sm:py-16">
        <div className="mx-auto w-full min-w-0 max-w-md">{children}</div>
      </section>
    </div>
  );
}
