# UI and UX contract v6

## Locked visual baseline

Use the current code and screenshots captured in E01. Keep dark #0B0A0C, accent #FF924E, warm lighting and glass navigation. Maintain orbit.mp4 and poster; no full-screen face replacement. Cairo 400 body, 600 menu, 700 secondary headings/buttons, 800 hero H1; Manrope Latin. See brand file for context-based photos. Preserve all EN/AR interactions, responsive layout, reduced motion and browser Back. Existing shell may gain new items only as necessary for approved flows.

## Page and component matrix

| Surface | Visitor sees / acts | Data and states |
|---|---|---|
| Home | Hero with Explore tools / Work with me or Projects, ticker, spotlight, logo strip, reels, goals, picks, resources, news, projects, booking, newsletter | published settings + catalog; hide unavailable sections, show dated archive; no fake metrics |
| Tools / goals | filter, tool card, related count and cover | one tool, distinct public localized reels, pinned/eligible/fallback image, clear filter |
| Reel / guide / resource | modal from list, canonical page from deep link; steps, copy, external link | title/description visible without JS; ESC/back restores focus and scroll; 404 hidden, 410 retired; disclosure |
| News | source, published date, reviewed items | actual last refresh, expired breaking badge removed, archived state on failure |
| Projects | solution, result, evidence and CTA | only documented results, no generic claims, contextual work image |
| About | full selected portrait and honest bio, work, contact | public info, verified social links, outlook while hello pending |
| Search / Ask Sam | compact desktop panel, bottom sheet mobile; FAQ, local results and suggestions | MiniSearch locale index only, no LLM, no queries in network; no result + clear filters, ambiguous options |
| Work with me | choose direct booking or optional assessment; select time, name/email, conditional WhatsApp | local timezone, provider confirm, conflicts refresh, unavailable vs outage distinct; contact fallback |
| Newsletter | select topic and cadence, request confirm, manage preferences and opt out | guest allowed; pending until verified, resend/expired/stop states, no account required |
| Account | Google signin, explicit alias/profile, avatar picker and saves | stable assigned avatar, change and persist, opt-in merge, denied state, export/delete, sign out clears private state |
| Community | reaction and contribution in details | guests see sign in; own pending private; approved attributed; reports and moderation |
| Studio | owner content queue, editor draft, bilingual preview with diffs, publish with version | private no-store; validation and conflict messages, stale edit cannot replace live copy; audit; hide/restore |
| Academy/store | authorized private previews only | no public payment buttons, unauthorized gets 404/403; access checked per asset |

## UX interaction rules

- Layout uses logical CSS directions; chronological logo loop independent of language. RTL Arabic copy without letter-spacing. Use current header nav at desktop, menu on mobile. Header English brand name stays LTR. Do not add unrelated navigation. Link locale switch to equivalent route, not always home.
- Hero video is decorative, silent and looping, poster immediate. Pause/play accessible. Put a 48–56px avatar or subtle thumbnail beside the role only if it doesn't interfere with video/reading. About is the only place with direct headshot prominence.
- For new loading states show skeleton or reserved media aspect ratio, use short clear error with retry. Focus on dialog trigger when dismissed. No autoplay audio; no scroll hijacking.
- Keyboard order, semantic labels, visible focus, contrast, language labels and screen-reader updates. Reduce motion: static poster, static logo strip or manual pause, no essential information in animation.
- Each editable Studio field must have label, current status, unsaved state, validation and conflict recovery. Preview and publication explicitly separate. Avoid settings links for secrets. Use existing inputs/buttons.
- Responsive checks: 360, 390, 768, 1024, 1440px. Check Arabic and English, keyboard, long title, missing media, slow load, offline provider, mobile Safari. Test horizontal page overflow and touch targets of at least 44px for primary actions.
