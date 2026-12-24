CREATE TABLE IF NOT EXISTS invites (
  id TEXT PRIMARY KEY,
  digest TEXT NOT NULL UNIQUE,
  expires INTEGER NOT NULL,
  submitted INTEGER,
  answer TEXT
);
