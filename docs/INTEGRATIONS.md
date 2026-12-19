# Integration and activation register

The code can start now. Each connector has a local adapter/mock. The listed real-service tests remain pending. Separate local, preview and production resources and allowlisted redirect URLs. Secrets reside in local ignored files / Worker secrets and provider consoles, never Markdown, source, browser response or agent messages.

| Service | Chosen direction | Required input at activation | Proof / fallback |
|---|---|---|---|
| Personal domain | samsherif.com, Cloudflare independent project | access to active zone, ownership and current records | verify DNS/TLS, canonical redirects and renewal; private preview until launch |
| Public inbox | samsherif.media@outlook.com (approved) | confirm inbox access and test contact receipt | mailto Outlook until domain mail works |
| Domain inbox | target hello@samsherif.com | choose mailbox or inbound forwarding with reply capability; domain control | test external inbound, outbound from exact address, reply and SPF/DKIM/DMARC alignment before switching |
| Transaction mail | Resend candidate, separate verified sending identity | provider access, DNS and restricted API key; consent mail templates | synthetic inbox adapter until verified; no sends by default |
| Newsletter/offers | separate sending stream, proposed news@updates.samsherif.com | domain verification and marketing quota/consent review | dry-run plus test recipients only, hard stop/opt-out |
| Authentication | Google OAuth via Better Auth candidate | OAuth client, redirect URI, app secret, verified owner provider subject established out of band | fixture identities, reject forged headers/expired sessions |
| Booking | Cal.com individual + Google Calendar + Meet | allowed booking type, actual hours, Dubai timezone, consent/fields | embed → provider link → Outlook; no false confirmed state |
| Meeting status | Google Meet scoped only to work meeting | separately authorized presence scope/pilot/participant proof | OFF default; manual status clearly labelled, TTL |
| Import | Telegram Bot API | dedicated bot + webhook secret + allowlisted user/chat | local manual Studio input |
| News | approved RSS/Atom sources | list reviewed once by owner, no personal data | use local sample feeds and dated archive |
| Social | handle samsherif.ai | verify actual platform URLs and owner profile | hide invalid/unconfirmed links |
| CI | GitHub Actions checks | runner availability | local npm build, tests and evidence |
| Data | D1 and R2 | preview DB/bucket, production separate, backup and restore | Wrangler local, no remote writes |

## Social configuration

Prepare optional links rather than a hard-coded list. Sam confirmed the common handle. Candidate patterns (not verified live): https://www.instagram.com/samsherif.ai/ ; https://www.tiktok.com/@samsherif.ai ; https://www.facebook.com/samsherif.ai ; https://www.youtube.com/@samsherif.ai . Only enable a platform after Sam's account/URL is confirmed. Do not invent LinkedIn/X URL variants. Instagram reel links preserve their source. Social links open with safe external navigation.

## Email change runbook

1. Keep Outlook as public contact and admin correspondence. Contact setting and sender identities separate from OAuth and newsletters. Never give owner access because an address matches.
2. Inspect current DNS and provider ownership before making changes. Do not overwrite existing MX/SPF; merge sender SPF as required. Select actual mailbox or forwarding for hello with verified outbound reply, and preserve inbound mail. Forwarding alone does not establish authenticated sending.
3. Configure separately verified transactions and marketing senders, use a dedicated subdomain for marketing. Confirm sender and provider quota. Set DKIM and DMARC alignment after checking original records.
4. Test from authorized external inbox to hello, outbound from hello, reply path and authentication headers; check unsubscribe and suppression mock → separate controlled test.
5. Switch public contact setting to hello after proof, keep Outlook receiving as fallback if configured, record time and rollback. No DNS changes have been made by this plan.

## Environment and flags

Use ignored local variables and Worker bindings in each environment. Document required variable names when adapter versions are pinned. Proposed flags AUTH_ENABLED, BOOKING_ENABLED, AUTO_LIVE_ENABLED, IMPORT_ENABLED, FEEDS_ENABLED, MAIL_SEND_ENABLED, STORE_ENABLED, ACADEMY_ENABLED. Default external writes and live mail/checkout false; allow local mocks. Flag enforcement on server, never only hidden UI. Preview is private. Record actual quota, provider/date, failure fallback and test evidence in STATE. No paid plan or usage billing automatically enabled.

## E12 configuration

Better Auth 1.7.31 MIT, 20 additional packages via npm with scripts disabled. D1 migration 0003 uses the generated auth tables and separate member grants. Only enable on a private HTTPS origin with AUTH_ENABLED=true, AUTH_ORIGIN (exact origin), AUTH_SECRET (random secret at least 32 characters), GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Worker secrets. Use /api/auth/callback/google on the same origin. Verify Google account subject out of band before granting the single owner in a separate authorized operation. No role is inferred from email. Sign-in, callback, session and sign-out are the only exposed library paths. Exercise revocation before opening preview. The email/password fixture lives exclusively in tests/access.mjs. Pending deletion disables the profile and revokes sessions. No automatic erasure or newsletter cancellation.

## Imports

Use /api/events/telegram with IMPORT_ENABLED=true only in a private authorized test. Bind TELEGRAM_SECRET, TELEGRAM_USER, TELEGRAM_CHAT and optionally IMPORT_HOSTS (comma-separated trusted public hostnames). Require Telegram's secret header, exact chat and human sender, fresh message and one HTTPS URL. The destination becomes a draft reference only. No bot reply or outbound metadata fetch is enabled. A vetted public-only egress transport is required for metadata enrichment. Enter details in Studio when metadata is missing.

## News review

fast-xml-parser 5.12.1 MIT, eight installed packages, no install warnings. Bind FEEDS_ENABLED=true, FEED_URLS (up to four comma-separated approved RSS/Atom URLs), FEED_HOSTS (exact vetted public hostnames including article and redirect domains) only after egress review. Attach a private hourly Worker cron under quota. Each pull is limited to 12 entries and 1 MiB per feed. The archive uses original UTC dates. Review content, translation, sourceDate and optional breakingUntil (UTC seconds) in Studio before publishing. No cron or live sources configured.

## Booking pilot

Set BOOKING_ENABLED=true and CAL_EVENT_URL=https://cal.com/ACCOUNT/EVENT (actual lowercase slugs) only after verifying a private event type, approved opening hours and Google Calendar conflict checks. Configure Meet, 20 minutes duration, 10 minute buffer, 12 hour notice, 14 day window and daily cap two. Require name and email, optional problem statement and conditional international phone if WhatsApp requested. Check confirmation, cancellation and rescheduling at provider. No newsletter field or browser confirmation event. Contact remains available beside embed and direct link.

## Consent and campaign simulation

No mail provider is active. Use node --import tsx tests/consent.mjs and node --import tsx tests/mail.mjs. Pass one temporary in-memory inbox to the consent service only in a fixture. Real mail needs a separately reviewed transactional adapter and a marketing adapter. Deliver links as /preferences#purpose=confirm&token=... using the applicable purpose (confirm, manage, unsubscribe). GET never changes consent. No public enrollment while the adapter is missing. Campaign simulation uses local dates, 09:00 or later, Monday for weekly, and 50-row cursor pages. These are test defaults pending schedule review. Timeout leaves the outcome unknown for reconciliation. Never replay an uncertain delivery. Bind suppression only to verified provider events after an authorized test. No production send handler is registered.

The E14 Worker also accepts an authorized transactional binding named TRANSACTIONAL_MAIL with an asynchronous send method accepting to, subject and text. It requires TRANSACTIONAL_ENABLED=true and a fixed HTTPS PUBLIC_ORIGIN. With either the binding or settings missing the public form cannot request new tokens. The mock in tests/newsletter-ui.mjs stays outside the Worker and sends nothing. Keep the separate marketing adapter disabled until suppression and sender verification pass.
