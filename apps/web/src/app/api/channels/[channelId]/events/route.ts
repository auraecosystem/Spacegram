import type { PoolClient, Notification } from "pg";
import { currentUser } from "@/lib/session";
import { database, realtimeDatabase } from "@/lib/db";
import { errorResponse } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ channelId: string }> };
type NotificationPayload = { channelId?: string; messageId?: string };

export async function GET(request: Request, context: Context) {
  const user = await currentUser();
  if (!user) return errorResponse("Authentication required.", 401);

  const { channelId } = await context.params;
  const pool = database();
  const realtimePool = realtimeDatabase();
  try {
    const access = await pool.query(
      "SELECT 1 FROM channels c JOIN workspace_members wm ON wm.workspace_id=c.workspace_id WHERE c.id=$1 AND wm.user_id=$2 AND c.archived_at IS NULL",
      [channelId, user.id]
    );
    if (!access.rowCount) return errorResponse("Channel not found or access denied.", 404);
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
      if (payload.channelId !== channelId || !payload.messageId) return;
      const result = await pool.query(
        "SELECT m.id,m.body,m.created_at,m.author_id,m.client_message_id,u.display_name AS author_name FROM messages m JOIN users u ON u.id=m.author_id JOIN workspace_members wm ON wm.workspace_id=m.workspace_id AND wm.user_id=$3 WHERE m.id=$1 AND m.channel_id=$2 AND u.status='active'",
        [payload.messageId, channelId, user.id]
      );
      if (!result.rowCount || closed) return;
      controller?.enqueue(encoder.encode(`event: message\ndata: ${JSON.stringify(result.rows[0])}\n\n`));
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
      .finally(() => listener.release());
  };

  const stream = new ReadableStream<Uint8Array>({
    start(streamController) {
      controller = streamController;
      listener.on("notification", onNotification);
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
