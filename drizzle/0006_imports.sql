CREATE TABLE receipts(channel TEXT,event_key TEXT,request_hash TEXT NOT NULL,result_ref TEXT,received_at INTEGER DEFAULT(unixepoch()),expires_at INTEGER DEFAULT(unixepoch()+2592000),PRIMARY KEY(channel,event_key));
--> statement-breakpoint
CREATE TABLE imports(source_key TEXT PRIMARY KEY,content_id TEXT UNIQUE REFERENCES content);
