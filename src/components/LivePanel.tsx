"use client";
import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import { Pause, Play, Square, RefreshCw, Download, Ban } from "lucide-react";
import Badge from "./Badge";

type Live = {
  status: string;
  enrolled: number;
  present: number;
  recent: {
    id: string;
    name: string;
    matric: string | null;
    at: string;
    source: string;
  }[];
  absent: { id: string; name: string; matric: string | null }[];
  failed: { result: string; count: number }[];
};
type Props = {
  id: string;
  title: string;
  course: string;
  opens: string;
  closes: string;
  radius: number;
  initialStatus: string;
};

export default function LivePanel({
  id,
  title,
  course,
  opens,
  closes,
  radius,
  initialStatus,
}: Props) {
  const [status, setStatus] = useState(initialStatus);
  const [live, setLive] = useState<Live | null>(null);
  const [qr, setQr] = useState("");
  const [expires, setExpires] = useState(0);
  const [left, setLeft] = useState(0);
  const [err, setErr] = useState("");

  const act = useCallback(
    async (action: string) => {
      setErr("");
      const res = await fetch(`/api/lectures/${id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const d = await res.json();
      if (res.ok) {
        setStatus(d.status);
        if (d.status !== "ACTIVE") setQr("");
      } else setErr(d.error);
    },
    [id],
  );

  const fetchQr = useCallback(
    async (revokePrevious = false) => {
      const res = await fetch(`/api/lectures/${id}/qr`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revokePrevious }),
      });
      if (!res.ok) return 10;
      const d = await res.json();
      setQr(
        await QRCode.toDataURL(
          `${window.location.origin}/student/scan?c=${d.payload}`,
          { width: 520, margin: 2, errorCorrectionLevel: "L" },
        ),
      );
    },
    [id],
  );

  // Rotate: a new challenge is issued 3 s before the current one expires; the old one stays valid until expiry + grace.
  useEffect(() => {
    if (status !== "ACTIVE") return;
    let stop = false;
    let t: ReturnType<typeof setTimeout>;
    const loop = async () => {
      const s = await fetchQr();
      if (!stop) t = setTimeout(loop, Math.max(5, s - 3) * 1000);
    };
    loop();
    return () => {
      stop = true;
      clearTimeout(t);
    };
  }, [status, fetchQr]);

  useEffect(() => {
    const t = setInterval(
      () => setLeft(Math.max(0, Math.round((expires - Date.now()) / 1000))),
      500,
    );
    return () => clearInterval(t);
  }, [expires]);

  useEffect(() => {
    let stop = false;
    const poll = async () => {
      try {
        const r = await fetch(`/api/lectures/${id}/live`);
        if (r.ok && !stop) setLive(await r.json());
      } catch {}
    };
    poll();
    const t = setInterval(poll, 3000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [id]);

  async function markPresent(studentId: string) {
    const reason = prompt(
      "Reason for marking this student present (required):",
    );
    if (!reason || reason.trim().length < 5) return;
    const res = await fetch(`/api/lectures/${id}/manual`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId, reason }),
    });
    if (!res.ok) setErr((await res.json()).error);
  }

  const pct =
    live && live.enrolled
      ? Math.round((live.present / live.enrolled) * 100)
      : 0;
  const fmt = (s: string) =>
    new Date(s).toLocaleString("en-GB", {
      dateStyle: "short",
      timeStyle: "short",
    });
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="text-sm text-slate-600">
          {course} · {radius} m radius · open {fmt(opens)} to {fmt(closes)}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge value={status} />
        {status === "SCHEDULED" && (
          <button className="btn" onClick={() => act("start")}>
            <Play size={16} />
            Start attendance
          </button>
        )}
        {status === "ACTIVE" && (
          <>
            <button className="btn-ghost" onClick={() => act("pause")}>
              <Pause size={16} />
              Pause
            </button>
            <button className="btn-ghost" onClick={() => fetchQr(true)}>
              <RefreshCw size={16} />
              Rotate now
            </button>
          </>
        )}
        {status === "PAUSED" && (
          <button className="btn" onClick={() => act("resume")}>
            <Play size={16} />
            Resume
          </button>
        )}
        {(status === "ACTIVE" || status === "PAUSED") && (
          <button className="btn-ghost" onClick={() => act("close")}>
            <Square size={16} />
            Close
          </button>
        )}
        {["SCHEDULED", "ACTIVE", "PAUSED"].includes(status) && (
          <button
            className="btn-ghost"
            onClick={() =>
              confirm(
                "Cancel this lecture? It will not count in attendance percentages.",
              ) && act("cancel")
            }
          >
            <Ban size={16} />
            Cancel lecture
          </button>
        )}
        <a className="btn-ghost" href={`/api/lectures/${id}/export`}>
          <Download size={16} />
          Export CSV
        </a>
      </div>
      {err && (
        <p role="alert" className="text-sm text-red-600">
          {err}
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card flex flex-col items-center">
          {status === "ACTIVE" && qr ? (
            <>
              <img
                src={qr}
                alt="Attendance QR code"
                className="h-auto w-full max-w-[380px]"
              />
              <p className="mt-2 text-sm text-slate-600">
                Refreshes in {left}s
              </p>
            </>
          ) : (
            <p className="py-16 text-sm text-slate-500">
              {status === "ACTIVE"
                ? "Preparing code…"
                : "The QR code appears while attendance is active."}
            </p>
          )}
        </div>
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="card">
              <p className="text-2xl font-semibold">{live?.present ?? 0}</p>
              <p className="text-xs text-slate-600">Present</p>
            </div>
            <div className="card">
              <p className="text-2xl font-semibold">{live?.enrolled ?? 0}</p>
              <p className="text-xs text-slate-600">Enrolled</p>
            </div>
            <div className="card">
              <p className="text-2xl font-semibold">{pct}%</p>
              <p className="text-xs text-slate-600">Attendance</p>
            </div>
          </div>
          <div className="card">
            <h2 className="mb-2 text-sm font-semibold">
              Present ({live?.present ?? 0})
            </h2>
            <ul className="space-y-1 text-sm">
              {live?.recent.map((r) => (
                <li key={r.id} className="flex justify-between gap-2">
                  <span className="truncate">
                    {r.name} <span className="text-slate-500">{r.matric}</span>
                  </span>
                  <span className="shrink-0 text-slate-500">
                    {r.source === "QR_GPS" ? "" : "manual · "}
                    {new Date(r.at).toLocaleTimeString("en-GB")}
                  </span>
                </li>
              ))}
              {!live?.recent.length && (
                <li className="text-slate-500">No one yet.</li>
              )}
            </ul>
          </div>
          {!!live?.failed.length && (
            <div className="card">
              <h2 className="mb-2 text-sm font-semibold">Failed attempts</h2>
              <p className="text-sm text-slate-600">
                {live.failed
                  .map(
                    (f) =>
                      `${f.result.toLowerCase().replace(/_/g, " ")}: ${f.count}`,
                  )
                  .join(" · ")}
              </p>
            </div>
          )}
        </div>
      </div>
      {live && live.absent.length > 0 && status !== "SCHEDULED" && (
        <div className="card">
          <h2 className="mb-2 text-sm font-semibold">
            Not yet present ({live.absent.length})
          </h2>
          <p className="mb-2 text-xs text-slate-500">
            Use "Mark present" only for students who cannot scan (no compatible
            device, repeated GPS problems). Your reason is audited.
          </p>
          <ul className="divide-y text-sm">
            {live.absent.map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between gap-2 py-2"
              >
                <span className="truncate">
                  {s.name} <span className="text-slate-500">{s.matric}</span>
                </span>
                <button
                  className="btn-ghost !min-h-[36px] shrink-0"
                  onClick={() => markPresent(s.id)}
                >
                  Mark present
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
