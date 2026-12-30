import type { PoolClient, Notification } from "pg";
import { currentUser } from "@/lib/session";
import { database, realtimeDatabase } from "@/lib/db";
import { errorResponse } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ conversationId: string }> };
type NotificationPayload = { conversationId?: string; messageId?: string };

export async function GET(request: Request, context: Context) {
  const user = await currentUser();
  if (!user) return errorResponse("Authentication required.", 401);

  const { conversationId } = await context.params;
  const pool = database();
  const realtimePool = realtimeDatabase();

  try {
    const access = await pool.query(
      "SELECT 1 FROM conversation_members cm JOIN users u ON u.id=cm.user_id WHERE cm.conversation_id=$1 AND cm.user_id=$2 AND u.status='active'",
      [conversationId, user.id]
    );
    if (!access.rowCount) return errorResponse("Conversation not found or access denied.", 404);
  } catch {
    return errorResponse("Unable to authorize realtime connection.", 503);
  }

  let listener: PoolClient | undefined;
  try {
    listener = await realtimePool.connect();
    await listener.query("LISTEN spacegram_messages");
  } catch {
    listener?.release();
    return errorResponse("Realtime service is unavailable.", 503);
  }
  if (!listener) return errorResponse("Realtime service is unavailable.", 503);

  const encoder = new TextEncoder();
  let controller: ReadableStreamDefaultController<Uint8Array> | undefined;
  let keepAlive: ReturnType<typeof setInterval> | undefined;
  let closed = false;

  const onNotification = async (notification: Notification) => {
    if (!notification.payload || closed) return;
    try {
      const payload = JSON.parse(notification.payload) as NotificationPayload;
      if (payload.conversationId !== conversationId || !payload.messageId) return;
      const result = await pool.query(
        \`SELECT m.id,m.conversation_id,m.body,m.created_at,m.client_message_id,
                m.author_id,u.display_name AS author_name
         FROM direct_messages m
         JOIN users u ON u.id=m.author_id
         JOIN conversation_members cm
           ON cm.conversation_id=m.conversation_id AND cm.user_id=$3
         WHERE m.id=$1 AND m.conversation_id=$2 AND u.status='active'\`,
        [payload.messageId, conversationId, user.id]
      );
      if (!result.rowCount || closed) return;
      controller?.enqueue(encoder.encode(\`event: message\ndata: \${JSON.stringify(result.rows[0])}\n\n\`));
    } catch {
      // Ignore malformed notifications and transient read failures.
    }
  };

  const cleanup = () => {
    if (closed) return;
    closed = true;
    if (keepAlive) clearInterval(keepAlive);
    listener.removeListener("notification", onNotification);
    request.signal.removeEventListener("abort", cleanup);
    void listener.query("UNLISTEN spacegram_messages")
      .catch(() => undefined)
      .finally(() => listener?.release());
  };

  const stream = new ReadableStream<Uint8Array>({
    start(streamController) {
      controller = streamController;
      listener?.on("notification", onNotification);
      keepAlive = setInterval(() => {
        if (!closed) {
          try { controller?.enqueue(encoder.encode(": keepalive\n\n")); }
          catch { cleanup(); }
        }
      }, 25000);
      request.signal.addEventListener("abort", cleanup);
      controller.enqueue(encoder.encode("retry: 3000\nevent: ready\ndata: {}\n\n"));
    },
    cancel() { cleanup(); }
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no"
    }
  });
}
