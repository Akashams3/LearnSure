import { useState, useMemo } from "react";
import {
  Search,
  Filter,
  Eye,
  Award,
  FileText,
  User,
  Calendar,
  Sparkles,
  HelpCircle,
} from "lucide-react";
import { type AdminAssessmentItem } from "../../../services/api";
import { Pagination } from "../../ui/Pagination";
import { TableSkeleton } from "../../ui/Skeleton";

interface AdminAssessmentsTabProps {
  assessments: AdminAssessmentItem[];
  loading: boolean;
  onReviewAssessment: (type: "placement" | "practice", id: string) => void;
}

export function AdminAssessmentsTab({
  assessments,
  loading,
  onReviewAssessment,
}: AdminAssessmentsTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "placement" | "practice">("all");
  const [levelFilter, setLevelFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Filtered Assessments
  const filtered = useMemo(() => {
    return assessments.filter((item) => {
      // Type filter
      if (typeFilter !== "all" && item.type !== typeFilter) {
        return false;
      }
      // Level filter
      if (levelFilter !== "all") {
        const lvl = (item.assignedLevel || item.difficulty || "").toLowerCase();
        if (!lvl.includes(levelFilter.toLowerCase())) {
          return false;
        }
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = item.studentName?.toLowerCase().includes(q);
        const matchEmail = item.studentEmail?.toLowerCase().includes(q);
        const matchTopic = item.topic?.toLowerCase().includes(q);
        const matchTitle = item.title?.toLowerCase().includes(q);
        return matchName || matchEmail || matchTopic || matchTitle;
      }
      return true;
    });
  }, [assessments, typeFilter, levelFilter, searchQuery]);

  // Paginated slice
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header and Controls */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Award className="w-5 h-5 text-indigo-600" />
              Assessments &amp; Interview Review Log
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Every diagnostic placement assessment and practice quiz attempt with full question, option, and student answer breakdowns.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse" />
              {filtered.length} Total Audited Records
            </span>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2">
          {/* Search Input */}
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by student name, email, topic, or quiz title..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50/50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800 placeholder-slate-400"
            />
          </div>

          {/* Type Filter */}
          <div className="md:col-span-3">
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as any);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50/50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-700 font-medium"
            >
              <option value="all">All Assessment Types</option>
              <option value="placement">Diagnostic Placement</option>
              <option value="practice">Practice Quizzes</option>
            </select>
          </div>

          {/* Level Filter */}
          <div className="md:col-span-3">
            <select
              value={levelFilter}
              onChange={(e) => {
                setLevelFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50/50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-700 font-medium"
            >
              <option value="all">All Skill Levels</option>
              <option value="beginner">Beginner Level</option>
              <option value="intermediate">Intermediate Level</option>
              <option value="advanced">Advanced Level</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-card overflow-hidden">
        {loading ? (
          <div className="p-6">
            <TableSkeleton rows={6} />
          </div>
        ) : paginatedItems.length === 0 ? (
          <div className="py-20 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <HelpCircle className="w-6 h-6" />
            </div>
            <p className="font-bold text-slate-700 text-sm">No assessments found</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {searchQuery || typeFilter !== "all" || levelFilter !== "all"
                ? "Try adjusting your search criteria or resetting the filters."
                : "Student quiz and assessment submissions will appear here automatically."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0B1120] text-[10px] font-bold uppercase tracking-wider text-slate-200">
                  <th className="py-4 px-4 pl-6">Student</th>
                  <th className="py-4 px-4">Assessment Type</th>
                  <th className="py-4 px-4">Topic &amp; Title</th>
                  <th className="py-4 px-4">Score / Accuracy</th>
                  <th className="py-4 px-4">Level</th>
                  <th className="py-4 px-4">Completed Date</th>
                  <th className="py-4 px-4 pr-6 text-right">Audit Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedItems.map((item) => {
                  const isPlacement = item.type === "placement";
                  return (
                    <tr
                      key={`${item.type}-${item.id}`}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      {/* Student */}
                      <td className="py-4 px-4 pl-6">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0 border border-slate-200">
                            {item.studentName ? item.studentName[0].toUpperCase() : "S"}
                          </span>
                          <div>
                            <p className="font-bold text-slate-900 leading-snug">{item.studentName}</p>
                            <p className="text-[11px] text-slate-400">{item.studentEmail}</p>
                          </div>
                        </div>
                      </td>

                      {/* Type Badge */}
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            isPlacement
                              ? "bg-purple-50 text-purple-700 border border-purple-200"
                              : "bg-indigo-50 text-indigo-700 border border-indigo-200"
                          }`}
                        >
                          {isPlacement ? (
                            <Award className="w-3.5 h-3.5 text-purple-600" />
                          ) : (
                            <FileText className="w-3.5 h-3.5 text-indigo-600" />
                          )}
                          {isPlacement
                            ? item.title.toLowerCase().includes("milestone")
                              ? "Milestone Assessment"
                              : "Diagnostic Placement"
                            : "Practice Quiz"}
                        </span>
                      </td>

                      {/* Topic & Title */}
                      <td className="py-4 px-4">
                        <p className="font-semibold text-slate-800">{item.title}</p>
                        <p className="text-[11px] text-slate-400 font-medium">{item.topic}</p>
                      </td>

                      {/* Score / Accuracy */}
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">
                            {item.score} / {item.total}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              item.percentage >= 80
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : item.percentage >= 50
                                ? "bg-blue-50 text-blue-700 border border-blue-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                            }`}
                          >
                            {item.percentage}%
                          </span>
                        </div>
                      </td>

                      {/* Level */}
                      <td className="py-4 px-4">
                        <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                          {item.assignedLevel || item.difficulty}
                        </span>
                      </td>

                      {/* Date */}
                      <td className="py-4 px-4 text-slate-500 text-[11px] font-medium">
                        {item.completedAt
                          ? new Date(item.completedAt).toLocaleString(undefined, {
                              dateStyle: "short",
                              timeStyle: "short",
                            })
                          : "Recently"}
                      </td>

                      {/* Review Action */}
                      <td className="py-4 px-4 pr-6 text-right">
                        <button
                          type="button"
                          onClick={() => onReviewAssessment(item.type, item.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 hover:text-indigo-800 transition-all border border-indigo-200 cursor-pointer shadow-2xs"
                        >
                          <Eye className="w-3.5 h-3.5 text-indigo-600" />
                          Review Breakdown
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination footer */}
        {!loading && filtered.length > pageSize && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">
              Showing {(currentPage - 1) * pageSize + 1} -{" "}
              {Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} assessments
            </span>
            <Pagination
              currentPage={currentPage}
              totalPages={Math.ceil(filtered.length / pageSize)}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </div>
    </div>
  );
}
