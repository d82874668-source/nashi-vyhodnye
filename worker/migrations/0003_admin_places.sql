CREATE TABLE IF NOT EXISTS admin_places (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT,
  lat REAL NOT NULL,
  lon REAL NOT NULL,
  description TEXT,
  website TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_admin_places_active_category ON admin_places(active, category);
CREATE INDEX IF NOT EXISTS idx_admin_places_city ON admin_places(city);
