import AppShell from "@/components/AppShell";
import { requireRole } from "@/lib/auth";
export default async function L({ children }: { children: React.ReactNode }) {
  const u = await requireRole("STUDENT");
  return <AppShell name={u.fullName} roleLabel={u.matricNumber ?? "Student"} links={[{ href: "/student", label: "Dashboard", icon: "dash" }, { href: "/student/scan", label: "Take attendance", icon: "scan" }, { href: "/student/history", label: "My records", icon: "history" }]}>{children}</AppShell>;
}
