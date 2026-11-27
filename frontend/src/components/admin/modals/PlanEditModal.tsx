import { useState, useEffect } from "react";

export interface PlanEditData {
  id: string;
  studentName?: string;
  planTitle: string;
  topic: string;
  summary: string;
  modules: Array<{
    id?: string;
    day: number;
    title: string;
    description?: string;
    estimatedMinutes: number;
    difficulty?: string;
    practiceGoal?: string;
    completed?: boolean;
  }>;
}

interface PlanEditModalProps {
  isOpen: boolean;
  plan: PlanEditData | null;
  onClose: () => void;
  onSubmit: (planId: string, updatedData: any) => Promise<void>;
}

export function PlanEditModal({
  isOpen,
  plan,
  onClose,
  onSubmit,
}: PlanEditModalProps) {
  const [formData, setFormData] = useState<PlanEditData | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (plan) {
      setFormData({
        ...plan,
        modules: plan.modules ? [...plan.modules] : [],
      });
    } else {
      setFormData(null);
    }
  }, [plan]);

  if (!isOpen || !formData) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(formData.id, {
        planTitle: formData.planTitle,
        topic: formData.topic,
        summary: formData.summary,
        totalDays: formData.modules.length,
        modules: formData.modules,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Edit Student Study Plan</h3>
            {formData.studentName && (
              <p className="text-xs text-slate-500">Student: {formData.studentName}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Plan Title</label>
              <input
                type="text"
                required
                value={formData.planTitle}
                onChange={(e) => setFormData({ ...formData, planTitle: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Topic</label>
              <input
                type="text"
                required
                value={formData.topic}
                onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              Summary / Target Outcome
            </label>
            <textarea
              rows={2}
              value={formData.summary}
              onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          {/* Modules List Editor */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="text-xs font-bold text-slate-900 block">
              Daily Curriculum Modules ({formData.modules.length} Days)
            </label>
            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {formData.modules.map((mod, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-indigo-700">Day {mod.day}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-500">Minutes:</span>
                      <input
                        type="number"
                        min={5}
                        max={180}
                        value={mod.estimatedMinutes}
                        onChange={(e) => {
                          const newMods = [...formData.modules];
                          newMods[idx].estimatedMinutes = parseInt(e.target.value) || 30;
                          setFormData({ ...formData, modules: newMods });
                        }}
                        className="w-16 px-2 py-0.5 text-xs bg-white border border-slate-200 rounded-lg text-center"
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    value={mod.title}
                    onChange={(e) => {
                      const newMods = [...formData.modules];
                      newMods[idx].title = e.target.value;
                      setFormData({ ...formData, modules: newMods });
                    }}
                    placeholder="Module Title..."
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                  />
                  <input
                    type="text"
                    value={mod.practiceGoal || ""}
                    onChange={(e) => {
                      const newMods = [...formData.modules];
                      newMods[idx].practiceGoal = e.target.value;
                      setFormData({ ...formData, modules: newMods });
                    }}
                    placeholder="Practice Goal / Milestone..."
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-600"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="py-2 px-3 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="py-2 px-4 text-xs font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 cursor-pointer shadow-xs disabled:opacity-60"
            >
              {submitting ? "Saving..." : "Save Study Plan Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
