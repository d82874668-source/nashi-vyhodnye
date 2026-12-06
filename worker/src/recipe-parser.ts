export function isRecipeIntent(text: string): boolean {
  // JavaScript \b treats only ASCII letters as word characters, so it fails before Cyrillic.
  return /(?:^|[^\p{L}\p{N}_])рецепт(?:ы|а|ов)?(?:$|[^\p{L}\p{N}_])|(?:^|[^\p{L}\p{N}_])что\s+(?:можно\s+)?приготовить(?:$|[^\p{L}\p{N}_])|(?:^|[^\p{L}\p{N}_])чтобы\s+приготовить(?:$|[^\p{L}\p{N}_])|(?:^|[^\p{L}\p{N}_])чем\s+накормить(?:$|[^\p{L}\p{N}_])/iu.test(String(text || ""));
}
