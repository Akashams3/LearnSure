import { useState } from "react";

interface WeeklyBarPoint {
  dayLabel: string;
  dateISO: string;
  minutes: number;
}

export function WeeklyActivityChart({
  data,
  dailyGoalMinutes,
  height = 180,
}: {
  data: WeeklyBarPoint[];
  dailyGoalMinutes: number;
  height?: number;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(dailyGoalMinutes, ...data.map((d) => d.minutes), 30);
  const goalRatio = Math.min(1, dailyGoalMinutes / maxVal);

  return (
    <div className="w-full">
      <div className="relative" style={{ height }}>
        {/* Daily goal reference line */}
        <div
          className="absolute inset-x-0 border-t border-dashed border-teal-400/80 pointer-events-none z-10 flex justify-end"
          style={{ bottom: `${goalRatio * 78 + 18}%` }}
        >
          <span className="text-[11px] font-medium text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded -mt-3 tabular-nums">
            Goal {dailyGoalMinutes}m
          </span>
        </div>

        <div className="h-full flex items-end justify-between gap-2 sm:gap-3 pt-6 pb-6">
          {data.map((point, idx) => {
            const pct = Math.max(4, Math.round((point.minutes / maxVal) * 100));
            const metGoal = point.minutes >= dailyGoalMinutes;
            const isHovered = hoveredIdx === idx;
            return (
              <div
                key={point.dateISO}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="relative flex-1 h-full flex flex-col items-center justify-end group"
              >
                {isHovered && (
                  <div className="absolute -top-1 z-20 px-2 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-medium whitespace-nowrap shadow-md tabular-nums">
                    {point.dayLabel}: {point.minutes} min
                  </div>
                )}
                <div className="w-full max-w-[38px] h-full flex items-end">
                  <div
                    className={`w-full rounded-t-lg transition-all duration-200 ${
                      point.minutes === 0
                        ? "bg-slate-100"
                        : metGoal
                        ? "bg-gradient-to-t from-indigo-600 to-violet-500"
                        : "bg-indigo-300 group-hover:bg-indigo-400"
                    }`}
                    style={{ height: point.minutes === 0 ? "6%" : `${pct}%` }}
                  />
                </div>
                <span className="absolute -bottom-5 text-xs font-medium text-slate-500">
                  {point.dayLabel}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface TrendPoint {
  label: string;
  percentage: number;
  subtitle?: string;
}

export function QuizTrendChart({ points }: { points: TrendPoint[] }) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  if (points.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
        Complete a placement or practice quiz to plot your score trend.
      </div>
    );
  }

  const width = 560;
  const height = 190;
  const padX = 36;
  const padTop = 20;
  const padBottom = 30;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;

  const coords = points.map((pt, i) => {
    const x = points.length === 1 ? padX + innerW / 2 : padX + (i / (points.length - 1)) * innerW;
    const y = padTop + innerH - (Math.max(0, Math.min(100, pt.percentage)) / 100) * innerH;
    return { x, y, ...pt };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? "M" : "L"} ${c.x} ${c.y}`).join(" ");
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x} ${padTop + innerH} L ${coords[0].x} ${padTop + innerH} Z`
      : "";

  return (
    <div className="w-full relative">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible" role="img" aria-label="Quiz score trend chart">
        <defs>
          <linearGradient id="quizTrendGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#4F46E5" stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0, 25, 50, 75, 100].map((tick) => {
          const y = padTop + innerH - (tick / 100) * innerH;
          return (
            <g key={tick}>
              <line x1={padX} x2={width - padX} y1={y} y2={y} stroke="#E2E8F0" strokeDasharray={tick === 0 ? undefined : "3 3"} />
              <text x={padX - 8} y={y + 4} textAnchor="end" className="fill-slate-400 text-[10px] font-mono tabular-nums">
                {tick}%
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#quizTrendGradient)" />}
        {coords.length > 1 && (
          <path d={linePath} fill="none" stroke="#4F46E5" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        )}

        {coords.map((c, idx) => {
          const isActive = activeIdx === idx;
          return (
            <g
              key={idx}
              className="cursor-pointer"
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
            >
              <circle cx={c.x} cy={c.y} r={14} fill="transparent" />
              <circle
                cx={c.x}
                cy={c.y}
                r={isActive ? 6 : 4.5}
                fill="#FFFFFF"
                stroke="#4F46E5"
                strokeWidth="2.5"
              />
              <text x={c.x} y={height - 8} textAnchor="middle" className="fill-slate-500 text-[10px] font-medium">
                {c.label}
              </text>
              {isActive && (
                <g transform={`translate(${Math.min(Math.max(c.x, 70), width - 70)}, ${Math.max(c.y - 34, 6)})`}>
                  <rect x="-64" y="-12" width="128" height="28" rx="6" fill="#0F172A" />
                  <text x="0" y="5" textAnchor="middle" className="fill-white text-[11px] font-semibold tabular-nums">
                    {c.percentage}% · {c.label}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
