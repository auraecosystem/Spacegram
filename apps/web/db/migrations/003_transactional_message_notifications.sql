-- Publish message-created events transactionally.
-- PostgreSQL delivers NOTIFY only after the transaction commits.
BEGIN;

CREATE OR REPLACE FUNCTION spacegram_notify_message_created()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM pg_notify(
    'spacegram_messages',
    json_build_object(
      'channelId', NEW.channel_id,
      'messageId', NEW.id
    )::text
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS messages_notify_created ON messages;

CREATE TRIGGER messages_notify_created
AFTER INSERT ON messages
FOR EACH ROW
EXECUTE FUNCTION spacegram_notify_message_created();

COMMIT;
