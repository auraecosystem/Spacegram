import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/session";
import { database } from "@/lib/db";
import { rejectCrossOriginMutation } from "@/lib/request-security";
import { errorResponse } from "@/lib/http";
export const runtime = "nodejs";
type Context={params:Promise<{channelId:string}>};
const schema=z.object({body:z.string().trim().min(1).max(10000),clientMessageId:z.string().uuid().optional()});
export async function GET(request:Request,context:Context) {
  const user=await currentUser();if(!user)return errorResponse("Authentication required.",401);
  const {channelId}=await context.params;const url=new URL(request.url);
  const limit=Math.min(Math.max(Number(url.searchParams.get("limit")??50)||50,1),100);
  const before=url.searchParams.get("before");
  try {
    const result=await database().query(
      "SELECT m.id,m.body,m.created_at,m.client_message_id,u.id AS author_id,u.display_name AS author_name FROM messages m JOIN users u ON u.id=m.author_id JOIN workspace_members wm ON wm.workspace_id=m.workspace_id AND wm.user_id=$2 WHERE m.channel_id=$1 AND ($3::timestamptz IS NULL OR m.created_at<$3) ORDER BY m.created_at DESC LIMIT $4",
      [channelId,user.id,before,limit]);
    return NextResponse.json({messages:result.rows.reverse()});
  } catch {return errorResponse("Unable to load messages.",500);}
}
export async function POST(request:Request,context:Context) {
  const originError = rejectCrossOriginMutation(request);
  if (originError) return originError;
  const user=await currentUser();if(!user)return errorResponse("Authentication required.",401);
  let input:z.infer<typeof schema>;
  try{const parsed=schema.safeParse(await request.json());if(!parsed.success)return errorResponse("Message must contain 1–10,000 characters.");input=parsed.data;}
  catch{return errorResponse("Invalid request body.");}
  const {channelId}=await context.params;
  try {
    const result=await database().query(
      "INSERT INTO messages (workspace_id,channel_id,author_id,body,client_message_id) SELECT c.workspace_id,c.id,$2,$3,$4 FROM channels c JOIN workspace_members wm ON wm.workspace_id=c.workspace_id AND wm.user_id=$2 WHERE c.id=$1 AND c.archived_at IS NULL ON CONFLICT (author_id,channel_id,client_message_id) DO UPDATE SET client_message_id=EXCLUDED.client_message_id RETURNING id,body,created_at,client_message_id",
      [channelId,user.id,input.body,input.clientMessageId??null]);
    if(!result.rowCount)return errorResponse("Channel not found or access denied.",404);
    const message=result.rows[0];
    // Notifications are best-effort: a broker hiccup must not turn a persisted
    // message into an apparent send failure for the author.
    try {
      await database().query("SELECT pg_notify($1,$2)", [
        "spacegram_messages",
        JSON.stringify({ channelId, messageId: message.id })
      ]);
    } catch { /* clients will receive the message on their next timeline refresh */ }
    return NextResponse.json({message:{...message,author_id:user.id,author_name:user.displayName}},{status:201});
  } catch {return errorResponse("Unable to send message.",500);}
}
