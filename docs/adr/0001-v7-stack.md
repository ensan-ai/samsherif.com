# ADR 0001 — V7 stays on the existing Workers modular monolith

Date: 2026-12-19
Status: accepted

## Context
Platform V7 adds ranked games, Studio agent drafts, academy playback, news review and member space. The live stack is vinext/React on Cloudflare Workers with D1, R2 and Better Auth.

Official notes checked 2026-12-19:
- D1 `batch()` runs statements in one SQLite transaction and rejects manual `BEGIN`/`COMMIT`: https://developers.cloudflare.com/d1/worker-api/d1-database/
- Google identity is the issuer/subject pair, not email: https://developers.google.com/identity/openid-connect/reference
- Better Auth Google provider uses exact redirect URIs and `baseURL`: https://www.better-auth.com/docs/authentication/google

## Decision
Keep TypeScript on the current Worker. Use D1 batches and unique ledger keys for XP. Do not add Rust, Redis, Postgres, queues or a second admin app. External providers stay behind adapters and fail closed.

## Consequences
Ranked scoring, drafts and academy grants can be tested locally with Miniflare. Live Cal.com, mail, Meta replies, Stream and public DNS remain owner-gated.
