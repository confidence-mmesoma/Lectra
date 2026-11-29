import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { heldWhere } from "@/lib/stats";
import Badge from "@/components/Badge";
export const dynamic = "force-dynamic";
export default async function History() {
  const u = await requireRole("STUDENT");
  const ls = await db.lectureSession.findMany({ where: { ...heldWhere(), course: { enrolments: { some: { studentId: u.id } } } }, include: { course: true, attendance: { where: { studentId: u.id } } }, orderBy: { createdAt: "desc" }, take: 300 });
  return (<div><h1 className="display mb-1 text-2xl">My records</h1><p className="mb-4 text-sm text-slate-600">Every completed lecture in your courses.</p>
    <div className="card overflow-x-auto p-0"><table className="w-full"><thead className="border-b"><tr><th className="th">Date</th><th className="th">Course</th><th className="th">Lecture</th><th className="th">Status</th><th className="th">Time</th></tr></thead><tbody>
      {ls.map((l) => { const r = l.attendance[0]; return (<tr key={l.id} className="border-b last:border-0"><td className="td whitespace-nowrap">{l.createdAt.toLocaleDateString("en-GB")}</td><td className="td">{l.course.code}</td><td className="td">{l.title}</td><td className="td"><Badge value={r ? "PRESENT" : "ABSENT"} /></td><td className="td whitespace-nowrap text-slate-500">{r ? r.verifiedAt.toLocaleTimeString("en-GB") : ""}</td></tr>); })}
      {!ls.length && <tr><td className="td text-slate-500" colSpan={5}>No completed lectures yet.</td></tr>}</tbody></table></div></div>);
}
