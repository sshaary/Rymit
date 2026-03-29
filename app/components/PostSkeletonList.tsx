"use client";

type Props = {
  count?: number;
};

export function PostSkeletonList({ count = 3 }: Props) {
  const items = Array.from({ length: count }, (_, i) => i);

  return (
    <div className="mt-4 space-y-4" aria-hidden>
      {items.map((item) => (
        <div
          key={item}
          className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4 animate-pulse"
        >
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-slate-800" />
            <div className="space-y-2">
              <div className="h-3 w-28 rounded bg-slate-800" />
              <div className="h-3 w-20 rounded bg-slate-900" />
            </div>
          </div>
          <div className="mt-4 h-4 w-full rounded bg-slate-800" />
          <div className="mt-2 h-4 w-5/6 rounded bg-slate-900" />
          <div className="mt-4 flex gap-2">
            <div className="h-8 w-20 rounded-lg bg-slate-800" />
            <div className="h-8 w-24 rounded-lg bg-slate-900" />
          </div>
        </div>
      ))}
    </div>
  );
}
