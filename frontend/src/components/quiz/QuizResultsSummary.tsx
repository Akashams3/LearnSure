import { Award, Bot, CheckCircle2, RotateCcw, Sparkles, XCircle, Lock, ArrowLeft } from "lucide-react";
import type { QuizAttempt, GeneratedQuiz } from "../../types/learning";

interface QuizResultsSummaryProps {
  quiz: GeneratedQuiz;
  attempt: QuizAttempt;
  onRetake: () => void;
  onAskTutor?: (prompt: string) => void;
  onNextTopic?: () => void;
  onBackToPlan?: () => void;
  actionButtonLabel?: string;
}

export function QuizResultsSummary({
  attempt,
  quiz,
  onRetake,
  onAskTutor,
  onNextTopic,
  onBackToPlan,
  actionButtonLabel = "Configure Another Quiz",
}: QuizResultsSummaryProps) {
  const isMastered = attempt.percentage >= 80;
  const isPlacement = attempt.quizType === "placement";

  const handleReturnToLearning = () => {
    if (onBackToPlan) {
      onBackToPlan();
    } else if (onNextTopic) {
      onNextTopic();
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Dark Executive Score Banner */}
      <section className="bg-gradient-to-br from-[#080D1A] via-[#0F172A] to-indigo-950 text-white border border-indigo-500/30 rounded-3xl p-7 sm:p-9 space-y-6 shadow-xl relative overflow-hidden">
        <div
          className={`absolute top-0 right-0 -mr-16 -mt-16 w-72 h-72 rounded-full blur-3xl pointer-events-none ${
            isMastered ? "bg-emerald-500/20" : "bg-indigo-500/20"
          }`}
        />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4.5">
            <span
              className={`w-18 h-18 rounded-2xl flex items-center justify-center font-extrabold text-2xl shadow-lg tabular-nums border ${
                isMastered
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40"
                  : "bg-indigo-500/20 text-cyan-300 border-indigo-400/40"
              }`}
            >
              {attempt.percentage}%
            </span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  {attempt.score} of {attempt.total} Questions Correct
                </span>
                {isPlacement && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30">
                    <Lock className="w-3 h-3" />
                    Milestone Placement (Score Final)
                  </span>
                )}
                {isMastered && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    <Award className="w-3 h-3" />
                    Mastery Achieved
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white mt-1">
                {attempt.quizTitle}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {isPlacement ? (
              <button
                type="button"
                onClick={handleReturnToLearning}
                className="inline-flex items-center gap-2 px-6 py-3 text-xs sm:text-sm font-extrabold text-white bg-gradient-to-r from-emerald-500 to-cyan-500 hover:opacity-95 rounded-2xl shadow-lg transition-all cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Return to Learning</span>
              </button>
            ) : (
              <>
                {onBackToPlan && (
                  <button
                    type="button"
                    onClick={onBackToPlan}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl transition-all cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Study Plan</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRetake}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl transition-all cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Retake Quiz</span>
                </button>
                {onNextTopic && (
                  <button
                    type="button"
                    onClick={onNextTopic}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white bg-gradient-to-r from-indigo-500 to-cyan-500 hover:opacity-95 rounded-xl shadow-md transition-all cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{actionButtonLabel}</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {attempt.weakAreas && attempt.weakAreas.length > 0 && (
          <div className="relative z-10 p-4 rounded-2xl bg-amber-500/15 border border-amber-400/30 space-y-1.5">
            <p className="text-xs font-bold text-amber-200">
              Recommended Areas for Focused Revision:
            </p>
            <div className="flex flex-wrap gap-2">
              {attempt.weakAreas.map((area) => (
                <span
                  key={area}
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white/10 border border-white/15 text-amber-100"
                >
                  {area}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Question by Question Review */}
      <section className="space-y-4">
        <h3 className="text-base font-extrabold text-slate-900 px-1">
          Detailed Question Explanations
        </h3>
        <div className="space-y-3.5">
          {quiz.questions.map((q, idx) => {
            const userAnswer = attempt.selectedAnswers[idx];
            const isCorrect = userAnswer === q.correctIndex;

            return (
              <div
                key={q.id || idx}
                className={`p-5 rounded-3xl bg-white border shadow-soft transition-all ${
                  isCorrect ? "border-slate-200/90" : "border-rose-200 bg-rose-50/20"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 shrink-0">
                      {isCorrect ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <XCircle className="w-5 h-5 text-rose-500" />
                      )}
                    </span>
                    <div className="space-y-2">
                      <p className="text-sm font-extrabold text-slate-900">
                        {idx + 1}. {q.question}
                      </p>

                      <div className="text-xs space-y-1">
                        <p
                          className={
                            isCorrect ? "text-emerald-700 font-bold" : "text-rose-700 font-semibold"
                          }
                        >
                          Your answer: {q.options[userAnswer] || "Not answered"}
                        </p>
                        {!isCorrect && (
                          <p className="text-emerald-700 font-bold">
                            Correct answer: {q.options[q.correctIndex]}
                          </p>
                        )}
                      </div>

                      {q.explanation && (
                        <div className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-2xl text-xs text-slate-600 leading-relaxed">
                          <span className="font-bold text-slate-800 block mb-0.5">
                            Explanation:
                          </span>
                          {q.explanation}
                        </div>
                      )}
                    </div>
                  </div>

                  {onAskTutor && (
                    <button
                      type="button"
                      onClick={() =>
                        onAskTutor(
                          `Can you help clarify why "${q.options[q.correctIndex]}" is the correct answer for: "${q.question}"?`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors shrink-0 cursor-pointer"
                    >
                      <Bot className="w-3.5 h-3.5" />
                      <span>Ask AI Tutor</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
