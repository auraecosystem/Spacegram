# Spacegram Web

Next.js App Router application. Requires Node.js 20.9 or later and PostgreSQL 14+.

## Local setup

    cd apps/web
    cp .env.example .env.local
    # Set DATABASE_URL and generate SESSION_SECRET (openssl rand -base64 48)
    psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/001_initial_schema.sql
    psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/002_channel_scoped_message_idempotency.sql
    psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/003_transactional_message_notifications.sql
    psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/004_conversations.sql
    npm install
    npm run dev

Open http://localhost:3000.

## Included

- Account registration and sign-in UI backed by the auth API.
- bcrypt password hashing and signed HttpOnly session cookies.
- Personal workspace and general channel created at registration.
- Workspace/channel navigation and server-backed channel creation.
- PostgreSQL-backed message reads and writes with client idempotency IDs.
- Server-side membership checks and parameterized SQL.
- Authenticated Server-Sent Events (SSE) for channel and private-conversation message delivery, fanned out through PostgreSQL `LISTEN/NOTIFY`.
- Direct conversations with deterministic pair keys and group conversations with participant membership.
- Responsive direct-message interface with workspace-scoped member search, direct/group creation, message history and SSE updates.
- Private-message persistence, per-conversation idempotency and server-side participant authorization.
- Same-origin mutation checks, baseline response security headers and request-security unit tests.

## API

- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/workspaces`
- `GET /api/members?q={name}` — authenticated member search restricted to active users who share a workspace with the requester.
- `GET/POST /api/channels`
- `GET/POST /api/channels/{channelId}/messages`
- `GET /api/channels/{channelId}/events` — authenticated channel SSE stream.
- `GET/POST /api/conversations` — list conversations or create a direct/group conversation. Supply `userIds` containing 1–49 other participant UUIDs; `name` is optional for groups.
- `GET/POST /api/conversations/{conversationId}/messages` — read or send private conversation messages.
- `GET /api/conversations/{conversationId}/events` — authenticated conversation SSE stream.

## Direct messaging documentation

See [`docs/DIRECT-MESSAGING.md`](../../docs/DIRECT-MESSAGING.md) for member discovery, conversation creation, message delivery, realtime reconnect behaviour and security boundaries.

## Commands

- `npm run dev` — local development.
- `npm run typecheck` — TypeScript validation.
- `npm run lint` — ESLint.
- `npm test` — request-security unit tests.
- `npm run build` — production build.

## Deployment notes

The SSE endpoint holds one connection from the dedicated `REALTIME_POOL_MAX` pool for each active subscriber; API queries use the separate `DB_POOL_MAX` pool. Size both against PostgreSQL's total connection limit and reserve capacity for migrations and operations. Deploy on a persistent Node.js runtime that supports long-lived HTTP responses; do not assume serverless platforms will preserve the stream. Configure reverse proxies to disable response buffering and set appropriate idle timeouts. PostgreSQL `LISTEN/NOTIFY` is a lightweight signal, not a durable event log; clients refresh message history after reconnecting.

## Remaining production work

Distributed rate limiting, email verification, password recovery, MFA, session revocation, presence, durable event replay, media, invites, moderation, comprehensive integration tests, monitoring and operational runbooks remain outstanding. The application is a development foundation, not a production security certification. Add edge rate limits and abuse protection before exposing authentication endpoints publicly.
