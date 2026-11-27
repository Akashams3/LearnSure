import { useEffect, useState, useCallback, useRef } from "react";
import { AlertCircle, Loader2, RotateCcw, ShieldAlert } from "lucide-react";
import { generatePracticeQuiz } from "../../services/api";
import { normalizeLevel } from "../../services/storage";
import type {
  GeneratedQuiz,
  QuizAttempt,
  SkillLevel,
  StudentProfile,
  StudyPlan,
} from "../../types/learning";
import { QuizSkeleton } from "../ui/Skeleton";
import { useProctoring } from "../../hooks/useProctoring";
import { ProctoringHeader } from "./ProctoringHeader";
import { ProctoringViolationModal } from "./ProctoringViolationModal";
import { QuizConfigurator } from "./QuizConfigurator";
import { QuizQuestionCard } from "./QuizQuestionCard";
import { QuizResultsSummary } from "./QuizResultsSummary";

interface PracticeQuizViewProps {
  profile: StudentProfile;
  studyPlan: StudyPlan | null;
  initialFocusTopic?: string | null;
  initialFocusDay?: number | null;
  initialFocusType?: "placement" | "practice";
  onSaveAttempt: (attempt: QuizAttempt) => void;
  onAskTutor: (topicPrompt: string) => void;
  onNotify: (type: "success" | "error" | "info", title: string, description?: string) => void;
  onExamActiveChange?: (active: boolean) => void;
  onBackToPlan?: () => void;
}

export function PracticeQuizView({
  profile,
  studyPlan,
  initialFocusTopic,
  initialFocusDay,
  initialFocusType = "practice",
  onSaveAttempt,
  onAskTutor,
  onNotify,
  onExamActiveChange,
  onBackToPlan,
}: PracticeQuizViewProps) {
  const [quizType, setQuizType] = useState<"placement" | "practice">(initialFocusType);
  const [selectedModule, setSelectedModule] = useState(initialFocusTopic || "");
  const [customSubtopic, setCustomSubtopic] = useState("");
  const [difficulty, setDifficulty] = useState<SkillLevel>(profile.level);
  const [questionCount, setQuestionCount] = useState<number>(5);

  const [quiz, setQuiz] = useState<GeneratedQuiz | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submittedAttempt, setSubmittedAttempt] = useState<QuizAttempt | null>(null);
  const hasAutoStarted = useRef(false);

  const isPlacement = quizType === "placement";

  useEffect(() => {
    if (initialFocusTopic) {
      setSelectedModule(initialFocusTopic);
    }
  }, [initialFocusTopic]);

  useEffect(() => {
    if (initialFocusType) {
      setQuizType(initialFocusType);
    }
  }, [initialFocusType]);

  // Sync proctored exam status with AppShell
  useEffect(() => {
    const isExamActive = Boolean(quiz && !submittedAttempt);
    if (onExamActiveChange) {
      onExamActiveChange(isExamActive);
    }
    return () => {
      if (onExamActiveChange) {
        onExamActiveChange(false);
      }
    };
  }, [quiz, submittedAttempt, onExamActiveChange]);

  const handleSubmit = useCallback(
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
        const ans = selectedAnswers[idx] ?? -1;
        answersArr.push(ans);
        if (ans === q.correctIndex) {
          score += 1;
          strongSet.add(q.conceptTag);
        } else {
          weakSet.add(q.conceptTag);
        }
      });

      let parsedDay: number | undefined = initialFocusDay ?? undefined;
      if (!parsedDay && selectedModule) {
        const match = selectedModule.match(/(?:day|part)\s*(\d+)/i);
        if (match) parsedDay = parseInt(match[1], 10);
      }

      const percentage = Math.round((score / total) * 100);
      const isPlacement = quizType === "placement";
      const displayTitle = isPlacement
        ? `${selectedModule || profile.topic} Official Milestone Assessment`
        : quiz.quizTitle;

      const attempt: QuizAttempt = {
        id: `quiz-${Date.now()}`,
        quizTitle:
          displayTitle +
          (forcedViolation ? " [Flagged: Strict Proctoring Violation Auto-Submit]" : ""),
        quizType: quizType,
        topic: selectedModule || customSubtopic.trim() || profile.topic,
        difficulty: normalizeLevel(quiz.difficulty || difficulty),
        score,
        total,
        percentage,
        completedAt: new Date().toISOString(),
        strongAreas: Array.from(strongSet),
        weakAreas: Array.from(weakSet),
        questions: quiz.questions,
        selectedAnswers: answersArr,
        moduleDay: parsedDay,
      };

      setSubmittedAttempt(attempt);
      onSaveAttempt(attempt);

      if (forcedViolation) {
        onNotify("error", "Quiz Terminated", "Quiz auto-submitted due to 3 proctoring violations.");
      } else {
        onNotify("success", `Quiz scored ${percentage}%`, `${score} out of ${total} questions correct.`);
      }
    },
    [
      quiz,
      selectedAnswers,
      selectedModule,
      customSubtopic,
      profile.topic,
      difficulty,
      initialFocusDay,
      quizType,
      onSaveAttempt,
      onNotify,
    ]
  );

  // Modular proctoring hook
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
    isActive: Boolean(quiz && !submittedAttempt),
    maxViolations: 3,
    onAutoSubmit: () => handleSubmit(true),
    onNotify,
  });

  const handleGenerateQuiz = useCallback(async () => {
    const focus = (customSubtopic.trim() || selectedModule || initialFocusTopic || "").trim();
    setLoading(true);
    setError("");
    setSubmittedAttempt(null);
    setSelectedAnswers({});
    setCurrentIdx(0);
    resetProctoring();

    try {
      const data = await generatePracticeQuiz({
        topic: profile.topic,
        level: difficulty,
        focusModule: focus || undefined,
        questionCount: isPlacement ? 5 : questionCount,
      });
      data.quizType = quizType;
      setQuiz(data);
      setTimeout(() => {
        requestFullScreen();
      }, 300);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to generate assessment questions.";
      setError(msg);
      onNotify("error", isPlacement ? "Official Assessment generation failed" : "Quiz generation failed", msg);
    } finally {
      setLoading(false);
    }
  }, [
    customSubtopic,
    selectedModule,
    initialFocusTopic,
    profile.topic,
    difficulty,
    isPlacement,
    questionCount,
    quizType,
    resetProctoring,
    requestFullScreen,
    onNotify,
  ]);

  // Auto-start official milestone placement assessment immediately upon mount
  useEffect(() => {
    if (isPlacement && !quiz && !loading && !submittedAttempt && !hasAutoStarted.current) {
      hasAutoStarted.current = true;
      handleGenerateQuiz();
    }
  }, [isPlacement, quiz, loading, submittedAttempt, handleGenerateQuiz]);

  const handleRetakeSameQuiz = () => {
    setSubmittedAttempt(null);
    setSelectedAnswers({});
    setCurrentIdx(0);
    resetProctoring();
    setTimeout(() => {
      requestFullScreen();
    }, 200);
  };

  const currentQuestion = quiz?.questions[currentIdx];

  return (
    <div className="space-y-6">
      {/* 1. Official Assessment Error Card (No day-switching allowed, locked to current milestone) */}
      {!quiz && !loading && isPlacement && error && (
        <section className="bg-white border border-rose-200 rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs">
          <div className="flex items-center gap-3 text-rose-700">
            <span className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center font-bold text-xl shrink-0">
              <AlertCircle className="w-6 h-6" />
            </span>
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200 mb-1">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
                Official Milestone Assessment (Locked)
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {selectedModule || profile.topic}
              </h2>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-900 text-xs sm:text-sm space-y-1">
            <p className="font-semibold">Unable to generate assessment questions from AI:</p>
            <p className="text-xs text-rose-700 leading-relaxed font-mono">{error}</p>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleGenerateQuiz}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry Milestone Assessment</span>
            </button>
            {onBackToPlan && (
              <button
                type="button"
                onClick={onBackToPlan}
                className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                Return to Study Plan
              </button>
            )}
          </div>
        </section>
      )}

      {/* 2. Practice Quiz Configurator Card (Only rendered for practice quizzes, NEVER for milestone placement!) */}
      {!quiz && !loading && !isPlacement && (
        <QuizConfigurator
          profile={profile}
          studyPlan={studyPlan}
          selectedModule={selectedModule}
          onSelectedModuleChange={setSelectedModule}
          customSubtopic={customSubtopic}
          onCustomSubtopicChange={setCustomSubtopic}
          difficulty={difficulty}
          onDifficultyChange={setDifficulty}
          questionCount={questionCount}
          onQuestionCountChange={setQuestionCount}
          onGenerate={handleGenerateQuiz}
          error={error}
          quizType={quizType}
        />
      )}

      {/* 3. Loading State */}
      {loading && (
        <div className="space-y-4">
          <div
            className={`flex items-center gap-2.5 text-sm font-semibold p-4 rounded-xl border ${
              isPlacement
                ? "text-amber-800 bg-amber-50 border-amber-200"
                : "text-indigo-700 bg-indigo-50 border-indigo-200"
            }`}
          >
            <Loader2 className="w-5 h-5 animate-spin text-amber-600 shrink-0" aria-hidden="true" />
            <span>
              {isPlacement
                ? `Crafting 5 official milestone questions for ${selectedModule || profile.topic}...`
                : `Crafting ${questionCount} practice questions at ${difficulty} level...`}
            </span>
          </div>
          <QuizSkeleton />
        </div>
      )}

      {/* 4. Active Proctored Quiz Runner */}
      {!loading && quiz && !submittedAttempt && currentQuestion && (
        <div className="w-full max-w-4xl mx-auto space-y-4 py-6 px-4 sm:px-6">
          {isPlacement && (
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-xs text-amber-900 font-semibold shadow-2xs">
              <span className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                <span>
                  Official Milestone Assessment: <strong>{selectedModule || profile.topic}</strong>
                </span>
              </span>
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider bg-amber-200/80 text-amber-900 px-2.5 py-0.5 rounded-md">
                One-Time Attempt · Score is Final
              </span>
            </div>
          )}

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
            topic={quiz.topic}
            difficulty={quiz.difficulty || difficulty}
            onSelectOption={(optIdx) =>
              setSelectedAnswers((prev) => ({ ...prev, [currentIdx]: optIdx }))
            }
            onPrevious={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
            onNext={() => setCurrentIdx((prev) => Math.min(quiz.questions.length - 1, prev + 1))}
            onSubmit={() => handleSubmit(false)}
          />
        </div>
      )}

      {/* 4. Quiz Results & Explanations */}
      {!loading && quiz && submittedAttempt && (
        <QuizResultsSummary
          quiz={quiz}
          attempt={submittedAttempt}
          onRetake={handleRetakeSameQuiz}
          onAskTutor={onAskTutor}
          onBackToPlan={onBackToPlan}
          onNextTopic={
            isPlacement
              ? () => {
                  if (onBackToPlan) onBackToPlan();
                }
              : () => {
                  setQuiz(null);
                  setSubmittedAttempt(null);
                }
          }
          actionButtonLabel="Configure Another Quiz"
        />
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
