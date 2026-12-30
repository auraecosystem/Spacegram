import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { database } from "@/lib/db";
import { errorResponse } from "@/lib/http";
export const runtime="nodejs";
export async function GET(){
 const user=await currentUser();if(!user)return errorResponse("Authentication required.",401);
 try{
  const result=await database().query(
   "SELECT w.id,w.name,w.slug,wm.role FROM workspaces w JOIN workspace_members wm ON wm.workspace_id=w.id WHERE wm.user_id=$1 ORDER BY w.created_at",
   [user.id]);
  return NextResponse.json({workspaces:result.rows});
 }catch{return errorResponse("Unable to load workspaces.",500);}
}
