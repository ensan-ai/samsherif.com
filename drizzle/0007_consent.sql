CREATE TABLE subscribers(id TEXT PRIMARY KEY,email_key TEXT UNIQUE NOT NULL,delivery_email TEXT NOT NULL,locale TEXT NOT NULL,zone TEXT NOT NULL,state TEXT NOT NULL DEFAULT 'pending',verified_at INTEGER,stopped_at INTEGER,version INTEGER DEFAULT 0);
--> statement-breakpoint
CREATE INDEX audience ON subscribers(state,id);
--> statement-breakpoint
CREATE TABLE preferences(subscriber_id TEXT REFERENCES subscribers,topic TEXT CHECK(topic IN ('news','offers')),cadence TEXT CHECK(cadence IN ('daily','weekly','off')),next_due_at INTEGER,updated_at INTEGER DEFAULT(unixepoch()),PRIMARY KEY(subscriber_id,topic));
--> statement-breakpoint
CREATE INDEX cadence_due ON preferences(cadence,next_due_at);
--> statement-breakpoint
CREATE TABLE consent_log(id TEXT PRIMARY KEY,subscriber_id TEXT REFERENCES subscribers,purpose TEXT,action TEXT,wording_version TEXT,happened_at INTEGER DEFAULT(unixepoch()));
--> statement-breakpoint
CREATE TABLE mail_tokens(digest TEXT PRIMARY KEY,subscriber_id TEXT REFERENCES subscribers,purpose TEXT,expires_at INTEGER,consumed_at INTEGER,version INTEGER,selection TEXT);
--> statement-breakpoint
CREATE TRIGGER valid_mail_token BEFORE UPDATE OF consumed_at ON mail_tokens WHEN old.consumed_at IS NOT NULL OR old.expires_at<=new.consumed_at OR NOT EXISTS(SELECT 1 FROM subscribers WHERE id=old.subscriber_id AND state!='suppressed' AND (version=old.version OR old.purpose='unsubscribe')) BEGIN SELECT RAISE(ABORT,'invalid_token'); END;
