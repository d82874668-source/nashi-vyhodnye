import test from "node:test";
import assert from "node:assert/strict";
import { isDay, yearlyOccurrence } from "../src/date-utils.ts";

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


test("maps yearly February 29 events to February 28 in non-leap years", () => {
  assert.equal(yearlyOccurrence("2024-02-29", 2027), "2027-02-28");
  assert.equal(yearlyOccurrence("2024-02-29", 2028), "2028-02-29");
});

test("preserves other annual dates and rejects invalid inputs", () => {
  assert.equal(yearlyOccurrence("2024-05-17", 2027), "2027-05-17");
  assert.equal(yearlyOccurrence("2026-02-31", 2027), null);
});
