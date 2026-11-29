import AppShell from "@/components/AppShell";
import { requireRole } from "@/lib/auth";
export default async function L({ children }: { children: React.ReactNode }) {
  const u = await requireRole("LECTURER");
  return <AppShell name={u.fullName} roleLabel="Lecturer" links={[{ href: "/lecturer", label: "Dashboard", icon: "dash" }, { href: "/lecturer/courses", label: "Courses", icon: "courses" }, { href: "/lecturer/new", label: "Start a lecture", icon: "plus" }, { href: "/lecturer/records", label: "Records", icon: "records" }]}>{children}</AppShell>;
}
