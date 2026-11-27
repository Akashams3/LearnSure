import { AlertTriangle, CheckCircle2, Sparkles, Star } from "lucide-react";

interface OutcomeItem {
  stated_outcome: string;
  status: string;
  evidence: string | null;
  gap: string | null;
}

interface ReportOverviewTabProps {
  narrative?: string;
  outcomes?: OutcomeItem[];
  strengths?: string[];
  gaps?: string[];
}

export function ReportOverviewTab({
  narrative,
  outcomes = [],
  strengths = [],
  gaps = [],
}: ReportOverviewTabProps) {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-card space-y-2">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4" />
          AI Architectural Narrative
        </h3>
        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
          {narrative || "Evaluation summary complete."}
        </p>
      </div>

      {outcomes.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-card space-y-3">
          <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">
            Deliverable &amp; Outcome Alignment ({outcomes.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {outcomes.map((oe, i) => {
              const st = (oe.status || "").toLowerCase();
              const isOk = st === "achieved" || st === "verified" || st === "met";
              const isPart = st === "partially_achieved" || st === "partial";
              return (
                <div
                  key={i}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-extrabold text-slate-900">{oe.stated_outcome}</p>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase shrink-0 ${
                        isOk
                          ? "bg-emerald-100 text-emerald-800"
                          : isPart
                          ? "bg-amber-100 text-amber-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {oe.status}
                    </span>
                  </div>
                  {oe.evidence && (
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      <span className="font-bold text-slate-700">Evidence:</span> {oe.evidence}
                    </p>
                  )}
                  {oe.gap && (
                    <p className="text-[11px] text-rose-700 leading-relaxed">
                      <span className="font-bold">Gap:</span> {oe.gap}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-3xl p-5 space-y-2.5">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
            <Star className="w-4 h-4 text-emerald-600" />
            Verified Strengths
          </h4>
          <ul className="space-y-1.5">
            {(strengths.length > 0 ? strengths : ["Clean repository structure."]).map((s, i) => (
              <li key={i} className="text-xs text-emerald-950 flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-amber-50/70 border border-amber-200 rounded-3xl p-5 space-y-2.5">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            Improvement Opportunities
          </h4>
          <ul className="space-y-1.5">
            {(gaps.length > 0 ? gaps : ["No critical gaps flagged in code alignment."]).map(
              (g, i) => (
                <li key={i} className="text-xs text-amber-950 flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0 mt-1.5" />
                  <span>{g}</span>
                </li>
              )
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
