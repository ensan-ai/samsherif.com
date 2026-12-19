CREATE TABLE content(id TEXT PRIMARY KEY NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('tool','reel','guide','resource','project','news','faq','page','service','product','course')), state TEXT NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','hidden','public','retired')), version INTEGER NOT NULL DEFAULT 0, first_published_at INTEGER, created_at INTEGER DEFAULT(unixepoch()), updated_at INTEGER DEFAULT(unixepoch()));
--> statement-breakpoint
CREATE INDEX listing ON content(state,kind,first_published_at DESC,id);
--> statement-breakpoint
CREATE TABLE revisions(content_id TEXT REFERENCES content NOT NULL,seq INTEGER NOT NULL,base_version INTEGER NOT NULL CHECK(seq=base_version+1),schema_version INTEGER NOT NULL DEFAULT 1,payload_json TEXT NOT NULL CHECK(json_valid(payload_json)),actor_ref TEXT NOT NULL,created_at INTEGER DEFAULT(unixepoch()),PRIMARY KEY(content_id,seq),UNIQUE(content_id,base_version));
--> statement-breakpoint
CREATE TRIGGER version_guard BEFORE INSERT ON revisions BEGIN SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM content WHERE id=new.content_id AND version=new.base_version AND state!='retired') THEN RAISE(ABORT,'stale_revision') END; END;
--> statement-breakpoint
CREATE TRIGGER advance AFTER INSERT ON revisions BEGIN UPDATE content SET version=new.seq,updated_at=unixepoch() WHERE id=new.content_id; END;
--> statement-breakpoint
CREATE TRIGGER immutable BEFORE UPDATE ON revisions BEGIN SELECT RAISE(ABORT,'immutable'); END;
--> statement-breakpoint
CREATE TRIGGER retain BEFORE DELETE ON revisions BEGIN SELECT RAISE(ABORT,'immutable'); END;
--> statement-breakpoint
CREATE TABLE releases(content_id TEXT PRIMARY KEY NOT NULL,seq INTEGER NOT NULL,published_at INTEGER DEFAULT(unixepoch()),owner_ref TEXT NOT NULL,FOREIGN KEY(content_id,seq) REFERENCES revisions);
--> statement-breakpoint
CREATE TABLE catalog(singleton INTEGER PRIMARY KEY CHECK(singleton=1),epoch INTEGER NOT NULL,changed_at INTEGER NOT NULL);
--> statement-breakpoint
INSERT INTO catalog VALUES(1,0,unixepoch());
--> statement-breakpoint
CREATE TABLE audit(id TEXT PRIMARY KEY,actor_ref TEXT NOT NULL,action TEXT NOT NULL,target_ref TEXT NOT NULL,seq INTEGER,at INTEGER DEFAULT(unixepoch()),request_id TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX target_audit ON audit(target_ref,at);
--> statement-breakpoint
CREATE TABLE jobs(id TEXT PRIMARY KEY,dedup_key TEXT UNIQUE NOT NULL,kind TEXT NOT NULL,target_ref TEXT NOT NULL,state TEXT DEFAULT 'pending',attempts INTEGER DEFAULT 0,due_at INTEGER DEFAULT(unixepoch()),lease_until INTEGER,error_code TEXT);
--> statement-breakpoint
CREATE INDEX due ON jobs(state,due_at);
--> statement-breakpoint
CREATE TABLE legacy_map(source TEXT,legacy_id TEXT,target_id TEXT REFERENCES content,source_hash TEXT NOT NULL,PRIMARY KEY(source,legacy_id));
--> statement-breakpoint
CREATE VIEW published AS SELECT c.id,c.kind,c.first_published_at,r.payload_json,l.seq FROM content c JOIN releases l ON c.id=l.content_id JOIN revisions r ON r.content_id=l.content_id AND r.seq=l.seq WHERE c.state='public';
