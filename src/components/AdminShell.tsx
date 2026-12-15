"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { logout } from "@/app/actions/auth";
import { roleLabel, type StaffRole } from "@/lib/staff";

const links = [
  { href: "/", label: "Overview" },
  { href: "/users", label: "Users" },
  { href: "/faith", label: "Faith questions" },
  { href: "/bible", label: "Bible" },
  { href: "/prayers", label: "Prayers" },
  { href: "/facts", label: "Did you know?" },
  { href: "/seasons", label: "Faith Seasons" },
  { href: "/activities", label: "Activities" },
  { href: "/challenges", label: "Reflect" },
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
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="w-full min-w-0 bg-paper md:flex md:min-h-screen">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 bg-ink px-4 py-3 text-white md:hidden">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold tracking-[0.18em] text-gold-soft uppercase">
            Izaiah Tech
          </p>
          <p className="truncate font-serif text-xl leading-tight">Word Seeker</p>
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="admin-nav"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex size-10 items-center justify-center rounded-xl border border-white/15"
        >
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
          <MenuIcon open={open} />
        </button>
      </header>

      {open ? (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-30 bg-ink/50 md:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <aside
        id="admin-nav"
        className={`${open ? "fixed inset-y-0 left-0 z-40 flex" : "hidden"} w-72 max-w-[85vw] flex-col bg-ink text-white md:static md:z-auto md:flex md:min-h-screen md:w-64 md:max-w-none`}
      >
        <div className="flex items-start justify-between gap-3 px-6 pt-7 pb-5">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-soft uppercase">
              Izaiah Tech
            </p>
            <p className="mt-2 font-serif text-3xl leading-none">Word Seeker</p>
            <p className="mt-2 text-sm text-white/60">Content admin</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/15 md:hidden"
          >
            <span className="sr-only">Close menu</span>
            <MenuIcon open />
          </button>
        </div>
        <nav className="flex flex-col gap-1 px-4 pb-4">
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
              {role ? (
                <span className="mt-1 block text-xs tracking-wide text-gold-soft uppercase">
                  {roleLabel(role)}
                </span>
              ) : null}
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
      <main className="w-full min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8 lg:px-12">{children}</main>
    </div>
  );
}

function MenuIcon({ open }: { open: boolean }) {
  if (open) {
    return (
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none">
        <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none">
      <path d="M3 5h12M3 9h12M3 13h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
