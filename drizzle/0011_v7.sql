ALTER TABLE members ADD COLUMN listed INTEGER NOT NULL DEFAULT 0 CHECK(listed IN (0,1));
--> statement-breakpoint
ALTER TABLE members ADD COLUMN leaderboard_opt_in INTEGER NOT NULL DEFAULT 0 CHECK(leaderboard_opt_in IN (0,1));
--> statement-breakpoint
CREATE TABLE game_questions(
  id TEXT PRIMARY KEY,
  version INTEGER NOT NULL,
  track TEXT NOT NULL,
  stage TEXT NOT NULL,
  mode TEXT NOT NULL,
  difficulty INTEGER NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('draft','published','retired')),
  payload_json TEXT NOT NULL,
  solution_json TEXT NOT NULL,
  provenance TEXT NOT NULL,
  reviewed_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX game_questions_pub ON game_questions(status,track,stage,id);
--> statement-breakpoint
CREATE TABLE game_sessions(
  id TEXT PRIMARY KEY,
  member_id TEXT REFERENCES members,
  guest_hash TEXT,
  track TEXT NOT NULL,
  question_ids TEXT NOT NULL,
  cursor INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('open','done','expired'))
);
--> statement-breakpoint
CREATE TABLE game_attempts(
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES game_sessions,
  question_id TEXT NOT NULL REFERENCES game_questions,
  option_id TEXT NOT NULL,
  correct INTEGER NOT NULL CHECK(correct IN (0,1)),
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX game_attempts_session ON game_attempts(session_id,question_id);
--> statement-breakpoint
CREATE TABLE reward_ledger(
  member_id TEXT NOT NULL REFERENCES members,
  question_id TEXT NOT NULL REFERENCES game_questions,
  xp INTEGER NOT NULL CHECK(xp=10),
  awarded_at INTEGER NOT NULL,
  PRIMARY KEY(member_id,question_id)
);
--> statement-breakpoint
CREATE TABLE rank_projection(
  member_id TEXT PRIMARY KEY REFERENCES members,
  xp INTEGER NOT NULL,
  mastered INTEGER NOT NULL,
  tier TEXT NOT NULL,
  achieved_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX rank_board ON rank_projection(xp DESC,achieved_at ASC,member_id ASC);
--> statement-breakpoint
CREATE TABLE game_idempotency(
  actor_key TEXT NOT NULL,
  idem_key TEXT NOT NULL,
  body_hash TEXT NOT NULL,
  response_json TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY(actor_key,idem_key)
);
--> statement-breakpoint
CREATE TABLE agent_tokens(
  id TEXT PRIMARY KEY,
  hash TEXT NOT NULL UNIQUE,
  scopes TEXT NOT NULL,
  expires_at INTEGER,
  revoked_at INTEGER,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE agent_jobs(
  id TEXT PRIMARY KEY,
  token_id TEXT REFERENCES agent_tokens,
  idempotency_key TEXT NOT NULL,
  payload_hash TEXT NOT NULL,
  kind TEXT NOT NULL,
  state TEXT NOT NULL,
  draft_id TEXT,
  result_json TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(token_id,idempotency_key)
);
--> statement-breakpoint
CREATE TABLE metric_daily(
  day TEXT NOT NULL,
  name TEXT NOT NULL,
  dim TEXT NOT NULL DEFAULT '',
  value INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(day,name,dim)
);
--> statement-breakpoint
CREATE TABLE academy_notes(
  member_id TEXT NOT NULL REFERENCES members,
  lesson_id TEXT NOT NULL REFERENCES lessons,
  body TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY(member_id,lesson_id)
);
