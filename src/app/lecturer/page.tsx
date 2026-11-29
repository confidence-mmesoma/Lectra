import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { heldWhere } from "@/lib/stats";
import Badge from "@/components/Badge";
export const dynamic = "force-dynamic";
export default async function Dashboard() {
  const u = await requireRole("LECTURER");
  const mine = { course: { lecturerId: u.id } };
  const [courses, students, held, lectures] = await Promise.all([
    db.course.count({ where: { lecturerId: u.id } }), db.enrolment.count({ where: { course: { lecturerId: u.id } } }),
    db.lectureSession.findMany({ where: { ...mine, ...heldWhere() }, include: { course: { include: { _count: { select: { enrolments: true } } } }, _count: { select: { attendance: true } } } }),
    db.lectureSession.findMany({ where: mine, include: { course: true, _count: { select: { attendance: true } } }, orderBy: { createdAt: "desc" }, take: 6 }),
  ]);
  const slots = held.reduce((a, l) => a + l.course._count.enrolments, 0), got = held.reduce((a, l) => a + l._count.attendance, 0);
  const avg = slots ? Math.round((got / slots) * 100) + "%" : "—";
  const live = lectures.find((l) => l.status === "ACTIVE" && l.attendanceClosesAt > new Date());
  const stats = [["Courses", courses], ["Students", students], ["Lectures held", held.length], ["Average attendance", avg]];
  return (<div className="space-y-6">
    <div><h1 className="display text-2xl">Welcome, {u.fullName.split(" ")[0]}</h1><p className="text-sm text-slate-600">Everything for your classes in one place.</p></div>
    {live && <div className="card flex flex-wrap items-center justify-between gap-3 border-emerald-300 bg-emerald-50"><div><p className="font-medium">Attendance is open</p><p className="text-sm">{live.course.code} · {live.title}</p></div><Link className="btn" href={`/lecturer/lectures/${live.id}`}>Open live view</Link></div>}
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{stats.map(([l, v]) => <div key={l as string} className="card"><p className="text-2xl font-semibold">{v}</p><p className="text-sm text-slate-600">{l}</p></div>)}</div>
    <div className="flex flex-wrap gap-2"><Link className="btn" href="/lecturer/new">Start a lecture</Link><Link className="btn-ghost" href="/lecturer/courses">Manage courses</Link><Link className="btn-ghost" href="/lecturer/records">View records</Link></div>
    <section><h2 className="mb-2 font-semibold">Recent lectures</h2><div className="card overflow-x-auto p-0"><table className="w-full"><tbody>
      {lectures.map((l) => (<tr key={l.id} className="border-b last:border-0"><td className="td"><Link className="text-brand underline" href={`/lecturer/lectures/${l.id}`}>{l.title}</Link></td><td className="td">{l.course.code}</td><td className="td"><Badge value={l.status} /></td><td className="td">{l._count.attendance} present</td></tr>))}
      {!lectures.length && <tr><td className="td text-slate-500">Nothing yet. Add a course, share its join code, then start a lecture.</td></tr>}</tbody></table></div></section></div>);
}
