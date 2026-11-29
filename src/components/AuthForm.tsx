"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Logo from "./Logo";

export default function AuthForm({ mode, role }: { mode: "login" | "register"; role: "student" | "lecturer" }) {
  const r = useRouter();
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const other = role === "student" ? "lecturer" : "student";
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr("");
    const body = Object.fromEntries(new FormData(e.currentTarget).entries());
    const payload = mode === "login" ? { ...body, as: role } : { ...body, role: role.toUpperCase() };
    try {
      const res = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const d = await res.json();
      if (res.ok) { r.push(d.redirect); r.refresh(); } else setErr(d.error ?? "Something went wrong");
    } catch { setErr("No connection. Check your network and try again."); }
    setBusy(false);
  }
  const reg = mode === "register";
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-6">
        <Link href="/" className="flex items-center gap-2"><Logo size={30} /><span className="font-semibold">Lectra</span></Link>
        <h1 className="display text-2xl">{reg ? `Create your ${role} account` : `Sign in as ${role}`}</h1>
        {reg && <label className="block text-sm">Full name<input name="fullName" required autoComplete="name" className="input mt-1" /></label>}
        <label className="block text-sm">Email<input name="email" type="email" required autoComplete="email" className="input mt-1" /></label>
        {reg && role === "student" && <label className="block text-sm">Matric number<input name="matricNumber" required className="input mt-1" /></label>}
        {reg && <label className="block text-sm">Department (optional)<input name="department" className="input mt-1" /></label>}
        <label className="block text-sm">Password{reg && " (8+ characters)"}<input name="password" type="password" required minLength={reg ? 8 : 1} autoComplete={reg ? "new-password" : "current-password"} className="input mt-1" /></label>
        {reg && role === "lecturer" && <label className="block text-sm">Lecturer access code (if your department gave you one)<input name="lecturerCode" className="input mt-1" /></label>}
        {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Please wait…" : reg ? "Create account" : "Sign in"}</button>
        <p className="text-sm text-slate-600">
          {reg ? <>Already registered? <Link className="text-brand underline" href={`/login?role=${role}`}>Sign in</Link></> : <>New here? <Link className="text-brand underline" href={`/register?role=${role}`}>Create an account</Link></>}
          {" · "}<Link className="text-brand underline" href={`/${mode}?role=${other}`}>I'm a {other}</Link>
        </p>
      </form>
    </div>
  );
}
