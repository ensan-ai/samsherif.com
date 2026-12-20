# SAM Platform V7 — Visual recovery review (local)

**Branch:** `preview/code-games` (unpushed)  
**Preview:** `http://127.0.0.1:8820` after `npm run build && PORT=8820 npm start -- --port 8820`  
**Status:** Implementation ready for Sam’s **visual approval** — not declared complete until reviewed in browser.

## Creative direction (summary)

- **Identity preserved:** obsidian base, amber accent, Cairo/Manrope, approved `public/identity/` photography, metallic Code Games packs unchanged in behaviour.
- **New layer:** `app/experience.css` + dedicated surfaces (`reels-hub`, `wire`, `reel-detail`, `lab` landing, `lab-player`, `playground` lobby, `connect` stage, `My Space` tiles).
- **Honesty:** no fake news, bookings, or ranks; Wire layout fixtures only on localhost with dashed banner; academy fixture player only at `/academy/preview`.

## Before / after assets

| Page | Before | After (desktop) | After (mobile) |
|------|--------|-----------------|----------------|
| Home EN | `before/home-en.png` | `after/home-en.png` | (home tests in browser suite) |
| Home AR | `before/home-ar.png` | `after/home-ar.png` | — |
| Reels | `before/reels-en.png` | `after/reels-en.png` | `after/reels-mobile-ar.png` |
| Reel detail | `before/reel-detail-en.png` | `after/reel-detail-en.png` | — |
| Wire | `before/news-en.png` | `after/news-en.png` | — |
| Lab landing | `before/academy-en.png` | `after/academy-en.png` | — |
| Lab player | — | `after/academy-player-en.png` | — |
| Playground | — | `after/games-en.png` | `after/games-mobile-en.png` |
| Connect | — | `after/connect-en.png` | — |
| Account | — | `after/account-en.png` | — |

*Some “before” captures were taken at the start of recovery; playground/connect/account were not in the first batch.*

## Page-by-page changes

### After the Reel (`ReelsHub`)
- Featured cinematic tile + vertical 9:16 rail and grid.
- Topic chips + search; tool strip from published tools.
- Detail page (`ReelDetail`): sticky cover, prompt card, numbered steps, resources.

### The Wire (`Wire`)
- Magazine lead + asymmetrical mosaic; category chips; reading progress bar.
- Home module links into full newsroom.
- Localhost-only layout fixtures (labelled, not real news).

### The Lab
- Landing: three pathway cards with distinct art; **no video on landing**.
- Fixture player: `/academy/preview` (and `/ar/academy/preview`) with curriculum sidebar, tabs, captions.

### Playground
- Lobby: pointer-lit hero, mode cards, stats, styled top-five board, session card.
- Code Games: existing packs/ranks in `games--lobby` section below (separate XP track).

### Let’s talk / Connect
- Studio portrait + glass booking panel; calendar integration unchanged.

### My Space / Account
- Member hero + grid tiles (playground, lab, wire); profile flows unchanged.

## Quality gates run

| Check | Result |
|-------|--------|
| `npm run typecheck` | Pass |
| `npm run lint` | 0 errors (img warnings only) |
| `npm test` | Pass |
| `npm run build` | Pass |
| `PORT=8820 npm run test:browser` | Pass; LCP ~748–792 ms local |

## Known follow-ups (for Sam / next pass)

1. **Custom reel cover art** per slug in CMS (currently reuses tool/guide WebPs where available).
2. **Dedicated pathway illustrations** (SVG/WebP) instead of CSS-only atmosphere.
3. **Motion pass:** shared layout transitions only where they add clarity; respect `prefers-reduced-motion` (already on hero pointer light).
4. **Safari / VoiceOver** on-device review (out of scope for Linux agent).
5. **Visual sign-off** from Sam on EN + AR at 390 / 768 / 1440 on real Mac.

## Round 2 — 2026-12-20 (Claude Code, local)

Status: **still awaiting Sam's visual approval.** Nothing pushed or deployed.

Screenshots: `round2/` — 10 pages × 390 / 768 / 1440 × EN / AR (60 WebP, 1080px max). No horizontal overflow at any size.

| Area | What changed |
|------|--------------|
| Reels hub | Per-slug SVG covers (`app/reel-cover.tsx`): translate = headphones + EN/ع, meeting = notes → checklist, lead = follow-up path, free prompt = `{ }` card; deterministic fallback for new slugs. Fixed stretched grid cards (global `a{align-items:center}` collapsed posters) and the clipped rail. Discovery: search, Reels/Guides switch, localized topic chips, live count, "Prompt inside" badge, empty state with clear-filters, tool chips. |
| Reel detail | Same per-slug cover, sized for mobile. |
| Wire | Removed Sam's portraits from news cards (misleading). Generated source art, read-later (localStorage `sam.wire.later.v1`, Latest / Read later switch with count), skeleton loading, error + retry, designed empty state linking to the email digest, refresh status line. |
| Lab landing | Pathway SVG illustrations, "Planned" pill, three outline modules per path. |
| Lab player | VTT-driven chapters (click to seek, active highlight), live transcript, watched % bar + mark complete, resume position, course progress ring, curriculum with done/preview/locked states, notes saved per lesson on device, locked-lesson state, mobile tab scroll. |
| Playground | Fixed mode cards (title/subtitle ran together); replaced with: device stats (rounds / best / streak / verified XP), today's question card from `/api/v1/games/daily` (answers stay hidden), round progress dots, right/wrong styling + explanation + Next, result screen with score ring and win/solid/tough verdicts, five achievements derived only from real local play, honest leaderboard empty state. Code Games section re-centered. |
| My Space | Signed-out: welcome with five catalog avatars, clear value, sized Google button, privacy line, three perks. Signed-in: profile card (96px 3D avatar, alias, avatar picker), progress tiles, saved items resolved to titles, Privacy & data actions. Test selectors kept. |
| Connect | Booking panel heading reduced (was a second giant H1). |
| Motion | Hover lifts, cover motif scale, avatar bob, skeleton shimmer — all disabled under `prefers-reduced-motion`. No page-level entrance animation (protects LCP). |

Gates (port 8821, my own server): `npm run typecheck` pass · `npm run lint` 0 errors / 20 warnings (native img + existing) · `npm test` pass · `npm run build` pass · `PORT=8821 npm run test:browser` pass, mobile LCP ~736–768 ms, CLS 0. Playground round played end-to-end EN 1440 + AR 390; signed-in My Space checked with mocked `/api/me`.

Open for Sam's eye: home Reels row still uses the old gradient title tiles (home is the locked baseline — unify only if approved); Community/Club page is a bare honest empty state; Safari / VoiceOver / real device untested.

## Rollback

Revert this visual layer commit(s) on `preview/code-games`; no schema or hosted Worker changes required for rollback.