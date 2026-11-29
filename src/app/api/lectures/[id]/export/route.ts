import { apiUser } from "@/lib/auth";
import { bad, csvCell } from "@/lib/http";
import { db } from "@/lib/db";
import { ownLecture } from "@/lib/lecture";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await apiUser(req, "LECTURER"); if (a.error) return a.error;
  const { id } = await params;
  const l = await ownLecture(id, a.user.id); if (!l) return bad("Not found", 404);
  const [en, rec] = await Promise.all([
    db.enrolment.findMany({ where: { courseId: l.courseId }, include: { student: true }, orderBy: { student: { fullName: "asc" } } }),
    db.attendanceRecord.findMany({ where: { lectureSessionId: id } }),
  ]);
  const m = new Map(rec.map((r) => [r.studentId, r]));
  const rows = [["Matric number", "Name", "Status", "Method", "Verified at"].map(csvCell).join(",")];
  for (const e of en) {
    const r = m.get(e.studentId);
    rows.push([e.student.matricNumber, e.student.fullName, r ? "PRESENT" : "ABSENT", r?.source ?? "", r?.verifiedAt.toISOString() ?? ""].map(csvCell).join(","));
  }
  return new Response(rows.join("\n"), { headers: { "Content-Type": "text/csv", "Content-Disposition": `attachment; filename="attendance-${id}.csv"` } });
}
