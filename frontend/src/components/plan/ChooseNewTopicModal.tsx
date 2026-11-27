import { useState, useEffect } from "react";
import { Sparkles, X, ArrowRight, Loader2, Award, BookOpen } from "lucide-react";
import { fetchTopics } from "../../services/api";
import type { TopicItem } from "../../types/learning";

interface ChooseNewTopicModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTopic: string;
  completedTopics?: string[];
  onConfirmNewTopic: (topic: string, dailyMinutes: number) => void;
}

export function ChooseNewTopicModal({
  isOpen,
  onClose,
  currentTopic,
  completedTopics = [],
  onConfirmNewTopic,
}: ChooseNewTopicModalProps) {
  const [dbTopics, setDbTopics] = useState<TopicItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState("");
  const [dailyMinutes, setDailyMinutes] = useState(30);

  const completedSet = new Set(
    [currentTopic, ...completedTopics]
      .filter(Boolean)
      .map((t) => t.trim().toLowerCase())
  );

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoading(true);
    fetchTopics()
      .then((list) => {
        if (!active) return;
        const topicsList = list || [];
        setDbTopics(topicsList);
        const doneSet = new Set(
          [currentTopic, ...completedTopics]
            .filter(Boolean)
            .map((t) => t.trim().toLowerCase())
        );
        const nextDefault = topicsList.find(
          (t) => !doneSet.has(t.title.trim().toLowerCase())
        );
        setSelectedTopic(nextDefault?.title || "");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, currentTopic, completedTopics]);

  if (!isOpen) return null;

  const remainingTopicsCount = dbTopics.filter(
    (t) => !completedSet.has(t.title.trim().toLowerCase())
  ).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTopic || completedSet.has(selectedTopic.trim().toLowerCase())) return;
    onConfirmNewTopic(selectedTopic, dailyMinutes);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 bg-gradient-to-r from-emerald-50/70 via-white to-indigo-50/70 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold border border-emerald-200">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Previous Track Verified &amp; Completed</span>
            </div>
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Choose Your Next Database Topic
            </h3>
            <p className="text-xs text-slate-500">
              Only curriculum tracks published in the platform database are listed below.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
          <div className="space-y-2.5">
            <label className="text-xs font-extrabold text-slate-700 uppercase tracking-wider block">
              Available Database Curriculum Tracks
            </label>

            {loading ? (
              <div className="py-10 flex flex-col items-center gap-2 text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                <span className="text-xs font-medium">Loading topics from database...</span>
              </div>
            ) : dbTopics.length === 0 ? (
              <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-1">
                <BookOpen className="w-6 h-6 text-amber-600 mx-auto" />
                <p className="text-xs font-bold text-amber-900">
                  No topics found in the database
                </p>
                <p className="text-xs text-amber-700">
                  Contact an administrator to publish curriculum tracks.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {dbTopics.map((topic) => {
                  const isCompleted = completedSet.has(topic.title.trim().toLowerCase());
                  const isSelected = !isCompleted && selectedTopic === topic.title;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      disabled={isCompleted}
                      onClick={() => {
                        if (!isCompleted) setSelectedTopic(topic.title);
                      }}
                      className={`text-left p-4 rounded-2xl border transition-all flex flex-col justify-between space-y-2 ${
                        isCompleted
                          ? "bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed"
                          : isSelected
                          ? "bg-indigo-50/90 border-indigo-500 ring-2 ring-indigo-500/15 shadow-sm cursor-pointer"
                          : "bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300 cursor-pointer"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[10px] font-extrabold text-indigo-700 uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-100/70">
                            {topic.category}
                          </span>
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] font-semibold text-slate-500">
                              {topic.totalDays || 7}d
                            </span>
                            {isCompleted && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                                Completed · Locked
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="text-sm font-extrabold text-slate-900 mt-1">{topic.title}</p>
                        <p className="text-[11px] text-slate-500 leading-snug line-clamp-2">
                          {topic.description}
                        </p>
                      </div>

                      {topic.finalProjectTitle && (
                        <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-[10px] font-semibold text-amber-700">
                          <Award className="w-3 h-3 shrink-0 text-amber-600" />
                          <span className="truncate">Capstone: {topic.finalProjectTitle}</span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
            {!loading && dbTopics.length > 0 && remainingTopicsCount === 0 && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                You have completed all available database curriculum topics! Contact an administrator to publish additional tracks.
              </div>
            )}
          </div>

          {/* Daily Time Commitment */}
          <div className="space-y-2 pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                Daily Study Target
              </label>
              <span className="text-xs font-bold text-indigo-600">
                {dailyMinutes} minutes / day
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[15, 30, 45, 60].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDailyMinutes(mins)}
                  className={`py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
                    dailyMinutes === mins
                      ? "bg-indigo-600 border-indigo-600 text-white"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {mins} min
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedTopic || completedSet.has(selectedTopic.trim().toLowerCase())}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-cyan-600 rounded-xl shadow-md hover:opacity-95 disabled:opacity-40 transition-opacity cursor-pointer"
            >
              <span>Start Selected Track</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
