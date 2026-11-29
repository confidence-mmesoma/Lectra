import AuthForm from "@/components/AuthForm";
export default async function Page({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const { role } = await searchParams;
  return <AuthForm mode="register" role={role === "lecturer" ? "lecturer" : "student"} />;
}
