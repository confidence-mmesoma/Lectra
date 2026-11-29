"use client";
import { useState } from "react";
import { Copy, Check } from "lucide-react";
export default function CopyCode({ code }: { code: string }) {
  const [ok, setOk] = useState(false);
  return (<button onClick={async () => { try { await navigator.clipboard.writeText(code); setOk(true); setTimeout(() => setOk(false), 1500); } catch {} }} aria-label={`Copy join code ${code}`} className="inline-flex min-h-[36px] items-center gap-2 rounded-md bg-slate-100 px-3 font-mono text-sm tracking-widest hover:bg-slate-200">{code}{ok ? <Check size={14} /> : <Copy size={14} />}</button>);
}
