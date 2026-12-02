import test from "node:test";
import assert from "node:assert/strict";
import { extractGroupTask, isTaskIntent } from "../src/task-parser.ts";
import { extractCoupleHistoryEvent, samePlaceLabel, buildCoupleProfile, matchesPlaceReference } from "../src/couple-preferences.ts";

const format = (timestamp) => new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Asia/Baku", weekday: "long", day: "numeric", month: "long",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23"
}).format(new Date(timestamp * 1000));

test("Russian reminder phrase with tomorrow and time is parsed", () => {
  const task = extractGroupTask("завтра нужно решить вопрос с Рокси в 14 мне будет удобно");
  assert.ok(task);
  assert.equal(task.title, "Решить вопрос с Рокси");
  assert.match(format(task.dueAt), /14:00/);
  assert.match(format(task.dueAt), /четверг|пятница|суббота|воскресенье|понедельник|вторник|среда/);
});

test("weekday action phrase without a reminder cue is parsed", () => {
  const task = extractGroupTask("в пятницу оплатить счёт");
  assert.ok(task);
  assert.equal(task.title, "Оплатить счёт");
  assert.match(format(task.dueAt), /пятница/);
});

test("day-after-tomorrow action phrase is parsed", () => {
  const task = extractGroupTask("послезавтра записаться к врачу");
  assert.ok(task);
  assert.equal(task.title, "Записаться к врачу");
});

test("ordinary leisure question is not treated as a task", () => {
  assert.equal(extractGroupTask("Куда сходить завтра в 14, если будет дождь?"), null);
});

test("task without a date is left for the assistant", () => {
  assert.equal(extractGroupTask("Нужно решить вопрос с Рокси"), null);
});

test("invalid clock time is rejected", () => {
  assert.equal(extractGroupTask("завтра нужно решить вопрос в 25"), null);
});

test("task without a date is recognized as a task intent", () => {
  assert.equal(isTaskIntent("Нужно решить вопрос с Рокси"), true);
  assert.equal(extractGroupTask("Нужно решить вопрос с Рокси"), null);
});

test("reflexive infinitive is recognized as a dated task", () => {
  const task = extractGroupTask("послезавтра записаться к врачу");
  assert.ok(task);
  assert.equal(task.title, "Записаться к врачу");
});

test("task intent detector does not hijack a leisure request", () => {
  assert.equal(isTaskIntent("Куда сходить завтра вечером?"), false);
});

import { extractCouplePreference } from "../src/couple-preferences.ts";

test("captures liked activities", () => {
  assert.deepEqual(extractCouplePreference("Мы любим спокойные прогулки"), { kind: "like", value: "спокойные прогулки" });
});

test("captures disliked activities", () => {
  assert.deepEqual(extractCouplePreference("Нам не нравится шумные клубы"), { kind: "dislike", value: "шумные клубы" });
});

test("captures visited places", () => {
  assert.deepEqual(extractCouplePreference("Мы уже были в Бакинском зоопарке"), { kind: "visited", value: "Бакинском зоопарке" });
});

test("captures couple budget with currency", () => {
  assert.deepEqual(extractCouplePreference("Наш бюджет на свидание до 80 манатов"), { kind: "budget", value: "бюджет на свидание до 80 манатов" });
});

test("captures explicit remember requests", () => {
  assert.deepEqual(extractCouplePreference("Запомни, что мы любим море"), { kind: "like", value: "море" });
});

import { extractPlaceReview } from "../src/place-review-parser.ts";

test("extracts a detailed restaurant review from natural Telegram text", () => {
  assert.deepEqual(
    extractPlaceReview("Ресторан Высоцкий в Екатеринбурге по адресу улица Пушкина 60, нам это место не понравилось оценка 5. Там не очень ремонт и меню"),
    { name: "Высоцкий", city: "Екатеринбурге", address: "улица Пушкина 60", rating: 5, comment: "Там не очень ремонт и меню" }
  );
});

test("does not treat an ordinary mention without a score as a review", () => {
  assert.equal(extractPlaceReview("Высоцкий в Екатеринбурге, нам не понравилось меню"), null);
});

test("accepts a ten point rating", () => {
  assert.equal(extractPlaceReview("Кафе Лето в Баку, оценка 10 из 10").rating, 10);
});

test("captures explicit visited and disliked memories", () => {
  assert.deepEqual(extractCouplePreference("Запомни, что мы уже были в Sea Breeze"), { kind: "visited", value: "Sea Breeze" });
  assert.deepEqual(extractCouplePreference("Запомни, что нам не зашли шумные клубы"), { kind: "dislike", value: "шумные клубы" });
});

test("captures places the couple does not want recommended", () => {
  assert.deepEqual(extractCouplePreference("Не надо предлагать кальянные"), { kind: "avoid", value: "кальянные" });
});


test("recognizes date-prefixed action tasks without a reminder cue", () => {
  assert.equal(isTaskIntent("Завтра купить продукты"), true);
  assert.equal(isTaskIntent("В пятницу оплатить счёт"), true);
  assert.equal(isTaskIntent("Послезавтра записаться к врачу"), true);
  assert.equal(isTaskIntent("Куда сходить завтра вечером?"), false);
});

test("captures natural couple decisions without creating calendar events", () => {
  assert.deepEqual(
    extractCouplePreference("Мы решили поехать в Шеки в субботу"),
    { kind: "decision", value: "поехать в Шеки в субботу" }
  );
});

test("captures a simple shared outing budget", () => {
  assert.deepEqual(
    extractCouplePreference("До 50 манат на двоих"),
    { kind: "budget", value: "до 50 манат на двоих" }
  );
});

test("captures softer exclusions", () => {
  assert.deepEqual(
    extractCouplePreference("Давай без шумных клубов"),
    { kind: "avoid", value: "шумных клубов" }
  );
});

import { extractImplicitCoupleSignal, normalizeImplicitSignalKey } from "../src/couple-preferences.ts";

test("detects an informal shared positive outing signal", () => {
  assert.deepEqual(extractImplicitCoupleSignal("Нам очень зашло море"), {
    kind: "like", scope: "shared", value: "море"
  });
});

test("detects an informal individual negative outing signal", () => {
  assert.deepEqual(extractImplicitCoupleSignal("Мне не понравились шумные клубы"), {
    kind: "dislike", scope: "individual", value: "шумные клубы"
  });
});

test("does not turn an unrelated passing opinion into an outing preference", () => {
  assert.equal(extractImplicitCoupleSignal("Мне очень нравится эта погода"), null);
});

test("does not infer a preference from an ambiguous short reply", () => {
  assert.equal(extractImplicitCoupleSignal("Мне понравилось"), null);
});

test("detects casual positive feedback after an outing", () => {
  assert.deepEqual(extractImplicitCoupleSignal("Мы кайфанули от моря"), {
    kind: "like", scope: "shared", value: "моря"
  });
});

test("normalizes Russian case endings to the same preference key", () => {
  assert.equal(normalizeImplicitSignalKey("море"), normalizeImplicitSignalKey("моря"));
  assert.equal(normalizeImplicitSignalKey("морем"), normalizeImplicitSignalKey("море"));
});

test("matches adjective and noun forms across partners", () => {
  assert.equal(
    normalizeImplicitSignalKey("шумные клубы"),
    normalizeImplicitSignalKey("шумный клуб")
  );
});


test("remembers why the couple chose a place", () => {
  assert.deepEqual(extractCoupleHistoryEvent("Мы выбрали Sea Breeze, потому что там можно спокойно гулять у моря"), {
    event: "chosen", option: "Sea Breeze", reason: "там можно спокойно гулять у моря"
  });
});

test("remembers why an option was rejected", () => {
  assert.deepEqual(extractCoupleHistoryEvent("Мы отказались от шумного клуба, потому что хотелось спокойно отдохнуть"), {
    event: "rejected", option: "шумного клуба", reason: "хотелось спокойно отдохнуть"
  });
});

test("does not infer a decision reason without an explicit reason", () => {
  assert.equal(extractCoupleHistoryEvent("Мы выбрали Sea Breeze"), null);
});


test("normalizes equivalent place labels without matching ambiguous partial names", () => {
  assert.equal(samePlaceLabel("Sea Breeze!", "sea breeze"), true);
  assert.equal(samePlaceLabel("Шумные клубы", "шумный клуб"), true);
  assert.equal(samePlaceLabel("Клуб", "Клуб на набережной"), false);
  assert.equal(samePlaceLabel("Sea Breeze", "Sea Breeze Beach"), false);
});


test("builds a compact couple profile without confusing individual and shared preferences", () => {
  const profile = buildCoupleProfile({
    preferences: [
      { kind: "budget", value: "до 80 манатов", created_by: 101, created_at: "2026-12-02" },
      { kind: "like", value: "спокойные прогулки", created_by: 101, created_at: "2026-12-01" }
    ],
    signals: [
      { kind: "like", scope: "individual", signal_key: "тихие прогулки", value: "тихие прогулки", created_by: 101, author_name: "Алексей", hits: 1 },
      { kind: "like", scope: "individual", signal_key: "уютные кафе", value: "уютные кафе", created_by: 101, author_name: "Алексей", hits: 1 },
      { kind: "like", scope: "individual", signal_key: "уютные кафе", value: "уютные кафе", created_by: 202, author_name: "Мария", hits: 1 }
    ],
    reviews: [
      { name: "Место А", rating: 10, comment: "Красивый вид" },
      { name: "Место Б", rating: 5, comment: "Было шумно" }
    ],
    memories: [{ place: "Место А", day: "2026-11-20", rating: 10, comment: "Понравился вид" }],
    decisions: [{ event: "rejected", option: "Клуб", reason: "хотелось тишины", author_name: "Алексей" }]
  });
  assert.equal(profile.current_budget.value, "до 80 манатов");
  assert.equal(profile.stable_signals.length, 1);
  assert.equal(profile.stable_signals[0].scope, "individually_confirmed_by_multiple");
  assert.deepEqual(profile.stable_signals[0].authors, ["Алексей", "Мария"]);
  assert.equal(profile.memorable_place_experiences.length, 2);
  assert.equal(profile.decision_reasons[0].reason, "хотелось тишины");
});


test("does not let a one-off shared signal become a stable preference", () => {
  const profile = buildCoupleProfile({ signals: [
    { kind: "like", scope: "shared", signal_key: "море", value: "море", author_name: "Алексей", hits: 1 }
  ]});
  assert.equal(profile.stable_signals.length, 0);
});

test("repeated individual preference stays attributed to its author", () => {
  const profile = buildCoupleProfile({ signals: [
    { kind: "like", scope: "individual", signal_key: "тихие прогулки", value: "тихие прогулки", author_name: "Алексей", hits: 3 }
  ]});
  assert.equal(profile.stable_signals.length, 1);
  assert.equal(profile.stable_signals[0].scope, "individual");
  assert.deepEqual(profile.stable_signals[0].authors, ["Алексей"]);
});

test("individual repetition cannot promote a one-off shared signal into a shared rule", () => {
  const profile = buildCoupleProfile({ signals: [
    { kind: "like", scope: "individual", signal_key: "море", value: "море", author_name: "Алексей", hits: 4 },
    { kind: "like", scope: "shared", signal_key: "море", value: "море", author_name: "Мария", hits: 1 }
  ]});
  assert.equal(profile.stable_signals.length, 1);
  assert.equal(profile.stable_signals[0].scope, "individual");
  assert.deepEqual(profile.stable_signals[0].authors, ["Алексей"]);
});

test("keeps conflicting individual preferences visible instead of merging them", () => {
  const profile = buildCoupleProfile({ signals: [
    { kind: "like", scope: "individual", signal_key: "шумные клубы", value: "шумные клубы", author_name: "Алексей", hits: 2 },
    { kind: "dislike", scope: "individual", signal_key: "шумные клубы", value: "шумные клубы", author_name: "Мария", hits: 2 }
  ]});
  assert.equal(profile.stable_signals.length, 2);
  assert.deepEqual(profile.stable_signals.map(x => x.kind).sort(), ["dislike", "like"]);
});


test("surfaces opposing stable preferences as a conflict for balanced recommendations", () => {
  const profile = buildCoupleProfile({ signals: [
    { kind: "like", scope: "individual", signal_key: "шумные клубы", value: "шумные клубы", author_name: "Алексей", hits: 2 },
    { kind: "dislike", scope: "individual", signal_key: "шумные клубы", value: "шумные клубы", author_name: "Мария", hits: 2 }
  ]});
  assert.equal(profile.preference_conflicts.length, 1);
  assert.equal(profile.preference_conflicts[0].topic, "шумные клубы");
  assert.deepEqual(profile.preference_conflicts[0].positions.map(x => x.kind).sort(), ["dislike", "like"]);
  assert.deepEqual(profile.preference_conflicts[0].positions.find(x => x.kind === "like").authors, ["Алексей"]);
  assert.deepEqual(profile.preference_conflicts[0].positions.find(x => x.kind === "dislike").authors, ["Мария"]);
});


test("matches visited venues when catalog uses a shortened or alternate name", () => {
  assert.equal(matchesPlaceReference("ЦПКиО имени Маяковского", ["Парк Маяковского"]), true);
  assert.equal(matchesPlaceReference("Парк Маяковского", ["ЦПКиО имени Маяковского"]), true);
});

test("does not exclude every venue just because it shares a generic category word", () => {
  assert.equal(matchesPlaceReference("Парк Победы", ["Парк Маяковского"]), false);
  assert.equal(matchesPlaceReference("Кафе у моря", ["Кафе Пушкин"]), false);
});

test("matches explicitly disliked and poorly rated venue names conservatively", () => {
  assert.equal(matchesPlaceReference("Ресторан Старый Баку", ["Старый Баку"]), true);
  assert.equal(matchesPlaceReference("Ресторан у моря", ["Ресторан Старый Баку"]), false);
});


test("includes low-rated saved visit memories in planner exclusions", () => {
  const profile = buildCoupleProfile({
    reviews: [{ name: "Кафе Старый город", rating: 9, comment: "Хорошо" }],
    memories: [
      { place: "Кафе Старый город", rating: 9, comment: "Понравилось" },
      { place: "Ресторан Уют", rating: 4, comment: "Долго ждали" },
      { title: "Парк Победы", rating: 6, comment: "Не понравилось" }
    ]
  });
  assert.deepEqual(profile.low_rated_places.map(x => x.place), ["Ресторан Уют", "Парк Победы"]);
  assert.equal(profile.low_rated_places[0].comment, "Долго ждали");
});

test("keeps rejected venue reasons and authors attributed", () => {
  const profile = buildCoupleProfile({
    decisions: [
      { event: "rejected", option: "Sea Breeze", reason: "далеко ехать", author_name: "Алексей" },
      { event: "chosen", option: "Парк", reason: "рядом", author_name: "Мария" }
    ]
  });
  assert.deepEqual(profile.rejected_options, [
    { option: "Sea Breeze", reason: "далеко ехать", author: "Алексей" }
  ]);
});
