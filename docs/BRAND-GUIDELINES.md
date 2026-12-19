# Sam Sherif identity · 19 December 2026

Direction accepted by Sam: current interface + custom S symbol + contextual portraits, with warm orange/black. No visual redesign. The SVG path is taken from the supplied logo assets; amber variant intentionally uses website colors rather than the supplied multicolor gradient. No use of ANTRIV ant logo.

| Shipped file under public/identity/ | Placement | Notes |
|---|---|---|
| logo-amber.svg | header small mark / favicon source on dark | amber #FFBD77 → #FF924E → #C55320, preserve play triangle and S |
| logo-white.svg | monochrome dark surfaces | high contrast |
| logo-black.svg | monochrome light surfaces | high contrast |
| logo-color.svg | light background alternate | supplied black/orange mark |
| glass-emblem.webp | optional occasional brand decoration or OG/brand sheet | original liquid-glass orange/obsidian image, 720x720. Not a favicon or default nav image |
| about-sam.webp | About portrait, visible and direct | smiling microphone studio portrait, 800x1000; preserve proportions |
| behind-work.webp | Built by Sam / Behind the Work contextual image | laptop and warm studio, 1440x810; dark edge blend via CSS, don't place text over face |
| studio-portrait.webp | optional small hero portrait crop or Studio-related contextual image | warm portrait 1440x810; no full hero takeover; use object-position right as needed |

Source choices from Sam's provided Library assets: Warm podcast smile in blue light.png, Developer Typing at a Walnut Desk.png, Refined short beard in a warm studio.png, Tangerine Obsidian Liquid Glass Emblem.png, four sam-sherif SVG variants. Only selected optimized WebP and safe local SVGs are in this repository. Keep raw originals in Library; do not upload personal references or EXIF. AI-styled portraits are editorial brand visuals; do not use them as identity verification or documentary proof of activity.

## Typography and brand tokens

Cairo local variable Arabic glyphs, retain Manrope Latin. Body 400, nav 600, subheads 700, large headings 800. Fatima Arabic may appear in occasional short editorial labels or a signature once an authorized Webfont exists. No replacement of body/navigation. Use #0B0A0C base, #FF924E action, #FFBD77 warm highlight, #C55320 gradient edge, readable warm-white copy. Preserve contrast and current UI sizes. Use vector mark in compact sizes. Test 16px/32px/48px/128px. Glass decoration must never compromise label contrast or make the page depend on a video.

## Member avatar direction

Original friendly 3D floating heads with a polished soft-satin/clay look, transparent background, consistent bounding box and lighting. A range of complexions, hair, bald style, hijab, glasses and facial features. Do not imitate proprietary Memoji designs or imply affiliation with Apple. No inference from name, ethnicity or email. Randomly assign from the active set on first completed profile creation within the same transaction. Store avatar ID, stable across devices, allow change from picker; fallback neutral silhouette on unavailable asset. Profile image upload is out of initial scope. Keep public alias separate from verified sign-in identity; don't expose email. Asset catalog static and versioned, each original avatar 256px WebP alpha, target <35KB, exactly one head per file. Profile at 48px, picker at 72px, detail at 120px. Preserve all referenced avatar IDs on future retirement.

## B01 verification

Compare old and new screenshots in E01 sizes. Header and favicon render crisp; no stretching. Hero orbit and overlay unchanged except optional small identity accent. Portraits contextual, alt text localized where meaningful; decorative glass mark alt empty; no face crop in About. Use responsive WebP dimensions and lazy loading below fold. No more than one prominent portrait per section. B01 is implementation work pending; these are prepared assets, not a live website change.

### Ready-to-use avatar assets

public/avatars/avatar-01.webp through avatar-12.webp are the initial generated original design set, sliced from one transparent reference sheet into individual 256x256 WebP images. public/avatars/catalog.json maps stable IDs, paths, bilingual labels and active flags. The images are editorial illustrations of fictional profiles, not real user identity photos. Keep the transparent padding. E13 implements assignment, picker, persistence, authorization and fallback. Avatar art can be refined later without changing IDs already assigned.

## 19 December local photo correction

The contextual About photo is studio-portrait.webp, the existing optimized match for about.png. Use it for the Sam detail, dialog and share image too. The first personal spotlight uses start-calm.webp, a hand-lowered, closed-mouth variation of the headphones photograph. The compact Ask Sam header uses podcast.webp. Keep the existing projects photo and orbit hero. These choices are under local review. No raw reference images belong in Git.
