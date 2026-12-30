# Spacegram

**One universe. Every conversation.**

Spacegram is a web-native communication platform bringing together direct messaging, community spaces, public social conversations and extensible real-time tools.

It takes product inspiration from Telegram, Discord and Mastodon without treating any of them as a template to clone.

> **Current status:** UI foundation / interactive frontend prototype. The current implementation uses local client state and sample data. It is not yet a production messaging service.

## Product pillars

- **Messaging:** direct conversations, group chats, channels, threads, reactions and media.
- **Communities:** spaces, rooms, roles, permissions, moderation and events.
- **Open social:** profiles, public timelines, discovery, follows and federation.
- **Intelligence:** optional AI assistance, translation, summaries, bots and automation.
- **Interoperability:** documented APIs, webhooks, SDKs and open protocols.

## Current implementation

The initial web shell includes:
- Responsive dark interface and workspace navigation.
- Channel and direct-message navigation.
- Search filtering for visible rooms.
- Local message composer with Enter-to-send.
- Message reactions, reply drafting and save/link demo actions.
- Member sidebar and quick-tool entry points.
- Toast feedback for prototype-only features.

The sample messages, member list and workspace are illustrative. No account, server, database, encryption, or external integration is connected.

## Technology

- Next.js App Router
- React 19
- TypeScript
- CSS
- Lucide icons

## Run locally

Requires Node.js 20.9 or later.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project structure

```text
src/
└── app/
    ├── globals.css
    ├── layout.tsx
    └── page.tsx
docs/
├── ARCHITECTURE.md
├── ROADMAP.md
└── SECURITY.md
```

## Architecture direction

Start with a modular backend and extract services only when scale or operational isolation requires it.

```mermaid
flowchart TB
  WEB[Web / PWA Client] --> EDGE[API Gateway]
  EDGE --> ID[Identity and Sessions]
  EDGE --> MSG[Messaging Module]
  EDGE --> COM[Community Module]
  EDGE --> SOCIAL[Social and Federation Module]
  EDGE --> MEDIA[Media Module]
  MSG --> DB[(PostgreSQL)]
  COM --> DB
  SOCIAL --> DB
  MSG --> RT[Realtime Gateway]
  RT --> CACHE[(Redis Presence)]
  MSG --> BUS[Event Bus]
  BUS --> NOTIFY[Notifications]
  MEDIA --> OBJ[(Object Storage)]
  AI[Optional LMLM Adapter] --> EDGE
```

## Development principles

1. Privacy and security are product requirements, not add-ons.
2. Keep private, public and federated content boundaries explicit.
3. Do not claim end-to-end encryption until key management, device identity, protocol choices and recovery have been implemented and audited.
4. Use server-authoritative authorization for every protected resource.
5. Design for accessibility, localization and low-bandwidth clients.
6. Keep AI assistance opt-in and disclose when content is sent to an AI service.

## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/SECURITY.md](docs/SECURITY.md).

## License

No license has been selected yet. Do not assume the project is open-source licensed until a license file is added.
