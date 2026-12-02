export type PreferenceKind = "like" | "dislike" | "visited" | "budget" | "avoid" | "decision";

export function extractCouplePreference(text: string): { kind: PreferenceKind; value: string } | null {
  const raw = text.trim().replace(/\\s+/g, " ").replace(/[.!?]+$/, "");
  if (!raw || raw.length > 300) return null;

  const explicit = raw.match(/^(?:катюша[,! ]*)?(?:запомни|запомни пожалуйста|учти на будущее)[: ,—-]*(.+)$/iu);
  const body = (explicit?.[1] || raw).trim().replace(/^что\\s+/iu, "");

  const budget = body.match(/(?:наш|общий|обычный)?\\s*бюджет(?:\\s+на\\s+(?:выходные|свидание|досуг|поход))?\\s*(?:—|:|до|около|примерно)?\\s*(\\d[\\d\\s]*(?:[.,]\\d+)?)\\s*(манат(?:а|ов)?|azn|₼|руб(?:лей|ля)?|р(?:уб)?\\.?|usd|\\$|евро|€)/iu)
    || body.match(/(?:на\\s+двоих\\s+)?до\\s*(\\d[\\d\\s]*(?:[.,]\\d+)?)\\s*(манат(?:а|ов)?|azn|₼|руб(?:лей|ля)?|р(?:уб)?\\.?|usd|\\$|евро|€)(?:\\s+на\\s+(?:двоих|вечер|выходные|свидание))?/iu);
  if (budget) return { kind: "budget", value: budget[0].replace(/^(?:наш|общий|обычный)\\s+/iu, "").replace(/\\s+/g, " ").trim() };

  const patterns: Array<[PreferenceKind, RegExp]> = [
    ["visited", /^(?:мы\\s+)?(?:уже\\s+)?(?:были|посещали|ходили|ездили)\\s+(?:в|на|к)\\s+(.+)$/iu],
    ["dislike", /^(?:мы\\s+)?(?:не\\s+любим|не\\s+любим\\s+ходить|не\\s+хотим|нам\\s+не\\s+нравится|нам\\s+не\\s+понравилось|нам\\s+не\\s+зашл(?:о|и|а)|не\\s+заход(?:ит|ят)|не\\s+зашл(?:о|и|а)|это\\s+не\\s+наше|не\\s+наш\\s+формат)\\s+(.+)$/iu],
    ["avoid", /^(?:мы\\s+)?(?:не\\s+предлагай|исключи|больше\\s+не\\s+предлагай|не\\s+надо\\s+предлагать|давай\\s+без)\\s+(.+)$/iu],
    ["like", /^(?:мы\\s+)?(?:любим|нам\\s+нравится|нам\\s+понравилось|предпочитаем|обожаем|хотим\\s+чаще)\\s+(.+)$/iu],
    ["decision", /^(?:мы\\s+)?(?:решили|договорились|выбрали|остановились\\s+на|план\\s+такой)\\s+(.+)$/iu]
  ];
  for (const [kind, re] of patterns) {
    const m = body.match(re);
    if (m?.[1]) {
      const value = m[1].replace(/^(?:что\\s+)?/iu, "").trim();
      if (value.length >= 2 && value.length <= 180) return { kind, value };
    }
  }
  if (explicit) {
    const m = body.match(/^(?:мы\\s+)?(?:любим|нам\\s+нравится)\\s+(.+)$/iu);
    if (m?.[1]) return { kind: "like", value: m[1].trim() };
  }
  return null;
}
