CREATE TABLE previews(content_id TEXT PRIMARY KEY REFERENCES content,title TEXT NOT NULL,price_minor INTEGER CHECK(price_minor>=0),currency TEXT,summary TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE lessons(id TEXT PRIMARY KEY,course_id TEXT REFERENCES previews,position INTEGER,object_key TEXT NOT NULL,preview INTEGER CHECK(preview IN (0,1)),UNIQUE(course_id,position));
--> statement-breakpoint
CREATE TABLE entitlements(member_id TEXT REFERENCES members,content_id TEXT REFERENCES previews,source TEXT,starts_at INTEGER,ends_at INTEGER,revoked_at INTEGER,PRIMARY KEY(member_id,content_id));
--> statement-breakpoint
CREATE TABLE progress(member_id TEXT REFERENCES members,lesson_id TEXT REFERENCES lessons,offset_seconds INTEGER,completed_at INTEGER,PRIMARY KEY(member_id,lesson_id));
