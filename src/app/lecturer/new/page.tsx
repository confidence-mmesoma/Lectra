import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import CreateLectureForm from "@/components/CreateLectureForm";
export const dynamic = "force-dynamic";
export default async function New({ searchParams }: { searchParams: Promise<{ course?: string }> }) {
  const u = await requireRole("LECTURER"); const { course } = await searchParams;
  const courses = await db.course.findMany({ where: { lecturerId: u.id }, orderBy: { code: "asc" } });
  return (<div><h1 className="display mb-1 text-2xl">Start a lecture</h1><p className="mb-4 text-sm text-slate-600">Attendance opens immediately and a QR code appears on the next screen.</p>
    <CreateLectureForm courses={courses.map((c) => ({ id: c.id, label: `${c.code} ${c.title}` }))} defaultCourse={course} /></div>);
}
