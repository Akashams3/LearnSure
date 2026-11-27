import { useState, useMemo } from "react";
import {
  Award,
  CalendarClock,
  CheckCircle2,
  Clock,
  Code2,
  Rocket,
  Search,
  Send,
  Sparkles,
  Users,
  AlertTriangle,
} from "lucide-react";
import type { AdminDistributionStudent } from "../../../services/api";

interface AdminProjectDistributionTabProps {
  students: AdminDistributionStudent[];
  loading: boolean;
  onAssignProject: (student: AdminDistributionStudent) => void;
}

export function AdminProjectDistributionTab({
  students,
  loading,
  onAssignProject,
}: AdminProjectDistributionTabProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "ready" | "assigned" | "in-progress">("all");

  const readyCount = students.filter((s) => s.allDaysCompleted && !s.assignedProject).length;
  const completedAllCount = students.filter((s) => s.allDaysCompleted).length;
  const assignedCount = students.filter((s) => Boolean(s.assignedProject)).length;
  const passedCount = students.filter((s) => s.assignedProject?.status === "passed").length;

  const filtered = useMemo(() => {
    return students.filter((s) => {
      if (filter === "ready" && !(s.allDaysCompleted && !s.assignedProject)) return false;
      if (filter === "assigned" && !s.assignedProject) return false;
      if (filter === "in-progress" && s.allDaysCompleted) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          s.studentName.toLowerCase().includes(q) ||
          s.studentEmail.toLowerCase().includes(q) ||
          s.topic.toLowerCase().includes(q) ||
          (s.assignedProject?.projectName || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [students, filter, search]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Dark Command Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#080D1A] via-[#111B33] to-indigo-950 text-white border border-indigo-500/30 p-6 sm:p-7 shadow-xl">
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-[11px] font-extrabold uppercase tracking-wider text-cyan-300">
              <Rocket className="w-3.5 h-3.5" />
              <span>7-Day Capstone Distribution Hub</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Distribute Final Projects to Students Who Completed All Study Days
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Students who finish 100% of their daily learning modules appear at the top. Assign
              their custom Project Name, Problem Statement, Required Tech Stack, and 1-Week deadline.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 shrink-0">
            <div className="px-4 py-3 rounded-2xl bg-white/[0.06] border border-white/10">
              <p className="text-[10px] font-bold uppercase text-amber-300">7d Done · Waiting</p>
              <p className="text-2xl font-extrabold tabular-nums text-white mt-0.5">
                {readyCount}
              </p>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-white/[0.06] border border-white/10">
              <p className="text-[10px] font-bold uppercase text-emerald-300">All Days Done</p>
              <p className="text-2xl font-extrabold tabular-nums text-white mt-0.5">
                {completedAllCount}
              </p>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-white/[0.06] border border-white/10">
              <p className="text-[10px] font-bold uppercase text-cyan-300">Projects Given</p>
              <p className="text-2xl font-extrabold tabular-nums text-white mt-0.5">
                {assignedCount}
              </p>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-white/[0.06] border border-white/10">
              <p className="text-[10px] font-bold uppercase text-indigo-300">Verified Pass</p>
              <p className="text-2xl font-extrabold tabular-nums text-white mt-0.5">
                {passedCount}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, topic, or assigned project name..."
            className="w-full pl-9 pr-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
          {(
            [
              { id: "all", label: `All (${students.length})` },
              { id: "ready", label: `Needs Assignment (${readyCount})` },
              { id: "assigned", label: `Assigned (${assignedCount})` },
              { id: "in-progress", label: `Still Studying` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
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

      {/* Student Distribution Cards */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-500 bg-white rounded-3xl border border-slate-200">
          Loading student completion &amp; distribution data...
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center space-y-2 bg-white rounded-3xl border border-slate-200">
          <Users className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-800">No students match this filter</p>
          <p className="text-xs text-slate-500">
            Students appear here automatically once they register and begin studying.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((s) => {
            const pct =
              s.totalDays > 0 ? Math.round((s.completedDays / s.totalDays) * 100) : 0;
            const ap = s.assignedProject;

            return (
              <div
                key={s.studentId}
                className={`bg-white rounded-3xl border p-5 sm:p-6 shadow-card transition-all ${
                  s.readyForDistribution
                    ? "border-2 border-amber-400 ring-4 ring-amber-400/10"
                    : s.allDaysCompleted
                    ? "border-emerald-300"
                    : "border-slate-200/90"
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                  {/* Left: Student Info & Study Progress */}
                  <div className="space-y-3 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-sm">
                        {s.studentName.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                            {s.studentName}
                          </h3>
                          {s.readyForDistribution && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-extrabold uppercase">
                              <Sparkles className="w-3 h-3 text-amber-600" />
                              Completed All Days · Assign Project Now
                            </span>
                          )}
                          {s.allDaysCompleted && ap && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold uppercase">
                              <CheckCircle2 className="w-3 h-3" />
                              {s.completedDays}/{s.totalDays} Days Done
                            </span>
                          )}
                          {!s.allDaysCompleted && (
                            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                              Studying ({s.completedDays}/{s.totalDays} days)
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">
                          {s.studentEmail} · Track:{" "}
                          <strong className="text-indigo-700">{s.topic}</strong> ({s.level})
                        </p>
                      </div>
                    </div>

                    {/* Study Days Progress Bar */}
                    <div className="max-w-md space-y-1">
                      <div className="flex justify-between text-[11px] font-semibold">
                        <span className="text-slate-500">Learning Days Progress</span>
                        <span className="text-slate-800 font-bold tabular-nums">
                          {s.completedDays} / {s.totalDays} Days ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            s.allDaysCompleted
                              ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                              : "bg-gradient-to-r from-indigo-500 to-cyan-500"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {/* Assigned Project Box (if distributed) */}
                    {ap && (
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-2.5 mt-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Award className="w-4 h-4 text-indigo-600 shrink-0" />
                            <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                              {ap.projectName}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {ap.status === "passed" ? (
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase">
                                Verified Pass ({Math.round((s.latestFinalSubmission?.alignmentScore || 0) * 100)}%)
                              </span>
                            ) : ap.isOverdue ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-extrabold">
                                <AlertTriangle className="w-3 h-3" />
                                Deadline Overdue
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold tabular-nums">
                                <CalendarClock className="w-3 h-3" />
                                {ap.daysRemaining}d {ap.hoursRemaining}h left ({ap.durationDays}d window)
                              </span>
                            )}
                          </div>
                        </div>

                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                          {ap.problemStatement}
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-bold uppercase text-slate-400 mr-1 flex items-center gap-1">
                            <Code2 className="w-3 h-3" /> Stack:
                          </span>
                          {ap.techStack.map((tech) => (
                            <span
                              key={tech}
                              className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-700 text-[10px] font-bold"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Action */}
                  <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onAssignProject(s)}
                      className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-extrabold rounded-xl shadow-sm transition-all cursor-pointer whitespace-nowrap ${
                        ap
                          ? "bg-slate-900 hover:bg-slate-800 text-white"
                          : s.allDaysCompleted
                          ? "bg-gradient-to-r from-amber-500 to-orange-600 hover:opacity-95 text-white shadow-md"
                          : "bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200"
                      }`}
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{ap ? "Edit Assigned Project" : "Give Final Project"}</span>
                    </button>

                    {ap && (
                      <span className="text-[11px] text-slate-400 inline-flex items-center gap-1 justify-end">
                        <Clock className="w-3 h-3" />
                        Due {new Date(ap.dueAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
