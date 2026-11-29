import { z } from "zod";
import { NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { parse, bad } from "@/lib/http";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { ownLecture } from "@/lib/lecture";

const schema = z.object({ action: z.enum(["start", "pause", "resume", "close", "cancel"]) });
const T = {
  start: { from: ["SCHEDULED"], to: "ACTIVE" }, pause: { from: ["ACTIVE"], to: "PAUSED" }, resume: { from: ["PAUSED"], to: "ACTIVE" },
  close: { from: ["ACTIVE", "PAUSED"], to: "CLOSED" }, cancel: { from: ["SCHEDULED", "ACTIVE", "PAUSED"], to: "CANCELLED" },
} as const;
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await apiUser(req, "LECTURER"); if (a.error) return a.error;
  const p = await parse(req, schema); if ("error" in p) return p.error;
  const { id } = await params;
  const l = await ownLecture(id, a.user.id); if (!l) return bad("Not found", 404);
  const t = T[p.data.action];
  if (!(t.from as readonly string[]).includes(l.status)) return bad(`Cannot ${p.data.action} a lecture that is ${l.status}`);
  const now = new Date();
  await db.lectureSession.update({ where: { id }, data: { status: t.to, startedAt: t.to === "ACTIVE" ? l.startedAt ?? now : undefined, closedAt: t.to === "CLOSED" ? now : undefined } });
  if (t.to !== "ACTIVE") await db.qrChallenge.updateMany({ where: { lectureSessionId: id, revokedAt: null }, data: { revokedAt: now } });
  await audit(a.user.id, `LECTURE_${p.data.action.toUpperCase()}`, "LectureSession", id);
  return NextResponse.json({ status: t.to });
}
