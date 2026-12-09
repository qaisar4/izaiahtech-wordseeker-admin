export function usableTranslation(text: string) {
  const compact = text.trim();
  if (!compact || /[=_\-]{8,}/.test(compact)) {
    return false;
  }
  const letters = compact.match(/\p{L}/gu);
  return Boolean(letters && letters.length / compact.length >= 0.2);
}

export function unwrapLabeledTranslation(text: string) {
  const parts = text.split(/[:：]/);
  if (parts.length < 2) {
    return "";
  }
  return parts.slice(1).join(":").trim();
}
