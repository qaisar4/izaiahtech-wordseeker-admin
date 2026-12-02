import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { createClient } from "@supabase/supabase-js";

import { seedIfEmpty } from "../src/lib/seed-remote";

function envValue(file: string, key: string) {
  const line = readFileSync(file, "utf8")
    .split("\n")
    .find((item) => item.startsWith(`${key}=`));
  if (!line) {
    throw new Error(`Missing ${key}`);
  }
  return line.slice(key.length + 1).trim();
}

async function main() {
  const root = resolve(import.meta.dirname, "..");
  const envFile = resolve(root, ".env.local");
  const supabase = createClient(
    envValue(envFile, "NEXT_PUBLIC_SUPABASE_URL"),
    envValue(envFile, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const signedIn = await supabase.auth.signInWithPassword({
    email: envValue(envFile, "ADMIN_EMAIL"),
    password: envValue(envFile, "ADMIN_PASSWORD"),
  });
  if (signedIn.error) {
    throw signedIn.error;
  }
  await seedIfEmpty(supabase);
  const [{ count: activities }, { count: prayers }] = await Promise.all([
    supabase.from("activities").select("id", { count: "exact", head: true }),
    supabase.from("prayers").select("id", { count: "exact", head: true }),
  ]);
  console.log(`activities ${activities ?? 0}, prayers ${prayers ?? 0}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
