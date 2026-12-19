CREATE TABLE reactions(member_id TEXT REFERENCES members,content_id TEXT REFERENCES content,kind TEXT CHECK(kind IN ('like','useful','inspiring')),updated_at INTEGER DEFAULT(unixepoch()),PRIMARY KEY(member_id,content_id));
--> statement-breakpoint
CREATE INDEX reaction_count ON reactions(content_id,kind);
--> statement-breakpoint
CREATE TABLE submissions(id TEXT PRIMARY KEY,author_id TEXT NOT NULL REFERENCES members,target_id TEXT REFERENCES content,kind TEXT,body TEXT,url TEXT,state TEXT DEFAULT 'pending',reviewed_at INTEGER,created_at INTEGER DEFAULT(unixepoch()));
--> statement-breakpoint
CREATE INDEX review_queue ON submissions(state,created_at);
--> statement-breakpoint
CREATE TABLE reports(submission_id TEXT REFERENCES submissions,member_id TEXT REFERENCES members,reason TEXT,state TEXT DEFAULT 'pending',created_at INTEGER DEFAULT(unixepoch()),PRIMARY KEY(submission_id,member_id));
