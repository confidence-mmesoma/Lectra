"use client";
import { useRouter } from "next/navigation";
export default function RemoveStudent({ courseId, studentId, name }: { courseId: string; studentId: string; name: string }) {
  const r = useRouter();
  return (<button className="text-sm text-red-600 underline" onClick={async () => { if (!confirm(`Remove ${name} from this course?`)) return; await fetch(`/api/courses/${courseId}/remove`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ studentId }) }); r.refresh(); }}>Remove</button>);
}
