import { useState, useEffect } from "react";
import { Award } from "lucide-react";

interface TopicModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (topicData: {
    id?: string;
    title: string;
    description: string;
    category: string;
    difficulty: string;
    totalDays: number;
    finalProjectTitle: string;
    finalProjectDescription: string;
    finalProjectOutcomes: string[];
  }) => Promise<void>;
  initialData?: {
    id?: string;
    title: string;
    description: string;
    category: string;
    difficulty: string;
    totalDays?: number;
    finalProjectTitle?: string;
    finalProjectDescription?: string;
    finalProjectOutcomes?: string[];
  } | null;
}

export function TopicModal({ isOpen, onClose, onSubmit, initialData }: TopicModalProps) {
  const [topicForm, setTopicForm] = useState({
    title: "",
    description: "",
    category: "Software Engineering",
    difficulty: "Beginner",
    totalDays: 7,
    finalProjectTitle: "",
    finalProjectDescription: "",
    finalProjectOutcomesText: "",
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setTopicForm({
        title: initialData.title || "",
        description: initialData.description || "",
        category: initialData.category || "Software Engineering",
        difficulty: initialData.difficulty || "Beginner",
        totalDays: initialData.totalDays || 7,
        finalProjectTitle: initialData.finalProjectTitle || "",
        finalProjectDescription: initialData.finalProjectDescription || "",
        finalProjectOutcomesText: Array.isArray(initialData.finalProjectOutcomes)
          ? initialData.finalProjectOutcomes.join("\n")
          : "",
      });
    } else {
      setTopicForm({
        title: "",
        description: "",
        category: "Software Engineering",
        difficulty: "Beginner",
        totalDays: 7,
        finalProjectTitle: "",
        finalProjectDescription: "",
        finalProjectOutcomesText: "",
      });
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const outcomes = topicForm.finalProjectOutcomesText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      await onSubmit({
        id: initialData?.id,
        title: topicForm.title,
        description: topicForm.description,
        category: topicForm.category,
        difficulty: topicForm.difficulty,
        totalDays: Math.max(1, Math.min(60, Number(topicForm.totalDays) || 7)),
        finalProjectTitle:
          topicForm.finalProjectTitle.trim() || `${topicForm.title} Final Capstone Project`,
        finalProjectDescription: topicForm.finalProjectDescription.trim(),
        finalProjectOutcomes: outcomes,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const isEditing = Boolean(initialData?.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              {isEditing ? `Edit Topic: ${initialData?.title}` : "Create New Database Topic"}
            </h3>
            <p className="text-xs text-slate-500">
              Configure study days and the Admin Final Capstone Project for this topic
            </p>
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
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Topic Title</label>
            <input
              type="text"
              required
              placeholder="e.g. Distributed Cloud Architecture"
              value={topicForm.title}
              onChange={(e) => setTopicForm({ ...topicForm, title: e.target.value })}
              className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Category</label>
              <input
                type="text"
                value={topicForm.category}
                onChange={(e) => setTopicForm({ ...topicForm, category: e.target.value })}
                className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Difficulty</label>
              <select
                value={topicForm.difficulty}
                onChange={(e) => setTopicForm({ ...topicForm, difficulty: e.target.value })}
                className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
                <option>All Levels</option>
              </select>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200/70 space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="topic-total-days" className="text-xs font-bold text-indigo-950">
                Curriculum Duration (Days / Parts)
              </label>
              <span className="text-[11px] font-bold text-indigo-700 bg-white px-2 py-0.5 rounded-md border border-indigo-200">
                {topicForm.totalDays} Days
              </span>
            </div>
            <input
              id="topic-total-days"
              type="number"
              min={1}
              max={60}
              required
              value={topicForm.totalDays}
              onChange={(e) =>
                setTopicForm({ ...topicForm, totalDays: parseInt(e.target.value) || 1 })
              }
              className="w-full px-3 py-2 text-xs bg-white border border-indigo-200 rounded-xl font-semibold text-slate-900"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Topic Description</label>
            <textarea
              rows={2}
              required
              placeholder="Brief curriculum description..."
              value={topicForm.description}
              onChange={(e) => setTopicForm({ ...topicForm, description: e.target.value })}
              className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          {/* Admin-Assigned Final Capstone Project Section */}
          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold text-amber-900">
              <Award className="w-4 h-4 text-amber-600" />
              <span>Final Capstone Project (Unlocked after all {topicForm.totalDays} days)</span>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-amber-950">Capstone Project Title</label>
              <input
                type="text"
                placeholder={`e.g. ${topicForm.title || "Topic"} Production Capstone`}
                value={topicForm.finalProjectTitle}
                onChange={(e) =>
                  setTopicForm({ ...topicForm, finalProjectTitle: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-amber-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-amber-950">
                Capstone Brief / Instructions
              </label>
              <textarea
                rows={2}
                placeholder="Describe what the student must build to pass this topic..."
                value={topicForm.finalProjectDescription}
                onChange={(e) =>
                  setTopicForm({ ...topicForm, finalProjectDescription: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-amber-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-amber-950">
                Required Outcomes (One per line — verified by AI)
              </label>
              <textarea
                rows={3}
                placeholder={"JWT Authentication\nREST API endpoints\nDatabase CRUD & error handling"}
                value={topicForm.finalProjectOutcomesText}
                onChange={(e) =>
                  setTopicForm({ ...topicForm, finalProjectOutcomesText: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-amber-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="py-2 px-3 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="py-2.5 px-5 text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-cyan-600 rounded-xl hover:opacity-95 cursor-pointer shadow-sm disabled:opacity-60"
            >
              {submitting ? "Saving..." : isEditing ? "Save Changes" : "Create Topic"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
