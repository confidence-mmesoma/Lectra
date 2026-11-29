"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="display text-2xl">Something went wrong</h1>
      <p className="text-sm text-slate-600">
        Please try again. If it keeps happening, go back to your dashboard.
      </p>
      <div className="flex gap-2">
        <button className="btn" onClick={reset}>
          Try again
        </button>
        <a className="btn-ghost" href="/">
          Go to dashboard
        </a>
      </div>
    </div>
  );
}
