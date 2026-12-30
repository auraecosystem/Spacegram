-- Spacegram direct and group conversations.
-- Apply after migrations 001, 002 and 003.
BEGIN;

CREATE TABLE conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('direct','group')),
  name text,
  direct_key text UNIQUE,
  created_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (kind = 'direct' AND name IS NULL AND direct_key IS NOT NULL) OR
    (kind = 'group' AND direct_key IS NULL)
  ),
  CHECK (name IS NULL OR char_length(name) BETWEEN 2 AND 80)
);

CREATE TABLE conversation_members (
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner','admin','member')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_read_at timestamptz,
  PRIMARY KEY (conversation_id,user_id)
);
CREATE INDEX conversation_members_user_idx
  ON conversation_members(user_id,conversation_id);

CREATE TABLE direct_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 10000),
  client_message_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  edited_at timestamptz,
  deleted_at timestamptz,
  CONSTRAINT direct_messages_idempotency_unique
    UNIQUE (author_id,conversation_id,client_message_id)
);
CREATE INDEX direct_messages_timeline_idx
  ON direct_messages(conversation_id,created_at DESC,id DESC)
  WHERE deleted_at IS NULL;
CREATE INDEX direct_messages_author_idx
  ON direct_messages(author_id,created_at DESC);

CREATE OR REPLACE FUNCTION spacegram_notify_direct_message_created()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM pg_notify(
    'spacegram_messages',
    json_build_object(
      'conversationId', NEW.conversation_id,
      'messageId', NEW.id
    )::text
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER direct_messages_notify_created
AFTER INSERT ON direct_messages
FOR EACH ROW
EXECUTE FUNCTION spacegram_notify_direct_message_created();

COMMIT;
