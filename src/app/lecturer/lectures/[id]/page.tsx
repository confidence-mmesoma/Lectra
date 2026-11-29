import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { ownLecture } from "@/lib/lecture";
import LivePanel from "@/components/LivePanel";
export const dynamic = "force-dynamic";
export default async function Lecture({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireRole("LECTURER"); const { id } = await params;
  const l = await ownLecture(id, u.id); if (!l) notFound();
  const c = await db.course.findUnique({ where: { id: l.courseId } });
  return <LivePanel id={l.id} title={l.title} course={`${c?.code} ${c?.title} · ${l.venueName}`} opens={l.attendanceOpensAt.toISOString()} closes={l.attendanceClosesAt.toISOString()} radius={l.radiusMetres} initialStatus={l.status} />;
}
