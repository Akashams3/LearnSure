import { useState } from "react";
import { AlertTriangle, ShieldCheck, X, BookOpen, CheckCircle } from "lucide-react";

interface PlacementConfirmModalProps {
  isOpen: boolean;
  title: string;
  topic?: string;
  moduleDay?: number;
  onConfirm: () => void;
  onCancel: () => void;
  onPracticeInstead?: () => void;
}

export function PlacementConfirmModal({
  isOpen,
  title,
  topic,
  moduleDay,
  onConfirm,
  onCancel,
  onPracticeInstead,
}: PlacementConfirmModalProps) {
  const [confirmedCheck, setConfirmedCheck] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-amber-100 bg-amber-50/70 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-200/60 px-2 py-0.5 rounded-md">
                  Official Milestone Assessment
                </span>
                {moduleDay && (
                  <span className="text-xs font-semibold text-slate-500">
                    Day {moduleDay}
                  </span>
                )}
              </div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5">
                {title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-900 space-y-2">
            <p className="font-semibold flex items-center gap-1.5 text-amber-950">
              <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
              <span>One-Time Assessment: Final Score Notice</span>
            </p>
            <p className="text-xs text-amber-900 leading-normal">
              To officially complete this study milestone, you must pass this official assessment. 
              <strong> You will NOT be allowed to retake this assessment</strong> once submitted. Your score is final and permanently stored for your curriculum progress.
            </p>
          </div>

          <div className="space-y-2 pt-1">
            <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider">
              Assessment Rules:
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-600 pl-1">
              <li className="flex items-start gap-2">
                <span className="text-emerald-600 font-bold">✓</span>
                <span><strong>Practice Anytime:</strong> You can take unlimited Practice Quizzes at any time without affecting your permanent record.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-amber-600 font-bold">⚠️</span>
                <span><strong>Single Attempt:</strong> This official placement exam can only be submitted once per module.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-600 font-bold">🔒</span>
                <span><strong>Proctored Environment:</strong> Fullscreen mode and integrity monitoring are enforced.</span>
              </li>
            </ul>
          </div>

          {/* Confirmation Checkbox */}
          <div className="pt-2">
            <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition-colors cursor-pointer select-none">
              <input
                type="checkbox"
                checked={confirmedCheck}
                onChange={(e) => setConfirmedCheck(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
              />
              <span className="text-xs text-slate-800 font-medium leading-relaxed">
                I understand that this assessment can only be taken <strong>ONCE</strong>, the score is <strong>FINAL</strong>, and I cannot retake it later.
              </span>
            </label>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          {onPracticeInstead ? (
            <button
              type="button"
              onClick={() => {
                onCancel();
                onPracticeInstead();
              }}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-3.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
              <span>Practice First Instead</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={onCancel}
              className="py-2 px-3 text-xs font-medium text-slate-600 hover:text-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!confirmedCheck}
              onClick={() => {
                if (confirmedCheck) {
                  onConfirm();
                }
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-bold text-white rounded-xl shadow-xs transition-all cursor-pointer ${
                confirmedCheck
                  ? "bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-500/25 cursor-pointer"
                  : "bg-slate-300 text-slate-500 cursor-not-allowed opacity-60"
              }`}
            >
              <CheckCircle className="w-4 h-4" />
              <span>Confirm &amp; Start Assessment</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
