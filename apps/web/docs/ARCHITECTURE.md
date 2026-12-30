# Spacegram architecture

## Current implementation

The Next.js app is isolated under `apps/web`. It includes authenticated route handlers, PostgreSQL access, a first relational migration, workspace/channel membership checks and persisted message endpoints. The existing root TDLib/C++ and browser worker sources remain intact and are not yet wired into the Next.js app. The current UI still uses local demo state; API integration is the next required step.

## Target modular architecture

    Web/PWA -> API Gateway -> Identity, Messaging, Community, Social/Federation, Media
    Messaging -> PostgreSQL and Realtime Gateway -> Redis presence
    Messaging -> Event Bus -> Notifications
    Media -> Object Storage
    Optional LMLM adapter -> API Gateway

Start with a modular monolith. Extract services only when measured scale or operational isolation justifies it.

## Implemented API flow

    Browser -> Auth API -> bcrypt password verification -> signed HttpOnly session
    Browser -> Channel API -> session validation -> workspace membership check
    Browser -> Message API -> membership check -> PostgreSQL insert

Message writes accept a client-generated idempotency UUID. Persist before returning success. The current API is REST-only; there is no realtime event fan-out yet.

## TDLib integration

Before connecting the existing TDLib code, produce a pinned reproducible WebAssembly artifact, define a typed adapter for authorization state and updates, isolate per-account storage, and test worker lifecycle, fatal errors, logout and offline recovery. Existing TDLib sources alone do not establish a working network connection.

## Deployment

Use a private PostgreSQL instance, TLS, a strong random SESSION_SECRET, managed secret storage, database backups and a Node.js-compatible Next.js host. Run SQL migrations as a controlled deployment step. Do not expose the app publicly until rate limiting, CSRF/origin controls, security headers and operational monitoring are in place.
