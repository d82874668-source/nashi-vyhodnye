import test from "node:test";
import assert from "node:assert/strict";
import { coupleDayStatus, isContextualGroupFollowup } from "../src/couple-planning.ts";

test("2/2 cycle alternates two work days and two rest days", () => {
  const anchor = 1000;
  assert.deepEqual(
    Array.from({length: 8}, (_, i) => coupleDayStatus(anchor + i, anchor)),
    ["work", "work", "rest", "rest", "work", "work", "rest", "rest"]
  );
});

test("2/2 cycle remains correct before the anchor date", () => {
  const anchor = 1000;
  assert.deepEqual(
    [-4, -3, -2, -1].map(offset => coupleDayStatus(anchor + offset, anchor)),
    ["work", "work", "rest", "rest"]
  );
});

test("manual calendar overrides take priority over the 2/2 cycle", () => {
  assert.equal(coupleDayStatus(1000, 1000, "vacation"), "vacation");
  assert.equal(coupleDayStatus(1001, 1000, "rest"), "rest");
});

test("the word 'другое' continues an active outing conversation", () => {
  const history = [{ role: "user", content: "Куда сходить в ближайший выходной?" }];
  assert.equal(isContextualGroupFollowup("другое", history), true);
  assert.equal(isContextualGroupFollowup("ЕЩЁ ВАРИАНТЫ", history), true);
});

test("short constraints continue an active outing conversation", () => {
  const history = [{ role: "assistant", content: "Можно сходить в кафе или в парк." }];
  for (const reply of ["подешевле", "поближе", "а если дождь?", "давай", "не подходит"]) {
    assert.equal(isContextualGroupFollowup(reply, history), true, reply);
  }
});

test("short unrelated replies do not start a leisure thread", () => {
  const history = [{ role: "user", content: "Как оплатить интернет?" }];
  assert.equal(isContextualGroupFollowup("другое", history), false);
  assert.equal(isContextualGroupFollowup("да", history), false);
});

test("ordinary questions and long messages are not classified as short follow-ups", () => {
  const history = [{ role: "user", content: "Куда сходить вечером?" }];
  assert.equal(isContextualGroupFollowup("Посоветуй хороший ресторан", history), false);
  assert.equal(isContextualGroupFollowup("а можно что-нибудь другое и подробно рассказать почему", history), false);
});
