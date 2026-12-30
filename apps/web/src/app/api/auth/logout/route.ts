import { NextResponse } from "next/server";
import { destroySession } from "@/lib/session";
import { rejectCrossOriginMutation } from "@/lib/request-security";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const originError = rejectCrossOriginMutation(request);
  if (originError) return originError;
  await destroySession();
  return NextResponse.json({ok:true});
}
