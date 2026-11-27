import { useState, useMemo } from "react";
import {
  AlertTriangle,
  BookOpen,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Flame,
  TrendingUp,
  Search,
} from "lucide-react";
import { getLast7DaysActivity } from "../../services/storage";
import type {
  ActivityEntry,
  AppView,
  PlacementResult,
  QuizAttempt,
  StudentProfile,
  StudyPlan,
} from "../../types/learning";
import { QuizTrendChart, WeeklyActivityChart } from "../charts/LearningCharts";
import { Pagination } from "../ui/Pagination";

interface ProgressViewProps {
  profile: StudentProfile;
  placementResult: PlacementResult | null;
  studyPlan: StudyPlan | null;
  quizAttempts: QuizAttempt[];
  activityLog: ActivityEntry[];
  onNavigate: (view: AppView) => void;
  onPracticeTopic: (topic: string) => void;
  onAskTutorTopic: (prompt: string) => void;
}

export function ProgressView({
  profile,
  placementResult,
  studyPlan,
  quizAttempts,
  activityLog,
  onNavigate,
  onPracticeTopic,
  onAskTutorTopic,
}: ProgressViewProps) {
  const modules = studyPlan?.modules ?? [];
  const completedModules = modules.filter((m) => m.completed);
  const overallProgress =
    modules.length > 0 ? Math.round((completedModules.length / modules.length) * 100) : 0;

  const totalMinutes = activityLog.reduce((sum, item) => sum + (item.minutes || 0), 0);
  const avgQuizScore =
    quizAttempts.length > 0
      ? Math.round(quizAttempts.reduce((sum, q) => sum + q.percentage, 0) / quizAttempts.length)
      : placementResult?.percentage ?? 0;

  const weeklyData = getLast7DaysActivity(activityLog);

  // Build chronological quiz trend points (Placement + Practice Quizzes)
  const trendPoints: Array<{ label: string; percentage: number }> = [];
  if (placementResult) {
    trendPoints.push({ label: "Placement", percentage: placementResult.percentage });
  }
  [...quizAttempts]
    .reverse()
    .forEach((attempt, idx) => {
      trendPoints.push({
        label: `Quiz ${idx + 1}`,
        percentage: attempt.percentage,
      });
    });

  // Aggregate strong vs needs-improvement concept tags
  const strongCounts = new Map<string, number>();
  const weakCounts = new Map<string, number>();

  placementResult?.strongAreas.forEach((t) => strongCounts.set(t, (strongCounts.get(t) ?? 0) + 1));
  placementResult?.weakAreas.forEach((t) => weakCounts.set(t, (weakCounts.get(t) ?? 0) + 1));
  quizAttempts.forEach((attempt) => {
    attempt.strongAreas.forEach((t) => strongCounts.set(t, (strongCounts.get(t) ?? 0) + 1));
    attempt.weakAreas.forEach((t) => weakCounts.set(t, (weakCounts.get(t) ?? 0) + 1));
  });

  const strongTopics = Array.from(strongCounts.keys())
    .filter((t) => (strongCounts.get(t) ?? 0) >= (weakCounts.get(t) ?? 0))
    .slice(0, 5);
  const weakTopics = Array.from(weakCounts.keys())
    .filter((t) => (weakCounts.get(t) ?? 0) > (strongCounts.get(t) ?? 0) || !strongCounts.has(t))
    .slice(0, 5);

  // Learning History Search, Filter, Pagination
  const [searchHistory, setSearchHistory] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [historyPage, setHistoryPage] = useState(1);
  const itemsPerPage = 8;

  const filteredHistory = useMemo(() => {
    return activityLog.filter((item) => {
      const q = searchHistory.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.title?.toLowerCase().includes(q) ||
        item.detail?.toLowerCase().includes(q);
      const matchesType =
        filterType === "all" ||
        item.type?.toLowerCase() === filterType.toLowerCase();
      return matchesSearch && matchesType;
    });
  }, [activityLog, searchHistory, filterType]);

  const totalHistoryPages = Math.ceil(filteredHistory.length / itemsPerPage) || 1;
  const paginatedHistory = useMemo(() => {
    const start = (historyPage - 1) * itemsPerPage;
    return filteredHistory.slice(start, start + itemsPerPage);
  }, [filteredHistory, historyPage, itemsPerPage]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#080D1A] via-[#0F172A] to-indigo-950 text-white border border-indigo-500/30 rounded-3xl p-6 sm:p-7 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/30 text-cyan-300 text-xs font-extrabold mb-2">
            <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Mastery Analytics</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Learning Progress &amp; Analytics
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            Track your mastery across <span className="font-bold text-cyan-300">{profile.topic}</span>, quiz trends, and study consistency.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("practice-quiz")}
          className="relative z-10 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-gradient-to-r from-indigo-500 via-violet-600 to-cyan-500 rounded-2xl shadow-lg hover:opacity-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
          <span>Take Practice Quiz</span>
        </button>
      </section>

      {/* Top 4 Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Overall Progress */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-soft hover:shadow-card transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Overall Progress</span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <TrendingUp className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-3 tabular-nums">{overallProgress}%</p>
          <div className="h-1.5 bg-slate-100 rounded-full mt-3 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-600 to-violet-500 rounded-full transition-all duration-500"
              style={{ width: `${overallProgress}%` }}
            />
          </div>
        </div>

        {/* Completed Topics */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-soft hover:shadow-card transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Completed Topics</span>
            <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-3 tabular-nums">
            {completedModules.length} <span className="text-lg font-normal text-slate-400">/ {modules.length}</span>
          </p>
          <p className="text-xs text-slate-500 mt-2">Study plan modules completed</p>
        </div>

        {/* Average Score */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-soft hover:shadow-card transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Average Score</span>
            <div className="w-9 h-9 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center text-violet-600">
              <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-3 tabular-nums">{avgQuizScore}%</p>
          <p className="text-xs text-slate-500 mt-2 tabular-nums">
            Across {quizAttempts.length} {quizAttempts.length === 1 ? "practice quiz" : "practice quizzes"}
          </p>
        </div>

        {/* Time Invested */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-soft hover:shadow-card transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Time Invested</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
              <Clock className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-3 tabular-nums">
            {totalMinutes} <span className="text-base font-normal text-slate-400">min</span>
          </p>
          <p className="text-xs text-amber-600 font-semibold mt-2 inline-flex items-center gap-1.5 tabular-nums">
            <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
            {profile.streakDays} day study streak
          </p>
        </div>
      </section>

      {/* Charts Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-soft space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Quiz Score Trends</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Accuracy progression from placement through practice quizzes
              </p>
            </div>
          </div>
          <QuizTrendChart points={trendPoints} />
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-soft space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Weekly Learning Activity</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Daily minutes vs {profile.dailyMinutes}-minute target
              </p>
            </div>
          </div>
          <WeeklyActivityChart data={weeklyData} dailyGoalMinutes={profile.dailyMinutes} height={190} />
        </div>
      </section>

      {/* Strong Topics vs Needs Improvement */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-soft space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              </div>
              <h2 className="text-base font-bold text-slate-900">Strong Topics</h2>
            </div>
            <span className="text-xs font-semibold text-slate-400">High Mastery</span>
          </div>

          {strongTopics.length === 0 && completedModules.length === 0 ? (
            <p className="text-sm text-slate-500 py-3">
              Complete study modules or quizzes to highlight your strongest concepts.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {strongTopics.map((topic) => (
                <li key={topic} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-slate-800">{topic}</span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                    Mastered
                  </span>
                </li>
              ))}
              {strongTopics.length === 0 &&
                completedModules.slice(0, 4).map((m) => (
                  <li key={m.day} className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-slate-800">{m.title}</span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                      Completed
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-soft space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              </div>
              <h2 className="text-base font-bold text-slate-900">Topics Needing Improvement</h2>
            </div>
            <span className="text-xs font-semibold text-slate-400">Action Items</span>
          </div>

          {weakTopics.length === 0 ? (
            <p className="text-sm text-slate-500 py-3">
              No weak topics flagged right now. Take a higher-difficulty quiz to challenge yourself!
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {weakTopics.map((topic) => (
                <li key={topic} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-slate-800 truncate">{topic}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onAskTutorTopic(`Please help me understand ${topic} in ${profile.topic} step by step.`)
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Bot className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Explain</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onPracticeTopic(topic)}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Practice
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Learning History Table */}
      <section className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-soft">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Learning Activity Log</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Review and filter all recorded study sessions, quiz attempts, and placement milestones
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search history..."
                value={searchHistory}
                onChange={(e) => setSearchHistory(e.target.value)}
                className="w-full sm:w-48 pl-8 pr-3 py-1.5 text-xs bg-slate-50/70 border border-slate-200/80 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
              />
            </div>

            {/* Type Filter */}
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50/70 border border-slate-200/80 rounded-xl text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer font-medium"
            >
              <option value="all">All Types</option>
              <option value="module">Study Modules</option>
              <option value="quiz">Quizzes</option>
              <option value="tutor">AI Tutor</option>
              <option value="placement">Placement</option>
            </select>
          </div>
        </div>

        {activityLog.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Your study sessions and quizzes will appear here.
          </div>
        ) : paginatedHistory.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No activity records match your search or filter.
          </div>
        ) : (
          <div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-6">Activity</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-6 text-right">Duration / Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {paginatedHistory.map((item) => {
                    const typeBadgeStyles: Record<string, string> = {
                      quiz: "bg-violet-50 text-violet-700 border border-violet-200/60",
                      module: "bg-teal-50 text-teal-700 border border-teal-200/60",
                      tutor: "bg-indigo-50 text-indigo-700 border border-indigo-200/60",
                      placement: "bg-amber-50 text-amber-700 border border-amber-200/60",
                    };
                    const badgeClass =
                      typeBadgeStyles[item.type?.toLowerCase() || ""] ||
                      "bg-slate-100 text-slate-700 border border-slate-200/60";

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-6">
                          <p className="font-semibold text-slate-900 text-xs sm:text-sm">{item.title}</p>
                          <p className="text-xs text-slate-500 line-clamp-1">{item.detail}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium capitalize">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${badgeClass}`}>
                            {item.type}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {item.dateISO}
                        </td>
                        <td className="py-3.5 px-6 text-right font-mono text-xs font-semibold text-slate-800 tabular-nums whitespace-nowrap">
                          {item.scorePercentage !== undefined ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800">
                              <span className="font-bold text-indigo-600">{item.scorePercentage}%</span>
                              <span className="text-slate-400">·</span>
                              <span>{item.minutes}m</span>
                            </span>
                          ) : (
                            <span className="text-slate-600">{item.minutes} min</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <Pagination
              currentPage={historyPage}
              totalPages={totalHistoryPages}
              onPageChange={setHistoryPage}
              totalItems={filteredHistory.length}
              itemsPerPage={itemsPerPage}
              itemName="activities"
            />
          </div>
        )}
      </section>
    </div>
  );
}
