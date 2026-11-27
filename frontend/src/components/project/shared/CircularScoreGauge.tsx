interface CircularScoreGaugeProps {
  score: number;
  label: string;
  sublabel: string;
  accent: "emerald" | "indigo" | "amber" | "rose";
  dark?: boolean;
}

export function CircularScoreGauge({
  score,
  label,
  sublabel,
  accent,
  dark = true,
}: CircularScoreGaugeProps) {
  const pct = Math.max(0, Math.min(100, Math.round(score * 100)));
  const r = 34;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;

  const strokeColor =
    accent === "emerald"
      ? "#10b981"
      : accent === "amber"
      ? "#f59e0b"
      : accent === "rose"
      ? "#f43f5e"
      : "#38bdf8";

  return (
    <div
      className={`flex items-center gap-3.5 rounded-2xl px-4 py-3 border ${
        dark
          ? "bg-white/[0.06] border-white/10"
          : "bg-white border-slate-200"
      }`}
    >
      <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
        <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
          <circle
            cx="40"
            cy="40"
            r={r}
            fill="none"
            stroke={dark ? "rgba(255,255,255,0.12)" : "rgba(15,23,42,0.08)"}
            strokeWidth="7"
          />
          <circle
            cx="40"
            cy="40"
            r={r}
            fill="none"
            stroke={strokeColor}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 0.7s ease" }}
          />
        </svg>
        <span
          className={`absolute text-base font-extrabold tabular-nums ${
            dark ? "text-white" : "text-slate-900"
          }`}
        >
          {pct}%
        </span>
      </div>
      <div className="min-w-0">
        <p
          className={`text-[11px] font-bold uppercase tracking-wider ${
            dark ? "text-slate-300" : "text-slate-500"
          }`}
        >
          {label}
        </p>
        <p className={`text-xs font-extrabold mt-0.5 ${dark ? "text-white" : "text-slate-900"}`}>
          {sublabel}
        </p>
      </div>
    </div>
  );
}
