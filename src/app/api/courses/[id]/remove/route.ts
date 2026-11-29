import { z } from "zod";
import { NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { parse, bad } from "@/lib/http";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await apiUser(req, "LECTURER"); if (a.error) return a.error;
  const p = await parse(req, z.object({ studentId: z.string() })); if ("error" in p) return p.error;
  const { id } = await params;
  const c = await db.course.findFirst({ where: { id, lecturerId: a.user.id } }); if (!c) return bad("Not found", 404);
  await db.enrolment.deleteMany({ where: { courseId: id, studentId: p.data.studentId } });
  await audit(a.user.id, "STUDENT_REMOVED", "Course", id, { studentId: p.data.studentId });
  return NextResponse.json({ ok: true });
}
