ALTER TABLE notes ADD COLUMN chat_id TEXT;
CREATE INDEX IF NOT EXISTS idx_notes_chat_id ON notes(chat_id);
