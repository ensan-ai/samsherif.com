# V7 architecture

The site stays a modular monolith on vinext, Workers, D1 and R2.

- Public pages remain SSR through the existing catalog epoch.
- `/api/v1/games/*` serves published questions without answers, scores attempts on the server, and writes XP through `reward_ledger`.
- `/api/v1/agent/drafts` accepts scoped bearer tokens and creates private drafts only.
- Academy public pages show planned outlines until real lessons exist. Playback tokens stay grant-checked.
- Hosted Workers keep ranked games, leaderboard and agent drafts fail-closed unless flags are set. Local preview without `STAGING_LOCK` can exercise them.
- D1 writes that must stay together use `batch()`. No manual transactions.

See `docs/adr/0001-v7-stack.md` and `docs/openapi-v7.json`.
