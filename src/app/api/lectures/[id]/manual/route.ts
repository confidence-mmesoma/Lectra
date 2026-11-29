import { z } from "zod";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { apiUser } from "@/lib/auth";
import { parse, bad } from "@/lib/http";
import { db } from "@/lib/db";
import { ownLecture } from "@/lib/lecture";

const schema = z.object({ studentId: z.string(), reason: z.string().min(5).max(300) });
// Documented alternative workflow (no compatible device / ambiguous GPS). Always audited with a mandatory reason.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await apiUser(req, "LECTURER"); if (a.error) return a.error;
  const p = await parse(req, schema); if ("error" in p) return p.error;
  const { id } = await params;
  const l = await ownLecture(id, a.user.id); if (!l) return bad("Not found", 404);
  if (l.status === "CANCELLED") return bad("Lecture has not run");
  const enrolled = await db.enrolment.findUnique({ where: { courseId_studentId: { courseId: l.courseId, studentId: p.data.studentId } } });
  if (!enrolled) return bad("Student is not enrolled");
  try {
    await db.$transaction([
      db.attendanceRecord.create({ data: { lectureSessionId: id, studentId: p.data.studentId, status: "PRESENT", source: "LECTURER_ALTERNATIVE" } }),
      db.auditLog.create({ data: { actorId: a.user.id, action: "MANUAL_ATTENDANCE", entityType: "LectureSession", entityId: id, metadata: { studentId: p.data.studentId, reason: p.data.reason } } }),
    ]);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return bad("Already marked present");
    throw e;
  }
  return NextResponse.json({ ok: true });
}
