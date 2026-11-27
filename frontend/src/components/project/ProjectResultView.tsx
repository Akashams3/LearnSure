import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Code2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import type { ProjectSubmissionResult } from "./ProjectSubmissionView";
import { CircularScoreGauge } from "./shared/CircularScoreGauge";
import { ReportInterviewComparisonTab } from "./shared/ReportInterviewComparisonTab";
import { ReportOverviewTab } from "./shared/ReportOverviewTab";
import { ReportSkillsTab } from "./shared/ReportSkillsTab";
import { ReportTabsBar, type ReportTabKey } from "./shared/ReportTabsBar";

interface ProjectResultViewProps {
  result: ProjectSubmissionResult;
  topic: string;
  onChooseNextTopic?: () => void;
  onRetry: () => void;
  onBack?: () => void;
}

const PASS_THRESHOLD = 0.6;

export function ProjectResultView({
  result,
  topic,
  onChooseNextTopic,
  onRetry,
  onBack,
}: ProjectResultViewProps) {
  const [activeTab, setActiveTab] = useState<ReportTabKey>("overview");

  const report = result.evaluation_report;
  const summary = report?.summary;
  const alignmentScore = summary?.alignment_score ?? result.alignment_score ?? 0;
  const interviewScore = result.interview_score ?? 0;
  const interviewQa = result.interview_qa ?? [];
  const hasInteractiveQa = interviewQa.length > 0;
  const violations = result.proctoring_violations ?? 0;
  const isFinal = Boolean(result.is_final);
  const passed =
    result.passed ??
    (alignmentScore >= PASS_THRESHOLD && (!hasInteractiveQa || interviewScore >= 0.5));

  const filesAnalyzed =
    report?.metadata?.files_analyzed ?? result.project_statistics?.files_deep_ranked ?? 0;
  const skillsCount = result.suggested_skills?.length ?? 0;

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-200">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Project Hub</span>
        </button>
      )}

      {/* Executive Scorecard Hero */}
      <div
        className={`rounded-3xl p-6 sm:p-8 text-white shadow-2xl border relative overflow-hidden ${
          passed
            ? "bg-gradient-to-br from-[#070D19] via-[#0F1E33] to-emerald-950/90 border-emerald-500/30"
            : "bg-gradient-to-br from-[#080D1A] via-[#1A1328] to-rose-950/80 border-rose-500/30"
        }`}
      >
        <div className="relative z-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider border ${
                  isFinal
                    ? "bg-amber-500/20 text-amber-300 border-amber-400/30"
                    : "bg-cyan-500/20 text-cyan-300 border-cyan-400/30"
                }`}
              >
                {isFinal ? <Award className="w-3.5 h-3.5" /> : <Code2 className="w-3.5 h-3.5" />}
                {isFinal ? "Final Capstone Report" : "Practice Lab Report"}
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold border ${
                  passed
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/30"
                    : "bg-rose-500/20 text-rose-300 border-rose-400/30"
                }`}
              >
                {passed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                {passed ? "Verified Pass" : "Needs Revision"}
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${
                  violations === 0
                    ? "bg-white/10 text-emerald-300 border-white/15"
                    : "bg-rose-500/20 text-rose-200 border-rose-400/30"
                }`}
              >
                {violations === 0 ? (
                  <ShieldCheck className="w-3.5 h-3.5" />
                ) : (
                  <ShieldAlert className="w-3.5 h-3.5" />
                )}
                Proctoring: {violations} Violations
              </span>
            </div>

            <span className="text-[11px] font-mono text-slate-400">
              {filesAnalyzed} files analyzed · {result.processing_time_ms}ms
            </span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-bold text-cyan-300 uppercase tracking-wider">{topic}</p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {result.project_title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {passed
                  ? isFinal
                    ? `Congratulations! Both your codebase and proctored defense passed verification for ${topic}. Choosing your next curriculum topic is now unlocked.`
                    : "Your code alignment and technical defense both passed verification."
                  : "Complete verification requires at least 60% Code Alignment AND 50% Interview Defense. Review the comparison feedback tabs below before resubmitting."}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0">
              <CircularScoreGauge
                score={alignmentScore}
                label="Code Alignment"
                sublabel={
                  alignmentScore >= 0.75
                    ? "Strong Fit"
                    : alignmentScore >= PASS_THRESHOLD
                    ? "Met Target (60%+)"
                    : "Below 60%"
                }
                accent={
                  alignmentScore >= 0.75
                    ? "emerald"
                    : alignmentScore >= PASS_THRESHOLD
                    ? "amber"
                    : "rose"
                }
              />
              <CircularScoreGauge
                score={interviewScore}
                label="Interview Defense"
                sublabel={
                  !hasInteractiveQa
                    ? "Legacy Report"
                    : interviewScore >= 0.75
                    ? "Strong Defense"
                    : interviewScore >= 0.5
                    ? "Passed (50%+)"
                    : "Below 50%"
                }
                accent={
                  !hasInteractiveQa
                    ? "indigo"
                    : interviewScore >= 0.75
                    ? "emerald"
                    : interviewScore >= 0.5
                    ? "amber"
                    : "rose"
                }
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-1.5">
              {(result.assigned_tech_stack || []).map((tech) => (
                <span
                  key={tech}
                  className="px-2.5 py-0.5 rounded-lg bg-white/10 border border-white/15 text-[11px] font-bold text-slate-200"
                >
                  {tech}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {passed && isFinal && onChooseNextTopic ? (
                <button
                  type="button"
                  onClick={onChooseNextTopic}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 text-xs font-extrabold shadow-lg hover:brightness-110 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Choose Next Curriculum Topic</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                !passed && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-slate-900 text-xs font-extrabold hover:bg-slate-100 cursor-pointer"
                  >
                    <span>Revise &amp; Resubmit ZIP</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      <ReportTabsBar
        activeTab={activeTab}
        onChange={setActiveTab}
        skillsCount={skillsCount}
        interviewCount={hasInteractiveQa ? interviewQa.length : report?.skills?.length ?? 0}
      />

      {activeTab === "overview" && (
        <ReportOverviewTab
          narrative={summary?.narrative}
          outcomes={summary?.outcome_evaluation}
          strengths={summary?.strengths}
          gaps={summary?.gaps}
        />
      )}

      {activeTab === "skills" && <ReportSkillsTab skills={result.suggested_skills || []} />}

      {activeTab === "interview" && (
        <ReportInterviewComparisonTab
          interviewQa={interviewQa}
          legacySkills={report?.skills || []}
          collapsibleSnippets={true}
          studentHeaderLabel="Your Submitted Answer"
        />
      )}
    </div>
  );
}
