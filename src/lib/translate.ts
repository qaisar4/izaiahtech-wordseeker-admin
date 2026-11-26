export async function translateToUrdu(texts: string[]) {
  const response = await fetch("/api/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ texts }),
  });
  const data = await response.json().catch(() => null);

  if (!response.ok || !Array.isArray(data?.translations)) {
    throw new Error(
      typeof data?.error === "string" ? data.error : "Could not translate right now.",
    );
  }

  return data.translations as string[];
}
