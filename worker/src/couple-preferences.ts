export type PreferenceKind = "like" | "dislike" | "visited" | "budget" | "avoid" | "decision";

export function extractCouplePreference(text: string): { kind: PreferenceKind; value: string } | null {
  const raw = text.trim().replace(/\s+/g, " ").replace(/[.!?]+$/, "");
  if (!raw || raw.length > 300) return null;

  const explicit = raw.match(/^(?:катюша[,! ]*)?(?:запомни|запомни пожалуйста|учти на будущее)[: ,—-]*(.+)$/iu);
  const body = (explicit?.[1] || raw).trim().replace(/^что\s+/iu, "");

  const budget = body.match(/(?:наш|общий|обычный)?\s*бюджет(?:\s+на\s+(?:выходные|свидание|досуг|поход))?\s*(?:—|:|до|около|примерно)?\s*(\d[\d\s]*(?:[.,]\d+)?)\s*(манат(?:а|ов)?|azn|₼|руб(?:лей|ля)?|р(?:уб)?\.?|usd|\$|евро|€)/iu)
    || body.match(/(?:на\s+двоих\s+)?до\s*(\d[\d\s]*(?:[.,]\d+)?)\s*(манат(?:а|ов)?|azn|₼|руб(?:лей|ля)?|р(?:уб)?\.?|usd|\$|евро|€)(?:\s+на\s+(?:двоих|вечер|выходные|свидание))?/iu);
  if (budget) return { kind: "budget", value: budget[0].replace(/^(?:наш|общий|обычный)\s+/iu, "").replace(/\s+/g, " ").trim().toLocaleLowerCase("ru") };

  const patterns: Array<[PreferenceKind, RegExp]> = [
    ["visited", /^(?:мы\s+)?(?:уже\s+)?(?:были|посещали|ходили|ездили)\s+(?:в|на|к)\s+(.+)$/iu],
    ["dislike", /^(?:мы\s+)?(?:не\s+любим|не\s+любим\s+ходить|не\s+хотим|нам\s+не\s+нравится|нам\s+не\s+понравилось|нам\s+не\s+зашл(?:о|и|а)|не\s+заход(?:ит|ят)|не\s+зашл(?:о|и|а)|это\s+не\s+наше|не\s+наш\s+формат)\s+(.+)$/iu],
    ["avoid", /^(?:мы\s+)?(?:не\s+предлагай|исключи|больше\s+не\s+предлагай|не\s+надо\s+предлагать|давай\s+без)\s+(.+)$/iu],
    ["like", /^(?:мы\s+)?(?:любим|нам\s+нравится|нам\s+понравилось|предпочитаем|обожаем|хотим\s+чаще)\s+(.+)$/iu],
    ["decision", /^(?:мы\s+)?(?:решили|договорились|выбрали|остановились\s+на|план\s+такой)\s+(.+)$/iu]
  ];
  for (const [kind, re] of patterns) {
    const m = body.match(re);
    if (m?.[1]) {
      const value = m[1].replace(/^(?:что\s+)?/iu, "").trim();
      if (value.length >= 2 && value.length <= 180) return { kind, value };
    }
  }
  if (explicit) {
    const m = body.match(/^(?:мы\s+)?(?:любим|нам\s+нравится)\s+(.+)$/iu);
    if (m?.[1]) return { kind: "like", value: m[1].trim() };
  }
  return null;
}


export type ImplicitPreferenceSignal = {
  kind: "like" | "dislike";
  value: string;
  scope: "individual" | "shared";
};

export function extractImplicitCoupleSignal(text: string): ImplicitPreferenceSignal | null {
  const raw = String(text || "").trim().replace(/\s+/g, " ").replace(/[.!?]+$/, "");
  if (!raw || raw.length > 280) return null;

  const patterns: Array<[ImplicitPreferenceSignal["kind"], ImplicitPreferenceSignal["scope"], RegExp]> = [
    ["like", "shared", /^(?:нам|мы)\s+(?:очень\s+)?(?:понравил(?:ось|ась|ись)|зашл(?:о|а|и)|запомнил(?:ось|ась|ись)|нравится|любим|обожаем)\s+(.+)$/iu],
    ["like", "shared", /^(?:мы)\s+(?:классно|отлично|здорово)\s+провели\s+время\s+(?:в|на|с)\s+(.+)$/iu],
    ["like", "shared", /^(?:мы)\s+кайфанули\s+от\s+(.+)$/iu],
    ["dislike", "shared", /^(?:нам|мы)\s+(?:совсем\s+)?(?:не\s+понравил(?:ось|ась|ись)|не\s+зашл(?:о|а|и)|не\s+нравится|не\s+любим|не\s+по\s+душе)\s+(.+)$/iu],
    ["like", "individual", /^(?:мне|я)\s+(?:очень\s+)?(?:понравил(?:ось|ась|ись)|зашл(?:о|а|и)|по\s+душе|нравится|люблю|обожаю|предпочитаю)\s+(.+)$/iu],
    ["dislike", "individual", /^(?:мне|я)\s+(?:совсем\s+)?(?:не\s+понравил(?:ось|ась|ись)|не\s+зашл(?:о|а|и)|не\s+нравится|не\s+люблю|не\s+по\s+душе|терпеть\s+не\s+могу)\s+(.+)$/iu]
  ];
  for (const [kind, scope, pattern] of patterns) {
    const match = raw.match(pattern);
    const value = match?.[1]?.trim().replace(/^(?:вот\s+)?/iu, "").replace(/[.!?]+$/, "");
    if (!value || value.length < 3 || value.length > 120) continue;
    if (/^(?:это|так|всё|все|сегодня|сейчас|вообще|да|нет|очень|просто)$/iu.test(value)) continue;
    // Keep this memory focused on leisure and shared outings, not passing opinions about unrelated topics.
    if (!/(?:прогул|мор|пляж|парк|кафе|ресторан|кухн|еда|кино|фильм|музе|театр|клуб|концерт|музык|спа|хамам|бан|бассейн|поезд|путешеств|поход|горы|природ|набереж|велосипед|велопрогул|боулинг|картинг|квест|настольн|игр|аттракцион|зоопарк|выставк|шопинг|торгов(?:ый|ого)\s+центр|тих|спокойн|шумн|активн|отдых|виды|закат|рассвет)/iu.test(value)) continue;
    return { kind, scope, value };
  }
  return null;
}


export function normalizeImplicitSignalKey(value: string): string {
  const suffixes = [
    "иями","ями","ами","ого","ему","ому","иях","иях","ыми","ими","его","ому",
    "ее","ые","ое","ая","яя","ую","юю","ый","ий","ой","ым","им","ом","ем","ах","ях","ам","ям",
    "ов","ев","ей","ью","ия","ие","ии","ы","и","а","я","у","ю","е","о"
  ];
  return String(value || "")
    .toLocaleLowerCase("ru")
    .replace(/ё/g, "е")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      if (word.length < 4) return word;
      for (const suffix of suffixes) {
        if (word.length - suffix.length >= 3 && word.endsWith(suffix)) {
          return word.slice(0, -suffix.length);
        }
      }
      return word;
    })
    .join(" ");
}

export type CoupleHistoryEvent = {
  event: "chosen" | "rejected" | "liked";
  option: string;
  reason: string;
};

export function extractCoupleHistoryEvent(text: string): CoupleHistoryEvent | null {
  const raw = String(text || "").trim().replace(/\s+/g, " ").replace(/[.!?]+$/, "");
  if (!raw || raw.length > 500) return null;
  const patterns: Array<[CoupleHistoryEvent["event"], RegExp]> = [
    ["chosen", /^(?:(?:мы|я)\s+)?(?:в итоге\s+)?(?:выбрали|остановились на|решили пойти в|решили поехать в)\s+(.+?)\s+(?:потому что|так как|ведь|из-за того что)\s+(.+)$/iu],
    ["rejected", /^(?:(?:мы|я)\s+)?(?:отказались от|не выбрали|вычеркнули|решили не идти в|решили не ехать в)\s+(.+?)\s+(?:потому что|так как|ведь|из-за того что)\s+(.+)$/iu],
    ["liked", /^(?:(?:нам|мне)\s+)?(?:понравилось|запомнилось|особенно понравилось)\s+(.+?)\s+(?:потому что|так как|из-за того что)\s+(.+)$/iu]
  ];
  for (const [event, pattern] of patterns) {
    const match = raw.match(pattern);
    const option = match?.[1]?.trim().replace(/^[«"']|[»"']$/g, "").replace(/[.,;:!?]+$/g, "").trim();
    const reason = match?.[2]?.trim();
    if (!option || !reason || option.length < 2 || option.length > 120 || reason.length < 3 || reason.length > 240) continue;
    if (/^(?:это|так|всё|все|что-то|ничего)$/iu.test(option)) continue;
    return { event, option, reason };
  }
  return null;
}


/** Conservative place-name comparison: normalize spelling, but never match by a partial word sequence. */
export function samePlaceLabel(left: unknown, right: unknown): boolean {
  const a = normalizeImplicitSignalKey(String(left || ""));
  const b = normalizeImplicitSignalKey(String(right || ""));
  return Boolean(a && b && a === b);
}
