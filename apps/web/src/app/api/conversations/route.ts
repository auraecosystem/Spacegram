import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/session";
import { database } from "@/lib/db";
import { rejectCrossOriginMutation } from "@/lib/request-security";
import { errorResponse } from "@/lib/http";

export const runtime = "nodejs";

const createSchema = z.object({
  userIds: z.array(z.string().uuid()).min(1).max(49),
  name: z.string().trim().min(2).max(80).optional()
}).refine(value => new Set(value.userIds).size === value.userIds.length, {
  message: "Participant IDs must be unique."
});

export async function GET() {
  const user = await currentUser();
  if (!user) return errorResponse("Authentication required.", 401);

  try {
    const result = await database().query(
      \`SELECT c.id,c.kind,c.name,c.created_at,c.updated_at,
              (SELECT json_agg(json_build_object(
                'id',u.id,'display_name',u.display_name,'role',cm.role
              ) ORDER BY u.display_name)
               FROM conversation_members cm
               JOIN users u ON u.id=cm.user_id
               WHERE cm.conversation_id=c.id AND u.status='active') AS participants,
              latest.id AS latest_message_id,
              latest.body AS latest_message_body,
              latest.created_at AS latest_message_at,
              latest.author_id AS latest_message_author_id
       FROM conversations c
       JOIN conversation_members mine
         ON mine.conversation_id=c.id AND mine.user_id=$1
       LEFT JOIN LATERAL (
         SELECT id,body,created_at,author_id
         FROM direct_messages
         WHERE conversation_id=c.id AND deleted_at IS NULL
         ORDER BY created_at DESC,id DESC LIMIT 1
       ) latest ON true
       ORDER BY COALESCE(latest.created_at,c.updated_at) DESC,c.id DESC\`,
      [user.id]
    );
    return NextResponse.json({ conversations: result.rows });
  } catch {
    return errorResponse("Unable to load conversations.", 500);
  }
}

export async function POST(request: Request) {
  const originError = rejectCrossOriginMutation(request);
  if (originError) return originError;

  const user = await currentUser();
  if (!user) return errorResponse("Authentication required.", 401);

  let input: z.infer<typeof createSchema>;
  try {
    const parsed = createSchema.safeParse(await request.json());
    if (!parsed.success) return errorResponse("Provide 1–49 unique participant IDs and an optional group name.");
    input = parsed.data;
  } catch {
    return errorResponse("Invalid request body.");
  }

  const participantIds = [...new Set([user.id, ...input.userIds])];
  if (participantIds.length < 2) {
    return errorResponse("A conversation requires at least one other participant.");
  }

  const kind = participantIds.length === 2 ? "direct" : "group";
  const directKey = kind === "direct" ? [...participantIds].sort().join(":") : null;
  const pool = database();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const active = await client.query(
      "SELECT id FROM users WHERE id=ANY($1::uuid[]) AND status='active'",
      [participantIds]
    );
    if (active.rowCount !== participantIds.length) {
      await client.query("ROLLBACK");
      return errorResponse("One or more participants do not exist or are unavailable.", 404);
    }

    let conversationId: string;
    if (kind === "direct") {
      const inserted = await client.query(
        "INSERT INTO conversations (kind,direct_key,created_by) VALUES ('direct',$1,$2) ON CONFLICT (direct_key) DO NOTHING RETURNING id",
        [directKey, user.id]
      );
      if (inserted.rows[0]) {
        conversationId = inserted.rows[0].id;
      } else {
        const existing = await client.query(
          "SELECT id FROM conversations WHERE direct_key=$1",
          [directKey]
        );
        if (!existing.rows[0]) throw new Error("Direct conversation conflict could not be resolved.");
        conversationId = existing.rows[0].id;
      }
    } else {
      const inserted = await client.query(
        "INSERT INTO conversations (kind,name,created_by) VALUES ('group',$1,$2) RETURNING id",
        [input.name ?? "New group", user.id]
      );
      conversationId = inserted.rows[0].id;
    }

    for (const participantId of participantIds) {
      await client.query(
        "INSERT INTO conversation_members (conversation_id,user_id,role) VALUES ($1,$2,$3) ON CONFLICT (conversation_id,user_id) DO NOTHING",
        [conversationId, participantId, participantId === user.id ? "owner" : "member"]
      );
    }

    await client.query("UPDATE conversations SET updated_at=now() WHERE id=$1", [conversationId]);
    const result = await client.query(
      \`SELECT c.id,c.kind,c.name,c.created_at,c.updated_at,
              (SELECT json_agg(json_build_object(
                'id',u.id,'display_name',u.display_name,'role',cm.role
              ) ORDER BY u.display_name)
               FROM conversation_members cm
               JOIN users u ON u.id=cm.user_id
               WHERE cm.conversation_id=c.id AND u.status='active') AS participants
       FROM conversations c WHERE c.id=$1\`,
      [conversationId]
    );
    await client.query("COMMIT");
    return NextResponse.json({ conversation: result.rows[0] }, { status: 201 });
  } catch {
    await client.query("ROLLBACK").catch(() => undefined);
    return errorResponse("Unable to create conversation.", 500);
  } finally {
    client.release();
  }
}
