import type { Activity, ContentState, DailyVerse, Question, QuestionOption } from "@/types/content";

const CREATED = "2026-11-26T12:00:00.000Z";

const psalmEn =
  "The Lord is my shepherd; I shall not want. He makes me lie down in green pastures. He leads me beside still waters. He restores my soul. He leads me in paths of righteousness for his name's sake.";
const psalmUr =
  "خداوند میرا چرواہا ہے، مجھے کمی نہ ہوگی۔ وہ مجھے سرسبز چراگاہوں میں بٹھاتا ہے۔ وہ مجھے آرام کے پانیوں کے پاس لے چلتا ہے۔ وہ میری جان کو تازہ کرتا ہے۔ وہ اپنے نام کی خاطر مجھے راستبازی کی راہوں پر لے چلتا ہے۔";

function activity(
  id: string,
  type: Activity["type"],
  titleEn: string,
  titleUr: string,
  descriptionEn: string,
  descriptionUr: string,
): Activity {
  return {
    id,
    type,
    title_en: titleEn,
    title_ur: titleUr,
    description_en: descriptionEn,
    description_ur: descriptionUr,
    is_active: true,
    created_at: CREATED,
  };
}

function question(
  id: string,
  activityId: string,
  category: string,
  difficulty: Question["difficulty"],
  xp: number,
  promptEn: string,
  promptUr: string,
  reference: string,
  explanationEn: string,
  explanationUr: string,
  passageEn = "",
  passageUr = "",
): Question {
  return {
    id,
    activity_id: activityId,
    category,
    difficulty,
    question_text_en: promptEn,
    question_text_ur: promptUr,
    passage_en: passageEn,
    passage_ur: passageUr,
    bible_reference: reference,
    explanation_en: explanationEn,
    explanation_ur: explanationUr,
    xp_value: xp,
    is_active: true,
    created_at: CREATED,
  };
}

function option(
  questionId: string,
  key: string,
  en: string,
  ur: string,
  correct = false,
): QuestionOption {
  return {
    id: `${questionId}-${key}`,
    question_id: questionId,
    option_text_en: en,
    option_text_ur: ur,
    is_correct: correct,
  };
}

function trueFalse(questionId: string, answerIsTrue: boolean): QuestionOption[] {
  return [
    option(questionId, "true", "True", "صحیح", answerIsTrue),
    option(questionId, "false", "False", "غلط", !answerIsTrue),
  ];
}

const activities: Activity[] = [
  activity(
    "read-reflect-psalm-23",
    "read_reflect",
    "The Shepherd's Care",
    "چرواہے کی نگہبانی",
    "Read Psalm 23 slowly, then answer questions that draw out its meaning.",
    "زبور ۲۳ آہستہ پڑھیں، پھر ایسے سوالوں کے جواب دیں جو اس کے مطلب کو کھولتے ہیں۔",
  ),
  activity(
    "true-false-people",
    "true_false",
    "People and Events",
    "لوگ اور واقعات",
    "Mark each statement about people and events in Scripture as true or false.",
    "کلام کے لوگوں اور واقعات کے ہر بیان کو صحیح یا غلط قرار دیں۔",
  ),
  activity(
    "who-is-this-people",
    "who_is_this",
    "Names from Scripture",
    "کلام کے نام",
    "Read a short clue and name the person from Scripture.",
    "مختصر اشارہ پڑھ کر کلام کے شخص کا نام بتائیں۔",
  ),
  activity(
    "scripture-challenge-jesus",
    "scripture_challenge",
    "Teaching of Bible",
    "بائبل کی تعلیم",
    "A few gentle questions on the teachings of Jesus.",
    "یسوع کی تعلیمات پر چند نرم سوال۔",
  ),
];

const questions: Question[] = [
  question(
    "rr-shepherd",
    "read-reflect-psalm-23",
    "Scripture",
    "easy",
    10,
    "What does the image of a shepherd most emphasize here?",
    "یہاں چرواہے کی تصویر سب سے زیادہ کس بات کو ظاہر کرتی ہے؟",
    "Psalm 23:1-3",
    "The shepherd is a picture of God's care. He guides, provides, and stays with his people.",
    "چرواہا خدا کی نگہبانی کی تصویر ہے۔ وہ رہنمائی کرتا ہے، فراہم کرتا ہے، اور اپنے لوگوں کے ساتھ رہتا ہے۔",
    psalmEn,
    psalmUr,
  ),
  question(
    "rr-restores",
    "read-reflect-psalm-23",
    "Scripture",
    "medium",
    15,
    'What does "He restores my soul" most nearly mean?',
    '"وہ میری جان کو تازہ کرتا ہے" کا قریب ترین مطلب کیا ہے؟',
    "Psalm 23:1-3",
    "Restoration in this psalm is God's own work of renewing the inner life, not merely physical rest.",
    "اس زبور میں بحالی خدا کا اپنا کام ہے، جو اندرونی زندگی کو تازہ کرتا ہے۔ یہ صرف جسمانی آرام نہیں۔",
    psalmEn,
    psalmUr,
  ),
  question(
    "tf-sinai",
    "true-false-people",
    "People",
    "easy",
    10,
    "Moses received the Ten Commandments on Mount Sinai.",
    "موسیٰ کو کوہِ سینا پر دس احکام ملے۔",
    "Exodus 20:1-17",
    "At Sinai, God gave Moses the Ten Commandments for Israel.",
    "سینا پر خدا نے موسیٰ کو اسرائیل کے لیے دس احکام دیے۔",
  ),
  question(
    "tf-goliath",
    "true-false-people",
    "People",
    "medium",
    15,
    "David defeated Goliath with a sword he had made himself.",
    "داؤد نے جالوت کو اس تلوار سے شکست دی جو اُس نے خود بنائی تھی۔",
    "1 Samuel 17:49-50",
    "David brought Goliath down with a stone from his sling. The sword he used afterward belonged to Goliath.",
    "داؤد نے جالوت کو اپنی فلاخن کے پتھر سے گرایا۔ بعد میں جو تلوار استعمال ہوئی وہ جالوت کی تھی۔",
  ),
  question(
    "tf-ruth",
    "true-false-people",
    "People",
    "easy",
    10,
    "Ruth became part of the family line of King David.",
    "روت بادشاہ داؤد کے خاندانی سلسلے میں شامل ہوئیں۔",
    "Ruth 4:17",
    "The book of Ruth ends with Obed, Jesse, and David. Ruth is named in that line.",
    "روت کی کتاب عوبید، یسی اور داؤد پر ختم ہوتی ہے۔ روت اسی سلسلے میں ہے۔",
  ),
  question(
    "tf-paul",
    "true-false-people",
    "People",
    "medium",
    15,
    "Paul was already an apostle when he first met Jesus on the road to Damascus.",
    "دمشق کے راستے پر یسوع سے پہلی ملاقات کے وقت پولس پہلے ہی رسول تھا۔",
    "Acts 9:1-6",
    "On that road Paul was still opposed to the church. His meeting with Jesus came before his apostolic work.",
    "اس راستے پر پولس ابھی کلیسیا کا مخالف تھا۔ یسوع سے ملاقات اُس کے رسولی کام سے پہلے ہوئی۔",
  ),
  question(
    "who-noah",
    "who-is-this-people",
    "People",
    "easy",
    10,
    "He trusted God's warning, built an ark, and his household was kept through the flood.",
    "اُس نے خدا کی تنبیہ پر بھروسا کیا، کشتی بنائی، اور اُس کا گھرانا طوفان میں محفوظ رہا۔",
    "Genesis 6:13-22",
    "Genesis tells how Noah built the ark at God's command, and his household entered it before the flood.",
    "پیدایش بتاتی ہے کہ نوح نے خدا کے حکم سے کشتی بنائی، اور طوفان سے پہلے اُس کا گھرانا اس میں داخل ہوا۔",
  ),
  question(
    "who-esther",
    "who-is-this-people",
    "People",
    "medium",
    15,
    "She was queen in Persia and risked her life to speak to the king for her people.",
    "وہ فارس کی ملکہ تھی اور اپنی قوم کے لیے بادشاہ سے بات کرنے کی خاطر اپنی جان جوکھم میں ڈالی۔",
    "Esther 4:16",
    "Esther went to the king without being summoned, asking that her people be spared.",
    "آستر بلائے بغیر بادشاہ کے پاس گئی اور درخواست کی کہ اُس کی قوم بچ جائے۔",
  ),
  question(
    "who-matthew",
    "who-is-this-people",
    "People",
    "medium",
    15,
    "He was a tax collector. When Jesus called him, he left his booth and followed.",
    "وہ محصول لینے والا تھا۔ جب یسوع نے اُسے بلایا تو وہ اپنی چوکی چھوڑ کر پیچھے ہو لیا۔",
    "Matthew 9:9",
    "Matthew's Gospel says that the tax collector Matthew rose and followed Jesus.",
    "متی کی انجیل کہتی ہے کہ محصول لینے والا متی اٹھ کر یسوع کے پیچھے ہو لیا۔",
  ),
  question(
    "who-mary",
    "who-is-this-people",
    "People",
    "easy",
    10,
    "She visited Elizabeth and praised God for the child she would bear.",
    "وہ الیشبع سے ملنے گئی اور اُس بچے کے لیے خدا کی حمد کی جسے وہ جننے والی تھی۔",
    "Luke 1:46-55",
    "Mary went to Elizabeth, and her song of praise is recorded in Luke 1.",
    "مریم الیشبع کے پاس گئی، اور اُس کی حمد کا نغمہ لوقا ۱ میں درج ہے۔",
  ),
  question(
    "sc-beatitude",
    "scripture-challenge-jesus",
    "Teachings",
    "easy",
    10,
    "In the Sermon on the Mount, which blessing does Jesus speak first?",
    "کوہ پر کے وعظ میں یسوع سب سے پہلے کون سی برکت بیان کرتا ہے؟",
    "Matthew 5:3",
    "Matthew 5 opens the Beatitudes with the poor in spirit.",
    "متی ۵ کی برکتیں روح کے مسکینوں سے شروع ہوتی ہیں۔",
  ),
  question(
    "sc-commandment",
    "scripture-challenge-jesus",
    "Teachings",
    "medium",
    15,
    "Jesus said to love the Lord with all your heart, soul, and mind. What did he place with that commandment?",
    "یسوع نے کہا کہ خداوند سے اپنے سارے دل، جان اور عقل سے محبت کرو۔ اُس نے اس حکم کے ساتھ کیا رکھا؟",
    "Matthew 22:37-39",
    "Jesus joined love of neighbor to love of God, and said that the Law and the Prophets hang on these.",
    "یسوع نے خدا سے محبت کے ساتھ پڑوسی سے محبت کو جوڑا، اور کہا کہ شریعت اور انبیا کا مدار انہی پر ہے۔",
  ),
  question(
    "sc-way",
    "scripture-challenge-jesus",
    "Teachings",
    "medium",
    15,
    'Jesus says, "I am the way, and the truth, and the _____."',
    'یسوع کہتا ہے: "میں راہ اور حق اور _____ ہوں۔"',
    "John 14:6",
    "Jesus tells his disciples that he is the way, the truth, and the life.",
    "یسوع اپنے شاگردوں سے کہتا ہے کہ وہ راہ، حق اور زندگی ہے۔",
  ),
];

const options: QuestionOption[] = [
  option("rr-shepherd", "a", "God's care and guidance", "خدا کی نگہبانی اور رہنمائی", true),
  option("rr-shepherd", "b", "A reason to live in fear", "خوف میں جینے کی وجہ"),
  option("rr-shepherd", "c", "A call to gather many sheep", "بہت سی بھیڑیں جمع کرنے کی دعوت"),
  option("rr-restores", "a", "God renews a person who is weary", "خدا تھکے ہوئے انسان کو نئی زندگی بخشتا ہے", true),
  option("rr-restores", "b", "The verse is only about taking a nap", "یہ آیت صرف نیند کے بارے میں ہے"),
  option("rr-restores", "c", "The soul is left to recover alone", "جان کو اکیلے سنبھلنے کے لیے چھوڑ دیا جاتا ہے"),
  ...trueFalse("tf-sinai", true),
  ...trueFalse("tf-goliath", false),
  ...trueFalse("tf-ruth", true),
  ...trueFalse("tf-paul", false),
  option("who-noah", "a", "Noah", "نوح", true),
  option("who-noah", "b", "Jonah", "یونس"),
  option("who-noah", "c", "Moses", "موسیٰ"),
  option("who-noah", "d", "Aaron", "ہارون"),
  option("who-esther", "a", "Esther", "آستر", true),
  option("who-esther", "b", "Ruth", "روت"),
  option("who-esther", "c", "Deborah", "دبورہ"),
  option("who-esther", "d", "Hannah", "حنّہ"),
  option("who-matthew", "a", "Matthew", "متی", true),
  option("who-matthew", "b", "Zacchaeus", "زکائی"),
  option("who-matthew", "c", "Nicodemus", "نیکدیمس"),
  option("who-matthew", "d", "Peter", "پطرس"),
  option("who-mary", "a", "Mary", "مریم", true),
  option("who-mary", "b", "Elizabeth", "الیشبع"),
  option("who-mary", "c", "Martha", "مرتھا"),
  option("who-mary", "d", "Anna", "حنّہ"),
  option(
    "sc-beatitude",
    "a",
    "Blessed are the poor in spirit, for theirs is the kingdom of heaven.",
    "مبارک ہیں وہ جو روح میں مسکین ہیں، کیونکہ آسمان کی بادشاہی اُن کی ہے۔",
    true,
  ),
  option(
    "sc-beatitude",
    "b",
    "Blessed are the peacemakers, for they shall be called sons of God.",
    "مبارک ہیں صلح کرانے والے، کیونکہ وہ خدا کے فرزند کہلائیں گے۔",
  ),
  option(
    "sc-beatitude",
    "c",
    "Blessed are the merciful, for they shall receive mercy.",
    "مبارک ہیں رحم کرنے والے، کیونکہ اُن پر رحم کیا جائے گا۔",
  ),
  option(
    "sc-commandment",
    "a",
    "Love your neighbor as yourself.",
    "اپنے پڑوسی سے ایسی محبت رکھو جیسی اپنے آپ سے رکھتے ہو۔",
    true,
  ),
  option("sc-commandment", "b", "Bring a sacrifice to the temple every morning.", "ہر صبح ہیکل میں قربانی لاؤ۔"),
  option("sc-commandment", "c", "Keep silent whenever you pray.", "جب بھی دعا کرو، خاموش رہو۔"),
  option("sc-way", "a", "life", "زندگی", true),
  option("sc-way", "b", "law", "شریعت"),
  option("sc-way", "c", "temple", "ہیکل"),
];

function localDate(daysAgo: number) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - daysAgo);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function verse(
  id: string,
  daysAgo: number,
  referenceEn: string,
  referenceUr: string,
  verseEn: string,
  verseUr: string,
  explanationEn: string,
  explanationUr: string,
): DailyVerse {
  return {
    id,
    verse_date: localDate(daysAgo),
    reference_en: referenceEn,
    reference_ur: referenceUr,
    verse_en: verseEn,
    verse_ur: verseUr,
    explanation_en: explanationEn,
    explanation_ur: explanationUr,
    is_active: true,
    created_at: CREATED,
  };
}

const verses: DailyVerse[] = [
  verse(
    "verse-psalm-23-1",
    0,
    "Psalm 23:1",
    "زبور ۲۳:۱",
    "The Lord is my shepherd; I shall not want.",
    "خداوند میرا چرواہا ہے، مجھے کمی نہ ہوگی۔",
    "A shepherd stays with the flock, leads it, and sees that it is fed. The psalm uses that picture for God. With God as shepherd, the writer is not left without what he needs.",
    "چرواہا گلے کے ساتھ رہتا ہے، اسے لے کر چلتا ہے، اور اس کا خیال رکھتا ہے۔ یہ زبور خدا کے لیے یہی تصویر استعمال کرتی ہے۔ جب خدا چرواہا ہے تو لکھنے والا اس چیز سے محروم نہیں رہتا جس کی اسے ضرورت ہے۔",
  ),
  verse(
    "verse-proverbs-3",
    1,
    "Proverbs 3:5-6",
    "امثال ۳:۵-۶",
    "Trust in the Lord with all your heart, and do not lean on your own understanding. In all your ways acknowledge him, and he will make straight your paths.",
    "خداوند پر اپنے سارے دل سے بھروسا رکھ، اور اپنی سمجھ پر سہارا نہ لے۔ اپنی سب راہوں میں اس کو پہچان، اور وہ تیری راہیں سیدھی کرے گا۔",
    "The proverb asks for trust that includes the whole person, and for a habit of turning to God when choosing a way. The promise is guidance, not a map of every step in advance.",
    "یہ کہاوت پورے انسان کا بھروسا مانگتی ہے، اور یہ عادت کہ راہ چنتے وقت خدا کی طرف رجوع کیا جائے۔ وعدہ رہنمائی کا ہے، پہلے سے ہر قدم کا نقشہ نہیں۔",
  ),
  verse(
    "verse-isaiah-41",
    2,
    "Isaiah 41:10",
    "یسعیاہ ۴۱:۱۰",
    "Fear not, for I am with you; be not dismayed, for I am your God. I will strengthen you, I will help you, I will uphold you with my righteous right hand.",
    "ڈر مت، کیونکہ میں تیرے ساتھ ہوں۔ گھبرا مت، کیونکہ میں تیرا خدا ہوں۔ میں تجھے مضبوط کروں گا، میں تیری مدد کروں گا، میں اپنی راستباز داہنی ہاتھ سے تجھے سنبھالوں گا۔",
    "The comfort is not that trouble disappears. It is that God stays, strengthens, and holds his people.",
    "تسلی یہ نہیں کہ مشکل ختم ہو جاتی ہے۔ تسلی یہ ہے کہ خدا ساتھ رہتا ہے، مضبوط کرتا ہے، اور اپنے لوگوں کو سنبھالے رکھتا ہے۔",
  ),
  verse(
    "verse-john-14",
    3,
    "John 14:6",
    "یوحنا ۱۴:۶",
    'Jesus said, "I am the way, and the truth, and the life. No one comes to the Father except through me."',
    'یسوع نے کہا، "میں راہ اور حق اور زندگی ہوں۔ کوئی باپ کے پاس نہیں آتا سوائے میرے وسیلے سے۔"',
    "Jesus does not point to a path beside himself. He says he is the way to the Father.",
    "یسوع اپنے ساتھ کسی اور راہ کی طرف اشارہ نہیں کرتا۔ وہ کہتا ہے کہ وہ خود باپ تک پہنچنے کی راہ ہے۔",
  ),
  verse(
    "verse-philippians-4",
    4,
    "Philippians 4:6-7",
    "فلپیوں ۴:۶-۷",
    "Do not be anxious about anything, but in everything by prayer and supplication with thanksgiving let your requests be made known to God. And the peace of God, which surpasses all understanding, will guard your hearts and your minds in Christ Jesus.",
    "کسی بات کی فکر نہ کرو، بلکہ ہر بات میں دعا اور التجا کے ساتھ شکرگزاری کرتے ہوئے اپنی درخواستیں خدا کے سامنے رکھو۔ اور خدا کی سلامتی، جو ہر سمجھ سے بڑھ کر ہے، تمہارے دلوں اور تمہارے خیالوں کو مسیح یسوع میں محفوظ رکھے گی۔",
    "Anxiety is met by bringing the matter to God, with thanks as well as asking. The peace promised is God's own, and it guards the heart.",
    "فکر کا جواب یہ ہے کہ بات خدا کے سامنے لائی جائے، مانگنے کے ساتھ شکر بھی۔ جس سلامتی کا وعدہ ہے وہ خدا کی اپنی ہے، اور وہ دل کی حفاظت کرتی ہے۔",
  ),
];

export const seedContent: ContentState = {
  activities,
  questions,
  options,
  verses,
  prayers: [],
  facts: [],
  seasons: [],
  seasonTopics: [],
};

export const seedPrayers = [
  {
    id: "prayer-morning",
    category_en: "Morning",
    category_ur: "صبح",
    prayer_en:
      "Lord, thank you for this morning. Lead me in your ways today, and keep your word close to my heart.",
    prayer_ur:
      "خداوند، اس صبح کا شکر ہے۔ آج مجھے اپنی راہوں پر لے چل، اور اپنے کلام کو میرے دل کے قریب رکھ۔",
    created_at: "2026-12-01T08:00:00.000Z",
  },
  {
    id: "prayer-thanksgiving",
    category_en: "Thanksgiving",
    category_ur: "شکرگزاری",
    prayer_en:
      "God, I thank you for your care. You stay with your people, and your mercy is new every morning.",
    prayer_ur:
      "خدا، تیری نگہبانی کا شکر ہے۔ تو اپنے لوگوں کے ساتھ رہتا ہے، اور تیرا رحم ہر صبح نیا ہوتا ہے۔",
    created_at: "2026-12-01T09:00:00.000Z",
  },
];
