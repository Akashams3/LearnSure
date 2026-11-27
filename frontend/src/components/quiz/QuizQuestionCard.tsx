import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import type { QuizQuestion } from "../../types/learning";
import { LevelBadge } from "../ui/LevelBadge";
import { normalizeLevel } from "../../services/storage";

interface QuizQuestionCardProps {
  question: QuizQuestion;
  currentIdx: number;
  totalQuestions: number;
  selectedAnswerIndex?: number;
  topic: string;
  difficulty: string;
  onSelectOption: (idx: number) => void;
  onPrevious: () => void;
  onNext: () => void;
  onSubmit: () => void;
}

export function QuizQuestionCard({
  question,
  currentIdx,
  totalQuestions,
  selectedAnswerIndex,
  topic,
  difficulty,
  onSelectOption,
  onPrevious,
  onNext,
  onSubmit,
}: QuizQuestionCardProps) {
  const isLast = currentIdx === totalQuestions - 1;
  const isFirst = currentIdx === 0;

  return (
    <section className="bg-white border-x border-b border-t-4 border-slate-200/90 border-t-indigo-600 rounded-3xl p-7 sm:p-9 space-y-7 shadow-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-indigo-50 border border-indigo-100 font-bold text-indigo-700">
              {topic}
            </span>
            <LevelBadge level={normalizeLevel(question.difficulty || difficulty)} />
            {question.conceptTag && (
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold text-[11px]">
                {question.conceptTag}
              </span>
            )}
          </div>
          <p className="text-[11px] font-bold text-slate-400 mt-2 uppercase tracking-wider">
            Question {currentIdx + 1} of {totalQuestions}
          </p>
        </div>

        {/* Progress indicator */}
        <div className="flex items-center gap-1.5">
          {Array.from({ length: totalQuestions }).map((_, idx) => (
            <span
              key={idx}
              className={`h-2 rounded-full transition-all duration-300 ${
                idx === currentIdx
                  ? "w-7 bg-indigo-600 shadow-2xs"
                  : idx < currentIdx
                  ? "w-2.5 bg-emerald-500"
                  : "w-2.5 bg-slate-200"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Question Text */}
      <div className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 leading-snug">
          {question.question}
        </h2>

        {/* Options */}
        <div className="space-y-3 pt-2">
          {question.options.map((opt, optIdx) => {
            const isSelected = selectedAnswerIndex === optIdx;
            const letter = String.fromCharCode(65 + optIdx);

            return (
              <button
                key={optIdx}
                type="button"
                onClick={() => onSelectOption(optIdx)}
                className={`w-full text-left p-4.5 rounded-2xl border transition-all duration-150 flex items-start gap-4 cursor-pointer ${
                  isSelected
                    ? "border-indigo-600 bg-indigo-50/80 ring-2 ring-indigo-500/20 text-indigo-950 font-semibold shadow-xs"
                    : "border-slate-200 hover:border-slate-300 hover:bg-slate-100/80 text-slate-800 bg-slate-50/60"
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-xl text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                    isSelected
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 border border-slate-200"
                  }`}
                >
                  {letter}
                </span>
                <span className="text-sm leading-relaxed flex-1 pt-0.5">{opt}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between pt-5 border-t border-slate-100">
        <button
          type="button"
          disabled={isFirst}
          onClick={onPrevious}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-900 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Previous</span>
        </button>

        {isLast ? (
          <button
            type="button"
            onClick={onSubmit}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <span>Submit Quiz</span>
            <CheckCircle2 className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center gap-1.5 px-6 py-2.5 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 rounded-xl transition-colors cursor-pointer shadow-xs"
          >
            <span>Next</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </section>
  );
}
