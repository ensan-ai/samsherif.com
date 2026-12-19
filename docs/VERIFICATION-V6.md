# Sam Sherif v6 · local verification ledger

19 December 2026. This ledger supplements TASKS.md. Each task branch includes its predecessors. Review the latest integration tip as one stack. Main is still the original handoff. Production release is blocked.

## Task evidence

| Work | Code | Verified locally | Outstanding |
|---|---|---|---|
| E01 | f616f55 | Clean Mac clone, 0000 and 12 seed IDs, baseline guest denial, 10 Chromium views. URL list in BASELINE.md | No hosted data supplied |
| B01 | 24ffb59 | Header icon and favicon, portraits, 12 avatars, 30 EN/AR captures, keyboard focus and reduced motion | Safari and real device review |
| E02 | 5b3199a | Time-zone display, optional assessment, gated Cal embed, direct link and Outlook fallback. Simulated slot race, change and cancellation | Private Cal, Google Calendar, Meet, approved hours and two-device pilot |
| E03 | 4ebea92 | Fake clock and simultaneous requests, false-presence exclusions, TTL and unknown API | No human proof. LIVE disabled. No real attendance ingestion |
| E04 | b9ee8e2 | Miniflare D1 migration replay, optimistic conflict, abort and rollback, legacy reader isolation, synthetic restore | Review actual legacy rows and object inventory before any cutover |
| E05 | c0c5de8 | Comparison attached twice, 15→16→15, draft isolation, missing link, static cover priority and five placements | Production content review |
| E06 | f1e49d1 | No-JS EN/AR HTML, reciprocal alternates, sitemap, legacy item, aliases, 404/410 and modal Back | Domain proof and crawl checks |
| E07 | f2cbcfe, 44bb3f9 | Orbit unchanged, 39 logos, touch, pause, empty goal and clear filter, About contact. Goal defaults mapped to seed content | Verify intended editorial assignments |
| E08 | d7e2822 | On-device search, 27 of 27 answerable fixtures per language in top three, six no-answer cases and question privacy | Real query diversity unknown |
| E09 | 42490b2, c0289a5 | Signed Studio editing and publishing, stale version denial, editor restrictions, appearance settings, restore, audit, staged R2 release and hide | Single-frame lossy WebP covers only. Structural validation and checksum do not fully decode the image. No production media migration |
| E10 | 273a7db | Allowlisted Telegram and Studio submissions deduplicate to drafts. Invalid actor, redirects, size and content type rejected | Bot provisioning, reply buttons and live metadata enrichment remain off |
| E11 | 41710ff | RSS/Atom parser, duplicate URLs, similar headlines held for review, dates, expiry and archive fallback | Approved sources and schedule |
| E12 | ca09a93 | Pinned Better Auth, generated D1 auth tables, signed synthetic sessions, revocation, explicit merge, profile export and deletion request | Live Google callback, owner recovery and final erasure process |
| E13 | 00fe86f | Persisted random ID, mobile picker reload, guest denial, mutable reactions, review, attribution, reports and hide | Real provider multi-device pilot |
| E14 | 409699c, 42cdb74 | In-memory inbox and browser opt-in, POST-only confirmation, expiry, reissue, cadence, opt-out, no automatic import | Authorized transactional binding and controlled delivery |
| E15 | 32a185f | Owner approval and immutable campaign, DST periods, consent recheck, bounce/complaint simulation, timeout reconciliation guard | Marketing transport, authenticated provider events, DNS and test recipients. No sending enabled |
| E16 | 4a6bd53 | Private sample, offset, cross-area denial and revocation with a mock object binding | Supply licensed preview content and scope grants. No checkout |
| E17 | b07de07 | Signed mobile Studio and profile, browser navigation, keyboard, axe and local timing | Manual screen reader, Safari, privacy, disclosures, licensing, live quota review and CI rollout |
| E18 | 348ef48 | Cold D1/R2 recovery and rollback, owner health, bounded jobs, read-only DNS check. See REHEARSAL.md | Public IP records, TLS, redirects, renewal confirmation, live alerting and hosted backups |

## Interpretation

Positive results apply to the checked fixtures only. The signed browser tests route private API calls into a separate D1 test harness. Google credentials, real account changes, live campaigns, external messages and real bookings are outside those results. No default owner or production mock sign-in exists. The API uses guarded D1 SQL migrations and JSON release snapshots with relational projections. The broader logical design in DATABASE.md remains a design reference. No inference about load capacity follows from twelve fixture records.

See README for exact replay commands, STATE for the tested revision and integration history, and INTEGRATIONS for activation steps. Keep approval and release scope separate from local verification.
