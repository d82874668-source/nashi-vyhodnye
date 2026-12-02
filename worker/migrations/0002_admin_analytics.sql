CREATE TABLE IF NOT EXISTS admin_search_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pair_id INTEGER,
  tg_id INTEGER,
  kind TEXT NOT NULL,
  category TEXT,
  city TEXT,
  result_count INTEGER NOT NULL DEFAULT 0,
  source TEXT,
  ok INTEGER NOT NULL DEFAULT 1,
  error TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_admin_search_log_created ON admin_search_log(created_at);
CREATE INDEX IF NOT EXISTS idx_admin_search_log_kind ON admin_search_log(kind, created_at);
