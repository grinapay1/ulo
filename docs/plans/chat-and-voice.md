# Plan: Chat and group voice

Status: in progress (text chat + SSE + DMs/rooms shipped; voice not started)  
Last updated: 2026-12-17

This document captures the recommended approach for Ulo’s coming **Chat** room and later **group audio calls**, with cost as the main constraint. Self-hosting is optional, not required.

## Goals

- Staff text chat (channels and/or DMs) with durable history
- Group audio calls tied to those conversations
- Cost-effective for a staff-sized org (tens of people, intermittent calls)
- Fit the existing Next.js + Postgres/Prisma stack

## Decision summary

| Layer | Choice | Rationale |
| --- | --- | --- |
| Text messages | Own data in Postgres via Prisma | No chat SaaS fee; history, search, and permissions stay in Ulo |
| Chat realtime (v1) | Soft refresh / SSE first; sockets later if needed | Staff chat does not need a heavy realtime bill on day one |
| Group audio | Managed WebRTC (Cloudflare RealtimeKit or Daily) | Large free tiers; pay only for actual call minutes |
| Self-host LiveKit | Later, only if cost or compliance forces it | VPS + TURN + bandwidth + ops usually costs more at small scale |

**One-line plan:** Ulo owns people, permissions, and messages; a managed voice provider owns call media until usage justifies self-hosting.

## What we evaluated

### PartyKit / PartyServer

- Good for room-based WebSocket text fan-out (presence, typing, live updates).
- Hosted PartyKit platform shut down (October 2026). Successor is **PartyServer** on Cloudflare Workers + Durable Objects.
- Does **not** carry microphone audio by itself. Voice needs a WebRTC SFU (e.g. Cloudflare Realtime / PartyTracks).
- Fine as a text realtime option if we already use Cloudflare; not the foundation for voice.

### Self-hosted LiveKit

- Strong open-source SFU for group voice/video.
- Best when “run everything on our machines” is a hard rule, or when managed minutes become expensive.
- At Grina scale, a always-on media VPS plus ops is usually **more** expensive than free/managed tiers.

### Managed voice (preferred for launch)

Rough comparison for small-team usage (pricing changes; re-check vendor pages before commit):

| Provider | Free-ish start | Notes |
| --- | --- | --- |
| Cloudflare RealtimeKit | ~10k participant minutes / month | Strong per-minute value; audio-only cheaper than A/V |
| Daily | ~10k participant minutes / month | Simple DX; no monthly floor on usage pricing |
| LiveKit Cloud Build | ~5k participant minutes (hard cap) | OSS escape hatch; paid Ship starts ~$50/mo |

Staff-scale example: 8 people × 30 min × 15 calls ≈ **3,600** participant-minutes — often inside free allowances.

## Recommended architecture

```
┌─────────────────────┐     ┌──────────────────────┐
│  Ulo (Next.js)      │     │  Voice provider       │
│  Auth, roles, UI    │────▶│  Cloudflare or Daily  │
│  Prisma / Postgres  │     │  group audio rooms    │
│  messages, channels │     └──────────────────────┘
└─────────────────────┘
```

1. **Postgres** stores channels, DMs, messages, read state, and attachments.
2. **Ulo API** enforces session + permissions (same patterns as tasks/people).
3. **“Start call”** creates or joins a provider room; Ulo mints short-lived tokens for allowed staff only.
4. **Clients** use the provider SDK for mute, speakers, and leave; text stays in Ulo.

## Build order

1. **Text chat in Postgres** — channels and/or DMs, message list, compose, basic permissions  
2. **Wire Chat UI** into the existing coming-soon `/chat` route  
3. **Group audio** — “Start call” / “Join call” with Cloudflare RealtimeKit or Daily  
4. **Realtime polish** — typing, presence, push-style updates (PartyServer, LiveKit data, or own WebSocket)  
5. **Revisit self-host** — only if bills, data residency, or reliability demand LiveKit on our infra  

## Explicit non-goals (v1)

- Building our own WebRTC SFU
- Replacing Postgres history with in-memory room state
- Full Slack/Discord feature parity (threads, bots, federation)
- Recording, PSTN dial-in, or AI meeting notes (can be phase 2+)

## Open choices (decide at implementation)

- [x] Channels only vs channels + DMs in v1 → **channels + private rooms + DMs**
- [x] Chat realtime for v1 → **SSE** (`/api/chat/stream`) on a single Node process (no Redis yet)
- [ ] Cloudflare RealtimeKit vs Daily for voice  
- [ ] Attachment storage (local/object store)  
- [ ] Whether chat realtime shares the voice provider’s data channel or stays separate  

## Shipped so far

- Postgres `ChatChannel` / `ChatChannelMember` / `ChatMessage` models (`public` | `room` | `dm`)
- Seeded house channels + welcome message in `#general`
- Chat UI at `/chat` with Channels / Rooms / Direct messages
- Create room + add/remove members; open or reuse 1:1 DMs
- Membership checks on list, messages, send, and SSE
- Send via server action; live fan-out via in-process SSE hub

## Related product surface

Chat is a first-class nav item. Voice still follows the managed WebRTC path below.
