CREATE TABLE pairs(id INTEGER PRIMARY KEY, code TEXT UNIQUE, start_date TEXT, city TEXT DEFAULT '', lat REAL, lon REAL);
CREATE TABLE users(tg_id INTEGER PRIMARY KEY, name TEXT, pair_id INTEGER, notify INTEGER DEFAULT 1);
CREATE TABLE overrides(pair_id INTEGER, day TEXT, kind TEXT, PRIMARY KEY(pair_id, day));
CREATE TABLE favorites(id INTEGER PRIMARY KEY, pair_id INTEGER, title TEXT, category TEXT, lat REAL, lon REAL);
CREATE TABLE memories(id INTEGER PRIMARY KEY, pair_id INTEGER, title TEXT, day TEXT, rating INTEGER, comment TEXT);
CREATE TABLE plans(id INTEGER PRIMARY KEY, pair_id INTEGER, day TEXT, title TEXT, note TEXT, author INTEGER, status TEXT DEFAULT 'proposed');
CREATE TABLE votes(plan_id INTEGER, tg_id INTEGER, PRIMARY KEY(plan_id, tg_id));
