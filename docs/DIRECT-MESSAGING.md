# Spacegram Direct Messaging

## Scope

The Direct Messages view uses Spacegram's existing PostgreSQL-backed conversation and message APIs. It supports one-to-one conversations and group conversations, while channel messaging remains a separate workspace surface.

## Member discovery

`GET /api/members?q=<name>`

- Requires an authenticated session.
- Requires a search term of 2–60 characters.
- Returns at most 12 active members whose workspace membership overlaps with the current user.
- Returns only `id` and `display_name`; email addresses and unrelated user records are not exposed.

## Conversation lifecycle

### List conversations

`GET /api/conversations`

Returns conversations the current user belongs to, including participants and latest-message metadata.

### Create a direct or group conversation

`POST /api/conversations`

```json
{
  "userIds": ["<participant-uuid>"],
  "name": "Optional group name"
}
```

The server adds the authenticated user, validates all participants, chooses direct or group conversation kind, and inserts membership records transactionally. A direct conversation is unique per participant pair.

### Read and send messages

- `GET /api/conversations/:conversationId/messages?limit=80`
- `POST /api/conversations/:conversationId/messages`

```json
{
  "body": "A message",
  "clientMessageId": "<optional-uuid>"
}
```

Message reads and writes are scoped to conversation membership. Client message IDs provide retry-safe idempotency.

## Realtime delivery

`GET /api/conversations/:conversationId/events` opens a Server-Sent Events stream.

- The route authenticates the user and verifies active conversation membership before opening the stream.
- The server emits a `ready` event and subsequent `message` events.
- The client refreshes persisted history after reconnect to recover messages that arrived during a disconnect.
- The browser closes the stream when the active conversation changes or the component unmounts.

## Security and privacy

- Member search is scoped to shared workspaces.
- Conversation and message routes enforce server-side membership checks.
- Mutations use the existing cross-origin request protection.
- The UI does not expose email addresses in the member search results.

## Current boundaries

Live presence, typing indicators, message edits/deletes, attachment uploads, read receipts and explicit group membership administration are not part of this implementation slice. Add each capability with an API contract, authorization checks, migration where needed, and automated tests.
