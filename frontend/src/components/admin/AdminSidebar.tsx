import {
  BarChart3,
  BookOpen,
  CalendarDays,
  ShieldCheck,
  Users,
  ClipboardCheck,
  FolderCheck,
  Rocket,
} from "lucide-react";

export type AdminTab =
  | "overview"
  | "students"
  | "topics"
  | "study-plans"
  | "distribution"
  | "projects"
  | "assessments";

interface AdminSidebarProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  studentCount: number;
  topicCount: number;
  planCount: number;
  assessmentCount?: number;
  projectCount?: number;
  pendingDistributionCount?: number;
}

export function AdminSidebar({
  activeTab,
  onTabChange,
  studentCount,
  topicCount,
  planCount,
  assessmentCount = 0,
  projectCount = 0,
  pendingDistributionCount = 0,
}: AdminSidebarProps) {
  const sections: Array<{
    title: string;
    items: Array<{
      id: AdminTab;
      label: string;
      icon: typeof BarChart3;
      count?: number;
      highlightAmber?: boolean;
    }>;
  }> = [
    {
      title: "COMMAND CENTER",
      items: [
        { id: "overview", label: "Platform Analytics", icon: BarChart3 },
        { id: "students", label: "Manage Students", icon: Users, count: studentCount },
      ],
    },
    {
      title: "CURRICULUM & CAPSTONE",
      items: [
        { id: "topics", label: "Topics & Lessons", icon: BookOpen, count: topicCount },
        { id: "study-plans", label: "Student Study Plans", icon: CalendarDays, count: planCount },
        {
          id: "distribution",
          label: "Project Distribution",
          icon: Rocket,
          count: pendingDistributionCount,
          highlightAmber: pendingDistributionCount > 0,
        },
      ],
    },
    {
      title: "VERIFICATION & AUDITS",
      items: [
        { id: "projects", label: "Project Reports", icon: FolderCheck, count: projectCount },
        { id: "assessments", label: "Quiz & Interview Logs", icon: ClipboardCheck, count: assessmentCount },
      ],
    },
  ];

  return (
    <aside className="w-full md:w-72 bg-[#060A13] text-slate-300 shrink-0 flex flex-col justify-between border-r border-white/10 z-20 select-none">
      <div className="p-5 space-y-6">
        <div className="flex items-center gap-3 pb-2 border-b border-white/10">
          <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 via-red-600 to-orange-500 text-white flex items-center justify-center font-bold shadow-lg shadow-rose-600/25">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div>
            <span className="font-extrabold text-white text-base tracking-tight block">
              Learn<span className="text-cyan-400">Sure</span>
            </span>
            <span className="inline-block px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider bg-rose-500/20 text-rose-300 rounded-full border border-rose-500/30">
              Admin Command
            </span>
          </div>
        </div>

        <nav className="space-y-5">
          {sections.map((sec) => (
            <div key={sec.title} className="space-y-1">
              <p className="px-3 text-[10px] font-extrabold tracking-widest text-slate-500 uppercase mb-1.5">
                {sec.title}
              </p>
              {sec.items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTabChange(item.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? "bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-600 text-white font-bold shadow-lg shadow-indigo-600/30"
                        : "text-slate-400 hover:text-white hover:bg-white/[0.05]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${active ? "text-white" : "text-slate-400"}`} />
                      <span className="truncate">{item.label}</span>
                    </div>
                    {typeof item.count === "number" && (
                      <span
                        className={`px-2 py-0.5 text-[10px] rounded-full font-extrabold border tabular-nums ${
                          active
                            ? "bg-white/20 text-white border-white/30"
                            : item.highlightAmber
                            ? "bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse"
                            : "bg-white/5 text-slate-300 border-white/10"
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <div className="p-4 border-t border-white/10 bg-[#04070D]">
        <p className="text-[11px] text-slate-500 text-center font-medium">
          LearnSure Verification &amp; Distribution Engine
        </p>
      </div>
    </aside>
  );
}
