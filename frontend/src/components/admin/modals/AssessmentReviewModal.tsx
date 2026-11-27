import { useState, useEffect } from "react";
import {
  X,
  CheckCircle2,
  XCircle,
  Award,
  BookOpen,
  Calendar,
  User,
  Sparkles,
  HelpCircle,
  Loader2,
  FileText,
} from "lucide-react";
import {
  fetchAdminAssessmentDetail,
  type AdminAssessmentDetail,
} from "../../../services/api";

interface AssessmentReviewModalProps {
  assessmentType: "placement" | "practice";
  assessmentId: string;
  onClose: () => void;
}

export function AssessmentReviewModal({
  assessmentType,
  assessmentId,
  onClose,
}: AssessmentReviewModalProps) {
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<AdminAssessmentDetail | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError("");

    fetchAdminAssessmentDetail(assessmentType, assessmentId)
      .then((data) => {
        if (mounted) {
          setDetail(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(err.message || "Failed to load assessment review details.");
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [assessmentType, assessmentId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 to-white">
          <div className="flex items-center gap-3">
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-xs ${
                assessmentType === "placement"
                  ? "bg-purple-100 text-purple-700 border border-purple-200"
                  : "bg-indigo-100 text-indigo-700 border border-indigo-200"
              }`}
            >
              {assessmentType === "placement" ? (
                <Award className="w-5 h-5" />
              ) : (
                <FileText className="w-5 h-5" />
              )}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-lg">
                  {detail?.title || "Assessment Audit & Review"}
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                    assessmentType === "placement"
                      ? "bg-purple-50 text-purple-700 border border-purple-200"
                      : "bg-indigo-50 text-indigo-700 border border-indigo-200"
                  }`}
                >
                  {assessmentType === "placement"
                    ? (detail?.title?.toLowerCase().includes("milestone") ? "Milestone Assessment" : "Diagnostic Placement")
                    : "Practice Quiz"}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Exact question-by-question audit log: questions asked, options, student choice, and explanations.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50/50">
          {loading && (
            <div className="py-20 flex flex-col items-center justify-center text-slate-500 space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
              <p className="text-sm font-medium">Retrieving student answers and audit details from database...</p>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              <p className="font-semibold">Error Loading Assessment Details</p>
              <p className="mt-1">{error}</p>
            </div>
          )}

          {!loading && !error && detail && (
            <>
              {/* Student & Score Summary Strip */}
              <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <User className="w-3.5 h-3.5" /> Student Name
                  </span>
                  <p className="font-bold text-slate-900 text-sm">{detail.studentName}</p>
                  <p className="text-xs text-slate-500">{detail.studentEmail}</p>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5" /> Topic &amp; Level
                  </span>
                  <p className="font-bold text-slate-900 text-sm">{detail.topic}</p>
                  <span className="inline-block px-2 py-0.5 text-xs font-bold rounded bg-slate-100 text-slate-700 border border-slate-200">
                    {detail.assignedLevel || detail.difficulty}
                  </span>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Award className="w-3.5 h-3.5" /> Score / Accuracy
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-extrabold text-slate-900">
                      {detail.score} / {detail.total}
                    </span>
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        detail.percentage >= 80
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : detail.percentage >= 50
                          ? "bg-blue-50 text-blue-700 border border-blue-200"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}
                    >
                      {detail.percentage}%
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> Completed Date
                  </span>
                  <p className="font-medium text-slate-700 text-xs">
                    {detail.completedAt
                      ? new Date(detail.completedAt).toLocaleString(undefined, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })
                      : "Recently Completed"}
                  </p>
                </div>
              </div>

              {/* Summary / Strengths / Growth Areas */}
              <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  Evaluation Overview
                </h4>
                {detail.summary && (
                  <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                    {detail.summary}
                  </p>
                )}

                <div className="flex flex-wrap gap-4 pt-1">
                  {detail.strongAreas && detail.strongAreas.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                        Demonstrated Strengths
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {detail.strongAreas.map((area, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 text-xs font-medium bg-emerald-50 text-emerald-700 rounded-md border border-emerald-200"
                          >
                            ✓ {area}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {detail.weakAreas && detail.weakAreas.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600">
                        Reinforcement Areas
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {detail.weakAreas.map((area, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 text-xs font-medium bg-amber-50 text-amber-700 rounded-md border border-amber-200"
                          >
                            ! {area}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Question-by-Question Breakdown */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-indigo-600" />
                    Question-by-Question Audit ({detail.reviewBreakdown?.length || 0} Questions)
                  </h4>
                  <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
                    <span className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Student Correct
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Student Incorrect
                    </span>
                  </div>
                </div>

                {detail.reviewBreakdown && detail.reviewBreakdown.length > 0 ? (
                  detail.reviewBreakdown.map((item, idx) => {
                    const letters = ["A", "B", "C", "D"];
                    return (
                      <div
                        key={item.question_id || idx}
                        className={`bg-white rounded-xl p-5 border shadow-xs transition-all ${
                          item.is_correct
                            ? "border-emerald-200/80 bg-gradient-to-b from-white to-emerald-50/20"
                            : "border-rose-200/80 bg-gradient-to-b from-white to-rose-50/20"
                        }`}
                      >
                        {/* Question Header */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <span
                              className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                                item.is_correct
                                  ? "bg-emerald-100 text-emerald-700 border border-emerald-300"
                                  : "bg-rose-100 text-rose-700 border border-rose-300"
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <div>
                              <p className="font-semibold text-slate-900 text-sm leading-snug">
                                {item.question}
                              </p>
                              {item.concept_tag && (
                                <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-bold bg-slate-100 text-slate-600 rounded border border-slate-200">
                                  {item.concept_tag}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="shrink-0 flex items-center gap-1.5">
                            {item.is_correct ? (
                              <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                Correct
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                <XCircle className="w-3.5 h-3.5 text-rose-600" />
                                Incorrect
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Options List */}
                        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-2">
                          {item.options.map((opt, optIdx) => {
                            const isChosenByStudent = optIdx === item.student_answer_index;
                            const isCorrectAnswer = optIdx === item.correct_answer_index;

                            let optStyle =
                              "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100/70";

                            if (isCorrectAnswer && isChosenByStudent) {
                              optStyle =
                                "bg-emerald-50 border-emerald-400 text-emerald-900 font-medium ring-1 ring-emerald-300";
                            } else if (isChosenByStudent && !isCorrectAnswer) {
                              optStyle =
                                "bg-rose-50 border-rose-400 text-rose-900 font-medium ring-1 ring-rose-300";
                            } else if (isCorrectAnswer) {
                              optStyle =
                                "bg-emerald-50/50 border-emerald-300 text-emerald-800 border-dashed";
                            }

                            return (
                              <div
                                key={optIdx}
                                className={`p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 transition-all ${optStyle}`}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-[11px] text-slate-500 w-4">
                                    {letters[optIdx] || optIdx + 1}.
                                  </span>
                                  <span>{opt}</span>
                                </div>

                                <div className="shrink-0 flex items-center gap-1">
                                  {isChosenByStudent && (
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                        item.is_correct
                                          ? "bg-emerald-200 text-emerald-800"
                                          : "bg-rose-200 text-rose-800"
                                      }`}
                                    >
                                      Student Selected
                                    </span>
                                  )}
                                  {isCorrectAnswer && !isChosenByStudent && (
                                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                                      Correct Key
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Explanation Note */}
                        {item.explanation && (
                          <div className="mt-3 p-3 bg-indigo-50/50 rounded-lg border border-indigo-100 text-xs text-indigo-950 flex items-start gap-2">
                            <span className="font-bold text-indigo-700 shrink-0">Rationale:</span>
                            <span>{item.explanation}</span>
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-500">
                    <p className="text-sm">No itemized breakdown recorded for this submission.</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-white flex items-center justify-between">
          <p className="text-xs text-slate-500 font-medium">
            Assessment ID: <span className="font-mono text-slate-700">{assessmentId}</span>
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
          >
            Close Review
          </button>
        </div>
      </div>
    </div>
  );
}
