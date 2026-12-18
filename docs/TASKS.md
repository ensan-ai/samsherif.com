# Delivery backlog and acceptance matrix

All E tasks pending. Record each ID separately. A passing fixture does not certify a live service. Each ID requires reviewed diff, reproducible evidence, negative case and rollback note. Legacy TEST-CASES are additional required regressions. Product areas 01–15 from plan v4 appear below.

| ID | Needs | Area and deliverable | Pass condition and evidence |
|---|---|---|---|
| E01 | — | 15 Baseline | Rebuild from clean Mac clone, run local migration once, check / and /api/state. Save sanitized screenshots and URL inventory. No production credentials. Compare with source v3 |
| E02 | E01 | 12 Calendar | In private test calendar pick same instant in Dubai/Cairo from two devices. Exactly one confirmation. Verify reschedule, cancellation, WhatsApp choice, assessment skip, no newsletter, provider outage fallback. Record redacted timeline |
| E03 | E02 | 12 Presence | Fake clock and approved live pilot separately. Solo, bot, duplicate device, anonymous guest, old tab and outage never light LIVE. Confirmed pair only. Leave hides on next check, absolute TTL 60s. If proof unavailable mark blocked and disable badge |
| E04 | E01 | 07,15 Storage | Apply forward migrations on empty and legacy fixtures twice with migration tracking. Restore and compare. Concurrent writes yield one success and one 409. Inject failure midway and prove unchanged epoch and public state |
| E05 | E04 | 02,03 Tool relations | One Claude, 15 reels, comparison linked twice. Publish #16 then hide. Verify 15→16→15 count, draft isolation, cover priority, stable links, absent URL and all five placements |
| E06 | E05 | 02,03,15 Routes | Direct HTML with JS disabled has title and body. Modal Back restores scroll and focus. Old item and lang links resolve, aliases 301, hidden 404, retired 410. Validate sitemap and reciprocal translations |
| E07 | E06 | 01,04,12 UI | EN/AR screenshots at 360/390/768/1440. Preserve hero poster/video and glass nav, 39 logo assets, pause and reduced motion. Test touch slider, goal filters, empty state, projects and About CTA. No page overflow |
| E08 | E05 | 05 Search | Freeze 30 Arabic and 30 English labelled queries including typos, homonyms and no-answer cases. ≥90% expected top-three on answerable cases and zero fabricated answers. Hide fixture and refresh. Verify no query text in network |
| E09 | E04,E12 | 07 Studio | Owner edits slides, links, logo visibility, accents, sections, bilingual copies and FAQ. Preview, publish, hide, restore and reject stale version. Editor denied publish and member data. Malformed media rejected. Audit every action |
| E10 | E09 | 08 Import | Paste and repeat one URL via Telegram and Studio. One draft. Reject unauthorized sender, internal redirects, oversized payload and invalid metadata. Manual entry remains usable. Different reels sharing a tool survive |
| E11 | E09 | 06 News | Duplicate links collapse, similar headlines await review. Preserve source date, hide expired breaking badge, retain dated archive on timeout. No draft story in ticker |
| E12 | E04 | 09 Access | Test Google with separate owner/member identities, logged-out and revoked sessions. Reject forged legacy identity headers. Merge saves only with permission. Sign out on shared device, export and delete own test profile. Zero cross-account reads |
| E13 | E12,E09 | 10 Community | Guest denied. Stable avatar across devices, one mutable reaction per item. Pending/rejected contributions private, approved attributed, report and hide tested |
| E14 | E04,E09 | 11 Consent | Simulated inbox only. Guest opt-in, expired token, resend, duplicate confirmation, manage cadence, no legacy auto-enrolment. No language/topic crossover. Cancel just before dispatch sends nothing |
| E15 | E14 | 11 Delivery | Dry-run daily/weekly by zone including DST boundary. Duplicate job and timeout never cause second send. Suppress bounce and complaint. Check sender DNS and authorized test inbox separately before enabling |
| E16 | E06,E12 | 13,14 Preview | Private sample and lesson resume in mock account. Protected asset denied before grant and after revocation. No public checkout, payment events or purchase CTA |
| E17 | E02,E07,E08,E09,E10,E11,E13,E15,E16 | 15 Integrated preview | Redacted evidence for enabled modules. Keyboard and screen reader complete details and booking. Zero critical axe errors. Mobile target median of 3 cold runs LCP ≤2.5s, CLS ≤0.1. Record device and throttling. Review disclosures, privacy, licenses, quotas and outage fallbacks |
| E18 | E17 | 15 Release rehearsal | Restore clean DB and files with mail disabled, compare checksums, exercise rollback and smoke tests. Check DNS, redirects, TLS, admin recovery, verification and renewal. Document disabled E03 or attach pilot result. No public deployment from this task |

First vertical slice E01 → E04 → E05 → E06. Run E02 early once a test account is available. A disabled external integration must have a verified fallback, explicit scope record and a pending test. It cannot be counted as passed. Before public activation obtain Sam's release decision for the exact scope.
