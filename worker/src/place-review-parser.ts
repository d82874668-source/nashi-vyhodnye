export type PlaceReviewInput = { name: string; city: string; address: string; rating: number; comment: string };

export function extractPlaceReview(text: string): PlaceReviewInput | null {
  const raw = text.trim().replace(/\s+/g, " ").replace(/[.!?]+$/, "");
  if (!raw || raw.length > 1200) return null;
  const score = raw.match(/(?:оценка(?:\s+места)?\s*(?:на)?\s*[:—-]?\s*|рейтинг\s*[:—-]?\s*|(?:нам\s+)?став(?:лю|им)\s+)(10|[1-9])(?:\s*(?:из\s*10|\/\s*10|балл(?:ов|а)?))?/iu)
    || raw.match(/\b(10|[1-9])\s*\/\s*10\b/u);
  if (!score) return null;
  const rating = Number(score[1]);
  if (rating < 1 || rating > 10) return null;

  const addressMatch = raw.match(/по адресу\s+(.+?)(?=\s*(?:,?\s*(?:нам|мне|оценка|рейтинг|там|но|потому что)\b)|$)/iu);
  const address = (addressMatch?.[1] || "").replace(/[;,]+$/, "").trim();
  const cityMatch = raw.match(/\bв\s+([А-ЯЁ][а-яё-]+(?:\s+[А-ЯЁ][а-яё-]+){0,2})/u);
  const city = cityMatch?.[1] || "";

  let head = raw.slice(0, Math.min(...[addressMatch?.index, cityMatch?.index, score.index].filter((n): n is number => n !== undefined)));
  head = head.replace(/^(?:оцените|оцени|запиши отзыв на|добавь отзыв на)\s+/iu, "");
  head = head.replace(/^(?:ресторан|кафе|бар|отель|заведение|место)\s+/iu, "");
  head = head.replace(/\s+(?:в\s+[А-ЯЁ][а-яё-]+(?:\s+[А-ЯЁ][а-яё-]+){0,2})$/u, "");
  const name = head.replace(/[,:—-]+$/, "").trim();
  if (name.length < 2 || name.length > 120) return null;

  const commentStart = raw.search(/(?:нам\s+(?:это\s+место\s+)?не\s+понравил|мне\s+не\s+понравил|там\s+|плюсы|минусы|потому что|но\s+)/iu);
  let comment = commentStart >= 0 ? raw.slice(commentStart).trim() : "";
  comment = comment.replace(/^(?:нам\\s+(?:это\\s+место\\s+)?не\\s+понравилось[, ]*|мне\\s+не\\s+понравилось[, ]*|там\\s+|но\\s+)/iu, "").replace(/(?:оценка(?:\\s+места)?\\s*(?:на)?\\s*[:—-]?\\s*|рейтинг\\s*[:—-]?\\s*)?(?:10|[1-9])(?:\\s*(?:из\\s*10|\\/\\s*10|балл(?:ов|а)?))?/iu, "").replace(/^[,.;: ]+/, "").trim();
  comment = comment.slice(0, 1000);
  return { name, city, address, rating, comment };
}
