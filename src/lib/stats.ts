import { db } from "./db";
export const AT_RISK = 75; // % below which a student is flagged
// A lecture counts as "held" when it is closed, or its attendance window has ended. Cancelled lectures never count.
export const heldWhere = () => ({
  OR: [{ status: "CLOSED" as const }, { status: { in: ["ACTIVE", "PAUSED"] as ("ACTIVE" | "PAUSED")[] }, attendanceClosesAt: { lt: new Date() } }],
});
export async function courseRoster(courseId: string) {
  const [held, students, counts] = await Promise.all([
    db.lectureSession.count({ where: { courseId, ...heldWhere() } }),
    db.enrolment.findMany({ where: { courseId }, include: { student: true }, orderBy: { student: { fullName: "asc" } } }),
    db.attendanceRecord.groupBy({ by: ["studentId"], where: { status: "PRESENT", lectureSession: { courseId, ...heldWhere() } }, _count: true }),
  ]);
  const m = new Map(counts.map((c) => [c.studentId, c._count]));
  return { held, rows: students.map((e) => { const present = m.get(e.studentId) ?? 0; return { id: e.studentId, name: e.student.fullName, matric: e.student.matricNumber, present, pct: held ? Math.round((present / held) * 100) : null }; }) };
}
