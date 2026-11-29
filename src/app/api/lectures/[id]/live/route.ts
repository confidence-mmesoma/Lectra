import { NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { bad } from "@/lib/http";
import { db } from "@/lib/db";
import { ownLecture } from "@/lib/lecture";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await apiUser(req, "LECTURER"); if (a.error) return a.error;
  const { id } = await params;
  const l = await ownLecture(id, a.user.id); if (!l) return bad("Not found", 404);
  const [enrolments, records, failed] = await Promise.all([
    db.enrolment.findMany({ where: { courseId: l.courseId }, include: { student: true } }),
    db.attendanceRecord.findMany({ where: { lectureSessionId: id }, include: { student: true }, orderBy: { verifiedAt: "desc" } }),
    db.verificationAttempt.groupBy({ by: ["result"], where: { lectureSessionId: id, result: { not: "ACCEPTED" } }, _count: true }),
  ]);
  const presentIds = new Set(records.map((r) => r.studentId));
  return NextResponse.json({
    status: l.status, enrolled: enrolments.length, present: records.length,
    recent: records.slice(0, 400).map((r) => ({ id: r.id, name: r.student.fullName, matric: r.student.matricNumber, at: r.verifiedAt, source: r.source })),
    absent: enrolments.filter((e) => !presentIds.has(e.studentId)).map((e) => ({ id: e.studentId, name: e.student.fullName, matric: e.student.matricNumber })),
    failed: failed.map((f) => ({ result: f.result, count: f._count })),
  });
}
