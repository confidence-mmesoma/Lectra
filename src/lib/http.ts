import { NextResponse } from "next/server";
import type { ZodSchema } from "zod";
export const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
export async function parse<T>(req: Request, schema: ZodSchema<T>): Promise<{ data: T } | { error: NextResponse }> {
  const r = schema.safeParse(await req.json().catch(() => null));
  if (!r.success) return { error: bad(r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")) };
  return { data: r.data };
}
export const csvCell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // CSV formula-injection guard
  return `"${s.replace(/"/g, '""')}"`;
};
