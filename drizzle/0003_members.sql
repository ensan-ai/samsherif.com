create table "auth_user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" integer not null, "image" text, "createdAt" date not null, "updatedAt" date not null);
--> statement-breakpoint
create table "auth_session" ("id" text not null primary key, "expiresAt" date not null, "token" text not null unique, "createdAt" date not null, "updatedAt" date not null, "ipAddress" text, "userAgent" text, "userId" text not null references "auth_user" ("id") on delete cascade);
--> statement-breakpoint
create table "auth_account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "auth_user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" date, "refreshTokenExpiresAt" date, "scope" text, "password" text, "createdAt" date not null, "updatedAt" date not null);
--> statement-breakpoint
create table "auth_verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" date not null, "createdAt" date not null, "updatedAt" date not null);
--> statement-breakpoint
create index "auth_session_userId_idx" on "auth_session" ("userId");
--> statement-breakpoint
create index "auth_account_userId_idx" on "auth_account" ("userId");
--> statement-breakpoint
create index "auth_verification_identifier_idx" on "auth_verification" ("identifier");
--> statement-breakpoint
CREATE UNIQUE INDEX provider_subject ON auth_account(providerId,accountId);
--> statement-breakpoint
CREATE TABLE limits(key TEXT PRIMARY KEY,bucket INTEGER,hits INTEGER);
--> statement-breakpoint
CREATE TABLE avatar_catalog(id TEXT PRIMARY KEY,asset_path TEXT UNIQUE NOT NULL,active INTEGER NOT NULL DEFAULT 1,created_at INTEGER DEFAULT(unixepoch()));
--> statement-breakpoint
CREATE TABLE members(id TEXT PRIMARY KEY REFERENCES auth_user,alias TEXT NOT NULL DEFAULT 'Member',avatar_id TEXT NOT NULL REFERENCES avatar_catalog,locale TEXT DEFAULT 'en',status TEXT DEFAULT 'active',created_at INTEGER DEFAULT(unixepoch()));
--> statement-breakpoint
CREATE TABLE grants(member_id TEXT REFERENCES members,role TEXT CHECK(role IN ('owner','editor')),granted_at INTEGER DEFAULT(unixepoch()),revoked_at INTEGER,PRIMARY KEY(member_id,role));
--> statement-breakpoint
CREATE UNIQUE INDEX single_owner ON grants(role) WHERE role='owner' AND revoked_at IS NULL;
--> statement-breakpoint
CREATE TABLE saves(member_id TEXT REFERENCES members,content_id TEXT REFERENCES content,created_at INTEGER DEFAULT(unixepoch()),PRIMARY KEY(member_id,content_id));
--> statement-breakpoint
INSERT INTO avatar_catalog(id,asset_path) VALUES('avatar-01','/avatars/avatar-01.webp');
--> statement-breakpoint
INSERT INTO avatar_catalog(id,asset_path) VALUES('avatar-02','/avatars/avatar-02.webp');
--> statement-breakpoint
INSERT INTO avatar_catalog(id,asset_path) VALUES('avatar-03','/avatars/avatar-03.webp');
--> statement-breakpoint
INSERT INTO avatar_catalog(id,asset_path) VALUES('avatar-04','/avatars/avatar-04.webp');
--> statement-breakpoint
INSERT INTO avatar_catalog(id,asset_path) VALUES('avatar-05','/avatars/avatar-05.webp');
--> statement-breakpoint
INSERT INTO avatar_catalog(id,asset_path) VALUES('avatar-06','/avatars/avatar-06.webp');
--> statement-breakpoint
INSERT INTO avatar_catalog(id,asset_path) VALUES('avatar-07','/avatars/avatar-07.webp');
--> statement-breakpoint
INSERT INTO avatar_catalog(id,asset_path) VALUES('avatar-08','/avatars/avatar-08.webp');
--> statement-breakpoint
INSERT INTO avatar_catalog(id,asset_path) VALUES('avatar-09','/avatars/avatar-09.webp');
--> statement-breakpoint
INSERT INTO avatar_catalog(id,asset_path) VALUES('avatar-10','/avatars/avatar-10.webp');
--> statement-breakpoint
INSERT INTO avatar_catalog(id,asset_path) VALUES('avatar-11','/avatars/avatar-11.webp');
--> statement-breakpoint
INSERT INTO avatar_catalog(id,asset_path) VALUES('avatar-12','/avatars/avatar-12.webp');
