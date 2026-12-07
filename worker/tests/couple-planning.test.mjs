import test from "node:test";
import assert from "node:assert/strict";
import { coupleDayStatus, isContextualGroupFollowup, isProactiveGroupConversation, isDirectGroupQuestion } from "../src/couple-planning.ts";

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

test("clear more-options replies continue even if previous answer has no outing keywords", () => {
  const history = [
    { role: "user", content: "Подбери идеи на выходной" },
    { role: "assistant", content: "Можно выбрать один из этих вариантов: A, B или C." }
  ];
  for (const reply of ["ещё варианты", "ЕЩЁ ВАРИАНТЫ", "предложи ещё", "давай другие", "давай ещё варианты", "предложи ещё варианты", "а что ещё?", "покажи ещё", "есть ещё идеи"]) {
    assert.equal(isContextualGroupFollowup(reply, history), true, reply);
  }
});

test("more-options phrase without a recent assistant answer stays quiet", () => {
  const history = [{ role: "user", content: "Сегодня купили продукты" }];
  assert.equal(isContextualGroupFollowup("ещё варианты", history), false);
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


test("the assistant can naturally join broader hints about free time and mood", () => {
  for (const message of [
    "У меня сегодня выходной, а чем заняться — не знаю",
    "Дома сидеть надоело",
    "После работы хочется куда-нибудь выбраться",
    "Скучно сегодня",
    "Погода хорошая, можно погулять"
  ]) assert.equal(isProactiveGroupConversation(message), true, message);
});

test("ordinary personal chat and unrelated topics stay quiet", () => {
  for (const message of [
    "Я сегодня купил новый телефон",
    "Как прошёл твой рабочий день?",
    "Завтра надо оплатить интернет",
    "У меня сегодня был сложный разговор с коллегой"
  ]) assert.equal(isProactiveGroupConversation(message), false, message);
});


test("direct Russian outing questions are detected without a question mark", () => {
  for (const message of ["Куда сходить вечером", "Где нам поесть", "Посоветуй кафе", "Как добраться до парка"]) {
    assert.equal(isDirectGroupQuestion(message), true, message);
  }
});

test("ordinary statements are not treated as direct questions", () => {
  for (const message of ["Сегодня купил телефон", "Завтра работаю", "Хорошая погода"]) {
    assert.equal(isDirectGroupQuestion(message), false, message);
  }
});


test("planner excludes quests, horror rooms and VR experiences by category or venue name", async () => {
  const { isExcludedActivity } = await import("../src/couple-planning.ts");
  for (const place of [
    { name: "Quest Room", category: "escape_room" },
    { name: "Комната страха", category: "entertainment" },
    { name: "VR Arena", category: "arcade" },
    { name: "Virtual Reality Club", category: "entertainment" },
    { name: "Квест-комната", category: "other" },
    { name: "Horror House", category: "other" },
    { name: "VR", category: "other" },
    { name: "Клуб виртуальной реальности", category: "entertainment" }
  ]) assert.equal(isExcludedActivity(place), true, place.name);
  for (const place of [
    { name: "Bowling City", category: "bowling" },
    { name: "Компьютерный клуб", category: "pc_club" },
    { name: "Игровой зал", category: "arcade" },
    { name: "Картинг", category: "karting" },
    { name: "Бильярд", category: "billiards" }
  ]) assert.equal(isExcludedActivity(place), false, place.name);
});
