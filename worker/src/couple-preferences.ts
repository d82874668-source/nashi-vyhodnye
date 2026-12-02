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
export function matchesPlaceReference(placeName: unknown, references: unknown[]): boolean {
  const normalize = (value: unknown) => String(value || "")
    .toLocaleLowerCase("ru")
    .replace(/ё/g, "е")
    .replace(/[«»"'.,!?()]/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  const candidate = normalize(placeName);
  if (!candidate) return false;
  const generic = new Set(["парк", "кафе", "ресторан", "клуб", "центр", "торговый", "развлекательный", "комплекс", "улица", "площадь", "музей", "бар", "сквер", "набережная"]);
  const candidateTokens = candidate.split(" ").filter(token => token.length >= 4 && !generic.has(token));
  for (const reference of references) {
    const target = normalize(reference);
    if (!target) continue;
    if (candidate === target) return true;
    if (Math.min(candidate.length, target.length) >= 8 && (candidate.includes(target) || target.includes(candidate))) return true;
    const targetTokens = target.split(" ").filter(token => token.length >= 4 && !generic.has(token));
    const shared = candidateTokens.filter(token => targetTokens.includes(token));
    if (shared.length >= 2 || shared.some(token => token.length >= 7)) return true;
  }
  return false;
}

export function samePlaceLabel(left: unknown, right: unknown): boolean {
  const a = normalizeImplicitSignalKey(String(left || ""));
  const b = normalizeImplicitSignalKey(String(right || ""));
  return Boolean(a && b && a === b);
}


export type CoupleProfileInput = {
  preferences?: any[];
  signals?: any[];
  reviews?: any[];
  memories?: any[];
  decisions?: any[];
};

/** Build a compact, attributed profile from existing pair memories; never promote one person's view to a shared rule. */
export function buildCoupleProfile(input: CoupleProfileInput) {
  const preferences = Array.isArray(input.preferences) ? input.preferences : [];
  const signals = Array.isArray(input.signals) ? input.signals : [];
  const reviews = Array.isArray(input.reviews) ? input.reviews : [];
  const memories = Array.isArray(input.memories) ? input.memories : [];
  const decisions = Array.isArray(input.decisions) ? input.decisions : [];
  const authorOf = (row: any) => String(row?.author_name || row?.created_by || "участник пары").slice(0, 60);
  const recentPreferences = preferences.slice(0, 12).map(row => ({
    kind: String(row.kind || ""),
    value: String(row.value || "").slice(0, 140),
    author: authorOf(row),
    recorded_at: row.created_at || null
  })).filter(row => row.kind && row.value);
  const signalGroups = new Map<string, any[]>();
  for (const row of signals) {
    const scope = row.scope === "shared" ? "shared" : "individual";
    const key = String(row.kind || "") + "|" + scope + "|" + normalizeImplicitSignalKey(String(row.signal_key || row.value || ""));
    if (key.endsWith("|")) continue;
    const group = signalGroups.get(key) || [];
    group.push(row);
    signalGroups.set(key, group);
  }
  const stableSignals = [...signalGroups.values()].flatMap(group => {
    const scope = group[0].scope === "shared" ? "shared" : "individual";
    const authors = [...new Set(group.map(authorOf))];
    const row = group.sort((a,b) => String(b.last_seen || "").localeCompare(String(a.last_seen || "")))[0];
    const confirmed = scope === "shared"
      ? group.some(item => (Number(item.hits) || 1) >= 2)
      : group.some(item => (Number(item.hits) || 1) >= 2) || authors.length >= 2;
    if (!confirmed) return [];
    return [{
      kind: String(row.kind || ""),
      value: String(row.value || "").slice(0, 100),
      scope: scope === "shared" ? "shared" : authors.length >= 2 ? "individually_confirmed_by_multiple" : "individual",
      authors,
      confirmations: group.reduce((sum, item) => sum + Math.max(1, Number(item.hits) || 1), 0),
      last_seen: row.last_seen || null
    }];
  }).slice(0, 10);
  const conflictGroups = new Map<string, any[]>();
  for (const signal of stableSignals) {
    const key = normalizeImplicitSignalKey(String(signal.value || ""));
    if (!key) continue;
    const group = conflictGroups.get(key) || [];
    group.push(signal);
    conflictGroups.set(key, group);
  }
  const preferenceConflicts = [...conflictGroups.values()]
    .filter(group => group.some(x => x.kind === "like") && group.some(x => x.kind === "dislike"))
    .map(group => ({
      topic: group[0].value,
      positions: group.map(x => ({
        kind: x.kind,
        scope: x.scope,
        authors: x.authors,
        value: x.value
      }))
    })).slice(0, 6);
  const ratedPlaces = reviews.slice(0, 12).filter(row => row.name && Number.isFinite(Number(row.rating))).map(row => ({
    place: String(row.name).slice(0, 100),
    rating: Number(row.rating),
    comment: String(row.comment || "").slice(0, 180),
    city: String(row.city || ""),
    updated_at: row.updated_at || null
  }));
  const recentVisits = memories.slice(0, 8).filter(row => row.place || row.title).map(row => ({
    place: String(row.place || row.title).slice(0, 100),
    day: row.day || null,
    rating: row.rating == null ? null : Number(row.rating),
    comment: String(row.comment || "").slice(0, 160)
  }));
  // Low ratings from both the dedicated review list and saved visit memories are hard planner exclusions.
  // Keep the reason and source so the model can explain why a venue was skipped.
  const lowRatedPlaces = [
    ...reviews.filter(row => row.name && Number.isFinite(Number(row.rating)) && Number(row.rating) <= 6).map(row => ({
      place: String(row.name).slice(0, 100),
      rating: Number(row.rating),
      comment: String(row.comment || "").slice(0, 160),
      source: "place_review"
    })),
    ...memories.filter(row => (row.place || row.title) && row.rating != null && Number.isFinite(Number(row.rating)) && Number(row.rating) <= 6).map(row => ({
      place: String(row.place || row.title).slice(0, 100),
      rating: Number(row.rating),
      comment: String(row.comment || "").slice(0, 160),
      source: "visit_memory"
    }))
  ];
  const uniqueLowRatedPlaces = lowRatedPlaces.filter((row, index, all) =>
    all.findIndex(other => samePlaceLabel(other.place, row.place)) === index
  ).slice(0, 12);
  const rejectedOptions = decisions.filter(row => String(row.event || "") === "rejected" && row.option)
    .slice(0, 10).map(row => ({
      option: String(row.option).slice(0, 100),
      reason: String(row.reason || "").slice(0, 160),
      author: authorOf(row)
    }));
  const decisionReasons = decisions.slice(0, 10).map(row => ({
    event: String(row.event || ""),
    option: String(row.option || "").slice(0, 100),
    reason: String(row.reason || "").slice(0, 180),
    author: authorOf(row),
    created_at: row.created_at || null
  })).filter(row => row.event && row.option && row.reason);
  const budgets = recentPreferences.filter(row => row.kind === "budget");
  return {
    explicit_preferences: recentPreferences,
    stable_signals: stableSignals,
    preference_conflicts: preferenceConflicts,
    current_budget: budgets[0] || null,
    memorable_place_experiences: ratedPlaces.filter(row => row.rating >= 9 || row.rating <= 6).slice(0, 8),
    recent_visits: recentVisits,
    low_rated_places: uniqueLowRatedPlaces,
    rejected_options: rejectedOptions,
    decision_reasons: decisionReasons
  };
}
