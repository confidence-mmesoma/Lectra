import { db } from "./db";
// A lecturer may only touch lectures of their own courses.
export const ownLecture = (id: string, lecturerId: string) =>
  db.lectureSession.findFirst({ where: { id, course: { lecturerId } } });
