export function isRecipeIntent(text: string): boolean {
  // JavaScript \b treats only ASCII letters as word characters, so it fails before Cyrillic.
  return /(?:^|[^\p{L}\p{N}_])рецепт(?:ы|а|ов)?(?:$|[^\p{L}\p{N}_])|(?:^|[^\p{L}\p{N}_])что\s+(?:можно\s+)?приготовить(?:$|[^\p{L}\p{N}_])|(?:^|[^\p{L}\p{N}_])чтобы\s+приготовить(?:$|[^\p{L}\p{N}_])|(?:^|[^\p{L}\p{N}_])чем\s+накормить(?:$|[^\p{L}\p{N}_])/iu.test(String(text || ""));
}

export function extractRecipeTitle(answer: string): string {
  const lines = String(answer || "").split(/\r?\n/).map(line =>
    line.replace(/^\s*(?:#{1,6}\s*)?/, "").replace(/\*{1,2}/g, "").replace(/\s+/g, " ").trim()
  ).filter(Boolean);
  const explicit = lines.find(line => /^(?:название блюда|название|блюдо)\s*:/iu.test(line));
  if (explicit) {
    const title = explicit.replace(/^(?:название блюда|название|блюдо)\s*:\s*/iu, "").trim();
    if (title && title.length <= 100) return title;
  }
  const ignored = /^(?:состав|ингредиенты|приготовление|инструкция|шаги|рецепт|наглядно)\s*:?$/iu;
  for (const line of lines) {
    if (/^\s*[-•*]\s*/u.test(line)) continue;
    const clean = line.replace(/^[^\p{L}\p{N}]+/u, "").replace(/^\d+[.)]\s*/, "").trim();
    if (!clean || ignored.test(clean) || /^(?:состав|ингредиенты|приготовление|инструкция|шаги)\s*:/iu.test(clean)) continue;
    if (clean.length >= 4 && clean.length <= 100 && !/^[-•]/.test(clean)) return clean;
  }
  return "блюдо из перечисленных продуктов";
}

export function recipeVisualLinks(answer: string): string {
  const title = extractRecipeTitle(answer);
  const query = encodeURIComponent(title + " рецепт");
  const videoQuery = encodeURIComponent(title + " пошаговое приготовление");
  return "**Наглядно:**\nФото блюда: https://www.google.com/search?tbm=isch&q=" + query +
    "\nВидео приготовления: https://www.youtube.com/results?search_query=" + videoQuery;
}
