import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/session";
import { database } from "@/lib/db";
import { rejectCrossOriginMutation } from "@/lib/request-security";
import { errorResponse } from "@/lib/http";
export const runtime = "nodejs";
const schema=z.object({workspaceId:z.string().uuid(),name:z.string().trim().min(2).max(60).regex(/^[\\p{L}\\p{N} _-]+$/u)});
export async function GET(request:Request) {
  const user=await currentUser(); if(!user)return errorResponse("Authentication required.",401);
  const workspaceId=new URL(request.url).searchParams.get("workspaceId");
  if(!workspaceId)return errorResponse("workspaceId is required.");
  try {
    const result=await database().query(
      "SELECT c.id,c.name,c.slug,c.created_at FROM channels c JOIN workspace_members wm ON wm.workspace_id=c.workspace_id WHERE wm.user_id=$1 AND c.workspace_id=$2 AND c.archived_at IS NULL ORDER BY c.created_at",
      [user.id,workspaceId]);
    return NextResponse.json({channels:result.rows});
  } catch { return errorResponse("Unable to load channels.",500); }
}
export async function POST(request:Request) {
  const originError = rejectCrossOriginMutation(request);
  if (originError) return originError;
  const user=await currentUser(); if(!user)return errorResponse("Authentication required.",401);
  let input:z.infer<typeof schema>;
  try {const parsed=schema.safeParse(await request.json());if(!parsed.success)return errorResponse("Invalid channel details.");input=parsed.data;}
  catch{return errorResponse("Invalid request body.");}
  const slug=input.name.toLowerCase().trim().replace(/\\s+/g,"-");
  try {
    const result=await database().query(
      "INSERT INTO channels (workspace_id,name,slug,created_by) SELECT $1,$2,$3,$4 WHERE EXISTS (SELECT 1 FROM workspace_members WHERE workspace_id=$1 AND user_id=$4 AND role IN ('owner','admin')) RETURNING id,name,slug,created_at",
      [input.workspaceId,input.name,slug,user.id]);
    if(!result.rowCount)return errorResponse("Workspace not found or permission denied.",403);
    return NextResponse.json({channel:result.rows[0]},{status:201});
  } catch(error) {
    if(typeof error==="object"&&error!==null&&"code" in error&&(error as {code?:string}).code==="23505")return errorResponse("That channel already exists.",409);
    return errorResponse("Unable to create channel.",500);
  }
}
