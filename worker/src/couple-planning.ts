export function coupleDayStatus(dayNumber: number, anchorDayNumber: number, override?: string): string {
  if (override) return override;
  const cycleDay = ((dayNumber - anchorDayNumber) % 4 + 4) % 4;
  return cycleDay < 2 ? "work" : "rest";
}

export function isContextualGroupFollowup(text: string, history: any[]): boolean {
  const value = String(text || "").toLocaleLowerCase("ru").replace(/ё/g, "е").replace(/\s+/g, " ").trim();
  if (!value || value.length > 220) return false;
  const shortFollowup = /^(?:(?:а\s+)?(?:давай(?:те)?|го|другое|другой вариант|еще|еще варианты|не то|не подходит|подешевле|дешевле|дорого|дороговато|поближе|подальше|попозже|пораньше|согласен|согласна|я за|мы за|можно|нельзя|а если|а туда|а там|а сколько|а где|а как|а что насчет|тогда|ок|окей|хорошо|да|нет|не хочу|не хочется|не сейчас|не сегодня|уже были|мы там были|далековато|это далеко|это близко|слишком дорого|слишком далеко|поздно|рано|холодно|жарко|дождь|если дождь|без машины|с машиной)|(?:первый|второй|третий|последний)\s+(?:вариант|место|пункт)|вариант\s*(?:№\s*)?[1-5]|(?:без машины|на машине|пешком|на такси|на автобусе|в помещении|на улице|с собакой|с детьми|для двоих|подробнее|расскажи подробнее|давай туда|берем этот|берем|выбираем этот))[.!?,\s]*$/i.test(value);
  if (!shortFollowup) return false;
  return history.slice(-12).some((entry: any) => {
    const content = String(entry.content || "").toLocaleLowerCase("ru").replace(/ё/g, "е");
    return /(?:^|[^\p{L}\p{N}_])(?:выходн|досуг|куда сходить|куда поехать|погуля|развлеч|кино|фильм|кафе|ресторан|боулинг|картинг|каток|спа|хамам|парк|квест|концерт|свидани|места рядом|идея отдыха|вариант отдыха|куда-нибудь выбраться|отдохнуть вдвоем|бюджет|стоимость|цена|погода|маршрут|прогулк)(?=$|[^\p{L}\p{N}_])/iu.test(content);
  });
}
