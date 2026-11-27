import { useState, useMemo } from "react";
import {
  Search,
  Eye,
  FolderCheck,
  CheckCircle2,
  XCircle,
  Award,
  Code2,
  HelpCircle,
} from "lucide-react";
import type { AdminProjectSubmissionItem } from "../../../services/api";
import { Pagination } from "../../ui/Pagination";
import { TableSkeleton } from "../../ui/Skeleton";

interface AdminProjectsTabProps {
  submissions: AdminProjectSubmissionItem[];
  loading: boolean;
  onViewReport: (submissionId: string) => void;
}

export function AdminProjectsTab({
  submissions,
  loading,
  onViewReport,
}: AdminProjectsTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "final" | "practice">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "passed" | "failed">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const filtered = useMemo(() => {
    return submissions.filter((item) => {
      if (typeFilter === "final" && !item.isFinal) return false;
      if (typeFilter === "practice" && item.isFinal) return false;
      if (statusFilter === "passed" && !item.passed) return false;
      if (statusFilter === "failed" && item.passed) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.studentName?.toLowerCase().includes(q) ||
          item.studentEmail?.toLowerCase().includes(q) ||
          item.topic?.toLowerCase().includes(q) ||
          item.projectTitle?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [submissions, typeFilter, statusFilter, searchQuery]);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Filter Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-card space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <FolderCheck className="w-5 h-5 text-indigo-600" />
              Student Project Verification Reports
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Inspect every Practice Lab and Final Capstone ZIP evaluation, detected skills, code proof, and interview questions.
            </p>
          </div>

          <span className="text-xs font-bold px-3.5 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 self-start md:self-auto">
            {filtered.length} Project Submissions
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search student name, email, topic, or project title..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as any);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white font-semibold text-slate-700"
            >
              <option value="all">All Submission Types</option>
              <option value="final">Final Capstone Only</option>
              <option value="practice">Practice Lab Only</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as any);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white font-semibold text-slate-700"
            >
              <option value="all">All Verdicts</option>
              <option value="passed">Passed (≥ 60%)</option>
              <option value="failed">Needs Revision (&lt; 60%)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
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
            <p className="font-bold text-slate-700 text-sm">No project submissions yet</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              When students upload project ZIPs in the Project Lab or Final Capstone, their AI verification reports will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0B1120] text-[10px] font-bold uppercase tracking-wider text-slate-200">
                  <th className="py-4 px-4 pl-6">Student</th>
                  <th className="py-4 px-4">Type</th>
                  <th className="py-4 px-4">Project &amp; Topic</th>
                  <th className="py-4 px-4">Alignment</th>
                  <th className="py-4 px-4">Interview</th>
                  <th className="py-4 px-4">Verdict</th>
                  <th className="py-4 px-4">Submitted</th>
                  <th className="py-4 px-4 pr-6 text-right">Full Report</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedItems.map((item) => {
                  const pct = Math.round((item.alignmentScore || 0) * 100);
                  const intPct = Math.round((item.interviewScore || 0) * 100);
                  const isPending = item.interviewStatus === "pending";
                  const alerts = item.proctoringViolations || 0;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-4 pl-6">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0 border border-indigo-200">
                            {item.studentName ? item.studentName[0].toUpperCase() : "S"}
                          </span>
                          <div>
                            <p className="font-bold text-slate-900">{item.studentName}</p>
                            <p className="text-[11px] text-slate-400">{item.studentEmail}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
                            item.isFinal
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : "bg-cyan-50 text-cyan-800 border-cyan-200"
                          }`}
                        >
                          {item.isFinal ? (
                            <Award className="w-3 h-3 text-amber-600" />
                          ) : (
                            <Code2 className="w-3 h-3 text-cyan-600" />
                          )}
                          {item.isFinal ? "Final Capstone" : "Practice Lab"}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <p className="font-bold text-slate-900">{item.projectTitle}</p>
                        <p className="text-[11px] text-slate-500">
                          {item.topic} · {item.skillsCount} skills · {item.filesAnalyzed} files
                        </p>
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2 min-w-[100px]">
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                pct >= 75
                                  ? "bg-emerald-500"
                                  : pct >= 60
                                  ? "bg-amber-500"
                                  : "bg-rose-500"
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-extrabold text-slate-900 tabular-nums">{pct}%</span>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        {item.interviewStatus === "processing" ? (
                          <span className="text-[11px] font-bold text-cyan-700 bg-cyan-50 border border-cyan-200 px-2 py-0.5 rounded-full">
                            Extracting…
                          </span>
                        ) : item.interviewStatus === "pending" ? (
                          <span className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                            Awaiting Interview
                          </span>
                        ) : item.interviewStatus === "expired" ? (
                          <span className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                            Expired (24h)
                          </span>
                        ) : item.interviewStatus === "failed" ? (
                          <span className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                            Failed
                          </span>
                        ) : (
                          <div>
                            <p className="font-extrabold text-slate-900 tabular-nums">{intPct}%</p>
                            <p
                              className={`text-[10px] font-semibold ${
                                alerts > 0 ? "text-rose-600" : "text-emerald-600"
                              }`}
                            >
                              {alerts} proctoring alerts
                            </p>
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            item.interviewStatus === "processing"
                              ? "bg-cyan-50 text-cyan-700 border-cyan-200"
                              : isPending
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : item.passed
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                          }`}
                        >
                          {item.passed ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <XCircle className="w-3 h-3" />
                          )}
                          {item.interviewStatus === "processing"
                            ? "Extracting"
                            : isPending
                            ? "In Progress"
                            : item.interviewStatus === "expired"
                            ? "Expired"
                            : item.interviewStatus === "failed"
                            ? "Failed"
                            : item.passed
                            ? "Verified Pass"
                            : "Needs Work"}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-slate-500 whitespace-nowrap">
                        {item.submittedAt
                          ? new Date(item.submittedAt).toLocaleDateString()
                          : "—"}
                      </td>

                      <td className="py-4 px-4 pr-6 text-right">
                        <button
                          type="button"
                          onClick={() => onViewReport(item.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Report</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          currentPage={currentPage}
          totalPages={Math.ceil(filtered.length / pageSize) || 1}
          onPageChange={setCurrentPage}
          totalItems={filtered.length}
          itemsPerPage={pageSize}
          itemName="submissions"
        />
      </div>
    </div>
  );
}
