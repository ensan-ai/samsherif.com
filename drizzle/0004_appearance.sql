CREATE TABLE settings_history(key TEXT,seq INTEGER,draft_json TEXT CHECK(json_valid(draft_json)),actor_ref TEXT,created_at INTEGER DEFAULT(unixepoch()),PRIMARY KEY(key,seq));
--> statement-breakpoint
CREATE TABLE settings_live(key TEXT PRIMARY KEY,seq INTEGER,FOREIGN KEY(key,seq) REFERENCES settings_history);
--> statement-breakpoint
CREATE TRIGGER settings_guard BEFORE INSERT ON settings_history WHEN new.seq!=coalesce((SELECT max(seq) FROM settings_history WHERE key=new.key),0)+1 BEGIN SELECT RAISE(ABORT,'stale_settings'); END;
