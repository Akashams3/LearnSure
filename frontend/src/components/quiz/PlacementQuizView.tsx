import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Loader2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { generatePlacementQuiz, generateStudyPlan } from "../../services/api";
import { normalizeLevel } from "../../services/storage";
import type {
  GeneratedQuiz,
  OnboardingDraft,
  PlacementResult,
  SkillLevel,
  StudyPlan,
} from "../../types/learning";
import { LevelBadge } from "../ui/LevelBadge";
import { QuizSkeleton } from "../ui/Skeleton";
import { useProctoring } from "../../hooks/useProctoring";
import { ProctoringHeader } from "./ProctoringHeader";
import { ProctoringViolationModal } from "./ProctoringViolationModal";
import { QuizQuestionCard } from "./QuizQuestionCard";

interface PlacementQuizViewProps {
  draft: OnboardingDraft;
  onCompletePlacementAndPlan: (result: PlacementResult, plan: StudyPlan) => void;
  onBack: () => void;
  onNotify: (type: "success" | "error" | "info", title: string, description?: string) => void;
}

export function PlacementQuizView({
  draft,
  onCompletePlacementAndPlan,
  onBack,
  onNotify,
}: PlacementQuizViewProps) {
  const [quiz, setQuiz] = useState<GeneratedQuiz | null>(null);
  const [loadingQuiz, setLoadingQuiz] = useState(true);
  const [quizError, setQuizError] = useState("");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<PlacementResult | null>(null);
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [planError, setPlanError] = useState("");

  const handleSubmitQuiz = useCallback(
    (forcedViolation = false) => {
      if (!quiz) return;
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      const total = quiz.questions.length;
      let score = 0;
      const strongSet = new Set<string>();
      const weakSet = new Set<string>();

      const answersArr: number[] = [];
      quiz.questions.forEach((q, idx) => {
        const chosen = selectedAnswers[idx] ?? -1;
        answersArr.push(chosen);
        if (chosen === q.correctIndex) {
          score += 1;
          strongSet.add(q.conceptTag);
        } else {
          weakSet.add(q.conceptTag);
        }
      });

      const percentage = Math.round((score / total) * 100);
      let assignedLevel: SkillLevel = "Beginner";
      let summary = `You demonstrated foundational awareness in ${draft.topic}. Your study plan will start with clear core principles and guided practice.`;

      if (percentage >= 80) {
        assignedLevel = "Advanced";
        summary = `Strong performance! You already grasp core and intermediate ${draft.topic} concepts, so your study plan will focus on deeper applications and mastery.`;
      } else if (percentage >= 45) {
        assignedLevel = "Intermediate";
        summary = `Solid baseline in ${draft.topic}. Your study plan will briefly reinforce weak spots while accelerating into applied problem-solving.`;
      }

      if (forcedViolation) {
        summary += " [Terminated due to 3 proctoring violations: tab switching or window blur]";
      }

      const placement: PlacementResult = {
        quizTitle: quiz.quizTitle + (forcedViolation ? " (Proctoring Violation Strike)" : ""),
        topic: quiz.topic || draft.topic,
        score,
        total,
        percentage,
        assignedLevel,
        summary,
        strongAreas: Array.from(strongSet),
        weakAreas: Array.from(weakSet),
        completedAt: new Date().toISOString(),
        questions: quiz.questions,
        selectedAnswers: answersArr,
      };

      setResult(placement);
      if (forcedViolation) {
        onNotify(
          "error",
          "Diagnostic Assessment Terminated",
          "Assessment auto-submitted due to 3 proctoring violations."
        );
      }
    },
    [quiz, selectedAnswers, draft.topic, onNotify]
  );

  const {
    isFullscreen,
    violations,
    maxViolations,
    lastViolationMsg,
    violationAlertOpen,
    setViolationAlertOpen,
    requestFullScreen,
    resetProctoring,
  } = useProctoring({
    isActive: Boolean(quiz && !result),
    maxViolations: 3,
    onAutoSubmit: () => handleSubmitQuiz(true),
    onNotify,
  });

  const loadQuiz = useCallback(async () => {
    setLoadingQuiz(true);
    setQuizError("");
    setResult(null);
    setSelectedAnswers({});
    setCurrentIdx(0);
    resetProctoring();

    try {
      const data = await generatePlacementQuiz({
        studentName: draft.name,
        topic: draft.topic,
        goal: draft.goal,
        dailyMinutes: draft.dailyMinutes,
      });
      setQuiz(data);
      setTimeout(() => {
        requestFullScreen();
      }, 300);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not generate placement quiz.";
      setQuizError(msg);
      onNotify("error", "Placement quiz failed to load", msg);
    } finally {
      setLoadingQuiz(false);
    }
  }, [draft.dailyMinutes, draft.goal, draft.name, draft.topic, onNotify, requestFullScreen, resetProctoring]);

  useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  const currentQuestion = quiz?.questions[currentIdx];

  const handleGeneratePlan = async () => {
    if (!result) return;
    setGeneratingPlan(true);
    setPlanError("");
    try {
      const rawPlan = await generateStudyPlan({
        studentName: draft.name,
        topic: draft.topic,
        goal: draft.goal,
        dailyMinutes: draft.dailyMinutes,
        level: result.assignedLevel,
        placementScore: result.percentage,
        weakAreas: result.weakAreas,
      });

      const studyPlan: StudyPlan = {
        planTitle: rawPlan.planTitle,
        summary: rawPlan.summary,
        totalDays: rawPlan.totalDays,
        generatedAt: new Date().toISOString(),
        topic: draft.topic,
        modules: rawPlan.modules.map((m) => ({
          ...m,
          completed: false,
        })),
      };

      onNotify(
        "success",
        "Curriculum Ready",
        `Created a personalized ${studyPlan.modules.length}-day plan calibrated to your ${result.assignedLevel} placement.`
      );
      onCompletePlacementAndPlan(result, studyPlan);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to generate study plan.";
      setPlanError(msg);
      onNotify("error", "Study plan generation failed", msg);
    } finally {
      setGeneratingPlan(false);
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6 py-6 px-4 sm:px-6">
      {/* 1. Loading State */}
      {loadingQuiz && (
        <div className="space-y-4">
          <div className="flex items-center gap-2.5 text-sm font-medium text-indigo-700">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Calibrating diagnostic placement assessment for {draft.topic}...</span>
          </div>
          <QuizSkeleton />
        </div>
      )}

      {/* 2. Error Loading State */}
      {!loadingQuiz && quizError && (
        <div className="bg-white border border-red-200 rounded-2xl p-6 sm:p-8 space-y-4 text-center">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto" aria-hidden="true" />
          <h2 className="text-lg font-bold text-slate-900">Failed to load placement check</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">{quizError}</p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              Back to Details
            </button>
            <button
              type="button"
              onClick={loadQuiz}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. Active Diagnostic Quiz Runner with Proctoring */}
      {!loadingQuiz && quiz && !result && currentQuestion && (
        <div className="space-y-4">
          <ProctoringHeader
            isFullscreen={isFullscreen}
            violations={violations}
            maxViolations={maxViolations}
            onRequestFullScreen={requestFullScreen}
          />

          <QuizQuestionCard
            question={currentQuestion}
            currentIdx={currentIdx}
            totalQuestions={quiz.questions.length}
            selectedAnswerIndex={selectedAnswers[currentIdx]}
            topic={draft.topic}
            difficulty="Diagnostic"
            onSelectOption={(optIdx) =>
              setSelectedAnswers((prev) => ({ ...prev, [currentIdx]: optIdx }))
            }
            onPrevious={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
            onNext={() => setCurrentIdx((prev) => Math.min(quiz.questions.length - 1, prev + 1))}
            onSubmit={() => handleSubmitQuiz(false)}
          />
        </div>
      )}

      {/* 4. Placement Result Card */}
      {!loadingQuiz && result && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center font-bold text-xl">
              <Award className="w-6 h-6" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Diagnostic Assessment Result
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                Placement Level: {result.assignedLevel}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-100">
            <div>
              <p className="text-xs text-slate-500">Diagnostic Score</p>
              <p className="text-base font-bold text-slate-900">
                {result.score} / {result.total} ({result.percentage}%)
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Assigned Level</p>
              <div className="mt-1">
                <LevelBadge level={normalizeLevel(result.assignedLevel)} />
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-xs text-slate-500">Track Topic</p>
              <p className="text-sm font-semibold text-slate-900 truncate">{draft.topic}</p>
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">{result.summary}</p>

          {planError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2.5 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{planError}</span>
            </div>
          )}

          <div className="pt-2">
            <button
              type="button"
              disabled={generatingPlan}
              onClick={handleGeneratePlan}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 rounded-xl shadow-sm transition-opacity disabled:opacity-60 cursor-pointer"
            >
              {generatingPlan ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating Your Custom Study Plan...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate My Personalized Study Plan</span>
                </>
              )}
            </button>
          </div>
        </section>
      )}

      {/* 5. Security Violation Warning Alert Modal */}
      <ProctoringViolationModal
        isOpen={violationAlertOpen}
        violations={violations}
        maxViolations={maxViolations}
        message={lastViolationMsg}
        onAcknowledge={() => {
          setViolationAlertOpen(false);
          requestFullScreen();
        }}
      />
    </div>
  );
}
