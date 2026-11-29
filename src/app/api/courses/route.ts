import { z } from "zod";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { randomInt } from "crypto";
import { apiUser } from "@/lib/auth";
import { parse, bad } from "@/lib/http";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

const schema = z.object({ code: z.string().trim().min(2).max(20), title: z.string().trim().min(3).max(120) });
const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const makeCode = () => Array.from({ length: 6 }, () => A[randomInt(A.length)]).join("");
export async function POST(req: Request) {
  const a = await apiUser(req, "LECTURER"); if (a.error) return a.error;
  const p = await parse(req, schema); if ("error" in p) return p.error;
  for (let i = 0; i < 5; i++) {
    try {
      const c = await db.course.create({ data: { code: p.data.code.toUpperCase(), title: p.data.title, lecturerId: a.user.id, joinCode: makeCode() } });
      await audit(a.user.id, "COURSE_CREATED", "Course", c.id);
      return NextResponse.json({ id: c.id });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        if (String(e.meta?.target).includes("code")) return bad("You already have a course with that code");
        continue; // join code collision: retry
      }
      throw e;
    }
  }
  return bad("Could not create course", 500);
}
