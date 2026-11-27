import { useState, useEffect, useCallback } from "react";
import {
  Award,
  CheckCircle2,
  Code2,
  Eye,
  FileArchive,
  Lock,
  Plus,
  Sparkles,
  ArrowRight,
  Clock,
  Check,
  XCircle,
  Loader2,
  BookOpen,
  CalendarClock,
  AlertTriangle,
  Hourglass,
} from "lucide-react";
import {
  fetchProjectSubmissions,
  fetchProjectSubmission,
  fetchTopicStatus,
  type ProjectSubmission,
} from "../../services/api";
import type { StudentProfile, StudyPlan, TopicStatusInfo } from "../../types/learning";
import { ProjectSubmissionView, type ProjectSubmissionResult } from "./ProjectSubmissionView";
import { ProjectInterviewView } from "./ProjectInterviewView";
import { ProjectResultView } from "./ProjectResultView";
import { ChooseNewTopicModal } from "../plan/ChooseNewTopicModal";

interface ProjectHubViewProps {
  profile: StudentProfile;
  studyPlan: StudyPlan | null;
  topicStatus: TopicStatusInfo | null;
  onRefreshTopicStatus: () => void;
  onGoToStudyPlan: () => void;
  onSwitchTopic: (newTopic: string, dailyMinutes: number) => void;
  initialMode?: "hub" | "submit-final" | "submit-practice";
  onExamActiveChange?: (active: boolean) => void;
  onNotify?: (
    type: "success" | "error" | "info",
    title: string,
    description?: string
  ) => void;
}

export function ProjectHubView({
  profile,
  studyPlan,
  topicStatus: propStatus,
  onRefreshTopicStatus,
  onGoToStudyPlan,
  onSwitchTopic,
  initialMode = "hub",
  onExamActiveChange,
  onNotify,
}: ProjectHubViewProps) {
  const [mode, setMode] = useState<
    "hub" | "submit-practice" | "submit-final" | "interview" | "report"
  >(initialMode);
  const [submissions, setSubmissions] = useState<ProjectSubmission[]>([]);
  const [localStatus, setLocalStatus] = useState<TopicStatusInfo | null>(propStatus);
  const [loading, setLoading] = useState(true);
  const [loadingReport, setLoadingReport] = useState(false);
  const [pendingInterview, setPendingInterview] = useState<ProjectSubmissionResult | null>(null);
  const [activeReport, setActiveReport] = useState<ProjectSubmissionResult | null>(null);
  const [showTopicModal, setShowTopicModal] = useState(false);

  const loadHub = useCallback(async () => {
    setLoading(true);
    try {
      const [subs, status] = await Promise.all([
        fetchProjectSubmissions(),
        fetchTopicStatus(),
      ]);
      setSubmissions(subs);
      if (status) setLocalStatus(status);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHub();
  }, [loadHub]);

  // Poll live status while any submission is extracting in the background
  useEffect(() => {
    const hasProcessing = submissions.some((s) => s.interview_status === "processing");
    if (!hasProcessing) return;
    const timer = window.setInterval(() => {
      void loadHub();
      onRefreshTopicStatus();
    }, 3000);
    return () => window.clearInterval(timer);
  }, [submissions, loadHub, onRefreshTopicStatus]);

  useEffect(() => {
    if (propStatus) setLocalStatus(propStatus);
  }, [propStatus]);

  const status = localStatus ?? propStatus;
  const modules = studyPlan?.modules ?? [];
  const completedDays =
    modules.length > 0
      ? modules.filter((m) => m.completed).length
      : status?.completed_days ?? 0;
  const totalDays = modules.length > 0 ? modules.length : status?.total_days ?? 0;
  const allDaysDone = totalDays > 0 && completedDays === totalDays;
  const assigned = status?.assigned_project ?? null;
  const finalAssigned = Boolean(assigned || status?.final_project_assigned);
  const finalUnlocked = allDaysDone && finalAssigned;
  const finalPassed = Boolean(status?.final_project_passed);
  const canSwitch = allDaysDone && finalPassed;
  const daysPct = totalDays > 0 ? Math.round((completedDays / totalDays) * 100) : 0;

  const canSubmitToday = status?.can_submit_today ?? true;
  const dailyUsed = status?.daily_submissions_used ?? 0;
  const dailyLimit = status?.daily_submission_limit ?? 1;
  const practiceBlocked = Boolean(status?.practice_blocked_on_final_day);
  const practiceBlockReason =
    status?.practice_block_reason ||
    "Practice Lab submissions are disabled on the final day of your Admin Final Capstone Project so your daily submission slot remains open.";
  const completedTopics = status?.completed_topics ?? [];

  const handleOpenReport = async (submissionId: string) => {
    setLoadingReport(true);
    try {
      const detail = await fetchProjectSubmission(submissionId);
      if (detail.interview_status === "processing") {
        await loadHub();
        return;
      }
      if (detail.interview_status === "expired") {
        onNotify?.(
          "error",
          "Interview Window Expired",
          "The 24-hour (1-day) availability window for this submission's interview has passed."
        );
        await loadHub();
        return;
      }
      if (detail.interview_status === "failed") {
        onNotify?.(
          "error",
          "Extraction Failed",
          detail.analysis_error || "Background project analysis encountered an error."
        );
        return;
      }
      const mapped: ProjectSubmissionResult = {
        id: detail.id,
        is_final: detail.is_final,
        passed: detail.passed,
        alignment_score: detail.alignment_score,
        interview_status: detail.interview_status,
        interview_score: detail.interview_score,
        proctoring_violations: detail.proctoring_violations,
        within_deadline: detail.within_deadline,
        assigned_tech_stack: detail.tech_stack || [],
        project_title: detail.project_title,
        project_summary: {},
        interview_questions: detail.interview_questions || [],
        interview_qa: detail.interview_qa || [],
        suggested_skills: detail.suggested_skills || [],
        evaluation_report: detail.evaluation_report,
        project_statistics: detail.project_statistics || {},
        processing_time_ms: detail.processing_time_ms || 0,
      };
      if (detail.interview_status === "pending") {
        setPendingInterview(mapped);
        setMode("interview");
      } else {
        setActiveReport(mapped);
        setMode("report");
      }
    } finally {
      setLoadingReport(false);
    }
  };

  if (mode === "submit-practice" || mode === "submit-final") {
    const isFinal = mode === "submit-final";
    return (
      <ProjectSubmissionView
        topic={profile.topic}
        isFinal={isFinal}
        assignedProject={assigned}
        adminProject={status?.final_project}
        onResult={(res) => {
          loadHub();
          onRefreshTopicStatus();
          if (res.interview_status === "pending" && res.id) {
            setPendingInterview(res);
            setMode("interview");
          } else if (res.interview_status === "completed") {
            setActiveReport(res);
            setMode("report");
          } else {
            setMode("hub");
          }
        }}
        onCancel={() => {
          setMode("hub");
          loadHub();
          onRefreshTopicStatus();
        }}
      />
    );
  }

  if (mode === "interview" && pendingInterview?.id) {
    return (
      <ProjectInterviewView
        submissionId={pendingInterview.id}
        projectTitle={pendingInterview.project_title}
        isFinal={pendingInterview.is_final}
        initialQuestions={pendingInterview.interview_questions || []}
        onExamActiveChange={onExamActiveChange}
        onNotify={onNotify}
        onExit={() => {
          setPendingInterview(null);
          setMode("hub");
        }}
        onComplete={(gradedResult) => {
          setPendingInterview(null);
          setActiveReport(gradedResult);
          setMode("report");
          loadHub();
          onRefreshTopicStatus();
        }}
      />
    );
  }

  if (mode === "report" && activeReport) {
    return (
      <>
        <ProjectResultView
          result={activeReport}
          topic={profile.topic}
          onBack={() => {
            setActiveReport(null);
            setMode("hub");
          }}
          onRetry={() => {
            const wasFinal = Boolean(activeReport.is_final);
            setActiveReport(null);
            setMode(wasFinal ? "submit-final" : "submit-practice");
          }}
          onChooseNextTopic={
            canSwitch || (activeReport.is_final && activeReport.passed)
              ? () => setShowTopicModal(true)
              : undefined
          }
        />
        <ChooseNewTopicModal
          isOpen={showTopicModal}
          currentTopic={profile.topic}
          completedTopics={completedTopics}
          onClose={() => setShowTopicModal(false)}
          onConfirmNewTopic={(newTopic, mins) => {
            setActiveReport(null);
            setMode("hub");
            onSwitchTopic(newTopic, mins);
          }}
        />
      </>
    );
  }

  return (
    <div className="space-y-7">
      {/* 1. Admin Final Capstone Project Hero Card */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#080D1A] via-[#111B33] to-indigo-950 text-white border border-indigo-500/30 p-6 sm:p-8 shadow-xl">
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-1/3 w-72 h-72 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-4 max-w-2xl flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-[11px] font-extrabold text-amber-300 uppercase tracking-wider">
                <Award className="w-3.5 h-3.5" />
                Admin Final Capstone Project
              </span>
              <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-slate-200">
                {profile.topic}
              </span>
              {finalPassed ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-[11px] font-extrabold text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verified &amp; Passed
                </span>
              ) : finalUnlocked ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/30 text-[11px] font-extrabold text-cyan-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  Assigned &amp; Unlocked
                </span>
              ) : allDaysDone && !finalAssigned ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-[11px] font-extrabold text-amber-200">
                  <Hourglass className="w-3.5 h-3.5" />
                  Awaiting Admin Distribution
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-300">
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                  Unlocks after {totalDays} Study Days
                </span>
              )}
            </div>

            {assigned ? (
              <>
                <div className="space-y-2">
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                    {assigned.project_name}
                  </h1>
                  <div className="p-4 rounded-2xl bg-white/[0.05] border border-white/10 space-y-1.5">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-cyan-300">
                      Problem Statement
                    </p>
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                      {assigned.problem_statement}
                    </p>
                  </div>
                </div>

                {/* Required Tech Stack Badges */}
                {assigned.tech_stack && assigned.tech_stack.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Code2 className="w-3.5 h-3.5 text-cyan-400" />
                      Required Tech Stack (Must be present in submitted ZIP)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {assigned.tech_stack.map((tech) => (
                        <span
                          key={tech}
                          className="px-3 py-1 rounded-xl bg-indigo-500/25 border border-indigo-400/40 text-xs font-bold text-indigo-100"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Expected Outcomes */}
                {assigned.expected_outcomes && assigned.expected_outcomes.length > 0 && (
                  <div className="grid sm:grid-cols-2 gap-2 pt-1">
                    {assigned.expected_outcomes.map((out, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-slate-200"
                      >
                        <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                        <span>{out}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* 1-Week (7-Day) Deadline Countdown Banner */}
                <div
                  className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
                    assigned.is_overdue
                      ? "bg-rose-500/15 border-rose-400/40 text-rose-200"
                      : "bg-amber-500/15 border-amber-400/35 text-amber-100"
                  }`}
                >
                  <div className="flex items-center gap-2.5 text-xs font-bold">
                    {assigned.is_overdue ? (
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    ) : (
                      <CalendarClock className="w-4 h-4 text-amber-300 shrink-0" />
                    )}
                    <span>
                      {assigned.is_overdue
                        ? "1-Week Submission Window Overdue — Submit ASAP"
                        : `${assigned.duration_days}-Day (1-Week) Deadline: ${assigned.days_remaining}d ${assigned.hours_remaining}h remaining`}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-300">
                    Due: {new Date(assigned.due_at).toLocaleDateString()}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                    {allDaysDone
                      ? "All Study Days Complete — Awaiting Admin Final Project"
                      : `${profile.topic} Final Capstone Project`}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
                    {allDaysDone
                      ? "You have completed all learning days! Your Administrator will assign your custom Final Project Name, Problem Statement, Required Tech Stack, and 1-Week deadline via Project Distribution."
                      : "Complete all study days in your roadmap first. Once done, your Administrator will assign your personalized Final Project (Project Name, Problem Statement, Tech Stack, and 1-Week duration)."}
                  </p>
                </div>

                {/* Study Days Gate Progress Bar */}
                <div className="pt-2 space-y-1.5 max-w-md">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-300">Study Plan Prerequisite</span>
                    <span className="text-cyan-300 font-bold tabular-nums">
                      {completedDays} / {totalDays} Days ({daysPct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 rounded-full transition-all duration-500"
                      style={{ width: `${daysPct}%` }}
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Right CTA Column */}
          <div className="flex flex-col gap-3 shrink-0 lg:w-64">
            {finalPassed && canSwitch ? (
              <>
                <button
                  type="button"
                  onClick={() => setShowTopicModal(true)}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-extrabold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-300 rounded-2xl shadow-lg hover:opacity-95 transition-all cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Choose Next Topic</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                {status?.latest_final_submission && (
                  <button
                    type="button"
                    onClick={() => handleOpenReport(status.latest_final_submission!.id)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-white/10 border border-white/15 rounded-xl hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Verified Report</span>
                  </button>
                )}
              </>
            ) : finalUnlocked ? (
              <div className="space-y-2">
                {status?.latest_final_submission?.interview_status === "processing" ? (
                  <button
                    type="button"
                    onClick={() => loadHub()}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-extrabold text-cyan-200 bg-cyan-500/20 border border-cyan-400/35 rounded-2xl cursor-pointer"
                  >
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Extracting Final Capstone…</span>
                  </button>
                ) : status?.latest_final_submission?.interview_status === "pending" ? (
                  <button
                    type="button"
                    onClick={() => handleOpenReport(status.latest_final_submission!.id)}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-extrabold text-slate-950 bg-gradient-to-r from-cyan-400 to-emerald-400 rounded-2xl shadow-lg hover:opacity-95 transition-all cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Start Capstone Interview</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canSubmitToday}
                    onClick={() => setMode("submit-final")}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-extrabold text-white bg-gradient-to-r from-amber-500 to-orange-600 rounded-2xl shadow-lg shadow-amber-500/25 hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer"
                  >
                    <FileArchive className="w-4 h-4" />
                    <span>{canSubmitToday ? "Submit Final Capstone" : "Daily Limit Used (1/Day)"}</span>
                    {canSubmitToday && <ArrowRight className="w-4 h-4" />}
                  </button>
                )}
                {!canSubmitToday && status?.latest_final_submission?.interview_status !== "pending" && (
                  <p className="text-[11px] text-amber-200 text-center">
                    Max 1 project submission per day reached. Try again tomorrow.
                  </p>
                )}
              </div>
            ) : allDaysDone ? (
              <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-400/30 space-y-2 text-center">
                <Hourglass className="w-6 h-6 text-amber-300 mx-auto" />
                <p className="text-xs font-bold text-amber-100">
                  Waiting for Admin Project Assignment
                </p>
                <p className="text-[11px] text-amber-200/80 leading-relaxed">
                  Check the daily submission quota in the Practice Lab below!
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-white/[0.06] border border-white/15 space-y-3 text-center">
                <Lock className="w-6 h-6 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-300 leading-relaxed">
                  Finish the remaining <strong>{Math.max(0, totalDays - completedDays)}</strong>{" "}
                  study day(s) to qualify for Admin Project Distribution.
                </p>
                <button
                  type="button"
                  onClick={onGoToStudyPlan}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-colors cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Go to Study Plan</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. Practice Project Lab Card (1 Submission / Day Limit & Locked on Final Capstone Day) */}
      <section className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-7 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-cyan-50 border border-indigo-200/80 text-indigo-600 flex items-center justify-center shrink-0">
            <Code2 className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                Practice Project Lab
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                  canSubmitToday
                    ? "bg-cyan-50 text-cyan-700 border-cyan-200"
                    : "bg-amber-50 text-amber-800 border-amber-200"
                }`}
              >
                Daily Limit: {dailyUsed}/{dailyLimit} Used Today
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 max-w-xl">
              {practiceBlocked
                ? practiceBlockReason
                : !canSubmitToday
                ? "You have used today's single project submission quota (1 project per day per student). Your quota resets tomorrow."
                : "Submit 1 practice ZIP per day for real-time background AI analysis, skill proof, and a 24-hour proctored interview window."}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={practiceBlocked || !canSubmitToday}
          onClick={() => setMode("submit-practice")}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-cyan-600 rounded-2xl shadow-md hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed transition-all shrink-0 cursor-pointer"
        >
          {practiceBlocked ? (
            <>
              <Lock className="w-4 h-4" />
              <span>Reserved for Final Capstone</span>
            </>
          ) : !canSubmitToday ? (
            <>
              <Clock className="w-4 h-4" />
              <span>1/Day Quota Reached</span>
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              <span>New Practice Submission</span>
            </>
          )}
        </button>
      </section>

      {/* 3. Submission History & Reports */}
      <section className="bg-white border border-slate-200/90 rounded-3xl shadow-card overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              My Project Submissions &amp; AI Reports
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Completed analyses keep their proctored interview open for 24 hours (1 day). You can leave anytime during background extraction.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold tabular-nums">
            {submissions.length} Total
          </span>
        </div>

        {loading || loadingReport ? (
          <div className="p-12 flex flex-col items-center gap-2 text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
            <span className="text-xs font-medium">
              {loadingReport ? "Loading evaluation report..." : "Loading your project history..."}
            </span>
          </div>
        ) : submissions.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <FileArchive className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">No projects submitted yet</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Upload a practice ZIP project above to test your code with our AI analyzer!
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {submissions.map((sub) => {
              const pct = Math.round((sub.alignment_score || 0) * 100);
              const intPct = Math.round((sub.interview_score || 0) * 100);
              const istatus = sub.interview_status || "completed";
              const isProcessing = istatus === "processing";
              const isPending = istatus === "pending";
              const isExpired = istatus === "expired";
              const isFailed = istatus === "failed";
              const isCompleted = istatus === "completed";
              const secsLeft = sub.interview_seconds_remaining ?? 0;
              const hrsLeft = Math.floor(secsLeft / 3600);
              const minsLeft = Math.floor((secsLeft % 3600) / 60);

              return (
                <div
                  key={sub.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
                          sub.is_final
                            ? "bg-amber-50 text-amber-800 border-amber-200"
                            : "bg-cyan-50 text-cyan-800 border-cyan-200"
                        }`}
                      >
                        {sub.is_final ? "Final Capstone" : "Practice Lab"}
                      </span>
                      <span className="text-xs font-semibold text-indigo-700">{sub.topic}</span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          isProcessing
                            ? "bg-cyan-50 text-cyan-700 border-cyan-200"
                            : isPending
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : isExpired || isFailed
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : sub.passed
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}
                      >
                        {isProcessing ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : isPending ? (
                          <Hourglass className="w-3 h-3" />
                        ) : isExpired || isFailed ? (
                          <XCircle className="w-3 h-3" />
                        ) : sub.passed ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <XCircle className="w-3 h-3" />
                        )}
                        {isProcessing
                          ? "Extracting & Generating Questions…"
                          : isPending
                          ? `Interview Ready (${hrsLeft}h ${minsLeft}m left)`
                          : isExpired
                          ? "Interview Expired (24h limit)"
                          : isFailed
                          ? "Extraction Failed"
                          : sub.passed
                          ? "Verified Pass"
                          : "Needs Work"}
                      </span>
                    </div>
                    <h4 className="text-sm font-extrabold text-slate-900 truncate">
                      {sub.project_title}
                    </h4>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {sub.submitted_at
                          ? new Date(sub.submitted_at).toLocaleString()
                          : "Recently"}
                      </span>
                      {isCompleted && typeof sub.skills_count === "number" && (
                        <span>· {sub.skills_count} skills verified</span>
                      )}
                      {typeof sub.files_analyzed === "number" && sub.files_analyzed > 0 && (
                        <span>· {sub.files_analyzed} files analyzed</span>
                      )}
                      {isFailed && sub.analysis_error && (
                        <span className="text-rose-600 font-semibold">· {sub.analysis_error}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    {isCompleted && (
                      <>
                        <div className="text-right">
                          <p className="text-base font-extrabold text-slate-900 tabular-nums">
                            {pct}%
                          </p>
                          <p className="text-[10px] font-semibold text-slate-400 uppercase">
                            Alignment
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-base font-extrabold text-indigo-700 tabular-nums">
                            {intPct}%
                          </p>
                          <p className="text-[10px] font-semibold text-slate-400 uppercase">
                            Interview
                          </p>
                        </div>
                      </>
                    )}
                    {isProcessing ? (
                      <span className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-cyan-700 bg-cyan-50 border border-cyan-200 rounded-xl">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Running in Background</span>
                      </span>
                    ) : isExpired ? (
                      <span className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Window Expired</span>
                      </span>
                    ) : isFailed ? (
                      <span className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Failed</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenReport(sub.id)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                          isPending
                            ? "bg-slate-900 text-white hover:bg-slate-800 shadow-sm"
                            : "text-indigo-700 bg-indigo-50 hover:bg-indigo-100"
                        }`}
                      >
                        {isPending ? (
                          <>
                            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                            <span>Start Interview</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Report</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ChooseNewTopicModal
        isOpen={showTopicModal}
        currentTopic={profile.topic}
        completedTopics={completedTopics}
        onClose={() => setShowTopicModal(false)}
        onConfirmNewTopic={onSwitchTopic}
      />
    </div>
  );
}
