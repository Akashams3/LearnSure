import { useState, useEffect } from "react";
import {
  Award,
  CalendarClock,
  CheckCircle2,
  Code2,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  User,
  X,
  XCircle,
} from "lucide-react";
import {
  fetchAdminProjectSubmissionDetail,
  type AdminProjectSubmissionDetail,
} from "../../../services/api";
import { ReportInterviewComparisonTab } from "../../project/shared/ReportInterviewComparisonTab";
import { ReportOverviewTab } from "../../project/shared/ReportOverviewTab";
import { ReportSkillsTab } from "../../project/shared/ReportSkillsTab";
import { ReportTabsBar, type ReportTabKey } from "../../project/shared/ReportTabsBar";

interface ProjectReportModalProps {
  submissionId: string;
  onClose: () => void;
}

export function ProjectReportModal({ submissionId, onClose }: ProjectReportModalProps) {
  const [detail, setDetail] = useState<AdminProjectSubmissionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<ReportTabKey>("overview");

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchAdminProjectSubmissionDetail(submissionId)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load project report");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [submissionId]);

  const summary = detail?.evaluationReport?.summary;
  const alignPct = Math.round((detail?.alignmentScore || 0) * 100);
  const interviewPct = Math.round((detail?.interviewScore || 0) * 100);
  const violations = detail?.proctoringViolations || 0;
  const interviewQa = detail?.interviewQa || [];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-50 rounded-3xl max-w-5xl w-full my-8 shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Executive Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#080D1A] via-[#111B33] to-indigo-950 text-white flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
                  detail?.isFinal
                    ? "bg-amber-500/20 text-amber-300 border-amber-400/30"
                    : "bg-cyan-500/20 text-cyan-300 border-cyan-400/30"
                }`}
              >
                {detail?.isFinal ? <Award className="w-3 h-3" /> : <Code2 className="w-3 h-3" />}
                {detail?.isFinal ? "Final Capstone Audit" : "Practice Lab Audit"}
              </span>

              {detail && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                    detail.interviewStatus === "pending"
                      ? "bg-amber-500/20 text-amber-200 border-amber-400/30"
                      : detail.passed
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/30"
                      : "bg-rose-500/20 text-rose-300 border-rose-400/30"
                  }`}
                >
                  {detail.interviewStatus === "pending"
                    ? "Interview Pending"
                    : detail.passed
                    ? "Verified Pass"
                    : "Needs Work"}
                </span>
              )}

              {detail && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                    violations === 0
                      ? "bg-white/10 text-emerald-300 border-white/15"
                      : "bg-rose-500/20 text-rose-200 border-rose-400/30"
                  }`}
                >
                  {violations === 0 ? (
                    <ShieldCheck className="w-3 h-3" />
                  ) : (
                    <ShieldAlert className="w-3 h-3" />
                  )}
                  {violations} Proctoring Violations
                </span>
              )}
            </div>

            <h2 className="text-lg sm:text-xl font-extrabold mt-1 truncate">
              {detail?.projectTitle || "Project Evaluation Report"}
            </h2>
            {detail && (
              <p className="text-xs text-slate-300 flex flex-wrap items-center gap-2 mt-0.5">
                <User className="w-3.5 h-3.5 text-cyan-400" />
                <span className="font-bold text-white">{detail.studentName}</span>
                <span className="text-slate-400">({detail.studentEmail})</span>
                <span className="text-slate-500">·</span>
                <span className="text-cyan-300 font-semibold">{detail.topic}</span>
                {typeof detail.withinDeadline === "boolean" && (
                  <>
                    <span className="text-slate-500">·</span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="w-3 h-3" />
                      {detail.withinDeadline ? "Within Deadline" : "Submitted Late"}
                    </span>
                  </>
                )}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {loading ? (
            <div className="py-16 flex flex-col items-center gap-3 text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
              <span className="text-xs font-medium">
                Loading complete project &amp; interview audit...
              </span>
            </div>
          ) : error || !detail ? (
            <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {error || "Report not found."}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white rounded-2xl border border-slate-200 p-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Code Alignment
                  </p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                    {alignPct}%
                  </p>
                  <p className="text-[11px] font-semibold text-indigo-600 mt-0.5">
                    {detail.overallAlignment}
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Interview Defense
                  </p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                    {detail.interviewStatus === "pending" ? "Pending" : `${interviewPct}%`}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                    {interviewQa.length} Q&amp;A compared
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Proctoring Alerts
                  </p>
                  <p
                    className={`text-2xl font-extrabold mt-1 tabular-nums ${
                      violations === 0 ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {violations} / 3
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                    {violations === 0 ? "Clean session" : "Tab/focus warnings"}
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Files &amp; Verdict
                  </p>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    {detail.passed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-500" />
                    )}
                    <span className="text-sm font-extrabold text-slate-900">
                      {detail.passed ? "Passed" : "Not Passed"}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {detail.evaluationReport?.metadata?.files_analyzed ?? 0} files analyzed
                  </p>
                </div>
              </div>

              <ReportTabsBar
                activeTab={activeTab}
                onChange={setActiveTab}
                skillsCount={detail.suggestedSkills.length}
                interviewCount={interviewQa.length}
                interviewLabel="Interview Q&A Audit"
              />

              {activeTab === "overview" && (
                <ReportOverviewTab
                  narrative={summary?.narrative}
                  outcomes={summary?.outcome_evaluation}
                  strengths={summary?.strengths}
                  gaps={summary?.gaps}
                />
              )}

              {activeTab === "skills" && <ReportSkillsTab skills={detail.suggestedSkills} />}

              {activeTab === "interview" && (
                <ReportInterviewComparisonTab
                  interviewQa={interviewQa}
                  collapsibleSnippets={false}
                  studentHeaderLabel="Student's Submitted Answer"
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
