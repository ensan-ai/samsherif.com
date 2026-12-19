CREATE TABLE edges(src_id TEXT REFERENCES content NOT NULL,dst_id TEXT REFERENCES content NOT NULL,kind TEXT CHECK(kind='reel_tool'),position INTEGER,PRIMARY KEY(src_id,dst_id,kind),CHECK(src_id!=dst_id));
--> statement-breakpoint
CREATE INDEX reverse_edge ON edges(dst_id,kind,src_id);
--> statement-breakpoint
CREATE TRIGGER valid_edge BEFORE INSERT ON edges BEGIN SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM content WHERE id=new.src_id AND kind='reel') OR NOT EXISTS(SELECT 1 FROM published WHERE id=new.dst_id AND kind='tool') THEN RAISE(ABORT,'invalid_edge') END; END;
--> statement-breakpoint
CREATE TABLE routes(path TEXT PRIMARY KEY NOT NULL,content_id TEXT REFERENCES content,locale TEXT CHECK(locale IN ('en','ar')),mode TEXT CHECK(mode IN ('canonical','alias','gone')));
--> statement-breakpoint
CREATE UNIQUE INDEX canonical_route ON routes(content_id,locale) WHERE mode='canonical';
--> statement-breakpoint
CREATE TRIGGER retain_path BEFORE INSERT ON routes WHEN EXISTS(SELECT 1 FROM routes WHERE path=new.path AND content_id!=new.content_id) BEGIN SELECT RAISE(ABORT,'reserved_path'); END;
--> statement-breakpoint
CREATE VIEW copy AS SELECT p.id AS content_id,j.key AS locale,json_extract(j.value,'$.title') AS title,json_extract(j.value,'$.summary') AS summary FROM published p,json_each(p.payload_json) j WHERE j.key IN ('en','ar');
