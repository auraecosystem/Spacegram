-- Scope client message idempotency keys to a channel.
-- This prevents a reused key in another channel from returning a message
-- belonging to a different conversation.
BEGIN;

ALTER TABLE messages
  DROP CONSTRAINT IF EXISTS messages_idempotency_unique;

ALTER TABLE messages
  ADD CONSTRAINT messages_idempotency_unique
  UNIQUE (author_id, channel_id, client_message_id);

COMMIT;
