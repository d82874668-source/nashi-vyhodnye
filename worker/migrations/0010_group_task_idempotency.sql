CREATE TABLE IF NOT EXISTS group_task_messages (
  chat_id TEXT NOT NULL,
  message_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(chat_id,message_id)
);
