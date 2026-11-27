import { useState } from "react";
import {
  Award,
  Bot,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Clock,
  Lock,
  BookOpen,
} from "lucide-react";
import type { QuizAttempt, SkillLevel, StudyModule } from "../../types/learning";
import { PlacementConfirmModal } from "../quiz/PlacementConfirmModal";

const difficultyTone: Record<SkillLevel, string> = {
  Beginner: "text-emerald-700",
  Intermediate: "text-indigo-700",
  Advanced: "text-violet-700",
};

interface StudyModuleCardProps {
  module: StudyModule;
  isCurrent: boolean;
  quizAttempts?: QuizAttempt[];
  onToggleComplete: (day: number) => void;
  onVerifyModule: (module: StudyModule) => void;
  onStartModuleTutor: (module: StudyModule) => void;
  onQuizModule: (moduleTitle: string, day?: number, quizType?: "placement" | "practice") => void;
}

export function StudyModuleCard({
  module: mod,
  isCurrent,
  quizAttempts = [],
  onToggleComplete,
  onVerifyModule,
  onStartModuleTutor,
  onQuizModule,
}: StudyModuleCardProps) {
  const [showPlacementConfirm, setShowPlacementConfirm] = useState(false);

  // Check specifically if student has completed the official PLACEMENT quiz for THIS part/day
  const matchingPlacementAttempt = quizAttempts.find((q) => {
    if (q.quizType !== "placement") return false;
    if (q.moduleDay === mod.day) return true;
    const modTitle = mod.title.toLowerCase();
    const qTopic = q.topic.toLowerCase();
    const qTitle = q.quizTitle.toLowerCase();
    const dayTag = `day ${mod.day}`;
    if (qTopic.includes(dayTag) || qTitle.includes(dayTag)) return true;
    if (qTopic.includes(modTitle) || modTitle.includes(qTopic)) return true;
    if (qTitle.includes(modTitle) || modTitle.includes(qTitle)) return true;
    return false;
  });

  const isPlacementCompleted = Boolean(matchingPlacementAttempt);

  return (
    <>
      <article
        className={`rounded-3xl p-5 sm:p-6 border transition-all duration-200 relative overflow-hidden ${
          isCurrent
            ? "border-2 border-indigo-500 ring-4 ring-indigo-500/12 shadow-card bg-white"
            : mod.completed
            ? "border-emerald-200/80 bg-emerald-50/30 shadow-soft"
            : "border-slate-200/90 bg-white hover:border-slate-300 shadow-soft hover:shadow-card"
        }`}
      >
        {isCurrent && (
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500" />
        )}
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="flex items-start gap-4 flex-1 min-w-0">
            {/* Completion Checkbox */}
            <button
              type="button"
              onClick={() => {
                if (mod.completed) {
                  onToggleComplete(mod.day);
                } else {
                  onVerifyModule(mod);
                }
              }}
              className="mt-0.5 shrink-0 text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
              aria-label={
                mod.completed
                  ? `Mark Day ${mod.day} incomplete`
                  : `Mark Day ${mod.day} complete`
              }
            >
              {mod.completed ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              ) : (
                <Circle
                  className={`w-6 h-6 transition-colors ${
                    !isPlacementCompleted
                      ? "text-slate-300 hover:text-amber-500"
                      : "text-slate-400 hover:text-emerald-500"
                  }`}
                />
              )}
            </button>

            <div className="space-y-3 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider tabular-nums ${
                    mod.completed
                      ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                      : isCurrent
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "bg-slate-100 text-slate-700 border border-slate-200"
                  }`}
                >
                  Day {mod.day}
                </span>

                <span className={`font-semibold ${difficultyTone[mod.difficulty]}`}>
                  {mod.difficulty}
                </span>

                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500 tabular-nums font-medium">
                  <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  {mod.estimatedMinutes} min
                </span>

                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span
                  className={`font-semibold ${
                    mod.completed
                      ? "text-emerald-700"
                      : isCurrent
                      ? "text-indigo-700 font-bold"
                      : "text-slate-500"
                  }`}
                >
                  {mod.completed ? "✓ Completed" : isCurrent ? "Active Milestone" : "Upcoming"}
                </span>

                {/* Milestone Assessment Status Badge */}
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border transition-colors ${
                    isPlacementCompleted
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-amber-50 text-amber-800 border-amber-200"
                  }`}
                >
                  {isPlacementCompleted
                    ? `✓ Day ${mod.day} Assessment: ${matchingPlacementAttempt?.percentage}% (Final Score)`
                    : `Milestone Placement Required for Day ${mod.day}`}
                </span>
              </div>

              <h2
                className={`text-lg font-bold tracking-tight ${
                  mod.completed ? "text-slate-500 line-through" : "text-slate-900"
                }`}
              >
                {mod.title}
              </h2>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{mod.description}</p>

              {mod.keyConcepts && mod.keyConcepts.length > 0 && (
                <div className="pt-1 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                    Concepts:
                  </span>
                  {mod.keyConcepts.map((concept) => (
                    <span
                      key={concept}
                      className="px-2.5 py-0.5 rounded-lg text-[11px] font-medium bg-slate-100/80 text-slate-700 border border-slate-200/60"
                    >
                      {concept}
                    </span>
                  ))}
                </div>
              )}

              {mod.practiceGoal && (
                <p className="text-xs text-slate-600 pt-0.5">
                  <span className="font-bold text-slate-800">Daily Milestone Goal:</span>{" "}
                  {mod.practiceGoal}
                </p>
              )}
            </div>
          </div>

          {/* Module Actions */}
          <div className="flex flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0 pl-10 lg:pl-0">
            <button
              type="button"
              onClick={() => onStartModuleTutor(mod)}
              className={`flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all whitespace-nowrap cursor-pointer shadow-xs ${
                isCurrent
                  ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:opacity-95 shadow-sm"
                  : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
              }`}
            >
              <Bot className="w-4 h-4" aria-hidden="true" />
              <span>AI Tutor</span>
            </button>

            {/* Practice Quiz (Unlimited) */}
            <button
              type="button"
              onClick={() => onQuizModule(mod.title, mod.day, "practice")}
              className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100 shadow-2xs"
              title="Practice this topic anytime without affecting your official milestone score"
            >
              <BookOpen className="w-4 h-4 text-slate-500" aria-hidden="true" />
              <span>Practice Quiz</span>
            </button>

            {/* Milestone Placement Assessment (One-Time) */}
            {isPlacementCompleted ? (
              <span
                className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap bg-emerald-50 text-emerald-800 border border-emerald-200 select-none shadow-2xs"
                title="This official placement assessment has been completed. Score is final and cannot be retaken."
              >
                <Lock className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span>Placement Final: {matchingPlacementAttempt?.percentage}%</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setShowPlacementConfirm(true)}
                className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all whitespace-nowrap cursor-pointer bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white shadow-xs"
                title="Required to complete this milestone. Cannot be retaken once submitted."
              >
                <Award className="w-4 h-4 text-white" aria-hidden="true" />
                <span>Take Milestone Placement</span>
              </button>
            )}
          </div>
        </div>
      </article>

      {/* Confirmation Modal before starting placement assessment */}
      <PlacementConfirmModal
        isOpen={showPlacementConfirm}
        title={`Day ${mod.day} Milestone Assessment`}
        topic={mod.title}
        moduleDay={mod.day}
        onConfirm={() => {
          setShowPlacementConfirm(false);
          onQuizModule(mod.title, mod.day, "placement");
        }}
        onCancel={() => setShowPlacementConfirm(false)}
        onPracticeInstead={() => {
          setShowPlacementConfirm(false);
          onQuizModule(mod.title, mod.day, "practice");
        }}
      />
    </>
  );
}
