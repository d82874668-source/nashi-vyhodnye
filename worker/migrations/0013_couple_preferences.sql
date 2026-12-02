CREATE TABLE IF NOT EXISTS couple_preferences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pair_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  value TEXT NOT NULL,
  created_by INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(pair_id, kind, value)
);
CREATE INDEX IF NOT EXISTS couple_preferences_pair_created ON couple_preferences(pair_id, created_at DESC, id DESC);
