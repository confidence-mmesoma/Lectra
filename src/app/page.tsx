import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser, home } from "@/lib/auth";
import Logo from "@/components/Logo";

// Decorative code: fixed pseudo-random pattern with three finder squares (not a scannable code).
function Pattern() {
  const n = 21,
    cells: React.ReactNode[] = [];
  let s = 7;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const finder = (x: number, y: number) =>
    (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (finder(x, y)) continue;
      if (rnd() > 0.52)
        cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />);
    }
  const box = (x: number, y: number) => (
    <g key={`f${x}${y}`}>
      <rect x={x} y={y} width="7" height="7" />
      <rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" />
      <rect x={x + 2} y={y + 2} width="3" height="3" />
    </g>
  );
  return (
    <svg
      viewBox="-1 -1 23 23"
      className="h-full w-full"
      fill="#0F1B33"
      aria-hidden="true"
    >
      {cells}
      {box(0, 0)}
      {box(14, 0)}
      {box(0, 14)}
    </svg>
  );
}

export default async function Landing() {
  const u = await getUser();
  if (u) redirect(home(u.role));
  return (
    <div
      className="min-h-screen bg-navy text-white"
      style={{
        backgroundImage:
          "linear-gradient(rgba(255,255,255,.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.04) 1px, transparent 1px)",
        backgroundSize: "48px 48px",
      }}
    >
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-2">
          <Logo size={30} />
          <span className="text-lg font-semibold">Lectra</span>
        </div>
        <Link
          href="/login?role=student"
          className="text-sm text-white/70 hover:text-white"
        >
          Sign in
        </Link>
      </header>
      <main className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-8 lg:grid-cols-2 lg:pt-16">
        <div>
          <h1 className="display text-4xl leading-tight sm:text-5xl lg:text-6xl">
            Attendance in seconds, with records you can trust.
          </h1>
          <p className="mt-5 max-w-lg text-lg text-white/70">
            Lecturers show a code that changes every 30 seconds. Students scan
            it and confirm they are in the room. Every lecture is saved, counted
            and ready to export.
          </p>
          <div className="mt-8 grid max-w-md gap-3 sm:grid-cols-2">
            <div>
              <Link
                href="/login?role=student"
                className="flex min-h-[52px] items-center justify-center rounded-md bg-white font-medium text-navy hover:bg-slate-100"
              >
                Sign in as student
              </Link>
              <Link
                href="/register?role=student"
                className="mt-2 block text-center text-sm text-white/70 underline-offset-4 hover:underline"
              >
                New student? Create account
              </Link>
            </div>
            <div>
              <Link
                href="/login?role=lecturer"
                className="flex min-h-[52px] items-center justify-center rounded-md border border-white/40 font-medium hover:bg-white/10"
              >
                Sign in as lecturer
              </Link>
              <Link
                href="/register?role=lecturer"
                className="mt-2 block text-center text-sm text-white/70 underline-offset-4 hover:underline"
              >
                New lecturer? Create account
              </Link>
            </div>
          </div>
        </div>
        <div className="mx-auto w-full max-w-sm">
          <div className="rounded-2xl bg-white p-5 text-navy shadow-2xl">
            <div className="relative aspect-square w-full p-3">
              <svg
                viewBox="0 0 120 120"
                className="absolute inset-0 h-full w-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="3"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  fill="none"
                  stroke="#2F5BEA"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray="339"
                  className="sweep"
                />
              </svg>
              <div className="h-full w-full p-9">
                <Pattern />
              </div>
            </div>
            <p className="mt-2 text-center text-sm text-slate-600">
              New code every 30 seconds
            </p>
          </div>
        </div>
      </main>
      <section className="mx-auto grid max-w-6xl gap-6 px-5 pb-16 sm:grid-cols-3">
        {[
          [
            "Rotating codes",
            "The code on the lecturer's screen keeps changing, so an old one stops working.",
          ],
          [
            "Location check",
            "Students confirm they are at the venue before attendance is saved.",
          ],
          [
            "Records on demand",
            "Per lecture and per course, with attendance percentages and CSV export.",
          ],
        ].map(([t, d]) => (
          <div key={t} className="border-t border-white/20 pt-4">
            <h2 className="font-medium">{t}</h2>
            <p className="mt-1 text-sm text-white/65">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
