import { useState, useEffect, useRef, useCallback } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Code2,
  FileCode2,
  Loader2,
  Maximize2,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { fetchInterviewQuestions, submitProjectInterview } from "../../services/api";
import { useProctoring } from "../../hooks/useProctoring";
import { ProctoringHeader } from "../quiz/ProctoringHeader";
import { ProctoringViolationModal } from "../quiz/ProctoringViolationModal";
import type { InterviewQuestionPrompt } from "../../types/learning";
import type { ProjectSubmissionResult } from "./ProjectSubmissionView";

interface ProjectInterviewViewProps {
  submissionId: string;
  projectTitle: string;
  isFinal?: boolean;
  initialQuestions?: InterviewQuestionPrompt[];
  onComplete: (gradedResult: ProjectSubmissionResult) => void;
  onExit?: () => void;
  onExamActiveChange?: (active: boolean) => void;
  onNotify?: (
    type: "success" | "error" | "info",
    title: string,
    description?: string
  ) => void;
}

export function ProjectInterviewView({
  submissionId,
  projectTitle,
  isFinal = false,
  initialQuestions = [],
  onComplete,
  onExit,
  onExamActiveChange,
  onNotify,
}: ProjectInterviewViewProps) {
  const [questions, setQuestions] = useState<InterviewQuestionPrompt[]>(initialQuestions);
  const [loadingQuestions, setLoadingQuestions] = useState(initialQuestions.length === 0);
  const [loadError, setLoadError] = useState("");
  const [phase, setPhase] = useState<"briefing" | "interview" | "grading">("briefing");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");

  const answersRef = useRef<Record<string, string>>({});
  answersRef.current = answers;

  const submittingRef = useRef(false);
  const violationsRef = useRef(0);
  const stopProctoringRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    if (initialQuestions.length > 0) {
      setQuestions(initialQuestions);
      setLoadingQuestions(false);
      return;
    }
    let active = true;
    setLoadingQuestions(true);
    fetchInterviewQuestions(submissionId)
      .then((res) => {
        if (!active) return;
        setQuestions(res.questions || []);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : "Failed to load interview questions.");
      })
      .finally(() => {
        if (active) setLoadingQuestions(false);
      });
    return () => {
      active = false;
    };
  }, [submissionId, initialQuestions]);

  useEffect(() => {
    const active = phase === "interview" || phase === "grading";
    onExamActiveChange?.(active);
    return () => {
      onExamActiveChange?.(false);
    };
  }, [phase, onExamActiveChange]);

  const submitFinalAnswers = useCallback(
    async (forcedViolation = false, overrideViolations?: number) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      setSubmitError("");
      const capturedViolations =
        typeof overrideViolations === "number" ? overrideViolations : violationsRef.current;

      await stopProctoringRef.current();
      setPhase("grading");

      const currentAnswers = answersRef.current;
      const payload = {
        answers: questions.map((q) => ({
          question_id: q.id,
          student_answer: (currentAnswers[q.id] || "").trim(),
        })),
        proctoring_violations: capturedViolations,
        forced_violation: forcedViolation,
      };

      try {
        const graded: ProjectSubmissionResult = await submitProjectInterview(submissionId, payload);
        onExamActiveChange?.(false);
        onComplete(graded);
      } catch (err) {
        submittingRef.current = false;
        setPhase("interview");
        setSubmitError(
          err instanceof Error ? err.message : "Failed to grade your interview responses."
        );
      }
    },
    [questions, submissionId, onComplete, onExamActiveChange]
  );

  const handleAutoSubmit = useCallback(() => {
    void submitFinalAnswers(true, 3);
  }, [submitFinalAnswers]);

  const {
    isFullscreen,
    violations,
    maxViolations,
    lastViolationMsg,
    violationAlertOpen,
    setViolationAlertOpen,
    requestFullScreen,
    stopProctoring,
  } = useProctoring({
    isActive: phase === "interview",
    maxViolations: 3,
    onAutoSubmit: handleAutoSubmit,
    onNotify,
  });

  stopProctoringRef.current = stopProctoring;
  violationsRef.current = violations;

  const handleStartInterview = async () => {
    await requestFullScreen();
    setPhase("interview");
  };

  const handleAnswerChange = (qid: string, val: string) => {
    setAnswers((prev) => ({ ...prev, [qid]: val }));
  };

  const answeredCount = questions.filter((q) => (answers[q.id] || "").trim().length >= 3).length;
  const currentQuestion = questions[currentIndex];

  if (loadingQuestions) {
    return (
      <div className="max-w-3xl mx-auto py-20 flex flex-col items-center gap-3 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-sm font-bold text-slate-800">Preparing Your Code Defense Interview…</p>
        <p className="text-xs text-slate-500">
          Loading codebase-specific and conceptual questions from your analyzed ZIP.
        </p>
      </div>
    );
  }

  if (loadError || questions.length === 0) {
    return (
      <div className="max-w-xl mx-auto mt-10 bg-white rounded-3xl border border-rose-200 p-8 text-center space-y-4 shadow-card">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-extrabold text-slate-900">Unable to Start Interview</h3>
        <p className="text-xs text-slate-500">
          {loadError || "No verification questions were attached to this submission."}
        </p>
        {onExit && (
          <button
            type="button"
            onClick={onExit}
            className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
          >
            Back to Project Hub
          </button>
        )}
      </div>
    );
  }

  if (phase === "grading") {
    return (
      <div className="max-w-2xl mx-auto py-16">
        <div className="rounded-3xl bg-gradient-to-br from-[#080D1A] via-[#111B33] to-indigo-950 text-white border border-indigo-500/30 p-10 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center mx-auto shadow-lg shadow-indigo-500/30">
            <Loader2 className="w-8 h-8 animate-spin text-white" />
          </div>
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/30 text-[11px] font-extrabold text-cyan-300 uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              AI Grading &amp; Reference Comparison
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight">
              Evaluating Your Project Defense…
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
              Comparing each of your {questions.length} answers against our pre-generated AI
              reference solutions and finalizing your verified scorecard.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left pt-2">
            {[
              "Semantic concept check",
              "Codebase line reasoning",
              "Generating side-by-side scorecard",
            ].map((step) => (
              <div
                key={step}
                className="p-3 rounded-2xl bg-white/5 border border-white/10 text-[11px] font-semibold text-slate-200 flex items-center gap-2"
              >
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shrink-0" />
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (phase === "briefing") {
    const codeQuestionCount = questions.filter(
      (q) => q.question_focus === "codebase_specific" || Boolean(q.file_reference)
    ).length;

    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in duration-200">
        <div className="rounded-3xl bg-gradient-to-br from-[#080D1A] via-[#111B33] to-indigo-950 text-white border border-indigo-500/30 p-7 sm:p-8 shadow-2xl space-y-6">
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
                {isFinal ? "Final Capstone Defense" : "Practice Project Defense"}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-[11px] font-bold text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Code Analysis Complete
              </span>
            </div>
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                Finish Later
              </button>
            )}
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{projectTitle}</h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
              Your ZIP codebase has been analyzed and <strong className="text-white">{questions.length} personalized interview questions</strong>{" "}
              (with AI reference solutions sealed in the evaluation vault) are ready. Complete this{" "}
              <strong className="text-cyan-300">Fullscreen Proctored Defense</strong> to unlock your
              combined code &amp; interview report.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Total Questions
              </p>
              <p className="text-xl font-extrabold text-white mt-1 tabular-nums">
                {questions.length} Questions
              </p>
              <p className="text-[11px] text-slate-300 mt-0.5">2 per verified skill</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Code Line Prompts
              </p>
              <p className="text-xl font-extrabold text-cyan-300 mt-1 tabular-nums">
                {codeQuestionCount} File-Cited
              </p>
              <p className="text-[11px] text-slate-300 mt-0.5">From your uploaded files</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Pass Requirement
              </p>
              <p className="text-xl font-extrabold text-emerald-300 mt-1">50%+ Defense</p>
              <p className="text-[11px] text-slate-300 mt-0.5">Alongside 60%+ alignment</p>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-950/60 border border-slate-700/80 p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300">
              <ShieldCheck className="w-4 h-4" />
              Proctoring Supervision Rules
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-300">
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                <span>Full Screen Mode locks automatically when you begin.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                <span>Tab switches, window blur, or Esc trigger security warnings.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                <span>Reaching {maxViolations} violations auto-submits your answers immediately.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                <span>After grading, see your answers compared side-by-side with AI answers.</span>
              </li>
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleStartInterview}
              className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-500 via-indigo-600 to-cyan-600 text-white text-sm font-extrabold shadow-lg shadow-indigo-500/30 hover:brightness-110 transition-all cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
              <span>Enter Fullscreen &amp; Start Proctored Interview</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-10">
      <ProctoringHeader
        isFullscreen={isFullscreen}
        violations={violations}
        maxViolations={maxViolations}
        onRequestFullScreen={requestFullScreen}
      />

      <ProctoringViolationModal
        isOpen={violationAlertOpen}
        violations={violations}
        maxViolations={maxViolations}
        message={lastViolationMsg}
        onAcknowledge={() => {
          setViolationAlertOpen(false);
          void requestFullScreen();
        }}
      />

      {/* Question Progress Strip */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
            Proctored Project Defense · {projectTitle}
          </p>
          <p className="text-sm font-extrabold text-slate-900 mt-0.5">
            Question {currentIndex + 1} of {questions.length}{" "}
            <span className="text-xs font-semibold text-slate-500 ml-2">
              ({answeredCount}/{questions.length} answered)
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {questions.map((q, idx) => {
            const isCurrent = idx === currentIndex;
            const isAnswered = (answers[q.id] || "").trim().length >= 3;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`w-8 h-8 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                  isCurrent
                    ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                    : isAnswered
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Question Workspace */}
      {currentQuestion && (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-card overflow-hidden">
          <div className="p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-extrabold">
                  {currentQuestion.skill_name}
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                    currentQuestion.question_focus === "codebase_specific" ||
                    currentQuestion.file_reference
                      ? "bg-cyan-50 text-cyan-800 border-cyan-200"
                      : "bg-violet-50 text-violet-800 border-violet-200"
                  }`}
                >
                  {currentQuestion.question_focus === "codebase_specific" ||
                  currentQuestion.file_reference
                    ? "Codebase Line-Specific"
                    : "Conceptual Understanding"}
                </span>
              </div>

              {currentQuestion.file_reference && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-900 text-cyan-300 text-xs font-mono font-semibold">
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>
                    {currentQuestion.file_reference}
                    {currentQuestion.line_reference
                      ? ` · L${currentQuestion.line_reference.replace(/^L/i, "")}`
                      : ""}
                  </span>
                </span>
              )}
            </div>

            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
              {currentQuestion.question_text}
            </h2>

            {currentQuestion.code_snippet && (
              <div className="rounded-2xl overflow-hidden border border-slate-800 bg-[#0B1120] shadow-inner">
                <div className="px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-300">
                  <span className="flex items-center gap-2">
                    <Code2 className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{currentQuestion.file_reference || "Submitted Source File"}</span>
                  </span>
                  {currentQuestion.line_reference && (
                    <span className="text-cyan-300 font-bold">
                      Lines {currentQuestion.line_reference}
                    </span>
                  )}
                </div>
                <pre className="p-4 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed max-h-64">
                  <code>{currentQuestion.code_snippet}</code>
                </pre>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Your Technical Explanation
                </label>
                <span className="text-[11px] font-semibold text-slate-400">
                  {(answers[currentQuestion.id] || "").length} chars
                </span>
              </div>
              <textarea
                rows={6}
                value={answers[currentQuestion.id] || ""}
                onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                placeholder="Explain your architectural reasoning, how this implementation handles inputs/edge cases, and why you structured these lines this way..."
                className="w-full p-4 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm text-slate-800 leading-relaxed resize-y"
              />
            </div>

            {submitError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}
          </div>

          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            <div className="flex items-center gap-3">
              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
                >
                  <span>Next Question</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void submitFinalAnswers(false)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs sm:text-sm font-extrabold shadow-md hover:brightness-110 transition-all cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Submit Interview &amp; Unlock Report</span>
                </button>
              )}

              {currentIndex < questions.length - 1 && answeredCount === questions.length && (
                <button
                  type="button"
                  onClick={() => void submitFinalAnswers(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Finish &amp; Grade All</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
