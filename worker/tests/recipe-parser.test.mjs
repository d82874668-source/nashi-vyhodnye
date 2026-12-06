import test from "node:test";
import assert from "node:assert/strict";
import { isRecipeIntent } from "../src/recipe-parser.ts";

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
