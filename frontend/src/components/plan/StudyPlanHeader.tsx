import { Lock, Search, Sparkles, CheckCircle2 } from "lucide-react";
import type { StudentProfile, StudyPlan } from "../../types/learning";
import { LevelBadge } from "../ui/LevelBadge";

export type PlanFilter = "all" | "active" | "completed";

interface StudyPlanHeaderProps {
  profile: StudentProfile;
  studyPlan: StudyPlan | null;
  completedCount: number;
  totalModules: number;
  totalHoursLabel: string;
  isAllCompleted: boolean;
  canSwitchTopic: boolean;
  filter: PlanFilter;
  searchQuery: string;
  onFilterChange: (f: PlanFilter) => void;
  onSearchChange: (q: string) => void;
  onOpenTopicModal: () => void;
}

export function StudyPlanHeader({
  profile,
  studyPlan,
  completedCount,
  totalModules,
  totalHoursLabel,
  isAllCompleted,
  canSwitchTopic,
  filter,
  searchQuery,
  onFilterChange,
  onSearchChange,
  onOpenTopicModal,
}: StudyPlanHeaderProps) {
  const progressPct =
    totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0;

  return (
    <section className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-7 shadow-card space-y-6 relative overflow-hidden">
      <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500" />

      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5 pt-1">
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200/80 font-bold text-indigo-700">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse" />
              {profile.topic}
            </span>
            <LevelBadge level={profile.level} />
            <span className="inline-flex items-center px-2.5 py-1 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 font-semibold tabular-nums">
              {profile.dailyMinutes} min/day
            </span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 font-semibold tabular-nums">
              {totalModules} days ({totalHoursLabel} hrs)
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 leading-tight">
            {studyPlan?.planTitle || `${profile.topic} Study Plan`}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-xl">
            {studyPlan?.summary ||
              `Structured day-by-day curriculum tailored to your ${profile.level} placement level.`}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          {canSwitchTopic ? (
            <button
              type="button"
              onClick={onOpenTopicModal}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white bg-gradient-to-r from-emerald-600 to-cyan-600 rounded-xl shadow-md hover:opacity-95 transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Choose Next Topic</span>
            </button>
          ) : (
            <div
              className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-bold text-slate-600 bg-slate-100 border border-slate-200 rounded-xl select-none"
              title="Complete all days of learning and pass the Admin Final Capstone project to unlock switching topics."
            >
              {isAllCompleted ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-amber-600" />
                  <span>Pass Final Project to Switch</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                  <span>Complete Track &amp; Capstone to Switch</span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Progress Bar & Filter Header */}
      <div className="space-y-4 pt-3 border-t border-slate-100">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-700 font-bold">Curriculum Completion</span>
            <span className="text-slate-900 font-extrabold tabular-nums">
              {completedCount} of {totalModules} days finished ({progressPct}%)
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden p-0.5">
            <div
              className="h-full bg-gradient-to-r from-indigo-600 via-cyan-500 to-emerald-500 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search day or concept..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 text-xs bg-slate-50 border border-slate-200/80 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200/70 rounded-xl self-start sm:self-auto">
            {(
              [
                { id: "all", label: `All (${totalModules})` },
                { id: "active", label: `Remaining (${totalModules - completedCount})` },
                { id: "completed", label: `Completed (${completedCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onFilterChange(tab.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap cursor-pointer tabular-nums ${
                  filter === tab.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
