"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin } from "lucide-react";
type Opt = { id: string; label: string };
type Venue = { name: string; lat: number; lng: number; radius: number };
const KEY = "lectra_venues";
export default function CreateLectureForm({
  courses,
  defaultCourse,
}: {
  courses: Opt[];
  defaultCourse?: string;
}) {
  const r = useRouter();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [v, setV] = useState({ name: "", lat: "", lng: "", radius: "50" });
  const [saved, setSaved] = useState<Venue[]>([]);
  const [gps, setGps] = useState("");
  useEffect(() => {
    try {
      setSaved(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
    } catch {}
  }, []);
  function locate() {
    setGps("Getting your location…");
    if (!("geolocation" in navigator))
      return setGps(
        "This browser cannot read location. Type the coordinates instead.",
      );
    const ok = (p: GeolocationPosition) => {
      setV((o) => ({
        ...o,
        lat: p.coords.latitude.toFixed(6),
        lng: p.coords.longitude.toFixed(6),
      }));
      setGps(
        `Location set (accuracy about ${Math.round(p.coords.accuracy)} m). Stand where students will sit for the best result.`,
      );
    };
    const fail = (e: GeolocationPositionError) =>
      setGps(
        e.code === 1
          ? "Location is blocked for this site. iPhone: Settings > Privacy & Security > Location Services > Safari Websites > While Using, then reload. Android: tap the lock icon in the address bar > Permissions > Location > Allow, and make sure Location is on in phone settings."
          : e.code === 2
            ? "Your phone could not find its location. Turn on Location in phone settings and try near a window."
            : "Location took too long. Try again near a window.",
      );
    // Try precise GPS first; if it times out or is unavailable, fall back to a coarser reading.
    navigator.geolocation.getCurrentPosition(
      ok,
      (e) => {
        if (e.code === 1) return fail(e);
        navigator.geolocation.getCurrentPosition(ok, fail, {
          enableHighAccuracy: false,
          timeout: 15000,
        });
      },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    const f = new FormData(e.currentTarget);
    const body = {
      courseId: f.get("courseId"),
      title: f.get("title"),
      venueName: v.name,
      latitude: v.lat,
      longitude: v.lng,
      radiusMetres: v.radius,
      durationMinutes: f.get("duration"),
      minAccuracyMetres: f.get("acc"),
    };
    const res = await fetch("/api/lectures", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = await res.json();
    setBusy(false);
    if (!res.ok) return setErr(d.error);
    try {
      const list = [
        {
          name: v.name,
          lat: Number(v.lat),
          lng: Number(v.lng),
          radius: Number(v.radius),
        },
        ...saved.filter((s) => s.name !== v.name),
      ].slice(0, 6);
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch {}
    r.push(`/lecturer/lectures/${d.id}`);
  }
  if (!courses.length)
    return (
      <p className="text-sm text-slate-600">
        Add a course first, then you can start a lecture.
      </p>
    );
  return (
    <form
      onSubmit={submit}
      className="card grid max-w-2xl gap-3 sm:grid-cols-2"
    >
      <label className="block text-sm">
        Course
        <select
          name="courseId"
          required
          defaultValue={defaultCourse}
          className="input mt-1"
        >
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        Lecture title
        <input
          name="title"
          required
          minLength={3}
          placeholder="Week 5: Design patterns"
          className="input mt-1"
        />
      </label>
      {saved.length > 0 && (
        <div className="sm:col-span-2">
          <p className="mb-1 text-sm">Recent venues</p>
          <div className="flex flex-wrap gap-2">
            {saved.map((s) => (
              <button
                type="button"
                key={s.name}
                className="btn-ghost !min-h-[36px]"
                onClick={() =>
                  setV({
                    name: s.name,
                    lat: String(s.lat),
                    lng: String(s.lng),
                    radius: String(s.radius),
                  })
                }
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <label className="block text-sm sm:col-span-2">
        Venue name
        <input
          value={v.name}
          onChange={(e) => setV({ ...v, name: e.target.value })}
          required
          placeholder="Lecture Hall 2"
          className="input mt-1"
        />
      </label>
      <div className="sm:col-span-2">
        <button type="button" onClick={locate} className="btn-ghost">
          <MapPin size={16} />
          Use my current location
        </button>
        {gps && <p className="mt-1 text-xs text-slate-600">{gps}</p>}
      </div>
      <label className="block text-sm">
        Latitude
        <input
          value={v.lat}
          onChange={(e) => setV({ ...v, lat: e.target.value })}
          required
          inputMode="decimal"
          className="input mt-1"
        />
      </label>
      <label className="block text-sm">
        Longitude
        <input
          value={v.lng}
          onChange={(e) => setV({ ...v, lng: e.target.value })}
          required
          inputMode="decimal"
          className="input mt-1"
        />
      </label>
      <label className="block text-sm">
        Allowed distance (metres)
        <input
          value={v.radius}
          onChange={(e) => setV({ ...v, radius: e.target.value })}
          type="number"
          min={5}
          max={1000}
          required
          className="input mt-1"
        />
      </label>
      <label className="block text-sm">
        Attendance stays open (minutes)
        <input
          name="duration"
          type="number"
          min={5}
          max={480}
          defaultValue={60}
          required
          className="input mt-1"
        />
      </label>
      <label className="block text-sm sm:col-span-2">
        Worst GPS accuracy accepted (metres)
        <input
          name="acc"
          type="number"
          min={5}
          max={500}
          defaultValue={50}
          className="input mt-1"
        />
      </label>
      {err && (
        <p role="alert" className="text-sm text-red-600 sm:col-span-2">
          {err}
        </p>
      )}
      <div className="sm:col-span-2">
        <button className="btn" disabled={busy}>
          {busy ? "Starting…" : "Start attendance"}
        </button>
      </div>
    </form>
  );
}
