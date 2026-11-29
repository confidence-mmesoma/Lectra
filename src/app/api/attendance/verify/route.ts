import { z } from "zod";
import { NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { parse } from "@/lib/http";
import { verifyAttendance } from "@/lib/attendance";

const schema = z.object({
  payload: z.string().min(10).max(200),
  lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180),
  accuracy: z.number().min(0).max(100000), ageMs: z.number(),
});
export async function POST(req: Request) {
  const a = await apiUser(req, "STUDENT"); if (a.error) return a.error;
  const p = await parse(req, schema); if ("error" in p) return p.error;
  const r = await verifyAttendance(a.user.id, p.data, { ip: req.headers.get("x-forwarded-for"), ua: req.headers.get("user-agent") });
  return NextResponse.json(r);
}
