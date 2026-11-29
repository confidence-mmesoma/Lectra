import Scanner from "@/components/Scanner";
export default async function Scan({
  searchParams,
}: {
  searchParams: Promise<{ c?: string }>;
}) {
  const { c } = await searchParams;
  return (
    <div className="mx-auto max-w-md">
      <h1 className="display mb-1 text-2xl">Take attendance</h1>
      <p className="mb-4 text-sm text-slate-600">
        Allow location access. Your location is only used to confirm you are in
        the lecture venue, and is not tracked.
      </p>
      <Scanner initialCode={c} />
    </div>
  );
}
