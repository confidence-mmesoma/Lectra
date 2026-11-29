import { z } from "zod";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { createSession, hashPassword, home } from "@/lib/auth";
import { parse, bad } from "@/lib/http";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

const schema = z.object({
  fullName: z.string().trim().min(3).max(100), email: z.string().trim().email().max(200).toLowerCase(),
  password: z.string().min(8, "Use at least 8 characters").max(100), role: z.enum(["STUDENT", "LECTURER"]),
  matricNumber: z.string().trim().max(40).optional(), department: z.string().trim().max(100).optional(), lecturerCode: z.string().optional(),
});
export async function POST(req: Request) {
  const origin = req.headers.get("origin"), host = req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return bad("Bad origin", 403);
  const p = await parse(req, schema); if ("error" in p) return p.error;
  const d = p.data;
  if (d.role === "STUDENT" && !d.matricNumber) return bad("Enter your matric number");
  const need = process.env.LECTURER_SIGNUP_CODE;
  if (d.role === "LECTURER" && need && d.lecturerCode !== need) return bad("That lecturer access code is not correct");
  try {
    const u = await db.user.create({ data: { fullName: d.fullName, email: d.email, role: d.role, passwordHash: await hashPassword(d.password), matricNumber: d.role === "STUDENT" ? d.matricNumber!.toUpperCase() : undefined, department: d.department || undefined } });
    await createSession(u.id);
    await audit(u.id, "REGISTERED", "User", u.id);
    return NextResponse.json({ redirect: home(u.role) });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return bad("That email or matric number is already registered");
    console.error(e); return bad("Could not create account", 500);
  }
}
