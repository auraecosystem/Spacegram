# Spacegram Architecture

## 1. Goals

Spacegram unifies real-time messaging, community collaboration and open social networking. The architecture must support low-latency interaction while preserving clear trust and visibility boundaries.

## 2. Logical modules

| Module | Responsibility |
|---|---|
| Identity | Accounts, sessions, devices, OAuth and recovery |
| Messaging | Conversations, messages, reactions, threads and receipts |
| Community | Spaces, rooms, membership, roles and moderation |
| Social | Profiles, follows, public posts, timelines and discovery |
| Federation | ActivityPub-compatible remote actor and activity exchange |
| Realtime | WebSocket connections, presence and event delivery |
| Media | Upload authorization, processing, storage and delivery |
| Search | Permission-aware search over content the requester can access |
| Notifications | In-app, push and email notification orchestration |
| Automation | Bots, webhooks, scheduled jobs and scoped app permissions |
| AI adapter | Optional LMLM or other model integration behind policy controls |

## 3. Initial deployment shape

Use a modular monolith for the first production backend:
- One API deployment with strict module boundaries.
- PostgreSQL as the system of record.
- Redis for ephemeral presence, rate-limit counters and short-lived coordination.
- Object storage for media.
- A durable event bus when asynchronous workload justifies it.
- A separate realtime gateway if connection volume or deployment needs require it.

Do not introduce distributed services before there is a measured operational need.

## 4. Message lifecycle

```mermaid
sequenceDiagram
  participant C as Client
  participant API as API
  participant Auth as Authorization
  participant DB as PostgreSQL
  participant RT as Realtime Gateway
  participant Peer as Recipient

  C->>API: Send message + idempotency key
  API->>Auth: Check membership and send permission
  Auth-->>API: Authorized
  API->>DB: Persist message
  DB-->>API: Message ID and sequence
  API->>RT: Publish message-created event
  RT-->>Peer: Deliver event
  API-->>C: Acknowledge persisted message
```

Persist before acknowledging success. Use idempotency keys to prevent duplicate sends during retries. Realtime delivery is at-least-once; clients must deduplicate by message ID.

## 5. Data model outline

- `users`: stable account identity and profile metadata.
- `devices`: user-owned device registrations and revocation state.
- `sessions`: authenticated session lifecycle.
- `spaces`: community/workspace metadata.
- `memberships`: user-to-space relationship and status.
- `roles`, `permissions`, `role_assignments`: authorization model.
- `rooms`: text, announcement, voice or event rooms.
- `conversations`, `conversation_members`: private and group conversations.
- `messages`: canonical message records with visibility and edit metadata.
- `message_reactions`, `message_attachments`, `message_receipts`.
- `follows`, `posts`, `activities`: public social graph and timeline.
- `reports`, `moderation_actions`, `audit_events`: safety and accountability.

Use opaque IDs, timestamps, indexes for common access patterns, and explicit retention policies.

## 6. API conventions

- Version public APIs under `/api/v1`.
- Use cursor pagination for timelines and message history.
- Validate all inputs at the API boundary.
- Use stable error codes and correlation IDs.
- Enforce authorization in the server, not only in UI visibility.
- Apply rate limits per account, device, IP and action class.
- Publish OpenAPI specifications before promising a stable external SDK.

## 7. Federation

Treat federation as a separate trust boundary. Validate signatures, actor ownership, object provenance, replay windows and remote instance policy. Remote content is untrusted input. Federation should be introduced after local identity, moderation and content visibility rules are stable.
