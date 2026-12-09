const YASU = "یسوع";
const YASU_MASIH = "یسوع مسیح";

const ESA_MASIH = /عیس[یيى]ٰ?ؑ?\s*مسیح/g;
const LONG_YASU_MASIH = /یاسوع\s*مسیح/g;
const ESA = /عیس[یيى]ٰ?ؑ?(?:\s*(?:علیہ|عليه)\s*السلام)?/g;
const LONG_YASU = /یاسوع/g;
const CHRISTIAN = /ع[یيى]س[اأ]ئ/g;
const CHRISTIAN_PLAIN = /ع[یيى]س[اأ](?=[یيى])/g;
const MASIH = "مسیح";

export function protectJesusNames(text: string) {
  return text
    .replace(/\bJesus\s+Christ\b/gi, YASU_MASIH)
    .replace(/\bJesus\b/gi, YASU);
}

export function preferYasu(text: string) {
  return text
    .replace(CHRISTIAN, MASIH)
    .replace(CHRISTIAN_PLAIN, MASIH)
    .replace(ESA_MASIH, YASU_MASIH)
    .replace(LONG_YASU_MASIH, YASU_MASIH)
    .replace(ESA, YASU)
    .replace(LONG_YASU, YASU)
    .replace(/حضرت\s+(?=یسوع)/g, "");
}
