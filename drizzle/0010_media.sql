CREATE TABLE media(id TEXT PRIMARY KEY,object_key TEXT UNIQUE NOT NULL,sha256 TEXT NOT NULL,mime TEXT NOT NULL,bytes INTEGER,width INTEGER,height INTEGER,rights_ref TEXT NOT NULL,status TEXT CHECK(status IN ('staged','ready','failed')),created_at INTEGER DEFAULT(unixepoch()));
--> statement-breakpoint
CREATE TABLE assets(content_id TEXT PRIMARY KEY REFERENCES content,media_id TEXT NOT NULL REFERENCES media);
--> statement-breakpoint
CREATE INDEX referenced_media ON assets(media_id,content_id);
--> statement-breakpoint
CREATE TRIGGER valid_asset BEFORE INSERT ON assets WHEN NOT EXISTS(SELECT 1 FROM media WHERE id=new.media_id AND status='ready') BEGIN SELECT RAISE(ABORT,'invalid_asset'); END;
