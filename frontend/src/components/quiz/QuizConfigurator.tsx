import { AlertCircle, Sparkles, ShieldAlert } from "lucide-react";
import type { SkillLevel, StudentProfile, StudyPlan } from "../../types/learning";
import { LevelBadge } from "../ui/LevelBadge";

interface QuizConfiguratorProps {
  profile: StudentProfile;
  studyPlan: StudyPlan | null;
  selectedModule: string;
  onSelectedModuleChange: (mod: string) => void;
  customSubtopic: string;
  onCustomSubtopicChange: (sub: string) => void;
  difficulty: SkillLevel;
  onDifficultyChange: (lvl: SkillLevel) => void;
  questionCount: number;
  onQuestionCountChange: (cnt: number) => void;
  onGenerate: () => void;
  error?: string;
  quizType?: "placement" | "practice";
}

export function QuizConfigurator({
  profile,
  studyPlan,
  selectedModule,
  onSelectedModuleChange,
  customSubtopic,
  onCustomSubtopicChange,
  difficulty,
  onDifficultyChange,
  questionCount,
  onQuestionCountChange,
  onGenerate,
  error,
  quizType = "practice",
}: QuizConfiguratorProps) {
  const isPlacement = quizType === "placement";

  return (
    <section className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 space-y-6 shadow-card relative overflow-hidden">
      <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500" />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          {isPlacement && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200 mb-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
              Official Milestone Assessment (Single Attempt)
            </span>
          )}
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {isPlacement ? "Milestone Placement Assessment" : "Smart Practice Quizzes"}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {isPlacement
              ? `Official verification test for ${selectedModule || profile.topic}. Your score is final and permanently stored.`
              : `Generate targeted practice questions on ${profile.topic} with instant grading and explanations. Unlimited retakes.`}
          </p>
        </div>
        <LevelBadge level={profile.level} size="md" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-1.5">
          <label htmlFor="quiz-module" className="block text-sm font-medium text-slate-700">
            Study Plan Module
          </label>
          <select
            id="quiz-module"
            value={selectedModule}
            onChange={(e) => onSelectedModuleChange(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200/90 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
          >
            <option value="">All Topics in {profile.topic}</option>
            {studyPlan?.modules.map((m) => (
              <option key={m.day} value={m.title}>
                Day {m.day}: {m.title}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="quiz-custom" className="block text-sm font-medium text-slate-700">
            Custom Focus Subtopic <span className="text-slate-400 font-normal">(optional)</span>
          </label>
          <input
            id="quiz-custom"
            type="text"
            value={customSubtopic}
            onChange={(e) => onCustomSubtopicChange(e.target.value)}
            placeholder="e.g., Recursion, Eigenvalues, Flexbox..."
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200/90 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-slate-700">Difficulty Level</span>
          <div className="grid grid-cols-3 gap-2">
            {(["Beginner", "Intermediate", "Advanced"] as SkillLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => onDifficultyChange(lvl)}
                className={`py-2 px-3 text-xs sm:text-sm rounded-xl border transition-all cursor-pointer ${
                  difficulty === lvl
                    ? "bg-indigo-600 border-indigo-600 text-white font-bold shadow-sm"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 font-medium"
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-slate-700">Number of Questions</span>
          <div className="grid grid-cols-3 gap-2">
            {[3, 5, 8].map((count) => (
              <button
                key={count}
                type="button"
                onClick={() => onQuestionCountChange(count)}
                className={`py-2 px-3 text-xs sm:text-sm rounded-xl border transition-all tabular-nums cursor-pointer ${
                  questionCount === count
                    ? "bg-indigo-600 border-indigo-600 text-white font-bold shadow-sm"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 font-medium"
                }`}
              >
                {count} Questions
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2.5 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="button"
        onClick={onGenerate}
        className={`inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-white rounded-xl shadow-sm hover:opacity-95 transition-opacity cursor-pointer ${
          isPlacement
            ? "bg-gradient-to-r from-amber-600 to-indigo-600 hover:from-amber-700 hover:to-indigo-700 shadow-amber-500/20"
            : "bg-gradient-to-r from-indigo-600 to-violet-600"
        }`}
      >
        <Sparkles className="w-4 h-4" aria-hidden="true" />
        <span>{isPlacement ? "Begin Official Placement Assessment" : "Generate Practice Quiz"}</span>
      </button>
    </section>
  );
}
