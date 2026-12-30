import { NextResponse } from "next/server";
import { compare } from "bcryptjs";
import { z } from "zod";
import { database } from "@/lib/db";
import { createSession } from "@/lib/session";
import { rejectCrossOriginMutation } from "@/lib/request-security";
import { errorResponse } from "@/lib/http";

export const runtime = "nodejs";
const schema = z.object({email:z.string().trim().email().max(254).transform(value=>value.toLowerCase()),password:z.string().min(1).max(128)});
export async function POST(request:Request) {
  const originError = rejectCrossOriginMutation(request);
  if (originError) return originError;

  let input:z.infer<typeof schema>;
  try { const parsed=schema.safeParse(await request.json()); if(!parsed.success)return errorResponse("Invalid email or password."); input=parsed.data; }
  catch { return errorResponse("Invalid request body."); }
  try {
    const result=await database().query<{id:string;email:string;display_name:string;password_hash:string;status:string}>(
      "SELECT id,email,display_name,password_hash,status FROM users WHERE email=$1",[input.email]);
    const user=result.rows[0];
    if(!user || user.status!=="active" || !(await compare(input.password,user.password_hash))) return errorResponse("Invalid email or password.",401);
    await createSession({id:user.id,email:user.email,displayName:user.display_name});
    return NextResponse.json({user:{id:user.id,email:user.email,displayName:user.display_name}});
  } catch { return errorResponse("Sign in is temporarily unavailable.",500); }
}
