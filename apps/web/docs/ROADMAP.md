# Spacegram roadmap

## Foundation
- [x] Responsive web workspace and channel navigation.
- [x] Local prototype message composition and persistence.
- [x] Initial PostgreSQL schema and migrations.
- [x] Account registration, login, logout and signed HttpOnly sessions API.
- [x] Workspace and channel APIs with membership checks.
- [x] Persisted message API with client idempotency key.
- [x] Architecture, security and setup documentation.

## Production messaging
- [ ] Connect UI to authenticated APIs and remove demo-only identity.
- [ ] Email verification, password reset and session revocation.
- [ ] Rate limits, CSRF/origin checks, security headers and abuse protection.
- [ ] WebSocket gateway, delivery receipts, typing and presence.
- [ ] Message editing/deletion, reactions, threads and pagination cursors.
- [ ] Media uploads and private object storage.

## Communities and social
- [ ] Workspace invites, membership management and role administration.
- [ ] Moderation, reporting and audit trail.
- [ ] Profiles, follows, public posts and discovery.
- [ ] ActivityPub compatibility and federation.

## Advanced communication
- [ ] Voice/video and screen sharing with WebRTC.
- [ ] Bots, webhooks and scoped developer apps.
- [ ] Search, notifications and optional policy-governed LMLM assistance.

A feature is not production-ready until tests, authorization checks, abuse handling, accessibility, observability and recovery behavior are verified.
