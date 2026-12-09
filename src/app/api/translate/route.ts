import { resolveStaffRole } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { unwrapLabeledTranslation, usableTranslation } from "@/lib/translation-text";
import { preferYasu, protectJesusNames } from "@/lib/yasu";

const MAX_TEXTS = 20;
const MAX_LENGTH = 450;

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const role = await resolveStaffRole(supabase, data.user);
  if (!role) {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const texts = body?.texts;
  if (
    !Array.isArray(texts) ||
    texts.length > MAX_TEXTS ||
    texts.some((text) => typeof text !== "string")
  ) {
    return Response.json({ error: "Invalid text." }, { status: 400 });
  }

  try {
    const translations = await Promise.all(texts.map((text) => translateLine(text)));
    return Response.json({ translations });
  } catch {
    return Response.json({ error: "Could not translate right now." }, { status: 502 });
  }
}

async function translateLine(text: string) {
  const source = protectJesusNames(text.trim());
  if (!source) {
    return "";
  }

  const direct = await requestTranslation(source.slice(0, MAX_LENGTH));
  if (usableTranslation(direct)) {
    return preferYasu(direct);
  }

  const labeled = await requestTranslation(`Word: ${source}`.slice(0, MAX_LENGTH));
  const unwrapped = unwrapLabeledTranslation(labeled);
  if (usableTranslation(unwrapped)) {
    return preferYasu(unwrapped);
  }

  throw new Error("Translation failed");
}

async function requestTranslation(query: string) {
  const url = new URL("https://api.mymemory.translated.net/get");
  url.searchParams.set("q", query);
  url.searchParams.set("langpair", "en|ur");

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Translation failed");
  }

  const data = await response.json();
  const translated = data?.responseData?.translatedText;
  if (
    data.responseStatus !== 200 ||
    typeof translated !== "string" ||
    translated.startsWith("MYMEMORY WARNING")
  ) {
    throw new Error("Translation failed");
  }

  return translated;
}
