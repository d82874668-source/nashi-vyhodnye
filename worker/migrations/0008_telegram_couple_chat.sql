CREATE TABLE IF NOT EXISTS chat_link_codes(
  code TEXT PRIMARY KEY,
  pair_id INTEGER NOT NULL,
  created_by INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS chat_link_codes_expiry ON chat_link_codes(expires_at);
CREATE TABLE IF NOT EXISTS couple_chats(
  chat_id TEXT PRIMARY KEY,
  pair_id INTEGER NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  linked_by INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS couple_chats_pair ON couple_chats(pair_id);
CREATE TABLE IF NOT EXISTS chat_messages(
  id INTEGER PRIMARY KEY,
  chat_id TEXT NOT NULL,
  pair_id INTEGER NOT NULL,
  tg_id INTEGER NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('user','assistant')),
  content TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS chat_messages_recent ON chat_messages(chat_id,id DESC);
