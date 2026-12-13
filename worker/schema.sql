CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS modules (id TEXT PRIMARY KEY, title TEXT, content TEXT, locked INTEGER DEFAULT 0, position INTEGER);
CREATE TABLE IF NOT EXISTS admins (discord_id TEXT PRIMARY KEY);
INSERT OR IGNORE INTO settings VALUES ('portal_open','0'),('auto_enabled','0'),('open_at',''),('close_at',''),('announcement','');
