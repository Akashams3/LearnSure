import { ShieldAlert } from "lucide-react";

interface ProctoringViolationModalProps {
  isOpen: boolean;
  violations: number;
  maxViolations: number;
  message: string;
  onAcknowledge: () => void;
}

export function ProctoringViolationModal({
  isOpen,
  violations,
  maxViolations,
  message,
  onAcknowledge,
}: ProctoringViolationModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-rose-200 shadow-2xl text-center">
        <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-slate-900">Security Warning: Exam Supervised</h3>
        <p className="text-sm text-slate-600">{message}</p>
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-800">
          Violation {violations} of {maxViolations}. Reaching {maxViolations} will automatically
          submit your exam.
        </div>
        <button
          type="button"
          onClick={onAcknowledge}
          className="w-full py-2.5 px-4 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
        >
          I Understand, Return to Exam
        </button>
      </div>
    </div>
  );
}
