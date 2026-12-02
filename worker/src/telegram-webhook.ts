const MAX_TELEGRAM_UPDATE_BYTES = 65_536;

export function parseTelegramUpdate(raw: string, contentLength: string | null = null): Record<string, unknown> {
  const declaredLength = contentLength === null ? 0 : Number(contentLength);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_TELEGRAM_UPDATE_BYTES) {
    throw new Error("Telegram update is too large");
  }
  if (new TextEncoder().encode(raw).byteLength > MAX_TELEGRAM_UPDATE_BYTES) {
    throw new Error("Telegram update is too large");
  }
  let update: unknown;
  try { update = JSON.parse(raw); } catch { throw new Error("Invalid Telegram update JSON"); }
  if (!update || typeof update !== "object" || Array.isArray(update)) {
    throw new Error("Invalid Telegram update object");
  }
  return update as Record<string, unknown>;
}
