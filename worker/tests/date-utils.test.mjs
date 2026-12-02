import test from "node:test";
import assert from "node:assert/strict";
import { isDay } from "../src/date-utils.ts";

test("accepts valid ISO calendar dates, including leap days", () => {
  assert.equal(isDay("2026-12-02"), true);
  assert.equal(isDay("2024-02-29"), true);
});

test("rejects impossible calendar dates", () => {
  assert.equal(isDay("2026-02-29"), false);
  assert.equal(isDay("2026-02-31"), false);
  assert.equal(isDay("2026-13-01"), false);
  assert.equal(isDay("2026-2-01"), false);
  assert.equal(isDay(null), false);
});
