import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { AT_RISK, heldWhere } from "@/lib/stats";
import Ring from "@/components/Ring";
import JoinCourse from "@/components/JoinCourse";
export const dynamic = "force-dynamic";

export default async function Student() {
  const u = await requireRole("STUDENT");
  const enrol = await db.enrolment.findMany({ where: { studentId: u.id }, include: { course: { include: { lecturer: true } } } });
  const rows = await Promise.all(enrol.map(async (e) => {
    const [held, present] = await Promise.all([
      db.lectureSession.count({ where: { courseId: e.courseId, ...heldWhere() } }),
      db.attendanceRecord.count({ where: { studentId: u.id, status: "PRESENT", lectureSession: { courseId: e.courseId, ...heldWhere() } } }),
    ]);
    return { course: e.course, held, present, pct: held ? Math.round((present / held) * 100) : null };
  }));
  const [active, recent] = await Promise.all([
    db.lectureSession.findMany({ where: { status: "ACTIVE", attendanceClosesAt: { gt: new Date() }, course: { enrolments: { some: { studentId: u.id } } } }, include: { course: true, attendance: { where: { studentId: u.id } } } }),
    db.lectureSession.findMany({ where: { ...heldWhere(), course: { enrolments: { some: { studentId: u.id } } } }, include: { course: true, attendance: { where: { studentId: u.id } } }, orderBy: { createdAt: "desc" }, take: 30 }),
  ]);
  const held = rows.reduce((a, r) => a + r.held, 0), present = rows.reduce((a, r) => a + r.present, 0);
  const overall = held ? Math.round((present / held) * 100) : null;
  let streak = 0; for (const l of recent) { if (l.attendance.length) streak++; else break; }
  const todo = active.filter((a) => !a.attendance.length);
  const note = overall === null ? "Your record starts with your first lecture." : overall >= AT_RISK ? "You're on track. Keep it up." : `Below ${AT_RISK}%. Make the next lectures count.`;
  return (<div className="space-y-6">
    <div><h1 className="display text-2xl">Hi, {u.fullName.split(" ")[0]}</h1><p className="text-sm text-slate-600">{u.matricNumber}{u.department ? ` · ${u.department}` : ""}</p></div>
    {todo.length > 0 && <div className="card border-emerald-300 bg-emerald-50"><p className="font-medium">Attendance is open now</p><p className="text-sm">{todo.map((a) => `${a.course.code} · ${a.title}`).join(", ")}</p><Link href="/student/scan" className="btn mt-3">Take attendance</Link></div>}
    <div className="card flex flex-wrap items-center gap-6"><Ring pct={overall} label="overall" />
      <div className="space-y-1"><p className="text-lg font-medium">{note}</p><p className="text-sm text-slate-600">{present} of {held} lectures attended</p><p className="text-sm text-slate-600">{streak > 0 ? `${streak} in a row` : "No current streak"}</p></div></div>
    <section><h2 className="mb-2 font-semibold">My courses</h2><div className="grid gap-3 sm:grid-cols-2">
      {rows.map((r) => (<div key={r.course.id} className="card"><div className="flex items-start justify-between gap-2"><div><p className="font-medium">{r.course.code}</p><p className="text-sm text-slate-600">{r.course.title}</p><p className="text-xs text-slate-500">{r.course.lecturer.fullName}</p></div><span className="text-lg font-semibold">{r.pct === null ? "—" : r.pct + "%"}</span></div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${r.pct !== null && r.pct < AT_RISK ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${r.pct ?? 0}%` }} /></div>
        <p className="mt-2 text-xs text-slate-500">{r.present} of {r.held} lectures</p></div>))}
      {!rows.length && <p className="text-sm text-slate-600">You haven't joined a course yet.</p>}</div></section>
    <JoinCourse />
    {recent.length > 0 && <section><h2 className="mb-2 font-semibold">Recent lectures</h2><div className="card divide-y p-0">{recent.slice(0, 5).map((l) => (<div key={l.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm"><span className="truncate">{l.course.code} · {l.title}</span><span className={l.attendance.length ? "font-medium text-emerald-700" : "font-medium text-red-600"}>{l.attendance.length ? "Present" : "Absent"}</span></div>))}</div></section>}
  </div>);
}
