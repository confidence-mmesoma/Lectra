import { z } from "zod";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { apiUser } from "@/lib/auth";
import { parse, bad } from "@/lib/http";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

const schema = z.object({ code: z.string().trim().min(4).max(10) });
export async function POST(req: Request) {
  const a = await apiUser(req, "STUDENT"); if (a.error) return a.error;
  const p = await parse(req, schema); if ("error" in p) return p.error;
  const bads = await db.auditLog.count({ where: { actorId: a.user.id, action: "JOIN_FAILED", createdAt: { gt: new Date(Date.now() - 60_000) } } });
  if (bads >= 8) return bad("Too many wrong codes. Wait a minute.", 429);
  const c = await db.course.findUnique({ where: { joinCode: p.data.code.toUpperCase() }, include: { lecturer: true } });
  if (!c) { await audit(a.user.id, "JOIN_FAILED", "Course"); return bad("No course matches that code"); }
  try { await db.enrolment.create({ data: { courseId: c.id, studentId: a.user.id } }); }
  catch (e) { if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return bad("You have already joined this course"); throw e; }
  await audit(a.user.id, "COURSE_JOINED", "Course", c.id);
  return NextResponse.json({ course: `${c.code} ${c.title}` });
}
