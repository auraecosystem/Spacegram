import { NextResponse } from "next/server";
import { database } from "@/lib/db";

export const runtime = "nodejs";
export async function GET() {
  try {
    await database().query("SELECT 1");
    return NextResponse.json({ status: "ok", database: "connected" });
  } catch {
    return NextResponse.json({ status: "degraded", database: "unavailable" }, { status: 503 });
  }
}
