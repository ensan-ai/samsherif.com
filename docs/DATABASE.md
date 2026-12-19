# D1 • Logical schema and integrity contract

Design target only. Retain the existing Drizzle schema and migration history. Generate reviewed forward migrations with Drizzle Kit after authorization. Never reapply 0000 to an existing DB. All new entity IDs are immutable random TEXT UUIDs, timestamps INTEGER UTC seconds, money INTEGER minor units, booleans INTEGER 0/1, locale en or ar. Fields required unless marked ?. PK in bold, U unique, FK by named entity. Validate JSON by version with Zod. Restrict referenced deletes except own child links. Index both directions of every junction. No raw credentials in D1.

## Publication model

| Table | Key and fields | Constraints and read path |
|---|---|---|
| content | **id**, kind, state, version, first_published_at?, created_at, updated_at | kind tool/reel/guide/resource/project/news/faq/page/service/product/course. state draft/public/hidden/retired. Index state,kind,first_published_at DESC,id. Extra categories via taxonomy |
| revisions | **content_id,seq**, base_version, schema_version, payload_json, actor_ref, created_at | Immutable full draft including translations, links and associations. U(content_id,base_version) arbitrates competing edits. No private profile data in snapshots |
| releases | **content_id**, seq, published_at, owner_ref | Composite FK revisions. Public reads require public state and release. Draft edits never modify projections |
| copy | **content_id,locale**, title, summary, body_blocks_json, seo_title?, description?, share_media_id? | Published localized projection. Escape text. Rich blocks limited to approved types |
| routes | **path**, content_id, locale, mode | canonical/alias/gone. U(content_id,locale) where canonical. UTF-8 normalized path including language. No reuse of retired paths. Legacy query keys resolved via legacy_map |
| links | **content_id,role,position**, url, label_json?, disclosure?, source_key? | HTTPS. Distinguish primary, instagram, source, affiliate, download. Require commercial disclosure for sponsored or affiliate links. Index source_key |
| media | **id**, object_key U, sha256, mime, bytes, width?, height?, visibility, rights_ref, status | staged/ready/failed. Validate actual file bytes. Private by default. No public access by guessing key |
| assets | **content_id,slot,position**, media_id, alt_json, focal_x?, focal_y? | logo, pinned, cover, hero, poster, attachment. Focal numbers in [0,1]. Ready files only |
| edges | **src_id,dst_id,kind**, position | Both FK content. reel_tool requires reel → tool. No self edge. Reverse index dst_id,kind,src_id |
| groups | **id**, family, slug, labels_json, active | U(family,slug). goal, category, rail, slider, logo_strip. Seed the eight goals in PRODUCT |
| placements | **group_id,content_id**, position, starts_at?, ends_at? | Index group_id,position,content_id. End after start. Never bypass visibility |
| settings_history | **key,seq**, draft_json, actor_ref, created_at | Versioned layout, accents, logo order, services, nav and flags only. Reference media by ID. No JS, raw CSS, secrets or owner roles |
| settings_live | **key**, seq | FK settings_history(key,seq). Owner selects revision. Live meeting kill switch overrides all other settings |
| faq_aliases | **faq_id,locale,normalized_phrase** | Index locale,normalized_phrase. Answers via copy and edges. Ambiguity across FAQs allowed |
| catalog | **singleton**, epoch, changed_at | Single row. Epoch increments on all publish/hide/restore/layout actions. Scheduled boundaries force revalidation |

Public eligible reels are distinct related public items with requested translation. Count them even without covers. Order by first publication DESC then ID ASC. Select pinned ready tool image, then first eligible ready reel cover, then logo template or initials. Never change chronology on re-edit. A single comparison reel can belong to two tools. A missing translation shows an explicit other-language link outside the localized list.

### Writes

Save requires expected content.version. Insert the next revision with that base_version, then advance version in the same D1 batch. Every transition including publish and hide consumes a new base_version and appends a snapshot. Derive next seq from expected version. Enforce FK, unique and a database guard on insert requiring current base_version. A stale write must abort the batch. A zero-row UPDATE alone cannot abort it. Translate conflicts to 409. On publish replace only this item's owned projections, set releases, update state and epoch, append audit and outbox atomically. Restore copies an old snapshot as a new draft. Check dependencies again at publication. A failed R2 upload blocks publish. Remove unreferenced staged files only after grace period and reference check including retained revisions.

## Auth, participation and messaging

| Table | Key and fields | Rule |
|---|---|---|
| auth_* | Library-managed users, sessions, accounts and verifications | Inspect generated D1 migrations and pin version. Unique provider + subject. No email-based privilege linking |
| members | **id** FK auth user, alias, avatar_id FK avatar_catalog, locale, status, created_at | Persist one random original avatar. No inferred gender. Use public alias only |
| avatar_catalog | **id**, asset_path U, active, created_at | Seed from public/avatars/catalog.json. Restrict referenced deletes. New profile randomly gets one active ID. Existing ID remains stable when retired |
| grants | **member_id,role**, granted_at, revoked_at? | owner or editor. Single active owner via partial unique index. Service actors separately scoped |
| saves | **member_id,content_id**, created_at | Merge anonymous device saves only on explicit choice. Clear account cache on sign-out |
| reactions | **member_id,content_id**, kind, updated_at | like/useful/inspiring, one choice, removable. Index content_id,kind |
| submissions | **id**, author_id, target_id?, kind, body, url?, state, reviewed_at?, created_at | tool/experience, pending/accepted/rejected/hidden. Index state,created_at. Public alias after approval |
| reports | **submission_id,member_id**, reason, state, created_at | Owner moderation. No public reporter data |
| subscribers | **id**, email_key U, delivery_email, locale, zone, state, verified_at?, stopped_at?, version | Trim and lowercase key, keep dots and plus tags. pending/active/stopped/suppressed. No account FK. Index state,id |
| preferences | **subscriber_id,topic**, cadence, next_due_at?, updated_at | news/offers, off/daily/weekly. Index cadence,next_due_at. Default off |
| consent_log | **id**, subscriber_id, purpose, action, wording_version, happened_at | Record confirmation, topic changes, withdrawal. Do not log token or IP |
| mail_tokens | **digest**, subscriber_id, purpose, expires_at, consumed_at?, version | Random token stored hashed. Confirm, manage and unsubscribe scopes separate. Confirmation by POST. Repeated opt-out succeeds harmlessly |
| campaigns | **id**, topic, locale, period_key, body_version, state, approved_at?, approved_by? | U(topic,locale,period_key). Immutable approved body. One owner approval per send |
| deliveries | **campaign_id,subscriber_id**, state, provider_id?, attempted_at?, consent_version | U(provider_id) when set. Check active consent and cadence immediately before dispatch. Unknown outcome reconciled before retry |

## Operations

| Table | Key and fields | Rule |
|---|---|---|
| imports | **kind,canonical_source**, content_id?, state, actor_ref, last_attempt | Unique normalized source per kind. A linked tool URL never deduplicates two reels |
| feeds | **id**, url U, enabled, etag?, last_success?, next_due | Index enabled,next_due |
| news_items | **content_id**, feed_id, source_url U, title_hash, source_time, fetched_at, breaking_until? | Similar headline goes to review. Preserve source time. No stale breaking badge |
| booking_events | **provider,booking_key**, state, provider_updated_at, start_at, end_at, replaces_key?, allowed | Optional verified mirror only. HMAC opaque IDs. No guest details or Meet URLs. Reject older updates and reconcile ties with provider |
| status_cache | **singleton**, kind, checked_at, expires_at | live/manual/unknown. No history. Automatic validity ≤60 seconds. No participants |
| receipts | **channel,event_key**, request_hash, result_ref?, received_at, expires_at | Deduplicate Telegram, signed webhooks and writes. Different payload with same key returns 409 |
| jobs | **id**, dedup_key U, kind, target_ref, state, attempts, due_at, lease_until?, error_code? | Index state,due_at. No raw payloads with PII. Conditional lease |
| audit | **id**, actor_ref, action, target_ref, seq?, at, request_id | Append-only by service. No emails, secrets, queries or bodies. Index target_ref,at |
| legacy_map | **source,legacy_id**, target_id, source_hash | Deterministic resumable imports. Reject ambiguous matches |

Deferred private design only. products(**content_id**,price_minor,currency,sample_id?,protected_id?), courses(**content_id**,price_minor?,currency?), lessons(**id**,course_id,position,asset_id,preview), progress(**member_id,lesson_id**,offset_seconds,completed_at?), entitlements(**member_id,content_id**,source,starts_at,ends_at?,revoked_at?). U(course_id,position). Validate lesson membership and effective entitlement server-side on each access. No payment records or live fulfillment.

## Migration rehearsal

1. Inventory records.id = site and feed cache separately, readers, seed defaults, R2 keys, file hashes, links and counts per locale. Detect millisecond Dates in legacy readers. Snapshot encrypted outside Git. Never infer live content from seed.
2. Replay sanitized fixtures into an isolated DB. Map old IDs and slugs first, then translations, media, links, relations, placements, releases. Quarantine collisions. Private legacy readers remain separate until consent is proven. Never convert a ChatGPT ID to a Google identity by email.
3. Rerun twice. Require identical IDs/counts, no dangling edges, foreign_key_check clean, all old public URLs resolved, matching file hashes, no public drafts and zero sends. Test both empty and populated installations.
4. At approved cutover freeze writes briefly, replay the delta and compare again. Preserve previous app/database pair read-only. Failure restores the pair together with sends paused. Reconcile any later writes and unsubscribe events before resumption. Never overwrite live data during a rehearsal.
