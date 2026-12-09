export const FAITH_SEASON_TITLES = [
  { en: "Advent", ur: "آمد" },
  { en: "Christmas", ur: "کرسمس" },
  { en: "New Year", ur: "نیا سال" },
  { en: "Lent", ur: "روزے کا موسم" },
  { en: "Palm Sunday", ur: "کھجوروں کا اتوار" },
  { en: "Holy Week", ur: "مقدس ہفتہ" },
  { en: "Good Friday", ur: "پاک جمعہ" },
  { en: "Easter", ur: "عید قیامت المسیح" },
  { en: "Pentecost", ur: "عید پینتیکوسٹ" },
  { en: "Epiphany", ur: "عید ظہور" }
  
] as const;

export function faithSeasonTitle(english: string) {
  return FAITH_SEASON_TITLES.find((season) => season.en === english);
}
