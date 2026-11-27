import { Code2, LayoutGrid, MessageSquare } from "lucide-react";

export type ReportTabKey = "overview" | "skills" | "interview";

interface ReportTabsBarProps {
  activeTab: ReportTabKey;
  onChange: (tab: ReportTabKey) => void;
  skillsCount: number;
  interviewCount: number;
  interviewLabel?: string;
}

export function ReportTabsBar({
  activeTab,
  onChange,
  skillsCount,
  interviewCount,
  interviewLabel = "Interview Q&A",
}: ReportTabsBarProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-1.5 shadow-sm grid grid-cols-3 gap-1.5">
      <button
        type="button"
        onClick={() => onChange("overview")}
        className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
          activeTab === "overview"
            ? "bg-slate-900 text-white shadow-sm"
            : "text-slate-600 hover:bg-slate-100"
        }`}
      >
        <LayoutGrid className="w-4 h-4 shrink-0" />
        <span>Overview &amp; Outcomes</span>
      </button>

      <button
        type="button"
        onClick={() => onChange("skills")}
        className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
          activeTab === "skills"
            ? "bg-slate-900 text-white shadow-sm"
            : "text-slate-600 hover:bg-slate-100"
        }`}
      >
        <Code2 className="w-4 h-4 shrink-0" />
        <span>Skills &amp; Proof ({skillsCount})</span>
      </button>

      <button
        type="button"
        onClick={() => onChange("interview")}
        className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
          activeTab === "interview"
            ? "bg-slate-900 text-white shadow-sm"
            : "text-slate-600 hover:bg-slate-100"
        }`}
      >
        <MessageSquare className="w-4 h-4 shrink-0" />
        <span>
          {interviewLabel} ({interviewCount})
        </span>
      </button>
    </div>
  );
}
