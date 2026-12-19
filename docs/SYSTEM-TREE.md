# System tree — target topology

## الخريطة

```mermaid
flowchart TD
  V["زائر / عضو"] --> UI["واجهة الموقع · EN/AR"]
  S["سام / محرر"] --> ST["Studio"]
  T["Telegram"] --> IM["بوابة استيراد"]
  UI --> API["Workers · SSR وAPI"]
  ST --> API
  IM --> API
  API --> AUTH["جلسات وأدوار"]
  API --> CORE["خدمات المنتج"]
  CORE --> DB["D1 · سجلات وإصدارات"]
  CORE --> FILES["R2 · وسائط"]
  CORE --> OUT["Jobs / Outbox"]
  OUT --> MAIL["مزود البريد"]
  OUT --> FEED["مصادر الأخبار"]
  API --> CAL["Cal.com / Google"]
  AUTH --> GOOG["Google OAuth"]
```

## شجرة المستخدم والوظائف

```text
samsherif.com
├── Public / (EN) and /ar/ (AR)
│   ├── Global shell
│   │   ├── Logo + glass navigation
│   │   ├── Locale switch (same content)
│   │   ├── Ask Sam → published search index
│   │   └── Account button → session/profile
│   ├── Home
│   │   ├── Orbit hero + CTA + small portrait accent
│   │   ├── Breaking/archive ticker → published news
│   │   ├── In the spotlight → five configurable slots
│   │   ├── Logo band → approved tool taxonomy
│   │   ├── Latest reels → content edges
│   │   ├── Explore by goal → 8 goal categories
│   │   ├── Sam's picks → curated placements
│   │   ├── Resources / guides / comparisons
│   │   ├── News archive
│   │   ├── Built by Sam → projects + behind-work imagery
│   │   ├── Work with me → live provider calendar or email fallback
│   │   └── Newsletter → consent
│   ├── Tools / tools/{slug}
│   │   ├── Search / filter / order
│   │   ├── Tool profile (one canonical record)
│   │   ├── Related published reels + count + chosen cover
│   │   └── External link + commercial disclosure
│   ├── Reels / reels/{slug}
│   │   ├── Cover + steps + copy resource
│   │   ├── Associated tools (many-to-many)
│   │   └── Original Instagram link
│   ├── Goals / guides / resources / news / projects
│   │   └── Collection → detail
│   ├── About → full portrait + biography + services + contact
│   ├── Work-with-me → slots + optional assessment + confirmation
│   ├── Preferences → confirm / manage / unsubscribe
│   └── Footer → legal + verified social links
├── Member /account
│   ├── Google sign-in → server session → initial member
│   ├── Persisted original avatar → picker
│   ├── Public alias + locale
│   ├── Saved content → explicit merge of device saves
│   ├── Reactions / contributions → moderation
│   ├── Export / delete request / sign out
│   └── Private academy / store preview (disabled for public)
├── Owner /studio
│   ├── Dashboard: content health, publish queue, jobs, quota
│   ├── Content: tool, reel, guide, project, news, FAQ, service
│   │   └── import → draft → preview → publish / hide / restore
│   ├── Appearance
│   │   ├── Section order/visibility, slider, approved media
│   │   ├── Logo band and motion settings, accent, locale copy
│   │   └── Versioned preview, owner-only publish
│   ├── Social/content import → Telegram and manual
│   ├── Member contributions → review / report / hide
│   ├── Newsletter → audience consent + approve campaign + deliveries
│   ├── Booking → availability manager link + LIVE kill switch
│   ├── SEO → translations, canonical, sitemap, broken links
│   ├── Integrations → readiness/status, no raw secrets
│   └── Audit, backup and restore evidence
└── Background operations
    ├── Scheduled feed pull → dedup → draft
    ├── Publication outbox → catalog epoch / cache invalidation
    ├── Consent check → approved mail → delivery receipt/suppression
    ├── Booking receipt → verify/dedup → public status projection
    └── Backup / health / quotas → Studio warnings
```

## Source tree and target module placement

The source is currently a single app. Add the following boundaries incrementally; paths labelled target are proposed module boundaries, not claims that files exist. Preserve current routes during migration and use the existing framework conventions.

```text
repository/
├── AGENTS.md / CLAUDE.md / README.md / MASTER-PLAN.md / STATE.md
├── docs/ (contracts + acceptance matrix)
├── app/ [existing]
│   ├── layout.tsx / page.tsx / globals.css
│   ├── [section]/page.tsx / site.tsx / studio.tsx / logo-band.tsx
│   ├── data.ts / server.ts / chatgpt-auth.ts (legacy bridge; retire auth)
│   ├── api/{state,media,news}/route.ts (compatibility)
│   └── target: localized collection/detail, account, preferences, studio
├── components/ [existing]
│   ├── ui/ (preserve accessible primitives)
│   └── target: content, search, avatar, account, booking, studio
├── lib/ [existing + target]
│   ├── contracts/       Zod validation, errors, DTOs
│   ├── auth/            session, identity, authorization
│   ├── content/         repositories, publication, routing
│   ├── catalog/         projections, covers, counts, search index
│   ├── members/         profile, avatar, saves, moderation
│   ├── integrations/    booking, feeds, Telegram, mail adapters
│   └── jobs/            queue, lease, receipts, outbox, metrics
├── db/                  existing schema/index; add reviewed tables
├── drizzle/              forward SQL migrations, tracked journal
├── worker/index.ts       entrypoint, scheduled handlers
├── public/
│   ├── existing hero, Cairo, Manrope, brands and article media
│   ├── identity/        optimized public-safe assets
│   └── target avatars/  original assigned avatar set
├── tests/ [target]
│   ├── unit / contracts / integration (local D1) / browser / fixtures
│   └── sanitized acceptance evidence (no PII)
├── scripts/              install, build, migration, smoke, backup
└── package.json / package-lock.json / vite.config.ts / cloudflare-env.d.ts
```

## Connection contract

| Interface | Direction and data | Authority and isolation |
|---|---|---|
| Browser → SSR/API | locale, content, forms, cookie | reads public projections, validates session per private request |
| Studio → API | expected version, draft, publish, flags | only owner publishes, editor draft only |
| API → D1 | parameterized SQL, release projections, identity | single writer transaction boundary, D1 batch, FK and version guard |
| API → R2 | immutable object keys and authorization | public published media via checked endpoints; private preview gated |
| Telegram → webhook | permitted actor/chat, URL, dedup key | verified token plus allowlist; no owner session |
| Worker → feeds | safe HTTPS, cached ETag | draft only, approved domains, stale archive fallback |
| Worker → mail | confirmed recipient, consent version, campaign | mock until enabled, dedup and suppression |
| Client → Cal.com | dates, optional assessment | provider owns booking, site never claims success before provider |
| API → Google | auth identity distinct from calendar scopes | stable provider subject, no reliance on email or host headers |
| Jobs → health | counts and redacted errors | no raw search questions, member or client details |

Publication route: Owner approval → server role and version check → atomic D1 release and catalog epoch → public HTML and search index update. Failure rolls back transaction. R2 staging is a separate step, validated before release. Browser never gets D1 credentials, R2 private URLs, access tokens or provider keys.
