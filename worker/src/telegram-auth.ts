const encoder = new TextEncoder();

export interface TelegramWebAppUser {
  id: number;
  first_name?: string;
}

function asArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

async function sign(keyBytes: Uint8Array, message: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", asArrayBuffer(keyBytes), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, asArrayBuffer(encoder.encode(message))));
}

export async function verifyTelegramInitData(
  initData: string,
  botToken: string,
  nowSeconds = Date.now() / 1000
): Promise<TelegramWebAppUser> {
  if (!initData || initData.length > 8192 || !botToken) throw new Error("Invalid Telegram init data");
  const params = new URLSearchParams(initData);
  const seen = new Set<string>();
  for (const [key] of params) {
    if (seen.has(key)) throw new Error("Duplicate Telegram init data field");
    seen.add(key);
  }
  const hash = params.get("hash") || "";
  if (!/^[a-f0-9]{64}$/i.test(hash)) throw new Error("Invalid Telegram signature");
  params.delete("hash");
  const checkString = [...params.entries()]
    .sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  const secret = await sign(encoder.encode("WebAppData"), botToken);
  const verificationKey = await crypto.subtle.importKey("raw", asArrayBuffer(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const signature = Uint8Array.from(hash.match(/../g)!, byte => Number.parseInt(byte, 16));
  const valid = await crypto.subtle.verify("HMAC", verificationKey, asArrayBuffer(signature), asArrayBuffer(encoder.encode(checkString)));
  if (!valid) throw new Error("Invalid Telegram signature");

  const authDateRaw = params.get("auth_date") || "";
  if (!/^\d+$/.test(authDateRaw)) throw new Error("Invalid Telegram auth date");
  const authDate = Number(authDateRaw);
  if (!Number.isSafeInteger(authDate) || authDate > nowSeconds + 300 || nowSeconds - authDate > 86400) {
    throw new Error("Expired Telegram session");
  }
  const rawUser = params.get("user");
  if (!rawUser || rawUser.length > 4096) throw new Error("Missing Telegram user");
  let parsed: unknown;
  try { parsed = JSON.parse(rawUser); } catch { throw new Error("Invalid Telegram user"); }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid Telegram user");
  const user = parsed as Record<string, unknown>;
  if (!Number.isSafeInteger(user.id) || Number(user.id) <= 0) throw new Error("Invalid Telegram user id");
  const firstName = typeof user.first_name === "string" ? user.first_name.trim().slice(0, 80) : "";
  return { id: Number(user.id), ...(firstName ? { first_name: firstName } : {}) };
}
