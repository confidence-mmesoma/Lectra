export default function Ring({ pct, size = 132, label }: { pct: number | null; size?: number; label?: string }) {
  const r = 52, c = 2 * Math.PI * r, v = pct ?? 0;
  const tone = pct === null ? "#94A3B8" : pct >= 75 ? "#059669" : pct >= 50 ? "#D97706" : "#DC2626";
  return (<div className="relative" style={{ width: size, height: size }} role="img" aria-label={`Attendance ${pct === null ? "not available yet" : pct + " percent"}`}>
    <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90"><circle cx="60" cy="60" r={r} fill="none" stroke="#E2E8F0" strokeWidth="9" /><circle cx="60" cy="60" r={r} fill="none" stroke={tone} strokeWidth="9" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} /></svg>
    <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="display text-3xl">{pct === null ? "—" : pct + "%"}</span>{label && <span className="text-xs text-slate-500">{label}</span>}</div></div>);
}
