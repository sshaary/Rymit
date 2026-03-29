"use client";

type ComposerCardProps = {
  line1: string;
  line2: string;
  setLine1: (value: string) => void;
  setLine2: (value: string) => void;
  handleCheck: () => void;
  handlePost: () => void;
  duetTargetUser?: string;
  onCancelDuet?: () => void;
  status: string;
  ui: {
    line1: string;
    line2: string;
    check: string;
    post: string;
    duet: string;
  };
};

export function ComposerCard({
  line1,
  line2,
  setLine1,
  setLine2,
  handleCheck,
  handlePost,
  duetTargetUser,
  onCancelDuet,
  status,
  ui,
}: ComposerCardProps) {
  const statusTone = status.includes("✅")
    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-100"
    : status.includes("❌") || /fail|error|could not|not logged in/i.test(status)
      ? "border-rose-500/30 bg-rose-500/10 text-rose-100"
      : "border-slate-700/80 bg-slate-900/70 text-slate-200";

  return (
    <div className="mt-8 rounded-3xl border border-slate-800 bg-slate-950/50 p-5 shadow-[0_18px_60px_rgba(0,0,0,0.32)] sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <div className="text-xs font-medium uppercase tracking-[0.24em] text-slate-500">Composer</div>
          <div className="mt-2 text-lg font-semibold text-slate-100">
            {duetTargetUser ? `Write your duet for @${duetTargetUser}` : "Write your next two lines"}
          </div>
        </div>
        <div className="hidden rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1 text-xs text-slate-400 sm:block">
          {duetTargetUser ? "Duet mode" : "Two lines, one mood"}
        </div>
      </div>

      {duetTargetUser && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-blue-500/25 bg-blue-500/10 px-4 py-3 text-sm text-blue-100">
          <div>Replying with a duet to @{duetTargetUser}</div>
          {onCancelDuet && (
            <button
              type="button"
              onClick={onCancelDuet}
              className="rounded-xl border border-blue-400/30 bg-slate-900/40 px-3 py-1.5 text-xs font-medium text-blue-100 transition hover:bg-slate-900/70"
            >
              Cancel
            </button>
          )}
        </div>
      )}

      <div className="space-y-4">
        <input
          value={line1}
          onChange={(e) => setLine1(e.target.value)}
          placeholder={ui.line1}
          className="w-full rounded-2xl border border-slate-700 bg-slate-900/90 px-4 py-3.5 text-slate-100 outline-none transition focus:border-slate-500 focus:bg-slate-900"
        />
        <input
          value={line2}
          onChange={(e) => setLine2(e.target.value)}
          placeholder={ui.line2}
          className="w-full rounded-2xl border border-slate-700 bg-slate-900/90 px-4 py-3.5 text-slate-100 outline-none transition focus:border-slate-500 focus:bg-slate-900"
        />

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={handleCheck}
            className="flex-1 rounded-2xl border border-emerald-500/40 bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 active:scale-[0.99]"
          >
            {ui.check}
          </button>
          <button
            type="button"
            onClick={handlePost}
            className="flex-1 rounded-2xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-semibold text-white transition hover:border-slate-600 hover:bg-slate-700 active:scale-[0.99]"
          >
            {duetTargetUser ? ui.duet : ui.post}
          </button>
        </div>

        {status && (
          <div className={`rounded-2xl border px-4 py-3 text-sm leading-6 shadow-inner ${statusTone}`}>
            {status}
          </div>
        )}
      </div>
    </div>
  );
}
