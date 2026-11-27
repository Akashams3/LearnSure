import { Maximize, Minimize, ShieldAlert } from "lucide-react";

interface ProctoringHeaderProps {
  isFullscreen: boolean;
  violations: number;
  maxViolations: number;
  onRequestFullScreen: () => void;
}

export function ProctoringHeader({
  isFullscreen,
  violations,
  maxViolations,
  onRequestFullScreen,
}: ProctoringHeaderProps) {
  return (
    <div className="p-3.5 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md">
      <div className="flex items-center gap-2.5">
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
        <div className="flex items-center gap-2 text-xs">
          <span className="font-bold text-slate-100 tracking-wide">PROCTORED EXAM ACTIVE</span>
          <span className="text-slate-500">·</span>
          <span className="text-slate-300">Tab Focus &amp; Full Screen Supervised</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onRequestFullScreen}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
            isFullscreen
              ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
              : "bg-amber-400 text-slate-900 font-bold border-amber-300 animate-pulse"
          }`}
        >
          {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
          <span>{isFullscreen ? "Full Screen Locked" : "Click: Enter Full Screen"}</span>
        </button>

        <div
          className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 ${
            violations === 0
              ? "bg-slate-800 text-slate-300 border-slate-700"
              : violations === 1
              ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
              : "bg-rose-500/30 text-rose-200 border-rose-500/50 animate-pulse"
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
          <span>
            Violations: {violations} / {maxViolations}
          </span>
        </div>
      </div>
    </div>
  );
}
