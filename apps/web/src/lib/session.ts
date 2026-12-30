import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { database } from "@/lib/db";

const cookieName = "spacegram_session";
const ttlSeconds = 60 * 60 * 24 * 7;

function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("SESSION_SECRET must contain at least 32 characters");
  return new TextEncoder().encode(value);
}

/** Fail before starting a database transaction if session configuration is invalid. */
export function assertSessionConfig() {
  secret();
}

export type SessionUser = { id: string; email: string; displayName: string };

export async function createSession(user: SessionUser) {
  const token = await new SignJWT({ email: user.email, displayName: user.displayName })
    .setProtectedHeader({ alg: "HS256" }).setSubject(user.id)
    .setIssuedAt().setExpirationTime(`${ttlSeconds}s`).sign(secret());
  const jar = await cookies();
  jar.set(cookieName, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/", maxAge: ttlSeconds
  });
}

export async function currentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (!token) return null;

  let subject: string;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (!payload.sub) return null;
    subject = payload.sub;
  } catch {
    return null;
  }

  // Recheck account status on each authenticated request so suspended/deleted
  // accounts cannot keep using a still-valid stateless token.
  const result = await database().query<{id:string;email:string;display_name:string}>(
    "SELECT id,email,display_name FROM users WHERE id=$1 AND status='active'",
    [subject]
  );
  const user = result.rows[0];
  return user ? { id:user.id, email:user.email, displayName:user.display_name } : null;
}

export async function destroySession() {
  const jar = await cookies();
  jar.set(cookieName, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
}
