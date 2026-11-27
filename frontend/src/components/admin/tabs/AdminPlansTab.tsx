import { useState, useMemo, useEffect } from "react";
import { Pencil, Search, Trash2 } from "lucide-react";
import { Pagination } from "../../ui/Pagination";

interface AdminPlansTabProps {
  studyPlans: any[];
  onEditPlan: (plan: any) => void;
  onDeletePlan: (id: string, title: string) => void;
}

export function AdminPlansTab({
  studyPlans,
  onEditPlan,
  onDeletePlan,
}: AdminPlansTabProps) {
  const [searchPlan, setSearchPlan] = useState("");
  const [filterPlanTopic, setFilterPlanTopic] = useState<string>("all");
  const [planPage, setPlanPage] = useState(1);
  const plansPerPage = 5;

  const filteredPlans = useMemo(() => {
    return studyPlans.filter((p) => {
      const q = searchPlan.toLowerCase().trim();
      const matchesSearch =
        !q ||
        p.planTitle?.toLowerCase().includes(q) ||
        p.studentName?.toLowerCase().includes(q) ||
        p.studentEmail?.toLowerCase().includes(q) ||
        p.topic?.toLowerCase().includes(q);
      const matchesTopic =
        filterPlanTopic === "all" ||
        (p.topic || "").toLowerCase() === filterPlanTopic.toLowerCase();
      return matchesSearch && matchesTopic;
    });
  }, [studyPlans, searchPlan, filterPlanTopic]);

  const totalPlanPages = Math.ceil(filteredPlans.length / plansPerPage) || 1;

  const paginatedPlans = useMemo(() => {
    const start = (planPage - 1) * plansPerPage;
    return filteredPlans.slice(start, start + plansPerPage);
  }, [filteredPlans, planPage, plansPerPage]);

  useEffect(() => {
    setPlanPage(1);
  }, [searchPlan, filterPlanTopic]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200/90 rounded-3xl shadow-card overflow-hidden">
        <div className="px-6 py-5 bg-[#0B1120] text-white flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-extrabold tracking-tight">Active Student Study Plans</h3>
            <p className="text-xs text-slate-300">
              Monitor day-by-day curriculum milestones and customize learning schedules
            </p>
          </div>
          <span className="px-3 py-1 text-xs font-extrabold text-cyan-300 bg-white/10 border border-white/15 rounded-full">
            {studyPlans.length} Total Plans
          </span>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 px-6 py-3 bg-slate-50/70 border-b border-slate-100">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search plans by title, student, or topic..."
              value={searchPlan}
              onChange={(e) => setSearchPlan(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={filterPlanTopic}
              onChange={(e) => setFilterPlanTopic(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer"
            >
              <option value="all">All Curriculum Topics</option>
              {Array.from(new Set(studyPlans.map((p) => p.topic).filter(Boolean))).map((top) => (
                <option key={top} value={top}>
                  {top}
                </option>
              ))}
            </select>
            <span className="text-xs text-slate-500 whitespace-nowrap">
              {filteredPlans.length} plans
            </span>
          </div>
        </div>

        {/* Plans List */}
        <div className="divide-y divide-slate-100">
          {paginatedPlans.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No study plans found matching your filters.
            </div>
          ) : (
            paginatedPlans.map((plan) => (
              <div
                key={plan.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors"
              >
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-bold text-slate-900">{plan.planTitle}</h4>
                    <span className="text-slate-300">·</span>
                    <span className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-50 text-emerald-700 rounded-md">
                      {plan.totalDays || plan.modules?.length || 7} Days
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="text-xs font-medium text-indigo-700">{plan.topic}</span>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span>
                      Student: <strong className="text-slate-700">{plan.studentName}</strong>
                    </span>
                    {plan.studentEmail && (
                      <>
                        <span>·</span>
                        <span>{plan.studentEmail}</span>
                      </>
                    )}
                  </div>

                  {plan.summary && (
                    <p className="text-xs text-slate-600 line-clamp-2">{plan.summary}</p>
                  )}

                  {plan.modules && plan.modules.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {plan.modules.map((m: any) => (
                        <span
                          key={m.id || m.day}
                          className={`px-2 py-0.5 text-[10px] rounded border font-medium ${
                            m.completed
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-50 text-slate-600 border-slate-200"
                          }`}
                          title={`Day ${m.day}: ${m.title} (${m.estimatedMinutes || 30} min)`}
                        >
                          Day {m.day}: {m.title.length > 20 ? m.title.slice(0, 18) + "..." : m.title}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditPlan(plan)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Study Plan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePlan(plan.id, plan.planTitle)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                    title="Delete plan"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Pagination */}
        <Pagination
          currentPage={planPage}
          totalPages={totalPlanPages}
          onPageChange={setPlanPage}
          totalItems={filteredPlans.length}
          itemsPerPage={plansPerPage}
          itemName="study plans"
        />
      </div>
    </div>
  );
}
