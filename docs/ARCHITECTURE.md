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

### Current implementation

Channel and private-conversation messages are persisted in PostgreSQL. Database triggers publish lightweight PostgreSQL `NOTIFY` signals in the same transaction as inserts; PostgreSQL delivers them after commit. Authenticated subscribers hold a `LISTEN` connection and receive authorized message payloads over Server-Sent Events (SSE).

```mermaid
sequenceDiagram
  participant Sender as Sender Client
  participant API as Next.js API
  participant DB as PostgreSQL
  participant Stream as SSE Subscriber
  participant Peer as Recipient Client

  Sender->>API: POST message + idempotency key
  API->>DB: Check membership and persist
  DB-->>API: Message row
  DB->>DB: AFTER INSERT trigger calls pg_notify
  DB-->>Stream: LISTEN notification
  Stream->>DB: Read authorized channel message
  DB-->>Stream: Message payload
  Stream-->>Peer: SSE message event
  API-->>Sender: Persisted message acknowledgement
```

The current event signal is best-effort and not a durable queue. On reconnect, clients must refresh message history. The SSE endpoints hold one PostgreSQL connection per subscriber and therefore require a persistent Node.js runtime and connection-capacity planning. Channel and private conversations use separate message tables and membership relations, preventing workspace-channel authorization from being reused as private-chat authorization.

### Target architecture

A future realtime gateway may use WebSockets for bidirectional events such as typing, presence, read receipts and live collaboration. A durable event log or broker should support replay, consumer recovery and fan-out at larger scale.

Persist before acknowledging success. Use idempotency keys to prevent duplicate sends during retries. Clients deduplicate by message ID.

### Private conversation lifecycle\n\nDirect conversations are keyed by the sorted pair of participant UUIDs, so concurrent attempts to open the same one resolve to a single row. Group conversations have an explicit name and participant set. Every private-message read, write and event delivery checks membership server-side. Private messages have conversation-scoped idempotency keys and are notified through the same PostgreSQL event channel as workspace messages. The current API supports conversation creation/listing and message history/send; the frontend inbox, membership management, read receipts and durable replay remain future work.\n\n## 5. Data model outline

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
