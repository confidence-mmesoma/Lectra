const tone: Record<string, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-700", PRESENT: "bg-emerald-50 text-emerald-700", ACCEPTED: "bg-emerald-50 text-emerald-700",
  PAUSED: "bg-amber-50 text-amber-700", SCHEDULED: "bg-slate-100 text-slate-700", CLOSED: "bg-slate-200 text-slate-700",
  CANCELLED: "bg-red-50 text-red-700", ABSENT: "bg-red-50 text-red-700",
};
export default function Badge({ value }: { value: string }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${tone[value] ?? "bg-slate-100 text-slate-700"}`}>{value.toLowerCase()}</span>;
}
