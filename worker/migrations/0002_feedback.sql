-- Additive migration: Guest Feedback & Official Replies board (V5.17 preview)
-- STRICTLY ADDITIVE: Does NOT alter or drop existing tables (results, duiyi_games).

CREATE TABLE IF NOT EXISTS feedback_posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nickname TEXT NOT NULL DEFAULT '匿名棋友',
  category TEXT NOT NULL CHECK (category IN ('move_discussion', 'suggestion', 'bug_report', 'puzzle_request')),
  puzzle TEXT NOT NULL DEFAULT 'general',
  lang TEXT NOT NULL DEFAULT 'zh-TW' CHECK (lang IN ('zh-TW', 'zh-CN', 'en', 'vi')),
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden')),
  ip_hash TEXT,
  reply_text TEXT,
  replied_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_feedback_posts_visible_created
  ON feedback_posts(status, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_feedback_posts_ip_created
  ON feedback_posts(ip_hash, created_at DESC);
