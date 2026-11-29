"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function JoinCourse() {
  const r = useRouter(); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setMsg(null); const form = e.currentTarget;
    const res = await fetch("/api/courses/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(form).entries())) });
    const d = await res.json();
    if (res.ok) { setMsg({ ok: true, t: `Joined ${d.course}` }); form.reset(); r.refresh(); } else setMsg({ ok: false, t: d.error });
  }
  return (<form onSubmit={submit} className="card"><label className="block text-sm font-medium">Join a course<span className="block font-normal text-slate-600">Enter the code your lecturer shared.</span>
    <div className="mt-2 flex gap-2"><input name="code" required maxLength={10} autoCapitalize="characters" placeholder="e.g. K7M2QX" className="input font-mono uppercase tracking-widest" /><button className="btn shrink-0">Join</button></div></label>
    {msg && <p role="status" className={`mt-2 text-sm ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.t}</p>}</form>);
}
