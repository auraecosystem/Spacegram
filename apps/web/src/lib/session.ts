import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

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
  try {
    const { payload } = await jwtVerify(token, secret());
    if (!payload.sub || typeof payload.email !== "string" || typeof payload.displayName !== "string") return null;
    return { id: payload.sub, email: payload.email, displayName: payload.displayName };
  } catch { return null; }
}

export async function destroySession() {
  const jar = await cookies();
  jar.set(cookieName, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
}
