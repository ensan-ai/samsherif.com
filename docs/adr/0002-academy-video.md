# ADR 0002 — Academy video stays local until a paid provider is approved

Date: 2026-12-19
Status: accepted

## Context
V7 needs a real lesson player, captions and grant checks. Cloudflare Stream can issue signed playback, but activation and delivery can create charges.

Official note checked 2026-12-19: https://developers.cloudflare.com/stream/viewing-videos/securing-your-stream/

## Decision
Use a native HTML video player and a clearly marked local fixture. Keep Stream, checkout and public premium MP4s off. Playback tokens stay server-side and grant-checked.

## Consequences
Sam can review the learning flow locally. Real course videos wait for recorded lessons and a separate provider approval.
