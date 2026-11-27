import { useState, useMemo, useEffect } from "react";
import { Award, ChevronDown, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Pagination } from "../../ui/Pagination";

interface AdminTopicsTabProps {
  topics: any[];
  lessons: any[];
  onDeleteTopic: (id: string, title: string) => void;
  onEditTopic: (topic: any) => void;
  onAddLessonToTopic: (topicId: string) => void;
  onEditLesson: (lesson: any) => void;
  onDeleteLesson: (id: string, title: string) => void;
}

export function AdminTopicsTab({
  topics,
  lessons,
  onDeleteTopic,
  onEditTopic,
  onAddLessonToTopic,
  onEditLesson,
  onDeleteLesson,
}: AdminTopicsTabProps) {
  const [expandedTopicId, setExpandedTopicId] = useState<string | null>(null);
  const [searchLesson, setSearchLesson] = useState("");
  const [filterLessonDifficulty, setFilterLessonDifficulty] = useState<string>("all");
  const [lessonPage, setLessonPage] = useState(1);
  const lessonsPerPage = 6;

  const filteredLessons = useMemo(() => {
    return lessons.filter((l) => {
      const matchesTopic = !expandedTopicId || l.topicId === expandedTopicId;
      const q = searchLesson.toLowerCase().trim();
      const matchesSearch =
        !q ||
        l.title?.toLowerCase().includes(q) ||
        l.summary?.toLowerCase().includes(q);
      const matchesDiff =
        filterLessonDifficulty === "all" ||
        (l.difficulty || "Beginner").toLowerCase() === filterLessonDifficulty.toLowerCase();
      return matchesTopic && matchesSearch && matchesDiff;
    });
  }, [lessons, expandedTopicId, searchLesson, filterLessonDifficulty]);

  const totalLessonPages = Math.ceil(filteredLessons.length / lessonsPerPage) || 1;

  const paginatedLessons = useMemo(() => {
    const start = (lessonPage - 1) * lessonsPerPage;
    return filteredLessons.slice(start, start + lessonsPerPage);
  }, [filteredLessons, lessonPage, lessonsPerPage]);

  useEffect(() => {
    setLessonPage(1);
  }, [searchLesson, filterLessonDifficulty, expandedTopicId]);

  return (
    <div className="space-y-6">
      {/* Topics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {topics.map((t) => {
          const topicLessons = lessons.filter((l) => l.topicId === t.id);
          const isExpanded = expandedTopicId === t.id;
          return (
            <div
              key={t.id}
              className={`bg-white border rounded-3xl p-5 flex flex-col justify-between space-y-4 shadow-card shadow-card-hover relative overflow-hidden transition-all ${
                isExpanded ? "border-indigo-500 ring-2 ring-indigo-500/15" : "border-slate-200/90"
              }`}
            >
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500" />
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 text-[11px] font-semibold bg-indigo-50 text-indigo-700 rounded-md">
                    {t.category}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditTopic(t)}
                      className="p-1 text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
                      title="Edit topic & parts duration"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddLessonToTopic(t.id)}
                      className="p-1 text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
                      title="Add lesson to this topic"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTopic(t.id, t.title)}
                      className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                      title="Delete topic"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <h3 className="text-sm font-bold text-slate-900">{t.title}</h3>
                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {t.description}
                </p>
                {t.finalProjectTitle && (
                  <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200/80 space-y-0.5">
                    <p className="text-[10px] font-extrabold uppercase text-amber-800 flex items-center gap-1">
                      <Award className="w-3 h-3 text-amber-600" />
                      Final Capstone Project
                    </p>
                    <p className="text-[11px] font-bold text-amber-950 truncate">
                      {t.finalProjectTitle}
                    </p>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => setExpandedTopicId(isExpanded ? null : t.id)}
                  className="font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
                >
                  <span>{topicLessons.length || t.totalLessons || 0} Lessons</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      isExpanded ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 font-bold text-[11px] bg-slate-100 text-slate-700 rounded-md border border-slate-200">
                    {t.totalDays || 7} Parts (Quizzes)
                  </span>
                  <span className="font-medium text-slate-700">{t.difficulty}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Lessons Table Section */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {expandedTopicId
                ? `Lessons in ${topics.find((t) => t.id === expandedTopicId)?.title || "Topic"}`
                : "All Published Curriculum Lessons"}
            </h3>
            <p className="text-xs text-slate-500">
              Click Edit on any lesson to modify objectives, content, or difficulty level
            </p>
          </div>
          {expandedTopicId && (
            <button
              type="button"
              onClick={() => setExpandedTopicId(null)}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer self-start sm:self-auto"
            >
              Show All Topics
            </button>
          )}
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 px-6 py-3 bg-slate-50/70 border-b border-slate-100">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search lessons by title or summary..."
              value={searchLesson}
              onChange={(e) => setSearchLesson(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={filterLessonDifficulty}
              onChange={(e) => setFilterLessonDifficulty(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer"
            >
              <option value="all">All Difficulties</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <span className="text-xs text-slate-500 whitespace-nowrap">
              {filteredLessons.length} lessons
            </span>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {paginatedLessons.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No lessons found matching your filters.
            </div>
          ) : (
            paginatedLessons.map((lesson) => {
              const topicObj = topics.find((t) => t.id === lesson.topicId);
              return (
                <div
                  key={lesson.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50 transition-colors"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-slate-900 truncate">{lesson.title}</span>
                      <span className="text-slate-300">·</span>
                      <span className="px-2 py-0.5 text-[10px] font-semibold bg-indigo-50 text-indigo-700 rounded-md">
                        {lesson.difficulty || "Beginner"}
                      </span>
                      {topicObj && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="text-slate-500 text-[11px] truncate">
                            {topicObj.title}
                          </span>
                        </>
                      )}
                    </div>
                    {lesson.summary && (
                      <p className="text-xs text-slate-600 line-clamp-1">{lesson.summary}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditLesson(lesson)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit Lesson</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteLesson(lesson.id, lesson.title)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                      title="Delete lesson"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination */}
        <Pagination
          currentPage={lessonPage}
          totalPages={totalLessonPages}
          onPageChange={setLessonPage}
          totalItems={filteredLessons.length}
          itemsPerPage={lessonsPerPage}
          itemName="lessons"
        />
      </div>
    </div>
  );
}
