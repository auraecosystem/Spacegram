# Spacegram Roadmap

## Phase 0 — Product foundation
- [x] Establish product direction and core pillars.
- [x] Create responsive frontend shell.
- [x] Add local message composition and navigation interactions.
- [x] Document architecture and security principles.
- [ ] Confirm product requirements and visual system.
- [ ] Add automated lint, typecheck and component tests.

## Phase 1 — Identity and persistence
- [ ] Account registration, login and secure session lifecycle.
- [ ] Device/session management and account recovery.
- [ ] PostgreSQL schema and migrations.
- [ ] Server-side authorization policies.
- [ ] Profile settings and privacy controls.

## Phase 2 — Messaging
- [ ] Persisted direct and group conversations.
- [ ] WebSocket delivery, reconnect and deduplication.
- [ ] Message edits, deletion, reactions and threads.
- [ ] Read receipts, typing and presence.
- [ ] Attachments, upload scanning and media processing.

## Phase 3 — Communities
- [ ] Spaces, rooms and invitation flows.
- [ ] Role-based access control.
- [ ] Moderation queues, reporting and audit trail.
- [ ] Events, announcements and community discovery.

## Phase 4 — Social and federation
- [ ] Profiles, follows and public posts.
- [ ] Timeline ranking and user controls.
- [ ] ActivityPub compatibility assessment and implementation.
- [ ] Remote instance controls and abuse mitigation.

## Phase 5 — Advanced communication
- [ ] Voice and video using WebRTC.
- [ ] Screen sharing and live sessions.
- [ ] Bots, webhooks and scoped developer apps.
- [ ] Search and saved knowledge collections.
- [ ] Optional AI assistance through a policy-governed adapter.

## Release gates

A feature is not production-ready until it has:
- Unit and integration tests.
- Authorization and abuse-case tests.
- Observability and operational runbooks.
- Accessibility review.
- Privacy and retention review.
- Documented failure and recovery behavior.
