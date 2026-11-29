import { apiUser } from "@/lib/auth";
import { bad, csvCell } from "@/lib/http";
import { db } from "@/lib/db";
import { courseRoster } from "@/lib/stats";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await apiUser(req, "LECTURER"); if (a.error) return a.error;
  const { id } = await params;
  const c = await db.course.findFirst({ where: { id, lecturerId: a.user.id } }); if (!c) return bad("Not found", 404);
  const { held, rows } = await courseRoster(id);
  const out = [["Matric number", "Name", "Lectures held", "Present", "Attendance %"].map(csvCell).join(",")];
  for (const r of rows) out.push([r.matric, r.name, held, r.present, r.pct ?? ""].map(csvCell).join(","));
  return new Response(out.join("\n"), { headers: { "Content-Type": "text/csv", "Content-Disposition": `attachment; filename="${c.code}-attendance.csv"` } });
}
