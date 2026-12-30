import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/session";
import { database } from "@/lib/db";
import { rejectCrossOriginMutation } from "@/lib/request-security";
import { errorResponse } from "@/lib/http";

export const runtime = "nodejs";
type Context = { params: Promise<{ conversationId: string }> };
const schema = z.object({
  body: z.string().trim().min(1).max(10000),
  clientMessageId: z.string().uuid().optional()
});

export async function GET(request: Request, context: Context) {
  const user = await currentUser();
  if (!user) return errorResponse("Authentication required.", 401);

  const { conversationId } = await context.params;
  const url = new URL(request.url);
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 50) || 50, 1), 100);
  const before = url.searchParams.get("before");

  try {
    const result = await database().query(
      \`SELECT m.id,m.body,m.created_at,m.client_message_id,
              u.id AS author_id,u.display_name AS author_name
       FROM direct_messages m
       JOIN users u ON u.id=m.author_id
       JOIN conversation_members cm
         ON cm.conversation_id=m.conversation_id AND cm.user_id=$2
       WHERE m.conversation_id=$1
         AND m.deleted_at IS NULL
         AND u.status='active'
         AND ($3::timestamptz IS NULL OR m.created_at<$3)
       ORDER BY m.created_at DESC,m.id DESC
       LIMIT $4\`,
      [conversationId, user.id, before, limit]
    );
    return NextResponse.json({ messages: result.rows.reverse() });
  } catch {
    return errorResponse("Unable to load conversation messages.", 500);
  }
}

export async function POST(request: Request, context: Context) {
  const originError = rejectCrossOriginMutation(request);
  if (originError) return originError;

  const user = await currentUser();
  if (!user) return errorResponse("Authentication required.", 401);

  let input: z.infer<typeof schema>;
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return errorResponse("Message must contain 1–10,000 characters.");
    input = parsed.data;
  } catch {
    return errorResponse("Invalid request body.");
  }

  const { conversationId } = await context.params;
  const client = await database().connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      \`INSERT INTO direct_messages (conversation_id,author_id,body,client_message_id)
       SELECT c.id,$2,$3,$4
       FROM conversations c
       JOIN conversation_members cm
         ON cm.conversation_id=c.id AND cm.user_id=$2
       WHERE c.id=$1
       ON CONFLICT (author_id,conversation_id,client_message_id)
       DO UPDATE SET client_message_id=EXCLUDED.client_message_id
       RETURNING id,conversation_id,body,created_at,client_message_id\`,
      [conversationId, user.id, input.body, input.clientMessageId ?? null]
    );
    if (!result.rowCount) {
      await client.query("ROLLBACK");
      return errorResponse("Conversation not found or access denied.", 404);
    }

    const message = result.rows[0];
    await client.query(
      "UPDATE conversations SET updated_at=GREATEST(updated_at,$2) WHERE id=$1",
      [conversationId, message.created_at]
    );
    await client.query("COMMIT");
    return NextResponse.json({
      message: { ...message, author_id: user.id, author_name: user.displayName }
    }, { status: 201 });
  } catch {
    await client.query("ROLLBACK").catch(() => undefined);
    return errorResponse("Unable to send conversation message.", 500);
  } finally {
    client.release();
  }
}
