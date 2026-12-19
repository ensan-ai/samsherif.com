CREATE TABLE campaigns(id TEXT PRIMARY KEY,topic TEXT NOT NULL,locale TEXT NOT NULL,period_key TEXT NOT NULL,cadence TEXT NOT NULL,body TEXT NOT NULL,body_version INTEGER NOT NULL DEFAULT 1,state TEXT NOT NULL DEFAULT 'draft',approved_at INTEGER,approved_by TEXT,UNIQUE(topic,locale,period_key));
--> statement-breakpoint
CREATE TRIGGER locked_campaign BEFORE UPDATE ON campaigns WHEN old.state='approved' BEGIN SELECT RAISE(ABORT,'approved'); END;
--> statement-breakpoint
CREATE TABLE deliveries(campaign_id TEXT REFERENCES campaigns,subscriber_id TEXT REFERENCES subscribers,state TEXT,provider_id TEXT UNIQUE,attempted_at INTEGER,consent_version INTEGER,PRIMARY KEY(campaign_id,subscriber_id));
