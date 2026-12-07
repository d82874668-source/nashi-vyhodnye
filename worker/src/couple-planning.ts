export function coupleDayStatus(dayNumber: number, anchorDayNumber: number, override?: string): string {
  if (override) return override;
  const cycleDay = ((dayNumber - anchorDayNumber) % 4 + 4) % 4;
  return cycleDay < 2 ? "work" : "rest";
}

export function isContextualGroupFollowup(text: string, history: any[]): boolean {
  const value = String(text || "").toLocaleLowerCase("ru").replace(/ё/g, "е").replace(/\s+/g, " ").trim();
  if (!value || value.length > 220) return false;
  const recent = history.slice(-12);
  const hasRecentAssistant = recent.some((entry: any) => entry.role === "assistant");
  // Clear continuation requests should work even when the assistant's previous answer
  // did not contain one of the outing keywords (for example, a list of venue names).
  const explicitMore = /^(?:(?:а\s+)?(?:еще|другие)\s+(?:варианты|идеи|места|предложения)|(?:а\s+)?(?:давай|предложи|покажи|есть|можно)(?:\s+мне)?\s+(?:еще|другие)(?:\s+(?:варианты|идеи|места|предложения))?|а\s+что\s+еще|что\s+еще|другой\s+вариант|другое|не то|не подходит)[.!?,\s]*$/iu.test(value)
  if (explicitMore && hasRecentAssistant) return true;
  const shortFollowup = /^(?:(?:а\s+)?(?:давай(?:те)?|го|другое|другой вариант|еще|еще варианты|не то|не подходит|подешевле|дешевле|дорого|дороговато|поближе|подальше|попозже|пораньше|согласен|согласна|я за|мы за|можно|нельзя|а если|а туда|а там|а сколько|а где|а как|а что насчет|тогда|ок|окей|хорошо|да|нет|не хочу|не хочется|не сейчас|не сегодня|уже были|мы там были|далековато|это далеко|это близко|слишком дорого|слишком далеко|поздно|рано|холодно|жарко|дождь|если дождь|без машины|с машиной)|(?:первый|второй|третий|последний)\s+(?:вариант|место|пункт)|вариант\s*(?:№\s*)?[1-5]|(?:без машины|на машине|пешком|на такси|на автобусе|в помещении|на улице|с собакой|с детьми|для двоих|подробнее|расскажи подробнее|давай туда|берем этот|берем|выбираем этот))[.!?,\s]*$/iu.test(value);
  if (!shortFollowup) return false;
  return recent.some((entry: any) => {
    const content = String(entry.content || "").toLocaleLowerCase("ru").replace(/ё/g, "е");
    return /(?:^|[^\p{L}\p{N}_])(?:выходн|досуг|куда сходить|куда поехать|погуля|развлеч|кино|фильм|кафе|ресторан|боулинг|картинг|каток|спа|хамам|парк|квест|концерт|свидани|места рядом|идея отдыха|вариант отдыха|куда-нибудь выбраться|отдохнуть вдвоем|бюджет|стоимость|цена|погода|маршрут|прогулк)(?=$|[^\p{L}\p{N}_])/iu.test(content);
  });
}


export function isProactiveGroupConversation(text: string): boolean {
  const value = String(text || "").toLocaleLowerCase("ru").replace(/ё/g, "е").replace(/\s+/g, " ").trim();
  if (!value || value.length > 700) return false;
  // Join naturally when the couple hints at free time, boredom, tiredness or a wish to go out.
  // Keep ordinary relationship chat and unrelated topics quiet.
  const explicitIdea = /(?:^|[^\p{L}\p{N}_])(?:может|давай(?:те)?|го|пошли|пойдем|хотелось бы|хочется|неплохо бы|предлагаю|предлагаем|планируем|думаем|есть идея|есть варианты|кто за|как насчет|куда-нибудь|куда нибудь|куда-то|куда то)(?=$|[^\p{L}\p{N}_]).{0,160}(?:сходить|поехать|погулять|выбраться|развеяться|отдохнуть|в кино|кино|кафе|ресторан|боулинг|картинг|каток|спа|хамам|парк|квест|клуб|концерт|выставк|на природу|за город|на выходных|вечером|сегодня|завтра|после работы)/iu.test(value);
  const freeTime = /(?:сегодня|завтра|вечером|после работы|на выходных|в выходной|свободн(?:ый|а|о|ы)|отгул).{0,100}(?:не знаю|не знаем|нечего делать|чем заняться|куда|выбраться|погулять|отдохнуть|план|иде)|(?:не знаю|не знаем|нечего делать|чем заняться).{0,100}(?:сегодня|завтра|вечером|после работы|на выходных|куда|выбраться)/iu.test(value);
  const moodOrNeed = /(?:скучно|дома сидеть надоело|надоело дома|засиделись|хочется развеяться|хочется сменить обстановку|устал(?:а)? от рутины|хочется куда-нибудь|хочется куда нибудь|куда бы выбраться|не знаем куда податься)/iu.test(value);
  const outingWeather = /(?:погода|солнышко|тепло|дождь|снег|ветер|мороз).{0,100}(?:погуля|на улицу|куда|выбраться|парк|прогулк|план)|(?:погуля|на улицу|куда|выбраться|парк|прогулк).{0,100}(?:погода|солнышко|тепло|дождь|снег|ветер|мороз)/iu.test(value);
  return explicitIdea || freeTime || moodOrNeed || outingWeather;
}


export function isDirectGroupQuestion(text: string): boolean {
  const value = String(text || "").toLocaleLowerCase("ru").replace(/ё/g, "е").trim();
  if (!value || value.length > 700) return false;
  return /[?؟]/u.test(value)
    || /(?:^|[^\p{L}\p{N}_])(?:куда\s+(?:нам\s+)?(?:сходить|поехать)|где\s+(?:нам\s+)?(?:есть|поесть|отдохнуть|погулять)|что\s+(?:нам\s+)?(?:делать|посмотреть|выбрать)|как\s+(?:нам\s+)?(?:добраться|организовать|запланировать)|подскажи(?:те)?|посоветуй(?:те)?|помоги(?:те)?|мы\s+хотим\s+(?:в|на|куда)|хотим\s+(?:в|на)\s+(?:боулинг|кино|ресторан|кафе|спа|парк))(?=$|[^\p{L}\p{N}_])/iu.test(value);
}


const excludedActivityCategories = new Set([
  "escape_room", "escape_game", "quest", "horror_room", "horror_attraction",
  "horror_escape_room", "haunted_house", "vr", "vr_room", "virtual_reality",
  "virtual_reality_room"
]);

export function isExcludedActivity(place: { name?: unknown; category?: unknown }): boolean {
  const category = String(place?.category || "").toLocaleLowerCase("ru")
    .replace(/ё/g, "е").trim().replace(/[\s-]+/g, "_");
  if (excludedActivityCategories.has(category)) return true;
  const label = String(place?.name || "").toLocaleLowerCase("ru").replace(/ё/g, "е");
  return /квест|(?:^|[^a-z0-9])quest(?:$|[^a-z0-9])|escape[\s_-]?(?:room|game)|horror[\s_-]?(?:room|house|escape)|haunted[\s_-]?house|комнат[аы]?\s+(?:страха|ужасов)|хоррор|виртуальн[а-яё]*\s+реальност[а-яё]*|virtual[\s_-]?reality|(?:^|[^a-z0-9])vr(?:$|[^a-z0-9])/iu.test(label);
}
