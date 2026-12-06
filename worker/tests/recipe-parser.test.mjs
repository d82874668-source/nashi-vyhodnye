import test from "node:test";
import assert from "node:assert/strict";
import { isRecipeIntent, extractRecipeTitle, recipeVisualLinks } from "../src/recipe-parser.ts";

test("recognizes standalone Russian recipe requests", () => {
  for (const value of ["рецепты", "Рецепты", "рецепт", "рецепта", "рецептов", "Хочу рецепты"]) {
    assert.equal(isRecipeIntent(value), true, value);
  }
});

test("recognizes natural what-to-cook requests", () => {
  for (const value of ["что приготовить", "что можно приготовить", "чтобы приготовить", "чем накормить"]) {
    assert.equal(isRecipeIntent(value), true, value);
  }
});

test("does not match recipe as part of another word", () => {
  assert.equal(isRecipeIntent("рецептурный справочник"), false);
  assert.equal(isRecipeIntent("обычный разговор"), false);
});

test("extracts a dish title instead of section headings such as Состав", () => {
  assert.equal(extractRecipeTitle("Название блюда: Паста с курицей и зеленью\\n\\nСостав:\\n- Филе\\n- Макароны"), "Паста с курицей и зеленью");
  assert.equal(extractRecipeTitle("Состав:\\n- Филе\\n- Макароны\\n\\nПриготовление:"), "блюдо из перечисленных продуктов");
});

test("visual links search for the actual dish title", () => {
  const links = recipeVisualLinks("Название блюда: Паста с курицей\\nСостав:\\n- Филе");
  assert.match(links, /q=.*Паста/);
  assert.match(links, /search_query=.*Паста/);
  assert.doesNotMatch(links, /Состав/);
});
