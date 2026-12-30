# Spacegram Roadmap

## Phase 0 — Product foundation
- [x] Establish product direction and core pillars.
- [x] Create responsive frontend shell.
- [x] Add architecture and security documentation.
- [x] Add CI checks for typecheck, lint and production build.

## Phase 1 — Identity and persistence
- [x] Account registration and login.
- [x] Signed HttpOnly browser session cookies.
- [x] PostgreSQL schema and initial migrations.
- [x] Workspace membership checks for channel and message access.
- [ ] Email verification, account recovery and MFA.
- [ ] Session inventory and revocation.
- [ ] Profile settings and privacy controls.
- [ ] Distributed rate limiting and auth abuse protection.

## Phase 2 — Messaging
- [x] Persist channel messages in PostgreSQL.
- [x] Client message idempotency keys and duplicate suppression.
- [x] Authenticated channel event stream using SSE and PostgreSQL LISTEN/NOTIFY.
- [ ] Durable event log and replayable cursor-based reconnect.
- [ ] WebSocket gateway for typing, presence and bidirectional events.
- [x] Direct and group conversation schema and authenticated APIs.\n- [ ] Conversation inbox and chat UI.\n- [ ] Conversation participant management and invitations.
- [ ] Message edits, deletion, reactions and threads.
- [ ] Read receipts and typing indicators.
- [ ] Attachments, upload scanning and media processing.

## Phase 3 — Communities
- [ ] Spaces, rooms and invitation flows.
- [ ] Fine-grained role-based access control.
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
