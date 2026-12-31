import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { database } from "@/lib/db";
import { errorResponse } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return errorResponse("Authentication required.", 401);

  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2 || query.length > 60) {
    return NextResponse.json({ members: [] });
  }

  try {
    const result = await database().query(
      `SELECT DISTINCT u.id, u.display_name
       FROM users u
       JOIN workspace_members target
         ON target.user_id = u.id
       JOIN workspace_members mine
         ON mine.workspace_id = target.workspace_id
        AND mine.user_id = $1
       WHERE u.id <> $1
         AND u.status = 'active'
         AND u.display_name ILIKE $2
       ORDER BY u.display_name
       LIMIT 12`,
      [user.id, `%${query}%`]
    );
    return NextResponse.json({ members: result.rows });
  } catch {
    return errorResponse("Unable to search workspace members.", 500);
  }
}
