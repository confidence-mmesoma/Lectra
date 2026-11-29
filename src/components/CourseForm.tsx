"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function CourseForm() {
  const r = useRouter(); const [err, setErr] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); const form = e.currentTarget;
    const res = await fetch("/api/courses", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(form).entries())) });
    const d = await res.json(); if (res.ok) { form.reset(); r.refresh(); } else setErr(d.error);
  }
  return (<form onSubmit={submit} className="card grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
    <label className="block text-sm">Course code<input name="code" required placeholder="CSC401" className="input mt-1" /></label>
    <label className="block text-sm">Course title<input name="title" required placeholder="Software Engineering" className="input mt-1" /></label>
    <button className="btn">Add course</button>{err && <p role="alert" className="text-sm text-red-600 sm:col-span-3">{err}</p>}</form>);
}
