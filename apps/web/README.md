# Spacegram Web

Next.js App Router application. Requires Node.js 20.9 or later and PostgreSQL 14+.

## Local setup

    cp .env.example .env.local
    # Set DATABASE_URL and generate SESSION_SECRET (openssl rand -base64 48)
    createdb spacegram
    psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/001_initial_schema.sql
    npm install
    npm run dev

Open http://localhost:3000.

## Included

- Account registration and sign-in UI backed by the auth API.
- HttpOnly signed session cookie; bcrypt password hashing.
- Personal workspace and general channel created at registration.
- Workspace/channel navigation and server-backed channel creation.
- PostgreSQL-backed message reads and writes with client idempotency IDs.
- Server-side membership checks and parameterized SQL.

## API

- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/workspaces`
- `GET/POST /api/channels`
- `GET/POST /api/channels/{channelId}/messages`

## Remaining production work

Realtime delivery/presence, media, invites, email verification, password recovery, session revocation, rate limiting, CSRF/origin protection, security headers, moderation, tests and operational monitoring are not yet implemented. The app is a development foundation, not a production security certification. Add edge rate limits and abuse protection before exposing auth endpoints publicly.
