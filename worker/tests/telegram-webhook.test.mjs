import test from "node:test";
import assert from "node:assert/strict";
import { parseTelegramUpdate } from "../src/telegram-webhook.ts";

test("accepts a valid Telegram update", () => {
  assert.deepEqual(parseTelegramUpdate('{"update_id":42,"message":{"text":"hi"}}').message, { text: "hi" });
});

test("rejects malformed JSON and non-object payloads", () => {
  assert.throws(() => parseTelegramUpdate("{"), /Invalid Telegram update JSON/);
  assert.throws(() => parseTelegramUpdate("null"), /Invalid Telegram update object/);
  assert.throws(() => parseTelegramUpdate("[]"), /Invalid Telegram update object/);
});

test("rejects payloads larger than 64 KiB using actual UTF-8 size", () => {
  assert.throws(() => parseTelegramUpdate(" ".repeat(65_537)), /too large/);
  assert.throws(() => parseTelegramUpdate("{}", "65537"), /too large/);
  assert.throws(() => parseTelegramUpdate('"' + "😀".repeat(20_000) + '"' ), /too large/);
});

test("does not trust a misleading content-length header", () => {
  assert.throws(() => parseTelegramUpdate(" ".repeat(65_537), "2"), /too large/);
});
