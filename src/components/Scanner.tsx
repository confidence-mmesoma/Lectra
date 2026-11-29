"use client";
import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  SwitchCamera,
  MapPin,
  RefreshCw,
} from "lucide-react";

type Pos = { lat: number; lng: number; accuracy: number; ts: number };
type Out = { ok: boolean; message: string; retry?: boolean; code?: string };

// The QR holds a link like https://site/student/scan?c=CODE. Accept either the link or the bare code.
function extract(text: string) {
  try {
    const c = new URL(text).searchParams.get("c");
    if (c) return c;
  } catch {}
  return text;
}

export default function Scanner({ initialCode }: { initialCode?: string }) {
  const pos = useRef<Pos | null>(null);
  const busy = useRef(false);
  const auto = useRef(false);
  const scanner = useRef<any>(null);
  const [acc, setAcc] = useState<number | null>(null);
  const [geoErr, setGeoErr] = useState("");
  const [camErr, setCamErr] = useState("");
  const [camOn, setCamOn] = useState(false);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [state, setState] = useState<"scanning" | "checking" | "done">(
    "scanning",
  );
  const [out, setOut] = useState<Out | null>(null);

  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setGeoErr(
        "This browser does not support location. Ask your lecturer to verify you.",
      );
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (p) => {
        pos.current = {
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          accuracy: p.coords.accuracy,
          ts: p.timestamp,
        };
        setAcc(Math.round(p.coords.accuracy));
        setGeoErr("");
      },
      (e) =>
        setGeoErr(
          e.code === 1
            ? "Location is blocked. On iPhone: Settings > Privacy > Location Services > Safari Websites > While Using. Then reload this page."
            : "Could not get your location. Move near a window and wait a few seconds.",
        ),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);

  async function submit(raw: string) {
    if (busy.current) return;
    if (!pos.current) {
      setOut({
        ok: false,
        retry: true,
        message:
          "Waiting for your location. Hold still for a moment and try again.",
      });
      return;
    }
    busy.current = true;
    setState("checking");
    setOut(null);
    const p = pos.current;
    try {
      const res = await fetch("/api/attendance/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payload: extract(raw),
          lat: p.lat,
          lng: p.lng,
          accuracy: p.accuracy,
          ageMs: Date.now() - p.ts,
        }),
      });
      const d: Out = res.ok
        ? await res.json()
        : {
            ok: false,
            retry: true,
            message:
              (await res.json().catch(() => ({}))).error ?? "Request failed",
          };
      setOut(d);
      setState("done");
      if (d.retry && !initialCode)
        setTimeout(() => {
          busy.current = false;
          setState("scanning");
          setOut(null);
        }, 3500);
    } catch {
      // Never confirm attendance without a server reply. Re-submitting is safe: the server rejects duplicates.
      setOut({
        ok: false,
        retry: true,
        message:
          "No connection. Your attendance was NOT confirmed. Reconnect and try again.",
      });
      setState("done");
      if (!initialCode)
        setTimeout(() => {
          busy.current = false;
          setState("scanning");
          setOut(null);
        }, 3500);
    }
  }

  // Opened from a link (phone's Camera app): verify as soon as the location is ready.
  useEffect(() => {
    if (initialCode && acc !== null && !auto.current) {
      auto.current = true;
      submit(initialCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acc, initialCode]);

  const finished = state === "done" && !!out && !out.retry;
  useEffect(() => {
    if (finished || initialCode) return;
    let cancelled = false;
    (async () => {
      const { Html5Qrcode } = await import("html5-qrcode");
      if (cancelled) return;
      const s = new Html5Qrcode("reader");
      scanner.current = s;
      try {
        await s.start(
          { facingMode: facing },
          {
            fps: 10,
          } /* no qrbox: scan the whole camera view so a large QR is not cropped */,
          (t: string) => submit(t),
          () => {},
        );
        if (cancelled) {
          try {
            await s.stop();
          } catch {}
          return;
        }
        setCamErr("");
        setCamOn(true);
      } catch (e: any) {
        setCamOn(false);
        setCamErr(
          String(e).includes("Permission") || String(e).includes("NotAllowed")
            ? "Camera is blocked. On iPhone: Settings > Safari > Camera > Allow, then reload. Or scan the QR with your iPhone Camera app instead."
            : "Camera could not start here. Scan the QR with your iPhone Camera app instead, or ask your lecturer to verify you.",
        );
      }
    })();
    return () => {
      cancelled = true;
      const s = scanner.current;
      scanner.current = null;
      setCamOn(false);
      // stop() throws synchronously when the camera never started, so guard it or the whole app crashes on navigation.
      try {
        Promise.resolve(s?.stop())
          .catch(() => {})
          .finally(() => {
            try {
              s?.clear();
            } catch {}
          });
      } catch {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facing, finished, initialCode]);

  const accTone =
    acc === null
      ? "text-slate-500"
      : acc <= 30
        ? "text-emerald-700"
        : acc <= 50
          ? "text-amber-700"
          : "text-red-600";
  return (
    <div className="space-y-3">
      <p className={`flex items-center gap-2 text-sm ${accTone}`}>
        <MapPin size={16} />
        {geoErr
          ? geoErr
          : acc === null
            ? "Finding your location…"
            : `Location accuracy about ${acc} m${acc > 50 ? " — too low, move near a window" : ""}`}
      </p>
      {camErr && !initialCode && (
        <p role="alert" className="text-sm text-red-600">
          {camErr}
        </p>
      )}
      {!initialCode && !finished && (
        <div id="reader" className="overflow-hidden rounded-lg bg-black" />
      )}
      {!initialCode && state === "scanning" && !camErr && (
        <p className="text-sm text-slate-600">
          {camOn
            ? "Camera ready. Point it at the QR code on the lecturer's screen."
            : "Starting camera… tap Allow if asked."}
        </p>
      )}
      {state === "checking" && (
        <p role="status" className="text-sm font-medium">
          Code read. Verifying…
        </p>
      )}
      {initialCode && state === "scanning" && (
        <p role="status" className="text-sm text-slate-600">
          Waiting for your location, then verifying…
        </p>
      )}
      {out && (
        <div
          role="status"
          className={`card flex gap-3 ${out.ok ? "border-emerald-300 bg-emerald-50" : out.code === "DUPLICATE" ? "border-slate-300" : "border-red-300 bg-red-50"}`}
        >
          {out.ok ? (
            <CheckCircle2 className="shrink-0 text-emerald-600" />
          ) : (
            <XCircle className="shrink-0 text-red-600" />
          )}
          <p className="text-sm">{out.message}</p>
        </div>
      )}
      {initialCode && out && !out.ok && out.code !== "DUPLICATE" && (
        <button className="btn" onClick={() => location.reload()}>
          <RefreshCw size={16} />
          Try again
        </button>
      )}
      {!initialCode && state !== "done" && (
        <button
          className="btn-ghost"
          onClick={() =>
            setFacing((f) => (f === "environment" ? "user" : "environment"))
          }
        >
          <SwitchCamera size={16} />
          Switch camera
        </button>
      )}
    </div>
  );
}
