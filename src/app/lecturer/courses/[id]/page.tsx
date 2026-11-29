import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { courseRoster, AT_RISK } from "@/lib/stats";
import CopyCode from "@/components/CopyCode";
import RemoveStudent from "@/components/RemoveStudent";
import Badge from "@/components/Badge";
export const dynamic = "force-dynamic";
export default async function Course({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireRole("LECTURER"); const { id } = await params;
  const c = await db.course.findFirst({ where: { id, lecturerId: u.id } }); if (!c) notFound();
  const [{ held, rows }, lectures] = await Promise.all([courseRoster(id), db.lectureSession.findMany({ where: { courseId: id }, include: { _count: { select: { attendance: true } } }, orderBy: { createdAt: "desc" }, take: 30 })]);
  return (<div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="display text-2xl">{c.code}</h1><p className="text-slate-600">{c.title}</p><p className="mt-2 flex items-center gap-2 text-sm">Join code <CopyCode code={c.joinCode} /></p></div>
      <div className="flex gap-2"><Link className="btn" href={`/lecturer/new?course=${c.id}`}>Start a lecture</Link><a className="btn-ghost" href={`/api/courses/${c.id}/export`}>Export CSV</a></div></div>
    <section><h2 className="mb-2 font-semibold">Students ({rows.length}) <span className="text-sm font-normal text-slate-500">· {held} lectures held · below {AT_RISK}% is flagged</span></h2>
      <div className="card overflow-x-auto p-0"><table className="w-full"><thead className="border-b"><tr><th className="th">Matric</th><th className="th">Name</th><th className="th">Present</th><th className="th">Attendance</th><th className="th"></th></tr></thead><tbody>
        {rows.map((r) => (<tr key={r.id} className="border-b last:border-0"><td className="td">{r.matric}</td><td className="td">{r.name}</td><td className="td">{r.present}/{held}</td>
          <td className="td">{r.pct === null ? "—" : <span className={r.pct < AT_RISK ? "font-medium text-red-600" : ""}>{r.pct}%</span>}</td><td className="td text-right"><RemoveStudent courseId={c.id} studentId={r.id} name={r.name} /></td></tr>))}
        {!rows.length && <tr><td className="td text-slate-500" colSpan={5}>No students yet. Share the join code above.</td></tr>}</tbody></table></div></section>
    <section><h2 className="mb-2 font-semibold">Lectures</h2><div className="card overflow-x-auto p-0"><table className="w-full"><tbody>
      {lectures.map((l) => (<tr key={l.id} className="border-b last:border-0"><td className="td"><Link className="text-brand underline" href={`/lecturer/lectures/${l.id}`}>{l.title}</Link></td><td className="td whitespace-nowrap text-slate-500">{l.createdAt.toLocaleDateString("en-GB")}</td><td className="td"><Badge value={l.status} /></td><td className="td">{l._count.attendance} present</td></tr>))}
      {!lectures.length && <tr><td className="td text-slate-500">No lectures yet.</td></tr>}</tbody></table></div></section></div>);
}
