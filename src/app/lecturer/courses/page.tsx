import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import CourseForm from "@/components/CourseForm";
import CopyCode from "@/components/CopyCode";
export const dynamic = "force-dynamic";
export default async function Courses() {
  const u = await requireRole("LECTURER");
  const courses = await db.course.findMany({ where: { lecturerId: u.id }, include: { _count: { select: { enrolments: true, lectures: true } } }, orderBy: { code: "asc" } });
  return (<div className="space-y-5"><div><h1 className="display text-2xl">Courses</h1><p className="text-sm text-slate-600">Share a course's join code with your students. They enter it on their dashboard to join.</p></div>
    <CourseForm />
    <div className="grid gap-3 sm:grid-cols-2">{courses.map((c) => (<div key={c.id} className="card"><Link href={`/lecturer/courses/${c.id}`} className="font-medium text-brand underline">{c.code}</Link><p className="text-sm text-slate-600">{c.title}</p>
      <p className="mt-2 text-sm">{c._count.enrolments} students · {c._count.lectures} lectures</p><div className="mt-3 flex items-center gap-2 text-sm">Join code <CopyCode code={c.joinCode} /></div></div>))}
      {!courses.length && <p className="text-sm text-slate-600">No courses yet. Add your first one above.</p>}</div></div>);
}
