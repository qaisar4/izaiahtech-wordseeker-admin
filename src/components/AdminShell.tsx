"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { logout } from "@/app/actions/auth";
import { roleLabel, type StaffRole } from "@/lib/staff";

const links = [
  { href: "/", label: "Overview" },
  { href: "/bible", label: "Bible" },
  { href: "/prayers", label: "Prayers" },
  { href: "/activities", label: "Activities" },
  { href: "/challenges", label: "Challenges" },
  { href: "/results", label: "Results" },
];

function isCurrent(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({
  children,
  email,
  role,
}: {
  children: ReactNode;
  email?: string;
  role?: StaffRole | null;
}) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen flex-col bg-paper md:flex-row">
      <aside className="flex shrink-0 flex-col bg-ink text-white md:min-h-screen md:w-64">
        <div className="px-6 pt-7 pb-5">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-soft uppercase">
            Izaiah Tech
          </p>
          <p className="mt-2 font-serif text-3xl leading-none">Word Seeker</p>
          <p className="mt-2 text-sm text-white/60">Content admin</p>
        </div>
        <nav className="flex gap-2 px-4 pb-4 md:flex-col">
          {links.map((link) => {
            const current = isCurrent(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  current ? "bg-white text-ink" : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <form action={logout} className="mt-auto px-4 py-4">
          {email ? (
            <p className="mb-3 px-1 text-sm text-white/70">
              <span className="block truncate">{email}</span>
              {role ? <span className="mt-1 block text-xs tracking-wide text-gold-soft uppercase">{roleLabel(role)}</span> : null}
            </p>
          ) : null}
          <button
            type="submit"
            className="w-full rounded-xl border border-white/15 px-3 py-2.5 text-left text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            Sign out
          </button>
        </form>
      </aside>
      <main className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-12">{children}</main>
    </div>
  );
}
