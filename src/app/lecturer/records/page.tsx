import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import Badge from "@/components/Badge";
export const dynamic = "force-dynamic";
export default async function Records() {
  const u = await requireRole("LECTURER");
  const ls = await db.lectureSession.findMany({ where: { course: { lecturerId: u.id } }, include: { course: { include: { _count: { select: { enrolments: true } } } }, _count: { select: { attendance: true } } }, orderBy: { createdAt: "desc" }, take: 300 });
  return (<div><h1 className="display mb-1 text-2xl">Attendance records</h1><p className="mb-4 text-sm text-slate-600">Every lecture you have taken. Open one to see who was present, or export it as CSV.</p>
    <div className="card overflow-x-auto p-0"><table className="w-full"><thead className="border-b"><tr><th className="th">Date</th><th className="th">Course</th><th className="th">Lecture</th><th className="th">Status</th><th className="th">Present</th><th className="th"></th></tr></thead><tbody>
      {ls.map((l) => (<tr key={l.id} className="border-b last:border-0"><td className="td whitespace-nowrap">{l.createdAt.toLocaleDateString("en-GB")}</td><td className="td">{l.course.code}</td><td className="td"><Link className="text-brand underline" href={`/lecturer/lectures/${l.id}`}>{l.title}</Link></td><td className="td"><Badge value={l.status} /></td>
        <td className="td">{l._count.attendance}/{l.course._count.enrolments}</td><td className="td"><a className="text-brand underline" href={`/api/lectures/${l.id}/export`}>CSV</a></td></tr>))}
      {!ls.length && <tr><td className="td text-slate-500" colSpan={6}>No lectures yet.</td></tr>}</tbody></table></div></div>);
}
