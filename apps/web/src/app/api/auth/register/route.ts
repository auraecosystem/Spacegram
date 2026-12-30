import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { z } from "zod";
import { database } from "@/lib/db";
import { assertSessionConfig, createSession } from "@/lib/session";
import { rejectCrossOriginMutation } from "@/lib/request-security";
import { errorResponse, isUniqueViolation } from "@/lib/http";

export const runtime = "nodejs";
const schema = z.object({
  email: z.string().trim().email().max(254).transform(value => value.toLowerCase()),
  password: z.string().min(12).max(128),
  displayName: z.string().trim().min(2).max(60)
});

export async function POST(request: Request) {
  const originError = rejectCrossOriginMutation(request);
  if (originError) return originError;

  let input: z.infer<typeof schema>;
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return errorResponse("Enter a valid email, display name and password (12–128 characters).");
    input = parsed.data;
  } catch { return errorResponse("Invalid request body."); }

  try {
    // Validate signing configuration before creating persistent account records.
    assertSessionConfig();
  } catch {
    return errorResponse("Authentication is not configured on this server.", 503);
  }

  const client = await database().connect();
  let transactionOpen = false;
  try {
    await client.query("BEGIN");
    transactionOpen = true;
    const passwordHash = await hash(input.password, 12);
    const result = await client.query<{id:string;email:string;display_name:string}>(
      "INSERT INTO users (email, password_hash, display_name) VALUES ($1,$2,$3) RETURNING id,email,display_name",
      [input.email,passwordHash,input.displayName]
    );
    const user = result.rows[0];
    const workspace = await client.query<{id:string}>(
      "INSERT INTO workspaces (name, slug, owner_id) VALUES ($1,$2,$3) RETURNING id",
      [`${input.displayName}'s space`,`space-${user.id}`,user.id]
    );
    await client.query("INSERT INTO workspace_members (workspace_id,user_id,role) VALUES ($1,$2,'owner')",[workspace.rows[0].id,user.id]);
    await client.query("INSERT INTO channels (workspace_id,name,slug,created_by) VALUES ($1,'general','general',$2)",[workspace.rows[0].id,user.id]);
    await client.query("COMMIT");
    transactionOpen = false;
    await createSession({id:user.id,email:user.email,displayName:user.display_name});
    return NextResponse.json({user:{id:user.id,email:user.email,displayName:user.display_name}}, {status:201});
  } catch (error) {
    if (transactionOpen) {
      try { await client.query("ROLLBACK"); } catch { /* preserve the original failure */ }
    }
    if (isUniqueViolation(error)) return errorResponse("An account with that email already exists.",409);
    return errorResponse("Account creation is temporarily unavailable.",500);
  } finally { client.release(); }
}
