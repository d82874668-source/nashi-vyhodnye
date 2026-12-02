import test from "node:test";
import assert from "node:assert/strict";
import { verifyTelegramInitData } from "../src/telegram-auth.ts";

const encoder = new TextEncoder();
async function sign(keyBytes, message) {
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(message)));
}
async function makeInitData(fields, token = "123456:TEST_TOKEN") {
  const params = new URLSearchParams(fields);
  const check = [...params.entries()].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([k,v]) => `${k}=${v}`).join("\n");
  const secret = await sign(encoder.encode("WebAppData"), token);
  const hash = [...await sign(secret, check)].map(x => x.toString(16).padStart(2,"0")).join("");
  params.set("hash", hash);
  return params.toString();
}

test("accepts valid Telegram init data", async () => {
  const data = await makeInitData({ auth_date: "1796212800", user: JSON.stringify({id: 123456, first_name:"Катя"}) });
  assert.deepEqual(await verifyTelegramInitData(data, "123456:TEST_TOKEN", 1796212800), {id:123456,first_name:"Катя"});
});

test("rejects modified data and duplicate fields", async () => {
  const data = await makeInitData({ auth_date: "1796212800", user: JSON.stringify({id:123456}) });
  await assert.rejects(() => verifyTelegramInitData(data + "&user=%7B%22id%22%3A2%7D", "123456:TEST_TOKEN", 1796212800));
  await assert.rejects(() => verifyTelegramInitData(data.replace("auth_date=1796212800", "auth_date=1796212801"), "123456:TEST_TOKEN", 1796212800));
});

test("rejects expired sessions and invalid user identities", async () => {
  const expired = await makeInitData({ auth_date: "1796126400", user: JSON.stringify({id:123456}) });
  await assert.rejects(() => verifyTelegramInitData(expired, "123456:TEST_TOKEN", 1796300000), /Expired/);
  const invalidUser = await makeInitData({ auth_date: "1796212800", user: JSON.stringify({id:"123456"}) });
  await assert.rejects(() => verifyTelegramInitData(invalidUser, "123456:TEST_TOKEN", 1796212800), /user id/);
});
