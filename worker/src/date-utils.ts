export function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}


export function yearlyOccurrence(value: unknown, year: number): string | null {
  if (!isDay(value) || !Number.isInteger(year) || year < 1 || year > 9999) return null;
  const month = Number(value.slice(5, 7));
  const originalDay = Number(value.slice(8, 10));
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const day = Math.min(originalDay, lastDay);
  return String(year).padStart(4, "0") + "-" + String(month).padStart(2, "0") + "-" + String(day).padStart(2, "0");
}
