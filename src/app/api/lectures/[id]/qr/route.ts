import { z } from "zod";
import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { apiUser, sha256 } from "@/lib/auth";
import { parse, bad } from "@/lib/http";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { ownLecture } from "@/lib/lecture";

const schema = z.object({ revokePrevious: z.boolean().optional() });
// Issues a fresh challenge. Old ones stay valid until expiry + grace unless revokePrevious is set.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await apiUser(req, "LECTURER"); if (a.error) return a.error;
  const p = await parse(req, schema); if ("error" in p) return p.error;
  const { id } = await params;
  const l = await ownLecture(id, a.user.id); if (!l) return bad("Not found", 404);
  if (l.status !== "ACTIVE") return bad("Lecture is not active");
  const now = new Date();
  if (p.data.revokePrevious) {
    await db.qrChallenge.updateMany({ where: { lectureSessionId: id, revokedAt: null }, data: { revokedAt: now } });
    await audit(a.user.id, "QR_REVOKED", "LectureSession", id);
  }
  const token = randomBytes(16).toString("base64url");
  const expiresAt = new Date(now.getTime() + l.qrRotationSeconds * 1000);
  await db.qrChallenge.create({ data: { lectureSessionId: id, tokenHash: sha256(token), activatesAt: now, expiresAt } });
  return NextResponse.json({ payload: `${id}.${token}`, expiresAt: expiresAt.toISOString(), seconds: l.qrRotationSeconds });
}
