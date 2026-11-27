import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  BookOpen,
  ClipboardCheck,
  X,
  Award,
  FileCheck,
  Lock,
} from "lucide-react";
import type { QuizAttempt, StudyModule } from "../../types/learning";
import { PlacementConfirmModal } from "../quiz/PlacementConfirmModal";

interface TaskVerificationModalProps {
  module: StudyModule | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirmComplete: (module: StudyModule, reflection: string) => void;
  onGoToStudy: (module: StudyModule) => void;
  quizAttempts?: QuizAttempt[];
  onTakeQuiz?: (module: StudyModule, day?: number) => void;
}

export function TaskVerificationModal({
  module,
  isOpen,
  onClose,
  onConfirmComplete,
  onGoToStudy,
  quizAttempts = [],
  onTakeQuiz,
}: TaskVerificationModalProps) {
  const [reflection, setReflection] = useState("");
  const [decl1, setDecl1] = useState(false);
  const [decl2, setDecl2] = useState(false);
  const [error, setError] = useState("");
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  if (!isOpen || !module) return null;

  // Check specifically if student has completed the official PLACEMENT quiz for THIS part/day
  const matchingPlacementAttempt = quizAttempts.find((q) => {
    if (q.quizType !== "placement") return false;
    if (q.moduleDay === module.day) return true;
    const modTitle = module.title.toLowerCase();
    const qTopic = q.topic.toLowerCase();
    const qTitle = q.quizTitle.toLowerCase();
    const dayTag = `day ${module.day}`;
    if (qTopic.includes(dayTag) || qTitle.includes(dayTag)) return true;
    if (qTopic.includes(modTitle) || modTitle.includes(qTopic)) return true;
    if (qTitle.includes(modTitle) || modTitle.includes(qTitle)) return true;
    return false;
  });

  const matchingPracticeAttempts = quizAttempts.filter((q) => {
    if (q.quizType === "placement") return false;
    if (q.moduleDay === module.day) return true;
    const modTitle = module.title.toLowerCase();
    const qTopic = q.topic.toLowerCase();
    const qTitle = q.quizTitle.toLowerCase();
    const dayTag = `day ${module.day}`;
    return (
      qTopic.includes(dayTag) ||
      qTitle.includes(dayTag) ||
      qTopic.includes(modTitle) ||
      modTitle.includes(qTopic)
    );
  });

  const hasAttendedPlacement = Boolean(matchingPlacementAttempt);
  const isStarted = Boolean(module.hasStarted) || hasAttendedPlacement || matchingPracticeAttempts.length > 0;

  const handleVerify = () => {
    if (!hasAttendedPlacement) {
      setError(`You must take and submit the official Milestone Placement Assessment for Day ${module.day} before you can strike it out.`);
      return;
    }
    if (!decl1 || !decl2) {
      setError("Please check both honor declarations to confirm you completed this module honestly.");
      return;
    }
    setError("");
    onConfirmComplete(module, reflection);
    setReflection("");
    setDecl1(false);
    setDecl2(false);
  };

  const getHeaderIcon = () => {
    if (!hasAttendedPlacement) return <ClipboardCheck className="w-5 h-5" />;
    return <FileCheck className="w-5 h-5" />;
  };

  const getHeaderIconBg = () => {
    if (!hasAttendedPlacement) return "bg-amber-50 text-amber-600";
    return "bg-indigo-50 text-indigo-600";
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
        <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          {/* Header */}
          <div className="p-5 sm:p-6 border-b border-slate-100 flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${getHeaderIconBg()}`}
              >
                {getHeaderIcon()}
              </span>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  {!hasAttendedPlacement
                    ? `Day ${module.day} Placement Required`
                    : `Integrity Declaration: Day ${module.day}`}
                </h2>
                <p className="text-xs text-slate-500">
                  {!hasAttendedPlacement
                    ? `Official placement assessment required to complete Day ${module.day}`
                    : "Declare your learning integrity to strike out this milestone"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-900">{module.title}</p>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold rounded-md ${
                      isStarted
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-slate-100 text-slate-600 border border-slate-200"
                    }`}
                  >
                    {isStarted ? "Study Active" : "Not Started"}
                  </span>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold rounded-md ${
                      hasAttendedPlacement
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-amber-50 text-amber-700 border border-amber-200"
                    }`}
                  >
                    {hasAttendedPlacement
                      ? "Placement Completed"
                      : `Day ${module.day} Placement Pending`}
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-600">
                <span className="font-semibold text-slate-900">Practice Goal: </span>
                {module.practiceGoal}
              </p>
              {module.keyConcepts && module.keyConcepts.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {module.keyConcepts.map((c) => (
                    <span
                      key={c}
                      className="px-2 py-0.5 text-[11px] font-medium bg-white text-indigo-700 rounded-md border border-slate-200"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Condition: Placement Assessment HAS NOT been completed */}
            {!hasAttendedPlacement && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2.5">
                <div className="flex items-center gap-2 font-bold text-amber-900">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                  <span>Official Milestone Assessment Required</span>
                </div>
                <p className="leading-relaxed">
                  In LearnMate AI, to complete a study plan milestone and strike it out, you must pass its <strong>Milestone Placement Assessment</strong>. Practice quizzes can be taken anytime as much as you like, but only the official placement assessment verifies milestone completion.
                </p>
                {matchingPracticeAttempts.length > 0 && (
                  <p className="text-[11px] text-amber-800 font-medium">
                    You have taken {matchingPracticeAttempts.length} Practice Quiz(zes). Ready to take the official exam? (Single attempt, score is final).
                  </p>
                )}
                {onTakeQuiz && (
                  <button
                    type="button"
                    onClick={() => setShowConfirmModal(true)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3.5 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl transition-colors cursor-pointer shadow-xs"
                  >
                    <Award className="w-4 h-4" />
                    <span>Take Day {module.day} Milestone Assessment</span>
                  </button>
                )}
              </div>
            )}

            {/* Condition: Placement attended -> Show Honor Declarer */}
            {hasAttendedPlacement && (
              <div className="space-y-3.5">
                {matchingPlacementAttempt && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs text-emerald-800">
                    <span className="flex items-center gap-2 font-semibold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Day {module.day} Placement Passed ({matchingPlacementAttempt.quizTitle})</span>
                    </span>
                    <span className="font-bold text-emerald-700">
                      Score: {matchingPlacementAttempt.percentage}% (Final)
                    </span>
                  </div>
                )}

                <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-100 text-xs text-indigo-900 space-y-1">
                  <p className="font-bold flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Student Honor Code &amp; Integrity Declaration</span>
                  </p>
                  <p className="text-[11px] text-indigo-700 leading-relaxed">
                    To keep your streak and learning records verified, please confirm both declaration statements below.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer">
                    <input
                      type="checkbox"
                      checked={decl1}
                      onChange={(e) => setDecl1(e.target.checked)}
                      className="mt-0.5 w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className="text-xs text-slate-700 leading-relaxed font-medium">
                      I declare that I have actively studied the core concepts of this module and reviewed the worked examples.
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer">
                    <input
                      type="checkbox"
                      checked={decl2}
                      onChange={(e) => setDecl2(e.target.checked)}
                      className="mt-0.5 w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className="text-xs text-slate-700 leading-relaxed font-medium">
                      I declare that I completed the hands-on practice without skipping or dishonest shortcuts.
                    </span>
                  </label>
                </div>

                <div className="space-y-1">
                  <label htmlFor="reflection-input" className="block text-xs font-semibold text-slate-700">
                    Key Takeaway or Code Summary <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <textarea
                    id="reflection-input"
                    rows={2}
                    value={reflection}
                    onChange={(e) => setReflection(e.target.value)}
                    placeholder="e.g. Practiced state transitions, implemented unit test, and verified edge cases..."
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                {error && <p className="text-xs text-rose-600 font-semibold">{error}</p>}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoToStudy(module);
              }}
              className="inline-flex items-center justify-center gap-2 py-2 px-3.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Review with AI Tutor</span>
            </button>

            <div className="flex items-center gap-2 justify-end">
              <button
                type="button"
                onClick={onClose}
                className="py-2 px-3 text-xs font-medium text-slate-600 hover:text-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              {hasAttendedPlacement && (
                <button
                  type="button"
                  onClick={handleVerify}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm &amp; Strike Out</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal before starting placement assessment */}
      <PlacementConfirmModal
        isOpen={showConfirmModal}
        title={`Day ${module.day} Milestone Assessment`}
        topic={module.title}
        moduleDay={module.day}
        onConfirm={() => {
          setShowConfirmModal(false);
          onClose();
          if (onTakeQuiz) {
            onTakeQuiz(module, module.day);
          }
        }}
        onCancel={() => setShowConfirmModal(false)}
      />
    </>
  );
}
