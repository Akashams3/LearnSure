import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle,
  Clock,
  Flame,
  FolderCheck,
  Layers,
  Rocket,
  TrendingUp,
  Users,
  ArrowRight,
} from "lucide-react";
import type { AdminAnalyticsData } from "../../../services/api";

interface OverviewMetrics {
  totalStudents: number;
  totalTopics: number;
  totalLessons: number;
  totalQuizzes: number;
  totalAttempts: number;
  averageScore: number;
  totalProjectSubmissions?: number;
  passedProjectSubmissions?: number;
  totalAssignedProjects?: number;
}

interface AnalyticsCalculated {
  tracks: Array<{ name: string; count: number; pct: number }>;
  levels: Array<{ name: string; count: number; pct: number; color: string }>;
  avgStreak: number;
  avgDailyCommitment: number;
  totalCompletedModules: number;
}

interface AdminOverviewTabProps {
  overview: OverviewMetrics;
  dbAnalytics: AdminAnalyticsData | null;
  analyticsData: AnalyticsCalculated;
  pendingDistributionCount?: number;
  onGoToDistribution?: () => void;
  onGoToProjects?: () => void;
}

export function AdminOverviewTab({
  overview,
  dbAnalytics,
  analyticsData,
  pendingDistributionCount = 0,
  onGoToDistribution,
  onGoToProjects,
}: AdminOverviewTabProps) {
  return (
    <div className="space-y-6">
      {/* Executive Dark Command Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#080D1A] via-[#0F172A] to-indigo-950 text-white border border-indigo-500/25 p-6 sm:p-8 shadow-xl">
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-1/3 w-72 h-72 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-extrabold uppercase tracking-wider text-cyan-300">
              <Activity className="w-3.5 h-3.5" />
              <span>Live Platform Telemetry</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              LearnSure Executive Command Center
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Monitor database curriculum adoption, identify 7-day graduates awaiting capstone project distribution, and inspect real-time AI code verification reports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {onGoToDistribution && (
              <button
                type="button"
                onClick={onGoToDistribution}
                className={`inline-flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-extrabold rounded-2xl transition-all cursor-pointer shadow-lg ${
                  pendingDistributionCount > 0
                    ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white hover:opacity-95"
                    : "bg-white/10 border border-white/15 text-white hover:bg-white/15"
                }`}
              >
                <Rocket className="w-4 h-4" />
                <span>
                  Project Distribution
                  {pendingDistributionCount > 0 ? ` (${pendingDistributionCount} Ready)` : ""}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            {onGoToProjects && (
              <button
                type="button"
                onClick={onGoToProjects}
                className="inline-flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold text-slate-950 bg-white rounded-2xl hover:bg-slate-100 transition-colors cursor-pointer shadow-md"
              >
                <FolderCheck className="w-4 h-4 text-indigo-600" />
                <span>View Code Reports ({overview.totalProjectSubmissions ?? 0})</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Top 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-2 shadow-card shadow-card-hover relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 to-cyan-500" />
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Students</span>
            <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 tabular-nums">{overview.totalStudents}</p>
          <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 font-semibold">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Active learners</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-2 shadow-card shadow-card-hover relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-violet-500 to-purple-500" />
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>DB Topics</span>
            <span className="p-2 rounded-xl bg-violet-50 text-violet-600">
              <BookOpen className="w-4 h-4" />
            </span>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 tabular-nums">{overview.totalTopics}</p>
          <p className="text-[11px] text-slate-500 font-medium">
            {overview.totalLessons} published lessons
          </p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-2 shadow-card shadow-card-hover relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-500 to-orange-500" />
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Distributed</span>
            <span className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Rocket className="w-4 h-4" />
            </span>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 tabular-nums">
            {overview.totalAssignedProjects ?? 0}
          </p>
          <p className="text-[11px] text-amber-700 font-semibold">
            {pendingDistributionCount} awaiting assignment
          </p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-2 shadow-card shadow-card-hover relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-cyan-500 to-teal-500" />
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Submissions</span>
            <span className="p-2 rounded-xl bg-cyan-50 text-cyan-600">
              <CheckCircle className="w-4 h-4" />
            </span>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 tabular-nums">
            {overview.totalProjectSubmissions ?? 0}
          </p>
          <p className="text-[11px] text-emerald-600 font-semibold">
            {overview.passedProjectSubmissions ?? 0} verified passing
          </p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-2 shadow-card shadow-card-hover relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Quiz Avg</span>
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <BarChart3 className="w-4 h-4" />
            </span>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 tabular-nums">{overview.averageScore}%</p>
          <p className="text-[11px] text-slate-500 font-medium">
            {overview.totalAttempts} quiz attempts
          </p>
        </div>
      </div>

      {/* Track Distribution & Level Calibration */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200/90 rounded-3xl p-6 space-y-5 shadow-card">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Learning Track Distribution</h2>
              <p className="text-xs text-slate-500">Student enrollment across database topics</p>
            </div>
            <span className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
              <Layers className="w-4 h-4" />
            </span>
          </div>

          <div className="space-y-4">
            {analyticsData.tracks.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                No student track enrollments yet.
              </p>
            ) : (
              analyticsData.tracks.map((t) => (
                <div key={t.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{t.name}</span>
                    <span className="text-slate-600 font-bold tabular-nums">
                      {t.count} student{t.count > 1 ? "s" : ""} ({t.pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-600 via-violet-500 to-cyan-500 rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(t.pct, 6)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-3xl p-6 space-y-5 shadow-card">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Skill Level Calibration</h2>
              <p className="text-xs text-slate-500">
                Proficiency assigned via diagnostic placement checks
              </p>
            </div>
            <span className="p-2.5 rounded-xl bg-violet-50 text-violet-600 border border-violet-100">
              <Award className="w-4 h-4" />
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {analyticsData.levels.map((lvl) => (
              <div
                key={lvl.name}
                className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 text-center space-y-2"
              >
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 block">
                  {lvl.name}
                </span>
                <p className="text-2xl font-extrabold text-slate-900 tabular-nums">{lvl.count}</p>
                <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full bg-gradient-to-r ${lvl.color} rounded-full`}
                    style={{ width: `${Math.max(lvl.pct, 4)}%` }}
                  />
                </div>
                <span className="text-[11px] text-slate-500 font-semibold tabular-nums">
                  {lvl.pct}%
                </span>
              </div>
            ))}
          </div>

          <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 flex items-center justify-between text-xs">
            <span className="text-indigo-900 font-semibold">
              Diagnostic Calibration Engine
            </span>
            <span className="font-extrabold text-indigo-700">Active &amp; Verified</span>
          </div>
        </div>
      </div>

      {/* Study Habits + 7-Day Velocity Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200/90 rounded-3xl p-6 space-y-4 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">Study Velocity</h2>
            <Clock className="w-4 h-4 text-slate-400" />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-amber-50/60 border border-amber-200/70">
              <div className="flex items-center gap-2.5">
                <Flame className="w-5 h-5 text-amber-500 fill-amber-500" />
                <div>
                  <p className="text-xs font-bold text-slate-900">Average Streak</p>
                  <p className="text-[11px] text-slate-500">Consecutive days</p>
                </div>
              </div>
              <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                {dbAnalytics?.velocity?.avgStreak ?? analyticsData.avgStreak}d
              </span>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-200/70">
              <div className="flex items-center gap-2.5">
                <Clock className="w-5 h-5 text-indigo-600" />
                <div>
                  <p className="text-xs font-bold text-slate-900">Daily Target</p>
                  <p className="text-[11px] text-slate-500">Average budget</p>
                </div>
              </div>
              <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                {dbAnalytics?.velocity?.avgDailyCommitment ?? analyticsData.avgDailyCommitment}m
              </span>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200/70">
              <div className="flex items-center gap-2.5">
                <CheckCircle className="w-5 h-5 text-emerald-600" />
                <div>
                  <p className="text-xs font-bold text-slate-900">Modules Finished</p>
                  <p className="text-[11px] text-slate-500">All students combined</p>
                </div>
              </div>
              <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                {dbAnalytics?.velocity?.totalCompletedModules ?? analyticsData.totalCompletedModules}
              </span>
            </div>
          </div>
        </div>

        {/* 7-Day Telemetry Graph */}
        <div className="bg-white border border-slate-200/90 rounded-3xl p-6 space-y-5 shadow-card lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                7-Day Platform Learning Activity
              </h2>
              <p className="text-xs text-slate-500">
                Database-logged study minutes &amp; assessment completions
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-sm bg-indigo-600 inline-block" />
                Minutes
              </span>
              <span className="flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-sm bg-cyan-500 inline-block" />
                Quizzes
              </span>
            </div>
          </div>

          <div className="h-44 w-full flex items-end justify-between gap-3 pt-4 px-2">
            {(dbAnalytics?.weeklyTrends || []).length === 0 ? (
              <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                No learning activity logged yet.
              </div>
            ) : (
              (() => {
                const trends = dbAnalytics!.weeklyTrends;
                const maxMin = Math.max(60, ...trends.map((t) => t.minutes));
                const maxQuiz = Math.max(4, ...trends.map((t) => t.quizzes));
                return trends.map((item) => {
                  const minPct = Math.max(8, Math.min(100, Math.round((item.minutes / maxMin) * 100)));
                  const quizPct =
                    item.quizzes > 0
                      ? Math.max(12, Math.min(100, Math.round((item.quizzes / maxQuiz) * 100)))
                      : 0;
                  return (
                    <div
                      key={`${item.date}-${item.day}`}
                      className="flex-1 flex flex-col items-center gap-2 h-full justify-end group"
                    >
                      <div className="w-full flex items-end justify-center gap-1.5 h-32">
                        <div
                          className="w-4 sm:w-6 bg-gradient-to-t from-indigo-600 to-violet-500 rounded-t-lg transition-all group-hover:opacity-85"
                          style={{ height: `${item.minutes > 0 ? minPct : 6}%` }}
                          title={`${item.day}: ${item.minutes} minutes`}
                        />
                        <div
                          className="w-2.5 sm:w-4 bg-gradient-to-t from-cyan-500 to-emerald-400 rounded-t-lg transition-all group-hover:opacity-85"
                          style={{ height: `${item.quizzes > 0 ? quizPct : 6}%` }}
                          title={`${item.day}: ${item.quizzes} quizzes`}
                        />
                      </div>
                      <span className="text-[11px] font-bold text-slate-500">{item.day}</span>
                    </div>
                  );
                });
              })()
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
