import { z } from "zod";
import { NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { parse, bad } from "@/lib/http";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

const schema = z.object({
  courseId: z.string(), title: z.string().trim().min(3).max(120), venueName: z.string().trim().min(2).max(100),
  latitude: z.coerce.number().min(-90).max(90), longitude: z.coerce.number().min(-180).max(180),
  radiusMetres: z.coerce.number().int().min(5).max(1000), durationMinutes: z.coerce.number().int().min(5).max(480),
  minAccuracyMetres: z.coerce.number().int().min(5).max(500).default(50),
});
export async function POST(req: Request) {
  const a = await apiUser(req, "LECTURER"); if (a.error) return a.error;
  const p = await parse(req, schema); if ("error" in p) return p.error;
  const d = p.data;
  const course = await db.course.findFirst({ where: { id: d.courseId, lecturerId: a.user.id } });
  if (!course) return bad("Course not found", 404);
  const now = new Date();
  const l = await db.lectureSession.create({
    data: { courseId: course.id, title: d.title, venueName: d.venueName, venueLatitude: d.latitude, venueLongitude: d.longitude, radiusMetres: d.radiusMetres, minAccuracyMetres: d.minAccuracyMetres, attendanceOpensAt: now, attendanceClosesAt: new Date(now.getTime() + d.durationMinutes * 60_000), startedAt: now, status: "ACTIVE" },
  });
  await audit(a.user.id, "LECTURE_STARTED", "LectureSession", l.id);
  return NextResponse.json({ id: l.id });
}
