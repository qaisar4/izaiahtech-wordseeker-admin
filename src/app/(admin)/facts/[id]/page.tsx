"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { FactForm } from "@/components/FactForm";
import { useContent } from "@/lib/content-store";

export default function EditFactPage() {
  const params = useParams<{ id: string }>();
  const factId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { loaded, facts } = useContent();

  if (!loaded) {
    return <p className="text-muted">Loading fact…</p>;
  }

  const fact = facts.find((item) => item.id === factId);
  if (!fact) {
    return (
      <div>
        <p className="font-serif text-3xl text-ink">Fact not found</p>
        <Link href="/facts" className="mt-4 inline-block text-sm font-semibold underline">
          Back to Did you know?
        </Link>
      </div>
    );
  }

  return <FactForm fact={fact} />;
}
