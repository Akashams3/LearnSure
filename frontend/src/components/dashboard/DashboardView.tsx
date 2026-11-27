import { useState } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  CalendarDays,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Clock,
  Flame,
  FolderGit2,
  Lock,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { getLast7DaysActivity } from "../../services/storage";
import type {
  ActivityEntry,
  AppView,
  QuizAttempt,
  StudentProfile,
  StudyModule,
  StudyPlan,
  TopicStatusInfo,
} from "../../types/learning";
import { WeeklyActivityChart } from "../charts/LearningCharts";
import { LevelBadge } from "../ui/LevelBadge";
import { TaskVerificationModal } from "../ui/TaskVerificationModal";

interface DashboardViewProps {
  profile: StudentProfile;
  studyPlan: StudyPlan | null;
  topicStatus?: TopicStatusInfo | null;
  quizAttempts: QuizAttempt[];
  activityLog: ActivityEntry[];
  onNavigate: (view: AppView) => void;
  onStartModuleTutor: (module: StudyModule) => void;
  onToggleModuleComplete: (day: number) => void;
}

export function DashboardView({
  profile,
  studyPlan,
  topicStatus,
  quizAttempts,
  activityLog,
  onNavigate,
  onStartModuleTutor,
  onToggleModuleComplete,
}: DashboardViewProps) {
  const [verifyingModule, setVerifyingModule] = useState<StudyModule | null>(null);
  const modules = studyPlan?.modules ?? [];
  const completedCount = modules.filter((m) => m.completed).length;
  const totalModules = modules.length;
  const progressPct = totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0;
  const isAllDaysComplete = totalModules > 0 && completedCount === totalModules;
  const finalPassed = Boolean(topicStatus?.final_project_passed);

  const avgQuizScore =
    quizAttempts.length > 0
      ? Math.round(quizAttempts.reduce((acc, q) => acc + q.percentage, 0) / quizAttempts.length)
      : null;

  const currentModule = modules.find((m) => !m.completed) ?? modules[0] ?? null;
  const previewModules = modules.slice(0, 4);
  const weeklyData = getLast7DaysActivity(activityLog);

  // SVG Ring calculation
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPct / 100) * circumference;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  return (
    <div className="space-y-6 sm:space-y-7 animate-in fade-in duration-300">
      {/* Executive Studio Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#080D1A] via-[#0F172A] to-indigo-950 text-white border border-indigo-500/25 rounded-3xl p-6 sm:p-8 shadow-xl">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-20 w-72 h-72 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            {/* Circular Progress Ring */}
            <div className="relative w-20 h-20 shrink-0 hidden sm:flex items-center justify-center">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  stroke="rgba(255,255,255,0.1)"
                  strokeWidth="6"
                  fill="none"
                />
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  stroke="url(#heroRingGrad)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-700"
                />
                <defs>
                  <linearGradient id="heroRingGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#6366F1" />
                    <stop offset="50%" stopColor="#22D3EE" />
                    <stop offset="100%" stopColor="#10B981" />
                  </linearGradient>
                </defs>
              </svg>
              <span className="absolute text-sm font-extrabold tabular-nums text-white">
                {progressPct}%
              </span>
            </div>

            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/35 font-bold text-indigo-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                  {profile.topic}
                </span>
                <LevelBadge level={profile.level} />
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/5 border border-white/10 text-slate-300 font-medium tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-cyan-400" />
                  {profile.dailyMinutes} min/day
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
                {getGreeting()}, {profile.name}!
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl">
                <span className="font-bold text-white">Goal:</span> {profile.goal}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            {isAllDaysComplete ? (
              <button
                type="button"
                onClick={() => onNavigate("project-submission")}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-xs sm:text-sm font-extrabold text-white bg-gradient-to-r from-amber-500 to-orange-600 rounded-2xl shadow-lg hover:scale-[1.02] transition-all whitespace-nowrap cursor-pointer"
              >
                <Award className="w-4 h-4" />
                <span>{finalPassed ? "View Verified Capstone" : "Submit Final Project"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  currentModule ? onStartModuleTutor(currentModule) : onNavigate("study-plan")
                }
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-xs sm:text-sm font-extrabold text-white bg-gradient-to-r from-indigo-500 via-violet-600 to-cyan-500 rounded-2xl shadow-lg shadow-indigo-500/30 hover:scale-[1.02] transition-all whitespace-nowrap cursor-pointer"
              >
                <span>
                  {currentModule ? `Resume Day ${currentModule.day}` : "Continue Learning"}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 4 Vibrant KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* Card 1 */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-soft shadow-card-hover relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 to-cyan-500" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold tracking-wider text-slate-400 uppercase">
              Curriculum Progress
            </span>
            <span className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-3 tabular-nums">
            {progressPct}%
          </p>
          <div className="h-2 bg-slate-100 rounded-full mt-3 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-600 to-cyan-500 rounded-full transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            {completedCount} of {totalModules} modules completed
          </p>
        </div>

        {/* Card 2: Final Capstone Readiness */}
        <div
          onClick={() => onNavigate("project-submission")}
          className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-soft shadow-card-hover relative overflow-hidden cursor-pointer"
        >
          <div
            className={`absolute top-0 inset-x-0 h-1 ${
              finalPassed
                ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                : isAllDaysComplete
                ? "bg-gradient-to-r from-amber-500 to-orange-500"
                : "bg-gradient-to-r from-slate-400 to-slate-500"
            }`}
          />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold tracking-wider text-slate-400 uppercase">
              Final Capstone
            </span>
            <span
              className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                finalPassed
                  ? "bg-emerald-50 text-emerald-600"
                  : isAllDaysComplete
                  ? "bg-amber-50 text-amber-600"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              {finalPassed ? (
                <Sparkles className="w-4 h-4" />
              ) : isAllDaysComplete ? (
                <FolderGit2 className="w-4 h-4" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
            </span>
          </div>
          <p className="text-lg font-extrabold text-slate-900 mt-3 truncate">
            {finalPassed ? "Verified & Passed" : isAllDaysComplete ? "Unlocked Now" : "Locked"}
          </p>
          <p className="text-[11px] text-slate-500 mt-1.5 font-medium">
            {finalPassed
              ? "Ready to choose next topic"
              : isAllDaysComplete
              ? "Submit Admin Capstone to advance"
              : `${totalModules - completedCount} days left · Practice Lab open`}
          </p>
        </div>

        {/* Card 3 */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-soft shadow-card-hover relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-violet-500 to-purple-500" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold tracking-wider text-slate-400 uppercase">
              Average Quiz Score
            </span>
            <span className="w-8 h-8 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
              <ClipboardCheck className="w-4 h-4" />
            </span>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-3 tabular-nums">
            {avgQuizScore !== null ? `${avgQuizScore}%` : "—"}
          </p>
          <p className="text-[11px] text-slate-500 mt-2 font-medium tabular-nums">
            {quizAttempts.length > 0
              ? `Across ${quizAttempts.length} quiz ${
                  quizAttempts.length === 1 ? "attempt" : "attempts"
                }`
              : "Take a practice quiz to record"}
          </p>
        </div>

        {/* Card 4 */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-soft shadow-card-hover relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-500 to-orange-500" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold tracking-wider text-slate-400 uppercase">
              Learning Streak
            </span>
            <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Flame className="w-4 h-4 fill-amber-500" />
            </span>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-3 tabular-nums">
            {profile.streakDays}{" "}
            <span className="text-sm font-semibold text-slate-400">
              {profile.streakDays === 1 ? "day" : "days"}
            </span>
          </p>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 mt-2 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
            <Flame className="w-3 h-3 text-amber-500 fill-amber-500" />
            Active streak
          </span>
        </div>
      </section>

      {/* Main Grid: Today's Tasks + Weekly Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-3xl p-6 shadow-card space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse" />
                <h2 className="text-base font-extrabold text-slate-900">
                  Today&apos;s Focus &amp; Actions
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Stay consistent with your {profile.dailyMinutes}-minute daily study plan
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("study-plan")}
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
            >
              <span>Full Plan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {currentModule ? (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl border-2 border-indigo-200 bg-indigo-50/40 flex items-start justify-between gap-4">
                <button
                  type="button"
                  onClick={() => {
                    if (currentModule.completed) onToggleModuleComplete(currentModule.day);
                    else setVerifyingModule(currentModule);
                  }}
                  className="flex items-start gap-3.5 text-left min-w-0 cursor-pointer group"
                >
                  {currentModule.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-600 text-white uppercase">
                        Day {currentModule.day}
                      </span>
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {currentModule.title}
                      </p>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                      {currentModule.practiceGoal}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onStartModuleTutor(currentModule)}
                  className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                >
                  Study with AI
                </button>
              </div>

              {/* Project Lab Quick Launch */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-700 flex items-center justify-center shrink-0">
                    <FolderGit2 className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900">
                      Project Submission Lab ({topicStatus?.total_submissions ?? 0} submitted)
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Test practice code anytime or view your Admin Final Capstone requirements
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("project-submission")}
                  className="px-3.5 py-2 text-xs font-bold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open Lab
                </button>
              </div>

              {/* Quick AI Tutor & Practice Quiz Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate("tutor")}
                  className="p-3.5 rounded-2xl border border-slate-200 bg-white hover:border-indigo-300 flex items-center gap-3 text-left transition-all cursor-pointer"
                >
                  <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Ask AI Tutor</p>
                    <p className="text-[11px] text-slate-500">Get instant hints &amp; examples</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("practice-quiz")}
                  className="p-3.5 rounded-2xl border border-slate-200 bg-white hover:border-violet-300 flex items-center gap-3 text-left transition-all cursor-pointer"
                >
                  <span className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                    <ClipboardCheck className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Take Practice Quiz</p>
                    <p className="text-[11px] text-slate-500">Test concepts anytime</p>
                  </div>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center text-sm text-slate-500">
              No active study modules yet.
            </div>
          )}
        </div>

        {/* Right: Weekly Learning Activity Chart */}
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-3xl p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Weekly Activity</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Daily minutes vs {profile.dailyMinutes}m target
              </p>
            </div>
            <CalendarDays className="w-4 h-4 text-slate-400" />
          </div>
          <WeeklyActivityChart data={weeklyData} dailyGoalMinutes={profile.dailyMinutes} height={210} />
        </div>
      </section>

      {/* Curriculum Roadmap Preview */}
      {previewModules.length > 0 && (
        <section className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Roadmap Preview</h2>
              <p className="text-xs text-slate-500">Upcoming daily modules in {profile.topic}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("study-plan")}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
            >
              See all {modules.length} days →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {previewModules.map((m) => (
              <div
                key={m.day}
                onClick={() => onNavigate("study-plan")}
                className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                  m.completed
                    ? "bg-emerald-50/60 border-emerald-200"
                    : "bg-slate-50/60 border-slate-200 hover:border-indigo-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                    Day {m.day}
                  </span>
                  {m.completed && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                </div>
                <p className="text-xs font-bold text-slate-900 line-clamp-1">{m.title}</p>
                <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{m.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {verifyingModule && (
        <TaskVerificationModal
          isOpen={Boolean(verifyingModule)}
          module={verifyingModule}
          onClose={() => setVerifyingModule(null)}
          onConfirmComplete={(mod) => {
            onToggleModuleComplete(mod.day);
            setVerifyingModule(null);
          }}
          onGoToStudy={(mod) => {
            onStartModuleTutor(mod);
            setVerifyingModule(null);
          }}
          quizAttempts={quizAttempts}
          onTakeQuiz={(mod) => {
            onNavigate("practice-quiz");
            setVerifyingModule(null);
            void mod;
          }}
        />
      )}
    </div>
  );
}
