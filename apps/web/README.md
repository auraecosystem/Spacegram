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

## Backend API

- `GET /api/health` — database readiness check.
- `POST /api/auth/register` — create an account, personal workspace and general channel.
- `POST /api/auth/login` — authenticate and issue an HttpOnly session cookie.
- `POST /api/auth/logout` — clear the session cookie.
- `GET /api/auth/me` — current session identity.
- `GET /api/workspaces` — workspaces belonging to the current user.
- `GET /api/channels?workspaceId={uuid}` — list channels for a workspace membership.
- `POST /api/channels` — create a channel (workspace owner/admin only).
- `GET /api/channels/{channelId}/messages` — read a channel timeline.
- `POST /api/channels/{channelId}/messages` — persist a message.

Registration requires an email, display name and password of 12–128 characters. Passwords are bcrypt-hashed. Sessions are signed JWTs in HttpOnly, SameSite=Lax cookies. Set HTTPS in production; the cookie is Secure automatically when NODE_ENV=production.

## Database migrations

The initial schema is in `db/migrations/001_initial_schema.sql`. Back up the database before applying migrations in a deployed environment. Migrations should be run once by an operator, not on application startup.

## Current limitations

The UI remains a local demo and is not yet wired to these authenticated APIs. Realtime delivery, presence, media, invitations, recovery flows, email verification, password reset, session revocation storage, rate limiting, moderation, E2EE and federation are not implemented. This backend is an initial development foundation, not a production security certification. Add rate limiting and abuse controls at the edge before exposing registration/login publicly.
