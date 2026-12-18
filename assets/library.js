// The story house's catalog.
//
// Every published episode below was read from the channel's own videos page on
// 2026-12-18: the YouTube id, the title as the channel shows it, and the duration.
// Planned episodes carry no video id on purpose: a link that 404s is worse than no link.
// Nothing here is invented. When the channel publishes a new episode, add it here with
// its real id and duration.

export const CHANNEL = {
  name: { ar: "حكاية ورواية", en: "Hikaya wa Riwaya" },
  meaning: { ar: "حكاية ورواية: بيت الحكايات", en: "Hikaya wa Riwaya: the story house" },
  youtube: "https://www.youtube.com/@HikayaWaRiwaya-e1x",
  subscribe: "https://www.youtube.com/@HikayaWaRiwaya-e1x?sub_confirmation=1",
  x: "https://x.com/yad_dar_ma",
  handle: "@HikayaWaRiwaya-e1x",
  languages: ["ar", "en"],
  cadence: {
    ar: "حلقة عربية كل أسبوع",
    en: "One Arabic episode a week, and its English version the next day",
  },
};

// A series is one book or one history thread, retold. The sources are public domain,
// which is what lets the channel retell them and publish them.
export const SERIES = [
  {
    id: "kalila",
    title: { ar: "كليلة ودمنة", en: "Kalila and Dimna" },
    kind: { ar: "حكايات على ألسنة الحيوان", en: "Animal fables" },
    source: {
      ar: "كليلة ودمنة لابن المقفع (القرن الثامن)، عن أصل هندي",
      en: "Ibn al-Muqaffa's Arabic Kalila wa Dimna (8th century), from an Indian original",
    },
    blurb: {
      ar: "حكايات على ألسنة الحيوان، كل واحدة درس في السلطة والصداقة والخيانة. ليست قصصا للأطفال: فيها ما يوجع.",
      en: "Fables told by animals, each one a lesson about power, friendship and betrayal. Not children's stories: some of them sting.",
    },
    themes: ["wisdom", "betrayal", "power", "friendship", "justice", "fable"],
    mood: ["wise", "dark", "slow", "thoughtful"],
  },
  {
    id: "2147",
    title: { ar: "2147", en: "2147" },
    kind: { ar: "رواية معاد حكايتها", en: "A novel retold" },
    source: {
      ar: "«الكونت دي مونت كريستو» لألكسندر دوما (1844)، ملك عام",
      en: "The Count of Monte Cristo, Alexandre Dumas (1844), public domain",
    },
    blurb: {
      ar: "آدم دانتس: سجنوه ظلما أربعة عشر عاما، فخرج بوجه آخر ومال وذاكرة لا ترحم. القصة الكاملة في نحو ثلاثة أرباع الساعة.",
      en: "Adam Dantes: jailed fourteen years for what he did not do, then returned with another face, money, and a memory that does not forgive. The whole story in about three quarters of an hour.",
    },
    themes: ["revenge", "injustice", "patience", "identity", "wealth"],
    mood: ["dark", "epic", "satisfying", "long"],
  },
  {
    id: "sindbad",
    title: { ar: "رحلة السندباد", en: "Sindbad" },
    kind: { ar: "رحلات", en: "Voyages" },
    source: {
      ar: "رحلات السندباد من «ألف ليلة وليلة»، ملك عام",
      en: "The voyages of Sindbad from the Thousand and One Nights, public domain",
    },
    blurb: {
      ar: "سبع رحلات، كل واحدة أغرب من التي قبلها. مقسمة إلى أجزاء قصيرة، تناسب الطريق أو ما قبل النوم.",
      en: "Seven voyages, each stranger than the last. Cut into short parts that fit a commute or the minutes before sleep.",
    },
    themes: ["sea", "travel", "danger", "luck", "storytelling"],
    mood: ["adventure", "light", "short", "exciting"],
  },
  {
    id: "battuta",
    title: { ar: "رحلة ابن بطوطة", en: "Ibn Battuta" },
    kind: { ar: "رحلة حقيقية", en: "A real journey" },
    source: {
      ar: "«تحفة النظار في غرائب الأمصار» لابن بطوطة (القرن الرابع عشر)، ملك عام",
      en: "Ibn Battuta's Rihla (14th century), public domain",
    },
    blurb: {
      ar: "طنجي خرج من بيته فطاف ثلاثين سنة. الحلقات نحو ربع ساعة، بمصادر مذكورة في الوصف.",
      en: "A man from Tangier left home and kept walking for thirty years. Episodes run about fifteen minutes, with sources listed in the description.",
    },
    themes: ["travel", "history", "Morocco", "observation", "patience"],
    mood: ["calm", "curious", "true", "medium"],
  },
  {
    id: "decision",
    title: { ar: "لحظة قرار", en: "A Moment of Decision" },
    kind: { ar: "قصص تاريخية", en: "History" },
    source: {
      ar: "وقائع من مصادر تاريخية أولية، كابن الأثير وابن كثير",
      en: "Events from primary histories, such as Ibn al-Athir and Ibn Kathir",
    },
    blurb: {
      ar: "معركة أو قرار واحد يغيّر قرونا. الحلقة تتبع اللحظة التي انقلب فيها كل شيء، لا التاريخ كله.",
      en: "One battle, one decision, centuries of consequence. Each episode follows the minute everything turned, not the whole century.",
    },
    themes: ["history", "war", "leadership", "strategy", "courage"],
    mood: ["epic", "serious", "true", "medium"],
  },
];

// Published episodes: verified on the channel's videos page, 2026-12-18.
export const EPISODES = [
  {
    id: "kalila-1-ar",
    seriesId: "kalila",
    part: 1,
    lang: "ar",
    status: "published",
    published: "2026-12-15",
    youtubeId: "pizMK7hga1Y",
    durationSec: 3846,
    title: "كليلة ودمنة الجزء 1: قال الحق لملك يقتل قائله، فنجا",
    hook: {
      ar: "فيصل بين يدي ملك يقتل من يقول الحق. الحلقة الأولى من كليلة ودمنة كاملة.",
      en: "A man stands before a king who kills whoever tells him the truth. Part one of Kalila and Dimna, complete.",
    },
  },
  {
    id: "kalila-1-en",
    seriesId: "kalila",
    part: 1,
    lang: "en",
    status: "published",
    published: "2026-12-16",
    youtubeId: "v8Hheox4j0o",
    durationSec: 3458,
    title: "Kalila and Dimna Part 1: He Told the Truth to a King Who Killed Truth-Tellers",
    hook: {
      ar: "النسخة الإنجليزية من الجزء الأول، بترجمة على الشاشة.",
      en: "The English telling of part one, with subtitles on screen.",
    },
  },
  {
    id: "2147-ar",
    seriesId: "2147",
    part: 1,
    lang: "ar",
    status: "published",
    published: "2026-12-10",
    youtubeId: "p8VqAPWGdSU",
    durationSec: 2654,
    title: "2147 | آدم دانتس: سجنوه ظلما 14 عاما، فعاد بوجه آخر",
    hook: {
      ar: "أربعة عشر عاما في السجن على جريمة لم يرتكبها، ثم خروج بوجه آخر ومال وذاكرة لا ترحم.",
      en: "Fourteen years inside for a crime he did not commit, then a return with another face, money, and a memory that does not forgive.",
    },
  },
  {
    id: "2147-en",
    seriesId: "2147",
    part: 1,
    lang: "en",
    status: "published",
    published: "2026-12-13",
    youtubeId: "DB6YUueYNsU",
    durationSec: 2497,
    title: "2147 | Adam Dantes: Jailed 14 Years for What He Didn't Do",
    hook: {
      ar: "النسخة الإنجليزية من 2147.",
      en: "The English telling of 2147.",
    },
  },
  {
    id: "sindbad-1-ar",
    seriesId: "sindbad",
    part: 1,
    lang: "ar",
    status: "published",
    published: "2026-12-11",
    youtubeId: "i_lo_ASgCFc",
    durationSec: 191,
    title: "رحلة السندباد - السفرة الأولى | 1: الحمال والبحري",
    hook: {
      ar: "حمال فقير في بغداد يقف على باب يسمع فيه حكاية، فيدخلها إلى الأبد.",
      en: "A poor porter in Baghdad stops at a door to listen to a story, and walks into it for good.",
    },
  },
  {
    id: "sindbad-2-ar",
    seriesId: "sindbad",
    part: 2,
    lang: "ar",
    status: "published",
    published: "2026-12-12",
    youtubeId: "eiMVi-D7q9g",
    durationSec: 197,
    title: "رحلة السندباد - السفرة الأولى | 2: جزيرة السمكة",
    hook: {
      ar: "جزيرة خضراء يطفئ عليها البحارة نارهم، ثم تتحرك.",
      en: "A green island where sailors light their fire, and then the island moves.",
    },
  },
  {
    id: "sindbad-3-ar",
    seriesId: "sindbad",
    part: 3,
    lang: "ar",
    status: "published",
    published: "2026-12-13",
    youtubeId: "44sUKZ9-NCg",
    durationSec: 188,
    title: "رحلة السندباد - السفرة الأولى | 3: الفرس من البحر",
    hook: {
      ar: "فرس يخرج من البحر، وليس في الجزيرة من يملكه.",
      en: "A horse walks out of the sea, and no one on the island owns it.",
    },
  },
  {
    id: "sindbad-4-ar",
    seriesId: "sindbad",
    part: 4,
    lang: "ar",
    status: "published",
    published: "2026-12-14",
    youtubeId: "fhe92WPrBQU",
    durationSec: 189,
    title: "رحلة السندباد - السفرة الأولى | 4: مدينة الملك مهرجان",
    hook: {
      ar: "مدينة تحت الأرض يظهر فيها السندباد من تحت حافر فرس.",
      en: "An underground city where Sindbad surfaces from under a horse's hoof.",
    },
  },
  {
    id: "sindbad-5-ar",
    seriesId: "sindbad",
    part: 5,
    lang: "ar",
    status: "published",
    published: "2026-12-15",
    youtubeId: "Wpl0U70AyzQ",
    durationSec: 174,
    title: "رحلة السندباد - السفرة الأولى | 5: العودة إلى بغداد",
    hook: {
      ar: "العودة إلى بغداد، والهدية التي تحملها اليد لا الحكاية.",
      en: "The return to Baghdad, and the gift carried in the hand rather than in the telling.",
    },
  },
  {
    id: "sindbad-1-en",
    seriesId: "sindbad",
    part: 1,
    lang: "en",
    status: "published",
    published: "2026-12-16",
    youtubeId: "BvOOZw7xanc",
    durationSec: 187,
    title: "Sindbad - The First Voyage | 1: The Porter and the Sailor",
    hook: {
      ar: "النسخة الإنجليزية.",
      en: "The English telling.",
    },
  },
  {
    id: "sindbad-2-en",
    seriesId: "sindbad",
    part: 2,
    lang: "en",
    status: "published",
    published: "2026-12-17",
    youtubeId: "R7Fl-5HOQzQ",
    durationSec: 191,
    title: "Sindbad - The First Voyage | 2: The Island That Was a Fish",
    hook: {
      ar: "النسخة الإنجليزية.",
      en: "The English telling.",
    },
  },
  {
    id: "sindbad-3-en",
    seriesId: "sindbad",
    part: 3,
    lang: "en",
    status: "published",
    published: "2026-12-18",
    youtubeId: "xl4DoXtx--E",
    durationSec: 183,
    title: "Sindbad - The First Voyage | 3: The Grooms of King Mihrjan",
    hook: {
      ar: "النسخة الإنجليزية.",
      en: "The English telling.",
    },
  },
  {
    id: "battuta-1-ar",
    seriesId: "battuta",
    part: 1,
    lang: "ar",
    status: "published",
    published: "2026-12-17",
    youtubeId: "CQfx3fAsU-8",
    durationSec: 969,
    title: "رحلة ابن بطوطة | 1: تحفة النظار في غرائب الأمصار",
    hook: {
      ar: "طنجي يخرج من بيته ولا يعود ثلاثين سنة. الحلقة الأولى من رحلته.",
      en: "A man from Tangier leaves home and does not return for thirty years. The first episode of his journey.",
    },
  },
  // Planned. Dates are the channel's own publishing plan and can move; the site says so
  // wherever it shows them. No video id until the episode is public.
  { id: "sindbad-4-en", seriesId: "sindbad", part: 4, lang: "en", status: "planned", plannedFor: "2026-12-19", plannedTime: "10:00", title: "Sindbad - The First Voyage | 4" },
  { id: "sindbad-5-en", seriesId: "sindbad", part: 5, lang: "en", status: "planned", plannedFor: "2026-12-20", plannedTime: "10:00", title: "Sindbad - The First Voyage | 5" },
  { id: "battuta-1-en", seriesId: "battuta", part: 1, lang: "en", status: "ready", title: "Ibn Battuta | 1: The Travels" },
  { id: "kalila-2-ar", seriesId: "kalila", part: 2, lang: "ar", status: "planned", plannedFor: "2026-12-22", plannedTime: "20:00", title: "كليلة ودمنة الجزء 2: الرجل المعلق في البئر" },
  { id: "kalila-2-en", seriesId: "kalila", part: 2, lang: "en", status: "planned", plannedFor: "2026-12-23", plannedTime: "20:00", title: "Kalila and Dimna Part 2: The Man Hanging in the Well" },
  { id: "kalila-3-ar", seriesId: "kalila", part: 3, lang: "ar", status: "planned", plannedFor: "2026-12-29", plannedTime: "20:00", title: "كليلة ودمنة الجزء 3: محاكمة دمنة" },
  { id: "kalila-3-en", seriesId: "kalila", part: 3, lang: "en", status: "planned", plannedFor: "2026-12-30", plannedTime: "20:00", title: "Kalila and Dimna Part 3: The Trial of Dimna" },
  { id: "kalila-4-ar", seriesId: "kalila", part: 4, lang: "ar", status: "planned", plannedFor: "2027-01-05", plannedTime: "20:00", title: "كليلة ودمنة الجزء 4" },
  { id: "kalila-4-en", seriesId: "kalila", part: 4, lang: "en", status: "planned", plannedFor: "2027-01-06", plannedTime: "20:00", title: "Kalila and Dimna Part 4" },
  { id: "kalila-5-ar", seriesId: "kalila", part: 5, lang: "ar", status: "planned", plannedFor: "2027-01-12", plannedTime: "20:00", title: "كليلة ودمنة الجزء 5: غيلم حمل قردا إلى البحر ثم خانه" },
  { id: "kalila-5-en", seriesId: "kalila", part: 5, lang: "en", status: "planned", plannedFor: "2027-01-13", plannedTime: "20:00", title: "Kalila and Dimna Part 5: The Tortoise Who Betrayed His Friend" },
  { id: "kalila-6-ar", seriesId: "kalila", part: 6, lang: "ar", status: "planned", plannedFor: "2027-01-19", plannedTime: "20:00", title: "كليلة ودمنة الجزء 6" },
  { id: "kalila-6-en", seriesId: "kalila", part: 6, lang: "en", status: "planned", plannedFor: "2027-01-20", plannedTime: "20:00", title: "Kalila and Dimna Part 6" },
  { id: "decision-1-ar", seriesId: "decision", part: 1, lang: "ar", status: "planned", plannedFor: "2027-01-22", plannedTime: "20:00", title: "طارق بن زياد: السفن التي عادت" },
  { id: "decision-1-en", seriesId: "decision", part: 1, lang: "en", status: "planned", plannedFor: "2027-01-23", plannedTime: "20:00", title: "Tariq ibn Ziyad: The Ships That Came Back" },
  { id: "decision-2-ar", seriesId: "decision", part: 2, lang: "ar", status: "in-production", title: "زنوبيا" },
  { id: "decision-3-ar", seriesId: "decision", part: 3, lang: "ar", status: "planned", plannedFor: "2027-02-05", plannedTime: "20:00", title: "صلاح الدين وحطين: الماء قبل السيف" },
  { id: "decision-3-en", seriesId: "decision", part: 3, lang: "en", status: "planned", plannedFor: "2027-02-06", plannedTime: "20:00", title: "Saladin and Hattin: Water Before the Sword" },
  { id: "decision-4-ar", seriesId: "decision", part: 4, lang: "ar", status: "planned", plannedFor: "2027-02-12", plannedTime: "20:00", title: "بطرس الأكبر" },
  { id: "decision-4-en", seriesId: "decision", part: 4, lang: "en", status: "planned", plannedFor: "2027-02-13", plannedTime: "20:00", title: "Peter the Great" },
  { id: "decision-5-ar", seriesId: "decision", part: 5, lang: "ar", status: "in-production", title: "مونتيزوما وكورتيس" },
];

export const STATUS_LABEL = {
  published: { ar: "منشور", en: "Published" },
  planned: { ar: "مجدول", en: "Scheduled" },
  ready: { ar: "جاهز، بلا موعد", en: "Ready, no date set" },
  "in-production": { ar: "قيد الإنتاج", en: "In production" },
};

export function watchUrl(youtubeId) {
  return "https://www.youtube.com/watch?v=" + youtubeId;
}

export function thumbnailUrl(youtubeId) {
  return "https://i.ytimg.com/vi/" + youtubeId + "/hqdefault.jpg";
}
