import { useState } from "react";
import { Brain, CheckCircle2, FileCode2 } from "lucide-react";
import type { InterviewQAItem } from "../../../types/learning";

interface LegacySkillEvaluation {
  skill_name: string;
  questions: Array<{
    question_text: string;
    reference_answer?: string | null;
  }>;
}

interface ReportInterviewComparisonTabProps {
  interviewQa: InterviewQAItem[];
  legacySkills?: LegacySkillEvaluation[];
  collapsibleSnippets?: boolean;
  studentHeaderLabel?: string;
}

export function ReportInterviewComparisonTab({
  interviewQa,
  legacySkills = [],
  collapsibleSnippets = true,
  studentHeaderLabel = "Your Submitted Answer",
}: ReportInterviewComparisonTabProps) {
  const [expandedCodeIds, setExpandedCodeIds] = useState<Record<string, boolean>>({});
  const toggleSnippet = (id: string) =>
    setExpandedCodeIds((prev) => ({ ...prev, [id]: !prev[id] }));

  if (!interviewQa || interviewQa.length === 0) {
    if (legacySkills.length > 0) {
      return (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
          <p className="text-xs font-semibold text-slate-500">
            Generated verification questions for this submission:
          </p>
          {legacySkills.map((se, i) => (
            <div
              key={i}
              className="space-y-2 border-t border-slate-100 pt-3 first:border-0 first:pt-0"
            >
              <p className="text-xs font-extrabold text-indigo-700">{se.skill_name}</p>
              {(se.questions || []).map((q, qi) => (
                <div key={qi} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <p className="font-bold text-slate-900">{q.question_text}</p>
                  {q.reference_answer && (
                    <p className="text-emerald-800 mt-1">Reference: {q.reference_answer}</p>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      );
    }
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-5 text-xs text-slate-500">
        No interactive interview Q&amp;A stored for this submission.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {interviewQa.map((qa, idx) => {
        const isStrong = qa.verdict === "strong" || qa.score >= 75;
        const isPartial = !isStrong && (qa.verdict === "partial" || qa.score >= 45);
        const showCode = !collapsibleSnippets || expandedCodeIds[qa.id];

        return (
          <div
            key={qa.id}
            className="bg-white rounded-3xl border border-slate-200/90 shadow-card overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-extrabold">
                    Q{idx + 1}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold">
                    {qa.skill_name}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold uppercase tracking-wider">
                    {qa.question_focus === "codebase_specific" || qa.file_reference
                      ? "Codebase Line-Specific"
                      : "Conceptual"}
                  </span>
                  {qa.file_reference && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-cyan-300 font-mono text-[11px]">
                      <FileCode2 className="w-3 h-3" />
                      {qa.file_reference}
                      {qa.line_reference ? ` · L${qa.line_reference}` : ""}
                    </span>
                  )}
                </div>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold border tabular-nums ${
                    qa.verdict === "pending"
                      ? "bg-amber-50 text-amber-800 border-amber-200"
                      : isStrong
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : isPartial
                      ? "bg-amber-50 text-amber-800 border-amber-200"
                      : "bg-rose-50 text-rose-700 border-rose-200"
                  }`}
                >
                  {qa.verdict === "pending"
                    ? "Awaiting Student Answer"
                    : `${qa.score}% · ${qa.verdict}`}
                </span>
              </div>

              <p className="text-sm sm:text-base font-extrabold text-slate-900">
                {qa.question_text}
              </p>

              {qa.code_snippet && (
                <div>
                  {collapsibleSnippets && (
                    <button
                      type="button"
                      onClick={() => toggleSnippet(qa.id)}
                      className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                    >
                      {showCode ? "Hide referenced code lines ▲" : "View referenced code lines ▼"}
                    </button>
                  )}
                  {showCode && (
                    <pre className="mt-2 p-3.5 rounded-2xl bg-[#0B1120] text-slate-200 font-mono text-[11px] overflow-x-auto leading-relaxed">
                      <code>{qa.code_snippet}</code>
                    </pre>
                  )}
                </div>
              )}
            </div>

            <div className="p-5 bg-slate-50/60 space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white border border-indigo-200/80 p-4 space-y-1.5">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600">
                    {studentHeaderLabel}
                  </p>
                  <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {qa.student_answer?.trim() ? qa.student_answer : "No response submitted."}
                  </p>
                </div>

                <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 space-y-1.5">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                    <Brain className="w-3.5 h-3.5" />
                    AI Pre-Generated Reference Answer
                  </p>
                  <p className="text-xs text-emerald-950 leading-relaxed whitespace-pre-wrap">
                    {qa.reference_answer}
                  </p>
                </div>
              </div>

              {qa.comparison_feedback && (
                <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2">
                  <p className="text-xs font-bold text-slate-800">
                    AI Grading Comparison:{" "}
                    <span className="font-normal text-slate-600">{qa.comparison_feedback}</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(qa.matched_points || []).map((pt, i) => (
                      <span
                        key={`m-${i}`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {pt}
                      </span>
                    ))}
                    {(qa.missing_points || []).map((pt, i) => (
                      <span
                        key={`x-${i}`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold"
                      >
                        Missing: {pt}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
