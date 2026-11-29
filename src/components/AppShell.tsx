"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, LogOut, LayoutDashboard, BookOpen, FileText, PlusCircle, ScanLine, History } from "lucide-react";
import Logo from "./Logo";

const ICONS = { dash: LayoutDashboard, courses: BookOpen, records: FileText, plus: PlusCircle, scan: ScanLine, history: History };
export type NavLink = { href: string; label: string; icon: keyof typeof ICONS };

export default function AppShell({ name, roleLabel, links, children }: { name: string; roleLabel: string; links: NavLink[]; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const router = useRouter();
  useEffect(() => setOpen(false), [path]); // drawer closes after navigation
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);

  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); router.push("/login"); router.refresh(); }

  const panel = (
    <div className="flex h-full flex-col p-4 text-white">
      <div className="mb-6 flex items-center gap-2 px-1"><Logo /><span className="text-lg font-semibold">Lectra</span></div>
      <nav aria-label="Main" className="flex flex-1 flex-col gap-1">
        {links.map((l) => {
          const Icon = ICONS[l.icon];
          const active = path === l.href || (l.href.split("/").length > 2 && path.startsWith(l.href));
          return (<Link key={l.href} href={l.href} aria-current={active ? "page" : undefined} className={`flex min-h-[44px] items-center gap-3 rounded-md px-3 text-sm ${active ? "bg-white/15 font-medium" : "text-white/75 hover:bg-white/10"}`}><Icon size={18} />{l.label}</Link>);
        })}
      </nav>
      <div className="border-t border-white/15 pt-3">
        <p className="truncate px-1 text-sm font-medium">{name}</p>
        <p className="px-1 pb-2 text-xs text-white/60">{roleLabel}</p>
        <button onClick={logout} className="flex min-h-[44px] w-full items-center gap-3 rounded-md px-3 text-sm text-white/75 hover:bg-white/10"><LogOut size={18} />Sign out</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 hidden w-60 bg-navy lg:block">{panel}</aside>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 bg-navy px-3 text-white lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} aria-controls="mobile-drawer" className="flex h-11 w-11 items-center justify-center rounded-md hover:bg-white/10"><Menu size={24} /></button>
        <Logo size={24} /><span className="font-semibold">Lectra</span>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button aria-label="Close menu" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/50" />
          <div id="mobile-drawer" role="dialog" aria-modal="true" aria-label="Navigation" className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-navy shadow-xl">
            <button onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-md text-white hover:bg-white/10"><X size={22} /></button>
            {panel}
          </div>
        </div>
      )}
      <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:ml-60">{children}</main>
    </div>
  );
}
