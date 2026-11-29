import Scanner from "@/components/Scanner";
export default function Scan() {
  return (<div className="mx-auto max-w-md"><h1 className="mb-1 text-xl font-semibold">Scan attendance</h1>
    <p className="mb-4 text-sm text-slate-600">Allow camera and location access. Your location is read only to confirm you are in the lecture venue, and is not tracked.</p><Scanner /></div>);
}
