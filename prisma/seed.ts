import { PrismaClient } from "@prisma/client";
import { hash } from "@node-rs/argon2";
const db = new PrismaClient();
// Optional demo data. Real users create their own accounts on the website.
async function main() {
  const pw = await hash(process.env.DEMO_PASSWORD ?? "ChangeMe-12345");
  const lect = await db.user.upsert({ where: { email: "lecturer@lectra.test" }, update: {}, create: { email: "lecturer@lectra.test", fullName: "Demo Lecturer", role: "LECTURER", passwordHash: pw } });
  const course = await db.course.upsert({ where: { lecturerId_code: { lecturerId: lect.id, code: "CSC401" } }, update: {}, create: { code: "CSC401", title: "Software Engineering", lecturerId: lect.id, joinCode: "DEMO42" } });
  for (let i = 1; i <= 3; i++) {
    const s = await db.user.upsert({ where: { email: `student${i}@lectra.test` }, update: {}, create: { email: `student${i}@lectra.test`, fullName: `Demo Student ${i}`, role: "STUDENT", matricNumber: `DEMO/00${i}`, passwordHash: pw } });
    await db.enrolment.upsert({ where: { courseId_studentId: { courseId: course.id, studentId: s.id } }, update: {}, create: { courseId: course.id, studentId: s.id } });
  }
  console.log("Demo ready: lecturer@lectra.test and student1..3@lectra.test. Course join code DEMO42.");
}
main().finally(() => db.$disconnect());
