# Release candidate · 19 December 2026

Private staging is live at https://samsherif-staging.me-dxb-ae.workers.dev behind a staging lock. This is not a public launch. Main, DNS, mail, booking, auth and paid services stay unchanged until Sam approves a specific release.

## What is ready locally

- Approved bilingual site, identity, photography, Cairo/Manrope, orbit hero.
- Games: four packs, twelve challenges, ranks, replay without duplicate XP, localized victory overlay, cleaned rank sprites, share card, mute, reduced motion.
- Studio, accounts, search, news review, booking fallback, newsletter consent and campaign dry-run exist behind local mocks and signed fixtures.
- Local D1/R2 rehearsal, restore and rollback are documented in `docs/REHEARSAL.md`.

## Verification recorded for this candidate

Local preview: http://127.0.0.1:8820

- `npm run typecheck` passed
- `npm run lint` passed with 0 errors and native `<img>` / hook warnings
- `npm test` passed the local fixture suites
- `npm run build` passed
- `node scripts/validate-brand-assets.mjs` passed
- `PORT=8820 npm run test:browser` passed routes, privacy, home, private UI, newsletter UI, quality and games. axe scans returned no violations. Mobile LCP medians were about 780ms EN and 796ms AR, CLS 0
- `BASE_URL=http://127.0.0.1:8820 node tests/games.mjs` passed `/ar/games` and `/games`, including invalid saved IDs, replay without extra XP, localized victory copy and downloads
- `npm run rehearse` restored 13 files, 12 records, epoch 13, mail off
- Browser inspection covered home, tools, guides, projects, news, about, booking fallback, preferences, account, studio guest denial, games EN/AR, and the branded 404

## Owner actions still required

1. Review the private staging URL. No merge to `main` or public domain launch without that approval.
2. Refresh Wrangler login so R2 can be created for staging media uploads.
3. Confirm social URLs for `samsherif.ai` before any platform links go live.
4. Provide Google OAuth client, owner subject and recovery identity.
5. Provide a private Cal.com event, real hours and a two-device booking pilot.
6. Confirm Outlook inbox receipt; keep `hello@samsherif.com` off until mailbox and reply authentication pass.
7. Approve RSS sources, Telegram bot credentials and newsletter sender DNS before enabling those flags.
8. Review privacy copy, disclosures, asset licensing and real-device Safari/VoiceOver.

## Intentionally off

Public checkout, live mail, live booking, automatic LIVE presence, public Studio, production migrations and paid plans.
