CREATE TABLE IF NOT EXISTS memory_inbox (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pair_id INTEGER NOT NULL,
  tg_id INTEGER NOT NULL,
  message_id INTEGER NOT NULL,
  day TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('text','photo','video')),
  content TEXT NOT NULL DEFAULT '',
  file_id TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL DEFAULT '',
  file_size INTEGER,
  draft_id INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(tg_id,message_id)
);
CREATE INDEX IF NOT EXISTS memory_inbox_pair_day ON memory_inbox(pair_id,day,draft_id,id);
CREATE TABLE IF NOT EXISTS memory_drafts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pair_id INTEGER NOT NULL,
  created_by INTEGER NOT NULL,
  day TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS memory_drafts_status ON memory_drafts(pair_id,status,created_at);
CREATE TABLE IF NOT EXISTS memory_attachments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  memory_id INTEGER NOT NULL,
  pair_id INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('photo','video')),
  file_id TEXT NOT NULL,
  mime_type TEXT NOT NULL DEFAULT '',
  access_key TEXT NOT NULL UNIQUE,
  caption TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS memory_attachments_memory ON memory_attachments(memory_id,pair_id,id);
