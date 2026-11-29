import { z } from "zod";
import { NextResponse } from "next/server";
import { checkPassword, createSession, home } from "@/lib/auth";
import { parse, bad } from "@/lib/http";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

const schema = z.object({ email: z.string().trim().email().max(200), password: z.string().min(1).max(200), as: z.enum(["student", "lecturer"]).optional() });
export async function POST(req: Request) {
  const p = await parse(req, schema); if ("error" in p) return p.error;
  const u = await db.user.findUnique({ where: { email: p.data.email.toLowerCase() } });
  if (!u) return bad("Incorrect email or password", 401);
  if (u.lockedUntil && u.lockedUntil > new Date()) return bad("Too many attempts. Try again in 15 minutes.", 429);
  if (!(await checkPassword(u.passwordHash, p.data.password))) {
    const n = u.failedLoginCount + 1;
    await db.user.update({ where: { id: u.id }, data: { failedLoginCount: n >= 5 ? 0 : n, lockedUntil: n >= 5 ? new Date(Date.now() + 15 * 60_000) : null } });
    await audit(u.id, "LOGIN_FAILED", "User", u.id);
    return bad("Incorrect email or password", 401);
  }
  await db.user.update({ where: { id: u.id }, data: { failedLoginCount: 0, lockedUntil: null } });
  await createSession(u.id);
  await audit(u.id, "LOGIN", "User", u.id);
  return NextResponse.json({ redirect: home(u.role) });
}
