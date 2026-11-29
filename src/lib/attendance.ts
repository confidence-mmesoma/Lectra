// Attendance Verification Engine — all critical checks run here, on the server.
import { Prisma, type AttemptResult } from "@prisma/client";
import { db } from "./db";
import { sha256 } from "./auth";
import { audit } from "./audit";
import { haversine, decideLocation } from "./haversine";

export type VerifyInput = {
  payload: string;
  lat: number;
  lng: number;
  accuracy: number;
  ageMs: number;
};
export type VerifyResult = {
  ok: boolean;
  code: AttemptResult;
  message: string;
  retry?: boolean;
};

const MSG: Record<AttemptResult, string> = {
  ACCEPTED: "Attendance recorded.",
  DUPLICATE: "Your attendance for this lecture is already recorded.",
  INVALID_TOKEN:
    "This QR code is not valid. Scan the code shown by your lecturer.",
  EXPIRED_TOKEN:
    "This QR code has expired. Scan the current code on the screen.",
  REVOKED_TOKEN: "This QR code is no longer active. Scan the current code.",
  NOT_ENROLLED: "You are not enrolled in this course.",
  SESSION_NOT_ACTIVE: "Attendance is not open for this lecture.",
  POOR_ACCURACY:
    "Your location reading is not accurate enough. Move near a window or outdoors, wait a few seconds and scan again.",
  AMBIGUOUS_LOCATION:
    "We could not confirm you are in the venue. Try again; if it keeps failing, ask your lecturer to verify you.",
  OUTSIDE_RADIUS: "You appear to be outside the lecture venue.",
  RATE_LIMITED: "Too many attempts. Wait a minute and try again.",
  ERROR: "Something went wrong. Please try again.",
};
const RETRY: AttemptResult[] = [
  "POOR_ACCURACY",
  "AMBIGUOUS_LOCATION",
  "EXPIRED_TOKEN",
  "ERROR",
];
const COORD_RETENTION_DAYS = 30;

export async function verifyAttendance(
  studentId: string,
  i: VerifyInput,
  meta: { ip?: string | null; ua?: string | null },
): Promise<VerifyResult> {
  const now = new Date();
  const [lectureId, token] = i.payload.split(".");
  const lecture =
    lectureId && token
      ? await db.lectureSession.findUnique({ where: { id: lectureId } })
      : null;
  if (!lecture || !token) {
    await audit(studentId, "ATTEMPT_MALFORMED_QR", "LectureSession");
    return { ok: false, code: "INVALID_TOKEN", message: MSG.INVALID_TOKEN };
  }
  let distance: number | undefined;
  const fin = async (code: AttemptResult): Promise<VerifyResult> => {
    await db.verificationAttempt.create({
      data: {
        lectureSessionId: lecture.id,
        studentId,
        result: code,
        reportedLat: i.lat,
        reportedLng: i.lng,
        accuracyMetres: i.accuracy,
        distanceMetres: distance,
        capturedAt: new Date(now.getTime() - i.ageMs),
        ipAddress: meta.ip,
        userAgent: meta.ua,
        purgeAfter: new Date(now.getTime() + COORD_RETENTION_DAYS * 864e5),
      },
    });
    const near =
      distance !== undefined &&
      (code === "OUTSIDE_RADIUS" || code === "AMBIGUOUS_LOCATION")
        ? ` (you are about ${Math.round(distance)} m from the venue; allowed ${lecture.radiusMetres} m, GPS accuracy ${Math.round(i.accuracy)} m)`
        : "";
    return {
      ok: code === "ACCEPTED",
      code,
      message: MSG[code] + near,
      retry: RETRY.includes(code),
    };
  };

  // 0. rate limit (per student, DB-backed so it works on serverless)
  const recent = await db.verificationAttempt.count({
    where: { studentId, createdAt: { gt: new Date(now.getTime() - 60_000) } },
  });
  if (recent >= 12) return fin("RATE_LIMITED");

  // 1. QR challenge (hash lookup, bound to this lecture, not revoked, within expiry + grace)
  const ch = await db.qrChallenge.findUnique({
    where: { tokenHash: sha256(token) },
  });
  if (!ch || ch.lectureSessionId !== lecture.id) return fin("INVALID_TOKEN");
  if (ch.revokedAt) return fin("REVOKED_TOKEN");
  if (now.getTime() > ch.expiresAt.getTime() + lecture.graceSeconds * 1000)
    return fin("EXPIRED_TOKEN");

  // 2. enrolment
  const enrolled = await db.enrolment.findUnique({
    where: { courseId_studentId: { courseId: lecture.courseId, studentId } },
  });
  if (!enrolled) return fin("NOT_ENROLLED");

  // 3. session state + time window (server clock)
  if (
    lecture.status !== "ACTIVE" ||
    now < lecture.attendanceOpensAt ||
    now > lecture.attendanceClosesAt
  )
    return fin("SESSION_NOT_ACTIVE");

  // 4. location
  distance = haversine(
    i.lat,
    i.lng,
    lecture.venueLatitude,
    lecture.venueLongitude,
  );
  const stale = i.ageMs > 60_000 || i.ageMs < -5_000; // age is measured on the device, so clock skew cannot reject students
  const d = stale
    ? "POOR_ACCURACY"
    : decideLocation(
        distance,
        i.accuracy,
        lecture.radiusMetres,
        lecture.minAccuracyMetres,
      );
  if (d === "POOR_ACCURACY") return fin("POOR_ACCURACY");
  if (d === "AMBIGUOUS") return fin("AMBIGUOUS_LOCATION");
  if (d === "REJECT") return fin("OUTSIDE_RADIUS");

  // 5. duplicate check + 6. persist atomically (unique constraint is the final guard against races)
  try {
    await db.$transaction(async (tx) => {
      await tx.attendanceRecord.create({
        data: {
          lectureSessionId: lecture.id,
          studentId,
          status: "PRESENT",
          source: "QR_GPS",
          distanceMetres: distance,
          accuracyMetres: i.accuracy,
          qrChallengeId: ch.id,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: studentId,
          action: "ATTENDANCE_RECORDED",
          entityType: "LectureSession",
          entityId: lecture.id,
          metadata: { distance: Math.round(distance!), accuracy: i.accuracy },
        },
      });
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
      return fin("DUPLICATE");
    console.error(e);
    return fin("ERROR");
  }
  return fin("ACCEPTED");
}
