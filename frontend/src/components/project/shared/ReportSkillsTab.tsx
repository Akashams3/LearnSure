interface SkillProofItem {
  skill_id: string;
  skill_name: string;
  confidence: number;
  rationale: string;
  proof_examples: string[];
}

export function ReportSkillsTab({ skills }: { skills: SkillProofItem[] }) {
  if (!skills || skills.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-6 text-xs text-slate-500">
        No skills detected in this submission.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {skills.map((skill) => {
        const conf = Math.round((skill.confidence || 0) * 100);
        return (
          <div
            key={skill.skill_id}
            className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-card space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <h4 className="text-sm font-extrabold text-slate-900">{skill.skill_name}</h4>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-extrabold tabular-nums">
                  {conf}%
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{skill.rationale}</p>
            </div>

            {skill.proof_examples && skill.proof_examples.length > 0 && (
              <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                {skill.proof_examples.slice(0, 6).map((file, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 text-cyan-300 font-mono text-[10px]"
                  >
                    {file}
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
