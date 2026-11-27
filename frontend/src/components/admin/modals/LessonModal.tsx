import { useState, useEffect } from "react";

export interface LessonFormData {
  id?: string;
  topicId: string;
  title: string;
  difficulty: string;
  summary: string;
  content: string;
  keyTakeaways: string;
}

interface LessonModalProps {
  isOpen: boolean;
  isEditMode?: boolean;
  initialData?: LessonFormData | null;
  topics: Array<{ id: string; title: string }>;
  defaultTopicId?: string;
  onClose: () => void;
  onSubmit: (data: LessonFormData) => Promise<void>;
}

export function LessonModal({
  isOpen,
  isEditMode = false,
  initialData,
  topics,
  defaultTopicId = "",
  onClose,
  onSubmit,
}: LessonModalProps) {
  const [formData, setFormData] = useState<LessonFormData>({
    topicId: defaultTopicId,
    title: "",
    difficulty: "Beginner",
    summary: "",
    content: "",
    keyTakeaways: "",
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    } else {
      setFormData({
        topicId: defaultTopicId || (topics[0]?.id ?? ""),
        title: "",
        difficulty: "Beginner",
        summary: "",
        content: "",
        keyTakeaways: "",
      });
    }
  }, [initialData, defaultTopicId, topics]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(formData);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900">
            {isEditMode ? "Edit Lesson" : "Publish New Lesson"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Topic</label>
            <select
              required
              value={formData.topicId}
              onChange={(e) => setFormData({ ...formData, topicId: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            >
              <option value="">-- Choose a Topic --</option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Lesson Title</label>
            <input
              type="text"
              required
              placeholder="e.g. Asynchronous Event Loops in Depth"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Difficulty</label>
            <select
              value={formData.difficulty}
              onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            >
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Summary</label>
            <input
              type="text"
              required
              placeholder="High-level lesson objective..."
              value={formData.summary}
              onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              Key Takeaways (one per line)
            </label>
            <textarea
              rows={2}
              placeholder="Takeaway 1&#10;Takeaway 2"
              value={formData.keyTakeaways}
              onChange={(e) => setFormData({ ...formData, keyTakeaways: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Content (Markdown)</label>
            <textarea
              rows={5}
              placeholder="# Lesson content..."
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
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
              {submitting
                ? "Saving..."
                : isEditMode
                ? "Save Lesson Changes"
                : "Publish Lesson"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
