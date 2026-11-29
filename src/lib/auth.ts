import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "crypto";
import { hash, verify } from "@node-rs/argon2";
import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { db } from "./db";

const COOKIE = "lectra_session";
const TTL_MS = 8 * 60 * 60 * 1000;
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");
export const hashPassword = (p: string) => hash(p); // Argon2id by default
export const checkPassword = (h: string, p: string) => verify(h, p).catch(() => false);

export async function createSession(userId: string) {
  const token = newToken();
  const h = await headers();
  await db.authSession.create({
    data: { tokenHash: sha256(token), userId, expiresAt: new Date(Date.now() + TTL_MS), ipAddress: h.get("x-forwarded-for"), userAgent: h.get("user-agent") },
  });
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: TTL_MS / 1000 });
}
export async function destroySession() {
  const c = await cookies();
  const t = c.get(COOKIE)?.value;
  if (t) await db.authSession.deleteMany({ where: { tokenHash: sha256(t) } });
  c.delete(COOKIE);
}
export async function getUser() {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const s = await db.authSession.findUnique({ where: { tokenHash: sha256(t) }, include: { user: true } });
  if (!s || s.expiresAt < new Date()) return null;
  return s.user;
}
export const home = (r: Role) => (r === "LECTURER" ? "/lecturer" : "/student");

// For pages/layouts: enforced on the server, never only in the UI.
export async function requireRole(role: Role) {
  const u = await getUser();
  if (!u) redirect(`/login?role=${role.toLowerCase()}`);
  if (u.role !== role) redirect(home(u.role));
  return u;
}

// For API routes: returns user or a Response to send back. Includes an Origin check (CSRF defence in depth).
export async function apiUser(req: Request, role: Role | Role[]) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  let sameOrigin = true;
  try { if (req.method !== "GET" && origin && host) sameOrigin = new URL(origin).host === host; } catch { sameOrigin = false; }
  if (!sameOrigin) return { error: NextResponse.json({ error: "Bad origin" }, { status: 403 }) };
  const u = await getUser();
  if (!u) return { error: NextResponse.json({ error: "Not signed in" }, { status: 401 }) };
  const roles = Array.isArray(role) ? role : [role];
  if (!roles.includes(u.role)) return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  return { user: u };
}
